use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::storage::resolve_within_data_dir;

const WORKSPACE_MANIFEST_FILE: &str = "workspace.json";
const BOARD_DATA_FILE: &str = "board.json";
const BOARD_README_FILE: &str = "README.md";
const BOARDS_ROOT_DIR: &str = "boards";
const TRASH_ROOT_DIR: &str = "trash";
const NOTES_SUBDIR: &str = "notes";
const ASSETS_SUBDIR: &str = "assets";
const SCHEMA_VERSION: u32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BoardRecord {
    pub id: String,
    pub title: String,
    pub is_trashed: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub trashed_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub accent_color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TodoItemRecord {
    pub id: String,
    pub text: String,
    pub done: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CardRecord {
    pub id: String,
    pub board_id: String,
    #[serde(rename = "type")]
    pub card_type: String,
    pub title: String,
    pub content: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub color: String,
    pub created_at: String,
    pub updated_at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_asset: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_caption: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub document_name: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub document_format: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub document_size: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub todo_items: Option<Vec<TodoItemRecord>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub code_language: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ThreadRecord {
    pub id: String,
    pub board_id: String,
    pub source_card_id: String,
    pub target_card_id: String,
    pub color: String,
    pub label: String,
    pub description: String,
    pub direction: String,
    pub layer: String,
    pub label_position: f64,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ViewportRecord {
    pub x: f64,
    pub y: f64,
    pub scale: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CanvasPreferencesRecord {
    pub background: String,
    pub show_minimap: bool,
    pub default_thread_color: String,
    pub show_pin_shadows: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSnapshot {
    pub boards: Vec<BoardRecord>,
    pub cards: Vec<CardRecord>,
    pub threads: Vec<ThreadRecord>,
    pub viewports: HashMap<String, ViewportRecord>,
    pub active_board_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub canvas_preferences: Option<CanvasPreferencesRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WorkspaceManifest {
    schema_version: u32,
    active_board_id: String,
    board_order: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    canvas_preferences: Option<CanvasPreferencesRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredBoardFile {
    schema_version: u32,
    board: BoardRecord,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    viewport: Option<ViewportRecord>,
    cards: Vec<StoredCardEntry>,
    threads: Vec<ThreadRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredCardEntry {
    #[serde(flatten)]
    card: CardRecord,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    note_file: Option<String>,
}

const RESERVED_WINDOWS_NAMES: [&str; 22] = [
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

fn sanitize_fs_name(raw: &str, fallback: &str) -> String {
    let mut cleaned = String::with_capacity(raw.len());
    let mut last_was_space = false;

    for ch in raw.trim().chars() {
        let is_illegal = matches!(
            ch,
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*'
        ) || ch.is_control();

        if is_illegal {
            if !last_was_space && !cleaned.is_empty() {
                cleaned.push(' ');
                last_was_space = true;
            }
        } else if ch.is_whitespace() {
            if !last_was_space && !cleaned.is_empty() {
                cleaned.push(' ');
                last_was_space = true;
            }
        } else {
            cleaned.push(ch);
            last_was_space = false;
        }
    }

    let trimmed = cleaned.trim().trim_end_matches('.').trim();
    let mut base: String = trimmed.chars().take(64).collect();
    base = base.trim().trim_end_matches('.').trim().to_string();

    if base.is_empty() {
        return fallback.to_string();
    }

    let upper = base.to_ascii_uppercase();
    if RESERVED_WINDOWS_NAMES.contains(&upper.as_str()) {
        base.push('_');
    }

    base
}

fn allocate_unique_name(base: &str, used_lower: &mut HashSet<String>) -> String {
    let lower = base.to_lowercase();
    if used_lower.insert(lower) {
        return base.to_string();
    }

    for n in 2..10_000 {
        let candidate = format!("{base} ({n})");
        let cand_lower = candidate.to_lowercase();
        if used_lower.insert(cand_lower) {
            return candidate;
        }
    }

    format!("{base} (copy)")
}

fn default_card_display_title(card: &CardRecord) -> String {
    let trimmed = card.title.trim();
    if !trimmed.is_empty() {
        return trimmed.to_string();
    }
    match card.card_type.as_str() {
        "image" => "Pinned Image".to_string(),
        "code" => "Code Snippet".to_string(),
        "todolist" => "Untitled Todolist".to_string(),
        _ => "Untitled Doc".to_string(),
    }
}

fn encode_md_path(path: &str) -> String {
    path.replace(' ', "%20")
        .replace('(', "%28")
        .replace(')', "%29")
}

fn mime_to_ext(mime: &str) -> &'static str {
    match mime.to_ascii_lowercase().as_str() {
        "image/png" => "png",
        "image/jpeg" | "image/jpg" => "jpg",
        "image/webp" => "webp",
        "image/gif" => "gif",
        "image/svg+xml" => "svg",
        "image/bmp" => "bmp",
        "image/avif" => "avif",
        _ => "png",
    }
}

fn ext_to_mime(ext: &str) -> &'static str {
    match ext.to_ascii_lowercase().as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "avif" => "image/avif",
        _ => "application/octet-stream",
    }
}

fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;

    for byte in input.bytes() {
        let val = match byte {
            b'A'..=b'Z' => byte - b'A',
            b'a'..=b'z' => byte - b'a' + 26,
            b'0'..=b'9' => byte - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            b'=' => break,
            b' ' | b'\n' | b'\r' | b'\t' => continue,
            _ => return Err("Invalid base64 character in image data".to_string()),
        };

        buf = (buf << 6) | u32::from(val);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xFF) as u8);
        }
    }

    Ok(out)
}

fn encode_base64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);

    for chunk in bytes.chunks(3) {
        let b0 = u32::from(chunk[0]);
        let b1 = if chunk.len() > 1 { u32::from(chunk[1]) } else { 0 };
        let b2 = if chunk.len() > 2 { u32::from(chunk[2]) } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3F) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((triple >> 6) & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(triple & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
    }

    out
}

fn parse_image_data_uri(uri: &str) -> Option<(&str, &str)> {
    let rest = uri.strip_prefix("data:")?;
    let (meta, payload) = rest.split_once(',')?;
    let mime = meta.strip_suffix(";base64")?;
    if !mime.to_ascii_lowercase().starts_with("image/") {
        return None;
    }
    Some((mime, payload))
}

fn write_text_file(path: &Path, content: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|err| format!("Failed to create directory {}: {err}", parent.display()))?;
    }
    fs::write(path, content)
        .map_err(|err| format!("Failed to write file {}: {err}", path.display()))
}

fn render_card_markdown(card: &CardRecord, asset_rel_path: Option<&str>) -> String {
    let title = default_card_display_title(card);
    let mut md = String::new();
    md.push_str(&format!("# {title}\n\n"));

    match card.card_type.as_str() {
        "doc" => {
            if let Some(doc_name) = card.document_name.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                let mut meta_parts = Vec::new();
                if let Some(fmt) = card.document_format.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                    meta_parts.push(fmt.to_string());
                }
                if let Some(size) = card.document_size.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                    meta_parts.push(size.to_string());
                }
                if meta_parts.is_empty() {
                    md.push_str(&format!("> **Attached Document**: `{doc_name}`\n\n"));
                } else {
                    md.push_str(&format!(
                        "> **Attached Document**: `{doc_name}` ({})\n\n",
                        meta_parts.join(" · ")
                    ));
                }
            }
            if !card.content.trim().is_empty() {
                md.push_str(card.content.trim_end());
                md.push('\n');
            }
        }
        "image" => {
            let caption = card
                .image_caption
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .unwrap_or(&title);

            if let Some(rel_asset) = asset_rel_path {
                let relative_from_notes = format!("../{}", encode_md_path(rel_asset));
                md.push_str(&format!("![{caption}]({relative_from_notes})\n\n"));
            } else if let Some(url) = card.image_url.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                if !url.starts_with("data:") {
                    md.push_str(&format!("![{caption}]({url})\n\n"));
                }
            }

            if let Some(cap) = card.image_caption.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                md.push_str(&format!("*{cap}*\n\n"));
            }

            if !card.content.trim().is_empty() {
                md.push_str("## Notes\n\n");
                md.push_str(card.content.trim_end());
                md.push('\n');
            }
        }
        "code" => {
            let lang = card
                .code_language
                .as_deref()
                .map(str::trim)
                .unwrap_or("")
                .to_ascii_lowercase();
            let fence = if card.content.contains("```") { "````" } else { "```" };
            md.push_str(&format!("{fence}{lang}\n"));
            md.push_str(card.content.trim_end_matches('\n'));
            md.push_str(&format!("\n{fence}\n"));
        }
        "todolist" => {
            if !card.content.trim().is_empty() {
                md.push_str(card.content.trim_end());
                md.push_str("\n\n");
            }
            let items = card.todo_items.as_deref().unwrap_or(&[]);
            if !items.is_empty() {
                md.push_str("## Checklist\n\n");
                for item in items {
                    let mark = if item.done { "x" } else { " " };
                    md.push_str(&format!("- [{mark}] {}\n", item.text.trim()));
                }
            }
        }
        _ => {
            if !card.content.trim().is_empty() {
                md.push_str(card.content.trim_end());
                md.push('\n');
            }
        }
    }

    md
}

fn render_board_readme(
    board: &BoardRecord,
    entries: &[(CardRecord, String, Option<String>)],
    threads: &[ThreadRecord],
) -> String {
    let board_title = if board.title.trim().is_empty() {
        "Untitled Corkboard"
    } else {
        board.title.trim()
    };

    let mut md = String::new();
    md.push_str(&format!("# {board_title}\n\n"));
    md.push_str(&format!(
        "- **Cards**: {}\n- **Threads**: {}\n- **Updated**: {}\n",
        entries.len(),
        threads.len(),
        board.updated_at
    ));
    if board.is_trashed {
        md.push_str("- **Status**: Trashed\n");
    }

    md.push_str("\n## Notes\n\n");
    if entries.is_empty() {
        md.push_str("_No cards pinned on this board yet._\n");
    } else {
        for (card, note_file, asset_rel) in entries {
            let title = default_card_display_title(card);
            let type_badge = match card.card_type.as_str() {
                "image" => "Image",
                "code" => "Code",
                "todolist" => "Todolist",
                _ => "Doc",
            };
            let encoded_note = encode_md_path(note_file);
            let mut line = format!("- **[{type_badge}]** [{title}]({encoded_note})");

            if card.card_type == "todolist" {
                let items = card.todo_items.as_deref().unwrap_or(&[]);
                let done = items.iter().filter(|i| i.done).count();
                if !items.is_empty() {
                    line.push_str(&format!(" — {done}/{} done", items.len()));
                }
            } else if let Some(rel_asset) = asset_rel {
                line.push_str(&format!(" (`{rel_asset}`)"));
            }

            md.push_str(&line);
            md.push('\n');
        }
    }

    if !threads.is_empty() {
        let title_by_id: HashMap<&str, String> = entries
            .iter()
            .map(|(c, _, _)| (c.id.as_str(), default_card_display_title(c)))
            .collect();

        md.push_str("\n## Thread Connections\n\n");
        for thread in threads {
            let source = title_by_id
                .get(thread.source_card_id.as_str())
                .map(String::as_str)
                .unwrap_or("Unknown");
            let target = title_by_id
                .get(thread.target_card_id.as_str())
                .map(String::as_str)
                .unwrap_or("Unknown");
            let arrow = match thread.direction.as_str() {
                "bidirectional" => "◀──▶",
                "none" => "───",
                _ => "──▶",
            };
            if thread.label.trim().is_empty() {
                md.push_str(&format!("- **{source}** {arrow} **{target}**\n"));
            } else {
                md.push_str(&format!(
                    "- **{source}** — *{}* {arrow} **{target}**\n",
                    thread.label.trim()
                ));
            }
            if !thread.description.trim().is_empty() {
                md.push_str(&format!("  - {}\n", thread.description.trim()));
            }
        }
    }

    md
}

fn scan_existing_board_dirs(parent: &Path, out: &mut HashMap<String, PathBuf>) {
    let Ok(entries) = fs::read_dir(parent) else {
        return;
    };

    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let board_file_path = path.join(BOARD_DATA_FILE);
        if !board_file_path.is_file() {
            continue;
        }
        let Ok(raw) = fs::read_to_string(&board_file_path) else {
            continue;
        };
        if let Ok(parsed) = serde_json::from_str::<StoredBoardFile>(&raw) {
            out.insert(parsed.board.id, path);
        }
    }
}

pub fn save_workspace_to_dir(root: &Path, snapshot: &WorkspaceSnapshot) -> Result<(), String> {
    if !root.is_absolute() {
        return Err("Data Directory must be an absolute path.".to_string());
    }

    let boards_root = resolve_within_data_dir(root, Path::new(BOARDS_ROOT_DIR))?;
    let trash_root = resolve_within_data_dir(root, Path::new(TRASH_ROOT_DIR))?;
    fs::create_dir_all(&boards_root)
        .map_err(|err| format!("Failed to prepare boards folder: {err}"))?;
    fs::create_dir_all(&trash_root)
        .map_err(|err| format!("Failed to prepare trash folder: {err}"))?;

    // Discover existing board folders by board ID so renames & trash moves preserve assets
    let mut existing_dirs: HashMap<String, PathBuf> = HashMap::new();
    scan_existing_board_dirs(&boards_root, &mut existing_dirs);
    scan_existing_board_dirs(&trash_root, &mut existing_dirs);

    // Allocate unique human-readable target folders for every board
    let mut used_active_names: HashSet<String> = HashSet::new();
    let mut used_trash_names: HashSet<String> = HashSet::new();
    let mut target_dirs: HashMap<String, PathBuf> = HashMap::new();

    for board in &snapshot.boards {
        let base_name = sanitize_fs_name(&board.title, "Untitled Board");
        let (parent, unique_name) = if board.is_trashed {
            (
                &trash_root,
                allocate_unique_name(&base_name, &mut used_trash_names),
            )
        } else {
            (
                &boards_root,
                allocate_unique_name(&base_name, &mut used_active_names),
            )
        };
        let dir = resolve_within_data_dir(parent, Path::new(&unique_name))?;
        target_dirs.insert(board.id.clone(), dir);
    }

    // Remove folders of boards that were permanently deleted
    let active_ids: HashSet<&str> = snapshot.boards.iter().map(|b| b.id.as_str()).collect();
    for (existing_id, existing_path) in &existing_dirs {
        if !active_ids.contains(existing_id.as_str()) {
            let _ = fs::remove_dir_all(existing_path);
        }
    }

    // Phase 1 of collision-safe rename: move changed folders to temporary names first
    let mut staged_moves: Vec<(PathBuf, PathBuf)> = Vec::new();
    for board in &snapshot.boards {
        if let (Some(existing_path), Some(target_path)) =
            (existing_dirs.get(&board.id), target_dirs.get(&board.id))
        {
            if existing_path != target_path && existing_path.exists() {
                let stage_parent = existing_path.parent().unwrap_or(&boards_root);
                let safe_id = sanitize_fs_name(&board.id, "board");
                let temp_path = stage_parent.join(format!(".tn-move-{safe_id}"));
                if temp_path.exists() {
                    let _ = fs::remove_dir_all(&temp_path);
                }
                fs::rename(existing_path, &temp_path).map_err(|err| {
                    format!(
                        "Failed to relocate board folder {}: {err}",
                        existing_path.display()
                    )
                })?;
                staged_moves.push((temp_path, target_path.clone()));
            }
        }
    }

    // Phase 2: move staged folders into their final target names
    for (temp_path, target_path) in staged_moves {
        if target_path.exists() {
            let _ = fs::remove_dir_all(&target_path);
        }
        fs::rename(&temp_path, &target_path).map_err(|err| {
            format!(
                "Failed to rename board folder to {}: {err}",
                target_path.display()
            )
        })?;
    }

    // Group cards and threads by boardId
    let mut cards_by_board: HashMap<&str, Vec<&CardRecord>> = HashMap::new();
    for card in &snapshot.cards {
        cards_by_board.entry(card.board_id.as_str()).or_default().push(card);
    }
    let mut threads_by_board: HashMap<&str, Vec<ThreadRecord>> = HashMap::new();
    for thread in &snapshot.threads {
        threads_by_board
            .entry(thread.board_id.as_str())
            .or_default()
            .push(thread.clone());
    }

    // Write each board's folder: board.json, README.md, notes/*.md, and assets/*
    for board in &snapshot.boards {
        let board_dir = target_dirs
            .get(&board.id)
            .ok_or_else(|| "Missing target directory for board".to_string())?;
        let notes_dir = resolve_within_data_dir(board_dir, Path::new(NOTES_SUBDIR))?;
        let assets_dir = resolve_within_data_dir(board_dir, Path::new(ASSETS_SUBDIR))?;

        fs::create_dir_all(&notes_dir)
            .map_err(|err| format!("Failed to create notes folder: {err}"))?;

        let board_cards = cards_by_board.get(board.id.as_str()).cloned().unwrap_or_default();
        let board_threads = threads_by_board
            .get(board.id.as_str())
            .cloned()
            .unwrap_or_default();

        let mut used_note_names: HashSet<String> = HashSet::new();
        let mut expected_note_files: HashSet<String> = HashSet::new();
        let mut expected_asset_files: HashSet<String> = HashSet::new();
        let mut stored_cards: Vec<StoredCardEntry> = Vec::with_capacity(board_cards.len());
        let mut readme_entries: Vec<(CardRecord, String, Option<String>)> =
            Vec::with_capacity(board_cards.len());

        for card in board_cards {
            let mut stored_card = card.clone();

            // Persist local base64 image data as a real image file in <board>/assets/
            let mut resolved_asset_rel: Option<String> = None;
            if let Some(url) = card.image_url.as_deref() {
                if let Some((mime, b64_payload)) = parse_image_data_uri(url) {
                    let ext = mime_to_ext(mime);
                    let raw_bytes = decode_base64(b64_payload)?;
                    let asset_filename = if let Some(existing_rel) = card
                        .image_asset
                        .as_deref()
                        .and_then(|p| p.strip_prefix("assets/"))
                        .filter(|name| !name.is_empty() && name.ends_with(&format!(".{ext}")))
                    {
                        existing_rel.to_string()
                    } else {
                        let base_img = sanitize_fs_name(&default_card_display_title(card), "image");
                        let short_id: String = card
                            .id
                            .chars()
                            .filter(|c| c.is_ascii_alphanumeric())
                            .rev()
                            .take(6)
                            .collect::<String>()
                            .chars()
                            .rev()
                            .collect();
                        format!("{base_img}-{short_id}.{ext}")
                    };

                    fs::create_dir_all(&assets_dir)
                        .map_err(|err| format!("Failed to create assets folder: {err}"))?;
                    let asset_path =
                        resolve_within_data_dir(&assets_dir, Path::new(&asset_filename))?;
                    fs::write(&asset_path, &raw_bytes)
                        .map_err(|err| format!("Failed to write image asset: {err}"))?;

                    let rel_str = format!("{ASSETS_SUBDIR}/{asset_filename}");
                    expected_asset_files.insert(asset_filename.to_lowercase());
                    resolved_asset_rel = Some(rel_str.clone());
                    stored_card.image_asset = Some(rel_str);
                    // Keep board.json readable & lightweight — do not store raw base64 blobs
                    stored_card.image_url = None;
                } else {
                    // External http(s) URL or empty string
                    stored_card.image_asset = None;
                }
            } else {
                stored_card.image_asset = None;
            }

            // Write clean, human-readable Markdown file for this note card
            let base_note_name = sanitize_fs_name(&default_card_display_title(card), "Note");
            let unique_note_stem = allocate_unique_name(&base_note_name, &mut used_note_names);
            let note_filename = format!("{unique_note_stem}.md");
            let note_rel = format!("{NOTES_SUBDIR}/{note_filename}");
            let note_path = resolve_within_data_dir(&notes_dir, Path::new(&note_filename))?;
            let markdown = render_card_markdown(card, resolved_asset_rel.as_deref());
            write_text_file(&note_path, &markdown)?;
            expected_note_files.insert(note_filename.to_lowercase());

            readme_entries.push((card.clone(), note_rel.clone(), resolved_asset_rel));
            stored_cards.push(StoredCardEntry {
                card: stored_card,
                note_file: Some(note_rel),
            });
        }

        // Prune obsolete .md files from notes/
        if let Ok(existing_notes) = fs::read_dir(&notes_dir) {
            for entry in existing_notes.flatten() {
                let path = entry.path();
                if path.is_file() {
                    if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                        if name.ends_with(".md") && !expected_note_files.contains(&name.to_lowercase()) {
                            let _ = fs::remove_file(&path);
                        }
                    }
                }
            }
        }

        // Prune unreferenced asset files from assets/ (and remove empty assets/ folder)
        if assets_dir.is_dir() {
            let mut remaining = 0usize;
            if let Ok(existing_assets) = fs::read_dir(&assets_dir) {
                for entry in existing_assets.flatten() {
                    let path = entry.path();
                    if path.is_file() {
                        if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                            if !expected_asset_files.contains(&name.to_lowercase()) {
                                let _ = fs::remove_file(&path);
                            } else {
                                remaining += 1;
                            }
                        }
                    }
                }
            }
            if remaining == 0 {
                let _ = fs::remove_dir(&assets_dir);
            }
        }

        // Write human-readable board README.md
        let readme_path = resolve_within_data_dir(board_dir, Path::new(BOARD_README_FILE))?;
        let readme_content = render_board_readme(board, &readme_entries, &board_threads);
        write_text_file(&readme_path, &readme_content)?;

        // Write structured board.json
        let board_file = StoredBoardFile {
            schema_version: SCHEMA_VERSION,
            board: board.clone(),
            viewport: snapshot.viewports.get(&board.id).cloned(),
            cards: stored_cards,
            threads: board_threads,
        };
        let board_json = serde_json::to_string_pretty(&board_file)
            .map_err(|err| format!("Failed to serialize board.json: {err}"))?;
        let board_json_path = resolve_within_data_dir(board_dir, Path::new(BOARD_DATA_FILE))?;
        write_text_file(&board_json_path, &board_json)?;
    }

    // Write top-level workspace.json manifest
    let manifest = WorkspaceManifest {
        schema_version: SCHEMA_VERSION,
        active_board_id: snapshot.active_board_id.clone(),
        board_order: snapshot.boards.iter().map(|b| b.id.clone()).collect(),
        canvas_preferences: snapshot.canvas_preferences.clone(),
    };
    let manifest_json = serde_json::to_string_pretty(&manifest)
        .map_err(|err| format!("Failed to serialize workspace.json: {err}"))?;
    let manifest_path = resolve_within_data_dir(root, Path::new(WORKSPACE_MANIFEST_FILE))?;
    write_text_file(&manifest_path, &manifest_json)?;

    Ok(())
}

fn load_boards_from_parent(
    parent: &Path,
    is_trashed_bucket: bool,
    boards: &mut Vec<BoardRecord>,
    cards: &mut Vec<CardRecord>,
    threads: &mut Vec<ThreadRecord>,
    viewports: &mut HashMap<String, ViewportRecord>,
) {
    let Ok(entries) = fs::read_dir(parent) else {
        return;
    };

    for entry in entries.flatten() {
        let board_dir = entry.path();
        if !board_dir.is_dir() {
            continue;
        }
        let board_json_path = board_dir.join(BOARD_DATA_FILE);
        if !board_json_path.is_file() {
            continue;
        }

        let Ok(raw) = fs::read_to_string(&board_json_path) else {
            continue;
        };
        let Ok(mut parsed) = serde_json::from_str::<StoredBoardFile>(&raw) else {
            continue;
        };

        parsed.board.is_trashed = is_trashed_bucket;
        let board_id = parsed.board.id.clone();

        if let Some(vp) = parsed.viewport {
            viewports.insert(board_id.clone(), vp);
        }

        for mut entry in parsed.cards {
            entry.card.board_id = board_id.clone();
            if let Some(asset_rel) = entry.card.image_asset.as_deref() {
                if let Ok(asset_path) = resolve_within_data_dir(&board_dir, Path::new(asset_rel)) {
                    if let Ok(bytes) = fs::read(&asset_path) {
                        let ext = asset_path
                            .extension()
                            .and_then(|e| e.to_str())
                            .unwrap_or("png");
                        let mime = ext_to_mime(ext);
                        let encoded = encode_base64(&bytes);
                        entry.card.image_url = Some(format!("data:{mime};base64,{encoded}"));
                    }
                }
            }
            cards.push(entry.card);
        }

        for mut thread in parsed.threads {
            thread.board_id = board_id.clone();
            threads.push(thread);
        }

        boards.push(parsed.board);
    }
}

pub fn load_workspace_from_dir(root: &Path) -> Result<WorkspaceSnapshot, String> {
    if !root.is_absolute() {
        return Err("Data Directory must be an absolute path.".to_string());
    }

    if !root.exists() {
        return Ok(WorkspaceSnapshot::default());
    }

    let manifest_path = resolve_within_data_dir(root, Path::new(WORKSPACE_MANIFEST_FILE))?;
    let manifest: Option<WorkspaceManifest> = fs::read_to_string(&manifest_path)
        .ok()
        .and_then(|raw| serde_json::from_str::<WorkspaceManifest>(&raw).ok());

    let boards_root = resolve_within_data_dir(root, Path::new(BOARDS_ROOT_DIR))?;
    let trash_root = resolve_within_data_dir(root, Path::new(TRASH_ROOT_DIR))?;

    let mut boards = Vec::new();
    let mut cards = Vec::new();
    let mut threads = Vec::new();
    let mut viewports = HashMap::new();

    load_boards_from_parent(
        &boards_root,
        false,
        &mut boards,
        &mut cards,
        &mut threads,
        &mut viewports,
    );
    load_boards_from_parent(
        &trash_root,
        true,
        &mut boards,
        &mut cards,
        &mut threads,
        &mut viewports,
    );

    // Restore user's custom board order from workspace.json
    if let Some(ref mf) = manifest {
        let order_index: HashMap<&str, usize> = mf
            .board_order
            .iter()
            .enumerate()
            .map(|(i, id)| (id.as_str(), i))
            .collect();
        boards.sort_by(|a, b| {
            let ia = order_index.get(a.id.as_str()).copied().unwrap_or(usize::MAX);
            let ib = order_index.get(b.id.as_str()).copied().unwrap_or(usize::MAX);
            ia.cmp(&ib).then_with(|| b.updated_at.cmp(&a.updated_at))
        });
    } else {
        boards.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    }

    let desired_active = manifest
        .as_ref()
        .map(|m| m.active_board_id.clone())
        .unwrap_or_default();

    let active_board_id = if boards
        .iter()
        .any(|b| b.id == desired_active && !b.is_trashed)
    {
        desired_active
    } else {
        boards
            .iter()
            .find(|b| !b.is_trashed)
            .map(|b| b.id.clone())
            .unwrap_or_default()
    };

    Ok(WorkspaceSnapshot {
        boards,
        cards,
        threads,
        viewports,
        active_board_id,
        canvas_preferences: manifest.and_then(|m| m.canvas_preferences),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_data_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock")
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("threadnote-test-{label}-{nanos}"));
        fs::create_dir_all(&dir).expect("create temp test dir");
        dir
    }

    fn sample_snapshot() -> WorkspaceSnapshot {
        let mut viewports = HashMap::new();
        viewports.insert(
            "board_1".to_string(),
            ViewportRecord {
                x: 120.0,
                y: 80.0,
                scale: 0.9,
            },
        );

        let png_1x1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

        WorkspaceSnapshot {
            boards: vec![
                BoardRecord {
                    id: "board_1".to_string(),
                    title: "Radiogenomics Research".to_string(),
                    is_trashed: false,
                    trashed_at: None,
                    created_at: "2026-12-01T10:00:00Z".to_string(),
                    updated_at: "2026-12-09T10:00:00Z".to_string(),
                    accent_color: "#B91C1C".to_string(),
                },
                BoardRecord {
                    id: "board_2".to_string(),
                    title: "Old Archive".to_string(),
                    is_trashed: true,
                    trashed_at: Some("2026-12-08T10:00:00Z".to_string()),
                    created_at: "2026-11-01T10:00:00Z".to_string(),
                    updated_at: "2026-12-08T10:00:00Z".to_string(),
                    accent_color: "#1D4ED8".to_string(),
                },
            ],
            cards: vec![
                CardRecord {
                    id: "card_doc".to_string(),
                    board_id: "board_1".to_string(),
                    card_type: "doc".to_string(),
                    title: "Project Overview".to_string(),
                    content: "Core hypothesis and findings.".to_string(),
                    x: 100.0,
                    y: 50.0,
                    width: 280.0,
                    height: 190.0,
                    color: "cream".to_string(),
                    created_at: "2026-12-01T10:00:00Z".to_string(),
                    updated_at: "2026-12-09T10:00:00Z".to_string(),
                    image_url: None,
                    image_asset: None,
                    image_caption: None,
                    document_name: Some("Study.pdf".to_string()),
                    document_format: Some("PDF".to_string()),
                    document_size: Some("1.2 MB".to_string()),
                    todo_items: None,
                    code_language: None,
                },
                CardRecord {
                    id: "card_img".to_string(),
                    board_id: "board_1".to_string(),
                    card_type: "image".to_string(),
                    title: "MRI Slice".to_string(),
                    content: "Tumor ROI highlighted.".to_string(),
                    x: 420.0,
                    y: 50.0,
                    width: 280.0,
                    height: 220.0,
                    color: "cream".to_string(),
                    created_at: "2026-12-01T10:00:00Z".to_string(),
                    updated_at: "2026-12-09T10:00:00Z".to_string(),
                    image_url: Some(png_1x1.to_string()),
                    image_asset: None,
                    image_caption: Some("Axial T1c".to_string()),
                    document_name: None,
                    document_format: None,
                    document_size: None,
                    todo_items: None,
                    code_language: None,
                },
                CardRecord {
                    id: "card_todo".to_string(),
                    board_id: "board_1".to_string(),
                    card_type: "todolist".to_string(),
                    title: "Milestones".to_string(),
                    content: String::new(),
                    x: 100.0,
                    y: 300.0,
                    width: 260.0,
                    height: 180.0,
                    color: "yellow".to_string(),
                    created_at: "2026-12-01T10:00:00Z".to_string(),
                    updated_at: "2026-12-09T10:00:00Z".to_string(),
                    image_url: None,
                    image_asset: None,
                    image_caption: None,
                    document_name: None,
                    document_format: None,
                    document_size: None,
                    todo_items: Some(vec![
                        TodoItemRecord {
                            id: "t1".to_string(),
                            text: "Collect scans".to_string(),
                            done: true,
                        },
                        TodoItemRecord {
                            id: "t2".to_string(),
                            text: "Train baseline".to_string(),
                            done: false,
                        },
                    ]),
                    code_language: None,
                },
            ],
            threads: vec![ThreadRecord {
                id: "thread_1".to_string(),
                board_id: "board_1".to_string(),
                source_card_id: "card_doc".to_string(),
                target_card_id: "card_img".to_string(),
                color: "crimson".to_string(),
                label: "Evidence".to_string(),
                description: "Links hypothesis to MRI slice".to_string(),
                direction: "forward".to_string(),
                layer: "behind".to_string(),
                label_position: 0.5,
                created_at: "2026-12-01T10:00:00Z".to_string(),
                updated_at: "2026-12-09T10:00:00Z".to_string(),
            }],
            viewports,
            active_board_id: "board_1".to_string(),
            canvas_preferences: Some(CanvasPreferencesRecord {
                background: "cork-grid".to_string(),
                show_minimap: true,
                default_thread_color: "crimson".to_string(),
                show_pin_shadows: true,
            }),
        }
    }

    #[test]
    fn saves_per_board_folders_with_readable_markdown_and_roundtrips() {
        let root = make_temp_data_dir("roundtrip");
        let snapshot = sample_snapshot();

        save_workspace_to_dir(&root, &snapshot).expect("save should succeed");

        let board_dir = root.join("boards").join("Radiogenomics Research");
        let trash_dir = root.join("trash").join("Old Archive");
        assert!(board_dir.join("board.json").is_file());
        assert!(board_dir.join("README.md").is_file());
        assert!(board_dir.join("notes").join("Project Overview.md").is_file());
        assert!(board_dir.join("notes").join("MRI Slice.md").is_file());
        assert!(board_dir.join("notes").join("Milestones.md").is_file());
        assert!(trash_dir.join("board.json").is_file());

        // Check readable Markdown output
        let readme = fs::read_to_string(board_dir.join("README.md")).expect("read README");
        assert!(readme.contains("# Radiogenomics Research"));
        assert!(readme.contains("Project Overview"));
        assert!(readme.contains("Evidence"));

        let todo_md = fs::read_to_string(board_dir.join("notes").join("Milestones.md"))
            .expect("read todo md");
        assert!(todo_md.contains("- [x] Collect scans"));
        assert!(todo_md.contains("- [ ] Train baseline"));

        // Verify base64 image was extracted into a real file under assets/ and not dumped into board.json
        let board_json_raw = fs::read_to_string(board_dir.join("board.json")).expect("read json");
        assert!(!board_json_raw.contains("data:image/png;base64,"));
        let img_md = fs::read_to_string(board_dir.join("notes").join("MRI Slice.md"))
            .expect("read image md");
        assert!(img_md.contains("![Axial T1c](../assets/"));

        // Load back and verify full fidelity
        let loaded = load_workspace_from_dir(&root).expect("load should succeed");
        assert_eq!(loaded.boards.len(), 2);
        assert_eq!(loaded.active_board_id, "board_1");
        assert_eq!(loaded.cards.len(), 3);
        assert_eq!(loaded.threads.len(), 1);

        let loaded_img = loaded
            .cards
            .iter()
            .find(|c| c.id == "card_img")
            .expect("image card restored");
        assert!(loaded_img
            .image_url
            .as_deref()
            .unwrap_or("")
            .starts_with("data:image/png;base64,"));
        assert!(loaded_img.image_asset.is_some());

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn renames_and_trashes_board_folders_cleanly() {
        let root = make_temp_data_dir("rename");
        let mut snapshot = sample_snapshot();
        save_workspace_to_dir(&root, &snapshot).expect("initial save");

        // Rename board_1 and delete board_2 permanently
        snapshot.boards[0].title = "Neuro-Oncology Study".to_string();
        snapshot.boards.retain(|b| b.id != "board_2");
        save_workspace_to_dir(&root, &snapshot).expect("second save");

        assert!(!root.join("boards").join("Radiogenomics Research").exists());
        assert!(root.join("boards").join("Neuro-Oncology Study").join("board.json").is_file());
        assert!(!root.join("trash").join("Old Archive").exists());

        let _ = fs::remove_dir_all(&root);
    }
}
