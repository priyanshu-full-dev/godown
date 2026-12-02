import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

export const AUTH_COOKIE_NAME = 'auth_token';
export const REFRESH_COOKIE_NAME = 'refresh_token';

// Access token lifespan: 1 hour (auto-refreshed seamlessly in background & on 401)
export const ACCESS_TOKEN_EXPIRATION_TIME = '1h';
export const ACCESS_TOKEN_MAX_AGE_SECONDS = 60 * 60; // 3,600 seconds (1 hour)

// Refresh token lifespan: 30 days sliding session (only cleared on explicit logout)
export const REFRESH_TOKEN_EXPIRATION_TIME = '30d';
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 2,592,000 seconds (30 days)

// Backward compatibility alias
export const TOKEN_EXPIRATION_TIME = ACCESS_TOKEN_EXPIRATION_TIME;
export const TOKEN_MAX_AGE_SECONDS = ACCESS_TOKEN_MAX_AGE_SECONDS;

const JWT_SECRET = process.env.JWT_SECRET || 'godown-production-secret-jwt-key-2026-secure';
const encodedKey = new TextEncoder().encode(JWT_SECRET);

export interface TokenPayload {
  userId: string;
  phone: string;
  name: string;
  role: 'super_admin' | 'admin' | 'manager' | 'staff';
  branch: string;
  allowedMenus?: string[];
  menuOrder?: string[];
  tokenType?: 'access' | 'refresh';
  tokenVersion?: number;
  jti?: string;
  iat?: number;
  exp?: number;
}

// Compute SHA-256 fingerprint for stored refresh token rotation
export async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Sign a 30-minute Access Token
export async function signAccessToken(
  payload: Omit<TokenPayload, 'tokenType'>,
  expiresIn: string | number = ACCESS_TOKEN_EXPIRATION_TIME
): Promise<string> {
  const jwt = new SignJWT({ ...payload, tokenType: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt();

  if (typeof expiresIn === 'number') {
    if (expiresIn < 1_000_000_000) {
      jwt.setExpirationTime(Math.floor(Date.now() / 1000) + expiresIn);
    } else {
      jwt.setExpirationTime(expiresIn);
    }
  } else {
    jwt.setExpirationTime(expiresIn);
  }

  return jwt.sign(encodedKey);
}

// Sign a 7-day Refresh Token with unique jti identifier
export async function signRefreshToken(
  payload: Pick<TokenPayload, 'userId' | 'phone' | 'role' | 'branch'> & { tokenVersion?: number },
  expiresIn: string | number = REFRESH_TOKEN_EXPIRATION_TIME
): Promise<string> {
  const randomJti = typeof crypto !== 'undefined' && crypto.randomUUID 
    ? crypto.randomUUID() 
    : `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  const jwt = new SignJWT({ ...payload, tokenType: 'refresh', jti: randomJti })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt();

  if (typeof expiresIn === 'number') {
    if (expiresIn < 1_000_000_000) {
      jwt.setExpirationTime(Math.floor(Date.now() / 1000) + expiresIn);
    } else {
      jwt.setExpirationTime(expiresIn);
    }
  } else {
    jwt.setExpirationTime(expiresIn);
  }

  return jwt.sign(encodedKey);
}

// Backward-compatible alias for existing callers
export async function signToken(
  payload: TokenPayload,
  expiresIn: string | number = ACCESS_TOKEN_EXPIRATION_TIME
): Promise<string> {
  return signAccessToken(payload, expiresIn);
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

function resolveIsSecure(req?: Request): boolean {
  if (req) {
    const proto = req.headers.get('x-forwarded-proto');
    const host = req.headers.get('host') || '';
    if (proto === 'https' || (req.url && req.url.startsWith('https://'))) {
      return true;
    }
    if (process.env.NODE_ENV === 'production' && !host.includes('localhost') && !host.includes('127.0.0.1')) {
      return process.env.COOKIE_SECURE === 'true';
    }
  } else if (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true') {
    return true;
  }
  return false;
}

// Set both Access Token (30m) and Refresh Token (7d) cookies
export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  req?: Request
): void {
  const isSecure = resolveIsSecure(req);

  // 1. Access Token: 30 minutes
  res.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: accessToken,
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
  });

  // 2. Refresh Token: 7 days
  res.cookies.set({
    name: REFRESH_COOKIE_NAME,
    value: refreshToken,
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
}

// Backward-compatible setAuthCookie (sets access token and optionally refresh token)
export function setAuthCookie(
  res: NextResponse, 
  token: string, 
  req?: Request,
  maxAgeSeconds: number = ACCESS_TOKEN_MAX_AGE_SECONDS
): void {
  const isSecure = resolveIsSecure(req);

  res.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

// Clear both auth and refresh cookies on logout or session revocation
export function clearAuthCookies(res: NextResponse, req?: Request): void {
  const isSecure = resolveIsSecure(req);

  try {
    res.cookies.delete(AUTH_COOKIE_NAME);
    res.cookies.delete(REFRESH_COOKIE_NAME);
  } catch {
    // Fallback if res.cookies.delete is not supported
  }

  res.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  res.cookies.set({
    name: REFRESH_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
}

// Backward-compatible alias
export function clearAuthCookie(res: NextResponse, req?: Request): void {
  clearAuthCookies(res, req);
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

// Extract and verify current user from request cookies or Authorization header
export async function getCurrentUserFromReq(req: Request): Promise<TokenPayload | null> {
  try {
    // 1. Try reading from Cookie header
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader.match(new RegExp(`(?:^|; )${AUTH_COOKIE_NAME}=([^;]*)`));
    let token = match ? decodeURIComponent(match[1]) : null;

    // 2. Fallback to Bearer token in Authorization header
    if (!token) {
      const authHeader = req.headers.get('authorization') || '';
      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      }
    }

    if (!token) return null;
    const verified = await verifyToken(token);
    if (!verified || verified.tokenType === 'refresh') return null;
    return verified;
  } catch {
    return null;
  }
}

// Extract refresh token from request cookie or header
export function getRefreshTokenFromReq(req: Request): string | null {
  try {
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader.match(new RegExp(`(?:^|; )${REFRESH_COOKIE_NAME}=([^;]*)`));
    if (match) {
      return decodeURIComponent(match[1]);
    }
    const customHeader = req.headers.get('x-refresh-token');
    if (customHeader) {
      return customHeader.trim();
    }
    return null;
  } catch {
    return null;
  }
}


