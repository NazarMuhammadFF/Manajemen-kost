use crate::database::get_connection;
use crate::models::*;
use chrono::{Utc, Duration, NaiveDate};
use uuid::Uuid;
use rand::Rng;

// Seed data arrays
const NAMA_DEPAN: [&str; 30] = [
    "Andi", "Budi", "Citra", "Dewi", "Eko", "Fitri", "Gilang", "Hana",
    "Irfan", "Joko", "Kartika", "Lina", "Maya", "Nadia", "Oscar", "Putra",
    "Qori", "Rina", "Sinta", "Tono", "Umar", "Vina", "Wawan", "Xena",
    "Yani", "Zahra", "Arif", "Bella", "Chandra", "Dimas"
];

const NAMA_BELAKANG: [&str; 25] = [
    "Pratama", "Wijaya", "Sari", "Putra", "Santoso", "Kurniawan", "Handayani",
    "Setiawan", "Wati", "Susanto", "Rahayu", "Saputra", "Hidayat", "Lestari",
    "Rahman", "Permana", "Utami", "Nugraha", "Kusuma", "Anggraini",
    "Firmansyah", "Putri", "Hartono", "Yuliana", "Prasetyo"
];

const DOMAIN_EMAIL: [&str; 5] = ["gmail.com", "yahoo.com", "outlook.com", "mail.com", "hotmail.com"];

const CATATAN_PENGHUNI: [&str; 15] = [
    "Mahasiswa aktif, kuliah pagi",
    "Karyawan swasta, kerja shift malam",
    "Pekerja remote, WFH",
    "Mahasiswa tingkat akhir, sedang skripsi",
    "Fresh graduate, sedang cari kerja",
    "Pekerja kantoran, pulang sore",
    "Freelancer, jadwal fleksibel",
    "Karyawan bank, kerja jam kantor",
    "Guru, pulang siang",
    "Dokter muda, jadwal tidak tentu",
    "Programmer, sering lembur",
    "Pelaku UMKM, sering keluar kota",
    "Content creator, butuh ruang tenang",
    "Pelajar, disiplin jam malam",
    "Wiraswasta, jadwal sibuk"
];

fn generate_nik() -> String {
    let mut rng = rand::rng();
    let area: u32 = rng.random_range(3171..3603);
    let tgl: u32 = rng.random_range(1..28);
    let bln: u32 = rng.random_range(1..12);
    let thn: u32 = rng.random_range(85..100); // Tahun lahir 1985-1999 (format 2 digit)
    let seq: u32 = rng.random_range(1..9999);
    format!("{:04}{:02}{:02}{:02}{:04}", area, tgl, bln, thn, seq)
}

fn generate_phone() -> String {
    let mut rng = rand::rng();
    let prefix = ["081", "082", "083", "085", "087", "088", "089"][rng.random_range(0..7)];
    let num: u64 = rng.random_range(10000000..99999999);
    format!("{}{}", prefix, num)
}

fn generate_date_in_range(start_year: i32, end_year: i32) -> String {
    let mut rng = rand::rng();
    let year = rng.random_range(start_year..=end_year);
    let month = rng.random_range(1..=12);
    let day = rng.random_range(1..=28);
    format!("{:04}-{:02}-{:02}", year, month, day)
}

#[tauri::command]
pub fn seed_penghuni_data() -> Result<ApiResponse<String>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let mut rng = rand::rng();
    
    // First, clear existing data
    conn.execute("DELETE FROM kontrak_penghuni", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM tagihan", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM pembayaran", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM penghuni", []).map_err(|e| e.to_string())?;
    
    // Reset kamar status to kosong
    conn.execute("UPDATE kamar SET status = 'kosong'", []).map_err(|e| e.to_string())?;
    
    // Get all kamar
    let mut stmt = conn.prepare("SELECT id, kos_id FROM kamar ORDER BY nomor_kamar").map_err(|e| e.to_string())?;
    let kamar_list: Vec<(String, String)> = stmt.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    let now = Utc::now().format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string();
    let today = Utc::now().format("%Y-%m-%d").to_string();
    
    let mut created_count = 0;
    let total_to_create = 70;
    let mut used_kamar_indices: Vec<usize> = Vec::new();
    
    for i in 0..total_to_create {
        let id = Uuid::new_v4().to_string();
        let nama_depan = NAMA_DEPAN[rng.random_range(0..NAMA_DEPAN.len())];
        let nama_belakang = NAMA_BELAKANG[rng.random_range(0..NAMA_BELAKANG.len())];
        let nama = format!("{} {}", nama_depan, nama_belakang);
        
        let email_base = format!("{}.{}", nama_depan.to_lowercase(), nama_belakang.to_lowercase());
        let domain = DOMAIN_EMAIL[rng.random_range(0..DOMAIN_EMAIL.len())];
        let email = format!("{}{}@{}", email_base, rng.random_range(1..999), domain);
        
        let kontak = generate_phone();
        let nik = generate_nik();
        let catatan = if rng.random_bool(0.7) {
            Some(CATATAN_PENGHUNI[rng.random_range(0..CATATAN_PENGHUNI.len())].to_string())
        } else {
            None
        };
        
        // Determine penghuni type:
        // 35% menghuni kamar (status aktif), 10% booking, 55% belum assign/ex-penghuni (status nonaktif)
        // Status penghuni: aktif = sudah menghuni kamar, booking = sudah booking kamar, nonaktif = belum/tidak menghuni
        let status_roll: f64 = rng.random();
        let (status, tipe_kontrak, kamar_id) = if status_roll < 0.35 {
            // Aktif - sudah menghuni kamar
            let available_kamar: Vec<usize> = (0..kamar_list.len())
                .filter(|idx| !used_kamar_indices.contains(idx))
                .collect();
            
            if !available_kamar.is_empty() {
                let kamar_idx = available_kamar[rng.random_range(0..available_kamar.len())];
                used_kamar_indices.push(kamar_idx);
                ("aktif", "aktif", Some(kamar_list[kamar_idx].0.clone()))
            } else {
                // No more rooms available, make them nonaktif (belum assign)
                ("nonaktif", "", None)
            }
        } else if status_roll < 0.45 {
            // Booking - sudah booking kamar tapi belum check-in
            let available_kamar: Vec<usize> = (0..kamar_list.len())
                .filter(|idx| !used_kamar_indices.contains(idx))
                .collect();
            
            if !available_kamar.is_empty() {
                let kamar_idx = available_kamar[rng.random_range(0..available_kamar.len())];
                used_kamar_indices.push(kamar_idx);
                ("booking", "booking", Some(kamar_list[kamar_idx].0.clone()))
            } else {
                ("nonaktif", "", None)
            }
        } else {
            // Nonaktif - belum assign kamar atau ex-penghuni
            ("nonaktif", "", None)
        };
        
        // Tanggal masuk logic
        let tanggal_masuk = if status == "aktif" {
            // Active: masuk 1-24 months ago
            Some(generate_date_in_range(2024, 2025))
        } else if status == "booking" {
            // Booking: future date (rencana masuk)
            let future_date = Utc::now() + Duration::days(rng.random_range(7..60) as i64);
            Some(future_date.format("%Y-%m-%d").to_string())
        } else {
            // Nonaktif: 50% pernah tinggal (ex-penghuni), 50% belum pernah (calon penghuni)
            if rng.random_bool(0.5) {
                Some(generate_date_in_range(2022, 2024))
            } else {
                None // Belum pernah tinggal
            }
        };
        
        let tanggal_keluar = if status == "nonaktif" && tanggal_masuk.is_some() {
            // Ex-penghuni has keluar date
            Some(generate_date_in_range(2024, 2025))
        } else {
            None
        };
        
        let deposit = if status == "aktif" || status == "booking" {
            rng.random_range(500000..2500000) as f64
        } else {
            0.0
        };
        
        // Insert penghuni - status sesuai kondisi kamar
        conn.execute(
            "INSERT INTO penghuni (id, kamar_id, nama, kontak, email, nik, tanggal_masuk, tanggal_keluar, deposit, status, catatan, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
            rusqlite::params![
                id,
                kamar_id,
                nama,
                kontak,
                email,
                nik,
                tanggal_masuk,
                tanggal_keluar,
                deposit,
                status,
                catatan,
                now,
                now
            ],
        ).map_err(|e| e.to_string())?;
        
        // Create kontrak for aktif/booking penghuni
        if let Some(ref kid) = kamar_id {
            let kontrak_id = Uuid::new_v4().to_string();
            let kontrak_tanggal_mulai = tanggal_masuk.clone().unwrap_or(today.clone());
            
            conn.execute(
                "INSERT INTO kontrak_penghuni (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, tanggal_selesai, deposit, catatan, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                rusqlite::params![
                    kontrak_id,
                    id,
                    kid,
                    tipe_kontrak,
                    kontrak_tanggal_mulai,
                    Option::<String>::None, // tanggal_selesai
                    deposit,
                    catatan,
                    now,
                    now
                ],
            ).map_err(|e| e.to_string())?;
            
            // Update kamar status
            let kamar_status = if tipe_kontrak == "aktif" { "terisi" } else { "booking" };
            conn.execute(
                "UPDATE kamar SET status = ?1, updated_at = ?2 WHERE id = ?3",
                rusqlite::params![kamar_status, now, kid],
            ).map_err(|e| e.to_string())?;
        }
        
        // For nonaktif penghuni with past stay, create history kontrak (ended)
        if status == "nonaktif" && tanggal_masuk.is_some() && tanggal_keluar.is_some() {
            // Pick a random old kamar for history (doesn't affect current status)
            let history_kamar_idx = rng.random_range(0..kamar_list.len());
            let kontrak_id = Uuid::new_v4().to_string();
            
            conn.execute(
                "INSERT INTO kontrak_penghuni (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, tanggal_selesai, deposit, catatan, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                rusqlite::params![
                    kontrak_id,
                    id,
                    kamar_list[history_kamar_idx].0,
                    "selesai",
                    tanggal_masuk,
                    tanggal_keluar,
                    rng.random_range(500000..1500000) as f64,
                    "Kontrak selesai - ex penghuni",
                    now,
                    now
                ],
            ).map_err(|e| e.to_string())?;
        }
        
        created_count += 1;
    }
    
    // Create some tagihan for active penghuni
    let mut penghuni_stmt = conn.prepare(
        "SELECT p.id, p.kamar_id FROM penghuni p WHERE p.status = 'aktif' AND p.kamar_id IS NOT NULL"
    ).map_err(|e| e.to_string())?;
    
    let active_penghuni: Vec<(String, String)> = penghuni_stmt.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    // Create tagihan for current and past months
    for (penghuni_id, _kamar_id) in active_penghuni.iter() {
        // December 2025 tagihan
        let tagihan_id = Uuid::new_v4().to_string();
        let status_tagihan = ["belum_bayar", "lunas", "menunggu_verifikasi"][rng.random_range(0..3)];
        let total: f64 = rng.random_range(1000000..3000000) as f64;
        
        conn.execute(
            "INSERT INTO tagihan (id, penghuni_id, bulan, tahun, total, rincian, status, jatuh_tempo, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            rusqlite::params![
                tagihan_id,
                penghuni_id,
                12, // December
                2025,
                total,
                r#"{"sewa": 1500000, "listrik": 200000, "air": 100000}"#,
                status_tagihan,
                "2025-12-10",
                now,
                now
            ],
        ).ok(); // Ignore errors if duplicate
        
        // Add November tagihan (mostly lunas)
        let tagihan_id_nov = Uuid::new_v4().to_string();
        conn.execute(
            "INSERT INTO tagihan (id, penghuni_id, bulan, tahun, total, rincian, status, jatuh_tempo, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            rusqlite::params![
                tagihan_id_nov,
                penghuni_id,
                11, // November
                2025,
                total,
                r#"{"sewa": 1500000, "listrik": 180000, "air": 90000}"#,
                "lunas",
                "2025-11-10",
                now,
                now
            ],
        ).ok();
    }
    
    Ok(ApiResponse::success(
        format!("Berhasil membuat {} data penghuni dengan variasi status", created_count),
        "Seed data berhasil"
    ))
}

#[tauri::command]
pub fn clear_penghuni_data() -> Result<ApiResponse<String>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Clear related data first
    conn.execute("DELETE FROM pembayaran", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM tagihan", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM kontrak_penghuni", []).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM penghuni", []).map_err(|e| e.to_string())?;
    
    // Reset kamar status
    conn.execute("UPDATE kamar SET status = 'kosong'", []).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(
        "Semua data penghuni telah dihapus".to_string(),
        "Clear data berhasil"
    ))
}
