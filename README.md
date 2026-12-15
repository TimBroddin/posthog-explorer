# 🦔 PostHog Explorer

Open favorite PostHog projects and dashboards from Chrome’s New Tab page, side panel, or toolbar popup.

> **Note:** This project is not affiliated with, endorsed by, or officially connected to PostHog in any way. It's an independent community tool.

![New Tab page with sample projects](assets/newtab.png)

## Open the sidebar

In Chrome 116 or later, select **Open sidebar** on a new tab or click the panel icon next to Settings in the toolbar popup. The panel stays open as you switch tabs in that window. Links from the sidebar open in new tabs. Close it with Chrome’s side panel controls. If the browser cannot open the native panel, Explorer opens a narrow window instead. After updating an unpacked build, reload the extension at `chrome://extensions` and open a fresh tab so Chrome picks up the new permissions.

## Using a new tab

- Choose **Connect PostHog** to open settings, or **Try demo** to explore with temporary sample data.
- In **All projects**, click a project name to open it or **Dashboards** to browse its dashboards. Star any project or dashboard. Future tabs open on **Favorites** once you have favorites.
- Arrange favorites in the popup’s **Starred** tab. All three views use the same local storage and ordering.
- Search covers favorites, projects and cached dashboards. Use **Search dashboards in more projects** to load the remaining dashboards on demand. You can cancel the search. Use **Refresh dashboards** inside a project for newly created dashboards.
- Chrome initially focuses the address bar. Once the page has focus, press `/` to search, ↑ or ↓ to select, Enter to open or Escape to clear. Cmd/Ctrl-click opens a link in another tab.

![Sidebar with sample favorites](assets/sidepanel.png)
![Toolbar popup](assets/popup.png)

## Features

- **Multi-org support** — See all your organizations and projects in one place
- **Quick access** — Jump to any PostHog tool (dashboards, insights, session replay, feature flags, etc.)
- **Dashboard & insight browser** — Expand to see individual dashboards and saved insights per project
- **Bookmark manager** — Star projects, tools, dashboards and insights; drag to reorder items and project groups in the Starred tab
- **Project homepage** — Jump to a project's home with one click from any project row
- **Keyboard quick-launch** — Open the popup with Ctrl+Shift+P / ⌘⇧P, type to filter, Enter to launch; arrow keys navigate everywhere. If the shortcut doesn't bind automatically (e.g. it's taken by another extension or by Chrome on Windows/Linux), set one at chrome://extensions/shortcuts.
- **Recent visits** — Your last 25 visited pages with timestamps, starrable in place
- **Search** — Filter across projects, dashboards, and insights
- **Per-project configuration** — Customize which tools are visible for each project
- **Drag-and-drop ordering** — Reorder organizations and projects in settings
- **Hide projects** — Hide projects or orgs you don't need
- **Flat list mode** — Optionally show all projects without org grouping
- **Light & dark mode** — Follows your OS preference
- **Self-hosted support** — Works with PostHog Cloud and self-hosted instances

## Installation

### Chrome Web Store

Install directly from the [Chrome Web Store](https://chrome.google.com/webstore/detail/gghindipcnifclfhkpbhphjmnfphjjfm).

### Manual install (GitHub Release)

1. Download the latest `chrome-mv3-prod.zip` from the [Releases](https://github.com/TimBroddin/posthog-explorer/releases) page
2. Unzip the file
3. Go to `chrome://extensions` in Chrome
4. Enable **Developer mode** (top right)
5. Click **Load unpacked** and select the unzipped folder

## Setup

1. Open a new tab
2. Click **Connect PostHog** or the settings gear
3. Enter your PostHog instance URL (e.g., `https://eu.posthog.com`)
4. [Create a Personal API key](https://app.posthog.com/settings/user-api-keys) with scopes: `organization:read`, `project:read`, `dashboard:read`, `insight:read`
5. Paste the key and click "Test Connection"
6. Open a new tab to choose favorites

## Development

Built with [Plasmo](https://www.plasmo.com/), React, and TypeScript.

```bash
# Install dependencies
pnpm install

# Start development server (hot reload)
pnpm dev

# Load in Chrome: go to chrome://extensions, enable Developer mode,
# click "Load unpacked", select the build/chrome-mv3-dev folder

# Production build
pnpm build

# Package for store submission
pnpm package
```

## Credits

Created by [Titans of Industry](https://www.titansofindustry.be)

- Hedgehog icon from [Twemoji](https://github.com/twitter/twemoji) (MIT License)
- [DM Sans](https://fontsource.org/fonts/dm-sans) and [Lucide](https://lucide.dev/) icons are bundled locally
- Built with [Plasmo](https://www.plasmo.com/)
- Drag and drop powered by [@dnd-kit](https://dndkit.com/)

## License

MIT
