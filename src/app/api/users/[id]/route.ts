import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser, UserRole, ALL_MENU_IDS } from '@/models/User';
import { normalizePhone, hashPassword, signToken, setAuthCookie } from '@/lib/auth';
import { getAuthUser } from '@/lib/api-auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const user = await UserModel.findById(id).select('-password').lean<Omit<IUser, 'password'>>();
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Ranchi',
        isActive: user.isActive !== false,
        allowedMenus: Array.isArray(user.allowedMenus) && user.allowedMenus.length > 0 
          ? (user.role === 'staff' ? user.allowedMenus.filter((m: string) => m !== 'overview') : user.allowedMenus)
          : ((user.role === 'super_admin' || user.role === 'admin') 
              ? [...ALL_MENU_IDS] 
              : (user.role === 'manager'
                  ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
                  : ['billing', 'parties', 'products'])),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const authUser = await getAuthUser(req);
    const { id } = await params;
    const body = await req.json();

    const user = await UserModel.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const { name, phone, password, role, branch, isActive, allowedMenus } = body;

    if (name && typeof name === 'string' && name.trim()) {
      user.name = name.trim();
    }

    if (phone && typeof phone === 'string') {
      const cleanPhone = normalizePhone(phone);
      if (cleanPhone.length < 10) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid 10-digit mobile number.' },
          { status: 400 }
        );
      }

      // Check if new phone belongs to another user
      const duplicate = await UserModel.findOne({ phone: cleanPhone, _id: { $ne: id } });
      if (duplicate) {
        return NextResponse.json(
          { success: false, error: `Mobile number ${cleanPhone} is already in use by another user.` },
          { status: 409 }
        );
      }
      user.phone = cleanPhone;
    }

    if (role && ['super_admin', 'admin', 'manager', 'staff'].includes(role)) {
      user.role = role as UserRole;
    }

    if (branch && typeof branch === 'string' && branch.trim() !== (user.branch || 'Ranchi')) {
      if (authUser?.role !== 'super_admin') {
        return NextResponse.json(
          { success: false, error: 'Only Super Admin has permission to change warehouse branch.' },
          { status: 403 }
        );
      }
      user.branch = branch.trim();
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
      if (!isActive) {
        user.currentRefreshTokenHash = undefined;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
    }

    if (Array.isArray(allowedMenus)) {
      let filtered = allowedMenus.filter((m: string) => ALL_MENU_IDS.includes(m as typeof ALL_MENU_IDS[number]));
      if (user.role === 'staff') {
        filtered = filtered.filter((m: string) => m !== 'overview');
      }
      user.allowedMenus = filtered;
    }

    // If new password provided, hash and update (and revoke old sessions)
    if (password && typeof password === 'string' && password.trim().length > 0) {
      if (password.length < 4) {
        return NextResponse.json(
          { success: false, error: 'Password must be at least 4 characters long.' },
          { status: 400 }
        );
      }
      user.password = await hashPassword(password);
      user.currentRefreshTokenHash = undefined;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }

    await user.save();

    const response = NextResponse.json({
      success: true,
      message: 'User updated successfully.',
      data: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch,
        isActive: user.isActive,
        allowedMenus: user.allowedMenus,
        updatedAt: user.updatedAt
      }
    });

    // If the user updating is updating their own account, immediately update their auth cookie while preserving remaining 8-hour window
    if (authUser && authUser.userId === user._id.toString()) {
      if (authUser.exp) {
        const remainingSeconds = authUser.exp - Math.floor(Date.now() / 1000);
        if (remainingSeconds > 0) {
          const newToken = await signToken({
            userId: user._id.toString(),
            phone: user.phone,
            name: user.name,
            role: user.role,
            branch: user.branch || 'Ranchi',
            allowedMenus: user.allowedMenus
          }, authUser.exp);
          setAuthCookie(response, newToken, req, remainingSeconds);
        }
      }
    }

    return response;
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

    const userToDelete = await UserModel.findById(id);
    if (!userToDelete) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Safety: ensure at least 1 admin remains in the system
    if (userToDelete.role === 'admin') {
      const adminCount = await UserModel.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return NextResponse.json(
          { success: false, error: 'Cannot delete the only remaining Admin account.' },
          { status: 400 }
        );
      }
    }

    await UserModel.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully.'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
