use crate::database::get_connection;
use crate::models::*;
use chrono::Utc;
use uuid::Uuid;

// ==================== KONTRAK QUERIES ====================

/// Get all kontrak for a penghuni (including history)
#[tauri::command]
pub fn get_kontrak_by_penghuni(penghuni_id: String) -> Result<ApiResponse<Vec<KontrakPenghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                p.nama as penghuni_nama, p.kontak as penghuni_kontak,
                km.nomor_kamar, kos.nama_kos, kos.id as kos_id, km.harga as harga_kamar
         FROM kontrak_penghuni k
         LEFT JOIN penghuni p ON k.penghuni_id = p.id
         LEFT JOIN kamar km ON k.kamar_id = km.id
         LEFT JOIN kos ON km.kos_id = kos.id
         WHERE k.penghuni_id = ?1
         ORDER BY k.tanggal_mulai DESC"
    ).map_err(|e| e.to_string())?;
    
    let kontrak_list = stmt.query_map([&penghuni_id], map_kontrak_row)
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    
    Ok(ApiResponse::success(kontrak_list, "Kontrak penghuni berhasil diambil"))
}

/// Get kontrak by kamar (aktif atau booking)
#[tauri::command]
pub fn get_kontrak_by_kamar(kamar_id: String) -> Result<ApiResponse<Option<KontrakPenghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let result = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                p.nama as penghuni_nama, p.kontak as penghuni_kontak,
                km.nomor_kamar, kos.nama_kos, kos.id as kos_id, km.harga as harga_kamar
         FROM kontrak_penghuni k
         LEFT JOIN penghuni p ON k.penghuni_id = p.id
         LEFT JOIN kamar km ON k.kamar_id = km.id
         LEFT JOIN kos ON km.kos_id = kos.id
         WHERE k.kamar_id = ?1 AND k.tipe_kontrak IN ('aktif', 'booking')
         ORDER BY 
            CASE k.tipe_kontrak 
                WHEN 'aktif' THEN 1 
                WHEN 'booking' THEN 2 
                ELSE 3 
            END
         LIMIT 1",
        [&kamar_id],
        map_kontrak_row,
    );
    
    match result {
        Ok(kontrak) => Ok(ApiResponse::success(Some(kontrak), "Kontrak ditemukan")),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(ApiResponse::success(None, "Kamar kosong")),
        Err(e) => Err(e.to_string()),
    }
}

/// Get single kontrak by ID
#[tauri::command]
pub fn get_kontrak_by_id(id: String) -> Result<ApiResponse<KontrakPenghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let kontrak = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                p.nama as penghuni_nama, p.kontak as penghuni_kontak,
                km.nomor_kamar, kos.nama_kos, kos.id as kos_id, km.harga as harga_kamar
         FROM kontrak_penghuni k
         LEFT JOIN penghuni p ON k.penghuni_id = p.id
         LEFT JOIN kamar km ON k.kamar_id = km.id
         LEFT JOIN kos ON km.kos_id = kos.id
         WHERE k.id = ?1",
        [&id],
        map_kontrak_row,
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(kontrak, "Kontrak berhasil diambil"))
}

// ==================== KONTRAK OPERATIONS ====================

/// Assign penghuni ke kamar (booking atau langsung aktif)
/// Bisa menggunakan penghuni existing atau buat baru
#[tauri::command]
pub fn assign_penghuni_to_kamar(request: AssignPenghuniRequest) -> Result<ApiResponse<KontrakPenghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Validasi: cek apakah kamar sudah ada kontrak aktif/booking
    let existing: i64 = conn.query_row(
        "SELECT COUNT(*) FROM kontrak_penghuni WHERE kamar_id = ?1 AND tipe_kontrak IN ('aktif', 'booking')",
        [&request.kamar_id],
        |row| row.get(0)
    ).unwrap_or(0);
    
    if existing > 0 {
        return Err("Kamar sudah memiliki penghuni atau booking aktif".to_string());
    }
    
    // Tentukan penghuni_id (existing atau create new)
    let penghuni_id = if let Some(id) = request.penghuni_id {
        // Use existing penghuni
        // Validasi: pastikan penghuni tidak sudah punya kontrak aktif
        let has_active: i64 = conn.query_row(
            "SELECT COUNT(*) FROM kontrak_penghuni WHERE penghuni_id = ?1 AND tipe_kontrak = 'aktif'",
            [&id],
            |row| row.get(0)
        ).unwrap_or(0);
        
        if has_active > 0 && request.tipe_kontrak == "aktif" {
            return Err("Penghuni sudah memiliki kontrak aktif di kamar lain".to_string());
        }
        
        id
    } else {
        // Create new penghuni
        let nama = request.nama.ok_or("Nama penghuni harus diisi")?;
        let new_id = format!("penghuni_{}", Uuid::new_v4());
        
        let status = if request.tipe_kontrak == "booking" { "booking" } else { "aktif" };
        
        conn.execute(
            "INSERT INTO penghuni (id, nama, kontak, email, nik, status, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            rusqlite::params![
                &new_id,
                &nama,
                &request.kontak,
                &request.email,
                &request.nik,
                status,
                &now,
                &now,
            ],
        ).map_err(|e| e.to_string())?;
        
        new_id
    };
    
    // Create kontrak
    let kontrak_id = format!("kontrak_{}", Uuid::new_v4());
    let deposit = request.deposit.unwrap_or(0.0);
    
    conn.execute(
        "INSERT INTO kontrak_penghuni (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, deposit, catatan, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        rusqlite::params![
            &kontrak_id,
            &penghuni_id,
            &request.kamar_id,
            &request.tipe_kontrak,
            &request.tanggal_mulai,
            deposit,
            &request.catatan,
            &now,
            &now,
        ],
    ).map_err(|e| e.to_string())?;
    
    // Update kamar status
    let kamar_status = if request.tipe_kontrak == "booking" { "booking" } else { "terisi" };
    conn.execute(
        "UPDATE kamar SET status = ?1, updated_at = ?2 WHERE id = ?3",
        rusqlite::params![kamar_status, &now, &request.kamar_id],
    ).map_err(|e| e.to_string())?;
    
    // Update penghuni status dan link ke kamar
    let penghuni_status = if request.tipe_kontrak == "booking" { "booking" } else { "aktif" };
    conn.execute(
        "UPDATE penghuni SET status = ?1, kamar_id = ?2, tanggal_masuk = ?3, updated_at = ?4 WHERE id = ?5",
        rusqlite::params![penghuni_status, &request.kamar_id, &request.tanggal_mulai, &now, &penghuni_id],
    ).map_err(|e| e.to_string())?;
    
    // Return created kontrak
    get_kontrak_by_id(kontrak_id)
}

/// Check-in: Ubah kontrak booking menjadi aktif
#[tauri::command]
pub fn checkin_penghuni(request: CheckinRequest) -> Result<ApiResponse<KontrakPenghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Get existing kontrak
    let kontrak: KontrakPenghuni = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                NULL, NULL, NULL, NULL, NULL, NULL
         FROM kontrak_penghuni k
         WHERE k.id = ?1",
        [&request.kontrak_id],
        map_kontrak_row,
    ).map_err(|_| "Kontrak tidak ditemukan".to_string())?;
    
    if kontrak.tipe_kontrak != "booking" {
        return Err("Hanya kontrak booking yang bisa di-check-in".to_string());
    }
    
    let tanggal_mulai = request.tanggal_mulai.unwrap_or_else(|| now.clone());
    let deposit = request.deposit.unwrap_or(kontrak.deposit);
    
    // Update kontrak to aktif
    conn.execute(
        "UPDATE kontrak_penghuni SET tipe_kontrak = 'aktif', tanggal_mulai = ?1, deposit = ?2, updated_at = ?3 WHERE id = ?4",
        rusqlite::params![&tanggal_mulai, deposit, &now, &request.kontrak_id],
    ).map_err(|e| e.to_string())?;
    
    // Update kamar status
    conn.execute(
        "UPDATE kamar SET status = 'terisi', updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &kontrak.kamar_id],
    ).map_err(|e| e.to_string())?;
    
    // Update penghuni status
    conn.execute(
        "UPDATE penghuni SET status = 'aktif', tanggal_masuk = ?1, deposit = ?2, updated_at = ?3 WHERE id = ?4",
        rusqlite::params![&tanggal_mulai, deposit, &now, &kontrak.penghuni_id],
    ).map_err(|e| e.to_string())?;
    
    // Clear booking info from kamar
    conn.execute(
        "UPDATE kamar SET nama_booking = NULL, kontak_booking = NULL, tanggal_booking = NULL, catatan_booking = NULL WHERE id = ?1",
        [&kontrak.kamar_id],
    ).ok();
    
    get_kontrak_by_id(request.kontrak_id)
}

/// Check-out: Akhiri kontrak dan kosongkan kamar
#[tauri::command]
pub fn checkout_penghuni(request: CheckoutRequest) -> Result<ApiResponse<KontrakPenghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Get existing kontrak
    let kontrak: KontrakPenghuni = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                NULL, NULL, NULL, NULL, NULL, NULL
         FROM kontrak_penghuni k
         WHERE k.id = ?1",
        [&request.kontrak_id],
        map_kontrak_row,
    ).map_err(|_| "Kontrak tidak ditemukan".to_string())?;
    
    if kontrak.tipe_kontrak != "aktif" && kontrak.tipe_kontrak != "booking" {
        return Err("Kontrak sudah tidak aktif".to_string());
    }
    
    // Update kontrak to selesai
    conn.execute(
        "UPDATE kontrak_penghuni SET tipe_kontrak = 'selesai', tanggal_selesai = ?1, updated_at = ?2 WHERE id = ?3",
        rusqlite::params![&request.tanggal_selesai, &now, &request.kontrak_id],
    ).map_err(|e| e.to_string())?;
    
    // Update kamar status to kosong
    conn.execute(
        "UPDATE kamar SET status = 'kosong', updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &kontrak.kamar_id],
    ).map_err(|e| e.to_string())?;
    
    // Update penghuni status to nonaktif and clear kamar_id
    conn.execute(
        "UPDATE penghuni SET status = 'nonaktif', kamar_id = NULL, tanggal_keluar = ?1, updated_at = ?2 WHERE id = ?3",
        rusqlite::params![&request.tanggal_selesai, &now, &kontrak.penghuni_id],
    ).map_err(|e| e.to_string())?;
    
    get_kontrak_by_id(request.kontrak_id)
}

/// Batalkan booking
#[tauri::command]
pub fn batalkan_booking(kontrak_id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Get existing kontrak
    let kontrak: KontrakPenghuni = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                NULL, NULL, NULL, NULL, NULL, NULL
         FROM kontrak_penghuni k
         WHERE k.id = ?1",
        [&kontrak_id],
        map_kontrak_row,
    ).map_err(|_| "Kontrak tidak ditemukan".to_string())?;
    
    if kontrak.tipe_kontrak != "booking" {
        return Err("Hanya kontrak booking yang bisa dibatalkan".to_string());
    }
    
    // Update kontrak to dibatalkan
    conn.execute(
        "UPDATE kontrak_penghuni SET tipe_kontrak = 'dibatalkan', tanggal_selesai = ?1, updated_at = ?2 WHERE id = ?3",
        rusqlite::params![&now, &now, &kontrak_id],
    ).map_err(|e| e.to_string())?;
    
    // Update kamar status to kosong
    conn.execute(
        "UPDATE kamar SET status = 'kosong', nama_booking = NULL, kontak_booking = NULL, tanggal_booking = NULL, catatan_booking = NULL, updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &kontrak.kamar_id],
    ).map_err(|e| e.to_string())?;
    
    // Update penghuni status to nonaktif and clear kamar_id
    conn.execute(
        "UPDATE penghuni SET status = 'nonaktif', kamar_id = NULL, updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &kontrak.penghuni_id],
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success((), "Booking berhasil dibatalkan"))
}

/// Pindah kamar: Tutup kontrak lama, buat kontrak baru di kamar baru
#[tauri::command]
pub fn pindah_kamar(request: PindahKamarRequest) -> Result<ApiResponse<KontrakPenghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Get existing kontrak
    let kontrak: KontrakPenghuni = conn.query_row(
        "SELECT k.id, k.penghuni_id, k.kamar_id, k.tipe_kontrak, k.tanggal_mulai, 
                k.tanggal_selesai, k.deposit, k.catatan, k.created_at, k.updated_at,
                NULL, NULL, NULL, NULL, NULL, NULL
         FROM kontrak_penghuni k
         WHERE k.id = ?1",
        [&request.kontrak_id],
        map_kontrak_row,
    ).map_err(|_| "Kontrak tidak ditemukan".to_string())?;
    
    if kontrak.tipe_kontrak != "aktif" {
        return Err("Hanya penghuni dengan kontrak aktif yang bisa pindah kamar".to_string());
    }
    
    // Check if new kamar is available
    let new_kamar_busy: i64 = conn.query_row(
        "SELECT COUNT(*) FROM kontrak_penghuni WHERE kamar_id = ?1 AND tipe_kontrak IN ('aktif', 'booking')",
        [&request.kamar_id_baru],
        |row| row.get(0)
    ).unwrap_or(0);
    
    if new_kamar_busy > 0 {
        return Err("Kamar tujuan sudah terisi atau dibooking".to_string());
    }
    
    // Close old kontrak
    conn.execute(
        "UPDATE kontrak_penghuni SET tipe_kontrak = 'selesai', tanggal_selesai = ?1, updated_at = ?2 WHERE id = ?3",
        rusqlite::params![&request.tanggal_pindah, &now, &request.kontrak_id],
    ).map_err(|e| e.to_string())?;
    
    // Update old kamar to kosong
    conn.execute(
        "UPDATE kamar SET status = 'kosong', updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &kontrak.kamar_id],
    ).map_err(|e| e.to_string())?;
    
    // Create new kontrak
    let new_kontrak_id = format!("kontrak_{}", Uuid::new_v4());
    let deposit = request.deposit_baru.unwrap_or(kontrak.deposit);
    
    conn.execute(
        "INSERT INTO kontrak_penghuni (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, deposit, catatan, created_at, updated_at)
         VALUES (?1, ?2, ?3, 'aktif', ?4, ?5, ?6, ?7, ?8)",
        rusqlite::params![
            &new_kontrak_id,
            &kontrak.penghuni_id,
            &request.kamar_id_baru,
            &request.tanggal_pindah,
            deposit,
            &request.catatan,
            &now,
            &now,
        ],
    ).map_err(|e| e.to_string())?;
    
    // Update new kamar to terisi
    conn.execute(
        "UPDATE kamar SET status = 'terisi', updated_at = ?1 WHERE id = ?2",
        rusqlite::params![&now, &request.kamar_id_baru],
    ).map_err(|e| e.to_string())?;
    
    // Update penghuni with new kamar_id
    conn.execute(
        "UPDATE penghuni SET kamar_id = ?1, deposit = ?2, updated_at = ?3 WHERE id = ?4",
        rusqlite::params![&request.kamar_id_baru, deposit, &now, &kontrak.penghuni_id],
    ).map_err(|e| e.to_string())?;
    
    get_kontrak_by_id(new_kontrak_id)
}

/// Get penghuni list yang available (nonaktif atau tidak punya kontrak aktif)
#[tauri::command]
pub fn get_available_penghuni() -> Result<ApiResponse<Vec<Penghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT p.id, p.kamar_id, p.nama, p.kontak, p.email, p.nik, 
                p.tanggal_masuk, p.tanggal_keluar, p.deposit, p.status, 
                p.catatan, p.created_at, p.updated_at,
                NULL, NULL, NULL, NULL, NULL
         FROM penghuni p
         WHERE p.status = 'nonaktif' 
            OR NOT EXISTS (
                SELECT 1 FROM kontrak_penghuni k 
                WHERE k.penghuni_id = p.id AND k.tipe_kontrak IN ('aktif', 'booking')
            )
         ORDER BY p.nama ASC"
    ).map_err(|e| e.to_string())?;
    
    let penghuni_list = stmt.query_map([], map_penghuni_row)
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    
    Ok(ApiResponse::success(penghuni_list, "Penghuni available berhasil diambil"))
}

// ==================== HELPER FUNCTIONS ====================

fn map_kontrak_row(row: &rusqlite::Row) -> rusqlite::Result<KontrakPenghuni> {
    Ok(KontrakPenghuni {
        id: row.get(0)?,
        penghuni_id: row.get(1)?,
        kamar_id: row.get(2)?,
        tipe_kontrak: row.get(3)?,
        tanggal_mulai: row.get(4)?,
        tanggal_selesai: row.get(5)?,
        deposit: row.get(6)?,
        catatan: row.get(7)?,
        created_at: row.get(8)?,
        updated_at: row.get(9)?,
        penghuni_nama: row.get(10)?,
        penghuni_kontak: row.get(11)?,
        nomor_kamar: row.get(12)?,
        nama_kos: row.get(13)?,
        kos_id: row.get(14)?,
        harga_kamar: row.get(15)?,
    })
}

fn map_penghuni_row(row: &rusqlite::Row) -> rusqlite::Result<Penghuni> {
    Ok(Penghuni {
        id: row.get(0)?,
        kamar_id: row.get(1)?,
        nama: row.get(2)?,
        kontak: row.get(3)?,
        email: row.get(4)?,
        nik: row.get(5)?,
        tanggal_masuk: row.get(6)?,
        tanggal_keluar: row.get(7)?,
        deposit: row.get(8)?,
        status: row.get(9)?,
        catatan: row.get(10)?,
        created_at: row.get(11)?,
        updated_at: row.get(12)?,
        nomor_kamar: row.get(13)?,
        nama_kos: row.get(14)?,
        kos_id: row.get(15)?,
        kontrak_id: row.get(16)?,
        tipe_kontrak: row.get(17)?,
    })
}
