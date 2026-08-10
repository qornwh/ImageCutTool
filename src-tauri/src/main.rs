#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose::STANDARD, Engine as _};
use std::fs;
use std::io::Write;
use std::path::PathBuf;

#[tauri::command]
fn save_png(dir: String, data_base64: String) -> Result<String, String> {
    let trimmed = dir.trim();
    if trimmed.is_empty() {
        return Err("저장 경로가 비어 있습니다".into());
    }
    let path = PathBuf::from(trimmed);
    fs::create_dir_all(&path).map_err(|e| format!("폴더 생성 실패: {e}"))?;

    let ts = chrono::Local::now().format("%Y%m%d-%H%M%S").to_string();
    let file_path = path.join(format!("{ts}.png"));

    let bytes = STANDARD
        .decode(data_base64.as_bytes())
        .map_err(|e| format!("base64 디코딩 실패: {e}"))?;

    let mut f = fs::File::create(&file_path).map_err(|e| format!("파일 생성 실패: {e}"))?;
    f.write_all(&bytes).map_err(|e| format!("파일 쓰기 실패: {e}"))?;

    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
fn save_png_named(dir: String, name: String, data_base64: String) -> Result<String, String> {
    let trimmed = dir.trim();
    if trimmed.is_empty() {
        return Err("저장 경로가 비어 있습니다".into());
    }
    let file_name = name.trim();
    if file_name.is_empty()
        || file_name.contains("..")
        || file_name
            .chars()
            .any(|c| matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|'))
    {
        return Err("잘못된 파일 이름입니다".into());
    }

    let path = PathBuf::from(trimmed);
    fs::create_dir_all(&path).map_err(|e| format!("폴더 생성 실패: {e}"))?;
    let file_path = path.join(file_name);

    let bytes = STANDARD
        .decode(data_base64.as_bytes())
        .map_err(|e| format!("base64 디코딩 실패: {e}"))?;

    let mut f = fs::File::create(&file_path).map_err(|e| format!("파일 생성 실패: {e}"))?;
    f.write_all(&bytes).map_err(|e| format!("파일 쓰기 실패: {e}"))?;

    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
fn save_text_named(dir: String, name: String, content: String) -> Result<String, String> {
    let trimmed = dir.trim();
    if trimmed.is_empty() {
        return Err("저장 경로가 비어 있습니다".into());
    }
    let file_name = name.trim();
    if file_name.is_empty()
        || file_name.contains("..")
        || file_name
            .chars()
            .any(|c| matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|'))
    {
        return Err("잘못된 파일 이름입니다".into());
    }

    let path = PathBuf::from(trimmed);
    fs::create_dir_all(&path).map_err(|e| format!("폴더 생성 실패: {e}"))?;
    let file_path = path.join(file_name);

    let mut f = fs::File::create(&file_path).map_err(|e| format!("파일 생성 실패: {e}"))?;
    f.write_all(content.as_bytes())
        .map_err(|e| format!("파일 쓰기 실패: {e}"))?;

    Ok(file_path.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_png,
            save_png_named,
            save_text_named
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
