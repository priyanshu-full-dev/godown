import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, verifyToken, TokenPayload } from '@/lib/auth';

export async function getAuthUser(req: NextRequest | Request): Promise<TokenPayload | null> {
  let token: string | undefined;

  // 1. Check cookies (NextRequest or standard Request)
  if ('cookies' in req && typeof req.cookies?.get === 'function') {
    token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  } else {
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${AUTH_COOKIE_NAME}=([^;]+)`));
    if (match) {
      token = match[1];
    }
  }

  // 2. Fallback to Authorization: Bearer <token>
  if (!token) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }

  if (!token) {
    return null;
  }

  const verified = await verifyToken(token);
  if (!verified || verified.tokenType === 'refresh') {
    return null;
  }

  return verified;
}

// Quick guard for API route handlers
export async function requireAuth(req: NextRequest | Request): Promise<{ user: TokenPayload } | { errorResponse: NextResponse }> {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Unauthorized. Please login with mobile and password.' },
        { status: 401 }
      )
    };
  }
  return { user };
}

