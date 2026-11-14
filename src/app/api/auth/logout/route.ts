import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/lib/auth';

export async function POST(req: Request) {
  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully.'
  });
  clearAuthCookie(response, req);
  return response;
}

