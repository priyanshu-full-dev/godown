import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { SalesPersonModel, ISalesPerson } from '@/models/SalesPerson';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const sp = await SalesPersonModel.findById(id).lean<ISalesPerson>();
    if (!sp) {
      return NextResponse.json({ success: false, error: 'Sales person not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: sp._id.toString(),
        name: sp.name,
        phone: sp.phone || '',
        branch: sp.branch || 'Ranchi',
        isActive: sp.isActive !== false,
        notes: sp.notes || '',
        createdAt: sp.createdAt,
        updatedAt: sp.updatedAt
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await req.json();

    const { name, phone, branch, isActive, notes } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Sales person name is required.' },
        { status: 400 }
      );
    }

    const duplicate = await SalesPersonModel.findOne({ name: name.trim(), _id: { $ne: id } });
    if (duplicate) {
      return NextResponse.json(
        { success: false, error: `Sales person "${name.trim()}" already exists.` },
        { status: 409 }
      );
    }

    const updated = await SalesPersonModel.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        phone: phone?.trim() || '',
        branch: branch?.trim() || 'Ranchi',
        isActive: typeof isActive === 'boolean' ? isActive : true,
        notes: notes?.trim() || ''
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Sales person not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Sales person updated successfully.',
      data: {
        id: updated._id.toString(),
        name: updated.name,
        phone: updated.phone,
        branch: updated.branch,
        isActive: updated.isActive,
        notes: updated.notes,
        updatedAt: updated.updatedAt
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const deleted = await SalesPersonModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Sales person not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Sales person deleted successfully.'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

