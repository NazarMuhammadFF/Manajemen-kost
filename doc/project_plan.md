# Rencana Perancangan & Pengerjaan Aplikasi Sistem Manajemen Kos Terpadu

Rencana ini disusun berdasarkan PRD untuk memastikan pengembangan berjalan sistematis, dimulai dari fondasi manajemen hingga fitur pelaporan.

---

## Fase 1: Fondasi & Manajemen Inti (Prioritas Utama)

_Fokus: Menyiapkan struktur proyek, database, dan pengelolaan data master (Kos & Kamar) agar sistem siap digunakan untuk pendataan._

### 1.1. Setup Project & Environment

- [x] **Inisialisasi Proyek**: Setup Tauri + React + Vite + TypeScript.
- [x] **UI Framework Setup**: Install Tailwind CSS & shadcn/ui.
- [x] **Database Setup**: Konfigurasi SQLite & koneksi di Rust (Tauri Command).
- [x] **State Management**: Setup Zustand untuk global state (User session, Active Kos).
- [x] **Routing Setup**: Install & konfigurasi React Router DOM. _(TAMBAHAN)_
- [x] **Path Alias**: Setup @ alias untuk import path yang lebih rapi. _(TAMBAHAN)_
- [x] **API Service Layer**: Buat service untuk memanggil Tauri commands dari frontend. _(TAMBAHAN)_
- [x] **Base UI Components**: Buat komponen dasar shadcn/ui (Button, Input, Label, Card). _(TAMBAHAN)_
- [x] **Layout Component**: Buat MainLayout dengan sidebar navigasi. _(TAMBAHAN)_
- [x] **Auth Guard**: Buat komponen untuk proteksi route berdasarkan status login. _(TAMBAHAN)_

### 1.2. Database Schema & Migration (Data Modeling)

- [x] **Schema User & Role**: Buat tabel `users`, `roles`, `user_kos`.
- [x] **Schema Kos**: Buat tabel `kos`.
- [x] **Schema Kamar**: Buat tabel `kamar`.
- [x] **Schema Penghuni**: Buat tabel `penghuni`. _(dipercepat dari Fase 2)_
- [x] **Schema Tagihan & Pembayaran**: Buat tabel `tagihan`, `pembayaran`. _(dipercepat dari Fase 3)_
- [x] **Schema Pengeluaran**: Buat tabel `pengeluaran`. _(dipercepat dari Fase 3)_
- [x] **Schema Komplain**: Buat tabel `komplain`. _(dipercepat dari Fase 4)_
- [x] **Seed Data**: Buat data awal untuk Super Admin & Role default (SUPER_ADMIN, ADMIN_KOS, PEMILIK).

### 1.3. Modul Autentikasi & Role Management

- [x] **Login Page**: UI & Logika login sederhana.
- [x] **Role Based Access Control (RBAC)**: Hook `useUserRole` untuk cek permission.
- [x] **Manajemen User (Super Admin)**: CRUD User (Tambah Admin/Pemilik).

### 1.4. Modul Manajemen Kos (Super Admin)

- [x] **List Kos**: Menampilkan daftar semua kos (Card grid view).
- [x] **CRUD Kos**: Tambah, Edit, Hapus data Kos (Nama, Alamat, Fasilitas, Aturan).
- [x] **Assign Pengelola**: Fitur untuk menunjuk siapa Admin & Pemilik dari sebuah Kos (via Dialog).

### 1.5. Modul Manajemen Kamar (Admin Kos)

- [x] **List Kamar**: Tampilan table kamar per kos dengan filter.
- [x] **CRUD Kamar**: Tambah, Edit, Hapus Kamar (Nomor, Tipe, Harga, Fasilitas).
- [x] **Status Kamar**: Logika status dasar (Kosong, Terisi, Booking, Maintenance) - Inline update.
- [x] **Stats Kamar**: Tampilan statistik kamar (Total, Kosong, Terisi, Maintenance).

---

## Fase 2: Manajemen Penghuni & Okupansi

_Fokus: Mengelola siklus hidup penghuni (Masuk -> Tinggal -> Keluar)._

### 2.1. Database Schema (Penghuni)

- [x] **Schema Penghuni**: Buat tabel `penghuni` (relasi ke `kamar`). _(Sudah dibuat di Fase 1.2)_

### 2.2. Modul Penghuni

- [ ] **List Penghuni**: Daftar penghuni aktif & history mantan penghuni.
- [ ] **Form Check-in**: Input data penghuni baru & pilih kamar.
  - _Logic_: Saat disimpan, status kamar berubah jadi "Terisi".
- [ ] **Detail Penghuni**: Lihat profil, kontak, dan dokumen penghuni.
- [ ] **Form Check-out**: Proses penghuni keluar.
  - _Logic_: Update tanggal keluar, ubah status kamar jadi "Kosong".

---

## Fase 3: Manajemen Keuangan (Tagihan & Pengeluaran)

_Fokus: Arus kas masuk dan keluar._

### 3.1. Database Schema (Keuangan)

- [x] **Schema Transaksi**: Buat tabel `tagihan`, `pembayaran`, `pengeluaran`. _(Sudah dibuat di Fase 1.2)_

### 3.2. Modul Tagihan (Billing)

- [ ] **Generate Tagihan**: Fitur untuk membuat tagihan bulanan (bisa manual per orang atau generate all).
- [ ] **List Tagihan**: Monitoring status tagihan (Belum Bayar, Lunas, Jatuh Tempo).
- [ ] **Detail Tagihan**: Rincian komponen biaya (Sewa, Listrik, Air, dll).

### 3.3. Modul Pembayaran

- [ ] **Input Pembayaran**: Form untuk admin mencatat pembayaran (Manual input dari bukti transfer WA).
- [ ] **Verifikasi**: Ubah status tagihan menjadi "Lunas" setelah pembayaran dicatat.
- [ ] **Kwitansi**: (Opsional) Generate tampilan kwitansi sederhana.

### 3.4. Modul Pengeluaran

- [ ] **Catat Pengeluaran**: Form input biaya operasional (Listrik utama, perbaikan, gaji, dll).
- [ ] **Kategori Pengeluaran**: Dropdown kategori biaya.

---

## Fase 4: Operasional & Maintenance

_Fokus: Penanganan masalah sehari-hari._

### 4.1. Database Schema (Komplain)

- [x] **Schema Komplain**: Buat tabel `komplain`. _(Sudah dibuat di Fase 1.2)_

### 4.2. Modul Komplain

- [ ] **Input Komplain**: Admin input komplain yang diterima dari WA penghuni.
- [ ] **Proses Komplain**: Update status (Diterima -> Diproses -> Selesai).
- [ ] **Biaya Maintenance**: Jika komplain butuh biaya, integrasikan opsi untuk masuk ke tabel `pengeluaran`.

---

## Fase 5: Dashboard & Laporan (Reporting)

_Fokus: Visualisasi data untuk pengambilan keputusan._

### 5.1. Dashboard Super Admin

- [ ] **Global Stats**: Total semua kos, total pendapatan global.

### 5.2. Dashboard Admin Kos

- [ ] **Operational Stats**: Kamar terisi vs kosong, tagihan belum lunas bulan ini.
- [ ] **Reminder**: Daftar tagihan jatuh tempo & komplain aktif.

### 5.3. Dashboard Pemilik

- [ ] **Financial Report**: Grafik pendapatan vs pengeluaran bulanan.
- [ ] **Occupancy Rate**: Persentase keterisian kamar.

---

## Fase 6: Finishing & Polish (MVP Ready)

_Fokus: Kestabilan dan kenyamanan penggunaan._

- [ ] **Backup & Restore**: Fitur dump database SQLite ke file JSON/SQL.
- [ ] **Offline Handling**: Pastikan error handling saat tidak ada koneksi (meski local first, antisipasi update).
- [ ] **UI/UX Polish**: Rapikan layout, loading state, dan notifikasi (Toast).
- [ ] **Testing**: Uji coba alur penuh dari buat kos sampai laporan keuangan.
