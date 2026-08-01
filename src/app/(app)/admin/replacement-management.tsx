'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, collectionGroup, doc } from 'firebase/firestore';
import { logAdminActivity } from '@/lib/audit-logger';
import { useUser } from '@/firebase';
import type { RondaSchedule, Warga } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { Combobox } from '@/components/ui/combobox';
import { Search, UserMinus, UserPlus, Loader2 } from 'lucide-react';

function getScheduleDateKey(dateValue: string) {
    const scheduleDate = new Date(dateValue);
    return `${scheduleDate.getUTCFullYear()}-${String(scheduleDate.getUTCMonth() + 1).padStart(2, '0')}-${String(scheduleDate.getUTCDate()).padStart(2, '0')}`;
}

type ScheduleWithUserName = RondaSchedule & {
    userName: string;
};

type ReplacementConflict = {
    type: 'replacement' | 'own-schedule';
    schedule: RondaSchedule;
};

export function ReplacementManagement() {
    const firestore = useFirestore();
    const { user } = useUser();
    const { toast } = useToast();
    const [selectedMonth, setSelectedMonth] = useState<string>('');
    
    useEffect(() => {
        const today = new Date();
        setSelectedMonth(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
    }, []);
    const [searchQuery, setSearchQuery] = useState('');

    const schedulesQuery = useMemoFirebase(() => (firestore ? collectionGroup(firestore, 'rondaSchedules') : null), [firestore]);
    const { data: allSchedules, isLoading: isSchedulesLoading } = useCollection<RondaSchedule>(schedulesQuery);

    const usersQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore]);
    const { data: allUsers, isLoading: isUsersLoading } = useCollection<Warga>(usersQuery);

    const usersMap = useMemo(() => new Map(allUsers?.map((user) => [user.id, user])), [allUsers]);

    const schedulesForMonth = useMemo<ScheduleWithUserName[]>(() => {
        if (!allSchedules || !usersMap.size || !selectedMonth) return [];
        const [year, month] = selectedMonth.split('-').map(Number);
        
        let filtered = allSchedules.filter(s => {
            if (!s.date) return false;
            const d = new Date(s.date);
            if (isNaN(d.getTime())) return false;
            return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month;
        });

        const mapped = filtered.map(s => ({ 
            ...s, 
            userName: usersMap.get(s.userId)?.name || 'Unknown' 
        }));

        if (searchQuery) {
            const lowQuery = searchQuery.toLowerCase();
            return mapped.filter(s => 
                s.userName.toLowerCase().includes(lowQuery) || 
                (s.replacementUserName && s.replacementUserName.toLowerCase().includes(lowQuery))
            ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        }

        return mapped.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [allSchedules, usersMap, selectedMonth, searchQuery]);

    const getReplacementConflicts = (schedule: ScheduleWithUserName, replacementUserId?: string | null): ReplacementConflict[] => {
        if (!replacementUserId || !allSchedules) return [];

        const selectedDateKey = getScheduleDateKey(schedule.date);
        return allSchedules.filter((item) => (
            item.id !== schedule.id &&
            getScheduleDateKey(item.date) === selectedDateKey &&
            item.replacementUserId === replacementUserId
        )).map((item) => ({
            type: 'replacement' as const,
            schedule: item,
        }));
    };

    const getOwnScheduleConflicts = (schedule: ScheduleWithUserName, replacementUserId?: string | null): ReplacementConflict[] => {
        if (!replacementUserId || !allSchedules) return [];

        const selectedDateKey = getScheduleDateKey(schedule.date);
        return allSchedules.filter((item) => (
            item.id !== schedule.id &&
            getScheduleDateKey(item.date) === selectedDateKey &&
            item.userId === replacementUserId
        )).map((item) => ({
            type: 'own-schedule' as const,
            schedule: item,
        }));
    };

    const getAllReplacementConflicts = (schedule: ScheduleWithUserName, replacementUserId?: string | null) => {
        return [
            ...getReplacementConflicts(schedule, replacementUserId),
            ...getOwnScheduleConflicts(schedule, replacementUserId),
        ];
    };

    const schedulesWithReplacementConflicts = useMemo(() => {
        return schedulesForMonth.filter((schedule) => getAllReplacementConflicts(schedule, schedule.replacementUserId).length > 0);
    }, [schedulesForMonth, allSchedules]);

    const buildReplacementOptions = (schedule: ScheduleWithUserName) => {
        if (!allUsers) return [];

        return [
            { value: 'clear', label: '--- Hapus Pengganti (Kembali ke Asli) ---' },
            ...allUsers
                .filter((user) => {
                    const conflicts = getAllReplacementConflicts(schedule, user.id);
                    return conflicts.length === 0 || user.id === schedule.replacementUserId;
                })
                .map((user) => {
                    const conflicts = getAllReplacementConflicts(schedule, user.id);
                    const hasOwnScheduleConflict = conflicts.some((conflict) => conflict.type === 'own-schedule');
                    const hasReplacementConflict = conflicts.some((conflict) => conflict.type === 'replacement');
                    const statusSuffix = hasOwnScheduleConflict
                        ? ' — sudah ronda di tanggal ini'
                        : hasReplacementConflict
                        ? ' — sudah dipakai di tanggal ini'
                        : '';

                    return {
                        value: user.id,
                        label: `${user.name} (${user.role === 'backup' ? 'Backup' : user.address})${statusSuffix}`,
                    };
                })
        ];
    };

    const handleReplacementChange = async (schedule: ScheduleWithUserName, newReplacementId: string) => {
        if (!firestore) return;
        
        const isClearing = newReplacementId === 'clear' || !newReplacementId;
        const replacementUser = isClearing ? null : allUsers?.find(u => u.id === newReplacementId);

        if (!isClearing) {
            const conflictingSchedules = getAllReplacementConflicts(schedule, newReplacementId);
            if (conflictingSchedules.length > 0) {
                const formattedDate = format(new Date(schedule.date), 'dd MMMM yyyy', { locale: idLocale });
                const hasOwnScheduleConflict = conflictingSchedules.some((conflict) => conflict.type === 'own-schedule');
                toast({
                    title: hasOwnScheduleConflict ? 'Warga Sudah Ada Jadwal' : 'Pengganti Sudah Dipakai',
                    description: hasOwnScheduleConflict
                        ? `${replacementUser?.name || 'Warga terpilih'} sudah punya jadwal ronda pada ${formattedDate}. Silakan pilih nama lain agar tidak bentrok satu malam.`
                        : `${replacementUser?.name || 'Warga terpilih'} sudah menjadi pengganti pada ${formattedDate}. Silakan pilih nama lain agar tidak bentrok.`,
                    variant: 'destructive',
                });
                return;
            }
        }
        
        const scheduleRef = doc(firestore, 'users', schedule.userId, 'rondaSchedules', schedule.id);
        
        updateDocumentNonBlocking(scheduleRef, {
            replacementUserId: isClearing ? null : newReplacementId,
            replacementUserName: isClearing ? null : replacementUser?.name,
        });
        
        await logAdminActivity(
            firestore, 
            user?.email || 'Admin', 
            isClearing ? 'Hapus Pengganti Jadwal' : 'Ubah Pengganti Jadwal', 
            isClearing 
                ? `Menghapus pengganti untuk ${schedule.userName} pada tanggal ${schedule.date}` 
                : `Menetapkan ${replacementUser?.name} sebagai pengganti ${schedule.userName} pada tanggal ${schedule.date}`
        );

        toast({ 
            title: isClearing ? 'Pengganti Dihapus' : 'Pengganti Berhasil Dipasang', 
            description: isClearing ? `Jadwal ${schedule.userName} kembali ke nama asli.` : `${replacementUser?.name} sekarang menggantikan ${schedule.userName}.` 
        });
    };

    const isLoading = isSchedulesLoading || isUsersLoading;

    return (
        <div className="space-y-6">
            <Card className="shadow-sm border-0 app-surface">
                <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                        <UserPlus className="h-5 w-5 text-primary" />
                        Kelola Pengganti / Tukar Nama
                    </CardTitle>
                    <CardDescription>
                        Gunakan menu ini untuk mengganti nama warga pada tanggal yang sudah ada di jadwal tanpa menghapus data asli.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="rounded-4 border bg-white p-4 shadow-sm">
                        <div className="d-flex align-items-start gap-3">
                            <div className="rounded-4 bg-primary bg-opacity-10 border border-primary border-opacity-10 p-3 text-primary">
                                <UserPlus className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="small text-uppercase fw-semibold text-primary mb-1">Replacement Manager</div>
                                <div className="fw-semibold">Atur pengganti dengan cepat dan aman</div>
                                <div className="small text-muted">Semua perubahan tetap memakai data jadwal yang sama, hanya tampilannya yang dibuat lebih rapi dan mudah dipindai.</div>
                            </div>
                        </div>
                    </div>
                    {schedulesWithReplacementConflicts.length > 0 && (
                        <div className="rounded-4 border border-warning-subtle bg-warning bg-opacity-10 px-4 py-3 text-sm text-warning-emphasis shadow-sm">
                            Ada <span className="fw-semibold">{schedulesWithReplacementConflicts.length}</span> jadwal di bulan ini yang masih bentrok. Silakan cek baris yang bertanda <span className="fw-semibold">Bentrok pengganti</span>.
                        </div>
                    )}
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Pilih Bulan</label>
                            <Input className="rounded-pill" type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Cari Nama Warga</label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    placeholder="Cari warga asli atau pengganti..." 
                                    className="pl-8 rounded-pill"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border rounded-4 overflow-hidden bg-white shadow-sm">
                        <Table>
                            <TableHeader className="bg-body-tertiary">
                                <TableRow>
                                    <TableHead className="w-[150px]">Tanggal</TableHead>
                                    <TableHead>Warga Asli</TableHead>
                                    <TableHead className="w-[300px]">Nama Pengganti (Jika Ada)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center py-20">
                                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                            <p className="mt-2 text-muted-foreground">Memuat data jadwal...</p>
                                        </TableCell>
                                    </TableRow>
                                ) : schedulesForMonth.length > 0 ? (
                                    schedulesForMonth.map((s) => (
                                        <TableRow key={s.id} className="hover:bg-muted/30">
                                            <TableCell className="font-medium">
                                                {format(new Date(s.date), 'dd MMM yyyy', { locale: idLocale })}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">{s.userName}</span>
                                                    <span className="text-xs text-muted-foreground">{usersMap.get(s.userId)?.address || '-'}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {getAllReplacementConflicts(s, s.replacementUserId).length > 0 && (
                                                    <div className="mb-2 rounded-4 border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                                                        Bentrok pengganti: nama ini sudah dipakai atau sudah punya jadwal ronda lain di tanggal yang sama.
                                                    </div>
                                                )}
                                                <Combobox 
                                                    value={s.replacementUserId || ''} 
                                                    onValueChange={(id) => handleReplacementChange(s, id)}
                                                    options={buildReplacementOptions(s)}
                                                    placeholder="Pilih warga pengganti..."
                                                    searchPlaceholder="Cari nama warga/backup..."
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center py-20 text-muted-foreground italic">
                                            Tidak ada jadwal ditemukan untuk bulan/pencarian ini.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-primary/5 border-dashed border-primary/20 shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold text-primary flex items-center gap-2">
                            <UserPlus className="h-4 w-4" /> CARA MENGGANTI NAMA
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs space-y-2 text-muted-foreground">
                        <p>1. Pilih bulan jadwal yang ingin diubah.</p>
                        <p>2. Cari nama warga asli yang ingin diganti posisinya.</p>
                        <p>3. Pilih nama pengganti dari daftar (Bisa warga lain atau tim Backup).</p>
                        <p>4. Nama pengganti akan otomatis tampil di dashboard dan hasil cetak PDF.</p>
                    </CardContent>
                </Card>

                <Card className="bg-orange-50/50 border-dashed border-orange-200 shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold text-orange-600 flex items-center gap-2">
                            <UserMinus className="h-4 w-4" /> CARA MENGHAPUS PENGGANTI
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs space-y-2 text-muted-foreground">
                        <p>1. Cari warga yang memiliki status pengganti.</p>
                        <p>2. Pada kolom pengganti, pilih opsi <b>"--- Hapus Pengganti ---"</b> di bagian paling atas daftar.</p>
                        <p>3. Jadwal akan otomatis kembali menggunakan nama warga asli.</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}