import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';
import { 
  normalizePhone, 
  hashPassword, 
  signToken, 
  setAuthCookie 
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { name, phone: rawPhone, password, role = 'admin', branch = 'Delhi' } = body;

    if (!rawPhone || !password || !name) {
      return NextResponse.json(
        { success: false, error: 'Name, mobile number aur password teeno zaroori hain.' },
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

    if (password.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Password kam se kam 4 characters ka hona chahiye.' },
        { status: 400 }
      );
    }

    const existingUser = await UserModel.findOne({ phone: cleanPhone }).lean<IUser>();
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Yeh mobile number pehle se registered hai. Kripya login karein.' },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);
    const newUser = await UserModel.create({
      phone: cleanPhone,
      name: name.trim(),
      password: hashedPassword,
      role: ['admin', 'manager', 'staff'].includes(role) ? role : 'admin',
      branch: branch || 'Delhi',
      isActive: true
    });

    const token = await signToken({
      userId: newUser._id.toString(),
      phone: newUser.phone,
      name: newUser.name,
      role: newUser.role,
      branch: newUser.branch
    });

    const response = NextResponse.json({
      success: true,
      message: 'Account successfully registered!',
      token,
      user: {
        id: newUser._id.toString(),
        name: newUser.name,
        phone: newUser.phone,
        role: newUser.role,
        branch: newUser.branch
      }
    });

    setAuthCookie(response, token);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    console.error('Registration error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
