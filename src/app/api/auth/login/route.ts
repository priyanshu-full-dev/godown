import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';
import { 
  normalizePhone, 
  verifyPassword, 
  hashPassword, 
  signToken, 
  setAuthCookie 
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { phone: rawPhone, password } = body;

    if (!rawPhone || !password) {
      return NextResponse.json(
        { success: false, error: 'Mobile number and password are required.' },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(rawPhone);
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    // Fast direct index lookup for the user
    const user = await UserModel.findOne({ phone: cleanPhone }).lean<IUser>();

    // If user does not exist, check if this is the very first time setup
    if (!user) {
      const totalUsers = await UserModel.estimatedDocumentCount();

      // If completely first run (no users exist in DB), auto-create the initial Admin account!
      if (totalUsers === 0) {
        const hashedPassword = await hashPassword(password);
        const newAdmin = await UserModel.create({
          phone: cleanPhone,
          name: 'Warehouse Admin',
          password: hashedPassword,
          role: 'admin',
          branch: 'Delhi',
          isActive: true
        });

        const defaultAdminMenus = ['billing', 'parties', 'products', 'attendance', 'users'];
        const token = await signToken({
          userId: newAdmin._id.toString(),
          phone: newAdmin.phone,
          name: newAdmin.name,
          role: newAdmin.role,
          branch: newAdmin.branch,
          allowedMenus: defaultAdminMenus
        });

        const response = NextResponse.json({
          success: true,
          isFirstTimeSetup: true,
          message: 'Admin account created & logged in successfully!',
          token,
          user: {
            id: newAdmin._id.toString(),
            name: newAdmin.name,
            phone: newAdmin.phone,
            role: newAdmin.role,
            branch: newAdmin.branch,
            allowedMenus: defaultAdminMenus
          }
        });

        setAuthCookie(response, token, req);
        return response;
      }

      return NextResponse.json(
        { success: false, error: 'Mobile number not found. Please verify your credentials.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: 'Your account has been deactivated. Please contact the administrator.' },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: 'Incorrect password. Please try again.' },
        { status: 401 }
      );
    }

    const userMenus = user.allowedMenus && user.allowedMenus.length > 0 
      ? user.allowedMenus 
      : (user.role === 'admin' ? ['billing', 'parties', 'products', 'attendance', 'users'] : ['billing', 'parties', 'products']);

    const token = await signToken({
      userId: user._id.toString(),
      phone: user.phone,
      name: user.name,
      role: user.role,
      branch: user.branch || 'Delhi',
      allowedMenus: userMenus
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Delhi',
        allowedMenus: userMenus
      }
    });

    setAuthCookie(response, token, req);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Login failed';
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

