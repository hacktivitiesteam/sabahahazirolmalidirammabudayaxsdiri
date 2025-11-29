'use client';

import { Button } from '@/components/ui/button';
import { LogOut, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { AUTH_TOKEN_COOKIE } from '@/lib/constants';
import { DropdownMenuItem } from '../ui/dropdown-menu';

export function LogoutButton({ isDropdownItem = false }: { isDropdownItem?: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(() => {
      // Clear the authentication cookie
      document.cookie = `${AUTH_TOKEN_COOKIE}=; path=/; max-age=-1`;
      // Clear the user identifier from localStorage
      localStorage.removeItem('user_id');

      // Dispatch a custom event to notify other components (like the header)
      window.dispatchEvent(new CustomEvent('auth-change'));
      
      const isAdminLogout = window.location.pathname.startsWith('/admin');
      
      if (isAdminLogout) {
          router.push('/admin/login');
      } else {
          router.push('/login');
      }
      // Use router.refresh() if you need to force a server-side re-render,
      // but push should be enough for client-side navigation and middleware to re-evaluate.
    });
  };

  const content = (
    <>
      {isPending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="mr-2 h-4 w-4" />
      )}
      <span>Çıxış</span>
    </>
  );

  if (isDropdownItem) {
    return (
      <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleLogout(); }} className="text-red-500 focus:bg-red-500/10 focus:text-red-500">
         {content}
      </DropdownMenuItem>
    );
  }

  return (
    <Button
      variant="ghost"
      onClick={handleLogout}
      disabled={isPending}
      className="w-full justify-start text-red-500 hover:bg-red-500/10 hover:text-red-500"
    >
      {content}
    </Button>
  );
}
