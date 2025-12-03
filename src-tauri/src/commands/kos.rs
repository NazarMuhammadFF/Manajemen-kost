use crate::database::get_connection;
use crate::models::*;
use chrono::Utc;
use uuid::Uuid;

#[tauri::command]
pub fn get_all_kos() -> Result<ApiResponse<Vec<Kos>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, nama_kos, alamat, fasilitas, aturan, pemilik_id, created_at, updated_at FROM kos"
    ).map_err(|e| e.to_string())?;
    
    let kos_list: Vec<Kos> = stmt.query_map([], |row| {
        Ok(Kos {
            id: row.get(0)?,
            nama_kos: row.get(1)?,
            alamat: row.get(2)?,
            fasilitas: row.get(3)?,
            aturan: row.get(4)?,
            pemilik_id: row.get(5)?,
            created_at: row.get(6)?,
            updated_at: row.get(7)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(kos_list, "Data kos berhasil diambil"))
}

#[tauri::command]
pub fn get_kos_by_id(id: String) -> Result<ApiResponse<Kos>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let kos: Kos = conn.query_row(
        "SELECT id, nama_kos, alamat, fasilitas, aturan, pemilik_id, created_at, updated_at 
         FROM kos WHERE id = ?1",
        [&id],
        |row| {
            Ok(Kos {
                id: row.get(0)?,
                nama_kos: row.get(1)?,
                alamat: row.get(2)?,
                fasilitas: row.get(3)?,
                aturan: row.get(4)?,
                pemilik_id: row.get(5)?,
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(kos, "Data kos berhasil diambil"))
}

#[tauri::command]
pub fn get_kos_by_user(user_id: String) -> Result<ApiResponse<Vec<Kos>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Get kos where user is assigned (admin or pemilik)
    let mut stmt = conn.prepare(
        "SELECT DISTINCT k.id, k.nama_kos, k.alamat, k.fasilitas, k.aturan, k.pemilik_id, k.created_at, k.updated_at 
         FROM kos k
         LEFT JOIN user_kos uk ON k.id = uk.kos_id
         WHERE uk.user_id = ?1 OR k.pemilik_id = ?1"
    ).map_err(|e| e.to_string())?;
    
    let kos_list: Vec<Kos> = stmt.query_map([&user_id], |row| {
        Ok(Kos {
            id: row.get(0)?,
            nama_kos: row.get(1)?,
            alamat: row.get(2)?,
            fasilitas: row.get(3)?,
            aturan: row.get(4)?,
            pemilik_id: row.get(5)?,
            created_at: row.get(6)?,
            updated_at: row.get(7)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(kos_list, "Data kos berhasil diambil"))
}

#[tauri::command]
pub fn create_kos(request: CreateKosRequest) -> Result<ApiResponse<Kos>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = format!("kos_{}", Uuid::new_v4());
    
    conn.execute(
        "INSERT INTO kos (id, nama_kos, alamat, fasilitas, aturan, pemilik_id, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        (
            &id,
            &request.nama_kos,
            &request.alamat,
            &request.fasilitas,
            &request.aturan,
            &request.pemilik_id,
            &now,
            &now,
        ),
    ).map_err(|e| e.to_string())?;
    
    let kos = Kos {
        id,
        nama_kos: request.nama_kos,
        alamat: request.alamat,
        fasilitas: request.fasilitas,
        aturan: request.aturan,
        pemilik_id: request.pemilik_id,
        created_at: now.clone(),
        updated_at: now,
    };
    
    Ok(ApiResponse::success(kos, "Kos berhasil dibuat"))
}

#[tauri::command]
pub fn update_kos(id: String, request: UpdateKosRequest) -> Result<ApiResponse<Kos>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Build dynamic update
    let mut updates = vec!["updated_at = ?1".to_string()];
    let mut params: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(now.clone())];
    let mut idx = 2;
    
    if let Some(nama) = request.nama_kos {
        updates.push(format!("nama_kos = ?{}", idx));
        params.push(Box::new(nama));
        idx += 1;
    }
    if let Some(alamat) = request.alamat {
        updates.push(format!("alamat = ?{}", idx));
        params.push(Box::new(alamat));
        idx += 1;
    }
    if let Some(fasilitas) = request.fasilitas {
        updates.push(format!("fasilitas = ?{}", idx));
        params.push(Box::new(fasilitas));
        idx += 1;
    }
    if let Some(aturan) = request.aturan {
        updates.push(format!("aturan = ?{}", idx));
        params.push(Box::new(aturan));
        idx += 1;
    }
    if let Some(pemilik_id) = request.pemilik_id {
        updates.push(format!("pemilik_id = ?{}", idx));
        params.push(Box::new(pemilik_id));
        idx += 1;
    }
    
    params.push(Box::new(id.clone()));
    
    let query = format!(
        "UPDATE kos SET {} WHERE id = ?{}",
        updates.join(", "),
        idx
    );
    
    let params_ref: Vec<&dyn rusqlite::ToSql> = params.iter()
        .map(|p| p.as_ref())
        .collect();
    
    conn.execute(&query, params_ref.as_slice())
        .map_err(|e| e.to_string())?;
    
    // Fetch updated kos
    let kos: Kos = conn.query_row(
        "SELECT id, nama_kos, alamat, fasilitas, aturan, pemilik_id, created_at, updated_at 
         FROM kos WHERE id = ?1",
        [&id],
        |row| {
            Ok(Kos {
                id: row.get(0)?,
                nama_kos: row.get(1)?,
                alamat: row.get(2)?,
                fasilitas: row.get(3)?,
                aturan: row.get(4)?,
                pemilik_id: row.get(5)?,
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(kos, "Kos berhasil diupdate"))
}

#[tauri::command]
pub fn delete_kos(id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Check if kos has kamar
    let kamar_count: i32 = conn.query_row(
        "SELECT COUNT(*) FROM kamar WHERE kos_id = ?1",
        [&id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    if kamar_count > 0 {
        return Ok(ApiResponse::error("Tidak dapat menghapus kos yang masih memiliki kamar"));
    }
    
    // Delete user_kos relations
    conn.execute("DELETE FROM user_kos WHERE kos_id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    // Delete kos
    conn.execute("DELETE FROM kos WHERE id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success((), "Kos berhasil dihapus"))
}

#[tauri::command]
pub fn get_kos_admins(kos_id: String) -> Result<ApiResponse<Vec<User>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT u.id, u.nama, u.email, u.is_super_admin, u.created_at, u.updated_at
         FROM users u
         JOIN user_kos uk ON u.id = uk.user_id
         JOIN roles r ON uk.role_id = r.id
         WHERE uk.kos_id = ?1 AND r.nama_role = 'ADMIN_KOS'"
    ).map_err(|e| e.to_string())?;
    
    let admins: Vec<User> = stmt.query_map([&kos_id], |row| {
        Ok(User {
            id: row.get(0)?,
            nama: row.get(1)?,
            email: row.get(2)?,
            password: String::new(),
            is_super_admin: row.get::<_, i32>(3)? == 1,
            created_at: row.get(4)?,
            updated_at: row.get(5)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(admins, "Data admin kos berhasil diambil"))
}
