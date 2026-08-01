'use client';

import * as React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

type ChartData = {
  name: string;
  total: number;
};

export function DashboardChart({ data }: { data: ChartData[] }) {
  if (!data || data.length === 0) {
    return (
      <Card className="col-span-full border-0 shadow-sm app-surface animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
        <CardHeader>
          <CardTitle>Statistik Jadwal</CardTitle>
          <CardDescription>Belum ada data jadwal bulan ini.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Sort and take top 10 for cleaner display if too many
  const sortedData = [...data].sort((a, b) => b.total - a.total).slice(0, 15);

  return (
    <Card className="col-span-full border-0 shadow-sm app-surface animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
      <CardHeader>
        <CardTitle>Statistik Frekuensi Ronda</CardTitle>
        <CardDescription>
          Jumlah jadwal masing-masing warga pada bulan terpilih.
        </CardDescription>
      </CardHeader>
      <CardContent className="pl-2">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={sortedData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
            <XAxis
              dataKey="name"
              stroke="#888888"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => (value.length > 10 ? `${value.substring(0, 10)}...` : value)}
            />
            <YAxis
              stroke="#888888"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(0,0,0,0.05)' }}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
            />
            <Bar dataKey="total" fill="currentColor" radius={[4, 4, 0, 0]} className="fill-primary" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
