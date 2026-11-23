import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { PartyModel, IParty } from '@/models/Party';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const doc = await PartyModel.findById(id).lean<IParty>();
    if (!doc) {
      return NextResponse.json({ success: false, error: 'Party not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: doc._id.toString(),
        partyName: doc.partyName,
        mobileNo: doc.mobileNo || '',
        dispatchPerson: doc.dispatchPerson || '',
        salesPerson: doc.salesPerson || '',
        vehicleNo: doc.vehicleNo || '',
        freight: doc.freight || '',
        delivery: doc.delivery || '',
        address: doc.address || '',
        notes: doc.notes || '',
        branch: doc.branch || 'Ranchi',
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt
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

    const {
      partyName,
      mobileNo,
      dispatchPerson,
      salesPerson,
      vehicleNo,
      freight,
      delivery,
      address,
      notes,
      branch
    } = body;

    if (!partyName || typeof partyName !== 'string' || !partyName.trim()) {
      return NextResponse.json(
        { success: false, error: 'Party Name is required.' },
        { status: 400 }
      );
    }

    const updated = await PartyModel.findByIdAndUpdate(
      id,
      {
        partyName: partyName.trim(),
        mobileNo: mobileNo?.trim() || '',
        dispatchPerson: dispatchPerson?.trim() || '',
        salesPerson: salesPerson?.trim() || '',
        vehicleNo: vehicleNo?.trim() || '',
        freight: freight?.trim() || '',
        delivery: delivery?.trim() || '',
        address: address?.trim() || '',
        notes: notes?.trim() || '',
        branch: branch || 'Ranchi'
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Party not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updated._id.toString(),
        partyName: updated.partyName,
        mobileNo: updated.mobileNo,
        dispatchPerson: updated.dispatchPerson,
        salesPerson: updated.salesPerson,
        vehicleNo: updated.vehicleNo,
        freight: updated.freight,
        delivery: updated.delivery,
        address: updated.address,
        notes: updated.notes,
        branch: updated.branch,
        createdAt: updated.createdAt,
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

    const deleted = await PartyModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Party not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Party deleted successfully'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

