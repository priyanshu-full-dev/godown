import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, ALL_MENU_IDS } from '@/models/User';
import { getAuthUser } from '@/lib/api-auth';
import { signToken, setAuthCookie } from '@/lib/auth';

export async function PUT(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { menuOrder } = body;

    if (!Array.isArray(menuOrder)) {
      return NextResponse.json({ success: false, error: 'menuOrder must be an array of menu IDs' }, { status: 400 });
    }

    // Filter to only valid known menu IDs
    const cleanMenuOrder = menuOrder.filter((id: unknown) => typeof id === 'string' && ALL_MENU_IDS.includes(id as typeof ALL_MENU_IDS[number]));

    await connectToDatabase();
    const user = await UserModel.findByIdAndUpdate(
      authUser.userId,
      { $set: { menuOrder: cleanMenuOrder } },
      { new: true }
    );
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Menu order updated successfully',
      menuOrder: user.menuOrder
    });

    // Update session token with new menu order while preserving remaining 8-hour window
    if (authUser.exp) {
      const remainingSeconds = authUser.exp - Math.floor(Date.now() / 1000);
      if (remainingSeconds > 0) {
        const newToken = await signToken({
          userId: user._id.toString(),
          phone: user.phone,
          name: user.name,
          role: user.role,
          branch: user.branch || 'Ranchi',
          allowedMenus: user.allowedMenus,
          menuOrder: user.menuOrder
        }, authUser.exp);
        setAuthCookie(response, newToken, req, remainingSeconds);
      }
    }

    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update menu order';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
