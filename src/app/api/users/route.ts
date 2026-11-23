import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser, UserRole, ALL_MENU_IDS } from '@/models/User';
import { normalizePhone, hashPassword } from '@/lib/auth';
import { getAuthUser } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const canAccess = authUser.role === 'admin' || authUser.role === 'super_admin' || authUser.allowedMenus?.includes('users');
    if (!canAccess) {
      return NextResponse.json({ success: false, error: 'Forbidden: You do not have permission to view users.' }, { status: 403 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const role = searchParams.get('role') || '';

    const filter: Record<string, unknown> = {};
    if (role && ['super_admin', 'admin', 'manager', 'staff'].includes(role)) {
      filter.role = role;
    }
    if (query) {
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { phone: { $regex: query, $options: 'i' } },
        { branch: { $regex: query, $options: 'i' } }
      ];
    }

    const users = await UserModel.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean<Omit<IUser, 'password'>[]>();

    const formatted = users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      phone: u.phone,
      role: u.role,
      branch: u.branch || 'Ranchi',
      isActive: u.isActive !== false,
      allowedMenus: Array.isArray(u.allowedMenus) && u.allowedMenus.length > 0 
        ? (u.role === 'staff' ? u.allowedMenus.filter((m: string) => m !== 'overview') : u.allowedMenus)
        : ((u.role === 'super_admin' || u.role === 'admin') 
            ? [...ALL_MENU_IDS] 
            : (u.role === 'manager'
                ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
                : ['billing', 'parties', 'products'])),
      createdAt: u.createdAt,
      updatedAt: u.updatedAt
    }));

    return NextResponse.json({
      success: true,
      data: formatted
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'super_admin' && !authUser.allowedMenus?.includes('users'))) {
      return NextResponse.json({ success: false, error: 'Forbidden: Only administrators can create users.' }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();

    const { 
      name, 
      phone, 
      password, 
      role = 'staff', 
      branch = 'Ranchi', 
      isActive = true,
      allowedMenus 
    } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Full name is required.' },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Mobile number is required.' },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || password.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 4 characters long.' },
        { status: 400 }
      );
    }

    const validRoles: UserRole[] = ['super_admin', 'admin', 'manager', 'staff'];
    const assignedRole: UserRole = validRoles.includes(role as UserRole) ? (role as UserRole) : 'staff';

    // Check if phone already registered
    const existing = await UserModel.findOne({ phone: cleanPhone });
    if (existing) {
      return NextResponse.json(
        { success: false, error: `A user with mobile number ${cleanPhone} already exists.` },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    // Validate menus or set defaults
    let finalMenus: string[] = [];
    if (Array.isArray(allowedMenus) && allowedMenus.length > 0) {
      finalMenus = allowedMenus.filter((m: string) => ALL_MENU_IDS.includes(m as typeof ALL_MENU_IDS[number]));
    }
    if (finalMenus.length === 0) {
      finalMenus = (assignedRole === 'super_admin' || assignedRole === 'admin') 
        ? [...ALL_MENU_IDS] 
        : (assignedRole === 'manager'
            ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
            : ['billing', 'parties', 'products']);
    }

    // Overview is strictly prohibited for staff
    if (assignedRole === 'staff') {
      finalMenus = finalMenus.filter((m: string) => m !== 'overview');
    }

    const newUser = await UserModel.create({
      name: name.trim(),
      phone: cleanPhone,
      password: hashedPassword,
      role: assignedRole,
      branch: branch?.trim() || 'Ranchi',
      isActive: Boolean(isActive),
      allowedMenus: finalMenus
    });

    return NextResponse.json({
      success: true,
      message: 'User created successfully.',
      data: {
        id: newUser._id.toString(),
        name: newUser.name,
        phone: newUser.phone,
        role: newUser.role,
        branch: newUser.branch,
        isActive: newUser.isActive,
        allowedMenus: newUser.allowedMenus,
        createdAt: newUser.createdAt
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
