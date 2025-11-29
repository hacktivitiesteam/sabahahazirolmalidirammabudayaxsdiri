'use client';

import AppHeader from '@/components/app/app-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogoutButton } from '@/components/app/logout-button';

export default function GuideDashboardPage() {
  return (
    <>
      <AppHeader />
      <main className="p-4 md:p-8">
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle>Welcome to your Panel!</CardTitle>
                <CardDescription>This is the dashboard for agents.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Your agent-specific content will be displayed here.</p>
                 <div className="mt-6">
                    <LogoutButton />
                </div>
            </CardContent>
        </Card>
      </main>
    </>
  );
}
