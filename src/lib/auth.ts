import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

export const AUTH_COOKIE_NAME = 'auth_token';
const JWT_SECRET = process.env.JWT_SECRET || 'godown-production-secret-jwt-key-2026-secure';
const encodedKey = new TextEncoder().encode(JWT_SECRET);

export interface TokenPayload {
  userId: string;
  phone: string;
  name: string;
  role: 'admin' | 'manager' | 'staff';
  branch: string;
  allowedMenus?: string[];
}

// Sign a secure JWT token (valid for 30 days)
export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(encodedKey);
}

// Verify a JWT token
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, encodedKey, {
      algorithms: ['HS256'],
    });
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

// Hash password with bcrypt
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

// Verify password with bcrypt
export async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(password, hashed);
}

// Set auth cookie in HTTP response
export function setAuthCookie(res: NextResponse, token: string, req?: Request): void {
  let isSecure = false;
  if (req) {
    const proto = req.headers.get('x-forwarded-proto');
    const host = req.headers.get('host') || '';
    if (proto === 'https') {
      isSecure = true;
    } else if (req.url && req.url.startsWith('https://')) {
      isSecure = true;
    } else if (process.env.NODE_ENV === 'production' && !host.includes('localhost') && !host.includes('127.0.0.1')) {
      isSecure = process.env.COOKIE_SECURE === 'true';
    }
  } else if (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true') {
    isSecure = true;
  }

  res.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  });
}

// Clear auth cookie in HTTP response
export function clearAuthCookie(res: NextResponse, req?: Request): void {
  let isSecure = false;
  if (req) {
    const proto = req.headers.get('x-forwarded-proto');
    if (proto === 'https' || (req.url && req.url.startsWith('https://'))) {
      isSecure = true;
    }
  }

  res.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

// Normalize Indian phone numbers (e.g. +91 98765 43210 -> 9876543210)
export function normalizePhone(rawPhone: string): string {
  if (!rawPhone) return '';
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

