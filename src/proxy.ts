import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME, verifyToken } from '@/lib/auth';

const PUBLIC_PATHS = ['/login'];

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

  const verifiedAccess = token ? await verifyToken(token) : null;
  const isValidToken = (verifiedAccess && verifiedAccess.tokenType !== 'refresh') ? verifiedAccess : null;

  // Check refresh token fallback for page navigation (avoids premature logout on tab refresh)
  let verifiedRefreshPayload = null;
  let hasValidRefreshToken = false;
  if (!isValidToken) {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (refreshToken) {
      const verifiedRefresh = await verifyToken(refreshToken);
      if (verifiedRefresh && verifiedRefresh.tokenType === 'refresh') {
        verifiedRefreshPayload = verifiedRefresh;
        hasValidRefreshToken = true;
      }
    }
  }

  const activeTokenPayload = isValidToken || verifiedRefreshPayload;
  const isAuthenticated = Boolean(isValidToken || hasValidRefreshToken);
  const isPublicPage = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  // 3. Handle Root '/' route
  if (pathname === '/') {
    if (isAuthenticated) {
      const rootDest = activeTokenPayload?.role === 'staff' ? '/billing' : '/overview';
      return NextResponse.redirect(new URL(rootDest, request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 4. Protect API routes (strictly requires valid 30m access token)
  if (pathname.startsWith('/api/')) {
    if (!isValidToken) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Access token expired or invalid.' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 5. If user has active valid access token and visits /login, redirect to app (unless explicit logout)
  if (isPublicPage) {
    const isExplicitLogout = request.nextUrl.searchParams.has('logout');
    if (isExplicitLogout) {
      // Clear cookies immediately on the /login response
      const loginRes = NextResponse.next();
      loginRes.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      try {
        loginRes.cookies.delete(AUTH_COOKIE_NAME);
        loginRes.cookies.delete(REFRESH_COOKIE_NAME);
      } catch {
        // Fallback
      }
      return loginRes;
    }
    if (isAuthenticated && activeTokenPayload) {
      const fromParam = request.nextUrl.searchParams.get('from');
      const defaultDest = activeTokenPayload.role === 'staff' ? '/billing' : '/overview';
      const target = (fromParam && fromParam.startsWith('/') && !fromParam.startsWith('/login') && !(activeTokenPayload.role === 'staff' && fromParam.startsWith('/overview')))
        ? fromParam
        : defaultDest;
      return NextResponse.redirect(new URL(target, request.url));
    }
    const loginRes = NextResponse.next();
    loginRes.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    return loginRes;
  }

  // 6. If user is NOT logged in and visits protected page, redirect to /login
  if (!isPublicPage && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 7. Enforce module-level permissions for non-admin users
  if (
    isValidToken &&
    !isPublicPage &&
    isValidToken.role !== 'admin' &&
    isValidToken.role !== 'super_admin'
  ) {
    const allowed = Array.isArray(isValidToken.allowedMenus) && isValidToken.allowedMenus.length > 0
      ? isValidToken.allowedMenus
      : ['billing', 'parties', 'products'];

    const routeModuleMap: Record<string, string> = {
      '/billing': 'billing',
      '/stock-intake': 'stock-intake',
      '/daily-expense': 'daily-expense',
      '/parties': 'parties',
      '/sales-persons': 'sales-persons',
      '/products': 'products',
      '/attendance': 'attendance',
      '/users': 'users'
    };

    for (const [routePrefix, moduleKey] of Object.entries(routeModuleMap)) {
      if (pathname === routePrefix || pathname.startsWith(`${routePrefix}/`)) {
        if (!allowed.includes(moduleKey)) {
          const firstAllowed = allowed[0] || 'products';
          return NextResponse.redirect(new URL(`/${firstAllowed}`, request.url));
        }
      }
    }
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

