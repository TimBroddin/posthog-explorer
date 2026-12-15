# PostHog Explorer privacy policy

Last updated December 15, 2026

PostHog Explorer is an independent browser extension by Titans of Industry. It helps you open PostHog projects, dashboards, tools and saved insights from your New Tab page, side panel and toolbar.

## What the extension handles

- **Connection details.** When you connect, the extension saves your PostHog instance URL and personal API key in Chrome’s local extension storage. It uses the key as a bearer credential to make read requests directly to the configured instance. Settings save automatically. Check the URL before entering a key. Use a trusted HTTPS instance and remove the old key before changing instances.
- **Workspace information.** The extension reads organization, project, dashboard and saved insight records from PostHog. It keeps names and identifiers, including insight short IDs, so it can display and filter shortcuts. The cache also records refresh times and may include the latest error message.
- **Your choices.** The extension saves favorites, ordering, visibility, expanded projects, tool selections, the last toolbar view, demo preference and refresh interval locally.
- **Recent shortcuts.** To let you reopen a destination, the extension keeps up to 25 distinct PostHog links opened through Explorer, including URLs, labels, project details and times. It does not read Chrome’s general browsing history, inspect unrelated pages or track visits outside Explorer.

## Where the data goes

The extension uses Chrome’s local storage in your browser profile. It does not use Chrome Sync. Anyone with access to that profile may be able to see the key and workspace information. Favorites and recent destinations can appear when a new tab opens.

When configured, the extension contacts the selected PostHog instance on connection, on scheduled refreshes and when you request more data. Search text stays in the extension. Loading more dashboards requests dashboard lists from PostHog and filters them locally. Opening a shortcut takes your browser to the destination. The operator of the PostHog instance handles requests under its own privacy practices.

The extension sends no credentials, workspace information or usage analytics to Titans of Industry. We do not sell this data, use it for advertising or share it with data brokers. The extension uses data only to provide its navigation features.

## Retention and removal

You can unstar shortcuts and change preferences in the extension. Clear the personal API key in Settings to stop future authenticated refreshes after the change saves. This leaves cached names, favorites and recent links on your device. Revoke the key in PostHog to invalidate it. Removing the extension from your Chrome profile clears its local extension storage. It does not remove data held by PostHog or your browser’s own navigation history.

## Contact

For privacy questions, email [tim@broddin.be](mailto:tim@broddin.be). Do not send API keys or private dashboard data.
