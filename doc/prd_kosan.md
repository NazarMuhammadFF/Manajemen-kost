# Product Requirement Document (PRD)
# Sistem Manajemen Kos Terpadu

## 1. Ringkasan Produk
Aplikasi manajemen kos ini dirancang untuk membantu pemilik, admin, dan pengelola kos dalam mengelola operasional kos mulai dari data kamar, penghuni, keuangan, hingga komplain. Sistem mendukung multi-kosan dengan role berbeda sesuai otoritas.

Tujuan utama:
- Mempermudah pengelolaan kos secara terpusat.
- Menyediakan laporan keuangan yang jelas dan akurat.
- Menyediakan sistem monitoring kamar, penghuni, dan komplain.
- Mendukung multi-role dan multi-kosan.

---

## 2. Pengguna Utama & Role

### 2.1. Super Admin
- Akses penuh ke seluruh modul dan semua kos.
- Mengelola user, role, dan pengaturan global.
- Menambahkan atau menghapus kos.
- Mengatur admin dan pemilik untuk setiap kos.

### 2.2. Admin Kos
- Mengelola operasional 1 kos (atau lebih jika diberikan akses).
- Mengelola kamar, penghuni, tagihan, pembayaran, pengeluaran.
- Menangani komplain penghuni.
- Melihat laporan kos yang dikelola.

### 2.3. Pemilik Kos
- Melihat seluruh data dan performa kos miliknya.
- Melihat laporan keuangan, okupansi, status kamar, dan komplain.
- Read-only pada data operasional.

### 2.4. Penghuni (Opsional fase berikut)
- Melihat tagihan, riwayat pembayaran, dan status kamar.
- Mengirim komplain.

---

## 3. Fitur Utama

### 3.1. Modul Manajemen Kos
- Tambah/edit/hapus kos (hanya Super Admin).
- Set pemilik dan admin kos.
- Data kos: nama kos, alamat, fasilitas, aturan.

### 3.2. Modul Manajemen Kamar
- Tambah/edit/hapus kamar.
- Data kamar: nomor, tipe, harga, fasilitas kamar, status (kosong/terisi/booking/maintenance).
- Riwayat kerusakan dan maintenance.
- Foto kamar.

### 3.3. Modul Manajemen Penghuni
- Tambah/edit data penghuni.
- Data: nama, kontak, tanggal masuk, kontrak, kamar yang ditempati.
- Check-in dan check-out.
- Riwayat penghuni.

### 3.4. Modul Tagihan & Pembayaran
- Pembuatan tagihan bulanan otomatis.
- Komponen tagihan: sewa, listrik, air, internet.
- Status tagihan: belum ditagih, menunggu pembayaran, dicek admin, lunas, telat.
- Upload bukti pembayaran.
- Konfirmasi pembayaran oleh admin.

### 3.5. Modul Pengeluaran Operasional
- Input pengeluaran: perbaikan, listrik utama, air, internet, gaji pegawai, dll.
- Kategori pengeluaran.
- Bukti pembayaran.

### 3.6. Modul Komplain & Maintenance
- Penghuni kirim komplain (foto opsional).
- Admin assign teknisi.
- Status komplain: diterima, diproses, selesai.
- Catat biaya maintenance.
- Riwayat per kamar.

### 3.7. Laporan & Dashboard
#### Super Admin:
- Laporan seluruh kos.
- Total pemasukan & pengeluaran global.
- Laporan setiap kos.

#### Admin Kos:
- Pendapatan per bulan.
- Pengeluaran per bulan.
- Status tagihan.
- Jumlah kamar terisi/kosong.

#### Pemilik Kos:
- Performa kos: pendapatan, pengeluaran, profit.
- Okupansi.
- Komplain aktif & selesai.
- Riwayat pembayaran.

---

## 4. Arsitektur Aplikasi

### 4.1. Platform Utama
- Aplikasi desktop menggunakan Tauri.
- Frontend menggunakan React + Vite + Tailwind + shadcn/ui.
- Backend local API Tauri.
- Database: SQLite.

### 4.2. Mode Operasi
- Offline-first.
- Sinkronisasi manual (opsional fase berikut).
- Backup/restore database.

---

## 5. Struktur Halaman

### 5.1. Super Admin
- Dashboard global.
- Manajemen user & role.
- Manajemen kos.
- Assign admin/pemilik ke kos.

### 5.2. Admin Kos
- Dashboard kos.
- Kamar.
- Penghuni.
- Tagihan.
- Pembayaran.
- Pengeluaran.
- Komplain.
- Laporan.

### 5.3. Pemilik Kos
- Dashboard performa.
- Laporan keuangan.
- Status kamar.
- Riwayat komplain.
- Riwayat pemasukan & pengeluaran.

---

## 6. Data Modeling (Tabel Utama)

### 6.1. User
- id
- nama
- email
- password
- is_super_admin
- created_at

### 6.2. Role
- id
- nama_role (ADMIN_KOS, PEMILIK, TENANT)

### 6.3. Kos
- id
- nama_kos
- alamat
- fasilitas
- pemilik_id

### 6.4. UserKos (pivot)
- id
- user_id
- kos_id
- role_id

### 6.5. Kamar
- id
- kos_id
- nomor_kamar
- tipe
- harga
- status
- fasilitas

### 6.6. Penghuni
- id
- kamar_id
- nama
- kontak
- tanggal_masuk
- tanggal_keluar
- status

### 6.7. Tagihan
- id
- penghuni_id
- bulan
- tahun
- total
- rincian JSON
- status

### 6.8. Pembayaran
- id
- tagihan_id
- nominal
- tanggal_bayar
- bukti_bayar
- status_verifikasi

### 6.9. Pengeluaran
- id
- kos_id
- kategori
- nominal
- tanggal
- catatan
- bukti

### 6.10. Komplain
- id
- penghuni_id
- kamar_id
- kategori
- deskripsi
- foto
- status
- teknisi
- biaya

---

## 7. Alur Kerja Utama

### 7.1. Alur Tagihan Bulanan
1. Admin membuat tagihan otomatis untuk semua penghuni.
2. Sistem menghitung tagihan sesuai parameter.
3. Penghuni menerima tagihan.
4. Penghuni upload bukti bayar.
5. Admin verifikasi.
6. Status menjadi "lunas".

### 7.2. Alur Komplain
1. Penghuni mengirim komplain.
2. Admin menerima dan assign teknisi.
3. Teknisi memperbaiki.
4. Admin menutup komplain.
5. Jika ada biaya, masuk ke pengeluaran.

### 7.3. Alur Check-in dan Check-out
1. Check-in: isi data penghuni + assign kamar.
2. Check-out: selesai kontrak + update status kamar + catat deposit.

---

## 8. Kebutuhan Non-Fungsional
- Performa ringan (karena Tauri + Rust).
- Database lokal aman.
- UI responsif dan mudah dipahami.
- Backup database.

---

## 8.5. Integrasi WhatsApp (Interaksi Penghuni via WA)
- Penghuni tidak memakai aplikasi.
- Semua interaksi penghuni dilakukan melalui WhatsApp.
- Penghuni menerima:
  - Tagihan bulanan.
  - Status pembayaran.
  - Notifikasi komplain.
  - Pengingat jatuh tempo.
- Penghuni membalas chat WA untuk:
  - Mengirim bukti pembayaran.
  - Mengirim komplain.
  - Memperbarui status seperti perpanjang kontrak.
- Admin menerima data dari WA dan input manual ke aplikasi.
- Integrasi API WhatsApp Business menjadi fitur prioritas akhir.

## 9. Roadmap Versi

### Versi 1 (MVP)
- Multi-role dasar.
- Manajemen kos, kamar, penghuni.
- Pencatatan tagihan & pembayaran.
- Pengeluaran.
- Laporan dasar.

### Versi 2
- Komplain & maintenance.
- Dashboard lengkap.
- Export laporan.
- Multi-admin per kos.

### Versi 3
- Portal penghuni.
- Template WhatsApp/Email.
- Integrasi QRIS.
- Sinkronisasi cloud.

---

**Dokumen ini menjadi dasar pengembangan aplikasi manajemen kos dan dapat diperbarui sesuai kebutuhan.**

