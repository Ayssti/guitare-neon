use serde::Serialize;
use std::ffi::OsStr;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct YoutubeMp3Result {
    title: String,
    file_name: String,
    base64_mp3: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct YoutubeToolsStatus {
    yt_dlp: bool,
    ffmpeg: bool,
}

fn new_command<S: AsRef<OsStr>>(program: S) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

fn target_triple() -> &'static str {
    #[cfg(all(target_os = "windows", target_arch = "x86_64"))]
    {
        "x86_64-pc-windows-msvc"
    }
    #[cfg(all(target_os = "windows", target_arch = "aarch64"))]
    {
        "aarch64-pc-windows-msvc"
    }
    #[cfg(all(target_os = "macos", target_arch = "aarch64"))]
    {
        "aarch64-apple-darwin"
    }
    #[cfg(all(target_os = "macos", target_arch = "x86_64"))]
    {
        "x86_64-apple-darwin"
    }
    #[cfg(all(target_os = "linux", target_arch = "x86_64"))]
    {
        "x86_64-unknown-linux-gnu"
    }
    #[cfg(all(target_os = "linux", target_arch = "aarch64"))]
    {
        "aarch64-unknown-linux-gnu"
    }
}

fn exe_suffix() -> &'static str {
    #[cfg(target_os = "windows")]
    {
        ".exe"
    }
    #[cfg(not(target_os = "windows"))]
    {
        ""
    }
}

fn can_run_binary(program: &Path, version_flag: &str) -> bool {
    new_command(program)
        .arg(version_flag)
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

fn resolve_binary(name: &str) -> Option<PathBuf> {
    let suffix = exe_suffix();
    let triple = target_triple();
    let version_flag = if name == "ffmpeg" { "-version" } else { "--version" };
    let plain_name = format!("{}{}", name, suffix);
    let triple_name = format!("{}-{}{}", name, triple, suffix);

    let mut candidates: Vec<PathBuf> = Vec::new();

    // 1. Bundled Tauri externalBin sidecars placed next to the app executable
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidates.push(exe_dir.join(&plain_name));
            candidates.push(exe_dir.join(&triple_name));

            // 2. Development `src-tauri/binaries/` relative to target/debug or target/release
            if let Some(target_dir) = exe_dir.parent() {
                if let Some(tauri_dir) = target_dir.parent() {
                    let dev_bins = tauri_dir.join("binaries");
                    candidates.push(dev_bins.join(&triple_name));
                    candidates.push(dev_bins.join(&plain_name));
                }
            }
        }
    }

    // 3. Compile-time CARGO_MANIFEST_DIR/binaries (for `tauri dev`)
    if let Some(manifest_dir) = option_env!("CARGO_MANIFEST_DIR") {
        let dev_bins = Path::new(manifest_dir).join("binaries");
        candidates.push(dev_bins.join(&triple_name));
        candidates.push(dev_bins.join(&plain_name));
    }

    // 4. Common Windows package manager locations (WinGet, Scoop, Chocolatey)
    #[cfg(target_os = "windows")]
    {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            candidates.push(
                Path::new(&local_app_data)
                    .join("Microsoft")
                    .join("WinGet")
                    .join("Links")
                    .join(&plain_name),
            );
        }
        if let Ok(user_profile) = std::env::var("USERPROFILE") {
            candidates.push(
                Path::new(&user_profile)
                    .join("scoop")
                    .join("shims")
                    .join(&plain_name),
            );
        }
        candidates.push(
            Path::new("C:\\ProgramData\\chocolatey\\bin").join(&plain_name),
        );
    }

    for candidate in candidates {
        if candidate.is_file() && can_run_binary(&candidate, version_flag) {
            return Some(candidate);
        }
    }

    // 5. Fallback to system PATH
    let path_bin = PathBuf::from(name);
    if can_run_binary(&path_bin, version_flag) {
        return Some(path_bin);
    }

    None
}

fn is_valid_youtube_url(url: &str) -> bool {
    let trimmed = url.trim();
    let lower = trimmed.to_ascii_lowercase();
    let rest = if let Some(r) = lower.strip_prefix("https://") {
        r
    } else if let Some(r) = lower.strip_prefix("http://") {
        r
    } else {
        return false;
    };
    let host = rest.split('/').next().unwrap_or("");
    matches!(
        host,
        "youtube.com"
            | "www.youtube.com"
            | "m.youtube.com"
            | "music.youtube.com"
            | "youtu.be"
    )
}

fn sanitize_title(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .filter(|c| !matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' | '\r' | '\n'))
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        "YouTube Audio".to_string()
    } else {
        trimmed.chars().take(110).collect()
    }
}

fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(input.len().div_ceil(3) * 4);
    let mut i = 0;
    while i + 3 <= input.len() {
        let n = ((input[i] as u32) << 16) | ((input[i + 1] as u32) << 8) | (input[i + 2] as u32);
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        out.push(TABLE[((n >> 6) & 63) as usize] as char);
        out.push(TABLE[(n & 63) as usize] as char);
        i += 3;
    }
    let rem = input.len() - i;
    if rem == 1 {
        let n = (input[i] as u32) << 16;
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        out.push('=');
        out.push('=');
    } else if rem == 2 {
        let n = ((input[i] as u32) << 16) | ((input[i + 1] as u32) << 8);
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        out.push(TABLE[((n >> 6) & 63) as usize] as char);
        out.push('=');
    }
    out
}

#[tauri::command]
async fn check_youtube_tools() -> YoutubeToolsStatus {
    tauri::async_runtime::spawn_blocking(|| YoutubeToolsStatus {
        yt_dlp: resolve_binary("yt-dlp").is_some(),
        ffmpeg: resolve_binary("ffmpeg").is_some(),
    })
    .await
    .unwrap_or(YoutubeToolsStatus {
        yt_dlp: false,
        ffmpeg: false,
    })
}

#[tauri::command]
async fn download_youtube_mp3(url: String) -> Result<YoutubeMp3Result, String> {
    let clean_url = url.trim().to_string();
    if !is_valid_youtube_url(&clean_url) {
        return Err("INVALID_URL".to_string());
    }

    tauri::async_runtime::spawn_blocking(move || {
        let yt_dlp_bin = resolve_binary("yt-dlp").ok_or_else(|| "MISSING_YT_DLP".to_string())?;
        let ffmpeg_bin = resolve_binary("ffmpeg").ok_or_else(|| "MISSING_FFMPEG".to_string())?;

        let ts = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0);
        let temp_dir: PathBuf = std::env::temp_dir().join(format!("guitare-neon-yt-{}", ts));
        fs::create_dir_all(&temp_dir).map_err(|e| format!("Temp dir error: {}", e))?;

        let output_template = temp_dir.join("audio.%(ext)s");
        let output_template_str = output_template.to_string_lossy().to_string();

        let mut cmd = new_command(&yt_dlp_bin);
        cmd.args([
            "--no-playlist",
            "--no-warnings",
            "--no-simulate",
            "--extract-audio",
            "--audio-format",
            "mp3",
            "--audio-quality",
            "192K",
            "--print",
            "title",
            "-o",
            &output_template_str,
        ]);

        if ffmpeg_bin.is_absolute() {
            cmd.arg("--ffmpeg-location").arg(&ffmpeg_bin);
        }

        cmd.args(["--", &clean_url]);

        let output = cmd.output();

        let result = match output {
            Ok(out) if out.status.success() => {
                let stdout_str = String::from_utf8_lossy(&out.stdout);
                let raw_title = stdout_str
                    .lines()
                    .find(|l| !l.trim().is_empty())
                    .unwrap_or("YouTube Audio");
                let title = sanitize_title(raw_title);
                let mp3_path = temp_dir.join("audio.mp3");

                match fs::read(&mp3_path) {
                    Ok(bytes) if !bytes.is_empty() => Ok(YoutubeMp3Result {
                        file_name: format!("{}.mp3", title),
                        title,
                        base64_mp3: encode_base64(&bytes),
                    }),
                    Ok(_) => Err("Converted MP3 file is empty.".to_string()),
                    Err(e) => Err(format!("Failed to read converted MP3: {}", e)),
                }
            }
            Ok(out) => {
                let stderr = String::from_utf8_lossy(&out.stderr);
                let msg = stderr
                    .lines()
                    .rev()
                    .find(|l| !l.trim().is_empty())
                    .unwrap_or("yt-dlp conversion failed")
                    .to_string();
                Err(msg)
            }
            Err(e) => Err(format!("Failed to run yt-dlp: {}", e)),
        };

        let _ = fs::remove_dir_all(&temp_dir);
        result
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            check_youtube_tools,
            download_youtube_mp3
        ])
        .run(tauri::generate_context!())
        .expect("error while running GuitareNeon Tauri application");
}
