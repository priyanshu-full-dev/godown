import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/api-auth';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';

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

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Delhi',
        allowedMenus: user.allowedMenus || ['billing', 'parties', 'products', 'attendance', 'users']
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Auth verification error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

