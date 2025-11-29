'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Briefcase, Send, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { addAgentRequest } from '@/lib/firebase-actions';
import { AgentRequestSchema } from '@/lib/definitions';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useState } from 'react';


export default function RegisterAgentPage() {
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [credentials, setCredentials] = useState({ email: '', password: '' });

  const form = useForm<z.infer<typeof AgentRequestSchema>>({
    resolver: zodResolver(AgentRequestSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      companyName: '',
      contactInfo: '',
      purpose: '',
      serviceCount: 1,
    },
  });

  const { isSubmitting } = form.formState;

  async function onSubmit(values: z.infer<typeof AgentRequestSchema>) {
    if (!firestore) {
        toast({ variant: 'destructive', title: 'Xəta', description: 'Firebase yüklənməyib.' });
        return;
    }
    
    try {
      const { generatedEmail, generatedPassword } = await addAgentRequest(firestore, values);
      
      setCredentials({ email: generatedEmail, password: generatedPassword });
      setShowSuccessDialog(true);
      form.reset();

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Sorğu göndərilmədi',
            description: error.message || 'Bilinməyən xəta baş verdi.',
        });
    }
  }

  return (
    <>
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <Card className="w-full max-w-lg">
          <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Briefcase className="h-8 w-8" />
              </div>
            <CardTitle className="text-2xl">Agent Hesabı üçün Müraciət</CardTitle>
            <CardDescription>Şirkət məlumatlarınızı daxil edərək sorğunuzu göndərin</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="firstName" render={({ field }) => (
                          <FormItem><FormLabel>Adınız</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="lastName" render={({ field }) => (
                          <FormItem><FormLabel>Soyadınız</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                  </div>
                  <FormField control={form.control} name="companyName" render={({ field }) => (
                      <FormItem><FormLabel>Şirkət Adı</FormLabel><FormControl><Input placeholder="Travel Inc." {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="contactInfo" render={({ field }) => (
                      <FormItem><FormLabel>Əlaqə məlumatı (Email/Telefon)</FormLabel><FormControl><Input placeholder="contact@travel.com" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="purpose" render={({ field }) => (
                      <FormItem><FormLabel>Məqsədiniz (1-2 cümlə)</FormLabel><FormControl><Textarea placeholder="Bizim məqsədimiz..." {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="serviceCount" render={({ field }) => (
                        <FormItem><FormLabel>Servis sayı (Maks: 10)</FormLabel><FormControl><Input type="number" placeholder="2" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    Sorğunu Göndər
                  </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="text-center text-sm">
              <p className="w-full">
                  Artıq hesabınız var?{' '}
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                      Daxil olun
                  </Link>
              </p>
          </CardFooter>
        </Card>
      </div>

       <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sorğunuz Göndərildi!</AlertDialogTitle>
            <AlertDialogDescription>
                <div className="space-y-2 mt-4">
                    <p>Sorğunuz uğurla qeydə alındı. Adminlər tərəfindən təsdiqləndikdən sonra hesabınız aktiv olacaq.</p>
                    <p className="font-semibold">Mütəmadi olaraq yoxlamağınız xahiş olunur.</p>
                    <div className="pt-4 text-left">
                        <p className="font-bold">Müvəqqəti giriş məlumatlarınız:</p>
                        <p><span className="font-semibold">Email:</span> {credentials.email}</p>
                        <p><span className="font-semibold">Parol:</span> {credentials.password}</p>
                    </div>
                </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => router.push('/login')}>Anladım</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
