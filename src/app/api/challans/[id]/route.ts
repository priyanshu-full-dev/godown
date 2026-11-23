import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ChallanModel, IChallan } from '@/models/Challan';
import { getCurrentUserFromReq } from '@/lib/auth';
import { logAuditNotification } from '@/lib/auditNotification';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const doc = await ChallanModel.findById(id).lean<IChallan>();
    if (!doc) {
      return NextResponse.json({ success: false, error: 'Challan not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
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

    const deleted = await ChallanModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Challan not found' }, { status: 404 });
    }

    // Log audit notification for Super Admin
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'challan_delete',
      title: 'Challan Deleted',
      description: `${currentUser?.name || 'A user'} deleted Challan #${deleted.challanNo} (${deleted.partyName})`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        challanId: deleted._id.toString(),
        challan: deleted
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Challan deleted successfully.'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Delete error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

