import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, verifyToken } from '@/lib/auth';

const PUBLIC_PATHS = ['/login', '/register'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Allow static assets, images, and public auth endpoints
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/api/auth')
  ) {
    return NextResponse.next();
  }

  // 2. Extract auth token from cookie or Authorization header
  let token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }

  const isValidToken = token ? await verifyToken(token) : null;
  const isPublicPage = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  // 3. Handle Root '/' route
  if (pathname === '/') {
    if (isValidToken) {
      return NextResponse.redirect(new URL('/products', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 4. Protect API routes (except public auth ones)
  if (pathname.startsWith('/api/')) {
    if (!isValidToken) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Valid auth token required.' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 5. If user is logged in and visits /login or /register, redirect to dashboard
  if (isPublicPage && isValidToken) {
    return NextResponse.redirect(new URL('/products', request.url));
  }

  // 6. If user is NOT logged in and visits protected page, redirect to /login
  if (!isPublicPage && !isValidToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, images, icons
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
