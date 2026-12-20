# Smart Expense Tracker

A free, local-first personal finance tracker built with HTML, CSS and vanilla JavaScript. Track income and expenses, create monthly category budgets and export or back up your data — without an account, backend or third-party scripts.

**Updating the live website from an iPhone?** Follow the [Safari release guide](IPHONE.md). Keep a separate private backup of your entries.

## Features

- Monthly overview of income, expenses and balance.
- Add, edit and delete dated transactions with categories, descriptions and optional notes.
- Built-in and custom categories; search by description, notes, category or date; filter by type and category; sort by date or amount.
- Monthly budgets with warnings from 80% and a reached/exceeded indicator at 100%.
- Expense breakdown by category with percentages and a graphic.
- Monthly CSV export (the complete selected month, regardless of filters) with escaping for spreadsheet formula injection.
- Complete, validated JSON backup and restore of all months, budgets and the display currency.
- Safe read-only migration from the original SAR data format.
- Responsive interface with keyboard-accessible controls and no third-party resources.

## Getting started

Use the published GitHub Pages website from this repository. If Pages is not enabled, the repository owner can open **Settings → Pages**, choose **Deploy from a branch**, select the desired branch (usually `main`) and **/ (root)**, then save.

To use it locally, download or clone this repository and open `index.html` in a current browser. No build process or dependencies are required. For a predictable local origin, run a static server from the repository directory:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Opening a file directly may cause browser-dependent localStorage behavior.

### Using the tracker

1. Select the reporting month using the month control.
2. Choose **Add transaction**, choose income or expense, enter a positive amount, date and category, then save. Description and notes are optional. A transaction is shown in its own date's month.
3. Use the filters or search to locate transactions. Choose **Edit** or **Delete** on an entry.
4. Under **Monthly budgets**, choose **Set budget** and enter a category and limit. Limits apply to the selected month only. Edit or remove budgets individually. Income does not count toward category spending.
5. In **Backup & settings**, choose **Download CSV** for the entire selected month. Use **Download JSON** for a portable backup of every month and both collections.
6. To restore, choose a JSON backup, review the validated counts, download your current backup first if needed, then confirm. Restoration replaces the active data; it does not merge.

After a successful restore over a readable, nonempty tracker, choose **Download pre-restore backup** to retrieve the previous data. To undo the replacement, select that download under **Choose backup file**. One undo copy stays in the same browser across ordinary edits. Another restore can replace it. Standard exports include the active data only. Raw recovery files can also contain earlier records. If the combined snapshot exceeds browser storage, saving stops and the old data stays in place.

The original currency is SAR. You can change the currency label in settings, but that does not convert historical amounts. The tracker uses two decimal places for all labels; it does not implement currency-specific precision or exchange rates.

## Upgrading an existing installation

**Before publishing this version, download a JSON backup in the old application. Keep that backup somewhere safe outside the app.** Update the website at the same origin (scheme, hostname and port) and using the same browser profile. GitHub Pages project paths can share an origin; do not host another tracker instance with the same keys on that origin.

Version 1 stored an array under `expenseTrackerData` and a budget object under `expenseTrackerBudgets`, with keys such as `2026-12|Food` and decimal SAR amounts. Version 2 reads both original keys before doing any writes. It validates every item and displays compatible data without rewriting either original key. The first successful save writes a single new snapshot under `smartExpenseTracker.v2`; later changes use that snapshot. The original keys remain untouched and are not kept in sync with version 2. Do not switch back and forth between versions.

The original version 1 JSON export is supported:
```json
{
  "version": 1,
  "transactions": [
    {"id":"example-1","description":"Groceries","amount":125.50,"type":"expense","category":"Food","date":"2026-12-20"}
  ],
  "budgets": {"2026-12|Food":500}
}
```

Version 2 stores positive amounts as integer hundredths (e.g. SAR 125.50 becomes `12550`). It requires real calendar dates, unique transaction IDs and unique month/category budgets. Legacy records without IDs receive stable IDs; duplicate legacy IDs are also repaired without removing entries. Invalid or unsupported records block migration rather than being silently discarded. Case variants of the same category are grouped for spending and budget calculations; a legacy backup with conflicting budgets in those variants is rejected for review. Extremely high amounts, additional precision or data beyond 50,000 records per collection are unsupported. Browser storage limits will typically be reached much earlier.

If loading fails, the app pauses editing and normal exports, offers a raw recovery download, and never silently replaces the saved data. A recovery JSON is a diagnostic capture, not a normal backup. If it contains a valid active version 2 snapshot, it can be restored; otherwise keep it private and ask for help with synthetic examples only. Restoring a valid backup over an unreadable version 2 snapshot also saves the old raw snapshot under a separate, uniquely named recovery key before replacement; if this preservation write fails, restoration stops.

## Privacy and limitations

- Financial entries, budgets and settings are stored in localStorage in your browser. The application has no backend, account, analytics, advertising, telemetry, bank integration or external network calls.
- The hosting provider may receive normal HTTP request metadata when serving the static page. The app does not transmit your entries to the host.
- localStorage is **not encrypted** and can be read by scripts on the same origin, someone with access to the browser/device, or browser developer tools. Do not enter bank credentials or highly sensitive identifiers.
- Storage does not automatically sync between browsers, devices, profiles or origins. Private browsing, browser policy, clearing site data, quota, eviction or device failure may make data unavailable. Regular downloaded JSON backups are essential.
- The app detects observed storage changes from other tabs and pauses writes until reload; localStorage is not a database with transaction locking, so avoid editing simultaneously in multiple tabs.
- CSV is a transaction export, not a complete backup. JSON and CSV downloads are unencrypted and contain personal financial information. Store them securely. Spreadsheet formula protection may add a leading apostrophe to dangerous text fields.
- This project is a personal tracking tool, not accounting, tax, financial or investment advice. Amounts are manually entered; there is no bank reconciliation.

## Development and testing

The application is deliberately single-file. CSS, HTML, pure data functions (`tracker-core` script), and browser event/render functions are in `index.html`. Automated core and mock-DOM event-handler tests require Node.js 20 or later, with no dependencies:

```sh
node --test tests/*.test.cjs
```

The repository includes a manual browser smoke-test checklist in [TESTING.md](TESTING.md). GitHub Actions runs the Node tests and a Chromium smoke test on pushes and pull requests. Check the Actions tab for the actual run results; workflow presence is not proof of a passing CI run.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report bugs or suggest features using the repository Issues tab and its templates. Do not attach your real financial records, screenshots with sensitive data, or raw backups.

For security concerns, follow [SECURITY.md](SECURITY.md).

## Roadmap

See [ROADMAP.md](ROADMAP.md) for scoped directions rather than promises or invented adoption metrics.

## License

Released under the [MIT License](LICENSE).
