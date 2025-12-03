use once_cell::sync::Lazy;
use parking_lot::Mutex;
use rusqlite::{Connection, Result};
use std::path::PathBuf;

static DB_PATH: Lazy<Mutex<Option<PathBuf>>> = Lazy::new(|| Mutex::new(None));

pub fn set_db_path(path: PathBuf) {
    let mut db_path = DB_PATH.lock();
    *db_path = Some(path);
}

pub fn get_connection() -> Result<Connection> {
    let db_path = DB_PATH.lock();
    let path = db_path
        .as_ref()
        .expect("Database path not initialized")
        .clone();
    Connection::open(path)
}

pub fn init_database(app_data_dir: PathBuf) -> Result<()> {
    // Set database path
    let db_file = app_data_dir.join("kost_bahagia.db");
    
    // Create directory if not exists
    if let Some(parent) = db_file.parent() {
        std::fs::create_dir_all(parent).ok();
    }
    
    set_db_path(db_file);
    
    let conn = get_connection()?;
    
    // Create tables
    create_tables(&conn)?;
    
    // Seed initial data
    seed_initial_data(&conn)?;
    
    Ok(())
}

fn create_tables(conn: &Connection) -> Result<()> {
    // Users table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            nama TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            is_super_admin INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )",
        [],
    )?;
    
    // Roles table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS roles (
            id TEXT PRIMARY KEY,
            nama_role TEXT UNIQUE NOT NULL,
            description TEXT
        )",
        [],
    )?;
    
    // Kos table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS kos (
            id TEXT PRIMARY KEY,
            nama_kos TEXT NOT NULL,
            alamat TEXT,
            fasilitas TEXT,
            aturan TEXT,
            pemilik_id TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (pemilik_id) REFERENCES users(id)
        )",
        [],
    )?;
    
    // UserKos pivot table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS user_kos (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            kos_id TEXT NOT NULL,
            role_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (kos_id) REFERENCES kos(id),
            FOREIGN KEY (role_id) REFERENCES roles(id),
            UNIQUE(user_id, kos_id, role_id)
        )",
        [],
    )?;
    
    // Kamar table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS kamar (
            id TEXT PRIMARY KEY,
            kos_id TEXT NOT NULL,
            nomor_kamar TEXT NOT NULL,
            tipe TEXT,
            harga REAL NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'kosong',
            fasilitas TEXT,
            foto TEXT,
            tanggal_booking TEXT,
            nama_booking TEXT,
            kontak_booking TEXT,
            catatan_booking TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (kos_id) REFERENCES kos(id),
            UNIQUE(kos_id, nomor_kamar)
        )",
        [],
    )?;
    
    // Add booking columns if they don't exist (for migration)
    conn.execute_batch("
        ALTER TABLE kamar ADD COLUMN tanggal_booking TEXT;
        ALTER TABLE kamar ADD COLUMN nama_booking TEXT;
        ALTER TABLE kamar ADD COLUMN kontak_booking TEXT;
        ALTER TABLE kamar ADD COLUMN catatan_booking TEXT;
    ").ok(); // Ignore errors if columns already exist
    
    // Penghuni table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS penghuni (
            id TEXT PRIMARY KEY,
            kamar_id TEXT,
            nama TEXT NOT NULL,
            kontak TEXT,
            email TEXT,
            nik TEXT,
            tanggal_masuk TEXT,
            tanggal_keluar TEXT,
            deposit REAL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'aktif',
            catatan TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (kamar_id) REFERENCES kamar(id)
        )",
        [],
    )?;

    // Kontrak Penghuni table (relasi penghuni-kamar)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS kontrak_penghuni (
            id TEXT PRIMARY KEY,
            penghuni_id TEXT NOT NULL,
            kamar_id TEXT NOT NULL,
            tipe_kontrak TEXT NOT NULL DEFAULT 'aktif',
            tanggal_mulai TEXT NOT NULL,
            tanggal_selesai TEXT,
            deposit REAL DEFAULT 0,
            catatan TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (penghuni_id) REFERENCES penghuni(id),
            FOREIGN KEY (kamar_id) REFERENCES kamar(id)
        )",
        [],
    )?;

    // Add index for faster lookups
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_kontrak_penghuni_penghuni ON kontrak_penghuni(penghuni_id)",
        [],
    )?;
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_kontrak_penghuni_kamar ON kontrak_penghuni(kamar_id)",
        [],
    )?;
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_kontrak_penghuni_tipe ON kontrak_penghuni(tipe_kontrak)",
        [],
    )?;
    
    // Tagihan table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS tagihan (
            id TEXT PRIMARY KEY,
            penghuni_id TEXT NOT NULL,
            bulan INTEGER NOT NULL,
            tahun INTEGER NOT NULL,
            total REAL NOT NULL DEFAULT 0,
            rincian TEXT,
            status TEXT NOT NULL DEFAULT 'belum_ditagih',
            jatuh_tempo TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (penghuni_id) REFERENCES penghuni(id)
        )",
        [],
    )?;
    
    // Pembayaran table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS pembayaran (
            id TEXT PRIMARY KEY,
            tagihan_id TEXT NOT NULL,
            nominal REAL NOT NULL,
            tanggal_bayar TEXT NOT NULL,
            metode_bayar TEXT,
            bukti_bayar TEXT,
            status_verifikasi TEXT NOT NULL DEFAULT 'pending',
            verified_by TEXT,
            verified_at TEXT,
            catatan TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (tagihan_id) REFERENCES tagihan(id),
            FOREIGN KEY (verified_by) REFERENCES users(id)
        )",
        [],
    )?;
    
    // Pengeluaran table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS pengeluaran (
            id TEXT PRIMARY KEY,
            kos_id TEXT NOT NULL,
            kategori TEXT NOT NULL,
            nominal REAL NOT NULL,
            tanggal TEXT NOT NULL,
            catatan TEXT,
            bukti TEXT,
            created_by TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (kos_id) REFERENCES kos(id),
            FOREIGN KEY (created_by) REFERENCES users(id)
        )",
        [],
    )?;
    
    // Komplain table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS komplain (
            id TEXT PRIMARY KEY,
            penghuni_id TEXT,
            kamar_id TEXT NOT NULL,
            kategori TEXT NOT NULL,
            deskripsi TEXT NOT NULL,
            foto TEXT,
            status TEXT NOT NULL DEFAULT 'diterima',
            teknisi TEXT,
            biaya REAL DEFAULT 0,
            pengeluaran_id TEXT,
            resolved_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (penghuni_id) REFERENCES penghuni(id),
            FOREIGN KEY (kamar_id) REFERENCES kamar(id),
            FOREIGN KEY (pengeluaran_id) REFERENCES pengeluaran(id)
        )",
        [],
    )?;

    // Run migration for existing data
    migrate_penghuni_to_kontrak(conn)?;
    
    Ok(())
}

/// Migrate existing penghuni data to kontrak_penghuni table
fn migrate_penghuni_to_kontrak(conn: &Connection) -> Result<()> {
    use chrono::Utc;
    use uuid::Uuid;
    
    let now = Utc::now().to_rfc3339();
    
    // Check if migration already done by checking if any kontrak exists
    let kontrak_count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM kontrak_penghuni",
        [],
        |row| row.get(0)
    ).unwrap_or(0);
    
    if kontrak_count > 0 {
        // Migration already done
        return Ok(());
    }
    
    // Get all penghuni with kamar_id (currently assigned to a room)
    let mut stmt = conn.prepare(
        "SELECT id, kamar_id, tanggal_masuk, tanggal_keluar, deposit, status 
         FROM penghuni 
         WHERE kamar_id IS NOT NULL"
    )?;
    
    let penghuni_list: Vec<(String, String, Option<String>, Option<String>, f64, String)> = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
                row.get::<_, f64>(4)?,
                row.get::<_, String>(5)?,
            ))
        })?
        .filter_map(|r| r.ok())
        .collect();
    
    // Create kontrak for each penghuni
    for (penghuni_id, kamar_id, tanggal_masuk, tanggal_keluar, deposit, status) in penghuni_list {
        let kontrak_id = format!("kontrak_{}", Uuid::new_v4());
        
        // Determine kontrak type based on penghuni status
        let tipe_kontrak = match status.as_str() {
            "aktif" => "aktif",
            "keluar" => "selesai",
            _ => "aktif"
        };
        
        let tanggal_mulai = tanggal_masuk.unwrap_or_else(|| now.clone());
        
        conn.execute(
            "INSERT OR IGNORE INTO kontrak_penghuni 
             (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, tanggal_selesai, deposit, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            rusqlite::params![
                &kontrak_id,
                &penghuni_id,
                &kamar_id,
                tipe_kontrak,
                &tanggal_mulai,
                &tanggal_keluar,
                deposit,
                &now,
                &now,
            ],
        ).ok(); // Ignore errors for already migrated data
    }
    
    // Also handle kamar with booking status (from kamar.nama_booking etc)
    let mut booking_stmt = conn.prepare(
        "SELECT id, nama_booking, kontak_booking, tanggal_booking, catatan_booking 
         FROM kamar 
         WHERE status = 'booking' AND nama_booking IS NOT NULL"
    )?;
    
    let booking_list: Vec<(String, String, Option<String>, Option<String>, Option<String>)> = booking_stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
                row.get::<_, Option<String>>(4)?,
            ))
        })?
        .filter_map(|r| r.ok())
        .collect();
    
    // Create penghuni + kontrak for each booking that doesn't have penghuni yet
    for (kamar_id, nama_booking, kontak_booking, tanggal_booking, catatan_booking) in booking_list {
        // Check if there's already a penghuni with this booking info
        let existing_kontrak: i64 = conn.query_row(
            "SELECT COUNT(*) FROM kontrak_penghuni WHERE kamar_id = ?1 AND tipe_kontrak = 'booking'",
            [&kamar_id],
            |row| row.get(0)
        ).unwrap_or(0);
        
        if existing_kontrak > 0 {
            continue;
        }
        
        // Create new penghuni from booking data
        let penghuni_id = format!("penghuni_{}", Uuid::new_v4());
        conn.execute(
            "INSERT INTO penghuni (id, nama, kontak, status, catatan, created_at, updated_at)
             VALUES (?1, ?2, ?3, 'booking', ?4, ?5, ?6)",
            rusqlite::params![
                &penghuni_id,
                &nama_booking,
                &kontak_booking,
                &catatan_booking,
                &now,
                &now,
            ],
        ).ok();
        
        // Create kontrak booking
        let kontrak_id = format!("kontrak_{}", Uuid::new_v4());
        let tanggal_mulai = tanggal_booking.unwrap_or_else(|| now.clone());
        
        conn.execute(
            "INSERT INTO kontrak_penghuni 
             (id, penghuni_id, kamar_id, tipe_kontrak, tanggal_mulai, created_at, updated_at)
             VALUES (?1, ?2, ?3, 'booking', ?4, ?5, ?6)",
            rusqlite::params![
                &kontrak_id,
                &penghuni_id,
                &kamar_id,
                &tanggal_mulai,
                &now,
                &now,
            ],
        ).ok();
    }
    
    Ok(())
}

fn seed_initial_data(conn: &Connection) -> Result<()> {
    use chrono::Utc;
    
    let now = Utc::now().to_rfc3339();
    
    // Seed roles
    let roles = vec![
        ("role_super_admin", "SUPER_ADMIN", "Administrator sistem dengan akses penuh"),
        ("role_admin_kos", "ADMIN_KOS", "Admin yang mengelola operasional kos"),
        ("role_pemilik", "PEMILIK", "Pemilik kos dengan akses read-only"),
    ];
    
    for (id, nama, desc) in roles {
        conn.execute(
            "INSERT OR IGNORE INTO roles (id, nama_role, description) VALUES (?1, ?2, ?3)",
            [id, nama, desc],
        )?;
    }
    
    // Check if super admin exists
    let admin_exists: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM users WHERE is_super_admin = 1)",
        [],
        |row| row.get(0),
    )?;
    
    if !admin_exists {
        // Create default super admin
        // Password: admin123 (hashed with bcrypt)
        let hashed_password = bcrypt::hash("admin123", bcrypt::DEFAULT_COST)
            .unwrap_or_else(|_| String::from("$2b$12$defaulthash"));
        
        conn.execute(
            "INSERT INTO users (id, nama, email, password, is_super_admin, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6)",
            [
                "user_super_admin",
                "Super Admin",
                "admin@kostbahagia.com",
                &hashed_password,
                &now,
                &now,
            ],
        )?;
    }
    
    // Check if dummy data already exists
    let kos_exists: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM kos WHERE id = 'kos_dummy_1')",
        [],
        |row| row.get(0),
    )?;
    
    if !kos_exists {
        seed_dummy_data(conn, &now)?;
    }
    
    Ok(())
}

fn seed_dummy_data(conn: &Connection, now: &str) -> Result<()> {
    let hashed_password = bcrypt::hash("password123", bcrypt::DEFAULT_COST)
        .unwrap_or_else(|_| String::from("$2b$12$defaulthash"));
    
    // ==================== DUMMY USERS ====================
    let users = vec![
        ("user_pemilik_1", "Budi Santoso", "budi@email.com", false),
        ("user_pemilik_2", "Siti Rahayu", "siti@email.com", false),
        ("user_admin_1", "Ahmad Wijaya", "ahmad@email.com", false),
        ("user_admin_2", "Dewi Lestari", "dewi@email.com", false),
        ("user_admin_3", "Rudi Hartono", "rudi@email.com", false),
    ];
    
    for (id, nama, email, is_super_admin) in users {
        conn.execute(
            "INSERT OR IGNORE INTO users (id, nama, email, password, is_super_admin, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            rusqlite::params![id, nama, email, &hashed_password, is_super_admin, now, now],
        )?;
    }
    
    // ==================== DUMMY KOS ====================
    let kos_data = vec![
        (
            "kos_dummy_1",
            "Kos Mawar Indah",
            "Jl. Mawar No. 15, Kelurahan Sukamaju, Kec. Cilandak, Jakarta Selatan",
            "WiFi 100Mbps, Parkir Motor, Dapur Bersama, Laundry, CCTV 24 Jam",
            "Jam malam maksimal pukul 23:00. Tamu lawan jenis tidak boleh masuk kamar. Tidak boleh membawa hewan peliharaan.",
            Some("user_pemilik_1"),
        ),
        (
            "kos_dummy_2",
            "Kos Melati Residence",
            "Jl. Melati Raya No. 28, Kel. Cipete, Kec. Cilandak, Jakarta Selatan",
            "WiFi, AC Setiap Kamar, Parkir Mobil & Motor, Security 24 Jam, Kolam Renang",
            "Khusus karyawan/mahasiswa. Deposit 1 bulan. Pembayaran paling lambat tanggal 5 setiap bulan.",
            Some("user_pemilik_1"),
        ),
        (
            "kos_dummy_3",
            "Griya Kos Sejahtera",
            "Jl. Anggrek Blok C No. 7, Perumahan Harmoni, Depok",
            "WiFi, Kamar Mandi Dalam, Kasur & Lemari, Dapur Bersama, Parkir Luas",
            "Bebas jam malam. Boleh masak. Listrik token masing-masing. Bayar bulanan di muka.",
            Some("user_pemilik_2"),
        ),
        (
            "kos_dummy_4",
            "Kos Cendana Premium",
            "Jl. Cendana Asri No. 45, Kel. Fatmawati, Kec. Cilandak, Jakarta Selatan",
            "WiFi Fiber 200Mbps, Full AC, Smart TV, Kolam Renang, Gym, Rooftop Garden",
            "Kos eksklusif. Deposit 2 bulan. Tidak boleh memasak di kamar. Laundry include 10kg/bulan.",
            Some("user_pemilik_2"),
        ),
        (
            "kos_dummy_5",
            "Pondok Bahagia",
            "Jl. Kenanga No. 12, Beji, Depok, Jawa Barat",
            "WiFi, Parkir Motor, Dapur Bersama, Jemuran",
            "Kos sederhana dan nyaman. Cocok untuk mahasiswa. Listrik dan air include.",
            None,
        ),
    ];
    
    for (id, nama, alamat, fasilitas, aturan, pemilik_id) in &kos_data {
        conn.execute(
            "INSERT OR IGNORE INTO kos (id, nama_kos, alamat, fasilitas, aturan, pemilik_id, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            rusqlite::params![id, nama, alamat, fasilitas, aturan, pemilik_id, now, now],
        )?;
    }
    
    // ==================== ASSIGN ADMIN & PEMILIK TO KOS ====================
    let user_kos_assignments = vec![
        // Kos Mawar Indah
        ("uk_1", "user_admin_1", "kos_dummy_1", "role_admin_kos"),
        ("uk_2", "user_pemilik_1", "kos_dummy_1", "role_pemilik"),
        // Kos Melati Residence  
        ("uk_3", "user_admin_1", "kos_dummy_2", "role_admin_kos"),
        ("uk_4", "user_pemilik_1", "kos_dummy_2", "role_pemilik"),
        // Griya Kos Sejahtera
        ("uk_5", "user_admin_2", "kos_dummy_3", "role_admin_kos"),
        ("uk_6", "user_pemilik_2", "kos_dummy_3", "role_pemilik"),
        // Kos Cendana Premium
        ("uk_7", "user_admin_3", "kos_dummy_4", "role_admin_kos"),
        ("uk_8", "user_pemilik_2", "kos_dummy_4", "role_pemilik"),
        // Pondok Bahagia
        ("uk_9", "user_admin_2", "kos_dummy_5", "role_admin_kos"),
    ];
    
    for (id, user_id, kos_id, role_id) in user_kos_assignments {
        conn.execute(
            "INSERT OR IGNORE INTO user_kos (id, user_id, kos_id, role_id, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![id, user_id, kos_id, role_id, now],
        )?;
    }
    
    // ==================== DUMMY KAMAR ====================
    // Kos Mawar Indah - 10 kamar
    let kamar_mawar = vec![
        ("kamar_m1", "kos_dummy_1", "A1", "Single", 1500000.0, "kosong", "AC, Kasur Single, Lemari, Meja Belajar"),
        ("kamar_m2", "kos_dummy_1", "A2", "Single", 1500000.0, "terisi", "AC, Kasur Single, Lemari, Meja Belajar"),
        ("kamar_m3", "kos_dummy_1", "A3", "Single", 1500000.0, "terisi", "AC, Kasur Single, Lemari, Meja Belajar"),
        ("kamar_m4", "kos_dummy_1", "B1", "Double", 2000000.0, "kosong", "AC, Kasur Double, Lemari 2 Pintu, Meja Belajar, TV"),
        ("kamar_m5", "kos_dummy_1", "B2", "Double", 2000000.0, "terisi", "AC, Kasur Double, Lemari 2 Pintu, Meja Belajar, TV"),
        ("kamar_m6", "kos_dummy_1", "B3", "Double", 2000000.0, "maintenance", "AC, Kasur Double, Lemari 2 Pintu, Meja Belajar, TV"),
        ("kamar_m7", "kos_dummy_1", "C1", "VIP", 2500000.0, "kosong", "AC, Kasur Queen, Kamar Mandi Dalam, TV, Kulkas Mini"),
        ("kamar_m8", "kos_dummy_1", "C2", "VIP", 2500000.0, "terisi", "AC, Kasur Queen, Kamar Mandi Dalam, TV, Kulkas Mini"),
        ("kamar_m9", "kos_dummy_1", "C3", "VIP", 2500000.0, "booking", "AC, Kasur Queen, Kamar Mandi Dalam, TV, Kulkas Mini"),
        ("kamar_m10", "kos_dummy_1", "C4", "VIP", 2500000.0, "kosong", "AC, Kasur Queen, Kamar Mandi Dalam, TV, Kulkas Mini"),
    ];
    
    // Kos Melati Residence - 8 kamar
    let kamar_melati = vec![
        ("kamar_ml1", "kos_dummy_2", "101", "Standard", 1800000.0, "terisi", "AC, Kasur Single, Lemari, Kamar Mandi Dalam"),
        ("kamar_ml2", "kos_dummy_2", "102", "Standard", 1800000.0, "terisi", "AC, Kasur Single, Lemari, Kamar Mandi Dalam"),
        ("kamar_ml3", "kos_dummy_2", "103", "Standard", 1800000.0, "kosong", "AC, Kasur Single, Lemari, Kamar Mandi Dalam"),
        ("kamar_ml4", "kos_dummy_2", "201", "Deluxe", 2300000.0, "terisi", "AC, Kasur Double, Lemari, Kamar Mandi Dalam, TV, Balkon"),
        ("kamar_ml5", "kos_dummy_2", "202", "Deluxe", 2300000.0, "kosong", "AC, Kasur Double, Lemari, Kamar Mandi Dalam, TV, Balkon"),
        ("kamar_ml6", "kos_dummy_2", "203", "Deluxe", 2300000.0, "terisi", "AC, Kasur Double, Lemari, Kamar Mandi Dalam, TV, Balkon"),
        ("kamar_ml7", "kos_dummy_2", "301", "VIP", 3000000.0, "kosong", "AC, Kasur King, Lemari Walk-in, Kamar Mandi Dalam, TV 42 inch, Balkon"),
        ("kamar_ml8", "kos_dummy_2", "302", "VIP", 3000000.0, "terisi", "AC, Kasur King, Lemari Walk-in, Kamar Mandi Dalam, TV 42 inch, Balkon"),
    ];
    
    // Griya Kos Sejahtera - 12 kamar
    let kamar_griya = vec![
        ("kamar_g1", "kos_dummy_3", "1A", "Standard", 900000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_g2", "kos_dummy_3", "1B", "Standard", 900000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_g3", "kos_dummy_3", "1C", "Standard", 900000.0, "kosong", "Kasur, Lemari, Kipas Angin"),
        ("kamar_g4", "kos_dummy_3", "1D", "Standard", 900000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_g5", "kos_dummy_3", "2A", "Standard", 1000000.0, "kosong", "Kasur, Lemari, AC"),
        ("kamar_g6", "kos_dummy_3", "2B", "Standard", 1000000.0, "terisi", "Kasur, Lemari, AC"),
        ("kamar_g7", "kos_dummy_3", "2C", "Standard", 1000000.0, "terisi", "Kasur, Lemari, AC"),
        ("kamar_g8", "kos_dummy_3", "2D", "Standard", 1000000.0, "maintenance", "Kasur, Lemari, AC"),
        ("kamar_g9", "kos_dummy_3", "3A", "Double", 1200000.0, "kosong", "Kasur Double, Lemari, AC, Kamar Mandi Dalam"),
        ("kamar_g10", "kos_dummy_3", "3B", "Double", 1200000.0, "terisi", "Kasur Double, Lemari, AC, Kamar Mandi Dalam"),
        ("kamar_g11", "kos_dummy_3", "3C", "Double", 1200000.0, "kosong", "Kasur Double, Lemari, AC, Kamar Mandi Dalam"),
        ("kamar_g12", "kos_dummy_3", "3D", "Double", 1200000.0, "booking", "Kasur Double, Lemari, AC, Kamar Mandi Dalam"),
    ];
    
    // Kos Cendana Premium - 6 kamar (exclusive)
    let kamar_cendana = vec![
        ("kamar_c1", "kos_dummy_4", "Suite 1", "VIP", 4500000.0, "terisi", "Full AC, Kasur King, Kamar Mandi Dalam (Shower + Bathtub), Smart TV 55 inch, Kulkas, Microwave"),
        ("kamar_c2", "kos_dummy_4", "Suite 2", "VIP", 4500000.0, "kosong", "Full AC, Kasur King, Kamar Mandi Dalam (Shower + Bathtub), Smart TV 55 inch, Kulkas, Microwave"),
        ("kamar_c3", "kos_dummy_4", "Suite 3", "VIP", 4500000.0, "terisi", "Full AC, Kasur King, Kamar Mandi Dalam (Shower + Bathtub), Smart TV 55 inch, Kulkas, Microwave"),
        ("kamar_c4", "kos_dummy_4", "Penthouse A", "VIP", 6000000.0, "terisi", "Full AC, Kasur Super King, Kamar Mandi Mewah, Smart TV 65 inch, Kulkas 2 Pintu, Dapur Kecil, Balkon View"),
        ("kamar_c5", "kos_dummy_4", "Penthouse B", "VIP", 6000000.0, "kosong", "Full AC, Kasur Super King, Kamar Mandi Mewah, Smart TV 65 inch, Kulkas 2 Pintu, Dapur Kecil, Balkon View"),
        ("kamar_c6", "kos_dummy_4", "Penthouse C", "VIP", 6000000.0, "booking", "Full AC, Kasur Super King, Kamar Mandi Mewah, Smart TV 65 inch, Kulkas 2 Pintu, Dapur Kecil, Balkon View"),
    ];
    
    // Pondok Bahagia - 8 kamar (budget)
    let kamar_pondok = vec![
        ("kamar_p1", "kos_dummy_5", "K1", "Standard", 650000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_p2", "kos_dummy_5", "K2", "Standard", 650000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_p3", "kos_dummy_5", "K3", "Standard", 650000.0, "kosong", "Kasur, Lemari, Kipas Angin"),
        ("kamar_p4", "kos_dummy_5", "K4", "Standard", 650000.0, "terisi", "Kasur, Lemari, Kipas Angin"),
        ("kamar_p5", "kos_dummy_5", "K5", "Standard", 700000.0, "kosong", "Kasur, Lemari, Kipas Angin, Meja"),
        ("kamar_p6", "kos_dummy_5", "K6", "Standard", 700000.0, "maintenance", "Kasur, Lemari, Kipas Angin, Meja"),
        ("kamar_p7", "kos_dummy_5", "K7", "Standard", 700000.0, "terisi", "Kasur, Lemari, Kipas Angin, Meja"),
        ("kamar_p8", "kos_dummy_5", "K8", "Standard", 700000.0, "kosong", "Kasur, Lemari, Kipas Angin, Meja"),
    ];
    
    // Insert all kamar
    let all_kamar: Vec<_> = [kamar_mawar, kamar_melati, kamar_griya, kamar_cendana, kamar_pondok].concat();
    
    for (id, kos_id, nomor, tipe, harga, status, fasilitas) in all_kamar {
        conn.execute(
            "INSERT OR IGNORE INTO kamar (id, kos_id, nomor_kamar, tipe, harga, status, fasilitas, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            rusqlite::params![id, kos_id, nomor, tipe, harga, status, fasilitas, now, now],
        )?;
    }
    
    // ==================== DUMMY PENGHUNI ====================
    let penghuni_data = vec![
        // Kos Mawar Indah - penghuni (kamar terisi: m2, m3, m5, m8)
        ("penghuni_1", Some("kamar_m2"), "Andi Pratama", "081234567891", "andi.pratama@email.com", "3201234567890001", "2024-06-15", 1500000.0, "Mahasiswa S1 UI"),
        ("penghuni_2", Some("kamar_m3"), "Budi Setiawan", "081234567892", "budi.s@email.com", "3201234567890002", "2024-07-01", 1500000.0, "Karyawan swasta"),
        ("penghuni_3", Some("kamar_m5"), "Clara Dewi", "081234567893", "clara.dewi@email.com", "3201234567890003", "2024-05-20", 2000000.0, "Fresh graduate"),
        ("penghuni_4", Some("kamar_m8"), "Diana Kusuma", "081234567894", "diana.k@email.com", "3201234567890004", "2024-08-01", 2500000.0, "Dokter muda"),
        
        // Kos Melati Residence - penghuni (kamar terisi: ml1, ml2, ml4, ml6, ml8)
        ("penghuni_5", Some("kamar_ml1"), "Eka Putri", "081234567895", "eka.putri@email.com", "3201234567890005", "2024-03-10", 1800000.0, "Pegawai bank"),
        ("penghuni_6", Some("kamar_ml2"), "Fajar Ramadhan", "081234567896", "fajar.r@email.com", "3201234567890006", "2024-04-15", 1800000.0, "Desainer grafis"),
        ("penghuni_7", Some("kamar_ml4"), "Gita Nirmala", "081234567897", "gita.n@email.com", "3201234567890007", "2024-02-01", 2300000.0, "Manager marketing"),
        ("penghuni_8", Some("kamar_ml6"), "Hendra Wijaya", "081234567898", "hendra.w@email.com", "3201234567890008", "2024-06-01", 2300000.0, "Software engineer"),
        ("penghuni_9", Some("kamar_ml8"), "Indah Permata", "081234567899", "indah.p@email.com", "3201234567890009", "2024-01-15", 3000000.0, "Business analyst"),
        
        // Griya Kos Sejahtera - penghuni (kamar terisi: g1, g2, g4, g6, g7, g10)
        ("penghuni_10", Some("kamar_g1"), "Joko Susilo", "081234567810", "joko.s@email.com", "3201234567890010", "2024-05-01", 900000.0, "Mahasiswa"),
        ("penghuni_11", Some("kamar_g2"), "Kartika Sari", "081234567811", "kartika.s@email.com", "3201234567890011", "2024-06-10", 900000.0, "Mahasiswi S1"),
        ("penghuni_12", Some("kamar_g4"), "Lukman Hakim", "081234567812", "lukman.h@email.com", "3201234567890012", "2024-04-01", 900000.0, "Pekerja lepas"),
        ("penghuni_13", Some("kamar_g6"), "Maya Anggraeni", "081234567813", "maya.a@email.com", "3201234567890013", "2024-07-15", 1000000.0, "Staff administrasi"),
        ("penghuni_14", Some("kamar_g7"), "Nanda Putra", "081234567814", "nanda.p@email.com", "3201234567890014", "2024-03-20", 1000000.0, "Teknisi IT"),
        ("penghuni_15", Some("kamar_g10"), "Oscar Darmawan", "081234567815", "oscar.d@email.com", "3201234567890015", "2024-08-05", 1200000.0, "Dosen muda"),
        
        // Kos Cendana Premium - penghuni (kamar terisi: c1, c3, c4)
        ("penghuni_16", Some("kamar_c1"), "Patricia Huang", "081234567816", "patricia.h@email.com", "3201234567890016", "2024-01-10", 4500000.0, "CEO startup"),
        ("penghuni_17", Some("kamar_c3"), "Qori Ananda", "081234567817", "qori.a@email.com", "3201234567890017", "2024-02-20", 4500000.0, "Senior consultant"),
        ("penghuni_18", Some("kamar_c4"), "Rizky Maulana", "081234567818", "rizky.m@email.com", "3201234567890018", "2024-03-15", 6000000.0, "Investment banker"),
        
        // Pondok Bahagia - penghuni (kamar terisi: p1, p2, p4, p7)
        ("penghuni_19", Some("kamar_p1"), "Sinta Dewi", "081234567819", "sinta.d@email.com", "3201234567890019", "2024-05-05", 650000.0, "Mahasiswi semester 6"),
        ("penghuni_20", Some("kamar_p2"), "Tono Sumarno", "081234567820", "tono.s@email.com", "3201234567890020", "2024-06-20", 650000.0, "Mahasiswa semester 4"),
        ("penghuni_21", Some("kamar_p4"), "Umi Kulsum", "081234567821", "umi.k@email.com", "3201234567890021", "2024-04-10", 650000.0, "Mahasiswi semester 8"),
        ("penghuni_22", Some("kamar_p7"), "Vino Bastian", "081234567822", "vino.b@email.com", "3201234567890022", "2024-07-25", 700000.0, "Mahasiswa semester 2"),
        
        // ==================== PENGHUNI BELUM ASSIGN KAMAR ====================
        // Calon penghuni baru yang sedang proses/waiting list
        ("penghuni_23", None, "Wulan Sari", "081234567823", "wulan.s@email.com", "3201234567890023", "", 0.0, "Calon penghuni baru, minat kamar VIP"),
        ("penghuni_24", None, "Xander Tan", "081234567824", "xander.t@email.com", "3201234567890024", "", 0.0, "Menunggu kamar kosong di Melati"),
        ("penghuni_25", None, "Yuni Astuti", "081234567825", "yuni.a@email.com", "3201234567890025", "", 0.0, "Survey dulu, minat Griya"),
        ("penghuni_26", None, "Zainal Abidin", "081234567826", "zainal.a@email.com", "3201234567890026", "", 0.0, "Mahasiswa baru, butuh kos murah"),
        ("penghuni_27", None, "Amelia Putri", "081234567827", "amelia.p@email.com", "3201234567890027", "", 0.0, "Pindahan dari luar kota"),
        ("penghuni_28", None, "Bambang Irawan", "081234567828", "bambang.i@email.com", "3201234567890028", "", 0.0, "Karyawan baru di daerah Cilandak"),
        ("penghuni_29", None, "Citra Lestari", "081234567829", "citra.l@email.com", "3201234567890029", "", 0.0, "Cari kos dekat kantor"),
        ("penghuni_30", None, "Dedi Mulyadi", "081234567830", "dedi.m@email.com", "3201234567890030", "", 0.0, "Mahasiswa S2"),
        ("penghuni_31", None, "Endah Rahayu", "081234567831", "endah.r@email.com", "3201234567890031", "", 0.0, "Fresh graduate cari kos"),
        ("penghuni_32", None, "Firman Hidayat", "081234567832", "firman.h@email.com", "3201234567890032", "", 0.0, "Pekerja remote"),
        ("penghuni_33", None, "Galih Pratama", "081234567833", "galih.p@email.com", "3201234567890033", "", 0.0, "Freelancer"),
        ("penghuni_34", None, "Hesti Wulandari", "081234567834", "hesti.w@email.com", "3201234567890034", "", 0.0, "Guru honorer"),
        ("penghuni_35", None, "Irfan Hakim", "081234567835", "irfan.h@email.com", "3201234567890035", "", 0.0, "Karyawan startup"),
        ("penghuni_36", None, "Julia Anggraeni", "081234567836", "julia.a@email.com", "3201234567890036", "", 0.0, "Content creator"),
        ("penghuni_37", None, "Kevin Wijaya", "081234567837", "kevin.w@email.com", "3201234567890037", "", 0.0, "Mahasiswa kedokteran"),
        ("penghuni_38", None, "Lina Marlina", "081234567838", "lina.m@email.com", "3201234567890038", "", 0.0, "Perawat rumah sakit"),
        ("penghuni_39", None, "Mario Teguh", "081234567839", "mario.t@email.com", "3201234567890039", "", 0.0, "Sales representative"),
        ("penghuni_40", None, "Nina Septiani", "081234567840", "nina.s@email.com", "3201234567890040", "", 0.0, "Akuntan junior"),
        ("penghuni_41", None, "Oki Setiawan", "081234567841", "oki.s@email.com", "3201234567890041", "", 0.0, "Teknisi mesin"),
        ("penghuni_42", None, "Putri Handayani", "081234567842", "putri.h@email.com", "3201234567890042", "", 0.0, "Mahasiswi hukum"),
        ("penghuni_43", None, "Rahmat Hidayat", "081234567843", "rahmat.h@email.com", "3201234567890043", "", 0.0, "Driver ojol"),
        ("penghuni_44", None, "Sari Dewi", "081234567844", "sari.d@email.com", "3201234567890044", "", 0.0, "Barista cafe"),
        ("penghuni_45", None, "Teguh Prabowo", "081234567845", "teguh.p@email.com", "3201234567890045", "", 0.0, "Security kantor"),
        ("penghuni_46", None, "Ulfah Nur", "081234567846", "ulfah.n@email.com", "3201234567890046", "", 0.0, "Admin online shop"),
        ("penghuni_47", None, "Vera Andriani", "081234567847", "vera.a@email.com", "3201234567890047", "", 0.0, "HRD staff"),
        ("penghuni_48", None, "Wahyu Nugroho", "081234567848", "wahyu.n@email.com", "3201234567890048", "", 0.0, "Kurir ekspedisi"),
        ("penghuni_49", None, "Yanto Susanto", "081234567849", "yanto.s@email.com", "3201234567890049", "", 0.0, "Tukang service AC"),
        ("penghuni_50", None, "Zaskia Adya", "081234567850", "zaskia.a@email.com", "3201234567890050", "", 0.0, "Fotografer wedding"),
        
        // Tambahan penghuni untuk variasi profesi
        ("penghuni_51", None, "Agung Setiabudi", "081234567851", "agung.s@email.com", "3201234567890051", "", 0.0, "Arsitek junior"),
        ("penghuni_52", None, "Bella Safitri", "081234567852", "bella.s@email.com", "3201234567890052", "", 0.0, "Fashion designer"),
        ("penghuni_53", None, "Chandra Kusuma", "081234567853", "chandra.k@email.com", "3201234567890053", "", 0.0, "Data analyst"),
        ("penghuni_54", None, "Dian Permata", "081234567854", "dian.p@email.com", "3201234567890054", "", 0.0, "UI/UX designer"),
        ("penghuni_55", None, "Erik Kurniawan", "081234567855", "erik.k@email.com", "3201234567890055", "", 0.0, "Mobile developer"),
        ("penghuni_56", None, "Fanny Oktavia", "081234567856", "fanny.o@email.com", "3201234567890056", "", 0.0, "Digital marketer"),
        ("penghuni_57", None, "Gilang Ramadhan", "081234567857", "gilang.r@email.com", "3201234567890057", "", 0.0, "Video editor"),
        ("penghuni_58", None, "Helena Tan", "081234567858", "helena.t@email.com", "3201234567890058", "", 0.0, "Copywriter"),
        ("penghuni_59", None, "Ivan Gunawan", "081234567859", "ivan.g@email.com", "3201234567890059", "", 0.0, "Animator"),
        ("penghuni_60", None, "Jessica Tanoto", "081234567860", "jessica.t@email.com", "3201234567890060", "", 0.0, "Product manager"),
        ("penghuni_61", None, "Krisna Mahendra", "081234567861", "krisna.m@email.com", "3201234567890061", "", 0.0, "Backend developer"),
        ("penghuni_62", None, "Laura Basuki", "081234567862", "laura.b@email.com", "3201234567890062", "", 0.0, "Makeup artist"),
        ("penghuni_63", None, "Michael Santoso", "081234567863", "michael.s@email.com", "3201234567890063", "", 0.0, "Financial advisor"),
        ("penghuni_64", None, "Nabila Syakieb", "081234567864", "nabila.s@email.com", "3201234567890064", "", 0.0, "Event organizer"),
        ("penghuni_65", None, "Oliver Wijaya", "081234567865", "oliver.w@email.com", "3201234567890065", "", 0.0, "Music producer"),
        ("penghuni_66", None, "Priska Dewi", "081234567866", "priska.d@email.com", "3201234567890066", "", 0.0, "Yoga instructor"),
        ("penghuni_67", None, "Qiana Putri", "081234567867", "qiana.p@email.com", "3201234567890067", "", 0.0, "Personal trainer"),
        ("penghuni_68", None, "Reza Rahadian", "081234567868", "reza.r@email.com", "3201234567890068", "", 0.0, "Voice actor"),
        ("penghuni_69", None, "Sandra Dewi", "081234567869", "sandra.d@email.com", "3201234567890069", "", 0.0, "Public relations"),
        ("penghuni_70", None, "Tara Basro", "081234567870", "tara.b@email.com", "3201234567890070", "", 0.0, "Journalist"),
    ];
    
    for (id, kamar_id, nama, kontak, email, nik, tanggal_masuk, deposit, catatan) in penghuni_data {
        let tgl_masuk = if tanggal_masuk.is_empty() { None } else { Some(tanggal_masuk) };
        conn.execute(
            "INSERT OR IGNORE INTO penghuni (id, kamar_id, nama, kontak, email, nik, tanggal_masuk, deposit, status, catatan, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'aktif', ?9, ?10, ?11)",
            rusqlite::params![id, kamar_id, nama, kontak, email, nik, tgl_masuk, deposit, catatan, now, now],
        )?;
    }
    
    Ok(())
}
