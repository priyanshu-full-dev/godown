import { NextResponse } from 'next/server';
import { clearAuthCookies, getCurrentUserFromReq, getRefreshTokenFromReq, verifyToken } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel } from '@/models/User';

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const currentUser = await getCurrentUserFromReq(req);
    let userId = currentUser?.userId;
    if (!userId) {
      const refreshToken = getRefreshTokenFromReq(req);
      if (refreshToken) {
        const verifiedRefresh = await verifyToken(refreshToken);
        if (verifiedRefresh?.userId) {
          userId = verifiedRefresh.userId;
        }
      }
    }
    if (userId) {
      // Invalidate current refresh token and increment session version
      await UserModel.findByIdAndUpdate(userId, {
        $set: { currentRefreshTokenHash: null },
        $inc: { tokenVersion: 1 }
      });
    }
  } catch (err) {
    console.warn('Logout DB invalidation notice:', err);
  }

  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully.'
  });
  clearAuthCookies(response, req);
  return response;
}

