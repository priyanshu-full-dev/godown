import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { StockIntakeModel, IStockIntake } from '@/models/StockIntake';
import { ProductModel } from '@/models/Product';
import { CategoryModel, ICategory } from '@/models/Category';
import { computeEffectiveProductStock, buildCategoryConfigMap } from '@/lib/productStock';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const branch = searchParams.get('branch') || '';

    const filter: Record<string, unknown> = {};
    if (branch) {
      filter.branch = branch;
    }
    if (query) {
      filter.$or = [
        { intakeNo: { $regex: query, $options: 'i' } },
        { supplierName: { $regex: query, $options: 'i' } },
        { vehicleNo: { $regex: query, $options: 'i' } },
        { billOrInvoiceNo: { $regex: query, $options: 'i' } },
        { 'items.productName': { $regex: query, $options: 'i' } },
        { 'items.productCode': { $regex: query, $options: 'i' } }
      ];
    }

    const intakes = await StockIntakeModel.find(filter)
      .sort({ createdAt: -1 })
      .lean<IStockIntake[]>();

    // Suggest next Intake Number (e.g. "IN-01" or "IN-47")
    let nextNo = 1;
    const latest = await StockIntakeModel.findOne().sort({ createdAt: -1 }).lean<IStockIntake>();
    if (latest && latest.intakeNo) {
      const match = latest.intakeNo.match(/\d+/);
      if (match) {
        nextNo = parseInt(match[0], 10) + 1;
      }
    }
    const formattedNextNo = `IN-${String(nextNo).padStart(2, '0')}`;

    const formatted = intakes.map((doc) => ({
      id: doc._id.toString(),
      intakeNo: doc.intakeNo,
      date: doc.date,
      supplierName: doc.supplierName,
      supplierPhone: doc.supplierPhone || '',
      vehicleNo: doc.vehicleNo || '',
      billOrInvoiceNo: doc.billOrInvoiceNo || '',
      receivedBy: doc.receivedBy || '',
      branch: doc.branch || 'Ranchi',
      items: doc.items || [],
      totalPieces: doc.totalPieces || 0,
      totalAmount: doc.totalAmount || 0,
      notes: doc.notes || '',
      status: doc.status || 'received',
      createdAt: doc.createdAt
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
      nextNumber: formattedNextNo
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database fetch error';
    console.error('Fetch stock intake error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const {
      intakeNo,
      date,
      supplierName,
      supplierPhone,
      vehicleNo,
      billOrInvoiceNo,
      receivedBy,
      branch = 'Ranchi',
      items = [],
      notes
    } = body;

    if (!supplierName || !supplierName.trim()) {
      return NextResponse.json(
        { success: false, error: 'Supplier / Vendor name is required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one item is required for stock intake' },
        { status: 400 }
      );
    }

    // Determine final intake number
    let finalIntakeNo = (intakeNo || '').trim();
    if (!finalIntakeNo) {
      let nextNo = 1;
      const latest = await StockIntakeModel.findOne().sort({ createdAt: -1 }).lean<IStockIntake>();
      if (latest && latest.intakeNo) {
        const match = latest.intakeNo.match(/\d+/);
        if (match) {
          nextNo = parseInt(match[0], 10) + 1;
        }
      }
      finalIntakeNo = `IN-${String(nextNo).padStart(2, '0')}`;
    }

    // Format items and compute totals
    let totalPieces = 0;
    let totalAmount = 0;

    const validatedItems = items.map((it: {
      productId: string;
      productName: string;
      productCode: string;
      category?: string;
      color?: string;
      size?: string;
      quantity: number;
      unit?: string;
      rate?: number;
      amount?: number;
    }) => {
      const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
      const rate = Number(it.rate) || 0;
      const amt = it.amount !== undefined ? Number(it.amount) : qty * rate;

      totalPieces += qty;
      totalAmount += amt;

      return {
        productId: it.productId,
        productName: it.productName,
        productCode: it.productCode,
        category: it.category || 'General',
        color: (it.color || '').trim(),
        size: (it.size || '').trim(),
        quantity: qty,
        unit: it.unit || 'Units',
        rate,
        amount: amt
      };
    });

    // 1. Create Stock Intake record in MongoDB
    const newIntake = await StockIntakeModel.create({
      intakeNo: finalIntakeNo,
      date: date || new Date().toISOString().split('T')[0],
      supplierName: supplierName.trim(),
      supplierPhone: (supplierPhone || '').trim(),
      vehicleNo: (vehicleNo || '').trim(),
      billOrInvoiceNo: (billOrInvoiceNo || '').trim(),
      receivedBy: (receivedBy || 'Warehouse Staff').trim(),
      branch,
      items: validatedItems,
      totalPieces,
      totalAmount,
      notes: (notes || '').trim(),
      status: 'received'
    });

    // 2. CRITICAL: Increase actual stock in Product collection for each item
    const categoryMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
    const updatedProducts: Array<{ id: string; name: string; oldStock: number; newStock: number }> = [];

    for (const it of validatedItems) {
      try {
        let product = null;

        // Try find by productId first
        if (it.productId) {
          product = await ProductModel.findById(it.productId);
        }

        // Fallback by product code
        if (!product && it.productCode) {
          product = await ProductModel.findOne({ code: it.productCode.toUpperCase() });
        }

        if (product) {
          const catConfig = categoryMap.get((product.category || '').toLowerCase());
          const hasVariants = !catConfig || catConfig.hasColors !== false || catConfig.hasSizes !== false;
          const oldStock = computeEffectiveProductStock(product, catConfig);

          // Update size-wise piece count
          if (it.size) {
            const sizeStocks = { ...(product.sizeStocks || {}) };
            sizeStocks[it.size] = (Number(sizeStocks[it.size]) || 0) + it.quantity;
            product.sizeStocks = sizeStocks;
            product.markModified('sizeStocks');

            // Also make sure sizes array includes this size
            if (Array.isArray(product.sizes) && !product.sizes.includes(it.size)) {
              product.sizes.push(it.size);
            }
          }

          // Update color + size piece count
          if (it.color && it.size) {
            const colorSizeStocks = { ...(product.colorSizeStocks || {}) };
            colorSizeStocks[it.color] = { ...(colorSizeStocks[it.color] || {}) };
            colorSizeStocks[it.color][it.size] = (Number(colorSizeStocks[it.color][it.size]) || 0) + it.quantity;
            product.colorSizeStocks = colorSizeStocks;
            product.markModified('colorSizeStocks');

            // Also ensure colors array includes this color
            if (Array.isArray(product.colors) && !product.colors.includes(it.color)) {
              product.colors.push(it.color);
            }
          }

          const newStock = hasVariants
            ? computeEffectiveProductStock(product, catConfig)
            : oldStock + it.quantity;
          product.stock = newStock;

          await product.save();

          updatedProducts.push({
            id: product._id.toString(),
            name: product.name,
            oldStock,
            newStock
          });
        }
      } catch (err) {
        console.error(`Error updating product stock for ${it.productCode}:`, err);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Stock intake ${finalIntakeNo} recorded! +${totalPieces} units added to godown stock.`,
      data: {
        id: newIntake._id.toString(),
        intakeNo: newIntake.intakeNo,
        date: newIntake.date,
        supplierName: newIntake.supplierName,
        totalPieces: newIntake.totalPieces,
        totalAmount: newIntake.totalAmount,
        updatedProducts
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to record stock intake';
    console.error('Save stock intake error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const rollbackStock = searchParams.get('rollback') === 'true';

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Intake ID is required' },
        { status: 400 }
      );
    }

    const intake = await StockIntakeModel.findById(id);
    if (!intake) {
      return NextResponse.json(
        { success: false, error: 'Stock intake entry not found' },
        { status: 404 }
      );
    }

    // If rollback is requested, deduct previously added stock
    if (rollbackStock && Array.isArray(intake.items)) {
      const categoryMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
      for (const it of intake.items) {
        try {
          const product = await ProductModel.findById(it.productId);
          if (product) {
            const catConfig = categoryMap.get((product.category || '').toLowerCase());
            const hasVariants = !catConfig || catConfig.hasColors !== false || catConfig.hasSizes !== false;
            if (it.size && product.sizeStocks && product.sizeStocks[it.size]) {
              product.sizeStocks[it.size] = Math.max(0, (Number(product.sizeStocks[it.size]) || 0) - it.quantity);
              product.markModified('sizeStocks');
            }
            if (it.color && it.size && product.colorSizeStocks?.[it.color]?.[it.size]) {
              product.colorSizeStocks[it.color][it.size] = Math.max(
                0,
                (Number(product.colorSizeStocks[it.color][it.size]) || 0) - it.quantity
              );
              product.markModified('colorSizeStocks');
            }
            product.stock = hasVariants
              ? computeEffectiveProductStock(product, catConfig)
              : Math.max(0, (Number(product.stock) || 0) - it.quantity);
            await product.save();
          }
        } catch (err) {
          console.error(`Rollback error for product ${it.productCode}:`, err);
        }
      }
    }

    await StockIntakeModel.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Stock intake entry deleted successfully!'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete stock intake';
    console.error('Delete stock intake error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

