import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ChallanModel, IChallan } from '@/models/Challan';
import { ProductModel } from '@/models/Product';
import { CategoryModel, ICategory } from '@/models/Category';
import { getCurrentUserFromReq } from '@/lib/auth';
import { logAuditNotification } from '@/lib/auditNotification';
import { applyChallanVariantDelta, buildCategoryConfigMap } from '@/lib/productStock';

const STARTING_CHALLAN_NUMBER = 101;

async function getNextChallanNumber(): Promise<string> {
  const existing = await ChallanModel.find({}, { challanNo: 1 }).lean<Pick<IChallan, 'challanNo'>[]>();
  let maxNo = STARTING_CHALLAN_NUMBER - 1;
  for (const doc of existing) {
    const trimmed = (doc.challanNo || '').trim();
    if (/^\d+$/.test(trimmed)) {
      const parsed = parseInt(trimmed, 10);
      if (parsed > maxNo) {
        maxNo = parsed;
      }
    }
  }
  return String(maxNo + 1);
}

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const filterType = searchParams.get('type') || '';

    const filter: Record<string, unknown> = {};
    if (filterType) {
      filter.type = filterType;
    }
    if (query) {
      filter.$or = [
        { partyName: { $regex: query, $options: 'i' } },
        { challanNo: { $regex: query, $options: 'i' } },
        { mobileNo: { $regex: query, $options: 'i' } },
        { vehicleNo: { $regex: query, $options: 'i' } },
        { delivery: { $regex: query, $options: 'i' } },
        { 'items.code': { $regex: query, $options: 'i' } }
      ];
    }

    const challans = await ChallanModel.find(filter)
      .sort({ createdAt: -1 })
      .lean<IChallan[]>();

    // Calculate next sequential Challan Number starting from 101
    const nextChallanNo = await getNextChallanNumber();

    const formatted = challans.map((doc) => ({
      id: doc._id.toString(),
      challanNo: doc.challanNo,
      date: doc.date,
      partyName: doc.partyName,
      dispatchPerson: doc.dispatchPerson || '',
      salesPerson: doc.salesPerson || '',
      mobileNo: doc.mobileNo || '',
      vehicleNo: doc.vehicleNo || '',
      freight: doc.freight || '',
      delivery: doc.delivery || '',
      type: doc.type || 'challan',
      items: doc.items || [],
      totalPieces: doc.totalPieces || 0,
      subtotal: doc.subtotal || 0,
      discount: doc.discount || 0,
      totalAmount: doc.totalAmount || 0,
      notes: doc.notes || '',
      status: doc.status || 'issued',
      branch: doc.branch || 'Ranchi',
      createdAt: doc.createdAt
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
      nextChallanNo
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching challans:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const {
      date,
      partyName,
      dispatchPerson,
      salesPerson,
      mobileNo,
      vehicleNo,
      freight,
      delivery,
      type = 'challan',
      items = [],
      subtotal = 0,
      discount = 0,
      totalAmount = 0,
      notes = '',
      deductStock = true,
      branch = 'Ranchi'
    } = body;

    if (!partyName || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Party Name and at least one item are required.' },
        { status: 400 }
      );
    }

    // Auto-calculate total pieces
    interface RawItem {
      productId?: string;
      code: string;
      size: string;
      batch?: string;
      rate?: number;
      grade?: string;
      pc?: number;
      amount?: number;
    }

    const totalPieces = items.reduce((sum: number, it: RawItem) => sum + (Number(it.pc) || 0), 0);
    const computedTotalAmount = totalAmount || items.reduce((sum: number, it: RawItem) => sum + (Number(it.amount) || (Number(it.rate) * Number(it.pc)) || 0), 0);

    // Assign sequential fixed Challan Number starting at 101
    const assignedChallanNo = await getNextChallanNumber();

    // Save Challan
    const newChallan = await ChallanModel.create({
      challanNo: assignedChallanNo,
      date: date || new Date().toISOString().split('T')[0],
      partyName: partyName.trim(),
      dispatchPerson: (dispatchPerson || '').trim(),
      salesPerson: (salesPerson || '').trim(),
      mobileNo: (mobileNo || '').trim(),
      vehicleNo: (vehicleNo || '').trim(),
      freight: (freight || '').trim(),
      delivery: (delivery || '').trim(),
      type,
      items,
      totalPieces,
      subtotal: subtotal || computedTotalAmount,
      discount: discount || 0,
      totalAmount: computedTotalAmount - (discount || 0),
      notes: (notes || '').trim(),
      status: 'issued',
      branch
    });

    // Optionally deduct stock from products collection if productId matches
    if (deductStock) {
      const catMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
      for (const item of items) {
        if (item.productId && item.pc > 0) {
          try {
            const product = await ProductModel.findById(item.productId);
            if (product) {
              const catConfig = catMap.get((product.category || '').toLowerCase());
              const next = applyChallanVariantDelta(product, item, -1, catConfig);
              product.stock = next.stock;
              product.sizeStocks = next.sizeStocks;
              product.colorSizeStocks = next.colorSizeStocks;
              product.markModified('sizeStocks');
              product.markModified('colorSizeStocks');
              await product.save();
            }
          } catch (err) {
            console.warn(`Failed to deduct stock for product ${item.productId}:`, err);
          }
        }
      }
    }

    // Log audit notification for Super Admin
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'challan_create',
      title: 'Challan Issued',
      description: `${currentUser?.name || newChallan.salesPerson || 'A user'} generated Challan #${newChallan.challanNo} for "${newChallan.partyName}" (${newChallan.totalPieces} pc • ₹${newChallan.totalAmount.toLocaleString('en-IN')})`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || newChallan.salesPerson || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        challanId: newChallan._id.toString(),
        challanNo: newChallan.challanNo,
        partyName: newChallan.partyName,
        items: newChallan.items,
        totalPieces: newChallan.totalPieces,
        totalAmount: newChallan.totalAmount,
        deductStock
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Challan created successfully!',
      data: {
        id: newChallan._id.toString(),
        challanNo: newChallan.challanNo,
        partyName: newChallan.partyName,
        totalPieces: newChallan.totalPieces,
        totalAmount: newChallan.totalAmount
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save challan';
    console.error('Save challan error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

