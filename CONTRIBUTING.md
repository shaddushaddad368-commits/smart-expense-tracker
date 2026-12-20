# Contributing

Thank you for helping improve Smart Expense Tracker. Contributions may include fixes, accessibility feedback, translation proposals, documentation, UX improvements and test cases. The goal is a dependable, simple, privacy-respecting tool.

## Before starting

- Search existing issues and discussions before filing a duplicate.
- Use the bug or feature issue template. For larger changes, open an issue and discuss the scope before implementing.
- Use made-up transactions and budgets. Do not share real financial data, credentials or backups.
- Keep proposals appropriate for a small dependency-free, local-first app.

## Local development

1. Fork the repository (outside contributors) or create a branch if you have write access.
2. Clone or download the repository.
3. Open `index.html` or run `python3 -m http.server 8000`.
4. Make the smallest coherent change that solves the issue.
5. Run `node --test tests/*.test.cjs` with Node.js 20 or later. Add regression tests for data, migration and backup behavior where appropriate.
6. Work through relevant checks in [TESTING.md](TESTING.md).
7. Commit descriptive changes, push your branch and open a pull request with the provided template.

## Review checklist

- Do not introduce external services, tracking, dependencies or build steps without prior discussion.
- Never write migrated, imported or edited data before it passes validation. Keep the original version 1 keys intact. Treat storage exceptions as data-safety issues.
- Preserve existing features and data format compatibility, or propose an explicit backward-compatible migration.
- Render untrusted data with safe DOM text APIs; never place it in HTML strings.
- Keep keyboard navigation, focus, accessible labels, status announcements and small-screen layout functional.
- Explain tests actually run and remaining limitations. AI assistance is welcome, but contributors must understand, review and test their changes.
- Include documentation changes for user-visible behaviors.

Maintainership is voluntary. Review times may vary. A contribution is not guaranteed to be accepted. By submitting a contribution, you agree it may be distributed under the project's MIT License and confirm you have the right to submit it.
