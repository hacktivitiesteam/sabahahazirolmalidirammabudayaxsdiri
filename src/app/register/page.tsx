'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, User, Briefcase } from 'lucide-react';

export default function RegisterTypePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Qeydiyyat Növünü Seçin</CardTitle>
          <CardDescription>Səyahət təcrübənizi fərdiləşdirmək üçün bizə qoşulun</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Link href="/register/user" legacyBehavior passHref>
            <a className="block">
              <Button variant="outline" className="w-full h-20 justify-between">
                <div className="flex items-center gap-4">
                  <User className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-semibold text-lg">İstifadəçi kimi</p>
                    <p className="text-sm text-muted-foreground">Fərdi səyahətlər üçün hesab yarat</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5" />
              </Button>
            </a>
          </Link>
          <Link href="/register/agent" legacyBehavior passHref>
            <a className="block">
              <Button variant="outline" className="w-full h-20 justify-between">
                <div className="flex items-center gap-4">
                  <Briefcase className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-semibold text-lg">Agent kimi</p>
                    <p className="text-sm text-muted-foreground">Turizm agentliyi hesabı üçün müraciət et</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5" />
              </Button>
            </a>
          </Link>
        </CardContent>
         <CardContent className="text-center text-sm">
             <p className="w-full">
                Artıq hesabınız var?{' '}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                    Daxil olun
                </Link>
            </p>
         </CardContent>
      </Card>
    </div>
  );
}
