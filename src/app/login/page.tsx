'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Globe, LogIn, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useFirestore } from '@/firebase';
import { query, collection, where, getDocs } from 'firebase/firestore';
import { AUTH_TOKEN_COOKIE } from '@/lib/constants';

function SubmitButton() {
  const [isPending, startTransition] = useTransition();
  return (
    <Button type="submit" className="w-full" disabled={isPending}>
      {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
      Daxil ol
    </Button>
  );
}

export default function LoginPage() {
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();


  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const formData = new FormData(event.currentTarget);
      const email = formData.get('email') as string;
      const password = formData.get('password') as string;

      if (!firestore) {
          toast({ variant: "destructive", title: "Xəta", description: "Verilənlər bazası ilə əlaqə qurulmadı." });
          return;
      }
      if (!email || !password) {
          toast({ variant: "destructive", title: "Giriş uğursuz oldu", description: "Email və parol daxil edilməlidir." });
          return;
      }
      
      try {
        // Check for user
        const usersRef = collection(firestore, 'users');
        const userQuery = query(usersRef, where('email', '==', email), where('password', '==', password));
        const userSnapshot = await getDocs(userQuery);

        if (!userSnapshot.empty) {
            const userDoc = userSnapshot.docs[0];
            const tokenPayload = { role: 'user', sub: userDoc.id, iat: Math.floor(Date.now() / 1000) };
            const token = `mock-header.${Buffer.from(JSON.stringify(tokenPayload)).toString('base64')}.mock-signature`;
            
            document.cookie = `${AUTH_TOKEN_COOKIE}=${token}; path=/; max-age=${60 * 60 * 24}`;
            localStorage.setItem('user_id', userDoc.id);

            toast({ title: "Giriş uğurludur", description: "Ana səhifəyə yönləndirilirsiniz..." });
            router.push('/home');
            return;
        }

        // Check for agent
        const agentsRef = collection(firestore, 'agentRequests');
        const agentQuery = query(agentsRef, where('generatedEmail', '==', email), where('generatedPassword', '==', password), where('status', '==', 'approved'));
        const agentSnapshot = await getDocs(agentQuery);
        
        if (!agentSnapshot.empty) {
            const agentDoc = agentSnapshot.docs[0];
            const tokenPayload = { role: 'agent', sub: agentDoc.id, iat: Math.floor(Date.now() / 1000) };
            const token = `mock-header.${Buffer.from(JSON.stringify(tokenPayload)).toString('base64')}.mock-signature`;

            document.cookie = `${AUTH_TOKEN_COOKIE}=${token}; path=/; max-age=${60 * 60 * 24}`;
            localStorage.setItem('user_id', agentDoc.id);

            toast({ title: "Giriş uğurludur", description: "Agent panelinə yönləndirilirsiniz..." });
            router.push('/guide');
            return;
        }

        toast({ variant: "destructive", title: "Giriş uğursuz oldu", description: 'Email və ya parol yanlışdır.' });

      } catch (error: any) {
          toast({ variant: "destructive", title: "Giriş uğursuz oldu", description: error.message || 'Bilinməyən bir xəta baş verdi.' });
      }
    });
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Globe className="h-8 w-8" />
            </div>
          <CardTitle className="text-2xl">Xoş Gəlmisiniz!</CardTitle>
          <CardDescription>Davam etmək üçün hesabınıza daxil olun</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="email@example.com" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">Parol</Label>
                <Input id="password" name="password" type="password" placeholder="••••••••" required />
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
                Daxil ol
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center text-sm">
            <p className="w-full">
                Hesabınız yoxdur?{' '}
                <Link href="/register" className="font-semibold text-primary hover:underline">
                    Qeydiyyatdan keçin
                </Link>
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
