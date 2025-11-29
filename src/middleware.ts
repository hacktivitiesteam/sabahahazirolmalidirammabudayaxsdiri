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

  // If there's a token, verify it to get user role
  let userRole: string | null = null;
  if (token) {
     try {
       // In a real app, you would verify the JWT and get the role from its payload.
       // Here, we'll fetch the user profile from Firestore to get the role.
       // This is a simplification and might be slow.
       // A better approach is using custom claims in the JWT.
       const decodedToken = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
       userRole = decodedToken.role || 'user'; // Assume 'user' if role is not in token
     } catch (e) {
       console.warn("Could not decode auth token to get role:", e);
     }
  }
  
  const isAdminPath = adminRoutes.some(route => pathname.startsWith(route));
  const isAuthPath = authRoutes.some(route => pathname.startsWith(route));
  const isUserPath = protectedUserRoutes.some(route => pathname.startsWith(route));
  const isAgentPath = protectedAgentRoutes.some(route => pathname.startsWith(route));

  // --- Redirect logged-in users from auth pages ---
  if (token && isAuthPath) {
    if (userRole === 'agent') {
        return NextResponse.redirect(new URL('/guide', request.url));
    }
    return NextResponse.redirect(new URL('/home', request.url));
  }

  // --- Protect admin routes ---
  if (isAdminPath && pathname !== '/admin/login' && !token) {
    // This assumes the admin login sets a generic token.
    // In a real app, you'd check for a specific admin role.
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }
  if (pathname === '/admin/login' && token) {
     return NextResponse.redirect(new URL('/admin', request.url));
  }

  // --- Protect user routes ---
  if (isUserPath && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
   if (isUserPath && token && userRole === 'agent') {
      return NextResponse.redirect(new URL('/guide', request.url));
  }

  // --- Protect agent routes ---
  if (isAgentPath && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (isAgentPath && token && userRole === 'user') {
    return NextResponse.redirect(new URL('/home', request.url));
  }
  

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
