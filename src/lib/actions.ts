'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AUTH_TOKEN_COOKIE } from './constants';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';

// This function is for the admin login
export async function login(prevState: any, formData: FormData) {
  const password = formData.get('password') as string;
  
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin2025';

  if (password !== ADMIN_PASSWORD) {
    return { error: 'Yanlış parol.' };
  }

  // The token is now a mock JWT containing the admin role
  const mockAdminPayload = { role: 'admin', sub: 'admin-user', iat: Math.floor(Date.now() / 1000) };
  const token = `mock-header.${Buffer.from(JSON.stringify(mockAdminPayload)).toString('base64')}.mock-signature`;

  cookies().set(AUTH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24, // 1 day
  });

  return { error: null };
}

export async function logout() {
  cookies().delete(AUTH_TOKEN_COOKIE);
}
