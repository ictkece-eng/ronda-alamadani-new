'use client';

import * as React from 'react';
import { Megaphone, X } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Announcement } from '@/lib/types';
import { cn } from '@/lib/utils';

export function InfoAlert() {
  const firestore = useFirestore();
  const { user: currentUser } = useUser();
  const announcementsRef = useMemoFirebase(() => (firestore && currentUser) ? collection(firestore, 'announcements') : null, [firestore, currentUser]);
  const { data: announcements, isLoading } = useCollection<Announcement>(announcementsRef);
  
  const [dismissed, setDismissed] = React.useState<string[]>([]);

  // Only show active announcements that haven't been dismissed by the user locally
  const activeAnnouncements = React.useMemo(() => {
    if (!announcements) return [];
    return announcements.filter(a => a.isActive && !dismissed.includes(a.id));
  }, [announcements, dismissed]);

  if (isLoading || activeAnnouncements.length === 0) return null;

  const currentAnnouncement = activeAnnouncements[0];

  return (
    <div className={cn("bg-gradient-to-r from-amber-500 to-amber-600 text-white relative isolate overflow-hidden px-6 py-2.5 sm:px-3.5 sm:before:flex-1 shadow-md z-50 animate-in slide-in-from-top-full duration-500")}>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <p className="text-sm/6 flex items-center gap-2">
          <Megaphone className="h-4 w-4 shrink-0" />
          <strong className="font-semibold">{currentAnnouncement.title}</strong>
          <svg viewBox="0 0 2 2" className="mx-2 inline h-0.5 w-0.5 fill-current" aria-hidden="true"><circle cx={1} cy={1} r={1} /></svg>
          {currentAnnouncement.content}
        </p>
      </div>
      <div className="flex flex-1 justify-end absolute right-2 top-1/2 -translate-y-1/2">
        <button 
          type="button" 
          className="-m-3 p-3 focus-visible:outline-offset-[-4px] text-white/80 hover:text-white"
          onClick={() => setDismissed(prev => [...prev, currentAnnouncement.id])}
        >
          <span className="sr-only">Tutup pengumuman</span>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
