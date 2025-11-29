'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AUTH_TOKEN_COOKIE } from '@/lib/constants';

export default function WelcomePage() {
  const router = useRouter();

  useEffect(() => {
    // Simple check for cookie existence on the client
    const token = document.cookie.split('; ').find(row => row.startsWith(`${AUTH_TOKEN_COOKIE}=`));

    if (token) {
      // A more robust check might decode the token to check role
      // For now, we assume if a token exists, they go to home
      router.replace('/home');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <Loader2 className="h-16 w-16 animate-spin text-primary" />
    </div>
  );
}
