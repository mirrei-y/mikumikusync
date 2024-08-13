// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{AppHandle, Manager, Window};
use window_shadows::set_shadow as set_shadow_native;

#[tauri::command]
fn set_shadow(window: Window) {
    #[cfg(any(windows, target_os = "macos"))]
    let _ = set_shadow_native(window, true);
}
#[tauri::command]
fn set_play_state(app_handle: AppHandle, state: bool) {
    let _ = app_handle.emit_all("play_state", state);
}
#[tauri::command]
fn set_play_time(app_handle: AppHandle, time: f64) {
    let _ = app_handle.emit_all("play_time", time);
}
#[tauri::command]
fn notify_media_path(app_handle: AppHandle, window: Window, path: &str) {
    let _ = app_handle.get_window("main").unwrap().emit("notify_media_path", format!("{},{}", window.label(), path));
}
#[tauri::command]
fn notify_time(app_handle: AppHandle, window: Window, time: f64, duration: f64) {
    let _ = app_handle.get_window("main").unwrap().emit("notify_time", format!("{},{},{}", window.label(), time, duration));
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![set_shadow, set_play_state, set_play_time, notify_media_path, notify_time])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
