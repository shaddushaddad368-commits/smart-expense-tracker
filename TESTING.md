# Testing

Use synthetic data only. Do not clear or experiment on your real browser profile without downloading and verifying a full backup first.

## Automated core suite

Run `node --test tests/*.test.cjs` from the repository root on Node.js 20+. It extracts the core script from the actual HTML and covers the original data shape, migration, validation, totals, budgets, backups, CSV safety, write failure and concurrent-change checks.

## Optional browser smoke test

The repository includes an optional Playwright Chromium test script. Install the development tool separately if you have Node on a computer:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser-smoke.cjs
```

Alternatively set `CHROMIUM_PATH` to a valid system Chromium executable. This script was provided but could not be executed in the packaging environment because its Chromium executable was unavailable. The Node suite, including three mock-DOM UI handler tests, passed there. A DOM mock is not a real browser and cannot validate layout, FileReader, downloads, accessibility or Safari-specific behavior.

To test undo, restore a different valid backup over a nonempty tracker, make a small edit, reload and download the pre-restore backup. Restore that file and compare both collections with the earlier values.

## Manual browser checklist

Use a dedicated test profile/origin, ideally current desktop Chromium, Firefox and iPhone Safari.

- Load with empty storage. Check no console errors, no fabricated transactions, SAR displayed.
- Add expense 80.00 and income 200.00 on the selected month; verify income 200, expenses 80, balance 120.
- Edit the expense to 100.00, change a category or date, cancel an edit, delete a transaction with confirmation. Refresh and verify persisted data.
- Set a Food budget of 100.00; test 79.99, 80.00 and 100.00 expenditure. Confirm warning and reached status, edit and remove budget.
- Add transactions across two months. Confirm month switching, category filtering, text search, ordering and dashboard independence from filters.
- Download CSV; open as plain text and in a spreadsheet. Confirm month scope, escaping of `=`, quotes, commas, newlines and non-ASCII text.
- Export JSON. Change data, restore the original JSON, confirm counts, reload. Test cancel and invalid JSON, invalid dates, missing budgets and invalid amounts. Verify data remains unchanged on failure.
- Restore the version 1 example from README. Confirm SAR and exact monthly budget key migration.
- With devtools on a test origin only, seed `expenseTrackerData` and `expenseTrackerBudgets` using the version 1 example, check migration without legacy-key writes, then save and refresh.
- Seed malformed original/current keys and verify blocked editing, recovery download and no implicit overwrite. Test storage denial and quota using a controlled browser test.
- Open two tabs. Save one; the observed storage change should pause editing in the other. Reload.
- Test phone portrait width, large text, tab navigation, labels, focus, inputs, dialogs, scrolling, and actual downloads into Files. A desktop simulation is not a substitute for testing on physical iPhone Safari.
