'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardScheduleRow } from '@/app/(app)/dashboard/page';

export function DashboardCalendar({ 
  year, 
  month, 
  scheduleEntries 
}: { 
  year: number; 
  month: number; 
  scheduleEntries: any[]; 
}) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfMonth = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

  // Create an array for all days in the month
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  
  // Padding for the first week
  const padding = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  return (
    <div className="dashboard-main-card border rounded-4 bg-card shadow-sm app-surface animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="px-4 px-lg-5 pt-4 pt-lg-5 pb-3 border-bottom bg-card">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <div className="small text-uppercase fw-semibold text-primary mb-1">Tampilan Kalender</div>
            <div className="fw-bold">Jadwal Ronda Per Bulan</div>
          </div>
        </div>
      </div>
      <div className="p-4 overflow-x-auto">
        <div className="min-w-[800px]">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(day => (
              <div key={day} className="text-center font-semibold text-sm text-muted-foreground py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {padding.map(pad => (
              <div key={`pad-${pad}`} className="min-h-[100px] rounded-lg bg-muted/30 border border-transparent" />
            ))}
            {days.map(day => {
              const currentDateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const entriesForDay = scheduleEntries.filter(e => {
                if (!e.date) return false;
                const d = new Date(e.date);
                return d.getUTCFullYear() === year && (d.getUTCMonth() + 1) === month && d.getUTCDate() === day;
              });

              return (
                <div key={day} className="min-h-[100px] p-2 rounded-lg border bg-card hover:border-primary/50 transition-colors flex flex-col gap-1">
                  <div className="text-right font-medium text-sm text-muted-foreground mb-1">{day}</div>
                  <div className="flex flex-col gap-1 flex-1">
                    {entriesForDay.length > 0 ? entriesForDay.map((entry, idx) => (
                      <div key={idx} className="text-[11px] leading-tight p-1.5 rounded bg-primary/10 text-primary-foreground text-primary dark:text-primary-foreground dark:bg-primary/20 font-medium truncate">
                        {entry.pengganti || entry.nama}
                      </div>
                    )) : (
                      <div className="text-[10px] text-muted-foreground italic mt-auto text-center">Kosong</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
