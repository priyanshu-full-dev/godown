import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentUserFromReq } from '@/lib/auth';
import { undoAuditAction } from '@/lib/auditNotification';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const currentUser = await getCurrentUserFromReq(req);
    const isSuperOrAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
    if (!isSuperOrAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required to undo changes.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { notificationId } = body;

    if (!notificationId) {
      return NextResponse.json(
        { success: false, error: 'notificationId is required' },
        { status: 400 }
      );
    }

    const undoneBy = currentUser?.name ? `${currentUser.name} (${currentUser.role || 'Super Admin'})` : 'Super Admin';
    const result = await undoAuditAction(notificationId, undoneBy);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Undo operation failed';
    console.error('Error undoing audit action:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

