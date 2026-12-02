import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/api-auth';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';
import {
  signAccessToken,
  signRefreshToken,
  setAuthCookie,
  setAuthCookies,
  getRefreshTokenFromReq,
  verifyToken,
  hashToken
} from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    let authUser = await getAuthUser(req);
    let refreshedViaRefreshCookie = false;

    // If access token expired/missing, inspect valid refresh token seamlessly
    if (!authUser) {
      const refreshToken = getRefreshTokenFromReq(req);
      if (refreshToken) {
        const verifiedRefresh = await verifyToken(refreshToken);
        if (verifiedRefresh && verifiedRefresh.tokenType === 'refresh' && verifiedRefresh.userId) {
          authUser = verifiedRefresh;
          refreshedViaRefreshCookie = true;
        }
      }
    }

    if (!authUser) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    await connectToDatabase();
    const user = await UserModel.findById(authUser.userId).select('-password').lean<IUser>();

    if (!user || user.isActive === false) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    // Verify tokenVersion if session was explicitly revoked
    if (
      refreshedViaRefreshCookie &&
      typeof user.tokenVersion === 'number' &&
      typeof authUser.tokenVersion === 'number' &&
      user.tokenVersion !== authUser.tokenVersion
    ) {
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

    // Issue fresh access & sliding refresh tokens if restored from refresh cookie, or keep active token synced
    if (refreshedViaRefreshCookie) {
      const newAccessToken = await signAccessToken({
        userId: user._id.toString(),
        phone: user.phone,
        name: user.name,
        role: user.role,
        branch: user.branch || 'Ranchi',
        allowedMenus: filteredMenus,
        menuOrder: user.menuOrder || []
      });
      const newRefreshToken = await signRefreshToken({
        userId: user._id.toString(),
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Ranchi',
        tokenVersion: user.tokenVersion || 0
      });
      const newHash = await hashToken(newRefreshToken);
      await UserModel.findByIdAndUpdate(user._id, { $set: { currentRefreshTokenHash: newHash } });
      setAuthCookies(response, newAccessToken, newRefreshToken, req);
    } else if (authUser.exp) {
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

