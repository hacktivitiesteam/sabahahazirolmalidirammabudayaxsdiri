'use client';

import * as React from 'react';
import {
  getAgentRequests,
  approveAgentRequest,
  rejectAgentRequest
} from '@/lib/firebase-actions';
import { AgentRequest } from '@/lib/definitions';
import { useToast } from '@/hooks/use-toast';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
} from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import AppHeader from '@/components/app/app-header';
import { format } from 'date-fns';
import { useFirestore } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import { Check, X, MoreHorizontal, Eye } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const getStatusVariant = (status: 'pending' | 'approved' | 'rejected') => {
  switch (status) {
    case 'approved':
      return 'default';
    case 'rejected':
      return 'destructive';
    case 'pending':
    default:
      return 'secondary';
  }
};


export default function AgentRequestsPage() {
  const [data, setData] = React.useState<AgentRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const [sorting, setSorting] = React.useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const firestore = useFirestore();

  const loadRequests = React.useCallback(async () => {
    if (!firestore) return;
    setLoading(true);
    try {
      const requests = await getAgentRequests(firestore);
      setData(requests);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Xəta',
        description: 'Sorğuları yükləmək mümkün olmadı.',
      });
    } finally {
      setLoading(false);
    }
  }, [firestore, toast]);
  
  React.useEffect(() => {
    loadRequests();
  }, [loadRequests]);
  
  const handleApprove = async (requestId: string, email: string, password: string) => {
    if (!firestore) return;
    try {
      await approveAgentRequest(firestore, requestId, email, password);
      toast({ title: 'Uğurlu', description: 'Agent hesabı aktivləşdirildi.' });
      loadRequests();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Xəta', description: `Hesabı aktivləşdirmək mümkün olmadı: ${error.message}` });
    }
  };

  const handleReject = async (requestId: string) => {
    if (!firestore) return;
    try {
      await rejectAgentRequest(firestore, requestId);
      toast({ title: 'Uğurlu', description: 'Agent sorğusu rədd edildi.' });
      loadRequests();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Xəta', description: `Sorğunu rədd etmək mümkün olmadı: ${error.message}` });
    }
  };

  const columns: ColumnDef<AgentRequest>[] = [
    {
      accessorKey: 'companyName',
      header: 'Şirkət Adı',
    },
    {
      accessorKey: 'firstName',
      header: 'Ad',
    },
    {
      accessorKey: 'lastName',
      header: 'Soyad',
    },
     {
      accessorKey: 'contactInfo',
      header: 'Əlaqə',
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as 'pending' | 'approved' | 'rejected';
        return <Badge variant={getStatusVariant(status)}>{status}</Badge>;
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Sorğu Tarixi',
      cell: ({ row }) => {
        const date = row.original.createdAt;
        return date?.toDate ? format(date.toDate(), 'dd/MM/yyyy HH:mm') : 'N/A';
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const request = row.original;
        const isPending = request.status === 'pending';

        return (
           <Dialog>
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Menyu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                 <DialogTrigger asChild>
                    <DropdownMenuItem><Eye className="mr-2 h-4 w-4" /> Detallara Bax</DropdownMenuItem>
                </DialogTrigger>
                {isPending && (
                  <>
                    <DropdownMenuItem onClick={() => handleApprove(request.id, request.generatedEmail!, request.generatedPassword!)}>
                      <Check className="mr-2 h-4 w-4" /> Təsdiqlə
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleReject(request.id)} className="text-red-500">
                      <X className="mr-2 h-4 w-4" /> Rədd et
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Agent Sorğu Detalları</DialogTitle>
                </DialogHeader>
                <div className="space-y-2 py-4">
                    <p><strong>Şirkət:</strong> {request.companyName}</p>
                    <p><strong>Ad, Soyad:</strong> {request.firstName} {request.lastName}</p>
                    <p><strong>Əlaqə:</strong> {request.contactInfo}</p>
                    <p><strong>Məqsəd:</strong> {request.purpose}</p>
                    <p><strong>Servis Sayı:</strong> {request.serviceCount}</p>
                    <p><strong>Generasiya edilmiş Email:</strong> {request.generatedEmail}</p>
                </div>
            </DialogContent>
          </Dialog>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  const renderContent = () => {
    if (loading) {
      return <Skeleton className="h-96 w-full" />;
    }
    
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Heç bir sorğu tapılmadı.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <>
      <AppHeader isAdmin={true} />
      <main className="p-4 md:p-8">
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Agent Qeydiyyat Sorğuları</h1>
        </div>
        {renderContent()}
        <div className="flex items-center justify-end space-x-2 py-4">
            <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            >
            Əvvəlki
            </Button>
            <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            >
            Növbəti
            </Button>
        </div>
      </main>
    </>
  );
}
