# Security policy

## Supported versions

The latest released version on the repository's active branch is the primary target for security and data-loss fixes. Older versions may not receive patches.

## Reporting a vulnerability

If you discover a vulnerability (including data corruption, inadvertent loss, injection, or unintended disclosure), please report it responsibly.

1. On GitHub, open the repository's **Security** tab. If **Report a vulnerability** is available, use that private reporting feature.
2. If private vulnerability reporting is not enabled, contact the maintainer through an available private channel listed on their GitHub profile. If no appropriate private channel is available, create a public issue asking the maintainer to enable private reporting, without including exploit details.
3. Include a brief impact description, affected version, reproduction steps with synthetic data, browser/version and proposed fix if known.

Never upload real transaction histories, backup files, browser storage, personal information, tokens or credentials in any report. Redact identifying information from screenshots.

The maintainer aims to acknowledge and investigate reports as time permits; response or resolution deadlines are not guaranteed. Please coordinate disclosure so users have time to update when practicable.

## Threat model and data safety

The application runs in a browser, uses no backend and stores records locally without encryption. Anyone able to access the browser profile or run scripts on the same origin may access the data. Browser storage can be cleared or evicted. The app does not provide authentication, a password vault, guaranteed disaster recovery or secure erasure. Back up regularly, protect downloaded files, use a trusted browser, and deploy from reviewed source.

JSON restoration is potentially destructive by design and requires validation and explicit confirmation. Treat backups as untrusted input and report validation bypasses or cases of silent record loss. CSV export guards user-entered texts against common spreadsheet formula prefixes, but treat exports as sensitive files.
