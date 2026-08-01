'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle2 } from 'lucide-react';
import { addDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { RondaSchedule, Warga } from '@/lib/types';

export function CheckInButton({ 
  user, 
  todaySchedules,
  onCheckInSuccess
}: { 
  user: Warga | null; 
  todaySchedules: RondaSchedule[];
  onCheckInSuccess?: () => void;
}) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isCheckingIn, setIsCheckingIn] = React.useState(false);
  const [hasCheckedIn, setHasCheckedIn] = React.useState(false);

  // Check if user is scheduled today
  const userScheduleToday = React.useMemo(() => {
    if (!user) return null;
    return todaySchedules.find(s => 
      s.userId === user.id || s.replacementUserId === user.id
    );
  }, [user, todaySchedules]);

  // Check if already checked in
  React.useEffect(() => {
    if (!user || !userScheduleToday || !firestore) return;

    const checkExisting = async () => {
      const q = query(
        collection(firestore, 'checkIns'),
        where('userId', '==', user.id),
        where('scheduleId', '==', userScheduleToday.id)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        setHasCheckedIn(true);
      }
    };
    checkExisting();
  }, [user, userScheduleToday, firestore]);


  if (!user || !userScheduleToday) {
    return null; // Don't show if not scheduled today
  }

  const handleCheckIn = async () => {
    if (!firestore || !userScheduleToday) return;
    
    setIsCheckingIn(true);
    try {
      await addDoc(collection(firestore, 'checkIns'), {
        userId: user.id,
        userName: user.name,
        scheduleId: userScheduleToday.id,
        scheduleDate: userScheduleToday.date,
        checkInTime: new Date().toISOString(),
      });
      
      setHasCheckedIn(true);
      toast({
        title: "Check-In Berhasil!",
        description: "Terima kasih telah hadir ronda malam ini.",
      });
      
      if (onCheckInSuccess) onCheckInSuccess();
      
    } catch (error) {
      toast({
        title: "Check-In Gagal",
        description: "Terjadi kesalahan. Silakan coba lagi.",
        variant: "destructive"
      });
    } finally {
      setIsCheckingIn(false);
    }
  };

  if (hasCheckedIn) {
    return (
      <Button variant="outline" className="w-full bg-green-50 text-green-700 border-green-200 hover:bg-green-100 cursor-default" disabled>
        <CheckCircle2 className="mr-2 h-4 w-4" />
        Sudah Check-In Hari Ini
      </Button>
    );
  }

  return (
    <Button 
      className="w-full shadow-sm" 
      onClick={handleCheckIn} 
      disabled={isCheckingIn}
    >
      <CheckCircle2 className="mr-2 h-4 w-4" />
      {isCheckingIn ? "Memproses..." : "Check-In Ronda Sekarang"}
    </Button>
  );
}
