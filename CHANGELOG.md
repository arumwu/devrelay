# Changelog

Notable AgentRelay changes are recorded here. Dates use the Taiwan calendar date of the release work.

## 0.5.0 - 2026-08-01

### Added

- A local content inbox for inline text, URL references, and workspace-local files.
- SHA-256 source deduplication, content-addressed attachment copies, and FTS5 content search.
- Four MCP tools: `ingest_content`, `search_content`, `review_content`, and `promote_content_to_task`.
- Four matching CLI commands: `ingest-content`, `search-content`, `review-content`, and `promote-content`.
- Immediate extraction for small text-based files; binary files remain pending for a future processor unless extracted text is supplied by the caller.

### Changed

- Context packs can include reviewed or promoted source material, clearly wrapped as untrusted content.
- Project status reports content-processing and review-state counts.
- The package and CLI descriptions now include reviewed content intake.

### Security

- New content stays outside context packs and cannot create a task until explicitly approved.
- Task promotion requires an approved summary or a caller-supplied description and is idempotent.
- File intake rejects paths outside the workspace, symlink escapes, AgentRelay and Git internals, credential-like paths, and files larger than 25 MiB.
- Stored URL references remove embedded credentials, fragments, and credential-like query parameters.
- Copied attachments use mode `0600`; raw bytes are preserved and are not secret-redacted or malware-scanned.
- Updated the MCP SDK and path-matching dependency minimums, including audited transitive fixes for Hono, `fast-uri`, and `brace-expansion`.

### Not included

- URL downloading, OCR, PDF parsing, transcription, mobile shortcuts, and connector adapters remain future work.
