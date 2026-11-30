#[tauri::command]
fn health() -> &'static str {
    product_core::LIVE_STATUS
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![health])
        .run(tauri::generate_context!())
        .expect("failed to launch the Tauri desktop host");
}
