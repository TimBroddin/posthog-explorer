# 🦔 PostHog Explorer

A Chrome extension for quickly navigating your PostHog projects, dashboards, and insights.

> **Note:** This project is not affiliated with, endorsed by, or officially connected to PostHog in any way. It's an independent community tool.

![Screenshot](screenshot.png)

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

1. Click the hedgehog icon in your toolbar
2. Click "Open Settings"
3. Enter your PostHog instance URL (e.g., `https://eu.posthog.com`)
4. [Create a Personal API key](https://app.posthog.com/settings/user-api-keys) with scopes: `organization:read`, `project:read`, `dashboard:read`, `insight:read`
5. Paste the key and click "Test Connection"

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
- Built with [Plasmo](https://www.plasmo.com/)
- Drag and drop powered by [@dnd-kit](https://dndkit.com/)

## License

MIT
