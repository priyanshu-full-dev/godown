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
        { success: false, error: 'Mobile number aur password zaroori hain.' },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(rawPhone);
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Kripya 10-digit valid mobile number enter karein.' },
        { status: 400 }
      );
    }

    // Check if any user exists in the database
    const totalUsers = await UserModel.countDocuments({});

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

      const token = await signToken({
        userId: newAdmin._id.toString(),
        phone: newAdmin.phone,
        name: newAdmin.name,
        role: newAdmin.role,
        branch: newAdmin.branch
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
          branch: newAdmin.branch
        }
      });

      setAuthCookie(response, token);
      return response;
    }

    // Normal login flow
    const user = await UserModel.findOne({ phone: cleanPhone }).lean<IUser>();

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Yeh mobile number registered nahi hai. Kripya number check karein ya sign up karein.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: 'Aapka account disabled hai. Kripya admin se sampark karein.' },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: 'Galat password. Kripya dubara koshish karein.' },
        { status: 401 }
      );
    }

    const token = await signToken({
      userId: user._id.toString(),
      phone: user.phone,
      name: user.name,
      role: user.role,
      branch: user.branch || 'Delhi'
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
        branch: user.branch || 'Delhi'
      }
    });

    setAuthCookie(response, token);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Login failed';
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

