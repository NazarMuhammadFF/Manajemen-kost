mod commands;
mod database;
mod models;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Get app data directory for database
            let app_data_dir = app.path().app_data_dir()
                .expect("Failed to get app data directory");
            
            // Initialize database
            database::init_database(app_data_dir)
                .expect("Failed to initialize database");
            
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Auth commands
            commands::login,
            commands::get_all_users,
            commands::create_user,
            commands::update_user,
            commands::delete_user,
            commands::get_all_roles,
            commands::assign_user_to_kos,
            commands::remove_user_from_kos,
            commands::get_user_roles,
            // Kos commands
            commands::get_all_kos,
            commands::get_kos_by_id,
            commands::get_kos_by_user,
            commands::create_kos,
            commands::update_kos,
            commands::delete_kos,
            commands::get_kos_admins,
            // Kamar commands
            commands::get_kamar_by_kos,
            commands::get_kamar_by_id,
            commands::create_kamar,
            commands::update_kamar,
            commands::delete_kamar,
            commands::get_kamar_stats,
            // Penghuni commands
            commands::get_all_penghuni,
            commands::get_penghuni_by_kos,
            commands::get_penghuni_by_kamar,
            commands::get_penghuni_by_id,
            commands::create_penghuni,
            commands::update_penghuni,
            commands::delete_penghuni,
            // Kontrak commands
            commands::get_kontrak_by_penghuni,
            commands::get_kontrak_by_kamar,
            commands::get_kontrak_by_id,
            commands::assign_penghuni_to_kamar,
            commands::checkin_penghuni,
            commands::checkout_penghuni,
            commands::batalkan_booking,
            commands::pindah_kamar,
            commands::get_available_penghuni,
            // Tagihan/Payment commands
            commands::get_payment_status_by_kos,
            // Seed commands
            commands::seed_penghuni_data,
            commands::clear_penghuni_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
