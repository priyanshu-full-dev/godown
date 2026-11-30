import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { PartyModel, IParty } from '@/models/Party';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';

    const filter: Record<string, unknown> = {};
    if (query) {
      filter.$or = [
        { partyName: { $regex: query, $options: 'i' } },
        { mobileNo: { $regex: query, $options: 'i' } },
        { dispatchPerson: { $regex: query, $options: 'i' } },
        { salesPerson: { $regex: query, $options: 'i' } },
        { vehicleNo: { $regex: query, $options: 'i' } },
        { delivery: { $regex: query, $options: 'i' } },
        { freight: { $regex: query, $options: 'i' } }
      ];
    }

    const parties = await PartyModel.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean<IParty[]>();

    const formatted = parties.map((doc) => ({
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
    }));

    return NextResponse.json({
      success: true,
      data: formatted
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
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

    const newParty = await PartyModel.create({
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
    });

    return NextResponse.json({
      success: true,
      data: {
        id: newParty._id.toString(),
        partyName: newParty.partyName,
        mobileNo: newParty.mobileNo,
        dispatchPerson: newParty.dispatchPerson,
        salesPerson: newParty.salesPerson,
        vehicleNo: newParty.vehicleNo,
        freight: newParty.freight,
        delivery: newParty.delivery,
        address: newParty.address,
        notes: newParty.notes,
        branch: newParty.branch,
        createdAt: newParty.createdAt,
        updatedAt: newParty.updatedAt
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

