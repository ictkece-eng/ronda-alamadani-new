'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { logAdminActivity } from '@/lib/audit-logger';
import { useUser } from '@/firebase';
import { Megaphone, Trash2, Edit2, CheckCircle, XCircle } from 'lucide-react';
import type { Announcement } from '@/lib/types';

export function AnnouncementsManagement() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const [title, setTitle] = React.useState('');
  const [content, setContent] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const announcementsRef = useMemoFirebase(() => firestore ? collection(firestore, 'announcements') : null, [firestore]);
  const { data: announcements, isLoading } = useCollection<Announcement>(announcementsRef);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;
    if (!title.trim() || !content.trim()) {
      toast({ title: 'Gagal', description: 'Judul dan isi tidak boleh kosong.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(firestore, 'announcements'), {
        title: title.trim(),
        content: content.trim(),
        createdAt: new Date().toISOString(),
        createdBy: 'Admin',
        isActive: true,
      });
      await logAdminActivity(firestore, user?.email || 'Admin', 'Buat Pengumuman', `Membuat pengumuman: ${title.trim()}`);
      toast({ title: 'Berhasil', description: 'Pengumuman berhasil ditambahkan.' });
      setTitle('');
      setContent('');
    } catch (error) {
      toast({ title: 'Gagal', description: 'Terjadi kesalahan.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'announcements', id), {
        isActive: !currentStatus
      });
      await logAdminActivity(firestore, user?.email || 'Admin', 'Ubah Status Pengumuman', `Mengubah status pengumuman (ID: ${id}) menjadi ${!currentStatus ? 'Aktif' : 'Non-aktif'}`);
    } catch (error) {
      toast({ title: 'Gagal', description: 'Tidak dapat mengubah status.', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!firestore) return;
    if (confirm('Yakin ingin menghapus pengumuman ini?')) {
      try {
        await deleteDoc(doc(firestore, 'announcements', id));
        await logAdminActivity(firestore, user?.email || 'Admin', 'Hapus Pengumuman', `Menghapus pengumuman (ID: ${id})`);
        toast({ title: 'Berhasil', description: 'Pengumuman dihapus.' });
      } catch (error) {
        toast({ title: 'Gagal', description: 'Tidak dapat menghapus pengumuman.', variant: 'destructive' });
      }
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-sm border-0 app-surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-primary" />
            Buat Pengumuman Baru
          </CardTitle>
          <CardDescription>Buat pengumuman yang akan tampil di bagian atas aplikasi untuk semua warga.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Judul Pengumuman</Label>
              <Input id="title" placeholder="Cth: Kerja Bakti Hari Minggu" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Isi Pengumuman</Label>
              <Textarea id="content" placeholder="Tulis pesan pengumuman..." rows={3} value={content} onChange={e => setContent(e.target.value)} />
            </div>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Menyimpan...' : 'Kirim Pengumuman'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-0 app-surface">
        <CardHeader>
          <CardTitle>Daftar Pengumuman</CardTitle>
          <CardDescription>Kelola pengumuman yang ada.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center p-4">Memuat data...</div>
          ) : announcements && announcements.length > 0 ? (
            <div className="space-y-3">
              {announcements.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(ann => (
                <div key={ann.id} className="p-4 border rounded-xl bg-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-primary">{ann.title}</span>
                      {ann.isActive ? (
                        <span className="badge bg-green-100 text-green-700 text-[10px]">Aktif</span>
                      ) : (
                        <span className="badge bg-gray-100 text-gray-700 text-[10px]">Non-aktif</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{ann.content}</p>
                    <div className="text-[10px] text-muted-foreground mt-2">Dibuat: {new Date(ann.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => toggleActive(ann.id, ann.isActive)}>
                      {ann.isActive ? 'Non-aktifkan' : 'Aktifkan'}
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(ann.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center p-8 text-muted-foreground bg-muted/20 rounded-xl">
              Belum ada pengumuman.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
