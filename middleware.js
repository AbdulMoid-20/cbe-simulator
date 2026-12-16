import { NextResponse } from 'next/server';
export function middleware(req) {
  const has = req.cookies.get('access_token') || req.cookies.get('refresh_token');
  if (!has) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url));
}
export const config = { matcher: ['/admin/:path*', '/profile/:path*', '/dashboard/:path*', '/practice/:path*', '/history/:path*', '/performance/:path*', '/weak-areas/:path*', '/notebook/:path*', '/bookmarks/:path*', '/exam/:path*', '/results/:path*'] };
