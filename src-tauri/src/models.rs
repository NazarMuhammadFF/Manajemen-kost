use serde::{Deserialize, Serialize};

// ==================== USER ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct User {
    pub id: String,
    pub nama: String,
    pub email: String,
    #[serde(skip_serializing)]
    pub password: String,
    pub is_super_admin: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateUserRequest {
    pub nama: String,
    pub email: String,
    pub password: String,
    pub is_super_admin: Option<bool>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateUserRequest {
    pub nama: Option<String>,
    pub email: Option<String>,
    pub password: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LoginResponse {
    pub user: User,
    pub roles: Vec<UserKosWithRole>,
}

// ==================== ROLE ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Role {
    pub id: String,
    pub nama_role: String,
    pub description: Option<String>,
}

// ==================== KOS ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Kos {
    pub id: String,
    pub nama_kos: String,
    pub alamat: Option<String>,
    pub fasilitas: Option<String>,
    pub aturan: Option<String>,
    pub pemilik_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateKosRequest {
    pub nama_kos: String,
    pub alamat: Option<String>,
    pub fasilitas: Option<String>,
    pub aturan: Option<String>,
    pub pemilik_id: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateKosRequest {
    pub nama_kos: Option<String>,
    pub alamat: Option<String>,
    pub fasilitas: Option<String>,
    pub aturan: Option<String>,
    pub pemilik_id: Option<String>,
}

// ==================== USER KOS (Pivot) ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserKos {
    pub id: String,
    pub user_id: String,
    pub kos_id: String,
    pub role_id: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserKosWithRole {
    pub id: String,
    pub user_id: String,
    pub kos_id: String,
    pub kos_nama: String,
    pub role_id: String,
    pub role_nama: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AssignUserKosRequest {
    pub user_id: String,
    pub kos_id: String,
    pub role_id: String,
}

// ==================== KAMAR ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Kamar {
    pub id: String,
    pub kos_id: String,
    pub nomor_kamar: String,
    pub tipe: Option<String>,
    pub harga: f64,
    pub status: String, // kosong, terisi, booking, maintenance
    pub fasilitas: Option<String>,
    pub foto: Option<String>,
    // Booking info
    pub tanggal_booking: Option<String>,
    pub nama_booking: Option<String>,
    pub kontak_booking: Option<String>,
    pub catatan_booking: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateKamarRequest {
    pub kos_id: String,
    pub nomor_kamar: String,
    pub tipe: Option<String>,
    pub harga: f64,
    pub fasilitas: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateKamarRequest {
    pub nomor_kamar: Option<String>,
    pub tipe: Option<String>,
    pub harga: Option<f64>,
    pub status: Option<String>,
    pub fasilitas: Option<String>,
    // Booking info
    pub tanggal_booking: Option<String>,
    pub nama_booking: Option<String>,
    pub kontak_booking: Option<String>,
    pub catatan_booking: Option<String>,
}

// ==================== PENGHUNI ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Penghuni {
    pub id: String,
    pub kamar_id: Option<String>,
    pub nama: String,
    pub kontak: Option<String>,
    pub email: Option<String>,
    pub nik: Option<String>,
    pub tanggal_masuk: Option<String>,
    pub tanggal_keluar: Option<String>,
    pub deposit: f64,
    pub status: String, // aktif, booking, nonaktif
    pub catatan: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    // Joined fields (from kontrak aktif)
    pub nomor_kamar: Option<String>,
    pub nama_kos: Option<String>,
    pub kos_id: Option<String>,
    pub kontrak_id: Option<String>,
    pub tipe_kontrak: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreatePenghuniRequest {
    pub nama: String,
    pub kontak: Option<String>,
    pub email: Option<String>,
    pub nik: Option<String>,
    pub catatan: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdatePenghuniRequest {
    pub nama: Option<String>,
    pub kontak: Option<String>,
    pub email: Option<String>,
    pub nik: Option<String>,
    pub catatan: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CheckoutPenghuniRequest {
    pub tanggal_keluar: String,
}

// ==================== KONTRAK PENGHUNI ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct KontrakPenghuni {
    pub id: String,
    pub penghuni_id: String,
    pub kamar_id: String,
    pub tipe_kontrak: String, // booking, aktif, selesai, dibatalkan
    pub tanggal_mulai: String,
    pub tanggal_selesai: Option<String>,
    pub deposit: f64,
    pub catatan: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    // Joined fields
    pub penghuni_nama: Option<String>,
    pub penghuni_kontak: Option<String>,
    pub nomor_kamar: Option<String>,
    pub nama_kos: Option<String>,
    pub kos_id: Option<String>,
    pub harga_kamar: Option<f64>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateKontrakRequest {
    pub penghuni_id: String,
    pub kamar_id: String,
    pub tipe_kontrak: String, // booking, aktif
    pub tanggal_mulai: String,
    pub deposit: Option<f64>,
    pub catatan: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AssignPenghuniRequest {
    pub kamar_id: String,
    pub tipe_kontrak: String, // booking, aktif
    pub tanggal_mulai: String,
    pub deposit: Option<f64>,
    pub catatan: Option<String>,
    // Penghuni data (for new penghuni or use existing)
    pub penghuni_id: Option<String>, // If provided, use existing penghuni
    pub nama: Option<String>,        // If penghuni_id is None, create new penghuni
    pub kontak: Option<String>,
    pub email: Option<String>,
    pub nik: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CheckinRequest {
    pub kontrak_id: String,
    pub tanggal_mulai: Option<String>, // Override tanggal_mulai if needed
    pub deposit: Option<f64>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CheckoutRequest {
    pub kontrak_id: String,
    pub tanggal_selesai: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PindahKamarRequest {
    pub kontrak_id: String,       // Current kontrak to close
    pub kamar_id_baru: String,    // New room
    pub tanggal_pindah: String,
    pub deposit_baru: Option<f64>,
    pub catatan: Option<String>,
}

// ==================== TAGIHAN ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Tagihan {
    pub id: String,
    pub penghuni_id: String,
    pub bulan: i32,
    pub tahun: i32,
    pub total: f64,
    pub rincian: Option<String>, // JSON string
    pub status: String, // belum_ditagih, menunggu_pembayaran, dicek_admin, lunas, telat
    pub jatuh_tempo: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RincianTagihan {
    pub sewa: f64,
    pub listrik: Option<f64>,
    pub air: Option<f64>,
    pub internet: Option<f64>,
    pub lainnya: Option<Vec<ItemTagihan>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ItemTagihan {
    pub nama: String,
    pub nominal: f64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateTagihanRequest {
    pub penghuni_id: String,
    pub bulan: i32,
    pub tahun: i32,
    pub rincian: RincianTagihan,
    pub jatuh_tempo: Option<String>,
}

// ==================== PEMBAYARAN ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Pembayaran {
    pub id: String,
    pub tagihan_id: String,
    pub nominal: f64,
    pub tanggal_bayar: String,
    pub metode_bayar: Option<String>,
    pub bukti_bayar: Option<String>,
    pub status_verifikasi: String, // pending, verified, rejected
    pub verified_by: Option<String>,
    pub verified_at: Option<String>,
    pub catatan: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreatePembayaranRequest {
    pub tagihan_id: String,
    pub nominal: f64,
    pub tanggal_bayar: String,
    pub metode_bayar: Option<String>,
    pub bukti_bayar: Option<String>,
    pub catatan: Option<String>,
}

// ==================== PENGELUARAN ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Pengeluaran {
    pub id: String,
    pub kos_id: String,
    pub kategori: String,
    pub nominal: f64,
    pub tanggal: String,
    pub catatan: Option<String>,
    pub bukti: Option<String>,
    pub created_by: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreatePengeluaranRequest {
    pub kos_id: String,
    pub kategori: String,
    pub nominal: f64,
    pub tanggal: String,
    pub catatan: Option<String>,
    pub bukti: Option<String>,
}

// ==================== KOMPLAIN ====================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Komplain {
    pub id: String,
    pub penghuni_id: Option<String>,
    pub kamar_id: String,
    pub kategori: String,
    pub deskripsi: String,
    pub foto: Option<String>,
    pub status: String, // diterima, diproses, selesai
    pub teknisi: Option<String>,
    pub biaya: f64,
    pub pengeluaran_id: Option<String>,
    pub resolved_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CreateKomplainRequest {
    pub penghuni_id: Option<String>,
    pub kamar_id: String,
    pub kategori: String,
    pub deskripsi: String,
    pub foto: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateKomplainRequest {
    pub status: Option<String>,
    pub teknisi: Option<String>,
    pub biaya: Option<f64>,
}

// ==================== API RESPONSE ====================
#[derive(Debug, Serialize, Deserialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub message: String,
    pub data: Option<T>,
}

impl<T> ApiResponse<T> {
    pub fn success(data: T, message: &str) -> Self {
        ApiResponse {
            success: true,
            message: message.to_string(),
            data: Some(data),
        }
    }
    
    pub fn error(message: &str) -> Self {
        ApiResponse {
            success: false,
            message: message.to_string(),
            data: None,
        }
    }
}
