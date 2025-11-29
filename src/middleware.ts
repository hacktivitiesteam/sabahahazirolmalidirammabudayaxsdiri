import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_TOKEN_COOKIE } from './lib/constants';

const protectedUserRoutes = ['/home', '/profile'];
const protectedAgentRoutes = ['/guide'];
const authRoutes = ['/login', '/register', '/register/user', '/register/agent'];
const adminRoutes = ['/admin', '/admin/reservations', '/admin/feedback', '/admin/statistics', '/admin/requests'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const tokenCookie = request.cookies.get(AUTH_TOKEN_COOKIE);
  const token = tokenCookie?.value;

  let userRole: string | null = null;
  if (token) {
     try {
       // This is a mock decoding. In a real app, you'd use a JWT library.
       const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
       userRole = payload.role;
     } catch (e) {
       console.warn("Could not decode auth token:", e);
       // If token is malformed, treat as logged out
       return NextResponse.redirect(new URL('/login', request.url));
     }
  }
  
  const isAuthPath = authRoutes.some(route => pathname.startsWith(route));
  const isAdminPath = adminRoutes.some(route => pathname.startsWith(route));
  const isAdminLogin = pathname === '/admin/login';
  
  // --- REDIRECTION FOR LOGGED-IN USERS ---
  if (token) {
      if (isAuthPath) {
          const target = userRole === 'agent' ? '/guide' : '/home';
          return NextResponse.redirect(new URL(target, request.url));
      }
      if (isAdminLogin) {
          return NextResponse.redirect(new URL('/admin', request.url));
      }
  }

  // --- PROTECTION FOR LOGGED-OUT USERS ---
  if (!token) {
      if (protectedUserRoutes.includes(pathname) || protectedAgentRoutes.includes(pathname)) {
          return NextResponse.redirect(new URL('/login', request.url));
      }
      if (isAdminPath && !isAdminLogin) {
          return NextResponse.redirect(new URL('/admin/login', request.url));
      }
  }
  
  // --- ROLE-BASED ROUTE PROTECTION ---
  if (token) {
      if (userRole === 'agent' && protectedUserRoutes.includes(pathname)) {
          return NextResponse.redirect(new URL('/guide', request.url));
      }
      if (userRole === 'user' && protectedAgentRoutes.includes(pathname)) {
          return NextResponse.redirect(new URL('/home', request.url));
      }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
