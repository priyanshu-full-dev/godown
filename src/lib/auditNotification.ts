import { connectToDatabase } from '@/lib/mongodb';
import { AuditNotificationModel, AuditActionType, IAuditNotification } from '@/models/AuditNotification';
import { CategoryModel, ICategory } from '@/models/Category';
import { ProductModel } from '@/models/Product';
import { ChallanModel } from '@/models/Challan';
import { applyChallanVariantDelta, buildCategoryConfigMap } from '@/lib/productStock';

export interface AuditActor {
  id?: string;
  name: string;
  phone?: string;
  role: string;
}

export interface LogNotificationParams {
  type: AuditActionType;
  title: string;
  description: string;
  actor: AuditActor;
  payload: Record<string, unknown>;
}

/**
 * Creates and saves an audit notification for super admin tracking.
 */
export async function logAuditNotification(params: LogNotificationParams): Promise<IAuditNotification | null> {
  try {
    await connectToDatabase();
    const notification = await AuditNotificationModel.create({
      type: params.type,
      title: params.title,
      description: params.description,
      actor: {
        id: params.actor.id,
        name: params.actor.name || 'System User',
        phone: params.actor.phone,
        role: params.actor.role || 'staff'
      },
      payload: params.payload,
      isUndone: false,
      isRead: false
    });
    return notification;
  } catch (error) {
    console.error('[AuditNotification] Failed to log notification:', error);
    return null;
  }
}

/**
 * Reverts/Undoes the action recorded in an audit notification.
 */
export async function undoAuditAction(
  notificationId: string,
  undoneBy: string
): Promise<{ success: boolean; message: string }> {
  try {
    await connectToDatabase();

    const notif = await AuditNotificationModel.findById(notificationId);
    if (!notif) {
      return { success: false, message: 'Notification not found' };
    }

    if (notif.isUndone) {
      return { success: false, message: 'This action has already been undone.' };
    }

    const { type, payload } = notif;
    let successMessage = 'Action undone successfully!';

    switch (type) {
      case 'category_create': {
        // Undo: Delete the created category
        const catId = payload.categoryId as string | undefined;
        const catName = payload.name as string | undefined;

        if (catId) {
          await CategoryModel.findByIdAndDelete(catId);
        } else if (catName) {
          await CategoryModel.deleteOne({ name: { $regex: new RegExp(`^${catName}$`, 'i') } });
        }
        successMessage = `Undone: Category "${catName || 'New Category'}" has been removed.`;
        break;
      }

      case 'product_delete': {
        // Undo: Restore the deleted product
        const productData = payload.product as Record<string, unknown> | undefined;
        if (!productData) {
          return { success: false, message: 'Product backup data is missing in notification.' };
        }

        // Check if a product with the same code already exists (avoid duplicate key)
        const existing = await ProductModel.findOne({ code: String(productData.code || '').trim().toUpperCase() });
        if (existing) {
          // If already exists, update its stock and active status
          await ProductModel.findByIdAndUpdate(existing._id, {
            $set: { ...productData, stock: (existing.stock || 0) + (Number(productData.stock) || 0) }
          });
        } else {
          await ProductModel.create(productData);
        }
        successMessage = `Undone: Product "${productData.name}" (${productData.code}) has been restored to inventory!`;
        break;
      }

      case 'challan_create': {
        // Undo: Cancel/Delete the created challan and restore deducted product stock
        const challanId = payload.challanId as string | undefined;
        const challanNo = (payload.challanNo as string) || '';
        const items = (payload.items as Array<{ productId?: string; pc?: number; code?: string }>) || [];
        const deductStock = payload.deductStock !== false;

        // 1. Delete challan
        if (challanId) {
          await ChallanModel.findByIdAndDelete(challanId);
        } else if (challanNo) {
          await ChallanModel.deleteOne({ challanNo });
        }

        // 2. Restore deducted stock back to products
        if (deductStock && items.length > 0) {
          const catMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
          const typedItems = items as Array<{ productId?: string; pc?: number; code?: string; grade?: string; size?: string }>;
          for (const it of typedItems) {
            const pc = Number(it.pc) || 0;
            if (pc <= 0) continue;
            try {
              const product = it.productId
                ? await ProductModel.findById(it.productId)
                : (it.code ? await ProductModel.findOne({ code: it.code.trim().toUpperCase() }) : null);
              if (product) {
                const catConfig = catMap.get((product.category || '').toLowerCase());
                const next = applyChallanVariantDelta(product, it, 1, catConfig);
                product.stock = next.stock;
                product.sizeStocks = next.sizeStocks;
                product.colorSizeStocks = next.colorSizeStocks;
                product.markModified('sizeStocks');
                product.markModified('colorSizeStocks');
                await product.save();
              }
            } catch (err) {
              console.warn(`[Undo Challan] Could not restore stock for product ${it.productId || it.code}:`, err);
            }
          }
        }
        successMessage = `Undone: Challan #${challanNo} has been deleted and deducted stock restored!`;
        break;
      }

      case 'product_create': {
        // Undo: Delete the created product
        const prodId = payload.productId as string | undefined;
        const prodCode = payload.code as string | undefined;
        if (prodId) {
          await ProductModel.findByIdAndDelete(prodId);
        } else if (prodCode) {
          await ProductModel.deleteOne({ code: prodCode.trim().toUpperCase() });
        }
        successMessage = `Undone: Product "${payload.name || prodCode}" has been deleted.`;
        break;
      }

      default:
        return { success: false, message: `Undo not supported for action type "${type}".` };
    }

    // Mark notification as undone
    notif.isUndone = true;
    notif.undoneAt = new Date();
    notif.undoneBy = undoneBy;
    await notif.save();

    return { success: true, message: successMessage };
  } catch (error) {
    console.error('[AuditNotification] Failed to undo action:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error during undo';
    return { success: false, message: `Undo failed: ${msg}` };
  }
}

