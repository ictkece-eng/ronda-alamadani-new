'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  infoItems,
} from '@/lib/data';
import { cn } from '@/lib/utils';
import type { PersonInfo, Warga, ScheduleEntry, RondaSchedule } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar as CalendarIcon, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';


import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import dynamic from 'next/dynamic';
const DashboardChart = dynamic(() => import('@/components/dashboard-chart').then(mod => mod.DashboardChart), { ssr: false });
import { DashboardCalendar } from '@/components/dashboard-calendar';
import { DashboardLeaderboard } from '@/components/dashboard-leaderboard';
import { CheckInButton } from '@/components/checkin-button';
import type { CheckIn } from '@/lib/types';

export type DashboardScheduleRow = ScheduleEntry & {
  isEmptySchedule?: boolean;
};


function getUtcDateKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}


function buildUtcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day, 12));
}


function countConsecutiveDates(schedule: Array<{ hariTanggal: string }>, startIndex: number) {
  let count = 1;
  if (startIndex >= schedule.length) return count;

  const targetDate = schedule[startIndex].hariTanggal;
  for (let i = startIndex + 1; i < schedule.length; i++) {
    if (schedule[i].hariTanggal === targetDate) {
      count++;
    } else {
      break;
    }
  }
  return count;
}


function renderEmptyScheduleCell() {
  return (
    <TableCell colSpan={4} className="p-3">
      <div className="dashboard-empty-state">
        <span className="dashboard-empty-badge">Jadwal Kosong</span>
        <div className="dashboard-empty-title">Belum ada warga ronda pada tanggal ini.</div>
      </div>
    </TableCell>
  );
}

const InfoCard = ({
  title,
  data,
  isLoading,
}: {
  title: string;
  data: PersonInfo[];
  isLoading: boolean;
}) => (
  <Card className="border-0 shadow-sm app-surface dashboard-side-card animate-in fade-in slide-in-from-bottom-4 duration-700">
    <CardHeader className="pb-3 border-bottom border-opacity-10">
      <CardTitle className="text-lg d-flex align-items-center justify-content-between gap-3">
        <span>{title}</span>
        <span className="badge rounded-pill text-bg-light border text-primary-emphasis px-3 py-2">
          {data.length}
        </span>
      </CardTitle>
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <ul className="space-y-3">
          {data.map((person, index) => (
            <li key={index} className="dashboard-contact-item flex items-center justify-between gap-4 p-3 rounded-4 bg-secondary/50 border border-light-subtle">
                <div className="flex flex-col">
                    <span className="font-semibold">{person.nama}</span>
                    <span className="text-xs text-muted-foreground">{person.blok}</span>
                </div>
                <span className="text-sm text-muted-foreground">{person.noHp}</span>
            </li>
          ))}
        </ul>
      )}
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  
  useEffect(() => {
    const today = new Date();
    setSelectedMonth(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');

  const usersCollection = useMemoFirebase(
    () => (firestore && currentUser ? collection(firestore, 'users') : null),
    [firestore, currentUser]
  );
  const { data: users, isLoading: isUsersLoading } = useCollection<Warga>(usersCollection);

  const schedulesQuery = useMemoFirebase(
      () => (firestore && currentUser ? collectionGroup(firestore, 'rondaSchedules') : null),
      [firestore, currentUser]
  );
  const { data: allSchedules, isLoading: isSchedulesLoading } = useCollection<RondaSchedule>(schedulesQuery);
  
  const checkInsQuery = useMemoFirebase(
      () => (firestore && currentUser ? collection(firestore, 'checkIns') : null),
      [firestore, currentUser]
  );
  const { data: allCheckIns, isLoading: isCheckInsLoading } = useCollection<CheckIn>(checkInsQuery);

  const isLoading = isSchedulesLoading || isUsersLoading || isAuthLoading || isCheckInsLoading;

  const { processedScheduleEntries, tableScheduleEntries, backupPersons, coordinatorPersons, currentUserData, todaySchedules } = useMemo(() => {
    if (!users || !allSchedules || !selectedMonth) {
        return {
            processedScheduleEntries: [],
            tableScheduleEntries: [],
            backupPersons: [],
            coordinatorPersons: [],
            currentUserData: null,
            todaySchedules: [],
        };
    }
    
    const [year, month] = selectedMonth.split('-').map(Number);
    const today = new Date();
    const todayYear = today.getUTCFullYear();
    const todayMonth = today.getUTCMonth() + 1;
    const todayDate = today.getUTCDate();
    
    let todayScheds: RondaSchedule[] = [];

    const filteredSchedules = allSchedules.filter(schedule => {
        if (!schedule.date) return false;
        const scheduleDate = new Date(schedule.date);
        if (isNaN(scheduleDate.getTime())) return false; // Guard against Invalid Date
        
        // Populate today schedules
        if (scheduleDate.getUTCFullYear() === todayYear && 
            (scheduleDate.getUTCMonth() + 1) === todayMonth && 
            scheduleDate.getUTCDate() === todayDate) {
            todayScheds.push(schedule);
        }

        return scheduleDate.getUTCFullYear() === year && scheduleDate.getUTCMonth() + 1 === month;
    });

    const usersMap = new Map(users.map((user) => [user.id, user]));
    
    let currentUsrData: Warga | null = null;
    if (currentUser) {
        currentUsrData = usersMap.get(currentUser.uid) || null;
    }

    const scheduleEntries: ScheduleEntry[] = filteredSchedules.map(schedule => {
        const user = usersMap.get(schedule.userId);
        const scheduleDate = new Date(schedule.date);
        return {
            date: scheduleDate,
            hariTanggal: format(scheduleDate, "EEEE, dd MMMM yyyy", { locale: id }),
            nama: user?.name || 'Unknown User',
            blok: user?.address || '-',
            noHp: user?.phone || '-',
            pengganti: schedule.replacementUserName || undefined,
        }
    }).sort((a, b) => a.date.getTime() - b.date.getTime());

    let filteredScheduleEntries = scheduleEntries;

    if (searchQuery) {
        const lowercasedQuery = searchQuery.toLowerCase();
        filteredScheduleEntries = scheduleEntries.filter(entry => 
            entry.nama.toLowerCase().includes(lowercasedQuery) ||
            (entry.pengganti && entry.pengganti.toLowerCase().includes(lowercasedQuery))
        );
    }

    const tableEntries: DashboardScheduleRow[] = searchQuery
      ? filteredScheduleEntries
      : Array.from({ length: new Date(Date.UTC(year, month, 0)).getUTCDate() }, (_, index) => {
          const day = index + 1;
          const currentDate = buildUtcDate(year, month, day);
          const currentDateKey = getUtcDateKey(currentDate);
          const entriesForDay = filteredScheduleEntries.filter((entry) => {
            if (!entry.date) {
              return false;
            }

            return getUtcDateKey(entry.date) === currentDateKey;
          });

          if (entriesForDay.length > 0) {
            return entriesForDay;
          }

          return [{
            date: currentDate,
            hariTanggal: format(currentDate, "EEEE, dd MMMM yyyy", { locale: id }),
            nama: '',
            blok: '-',
            noHp: '-',
            isEmptySchedule: true,
          }];
        }).flat();


    const backups = users
      .filter((user) => user.role === 'backup')
      .map(user => ({ nama: user.name, blok: user.address, noHp: user.phone }))
      .sort((a, b) => a.nama.localeCompare(b.nama));
      
    const coordinators = users
        .filter((user) => user.role === 'coordinator')
        .map((user) => ({
            nama: user.name,
            blok: user.address,
            noHp: user.phone,
        }))
        .sort((a, b) => a.nama.localeCompare(b.nama));

    return {
      processedScheduleEntries: filteredScheduleEntries,
      tableScheduleEntries: tableEntries,
      backupPersons: backups,
      coordinatorPersons: coordinators,
      currentUserData: currentUsrData,
      todaySchedules: todayScheds,
    };
  }, [users, allSchedules, selectedMonth, searchQuery, currentUser]);

  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    processedScheduleEntries.forEach(entry => {
        const actualPerson = entry.pengganti || entry.nama;
        counts.set(actualPerson, (counts.get(actualPerson) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, total]) => ({ name, total }));
  }, [processedScheduleEntries]);


  let lastDate = '';
  let dateGroupIndex = 0;

  const uniqueScheduleDays = useMemo(() => new Set(processedScheduleEntries.map((entry) => entry.hariTanggal)).size, [processedScheduleEntries]);
  
  const periodText = useMemo(() => {
    if (!selectedMonth) return 'Memuat...';
    const [year, month] = selectedMonth.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, "MMMM yyyy", { locale: id });
  }, [selectedMonth]);


  return (
    <div className="container mx-auto p-2 sm:p-4 md:p-6 animate-in fade-in duration-500">
      <header className="dashboard-hero rounded-4 border-0 shadow-sm app-surface p-4 p-lg-5 mb-4 mb-lg-5 overflow-hidden position-relative animate-in slide-in-from-top-4 duration-700">
        <div className="row g-4 align-items-center position-relative">
          <div className="col-12 col-xl-7">
            <div className="dashboard-hero-copy">
              <div className="d-inline-flex align-items-center gap-2 rounded-pill bg-white border border-primary border-opacity-10 px-3 py-2 shadow-sm mb-3">
                <span className="badge text-bg-primary rounded-pill px-3 py-2">Dashboard Utama</span>
                <span className="small fw-semibold text-primary-emphasis">Pantauan jadwal ronda bulanan</span>
              </div>

              <h1 className="text-2xl md:text-4xl font-bold text-primary mb-2">Dashboard Jadwal Ronda</h1>
              <p className="text-muted-foreground mb-4 dashboard-hero-description">
                Semua jadwal ronda bulanan bisa dipantau dan dikelola lebih mudah dalam satu tampilan yang ringkas, jelas, dan nyaman dibaca.
              </p>

              {currentUserData && todaySchedules.some(s => s.userId === currentUserData.id || s.replacementUserId === currentUserData.id) && (
                <div className="mb-4 bg-background/50 p-3 rounded-xl border max-w-md">
                    <p className="text-sm font-semibold mb-2">Jadwal Anda Hari Ini!</p>
                    <CheckInButton user={currentUserData} todaySchedules={todaySchedules} />
                </div>
              )}

              <div className="dashboard-hero-metrics">
                <div className="dashboard-hero-metric">
                  <div className="dashboard-hero-metric-label">Periode Aktif</div>
                  <div className="dashboard-hero-metric-value text-primary">{periodText}</div>
                </div>
                <div className="dashboard-hero-metric">
                  <div className="dashboard-hero-metric-label">Hari Terjadwal</div>
                  <div className="dashboard-hero-metric-value">{uniqueScheduleDays}</div>
                </div>
                <div className="dashboard-hero-metric">
                  <div className="dashboard-hero-metric-label">Total Baris</div>
                  <div className="dashboard-hero-metric-value">{processedScheduleEntries.length}</div>
                </div>
              </div>
            </div>
          </div>


          <div className="col-12 col-xl-5">
            <div className="dashboard-filter-panel">
              <div className="dashboard-filter-panel-header">
                <div className="small text-uppercase fw-semibold text-primary mb-1">Filter Jadwal</div>
                <div className="small text-muted">Gunakan filter di bawah untuk mencari nama warga dan memilih periode jadwal.</div>
              </div>

              <div className="dashboard-filter-bar w-full">
                <div className="dashboard-filter-group">
                  <Label htmlFor="search-name" className="dashboard-filter-label">Cari Nama</Label>
                  <div className="dashboard-filter-control position-relative">
                    <Search className="dashboard-filter-icon" />
                    <Input
                      id="search-name"
                      placeholder="Cari nama warga..."
                      className="dashboard-filter-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="dashboard-filter-group">
                  <Label htmlFor="month-picker" className="dashboard-filter-label">Pilih Bulan</Label>
                  <div className="dashboard-filter-control position-relative">
                    <CalendarIcon className="dashboard-filter-icon" />
                    <Input
                      id="month-picker"
                      type="month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="dashboard-filter-input"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="dashboard-sheet bg-card p-4 sm:p-6 rounded-4 border shadow-sm app-surface">
          <div className="text-center mb-4 mb-lg-5 animate-in fade-in zoom-in-95 duration-500">
              <div className="d-inline-flex align-items-center gap-2 rounded-pill bg-background border border-primary border-opacity-10 px-3 py-2 shadow-sm mb-3">
                <span className="badge text-bg-primary rounded-pill px-3 py-2">Live Schedule</span>
                <span className="small fw-semibold text-primary-emphasis">Monitoring jadwal warga</span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold uppercase text-primary">
                Jadwal Ronda Perum. Alam Madani
              </h2>
              <p className="text-md md:text-lg text-muted-foreground">RT 08 / RW 20</p>
              <p className="text-sm text-muted-foreground mt-1 capitalize font-medium">
                Periode: {periodText}
              </p>
          </div>

          <div className="row g-3 mb-5">
            <div className="col-md-4">
              <div className="dashboard-stat card border-0 shadow-sm h-100 animate-in slide-in-from-bottom-2 duration-500 delay-75 fill-mode-both">
                <div className="card-body py-3 px-4">
                  <div className="small text-uppercase text-muted fw-semibold mb-1">Hari Terjadwal</div>
                  <div className="d-flex align-items-end justify-content-between gap-3">
                    <div className="display-6 fw-bold text-primary mb-0">{uniqueScheduleDays}</div>
                    <span className="badge rounded-pill text-bg-primary-subtle text-primary-emphasis px-3 py-2">Aktif</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="dashboard-stat card border-0 shadow-sm h-100 animate-in slide-in-from-bottom-2 duration-500 delay-100 fill-mode-both">
                <div className="card-body py-3 px-4">
                  <div className="small text-uppercase text-muted fw-semibold mb-1">Total Baris Jadwal</div>
                  <div className="d-flex align-items-end justify-content-between gap-3">
                    <div className="display-6 fw-bold text-primary mb-0">{processedScheduleEntries.length}</div>
                    <span className="badge rounded-pill text-bg-info-subtle text-info-emphasis px-3 py-2">Realtime</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="dashboard-stat card border-0 shadow-sm h-100 animate-in slide-in-from-bottom-2 duration-500 delay-150 fill-mode-both">
                <div className="card-body py-3 px-4">
                  <div className="small text-uppercase text-muted fw-semibold mb-1">Support Person</div>
                  <div className="d-flex align-items-end justify-content-between gap-3">
                    <div className="display-6 fw-bold text-primary mb-0">{backupPersons.length + coordinatorPersons.length}</div>
                    <span className="badge rounded-pill text-bg-success-subtle text-success-emphasis px-3 py-2">Backup + kord</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <main className="lg:col-span-3 space-y-6">
              
              <DashboardChart data={chartData} />

              <Tabs defaultValue="table" className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">Jadwal Ronda</h3>
                    <TabsList className="grid w-[240px] grid-cols-2">
                        <TabsTrigger value="table">Tabel</TabsTrigger>
                        <TabsTrigger value="calendar">Kalender</TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="table" className="mt-0">
                    <div className="dashboard-main-card border rounded-4 overflow-hidden bg-card shadow-sm">
                        <div className="px-4 px-lg-5 pt-4 pt-lg-5 pb-3 border-bottom bg-card">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div>
                            <div className="small text-uppercase fw-semibold text-primary mb-1">Tabel Utama</div>
                            <div className="fw-bold text-card-foreground">Daftar ronda harian warga</div>
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                            <span className="badge rounded-pill text-bg-light border px-3 py-2">Jadwal Utama</span>
                            <span className="badge rounded-pill text-bg-warning-subtle text-warning-emphasis px-3 py-2">Highlight Jumat</span>
                            </div>
                        </div>
                        </div>
                        <Table className="dashboard-main-table table-striped table-bordered align-middle caption-top">
                        <TableHeader className="bg-muted/50">
                            <TableRow className="bg-primary/5 hover:bg-primary/10 border-b-primary/20">
                            <TableHead className="w-[28%] text-primary font-bold">
                                Hari, Tanggal
                            </TableHead>
                            <TableHead className="text-primary font-bold">Nama</TableHead>
                            <TableHead className="text-primary font-bold">Blok</TableHead>
                            <TableHead className="text-primary font-bold">No HP</TableHead>
                            <TableHead className="text-primary font-bold">
                                Pengganti Ronda
                            </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading
                            ? Array.from({ length: 15 }).map((_, index) => (
                                <TableRow key={index}>
                                    <TableCell>
                                    <Skeleton className="h-5 w-32" />
                                    </TableCell>
                                    <TableCell>
                                    <Skeleton className="h-5 w-24" />
                                    </TableCell>
                                    <TableCell>
                                    <Skeleton className="h-5 w-10" />
                                    </TableCell>
                                    <TableCell>
                                    <Skeleton className="h-5 w-28" />
                                    </TableCell>
                                    <TableCell>
                                    <Skeleton className="h-5 w-20" />
                                    </TableCell>
                                </TableRow>
                                ))
                            : tableScheduleEntries.length > 0 ? (
                                tableScheduleEntries.map((entry, index) => {
                                const showDate = entry.hariTanggal !== lastDate;
                                if (showDate) {
                                    dateGroupIndex++;
                                }
                                const isEvenGroup = dateGroupIndex % 2 === 0;
                                const isJumat = entry.hariTanggal.startsWith('Jumat');

                                if (showDate) {
                                    lastDate = entry.hariTanggal;
                                    const rowSpan = countConsecutiveDates(
                                    tableScheduleEntries,
                                    index
                                    );
                                    return (
                                    <TableRow
                                        key={index}
                                        className={cn(
                                        "transition-colors hover:bg-primary/10 dashboard-row",
                                        isJumat 
                                            ? "bg-yellow-100/50 dark:bg-yellow-900/20 dashboard-friday" 
                                            : !isEvenGroup 
                                            ? "bg-secondary/30 dashboard-alt-row" 
                                            : ""
                                        )}
                                    >
                                        <TableCell
                                        className="font-medium align-top p-3 dashboard-date-cell"
                                        rowSpan={rowSpan}
                                        >
                                        <div className="dashboard-date-badge">Malam ronda</div>
                                        <div className="dashboard-date-value">{entry.hariTanggal}</div>
                                        </TableCell>
                                        {entry.isEmptySchedule ? (
                                        renderEmptyScheduleCell()
                                        ) : (
                                        <>
                                            <TableCell className="p-3">
                                            <div className="dashboard-person-cell">
                                                <div>
                                                <div className="dashboard-person-name">{entry.nama}</div>
                                                </div>
                                            </div>
                                            </TableCell>
                                            <TableCell className="p-3">
                                            <span className="dashboard-block-pill">{entry.blok}</span>
                                            </TableCell>
                                            <TableCell className="p-3">
                                            <span className="dashboard-phone-text">{entry.noHp}</span>
                                            </TableCell>
                                            <TableCell
                                            className={cn(
                                                'p-3',
                                                entry.pengganti && 'font-semibold text-accent-foreground'
                                            )}
                                            >
                                            {entry.pengganti ? (
                                                <div className="dashboard-replacement-cell">
                                                <span className="dashboard-replacement-badge">Pengganti</span>
                                                <span className="dashboard-replacement-name">{entry.pengganti}</span>
                                                </div>
                                            ) : (
                                                <span className="dashboard-original-badge">-</span>
                                            )}
                                            </TableCell>
                                        </>
                                        )}
                                    </TableRow>
                                    );
                                }
                                return (
                                    <TableRow
                                    key={index}
                                    className={cn(
                                        "transition-colors hover:bg-primary/10 dashboard-row",
                                        isJumat 
                                        ? "bg-yellow-100/50 dark:bg-yellow-900/20 dashboard-friday" 
                                        : !isEvenGroup 
                                        ? "bg-secondary/30 dashboard-alt-row" 
                                        : ""
                                    )}
                                    >
                                    {entry.isEmptySchedule ? (
                                        renderEmptyScheduleCell()
                                    ) : (
                                        <>
                                        <TableCell className="p-3">
                                            <div className="dashboard-person-cell">
                                            <div>
                                                <div className="dashboard-person-name">{entry.nama}</div>
                                            </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="p-3">
                                            <span className="dashboard-block-pill">{entry.blok}</span>
                                        </TableCell>
                                        <TableCell className="p-3">
                                            <span className="dashboard-phone-text">{entry.noHp}</span>
                                        </TableCell>
                                        <TableCell
                                            className={cn(
                                            'p-3',
                                            entry.pengganti && 'font-semibold text-accent-foreground'
                                            )}
                                        >
                                            {entry.pengganti ? (
                                            <div className="dashboard-replacement-cell">
                                                <span className="dashboard-replacement-badge">Pengganti</span>
                                                <span className="dashboard-replacement-name">{entry.pengganti}</span>
                                            </div>
                                            ) : (
                                            <span className="dashboard-original-badge">-</span>
                                            )}
                                        </TableCell>
                                        </>
                                    )}
                                    </TableRow>
                                );
                                })
                            ) : (
                                <TableRow>
                                <TableCell colSpan={5} className="text-center h-24">
                                    {searchQuery ? "Nama tidak ditemukan pada jadwal bulan ini." : "Jadwal untuk bulan ini belum dibuat."}
                                </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                        </Table>
                    </div>
                </TabsContent>
                <TabsContent value="calendar" className="mt-0">
                    {selectedMonth && (
                        <DashboardCalendar 
                            year={parseInt(selectedMonth.split('-')[0])} 
                            month={parseInt(selectedMonth.split('-')[1])} 
                            scheduleEntries={processedScheduleEntries} 
                        />
                    )}
                </TabsContent>
              </Tabs>
            </main>

            <aside className="lg:col-span-2 space-y-6 animate-in slide-in-from-right-8 duration-700 delay-300 fill-mode-both">
              
              <DashboardLeaderboard checkIns={allCheckIns || []} />

              <InfoCard
                title="Back Up / Pengganti Ronda"
                data={backupPersons}
                isLoading={isLoading}
              />
              <InfoCard
                title="Koordinator Ronda"
                data={coordinatorPersons}
                isLoading={isLoading}
              />

              <Card className="border-0 shadow-sm app-surface dashboard-side-card">
                <CardHeader className="pb-3 border-bottom border-opacity-10">
                  <CardTitle className="text-lg">
                    Informasi
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-4">
                  {infoItems.map((item) => (
                    <div key={item.id} className="flex items-start gap-3">
                      <div className="flex-shrink-0 h-5 w-5 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs mt-0.5">
                        {item.id}
                      </div>
                      <span className="text-muted-foreground">{item.text}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </aside>
          </div>
      </div>
    </div>
  );
}
