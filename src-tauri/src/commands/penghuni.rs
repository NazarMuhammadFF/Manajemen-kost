use crate::database::get_connection;
use crate::models::*;
use chrono::Utc;
use uuid::Uuid;

#[tauri::command]
pub fn get_all_penghuni() -> Result<ApiResponse<Vec<Penghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT p.id, p.kamar_id, p.nama, p.kontak, p.email, p.nik, 
                p.tanggal_masuk, p.tanggal_keluar, p.deposit, p.status, 
                p.catatan, p.created_at, p.updated_at,
                k.nomor_kamar, kos.nama_kos, kos.id as kos_id,
                kp.id as kontrak_id, kp.tipe_kontrak
         FROM penghuni p
         LEFT JOIN kamar k ON p.kamar_id = k.id
         LEFT JOIN kos ON k.kos_id = kos.id
         LEFT JOIN kontrak_penghuni kp ON kp.penghuni_id = p.id 
             AND kp.tipe_kontrak IN ('aktif', 'booking')
         ORDER BY p.created_at DESC"
    ).map_err(|e| e.to_string())?;
    
    let penghuni_list: Vec<Penghuni> = stmt.query_map([], |row| {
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
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(penghuni_list, "Data penghuni berhasil diambil"))
}

#[tauri::command]
pub fn get_penghuni_by_kos(kos_id: String) -> Result<ApiResponse<Vec<Penghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT p.id, p.kamar_id, p.nama, p.kontak, p.email, p.nik, 
                p.tanggal_masuk, p.tanggal_keluar, p.deposit, p.status, 
                p.catatan, p.created_at, p.updated_at,
                k.nomor_kamar, kos.nama_kos, kos.id as kos_id,
                kp.id as kontrak_id, kp.tipe_kontrak
         FROM penghuni p
         LEFT JOIN kamar k ON p.kamar_id = k.id
         LEFT JOIN kos ON k.kos_id = kos.id
         LEFT JOIN kontrak_penghuni kp ON kp.penghuni_id = p.id 
             AND kp.tipe_kontrak IN ('aktif', 'booking')
         WHERE k.kos_id = ?1
         ORDER BY p.created_at DESC"
    ).map_err(|e| e.to_string())?;
    
    let penghuni_list: Vec<Penghuni> = stmt.query_map([&kos_id], |row| {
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
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(penghuni_list, "Data penghuni berhasil diambil"))
}

#[tauri::command]
pub fn get_penghuni_by_kamar(kamar_id: String) -> Result<ApiResponse<Option<Penghuni>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let result = conn.query_row(
        "SELECT p.id, p.kamar_id, p.nama, p.kontak, p.email, p.nik, 
                p.tanggal_masuk, p.tanggal_keluar, p.deposit, p.status, 
                p.catatan, p.created_at, p.updated_at,
                k.nomor_kamar, kos.nama_kos, kos.id as kos_id,
                kp.id as kontrak_id, kp.tipe_kontrak
         FROM penghuni p
         LEFT JOIN kamar k ON p.kamar_id = k.id
         LEFT JOIN kos ON k.kos_id = kos.id
         LEFT JOIN kontrak_penghuni kp ON kp.penghuni_id = p.id 
             AND kp.tipe_kontrak IN ('aktif', 'booking')
         WHERE p.kamar_id = ?1 AND p.status IN ('aktif', 'booking')",
        [&kamar_id],
        |row| {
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
        },
    );
    
    match result {
        Ok(penghuni) => Ok(ApiResponse::success(Some(penghuni), "Penghuni ditemukan")),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(ApiResponse::success(None, "Kamar kosong")),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub fn get_penghuni_by_id(id: String) -> Result<ApiResponse<Penghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let penghuni: Penghuni = conn.query_row(
        "SELECT p.id, p.kamar_id, p.nama, p.kontak, p.email, p.nik, 
                p.tanggal_masuk, p.tanggal_keluar, p.deposit, p.status, 
                p.catatan, p.created_at, p.updated_at,
                k.nomor_kamar, kos.nama_kos, kos.id as kos_id,
                kp.id as kontrak_id, kp.tipe_kontrak
         FROM penghuni p
         LEFT JOIN kamar k ON p.kamar_id = k.id
         LEFT JOIN kos ON k.kos_id = kos.id
         LEFT JOIN kontrak_penghuni kp ON kp.penghuni_id = p.id 
             AND kp.tipe_kontrak IN ('aktif', 'booking')
         WHERE p.id = ?1",
        [&id],
        |row| {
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
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(penghuni, "Data penghuni berhasil diambil"))
}

#[tauri::command]
pub fn create_penghuni(request: CreatePenghuniRequest) -> Result<ApiResponse<Penghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = format!("penghuni_{}", Uuid::new_v4());
    
    // Create penghuni tanpa kamar_id (kamar assign via kontrak)
    conn.execute(
        "INSERT INTO penghuni (id, nama, kontak, email, nik, status, catatan, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 'nonaktif', ?6, ?7, ?8)",
        rusqlite::params![
            &id,
            &request.nama,
            &request.kontak,
            &request.email,
            &request.nik,
            &request.catatan,
            &now,
            &now,
        ],
    ).map_err(|e| e.to_string())?;
    
    let penghuni = Penghuni {
        id,
        kamar_id: None,
        nama: request.nama,
        kontak: request.kontak,
        email: request.email,
        nik: request.nik,
        tanggal_masuk: None,
        tanggal_keluar: None,
        deposit: 0.0,
        status: "nonaktif".to_string(),
        catatan: request.catatan,
        created_at: now.clone(),
        updated_at: now,
        nomor_kamar: None,
        nama_kos: None,
        kos_id: None,
        kontrak_id: None,
        tipe_kontrak: None,
    };
    
    Ok(ApiResponse::success(penghuni, "Penghuni berhasil ditambahkan"))
}

#[tauri::command]
pub fn update_penghuni(id: String, request: UpdatePenghuniRequest) -> Result<ApiResponse<Penghuni>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    let mut updates = vec!["updated_at = ?1".to_string()];
    let mut params: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(now.clone())];
    let mut idx = 2;
    
    if let Some(nama) = request.nama {
        updates.push(format!("nama = ?{}", idx));
        params.push(Box::new(nama));
        idx += 1;
    }
    if let Some(kontak) = request.kontak {
        updates.push(format!("kontak = ?{}", idx));
        params.push(Box::new(kontak));
        idx += 1;
    }
    if let Some(email) = request.email {
        updates.push(format!("email = ?{}", idx));
        params.push(Box::new(email));
        idx += 1;
    }
    if let Some(nik) = request.nik {
        updates.push(format!("nik = ?{}", idx));
        params.push(Box::new(nik));
        idx += 1;
    }
    if let Some(catatan) = request.catatan {
        updates.push(format!("catatan = ?{}", idx));
        params.push(Box::new(catatan));
        idx += 1;
    }
    
    params.push(Box::new(id.clone()));
    
    let query = format!(
        "UPDATE penghuni SET {} WHERE id = ?{}",
        updates.join(", "),
        idx
    );
    
    let params_ref: Vec<&dyn rusqlite::ToSql> = params.iter()
        .map(|p| p.as_ref())
        .collect();
    
    conn.execute(&query, params_ref.as_slice())
        .map_err(|e| e.to_string())?;
    
    // Fetch updated penghuni
    get_penghuni_by_id(id)
}

#[tauri::command]
pub fn delete_penghuni(id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Check if penghuni has active kontrak
    let active_kontrak: i64 = conn.query_row(
        "SELECT COUNT(*) FROM kontrak_penghuni WHERE penghuni_id = ?1 AND tipe_kontrak IN ('aktif', 'booking')",
        [&id],
        |row| row.get(0)
    ).unwrap_or(0);
    
    if active_kontrak > 0 {
        return Err("Tidak dapat menghapus penghuni yang masih memiliki kontrak aktif. Lakukan checkout terlebih dahulu.".to_string());
    }
    
    // Get kamar_id before deleting (for safety)
    let kamar_id: Option<String> = conn.query_row(
        "SELECT kamar_id FROM penghuni WHERE id = ?1",
        [&id],
        |row| row.get(0),
    ).ok();
    
    // Delete all kontrak history for this penghuni
    conn.execute("DELETE FROM kontrak_penghuni WHERE penghuni_id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    // Delete penghuni
    conn.execute("DELETE FROM penghuni WHERE id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    // Update kamar status to 'kosong' if kamar_id exists (safety check)
    if let Some(kamar_id) = kamar_id {
        conn.execute(
            "UPDATE kamar SET status = 'kosong', updated_at = ?1 WHERE id = ?2",
            rusqlite::params![&now, &kamar_id],
        ).map_err(|e| e.to_string())?;
    }
    
    Ok(ApiResponse::success((), "Penghuni berhasil dihapus"))
}
