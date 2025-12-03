use crate::database::get_connection;
use crate::models::*;
use chrono::{Datelike, Utc};

/// Payment status for a kamar in current month
#[derive(Debug, serde::Serialize, serde::Deserialize)]
pub struct KamarPaymentStatus {
    pub kamar_id: String,
    pub penghuni_id: Option<String>,
    pub penghuni_nama: Option<String>,
    pub bulan: i32,
    pub tahun: i32,
    pub tagihan_id: Option<String>,
    pub status_pembayaran: String, // belum_ada_tagihan, belum_bayar, menunggu_verifikasi, lunas, telat
    pub total_tagihan: f64,
    pub total_dibayar: f64,
    pub jatuh_tempo: Option<String>,
    pub hari_telat: i32,
}

/// Get payment status for all occupied kamar in a kos
#[tauri::command]
pub fn get_kamar_payment_status(kos_id: String) -> Result<ApiResponse<Vec<KamarPaymentStatus>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now();
    let current_month = now.month() as i32;
    let current_year = now.year();
    
    // Get all kamar with status 'terisi' and their penghuni info + tagihan status
    let mut stmt = conn.prepare(
        "SELECT 
            k.id as kamar_id,
            p.id as penghuni_id,
            p.nama as penghuni_nama,
            t.id as tagihan_id,
            t.status as tagihan_status,
            t.total as tagihan_total,
            t.jatuh_tempo,
            COALESCE((SELECT SUM(nominal) FROM pembayaran WHERE tagihan_id = t.id AND status_verifikasi = 'approved'), 0) as total_dibayar
         FROM kamar k
         LEFT JOIN penghuni p ON p.kamar_id = k.id AND p.status = 'aktif'
         LEFT JOIN tagihan t ON t.penghuni_id = p.id AND t.bulan = ?1 AND t.tahun = ?2
         WHERE k.kos_id = ?3 AND k.status = 'terisi'
         ORDER BY k.nomor_kamar"
    ).map_err(|e| e.to_string())?;
    
    let results: Vec<KamarPaymentStatus> = stmt.query_map(
        [&current_month, &current_year, &kos_id.parse::<i32>().unwrap_or(0)],
        |row| {
            let kamar_id: String = row.get(0)?;
            let penghuni_id: Option<String> = row.get(1)?;
            let penghuni_nama: Option<String> = row.get(2)?;
            let tagihan_id: Option<String> = row.get(3)?;
            let tagihan_status: Option<String> = row.get(4)?;
            let tagihan_total: f64 = row.get::<_, Option<f64>>(5)?.unwrap_or(0.0);
            let jatuh_tempo: Option<String> = row.get(6)?;
            let total_dibayar: f64 = row.get(7)?;
            
            // Determine payment status
            let status_pembayaran = match (tagihan_id.as_ref(), tagihan_status.as_ref()) {
                (None, _) => "belum_ada_tagihan".to_string(),
                (Some(_), Some(status)) => {
                    match status.as_str() {
                        "lunas" => "lunas".to_string(),
                        "dicek_admin" | "menunggu_pembayaran" => {
                            if total_dibayar >= tagihan_total {
                                "menunggu_verifikasi".to_string()
                            } else {
                                "belum_bayar".to_string()
                            }
                        },
                        "telat" => "telat".to_string(),
                        _ => "belum_bayar".to_string()
                    }
                },
                _ => "belum_bayar".to_string()
            };
            
            // Calculate days overdue
            let hari_telat = 0; // Will calculate based on jatuh_tempo if needed
            
            Ok(KamarPaymentStatus {
                kamar_id,
                penghuni_id,
                penghuni_nama,
                bulan: current_month,
                tahun: current_year,
                tagihan_id,
                status_pembayaran,
                total_tagihan: tagihan_total,
                total_dibayar,
                jatuh_tempo,
                hari_telat,
            })
        }
    )
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(results, "Status pembayaran kamar berhasil diambil"))
}

/// Alternative: Get payment status using raw string kos_id
#[tauri::command]
pub fn get_payment_status_by_kos(kos_id: String) -> Result<ApiResponse<Vec<KamarPaymentStatus>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now();
    let current_month = now.month() as i32;
    let current_year = now.year();
    let _today = now.format("%Y-%m-%d").to_string(); // Prefixed with _ to suppress warning
    
    // Get all kamar with status 'terisi' and their penghuni info + tagihan status
    let mut stmt = conn.prepare(
        "SELECT 
            k.id as kamar_id,
            p.id as penghuni_id,
            p.nama as penghuni_nama,
            t.id as tagihan_id,
            t.status as tagihan_status,
            COALESCE(t.total, 0) as tagihan_total,
            t.jatuh_tempo,
            COALESCE((SELECT SUM(nominal) FROM pembayaran WHERE tagihan_id = t.id AND status_verifikasi = 'approved'), 0) as total_dibayar
         FROM kamar k
         LEFT JOIN penghuni p ON p.kamar_id = k.id AND p.status = 'aktif'
         LEFT JOIN tagihan t ON t.penghuni_id = p.id AND t.bulan = ?1 AND t.tahun = ?2
         WHERE k.kos_id = ?3 AND k.status = 'terisi'
         ORDER BY k.nomor_kamar"
    ).map_err(|e| e.to_string())?;
    
    let results: Vec<KamarPaymentStatus> = stmt.query_map(
        rusqlite::params![current_month, current_year, &kos_id],
        |row| {
            let kamar_id: String = row.get(0)?;
            let penghuni_id: Option<String> = row.get(1)?;
            let penghuni_nama: Option<String> = row.get(2)?;
            let tagihan_id: Option<String> = row.get(3)?;
            let tagihan_status: Option<String> = row.get(4)?;
            let tagihan_total: f64 = row.get(5)?;
            let jatuh_tempo: Option<String> = row.get(6)?;
            let total_dibayar: f64 = row.get(7)?;
            
            // Determine payment status
            let status_pembayaran = match (tagihan_id.as_ref(), tagihan_status.as_ref()) {
                (None, _) => "belum_ada_tagihan".to_string(),
                (Some(_), Some(status)) => {
                    match status.as_str() {
                        "lunas" => "lunas".to_string(),
                        "dicek_admin" => "menunggu_verifikasi".to_string(),
                        "menunggu_pembayaran" => {
                            if total_dibayar > 0.0 && total_dibayar < tagihan_total {
                                "sebagian_dibayar".to_string()
                            } else {
                                "belum_bayar".to_string()
                            }
                        },
                        "telat" => "telat".to_string(),
                        _ => "belum_bayar".to_string()
                    }
                },
                _ => "belum_bayar".to_string()
            };
            
            // Calculate days overdue if applicable
            let hari_telat = 0; // Could be calculated from jatuh_tempo vs today
            
            Ok(KamarPaymentStatus {
                kamar_id,
                penghuni_id,
                penghuni_nama,
                bulan: current_month,
                tahun: current_year,
                tagihan_id,
                status_pembayaran,
                total_tagihan: tagihan_total,
                total_dibayar,
                jatuh_tempo,
                hari_telat,
            })
        }
    )
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(results, "Status pembayaran kamar berhasil diambil"))
}
