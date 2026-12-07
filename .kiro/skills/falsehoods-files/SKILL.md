---
name: falsehoods-files
description: Real-world rules for files, paths, filenames, extensions, MIME types, encodings, line endings, atomic writes, symlinks, and change detection. Use whenever building uploads, downloads, imports, backups, file watchers, static servers, archives, or any code that reads or writes paths from users or other systems.
---
# Files, paths, and uploads

Distilled from the falsehoods literature on file paths, CSVs, and file systems. Sources: https://github.com/kdeldycke/awesome-falsehood (Software Engineering; Web), https://yakking.branchable.com/posts/falsehoods-programmers-believe-about-file-paths/, and https://www.fileside.app/blog/2023-03-17_windows-file-paths/.

## FILE-001 [high] Paths are not portable
**Rule:** Do not hard-code `/` or `\`, drive letters, or case sensitivity. Use the platform path API and treat reserved names, length limits, and case-insensitive file systems as real.
**Verify:** Tests handle `C:\`, Unicode names, Windows reserved names, and case-only renames.

## FILE-002 [high] Filenames are bytes, not trusted text
**Rule:** Reject NUL, path separators, `.`/`..`, and control characters in user-supplied names. Normalize Unicode deliberately and never concatenate user input into a path without a containment check.
**Why:** `../../etc/passwd` and `%2e%2e%2f` are still path traversal.
**Verify:** Tests reject `../../etc/passwd`, NUL bytes, and absolute paths; the resolved path stays under the base directory.

## FILE-003 [high] Extensions and MIME types do not prove content
**Rule:** Detect content type from magic bytes and parse it. Never trust the extension or `Content-Type` alone. Serve uploads with `Content-Disposition` and `X-Content-Type-Options: nosniff`.
**Verify:** Tests upload a script named `.png` and a ZIP named `.pdf`; the server classifies by content and refuses execution.

## FILE-004 [medium] `mtime` and size are not change detection
**Rule:** Use content hashes, and fsync where durability matters. `mtime` can be coarse, skewed, or preserved by copies.
**Verify:** Tests modify a file while preserving `mtime` and still detect the change.

## FILE-005 [medium] Encodings and line endings vary
**Rule:** Read and write with explicit encodings, handle UTF-8 BOM, UTF-16, and CRLF/LF/CR. Do not assume one line ending or that a file is valid UTF-8.
**Verify:** Tests round-trip CRLF, a BOM, and invalid UTF-8 bytes without silent corruption.

## FILE-006 [medium] Rename is not atomic everywhere
**Rule:** Write to a temp file on the same file system, fsync, then rename. Do not assume cross-device rename, Windows replace semantics, or durability on crash.
**Verify:** Tests simulate a crash before and after rename and confirm there is no partial target file.

## FILE-007 [high] Links and canonical paths can escape
**Rule:** Resolve symlinks and compare real paths to enforce containment. Hardlinks and case-insensitive file systems can alias the same file.
**Verify:** Tests reject symlink escapes and detect two paths that resolve to the same inode.
