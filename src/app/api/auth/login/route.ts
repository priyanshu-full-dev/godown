import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { UserModel, IUser } from '@/models/User';
import { 
  normalizePhone, 
  verifyPassword, 
  hashPassword, 
  signAccessToken, 
  signRefreshToken, 
  hashToken, 
  setAuthCookies 
} from '@/lib/auth';
import {
  checkLoginRateLimit,
  recordFailedLogin,
  resetLoginRateLimit,
  formatCooldownTime
} from '@/lib/rateLimit';

function getClientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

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

    const clientIp = getClientIp(req);

    // 1. Rate Limiting Check: Block immediately if 3 failed attempts already triggered lockout
    const rateCheck = await checkLoginRateLimit(cleanPhone, clientIp);
    if (rateCheck.isLocked) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Too many failed login attempts (3/3). Please wait ${formatCooldownTime(rateCheck.retryAfterSeconds)} before trying again.`,
          lockedOut: true,
          retryAfterSeconds: rateCheck.retryAfterSeconds,
          attemptsRemaining: 0
        },
        { 
          status: 429,
          headers: {
            'Retry-After': String(rateCheck.retryAfterSeconds)
          }
        }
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
          branch: 'Ranchi',
          isActive: true
        });

        const defaultAdminMenus = ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance', 'users'];
        const accessToken = await signAccessToken({
          userId: newAdmin._id.toString(),
          phone: newAdmin.phone,
          name: newAdmin.name,
          role: newAdmin.role,
          branch: newAdmin.branch,
          allowedMenus: defaultAdminMenus
        });

        const refreshToken = await signRefreshToken({
          userId: newAdmin._id.toString(),
          phone: newAdmin.phone,
          role: newAdmin.role,
          branch: newAdmin.branch,
          tokenVersion: 0
        });

        const refreshTokenHash = await hashToken(refreshToken);
        await UserModel.findByIdAndUpdate(newAdmin._id, {
          $set: { currentRefreshTokenHash: refreshTokenHash }
        });

        const response = NextResponse.json({
          success: true,
          isFirstTimeSetup: true,
          message: 'Admin account created & logged in successfully!',
          token: accessToken,
          refreshToken,
          user: {
            id: newAdmin._id.toString(),
            name: newAdmin.name,
            phone: newAdmin.phone,
            role: newAdmin.role,
            branch: newAdmin.branch,
            allowedMenus: defaultAdminMenus
          }
        });

        setAuthCookies(response, accessToken, refreshToken, req);
        await resetLoginRateLimit(cleanPhone, clientIp);
        return response;
      }

      // Record failed attempt for non-existent mobile number
      const failResult = await recordFailedLogin(cleanPhone, clientIp);
      if (failResult.isLocked) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Too many failed login attempts (3/3). Account temporarily locked for 5 minutes. Please wait before trying again.`,
            lockedOut: true,
            retryAfterSeconds: failResult.retryAfterSeconds,
            attemptsRemaining: 0
          },
          { 
            status: 429,
            headers: {
              'Retry-After': String(failResult.retryAfterSeconds)
            }
          }
        );
      }

      return NextResponse.json(
        { 
          success: false, 
          error: `Mobile number not found. ${failResult.attemptsRemaining} ${failResult.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining before lockout.`,
          lockedOut: false,
          attemptsRemaining: failResult.attemptsRemaining
        },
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
      // Record failed password attempt
      const failResult = await recordFailedLogin(cleanPhone, clientIp);
      if (failResult.isLocked) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Too many failed login attempts (3/3). Account temporarily locked for 5 minutes. Please wait before trying again.`,
            lockedOut: true,
            retryAfterSeconds: failResult.retryAfterSeconds,
            attemptsRemaining: 0
          },
          { 
            status: 429,
            headers: {
              'Retry-After': String(failResult.retryAfterSeconds)
            }
          }
        );
      }

      return NextResponse.json(
        { 
          success: false, 
          error: `Incorrect password. ${failResult.attemptsRemaining} ${failResult.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining before lockout.`,
          lockedOut: false,
          attemptsRemaining: failResult.attemptsRemaining
        },
        { status: 401 }
      );
    }

    // Successful login: reset rate limit attempts
    await resetLoginRateLimit(cleanPhone, clientIp);

    const userMenus = user.allowedMenus && user.allowedMenus.length > 0 
      ? user.allowedMenus 
      : ((user.role === 'super_admin' || user.role === 'admin') 
          ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance', 'users'] 
          : (user.role === 'manager'
              ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
              : ['billing', 'parties', 'products']));

    // Enforce rule: Overview is strictly only visible to admin, manager, and super_admin
    const filteredMenus = (user.role === 'staff')
      ? userMenus.filter((m: string) => m !== 'overview')
      : userMenus;

    const accessToken = await signAccessToken({
      userId: user._id.toString(),
      phone: user.phone,
      name: user.name,
      role: user.role,
      branch: user.branch || 'Ranchi',
      allowedMenus: filteredMenus
    });

    const refreshToken = await signRefreshToken({
      userId: user._id.toString(),
      phone: user.phone,
      role: user.role,
      branch: user.branch || 'Ranchi',
      tokenVersion: user.tokenVersion || 0
    });

    const refreshTokenHash = await hashToken(refreshToken);
    await UserModel.findByIdAndUpdate(user._id, {
      $set: { currentRefreshTokenHash: refreshTokenHash }
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login successful!',
      token: accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        role: user.role,
        branch: user.branch || 'Ranchi',
        allowedMenus: filteredMenus
      }
    });

    setAuthCookies(response, accessToken, refreshToken, req);
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Login failed';
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

