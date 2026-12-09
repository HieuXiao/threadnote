//! Storage boundary definitions for ThreadNote's user-defined Data Directory.
//!
//! Architectural invariants:
//! - No default user data path is hardcoded.
//! - User data is never stored inside the application installation directory.
//! - All future file and SQLite database access must be resolved relative to a
//!   user-selected Data Directory and validated to stay within that root.

pub mod workspace_fs;

use std::path::{Component, Path, PathBuf};

/// Relative subdirectory paths inside a user-defined ThreadNote Data Directory.
pub const DATABASE_DIR: &str = "database";
pub const BOARDS_DIR: &str = "boards";
pub const NOTES_DIR: &str = "notes";
pub const IMAGES_DIR: &str = "assets/images";
pub const DOCUMENTS_DIR: &str = "assets/documents";
pub const ATTACHMENTS_DIR: &str = "assets/attachments";
pub const BACKUPS_DIR: &str = "backups";
pub const CONFIG_DIR: &str = "config";

/// All planned subdirectories inside a ThreadNote Data Directory.
pub const DATA_DIRECTORY_SUBDIRS: [&str; 8] = [
    DATABASE_DIR,
    BOARDS_DIR,
    NOTES_DIR,
    IMAGES_DIR,
    DOCUMENTS_DIR,
    ATTACHMENTS_DIR,
    BACKUPS_DIR,
    CONFIG_DIR,
];

/// Resolves a relative path safely within a user-selected Data Directory root.
///
/// Rejects absolute paths, Windows prefixes, and parent-directory traversal (`..`)
/// so callers cannot escape the user-defined storage boundary.
pub fn resolve_within_data_dir(root: &Path, relative: &Path) -> Result<PathBuf, &'static str> {
    if !root.is_absolute() {
        return Err("data directory root must be an absolute path");
    }

    if relative.is_absolute() {
        return Err("target path must be relative to the data directory");
    }

    let mut normalized = PathBuf::new();
    for component in relative.components() {
        match component {
            Component::Normal(part) => normalized.push(part),
            Component::CurDir => {}
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => {
                return Err("path escapes the data directory boundary");
            }
        }
    }

    Ok(root.join(normalized))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_valid_relative_path() {
        let root = Path::new(if cfg!(windows) {
            r"C:\Users\Example\ThreadNoteData"
        } else {
            "/home/example/ThreadNoteData"
        });
        let resolved = resolve_within_data_dir(root, Path::new("assets/images/sample.png"))
            .expect("valid relative path should resolve");
        assert_eq!(resolved, root.join("assets").join("images").join("sample.png"));
    }

    #[test]
    fn rejects_parent_traversal() {
        let root = Path::new(if cfg!(windows) {
            r"C:\Users\Example\ThreadNoteData"
        } else {
            "/home/example/ThreadNoteData"
        });
        let result = resolve_within_data_dir(root, Path::new("../outside.db"));
        assert!(result.is_err());
    }

    #[test]
    fn rejects_relative_root() {
        let result = resolve_within_data_dir(Path::new("relative/root"), Path::new("notes"));
        assert!(result.is_err());
    }
}
