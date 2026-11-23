import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, ALL_MENU_IDS } from '@/models/User';
import {
  signAccessToken,
  signRefreshToken,
  verifyToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
  getRefreshTokenFromReq
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    // 1. Extract refresh token from httpOnly cookie or JSON body
    let refreshToken = getRefreshTokenFromReq(req);
    if (!refreshToken) {
      try {
        const body = await req.json();
        refreshToken = body?.refreshToken || null;
      } catch {
        // Body was empty or not JSON
      }
    }

    if (!refreshToken) {
      const response = NextResponse.json(
        { success: false, error: 'No refresh token provided.' },
        { status: 401 }
      );
      clearAuthCookies(response, req);
      return response;
    }

    // 2. Verify JWT cryptographic signature & expiration
    const verified = await verifyToken(refreshToken);
    if (!verified || verified.tokenType !== 'refresh' || !verified.userId) {
      const response = NextResponse.json(
        { success: false, error: 'Refresh token expired or invalid. Please log in again.' },
        { status: 401 }
      );
      clearAuthCookies(response, req);
      return response;
    }

    // 3. Find user in MongoDB and verify real-time status
    const user = await UserModel.findById(verified.userId);
    if (!user || user.isActive === false) {
      const response = NextResponse.json(
        { success: false, error: 'User account is deactivated or no longer exists.' },
        { status: 401 }
      );
      clearAuthCookies(response, req);
      return response;
    }

    // 4. Check tokenVersion (invalidated when password changes or sessions are revoked)
    if (
      typeof user.tokenVersion === 'number' &&
      typeof verified.tokenVersion === 'number' &&
      user.tokenVersion !== verified.tokenVersion
    ) {
      const response = NextResponse.json(
        { success: false, error: 'Session was revoked. Please log in again.' },
        { status: 401 }
      );
      clearAuthCookies(response, req);
      return response;
    }

    // 5. Enforce Single-Use Refresh Token Rotation (Detect Replay Attacks)
    const incomingHash = await hashToken(refreshToken);
    if (user.currentRefreshTokenHash && user.currentRefreshTokenHash !== incomingHash) {
      // Replay / Theft detected: Invalidate all sessions immediately!
      await UserModel.findByIdAndUpdate(user._id, {
        $inc: { tokenVersion: 1 },
        $unset: { currentRefreshTokenHash: 1 }
      });

      console.warn(`[Security Alert] Refresh token reuse detected for user ${user.phone}. All sessions terminated.`);
      const response = NextResponse.json(
        { success: false, error: 'Security warning: Refresh token reuse detected. All sessions terminated.' },
        { status: 401 }
      );
      clearAuthCookies(response, req);
      return response;
    }

    // 6. Generate NEW 30-minute Access Token & Rotated 7-day Refresh Token
    const userRole = user.role;
    const resolvedMenus = (Array.isArray(user.allowedMenus) && user.allowedMenus.length > 0)
      ? user.allowedMenus
      : ((userRole === 'super_admin' || userRole === 'admin')
          ? [...ALL_MENU_IDS]
          : (userRole === 'manager'
              ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
              : ['billing', 'parties', 'products']));

    const filteredMenus = (userRole === 'staff')
      ? resolvedMenus.filter((m: string) => m !== 'overview')
      : resolvedMenus;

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

    // 7. Store new refresh token hash in MongoDB
    const newRefreshTokenHash = await hashToken(newRefreshToken);
    await UserModel.findByIdAndUpdate(user._id, {
      $set: { currentRefreshTokenHash: newRefreshTokenHash }
    });

    const response = NextResponse.json({
      success: true,
      message: 'Token refreshed successfully.',
      token: newAccessToken,
      refreshToken: newRefreshToken,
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

    // Set both cookies on response (Access: 30m, Refresh: 7d)
    setAuthCookies(response, newAccessToken, newRefreshToken, req);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Token refresh failed';
    console.error('Refresh token error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
