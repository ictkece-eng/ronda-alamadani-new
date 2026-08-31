'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { useAuth, useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GenerateScheduleForm } from './generate-schedule-form';
import { UserManagement } from './user-management';
import { Users, FileText, GitPullRequest, Download, History, Search, LogOut, Menu, UserCheck, Home, Users2, CalendarClock, Loader2, MapPinned, Megaphone, Activity } from 'lucide-react';
import { ScheduleRequests } from './schedule-requests';
import { ReplacementManagement } from './replacement-management';
import { ExportSchedule } from './export-schedule';
import { ScheduleHistory } from './schedule-history';
import { BlockLocationMap } from './block-location-map';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AnnouncementsManagement } from './announcements-management';
import { AuditLogs } from './audit-logs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { collection, doc, query, where, limit } from 'firebase/firestore';
import type { Warga } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

const StatCard = ({ title, value, icon: Icon, isLoading }: { title: string, value: string | number, icon: React.ElementType, isLoading: boolean }) => (
    <Card className="h-100 shadow-sm border-0 overflow-hidden app-surface">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
            <div className="rounded-4 p-2 bg-primary bg-opacity-10 border border-primary border-opacity-10">
                <Icon className="h-4 w-4 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <Skeleton className="h-8 w-24" />
            ) : (
                <div className="text-3xl font-bold mt-1">{value}</div>
            )}
        </CardContent>
    </Card>
)

const DashboardView = ({ userData }: { userData: Warga | null }) => {
    const firestore = useFirestore();

    const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const { data: users, isLoading: isUsersLoading } = useCollection<Warga>(usersQuery);

    const stats = useMemo(() => {
        // Updated logic to match UserManagement RONDA card
        const totalUsers = users?.filter(u => 
            u.role === 'user' || 
            u.role === 'coordinator' || 
            (u.role === 'backup' && u.includeInSchedule === true)
        ).length ?? 0;
        const totalCoordinators = users?.filter(u => u.role === 'coordinator').length ?? 0;
        const totalBackups = users?.filter(u => u.role === 'backup').length ?? 0;

        return { totalUsers, totalCoordinators, totalBackups };
    }, [users]);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="display-6 fw-bold tracking-tight text-primary mb-1">Hi, {userData?.name || 'Warga'}!</h2>
                <p className="text-muted-foreground mt-1 text-lg mb-0">Dashboard Admin Ronda</p>
            </div>
            <div className="row g-4">
                <div className="col-12 col-md-6 col-xl-4"><StatCard title="Total Warga Ronda" value={stats.totalUsers} icon={Users} isLoading={isUsersLoading} /></div>
                <div className="col-12 col-md-6 col-xl-4"><StatCard title="Koordinator" value={stats.totalCoordinators} icon={UserCheck} isLoading={isUsersLoading} /></div>
                <div className="col-12 col-md-6 col-xl-4"><StatCard title="Backup / Pengganti" value={stats.totalBackups} icon={GitPullRequest} isLoading={isUsersLoading} /></div>
            </div>
        </div>
    );
};


export function AdminTabs() {
    const [view, setView] = useState('dashboard');
    const auth = useAuth();
    const { user: authUser } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const router = useRouter();

    const userDocRef = useMemoFirebase(() => (firestore && authUser ? doc(firestore, 'users', authUser.uid) : null), [firestore, authUser]);
    const { data: userData, isLoading: isRoleLoading } = useDoc<Warga>(userDocRef);

    const handleLogout = async () => {
        if (!auth) return;
        try {
            await signOut(auth);
            toast({ title: 'Logout Berhasil', description: 'Anda telah keluar dari aplikasi.' });
            router.push('/dashboard');
        } catch (error) {
            toast({ title: 'Logout Gagal', description: 'An error occurred during logout.', variant: 'destructive' });
        }
    };

    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: Home },
        { id: 'generate-schedule', label: 'Generate Schedule', icon: CalendarClock },
        { id: 'users', label: 'Users/Warga', icon: Users2 },
        { id: 'announcements', label: 'Pengumuman', icon: Megaphone },
        { id: 'block-map', label: 'Denah Blok', icon: MapPinned },
        { id: 'requests', label: 'Schedule Requests', icon: FileText },
        { id: 'replacements', label: 'Replacements', icon: GitPullRequest },
        { id: 'export', label: 'Export Schedule', icon: Download },
        { id: 'audit-logs', label: 'Log Aktifitas', icon: Activity },
        { id: 'history', label: 'Schedule History', icon: History },
    ];

    const renderView = () => {
        if (isRoleLoading) return <div className="flex justify-center p-24"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;

        switch (view) {
            case 'dashboard':
                return <DashboardView userData={userData} />;
            case 'generate-schedule':
                return (
                    <Card className="shadow-sm border-0 app-surface">
                        <CardHeader>
                            <CardTitle>Automated Schedule Generation</CardTitle>
                            <CardDescription>Generate a one-month ronda schedule automatically.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <GenerateScheduleForm />
                        </CardContent>
                    </Card>
                );
            case 'users':
                return <UserManagement />;
            case 'announcements':
                return <AnnouncementsManagement />;
            case 'block-map':
                return <BlockLocationMap />;
            case 'requests':
                return <ScheduleRequests />;
            case 'replacements':
                return <ReplacementManagement />;
            case 'export':
                return (
                     <Card className="shadow-sm border-0 app-surface">
                        <CardHeader>
                            <CardTitle>Export Schedule</CardTitle>
                            <CardDescription>Export the monthly ronda schedule to PDF or PNG format.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ExportSchedule />
                        </CardContent>
                    </Card>
                );
            case 'audit-logs':
                return <AuditLogs />;
            case 'history':
                return <ScheduleHistory />;
            default:
                return <DashboardView userData={userData} />;
        }
    };

    const MainNav = ({ className }: { className?: string }) => (
         <nav className={cn("nav nav-pills flex-nowrap gap-2 overflow-auto py-2", className)}>
            {navItems.map(item => (
                <button
                    key={item.id}
                    onClick={() => setView(item.id)}
                    className={cn(
                        "nav-link d-inline-flex align-items-center gap-2 rounded-pill px-3 py-2 fw-semibold text-nowrap border border-transparent bg-transparent text-muted-foreground transition-all",
                        view === item.id && "active bg-primary text-white shadow-sm",
                        view !== item.id && "hover:bg-white hover:border-primary-subtle hover:text-primary"
                    )}
                >
                    <item.icon className="h-5 w-5" />
                    <span>{item.label}</span>
                </button>
            ))}
        </nav>
    );

    return (
        <div className="d-flex min-vh-100 bg-slate-50">
            {/* Sidebar Desktop */}
            <aside className="d-none d-lg-flex flex-column bg-white border-end shadow-sm position-fixed h-100 z-3" style={{ width: '260px' }}>
                <div className="p-4 border-bottom d-flex align-items-center gap-2">
                    <div className="rounded-3 bg-primary bg-opacity-10 p-2 text-primary">
                        <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                        <h6 className="fw-bold text-primary mb-0 leading-none">Ronda Planner</h6>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Alam Madani</span>
                    </div>
                </div>
                <div className="flex-grow-1 overflow-y-auto p-3 custom-scrollbar">
                    <div className="text-[11px] text-slate-400 fw-bold text-uppercase mb-2 px-3 mt-2 tracking-wider">Menu Utama</div>
                    <MainNav className="d-flex flex-column gap-1" />
                </div>
                <div className="p-4 border-top bg-slate-50/50">
                    <Button variant="outline" className="w-100 justify-content-start text-slate-600 hover:text-destructive hover:bg-red-50 hover:border-red-200" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" /> Keluar
                    </Button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-grow-1 d-flex flex-column w-100" style={{ marginLeft: '0' }} >
                <style dangerouslySetInnerHTML={{__html: `
                    @media (min-width: 992px) { .admin-main-content { margin-left: 260px !important; } }
                    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                    .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
                `}} />
                
                {/* Mobile Header */}
                <header className="d-lg-none sticky-top z-3 border-bottom bg-white shadow-sm px-3 d-flex align-items-center justify-content-between" style={{ height: '4rem' }}>
                    <div className="d-flex align-items-center gap-3">
                         <Sheet>
                            <SheetTrigger asChild>
                                <Button size="icon" variant="ghost" className="text-slate-600">
                                    <Menu className="h-5 w-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-[280px] p-0 flex flex-col">
                                <div className="p-4 border-bottom d-flex align-items-center gap-2">
                                    <div className="rounded-3 bg-primary bg-opacity-10 p-2 text-primary">
                                        <UserCheck className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <SheetTitle className="fw-bold text-primary mb-0 text-base leading-none">Ronda Planner</SheetTitle>
                                        <SheetDescription className="text-[10px] uppercase tracking-widest">Alam Madani</SheetDescription>
                                    </div>
                                </div>
                                <div className="flex-grow-1 overflow-y-auto p-3">
                                    <div className="text-[11px] text-slate-400 fw-bold text-uppercase mb-2 px-3 tracking-wider">Menu Utama</div>
                                    <MainNav className="d-flex flex-column gap-1" />
                                </div>
                                <div className="p-4 border-top">
                                    <Button variant="outline" className="w-100 justify-content-start text-slate-600 hover:text-destructive hover:bg-red-50 hover:border-red-200" onClick={handleLogout}>
                                        <LogOut className="mr-2 h-4 w-4" /> Keluar
                                    </Button>
                                </div>
                            </SheetContent>
                        </Sheet>
                        <span className="fw-bold text-slate-700">Admin Panel</span>
                    </div>
                </header>

                <main className="flex-grow-1 admin-main-content p-3 p-md-4 p-xl-5 transition-all w-100">
                    <div className="max-w-[1400px] mx-auto w-100">
                        {renderView()}
                    </div>
                </main>
            </div>
        </div>
    );
}
