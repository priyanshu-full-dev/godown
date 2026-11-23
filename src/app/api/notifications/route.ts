import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AuditNotificationModel } from '@/models/AuditNotification';
import { getCurrentUserFromReq } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const currentUser = await getCurrentUserFromReq(req);
    // Allow super_admin or admin
    const isSuperOrAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
    if (!isSuperOrAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 40));
    const type = searchParams.get('type');

    const query: Record<string, unknown> = {};
    if (type && type !== 'all') {
      if (type === 'categories') {
        query.type = { $in: ['category_create', 'category_delete'] };
      } else if (type === 'products') {
        query.type = { $in: ['product_delete', 'product_create', 'product_update'] };
      } else if (type === 'challans') {
        query.type = { $in: ['challan_create', 'challan_delete'] };
      } else {
        query.type = type;
      }
    }

    const [notifications, unreadCount] = await Promise.all([
      AuditNotificationModel.find(query).sort({ createdAt: -1 }).limit(limit).lean(),
      AuditNotificationModel.countDocuments({ isRead: false })
    ]);

    const formatted = notifications.map(doc => ({
      id: doc._id.toString(),
      title: doc.title,
      description: doc.description,
      type: doc.type,
      actor: doc.actor,
      payload: doc.payload,
      isUndone: Boolean(doc.isUndone),
      undoneAt: doc.undoneAt ? doc.undoneAt.toISOString() : undefined,
      undoneBy: doc.undoneBy,
      isRead: Boolean(doc.isRead),
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString()
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
      unreadCount
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching audit notifications:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const currentUser = await getCurrentUserFromReq(req);
    const isSuperOrAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
    if (!isSuperOrAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const body = await req.json();
    const { notificationId, markAll } = body;

    if (markAll) {
      await AuditNotificationModel.updateMany({ isRead: false }, { $set: { isRead: true } });
      return NextResponse.json({ success: true, message: 'All notifications marked as read' });
    }

    if (notificationId) {
      await AuditNotificationModel.findByIdAndUpdate(notificationId, { $set: { isRead: true } });
      return NextResponse.json({ success: true, message: 'Notification marked as read' });
    }

    return NextResponse.json({ success: false, error: 'notificationId or markAll is required' }, { status: 400 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Update failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

