'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Activity, Clock } from 'lucide-react';
import type { AuditLog } from '@/lib/types';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export function AuditLogs() {
  const firestore = useFirestore();
  const logsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'auditLogs'), limit(100)); // We sort manually below or can sort in query if we have index
  }, [firestore]);
  
  const { data: logs, isLoading } = useCollection<AuditLog>(logsRef);

  return (
    <Card className="shadow-sm border-0 app-surface">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Log Aktifitas Admin (Audit Trail)
        </CardTitle>
        <CardDescription>Melihat riwayat tindakan admin di dalam sistem untuk transparansi.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center p-4">Memuat data...</div>
        ) : logs && logs.length > 0 ? (
          <div className="space-y-4">
            {logs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(log => (
              <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl border bg-card">
                <div className="mt-0.5 rounded-full bg-primary/10 p-1.5 text-primary">
                    <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">
                    <span className="font-bold text-primary">{log.adminName}</span> {log.action}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {format(new Date(log.timestamp), "dd MMM yyyy, HH:mm", { locale: id })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 text-muted-foreground bg-muted/20 rounded-xl">
            Belum ada log aktifitas.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
