use crate::database::get_connection;
use crate::models::*;
use chrono::Utc;
use uuid::Uuid;

#[tauri::command]
pub fn login(request: LoginRequest) -> Result<ApiResponse<LoginResponse>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Find user by email
    let user_result: Result<User, _> = conn.query_row(
        "SELECT id, nama, email, password, is_super_admin, created_at, updated_at 
         FROM users WHERE email = ?1",
        [&request.email],
        |row| {
            Ok(User {
                id: row.get(0)?,
                nama: row.get(1)?,
                email: row.get(2)?,
                password: row.get(3)?,
                is_super_admin: row.get::<_, i32>(4)? == 1,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        },
    );
    
    match user_result {
        Ok(user) => {
            // Verify password
            let password_valid = bcrypt::verify(&request.password, &user.password)
                .unwrap_or(false);
            
            if !password_valid {
                return Ok(ApiResponse::error("Password salah"));
            }
            
            // Get user roles
            let mut stmt = conn.prepare(
                "SELECT uk.id, uk.user_id, uk.kos_id, k.nama_kos, uk.role_id, r.nama_role
                 FROM user_kos uk
                 JOIN kos k ON uk.kos_id = k.id
                 JOIN roles r ON uk.role_id = r.id
                 WHERE uk.user_id = ?1"
            ).map_err(|e| e.to_string())?;
            
            let roles: Vec<UserKosWithRole> = stmt.query_map([&user.id], |row| {
                Ok(UserKosWithRole {
                    id: row.get(0)?,
                    user_id: row.get(1)?,
                    kos_id: row.get(2)?,
                    kos_nama: row.get(3)?,
                    role_id: row.get(4)?,
                    role_nama: row.get(5)?,
                })
            })
            .map_err(|e| e.to_string())?
            .filter_map(|r| r.ok())
            .collect();
            
            // Return user without password
            let mut safe_user = user;
            safe_user.password = String::new();
            
            Ok(ApiResponse::success(
                LoginResponse { user: safe_user, roles },
                "Login berhasil"
            ))
        }
        Err(_) => Ok(ApiResponse::error("Email tidak ditemukan")),
    }
}

#[tauri::command]
pub fn get_all_users() -> Result<ApiResponse<Vec<User>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, nama, email, password, is_super_admin, created_at, updated_at FROM users"
    ).map_err(|e| e.to_string())?;
    
    let users: Vec<User> = stmt.query_map([], |row| {
        Ok(User {
            id: row.get(0)?,
            nama: row.get(1)?,
            email: row.get(2)?,
            password: String::new(), // Don't expose password
            is_super_admin: row.get::<_, i32>(4)? == 1,
            created_at: row.get(5)?,
            updated_at: row.get(6)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(users, "Data user berhasil diambil"))
}

#[tauri::command]
pub fn create_user(request: CreateUserRequest) -> Result<ApiResponse<User>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = format!("user_{}", Uuid::new_v4());
    
    // Hash password
    let hashed_password = bcrypt::hash(&request.password, bcrypt::DEFAULT_COST)
        .map_err(|e| e.to_string())?;
    
    let is_super_admin = request.is_super_admin.unwrap_or(false);
    
    conn.execute(
        "INSERT INTO users (id, nama, email, password, is_super_admin, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        (
            &id,
            &request.nama,
            &request.email,
            &hashed_password,
            if is_super_admin { 1 } else { 0 },
            &now,
            &now,
        ),
    ).map_err(|e| e.to_string())?;
    
    let user = User {
        id,
        nama: request.nama,
        email: request.email,
        password: String::new(),
        is_super_admin,
        created_at: now.clone(),
        updated_at: now,
    };
    
    Ok(ApiResponse::success(user, "User berhasil dibuat"))
}

#[tauri::command]
pub fn update_user(id: String, request: UpdateUserRequest) -> Result<ApiResponse<User>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    
    // Build update query dynamically
    let mut updates = vec!["updated_at = ?1".to_string()];
    let mut param_index = 2;
    
    if request.nama.is_some() {
        updates.push(format!("nama = ?{}", param_index));
        param_index += 1;
    }
    if request.email.is_some() {
        updates.push(format!("email = ?{}", param_index));
        param_index += 1;
    }
    if request.password.is_some() {
        updates.push(format!("password = ?{}", param_index));
    }
    
    let query = format!(
        "UPDATE users SET {} WHERE id = ?{}",
        updates.join(", "),
        param_index
    );
    
    // Execute with dynamic params
    let mut params: Vec<String> = vec![now.clone()];
    if let Some(nama) = &request.nama {
        params.push(nama.clone());
    }
    if let Some(email) = &request.email {
        params.push(email.clone());
    }
    if let Some(password) = &request.password {
        let hashed = bcrypt::hash(password, bcrypt::DEFAULT_COST)
            .map_err(|e| e.to_string())?;
        params.push(hashed);
    }
    params.push(id.clone());
    
    let params_ref: Vec<&dyn rusqlite::ToSql> = params.iter()
        .map(|p| p as &dyn rusqlite::ToSql)
        .collect();
    
    conn.execute(&query, params_ref.as_slice())
        .map_err(|e| e.to_string())?;
    
    // Fetch updated user
    let user: User = conn.query_row(
        "SELECT id, nama, email, password, is_super_admin, created_at, updated_at 
         FROM users WHERE id = ?1",
        [&id],
        |row| {
            Ok(User {
                id: row.get(0)?,
                nama: row.get(1)?,
                email: row.get(2)?,
                password: String::new(),
                is_super_admin: row.get::<_, i32>(4)? == 1,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        },
    ).map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success(user, "User berhasil diupdate"))
}

#[tauri::command]
pub fn delete_user(id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    // Check if super admin
    let is_super: bool = conn.query_row(
        "SELECT is_super_admin FROM users WHERE id = ?1",
        [&id],
        |row| row.get::<_, i32>(0).map(|v| v == 1),
    ).map_err(|e| e.to_string())?;
    
    if is_super {
        return Ok(ApiResponse::error("Tidak dapat menghapus Super Admin"));
    }
    
    // Delete user_kos relations first
    conn.execute("DELETE FROM user_kos WHERE user_id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    // Delete user
    conn.execute("DELETE FROM users WHERE id = ?1", [&id])
        .map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success((), "User berhasil dihapus"))
}

#[tauri::command]
pub fn get_all_roles() -> Result<ApiResponse<Vec<Role>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare("SELECT id, nama_role, description FROM roles")
        .map_err(|e| e.to_string())?;
    
    let roles: Vec<Role> = stmt.query_map([], |row| {
        Ok(Role {
            id: row.get(0)?,
            nama_role: row.get(1)?,
            description: row.get(2)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(roles, "Data role berhasil diambil"))
}

#[tauri::command]
pub fn assign_user_to_kos(request: AssignUserKosRequest) -> Result<ApiResponse<UserKos>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    let id = format!("uk_{}", Uuid::new_v4());
    
    conn.execute(
        "INSERT INTO user_kos (id, user_id, kos_id, role_id, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        (&id, &request.user_id, &request.kos_id, &request.role_id, &now),
    ).map_err(|e| e.to_string())?;
    
    let user_kos = UserKos {
        id,
        user_id: request.user_id,
        kos_id: request.kos_id,
        role_id: request.role_id,
        created_at: now,
    };
    
    Ok(ApiResponse::success(user_kos, "User berhasil di-assign ke kos"))
}

#[tauri::command]
pub fn remove_user_from_kos(user_kos_id: String) -> Result<ApiResponse<()>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    conn.execute("DELETE FROM user_kos WHERE id = ?1", [&user_kos_id])
        .map_err(|e| e.to_string())?;
    
    Ok(ApiResponse::success((), "User berhasil dihapus dari kos"))
}

#[tauri::command]
pub fn get_user_roles(user_id: String) -> Result<ApiResponse<Vec<UserKosWithRole>>, String> {
    let conn = get_connection().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT uk.id, uk.user_id, uk.kos_id, k.nama_kos, uk.role_id, r.nama_role
         FROM user_kos uk
         JOIN kos k ON uk.kos_id = k.id
         JOIN roles r ON uk.role_id = r.id
         WHERE uk.user_id = ?1"
    ).map_err(|e| e.to_string())?;
    
    let roles: Vec<UserKosWithRole> = stmt.query_map([&user_id], |row| {
        Ok(UserKosWithRole {
            id: row.get(0)?,
            user_id: row.get(1)?,
            kos_id: row.get(2)?,
            kos_nama: row.get(3)?,
            role_id: row.get(4)?,
            role_nama: row.get(5)?,
        })
    })
    .map_err(|e| e.to_string())?
    .filter_map(|r| r.ok())
    .collect();
    
    Ok(ApiResponse::success(roles, "Data role user berhasil diambil"))
}
