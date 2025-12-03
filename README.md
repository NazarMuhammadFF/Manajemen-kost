# Kost Bahagia - Aplikasi Manajemen Kos Multi-Tenant

Aplikasi desktop untuk manajemen kos (boarding house) yang dibangun dengan Tauri, React, dan Rust. Aplikasi ini dirancang untuk membantu pemilik kos dalam mengelola properti, penghuni, kamar, tagihan, dan pembayaran secara efisien.

## 🚀 Teknologi

- **Frontend**: React 19 + Vite 7 + TypeScript + shadcn/ui
- **Backend**: Tauri 2.x + Rust + SQLite
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **UI Components**: Radix UI + shadcn/ui

## 📋 Fitur Utama

### 👥 Manajemen Pengguna
- Super Admin: Kontrol penuh sistem
- Admin Kos: Mengelola kos tertentu
- Pemilik Kos: Mengelola properti kos

### 🏠 Manajemen Kos
- CRUD properti kos
- Informasi fasilitas dan aturan
- Assign pemilik kos

### 🛏️ Manajemen Kamar
- Kelola kamar per kos
- Status kamar (tersedia, ditempati, booking)
- Check-in, check-out, pindah kamar

### 👨‍👩‍👧‍👦 Manajemen Penghuni
- Data penghuni lengkap
- Riwayat kontrak
- Status pembayaran

### 💰 Sistem Tagihan & Pembayaran
- Generate tagihan otomatis
- Tracking pembayaran
- Laporan keuangan

## 🏗️ Struktur Branch

### Branch Utama
- **`main`** - Branch production untuk aplikasi final yang sudah stabil
- **`dev`** - Branch development untuk menyatukan semua pembaruan

### Branch Fitur
- **`feature/nama-fitur`** - Branch untuk development fitur baru
- **`bugfix/nama-bug`** - Branch untuk perbaikan bug
- **`hotfix/nama-issue`** - Branch untuk perbaikan kritis

### Contoh Branch yang Ada:
- `feature/ui-improvements` - Perbaikan tampilan UI
- `feature/payment-system` - Sistem pembayaran
- `feature/reporting` - Sistem laporan

## 🔄 Workflow Development

1. **Development**: Kerja di branch `feature/nama-fitur`
2. **Testing**: Pastikan fitur berfungsi dengan baik
3. **Merge ke dev**: Pull request ke branch `dev`
4. **Testing Integrasi**: Test semua fitur di branch `dev`
5. **Release**: Merge dari `dev` ke `main` untuk production

## 🛠️ Setup Development

### Prerequisites
- Node.js 18+
- Rust 1.70+
- Tauri CLI

### Instalasi

```bash
# Clone repository
git clone https://github.com/NazarMuhammadFF/Manajemen-kost.git
cd kost-bahagia

# Install dependencies
npm install

# Jalankan development server
npm run tauri dev
```

### Build Production

```bash
# Build untuk production
npm run tauri build
```

## 📁 Struktur Project

```
kost-bahagia/
├── src/
│   ├── components/     # UI Components
│   ├── pages/         # Halaman aplikasi
│   ├── services/      # API services
│   ├── stores/        # State management
│   └── lib/           # Utilities
├── src-tauri/
│   ├── src/           # Rust backend
│   └── Cargo.toml     # Rust dependencies
├── public/            # Static assets
└── doc/              # Dokumentasi
```

## 🤝 Contributing

1. Fork repository
2. Buat branch fitur: `git checkout -b feature/nama-fitur`
3. Commit perubahan: `git commit -m 'Add nama fitur'`
4. Push ke branch: `git push origin feature/nama-fitur`
5. Buat Pull Request ke branch `dev`

## 📝 Lisensi

This project is private and proprietary.
