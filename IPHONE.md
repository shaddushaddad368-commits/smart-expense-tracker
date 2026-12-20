# Publish from iPhone Safari

## Before you start

Open the existing tracker in the Safari profile where you normally use it. If a tab already shows your data, keep it open and tap **Backup Data** there before reloading. Check Files for the JSON download. Keep this private. Never put a personal backup in GitHub or Codespaces.

## Complete repository in one upload

This route uses GitHub Codespaces to preserve hidden files, tests and folders. Check your available allowance first. Stop if GitHub asks you to accept a charge you do not want.

1. Save the release ZIP as **tracker.zip** in Files. If using Rename and the extension is hidden, enter **tracker**. Leave the archive zipped.
2. Open the existing repository in Safari. On the branch that publishes the website, choose **Code → Codespaces → Create codespace**. Use a fresh workspace. Turn the phone sideways and try **Request Desktop Website** if necessary.
3. In the editor, open Explorer (two sheets of paper). Press and hold the top project folder or blank space in its file list. If **Upload** is available, select only **tracker.zip** from Files. It should appear beside the old index.html. Do not commit the archive.
4. From the editor menu choose **Terminal → New Terminal**. Paste this whole line once and press Return.

```sh
git switch -c tracker-v2-1 && unzip -o tracker.zip && npm test && git add -- index.html *.md LICENSE package.json .gitignore .nojekyll .github tests && git diff --cached --stat
```

The command creates a separate branch, extracts the files, runs the tests and lists the proposed changes. It does not publish. If it stops, do not commit. Check for 24 passing tests and make sure the list contains only project files. Preserve existing copyright notices if your repository has a different license attribution.

5. Open **Source Control**, enter **Upgrade Smart Expense Tracker to 2.1**, then choose **Commit** for the staged files and **Publish Branch**. If GitHub blocks a workflow update, stop and review repository permissions. Do not paste credentials into scripts.
6. Return to the repository, select **Compare & pull request**, then **Create pull request**. Check the changes and test results. Merge into your publishing branch when ready. Stop the codespace when finished.

## If the mobile editor is unavailable

The standalone index.html contains the entire working app. For a website-only update, open the existing repository at its root and choose **Add file → Upload files → choose your files**. Select only the downloaded index.html. Check that it replaces the existing file in the publishing folder. Commit to a new branch and review the pull request. This shortcut does not install the contributor files. Use a desktop or Codespaces for the complete repository when available. Uploading a ZIP to the ordinary repository page does not extract it.

## Verify the update

After Pages redeploys, open your original website in the same normal Safari profile. Look for the version 2.1.0 footer. Choose a month with known entries. Compare income, expenses and budget limits. If something is missing, avoid adding entries or clearing storage. Download a recovery copy first. Check the original website address and Safari profile. If needed, choose **Backup & settings → Choose backup file**, pick your old JSON, verify the dates and counts and only then approve replacement. Keep regular external backups.
