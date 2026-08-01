'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Medal, Award } from 'lucide-react';
import type { CheckIn } from '@/lib/types';

export function DashboardLeaderboard({ checkIns }: { checkIns: CheckIn[] }) {
  const leaderboardData = React.useMemo(() => {
    const counts = new Map<string, number>();
    checkIns.forEach(ci => {
      counts.set(ci.userName, (counts.get(ci.userName) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5); // Top 5
  }, [checkIns]);

  return (
    <Card className="border-0 shadow-sm app-surface dashboard-side-card animate-in slide-in-from-right-8 duration-700 delay-500 fill-mode-both">
      <CardHeader className="pb-3 border-bottom border-opacity-10 bg-gradient-to-r from-amber-500/10 to-transparent">
        <CardTitle className="text-lg d-flex align-items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <span className="text-amber-700 dark:text-amber-500">Pahlawan Ronda</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 text-sm space-y-4">
        {leaderboardData.length === 0 ? (
          <div className="text-muted-foreground text-center py-4">Belum ada data check-in.</div>
        ) : (
          <ul className="space-y-3">
            {leaderboardData.map((user, index) => (
              <li key={index} className="flex items-center justify-between gap-4 p-2 rounded-lg bg-background border shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm bg-muted/50 border">
                    {index === 0 ? <Trophy className="h-4 w-4 text-amber-500" /> : 
                     index === 1 ? <Medal className="h-4 w-4 text-gray-400" /> : 
                     index === 2 ? <Award className="h-4 w-4 text-amber-700" /> : 
                     <span>{index + 1}</span>}
                  </div>
                  <span className="font-semibold">{user.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-bold text-primary">{user.total}</span>
                  <span className="text-xs text-muted-foreground">hadir</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
