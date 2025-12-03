use crate::database::get_connection;
use crate::models::*;
use chrono::Utc;
use uuid::Uuid;

#[tauri::command]
pub fn get_kamar_by_kos(kos_id: String) -> Result<ApiResponse<Vec<Kamar>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, kos_id, nomor_kamar, tipe, harga, status, fasilitas, foto, 
                tanggal_booking, nama_booking, kontak_booking, catatan_booking,
                created_at, updated_at 
         FROM kamar WHERE kos_id = ?1 ORDER BY nomor_kamar"
    ).map_err(|e| e.to_string())?;
    
    let kamar_list: Vec<Kamar> = stmt.query_map([&kos_id], |row| {
        Ok(Kamar {
            id: row.get(0)?,
            kos_id: row.get(1)?,
            nomor_kamar: row.get(2)?,
            tipe: row.get(3)?,
            harga: row.get(4)?,
            status: row.get(5)?,
            fasilitas: row.get(6)?,
            foto: row.get(7)?,
            tanggal_booking: row.get(8)?,
            nama_booking: row.get(9)?,
            kontak_booking: row.get(10)?,
            catatan_booking: row.get(11)?,
            created_at: row.get(12)?,
            updated_at: row.get(13)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(kamar_list, "Data kamar berhasil diambil"))
}

#[tauri::command]
pub fn get_kamar_by_id(id: String) -> Result<ApiResponse<Kamar>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let kamar: Kamar = conn.query_row(
        "SELECT id, kos_id, nomor_kamar, tipe, harga, status, fasilitas, foto, 
                tanggal_booking, nama_booking, kontak_booking, catatan_booking,
                created_at, updated_at 
         FROM kamar WHERE id = ?1",
        [&id],
        |row| {
            Ok(Kamar {
                id: row.get(0)?,
                kos_id: row.get(1)?,
                nomor_kamar: row.get(2)?,
                tipe: row.get(3)?,
                harga: row.get(4)?,
                status: row.get(5)?,
                fasilitas: row.get(6)?,
                foto: row.get(7)?,
                tanggal_booking: row.get(8)?,
                nama_booking: row.get(9)?,
                kontak_booking: row.get(10)?,
                catatan_booking: row.get(11)?,
                created_at: row.get(12)?,
                updated_at: row.get(13)?,
            })
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(kamar, "Data kamar berhasil diambil"))
}

#[tauri::command]
pub fn create_kamar(request: CreateKamarRequest) -> Result<ApiResponse<Kamar>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = format!("kamar_{}", Uuid::new_v4());
    
    conn.execute(
        "INSERT INTO kamar (id, kos_id, nomor_kamar, tipe, harga, status, fasilitas, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 'kosong', ?6, ?7, ?8)",
        (
            &id,
            &request.kos_id,
            &request.nomor_kamar,
            &request.tipe,
            &request.harga,
            &request.fasilitas,
            &now,
            &now,
        ),
    ).map_err(|e| e.to_string())?;
    
    let kamar = Kamar {
        id,
        kos_id: request.kos_id,
        nomor_kamar: request.nomor_kamar,
        tipe: request.tipe,
        harga: request.harga,
        status: "kosong".to_string(),
        fasilitas: request.fasilitas,
        foto: None,
        tanggal_booking: None,
        nama_booking: None,
        kontak_booking: None,
        catatan_booking: None,
        created_at: now.clone(),
        updated_at: now,
    };
    
    Ok(ApiResponse::success(kamar, "Kamar berhasil dibuat"))
}

#[tauri::command]
pub fn update_kamar(id: String, request: UpdateKamarRequest) -> Result<ApiResponse<Kamar>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    let mut updates = vec!["updated_at = ?1".to_string()];
    let mut params: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(now.clone())];
    let mut idx = 2;
    
    if let Some(nomor) = request.nomor_kamar {
        updates.push(format!("nomor_kamar = ?{}", idx));
        params.push(Box::new(nomor));
        idx += 1;
    }
    if let Some(tipe) = request.tipe {
        updates.push(format!("tipe = ?{}", idx));
        params.push(Box::new(tipe));
        idx += 1;
    }
    if let Some(harga) = request.harga {
        updates.push(format!("harga = ?{}", idx));
        params.push(Box::new(harga));
        idx += 1;
    }
    if let Some(ref status) = request.status {
        updates.push(format!("status = ?{}", idx));
        params.push(Box::new(status.clone()));
        idx += 1;
        
        // Clear booking info if status changes from 'booking' to something else
        if status != "booking" {
            updates.push("tanggal_booking = NULL".to_string());
            updates.push("nama_booking = NULL".to_string());
            updates.push("kontak_booking = NULL".to_string());
            updates.push("catatan_booking = NULL".to_string());
        }
    }
    if let Some(fasilitas) = request.fasilitas {
        updates.push(format!("fasilitas = ?{}", idx));
        params.push(Box::new(fasilitas));
        idx += 1;
    }
    // Booking info updates
    if let Some(tanggal_booking) = request.tanggal_booking {
        updates.push(format!("tanggal_booking = ?{}", idx));
        params.push(Box::new(tanggal_booking));
        idx += 1;
    }
    if let Some(nama_booking) = request.nama_booking {
        updates.push(format!("nama_booking = ?{}", idx));
        params.push(Box::new(nama_booking));
        idx += 1;
    }
    if let Some(kontak_booking) = request.kontak_booking {
        updates.push(format!("kontak_booking = ?{}", idx));
        params.push(Box::new(kontak_booking));
        idx += 1;
    }
    if let Some(catatan_booking) = request.catatan_booking {
        updates.push(format!("catatan_booking = ?{}", idx));
        params.push(Box::new(catatan_booking));
        idx += 1;
    }
    
    params.push(Box::new(id.clone()));
    
    let query = format!(
        "UPDATE kamar SET {} WHERE id = ?{}",
        updates.join(", "),
        idx
    );
    
    let params_ref: Vec<&dyn rusqlite::ToSql> = params.iter()
        .map(|p| p.as_ref())
        .collect();
    
    conn.execute(&query, params_ref.as_slice())
        .map_err(|e| e.to_string())?;
    
    // Fetch updated kamar
    let kamar: Kamar = conn.query_row(
        "SELECT id, kos_id, nomor_kamar, tipe, harga, status, fasilitas, foto,
                tanggal_booking, nama_booking, kontak_booking, catatan_booking,
                created_at, updated_at 
         FROM kamar WHERE id = ?1",
        [&id],
        |row| {
            Ok(Kamar {
                id: row.get(0)?,
                kos_id: row.get(1)?,
                nomor_kamar: row.get(2)?,
                tipe: row.get(3)?,
                harga: row.get(4)?,
                status: row.get(5)?,
                fasilitas: row.get(6)?,
                foto: row.get(7)?,
                tanggal_booking: row.get(8)?,
                nama_booking: row.get(9)?,
                kontak_booking: row.get(10)?,
                catatan_booking: row.get(11)?,
                created_at: row.get(12)?,
                updated_at: row.get(13)?,
            })
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(kamar, "Kamar berhasil diupdate"))
}

#[tauri::command]
pub fn delete_kamar(id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Check if kamar has active penghuni
    let penghuni_count: i32 = conn.query_row(
        "SELECT COUNT(*) FROM penghuni WHERE kamar_id = ?1 AND status = 'aktif'",
        [&id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    if penghuni_count > 0 {
        return Ok(ApiResponse::error("Tidak dapat menghapus kamar yang masih ada penghuni aktif"));
    }
    
    // Delete kamar
    conn.execute("DELETE FROM kamar WHERE id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success((), "Kamar berhasil dihapus"))
}

#[tauri::command]
pub fn get_kamar_stats(kos_id: String) -> Result<ApiResponse<serde_json::Value>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let total: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1",
        [&kos_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    let kosong: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1 AND status = 'kosong'",
        [&kos_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    let terisi: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1 AND status = 'terisi'",
        [&kos_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    let booking: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1 AND status = 'booking'",
        [&kos_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    let maintenance: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1 AND status = 'maintenance'",
        [&kos_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    let stats = serde_json::json!({
        "total": total,
        "kosong": kosong,
        "terisi": terisi,
        "booking": booking,
        "maintenance": maintenance,
        "okupansi": if total > 0 { (terisi as f64 / total as f64 * 100.0).round() } else { 0.0 }
    });
    
    Ok(ApiResponse::success(stats, "Statistik kamar berhasil diambil"))
}
