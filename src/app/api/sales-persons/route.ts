import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { SalesPersonModel, ISalesPerson } from '@/models/SalesPerson';
import { ChallanModel, IChallan } from '@/models/Challan';
import { PartyModel, IParty } from '@/models/Party';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    // Auto seed if empty
    const count = await SalesPersonModel.countDocuments();
    if (count === 0) {
      try {
        const seedNames = new Set<string>();

        // Check challans
        const challans = await ChallanModel.find({ salesPerson: { $exists: true, $ne: '' } }).lean<IChallan[]>();
        for (const c of challans) {
          if (c.salesPerson && c.salesPerson.trim()) {
            seedNames.add(c.salesPerson.trim());
          }
        }

        // Check parties
        const parties = await PartyModel.find({ salesPerson: { $exists: true, $ne: '' } }).lean<IParty[]>();
        for (const p of parties) {
          if (p.salesPerson && p.salesPerson.trim()) {
            seedNames.add(p.salesPerson.trim());
          }
        }

        // Fallbacks
        seedNames.add('Tehseen Sir');
        seedNames.add('Pushpranjan Sir');

        const docs = Array.from(seedNames).map((name) => ({
          name,
          phone: '',
          branch: 'Ranchi',
          isActive: true,
          notes: 'Warehouse Sales Representative'
        }));

        await SalesPersonModel.insertMany(docs);
      } catch (seedErr) {
        console.error('Auto seed sales persons notice:', seedErr);
      }
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';

    const filter: Record<string, unknown> = {};
    if (query) {
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { phone: { $regex: query, $options: 'i' } },
        { branch: { $regex: query, $options: 'i' } }
      ];
    }

    const list = await SalesPersonModel.find(filter)
      .sort({ name: 1 })
      .lean<ISalesPerson[]>();

    const formatted = list.map((sp) => ({
      id: sp._id.toString(),
      name: sp.name,
      phone: sp.phone || '',
      branch: sp.branch || 'Ranchi',
      isActive: sp.isActive !== false,
      notes: sp.notes || '',
      createdAt: sp.createdAt,
      updatedAt: sp.updatedAt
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

    const { name, phone = '', branch = 'Ranchi', isActive = true, notes = '' } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Sales person name is required.' },
        { status: 400 }
      );
    }

    // Check duplicate
    const existing = await SalesPersonModel.findOne({ name: name.trim() });
    if (existing) {
      return NextResponse.json(
        { success: false, error: `Sales person "${name.trim()}" already exists.` },
        { status: 409 }
      );
    }

    const created = await SalesPersonModel.create({
      name: name.trim(),
      phone: phone?.trim() || '',
      branch: branch?.trim() || 'Ranchi',
      isActive: Boolean(isActive),
      notes: notes?.trim() || ''
    });

    return NextResponse.json({
      success: true,
      message: 'Sales person created successfully.',
      data: {
        id: created._id.toString(),
        name: created.name,
        phone: created.phone,
        branch: created.branch,
        isActive: created.isActive,
        notes: created.notes,
        createdAt: created.createdAt
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

