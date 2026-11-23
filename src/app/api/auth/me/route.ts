import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/api-auth';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';
import { signAccessToken, setAuthCookie } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    await connectToDatabase();
    const user = await UserModel.findById(authUser.userId).select('-password').lean<IUser>();

    if (!user || !user.isActive) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    // Automatically ensure the primary Warehouse Admin is assigned super_admin role
    if (user.phone === '9876543210' || user.name === 'Warehouse Admin') {
      if (user.role !== 'super_admin') {
        await UserModel.findByIdAndUpdate(user._id, { $set: { role: 'super_admin' } });
        user.role = 'super_admin';
      }
    }

    const resolvedMenus = (Array.isArray(user.allowedMenus) && user.allowedMenus.length > 0)
      ? user.allowedMenus
      : ((user.role === 'super_admin' || user.role === 'admin')
          ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance', 'users']
          : (user.role === 'manager'
              ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
              : ['billing', 'parties', 'products']));

    // Enforce rule: Overview is strictly only visible to admin, manager, and super_admin
    const filteredMenus = (user.role === 'staff')
      ? resolvedMenus.filter((m: string) => m !== 'overview')
      : resolvedMenus;

    const response = NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Ranchi',
        allowedMenus: filteredMenus,
        menuOrder: user.menuOrder || []
      }
    });

    // Keep JWT cookie fresh and synced if permissions or role changed in MongoDB
    // Preserve the original 8-hour login expiration window
    if (authUser.exp) {
      const remainingSeconds = authUser.exp - Math.floor(Date.now() / 1000);
      if (remainingSeconds > 0) {
        const newToken = await signAccessToken({
          userId: user._id.toString(),
          phone: user.phone,
          name: user.name,
          role: user.role,
          branch: user.branch || 'Ranchi',
          allowedMenus: filteredMenus,
          menuOrder: user.menuOrder || []
        }, authUser.exp);
        setAuthCookie(response, newToken, req, remainingSeconds);
      }
    }

    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Auth verification error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

