import { invoke } from "@tauri-apps/api/core";

// API Response type
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
}

// ==================== AUTH API ====================
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    nama: string;
    email: string;
    is_super_admin: boolean;
    created_at: string;
    updated_at: string;
  };
  roles: {
    id: string;
    user_id: string;
    kos_id: string;
    kos_nama: string;
    role_id: string;
    role_nama: string;
  }[];
}

export interface CreateUserRequest {
  nama: string;
  email: string;
  password: string;
  is_super_admin?: boolean;
}

export interface UpdateUserRequest {
  nama?: string;
  email?: string;
  password?: string;
}

export interface User {
  id: string;
  nama: string;
  email: string;
  is_super_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  nama_role: string;
  description?: string;
}

export interface AssignUserKosRequest {
  user_id: string;
  kos_id: string;
  role_id: string;
}

export const authApi = {
  login: (request: LoginRequest) =>
    invoke<ApiResponse<LoginResponse>>("login", { request }),

  getAllUsers: () => invoke<ApiResponse<User[]>>("get_all_users"),

  createUser: (request: CreateUserRequest) =>
    invoke<ApiResponse<User>>("create_user", { request }),

  updateUser: (id: string, request: UpdateUserRequest) =>
    invoke<ApiResponse<User>>("update_user", { id, request }),

  deleteUser: (id: string) => invoke<ApiResponse<void>>("delete_user", { id }),

  getAllRoles: () => invoke<ApiResponse<Role[]>>("get_all_roles"),

  assignUserToKos: (request: AssignUserKosRequest) =>
    invoke<ApiResponse<unknown>>("assign_user_to_kos", { request }),

  removeUserFromKos: (userKosId: string) =>
    invoke<ApiResponse<void>>("remove_user_from_kos", { userKosId }),

  getUserRoles: (userId: string) =>
    invoke<ApiResponse<LoginResponse["roles"]>>("get_user_roles", { userId }),
};

// ==================== KOS API ====================
export interface Kos {
  id: string;
  nama_kos: string;
  alamat?: string;
  fasilitas?: string;
  aturan?: string;
  pemilik_id?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateKosRequest {
  nama_kos: string;
  alamat?: string;
  fasilitas?: string;
  aturan?: string;
  pemilik_id?: string;
}

export interface UpdateKosRequest {
  nama_kos?: string;
  alamat?: string;
  fasilitas?: string;
  aturan?: string;
  pemilik_id?: string;
}

export const kosApi = {
  getAll: () => invoke<ApiResponse<Kos[]>>("get_all_kos"),

  getById: (id: string) => invoke<ApiResponse<Kos>>("get_kos_by_id", { id }),

  getByUser: (userId: string) =>
    invoke<ApiResponse<Kos[]>>("get_kos_by_user", { userId }),

  create: (request: CreateKosRequest) =>
    invoke<ApiResponse<Kos>>("create_kos", { request }),

  update: (id: string, request: UpdateKosRequest) =>
    invoke<ApiResponse<Kos>>("update_kos", { id, request }),

  delete: (id: string) => invoke<ApiResponse<void>>("delete_kos", { id }),

  getAdmins: (kosId: string) =>
    invoke<ApiResponse<User[]>>("get_kos_admins", { kosId }),
};

// ==================== KAMAR API ====================
export interface Kamar {
  id: string;
  kos_id: string;
  nomor_kamar: string;
  tipe?: string;
  harga: number;
  status: "kosong" | "terisi" | "booking" | "maintenance";
  fasilitas?: string;
  foto?: string;
  // Booking info
  tanggal_booking?: string;
  nama_booking?: string;
  kontak_booking?: string;
  catatan_booking?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateKamarRequest {
  kos_id: string;
  nomor_kamar: string;
  tipe?: string;
  harga: number;
  fasilitas?: string;
}

export interface UpdateKamarRequest {
  nomor_kamar?: string;
  tipe?: string;
  harga?: number;
  status?: string;
  fasilitas?: string;
  // Booking info
  tanggal_booking?: string;
  nama_booking?: string;
  kontak_booking?: string;
  catatan_booking?: string;
}

export interface KamarStats {
  total: number;
  kosong: number;
  terisi: number;
  booking: number;
  maintenance: number;
  okupansi: number;
}

export interface KamarPaymentStatus {
  kamar_id: string;
  penghuni_id?: string;
  penghuni_nama?: string;
  bulan: number;
  tahun: number;
  tagihan_id?: string;
  status_pembayaran:
    | "belum_ada_tagihan"
    | "belum_bayar"
    | "sebagian_dibayar"
    | "menunggu_verifikasi"
    | "lunas"
    | "telat";
  total_tagihan: number;
  total_dibayar: number;
  jatuh_tempo?: string;
  hari_telat: number;
}

export const kamarApi = {
  getByKos: (kosId: string) =>
    invoke<ApiResponse<Kamar[]>>("get_kamar_by_kos", { kosId }),

  getById: (id: string) =>
    invoke<ApiResponse<Kamar>>("get_kamar_by_id", { id }),

  create: (request: CreateKamarRequest) =>
    invoke<ApiResponse<Kamar>>("create_kamar", { request }),

  update: (id: string, request: UpdateKamarRequest) =>
    invoke<ApiResponse<Kamar>>("update_kamar", { id, request }),

  delete: (id: string) => invoke<ApiResponse<void>>("delete_kamar", { id }),

  getStats: (kosId: string) =>
    invoke<ApiResponse<KamarStats>>("get_kamar_stats", { kosId }),

  getPaymentStatus: (kosId: string) =>
    invoke<ApiResponse<KamarPaymentStatus[]>>("get_payment_status_by_kos", {
      kosId,
    }),
};

// ==================== PENGHUNI API ====================
export interface Penghuni {
  id: string;
  kamar_id?: string;
  nama: string;
  kontak?: string;
  email?: string;
  nik?: string;
  tanggal_masuk?: string;
  tanggal_keluar?: string;
  deposit: number;
  status: "aktif" | "booking" | "nonaktif";
  catatan?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  nomor_kamar?: string;
  nama_kos?: string;
  kos_id?: string;
  kontrak_id?: string;
  tipe_kontrak?: string;
}

export interface CreatePenghuniRequest {
  nama: string;
  kontak?: string;
  email?: string;
  nik?: string;
  catatan?: string;
}

export interface UpdatePenghuniRequest {
  nama?: string;
  kontak?: string;
  email?: string;
  nik?: string;
  catatan?: string;
}

export const penghuniApi = {
  getAll: () => invoke<ApiResponse<Penghuni[]>>("get_all_penghuni"),

  getByKos: (kosId: string) =>
    invoke<ApiResponse<Penghuni[]>>("get_penghuni_by_kos", { kosId }),

  getByKamar: (kamarId: string) =>
    invoke<ApiResponse<Penghuni | null>>("get_penghuni_by_kamar", { kamarId }),

  getById: (id: string) =>
    invoke<ApiResponse<Penghuni>>("get_penghuni_by_id", { id }),

  create: (request: CreatePenghuniRequest) =>
    invoke<ApiResponse<Penghuni>>("create_penghuni", { request }),

  update: (id: string, request: UpdatePenghuniRequest) =>
    invoke<ApiResponse<Penghuni>>("update_penghuni", { id, request }),

  delete: (id: string) => invoke<ApiResponse<void>>("delete_penghuni", { id }),

  getAvailable: () => invoke<ApiResponse<Penghuni[]>>("get_available_penghuni"),
};

// ==================== KONTRAK API ====================
export interface KontrakPenghuni {
  id: string;
  penghuni_id: string;
  kamar_id: string;
  tipe_kontrak: "booking" | "aktif" | "selesai" | "dibatalkan";
  tanggal_mulai: string;
  tanggal_selesai?: string;
  deposit: number;
  catatan?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  penghuni_nama?: string;
  penghuni_kontak?: string;
  nomor_kamar?: string;
  nama_kos?: string;
  kos_id?: string;
  harga_kamar?: number;
}

export interface AssignPenghuniRequest {
  kamar_id: string;
  penghuni_id?: string; // existing penghuni
  // Or create new penghuni:
  nama?: string;
  kontak?: string;
  email?: string;
  nik?: string;
  // Kontrak info
  tipe_kontrak: "booking" | "aktif";
  tanggal_mulai: string;
  deposit?: number;
  catatan?: string;
}

export interface CheckinRequest {
  kontrak_id: string;
  tanggal_mulai?: string;
  deposit?: number;
}

export interface CheckoutRequest {
  kontrak_id: string;
  tanggal_selesai: string;
}

export interface PindahKamarRequest {
  kontrak_id: string;
  kamar_id_baru: string;
  tanggal_pindah: string;
  deposit_baru?: number;
  catatan?: string;
}

export const kontrakApi = {
  getByPenghuni: (penghuniId: string) =>
    invoke<ApiResponse<KontrakPenghuni[]>>("get_kontrak_by_penghuni", {
      penghuniId,
    }),

  getByKamar: (kamarId: string) =>
    invoke<ApiResponse<KontrakPenghuni | null>>("get_kontrak_by_kamar", {
      kamarId,
    }),

  getById: (id: string) =>
    invoke<ApiResponse<KontrakPenghuni>>("get_kontrak_by_id", { id }),

  assignPenghuni: (request: AssignPenghuniRequest) =>
    invoke<ApiResponse<KontrakPenghuni>>("assign_penghuni_to_kamar", {
      request,
    }),

  checkin: (request: CheckinRequest) =>
    invoke<ApiResponse<KontrakPenghuni>>("checkin_penghuni", { request }),

  checkout: (request: CheckoutRequest) =>
    invoke<ApiResponse<KontrakPenghuni>>("checkout_penghuni", { request }),

  batalkanBooking: (kontrakId: string) =>
    invoke<ApiResponse<void>>("batalkan_booking", { kontrakId }),

  pindahKamar: (request: PindahKamarRequest) =>
    invoke<ApiResponse<KontrakPenghuni>>("pindah_kamar", { request }),
};

// Seed API
export const seedApi = {
  seedPenghuni: () => invoke<ApiResponse<string>>("seed_penghuni_data"),

  clearPenghuni: () => invoke<ApiResponse<string>>("clear_penghuni_data"),
};
