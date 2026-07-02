// Loopbound desktop shell — Tauri wraps the same web build the browser and
// Capacitor use. Saves persist via the webview's IndexedDB in the app data dir.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Loopbound");
}
