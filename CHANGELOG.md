# Changelog

## 2.1.0 — release candidate

- Added a downloadable pre-restore snapshot and date range preview, including an explicit warning for empty imports.
- Kept the original SAR format and both original storage keys. Tightened validation for malformed budgets, amounts and incomplete records.
- Added quick entry, a current-month shortcut, mobile navigation and batches of 40 transaction rows.
- Added migration, import and recovery tests and a Chromium check for GitHub Actions.

## 2.0.0 — proposed consolidated release

- Modern responsive dashboard, category visualization and accessible forms.
- Improved transaction search, filtering, sorting, editing and notes.
- Budget editing and monthly warnings at 80% and 100%.
- SAR default retained; optional display currency label.
- Read-only legacy migration; unified validated storage snapshot with write-failure handling and conflict checks.
- Validated version 1 and version 2 JSON restoration, explicit confirmation, raw recovery export and CSV formula protection.
- Repository documentation, contribution guidelines, security policy, issue/PR templates and automated core tests.

This describes the packaged source; deployment and tagging are the maintainer's responsibility.
