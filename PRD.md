# Product Requirements Document (PRD)
## Ronda Alam Madani Schedule Management System

**Versi:** 1.0.0
**Tanggal:** 2 Agustus 2026
**Lingkungan:** Perum. Alam Madani RT 08 / RW 20

---

## 1. Pendahuluan
### 1.1 Latar Belakang
Pengelolaan jadwal ronda malam di Perumahan Alam Madani RT 08 / RW 20 sebelumnya dilakukan secara manual atau melalui grup obrolan (WhatsApp), yang sering kali menyebabkan kebingungan terkait jadwal harian, pertukaran jadwal, atau absensi pengganti. 

### 1.2 Tujuan Produk
Aplikasi **Ronda Alam Madani** dibangun untuk mendigitalisasi dan mengotomatisasi pengelolaan jadwal ronda. Tujuan utamanya adalah untuk mempermudah warga dalam memantau jadwal, memfasilitasi Koordinator dalam menyusun rotasi harian, serta memberikan kemudahan bagi Ketua RT/Admin untuk mengelola data warga secara transparan.

---

## 2. Pengguna & Hak Akses (Roles)
Sistem ini membagi pengguna ke dalam 4 (empat) peran utama:

1. **Guest (Tamu / Publik)**
   - Warga perumahan atau publik yang belum / tidak melakukan login.
   - Hanya memiliki akses untuk melihat **Dashboard Utama** (Tabel dan Kalender Jadwal Bulan Berjalan).

2. **Warga (Normal User)**
   - Pengguna terdaftar (warga) yang login melalui otentikasi Firebase.
   - Dapat melihat jadwal ronda pribadi maupun keseluruhan.
   - Dapat mengajukan **Permintaan Perubahan Jadwal** (*Schedule Request*) jika berhalangan hadir.

3. **Koordinator (Coordinator)**
   - Warga yang ditunjuk khusus untuk mengoordinasi jadwal.
   - Menerima dan memproses pengajuan pergantian jadwal warga.
   - Menetapkan "Pengganti Ronda" (*Backup*) pada suatu tanggal.

4. **Master Admin (Ketua RT / Administrator)**
   - Pemegang kendali penuh aplikasi (akses *bypass* VIP berdasarkan UID/Email).
   - Melakukan pembuatan/penyusunan ulang jadwal bulanan secara otomatis (*Generate Schedule*).
   - Manajemen data pengguna (Menambah, Mengedit, Menghapus Warga).
   - Mengatur hak akses peran (Admin Roles, Coordinator, Backup).
   - Melihat Log Aktivitas (*Audit Logs*) secara sistem.

---

## 3. Ruang Lingkup Fitur (Features Scope)

### 3.1. Fitur Utama (Core Features)
*   **Live Dashboard (Public & Private):**
    *   Pemantauan jadwal secara *real-time* yang dapat dilihat dalam 2 format: Tabel Data & Kalender Interaktif.
    *   Statistik singkat mengenai jumlah Hari Terjadwal, Total Baris, dan Personel Support (Backup & Koordinator).
    *   Highlight visual khusus untuk jadwal malam Jumat (visual berbeda).
*   **Auto-Generate Schedule (Admin):**
    *   Algoritma untuk menghasilkan jadwal bulanan baru, yang membagi warga secara merata ke dalam kelompok hari tanpa bentrok ganda.
*   **Manajemen Warga (Admin):**
    *   Sistem CRUD (Create, Read, Update, Delete) data profil warga (Nama, Blok, No. HP, Role).
*   **Manajemen Pergantian / Request (Warga & Koordinator):**
    *   Warga dapat memilih tanggal yang dijadwalkan dan mengajukan alasan berhalangan.
    *   Koordinator / Admin dapat menyetujui, menolak, atau mencarikan profil Warga Pengganti untuk hari tersebut.
    *   Saat pengganti disetujui, label khusus "Pengganti" akan tampil di tabel Dashboard.
*   **Sistem Keamanan & Proteksi Auth:**
    *   Otentikasi menggunakan Google Sign-In via Firebase Auth.
    *   Proteksi ketat *Firestore Security Rules* dimana fitur Manajemen dan Operasional HANYA dapat dibaca/ditulis oleh pengguna yang terotentikasi & berwenang.

### 3.2. Fitur Opsional / Rencana Mendatang (Future Roadmap)
*(Catatan: Fitur-fitur ini statusnya saat ini dalam kondisi non-aktif / dalam tahap pengembangan berkelanjutan untuk menjaga stabilitas arsitektur versi 1.0).*
*   **Check-In (Absensi GPS/Realtime):** Tombol agar warga dapat melakukan validasi bahwa mereka telah hadir di poskamling.
*   **Gamifikasi / Papan Peringkat (Leaderboard):** Sistem poin penghargaan bagi warga paling rajin.
*   **Sistem Broadcast Pengumuman (Info Alert):** Papan informasi terpusat di dashboard untuk mengabarkan berita penting lingkungan.

---

## 4. Arsitektur Teknis & Tech Stack
*   **Frontend Framework:** Next.js (App Router, Server & Client Components).
*   **Bahasa Pemrograman:** TypeScript.
*   **Styling:** Tailwind CSS, dipadukan dengan standar UI Bootstrap-like dan desain kaca (*glassmorphism*).
*   **UI Components:** Radix UI (implementasi via *shadcn/ui*), Lucide React (ikon).
*   **Manajemen State Form:** React Hook Form terintegrasi dengan *Zod* (Validasi Schema).
*   **Database & Backend Service:** Google Firebase (Firestore Database).
*   **Otentikasi:** Firebase Authentication (Google Auth Provider).
*   **Deployment:** Vercel Hosting.

---

## 5. Constraint & Performa Aplikasi
*   **Non-Destructive Update:** Semua pengembangan dan perbaikan baru (termasuk *state management*) tidak boleh merusak fungsionalitas publik atau memberikan efek *render* reaktif yang tidak terbatas (*infinite loop*).
*   **Hydration Error Prevention:** Menggunakan render sisi klien untuk halaman yang memerlukan kalkulasi Firebase `useMemoFirebase` guna menghindari *mismatch* SSR di Next.js.
*   **Kestabilan Akses:** Tabel Dashboard utama diatur agar `collectionGroup` jadwal dapat secara aman dibaca oleh properti tamu (Guest) tanpa menyebabkan *Client-side Exception Error* akibat *Firestore Permission Denied*.
*   **Sistem Error Boundary:** Apabila terjadi galat teknis pada komponen spesifik, aplikasi wajib meredam *crash* menggunakan Error Boundary (telah dipersiapkan pada Next.js).

---
*Dibuat secara otomatis untuk Manajemen Dokumentasi Proyek Perum. Alam Madani.*
