# PostHog Explorer — Bookmark Manager & Quick-Launch Design

**Date:** 2026-07-10
**Status:** Approved for planning

## Goal

Make the Starred tab a first-class bookmark manager and the popup a fast
quick-launch surface. The user's core job is "jump to saved things fast" —
the Starred tab is the real home screen. Also close the most-requested gap:
opening a project's homepage.

## Scope

In scope:

1. Star projects and per-project tool links (in addition to dashboards/insights).
2. Home button on project rows that opens the project homepage.
3. Drag-reorder starred items within project groups, and the groups themselves.
4. Search box on the Starred tab.
5. Keyboard quick-launch: global shortcut to open the popup, arrow-key
   navigation + Enter across all tabs, search-then-Enter flow.
6. Star toggles everywhere a starrable thing appears (incl. Recent rows).
7. Recents polish: relative timestamps, cap 10 → 25, star shortcut on rows.
8. General polish: hover/focus states, empty-state copy, subtle transitions,
   updated demo-mode data.
9. Targeted refactor: split `popup.tsx` (509 lines) into focused components.

Out of scope (explicitly deferred):

- Feature-flags foldout / starrable flags.
- Arbitrary URL capture ("star current page").
- Command-palette-first UI rebuild.
- Custom named bookmark sections.

## Approach decision

**Extend in place** (chosen over a generic-bookmark rewrite and a
command-palette rebuild): extend the existing `StarredItem` union, keep URLs
computed at render time from `instanceUrl` (robust to instance changes, no
migration for existing stars), use array order as ordering source of truth,
reuse dnd-kit which is already a dependency.

## Data model & storage

### StarredItem (lib/types.ts)

Widen the existing interface — no migration needed:

```ts
interface StarredItem {
  type: "dashboard" | "insight" | "project" | "tool"
  projectId: number
  projectName: string
  itemId: number | string   // dashboard/insight id; projectId for projects; toolId ("replay") for tools
  itemName: string          // display name
  shortId?: string          // insights only
}
```

### lib/starring.ts (new)

Centralizes starring logic currently scattered in popup.tsx:

- `starKey(item): string` — unique identity (`${type}:${projectId}:${itemId}`)
  used for dedup, lookup, and toggle.
- `starUrl(item, instanceUrl): string` — render-time URL building:
  - dashboard → `/project/{projectId}/dashboard/{itemId}`
  - insight → `/project/{projectId}/insights/{shortId}`
  - project → `/project/{projectId}` (the homepage)
  - tool → `/project/{projectId}/{TOOLS path for toolId}`
- `starIcon(item): string` — 📊 dashboard, 💡 insight, 🏠 project,
  tool's own emoji from `TOOLS`.

### Ordering

- Item order within a project group = order of those items in the
  `settings.starredItems` array. Dragging splices the array and saves.
- Group order = new `starredProjectOrder: number[]` in `Settings`
  (default `[]`). Groups not listed appear after listed ones, in
  first-starred order.

### RecentItem

Gains `starRef?: StarredItem`. Set whenever a link is opened from the popup
(we always know the starrable identity at click time). Recent rows with a
`starRef` show a star toggle; legacy rows without one show none.
`MAX_RECENTS` 10 → 25.

### Settings

One new field: `starredProjectOrder: number[]` (added to `DEFAULT_SETTINGS`).
All changes are backward compatible — `getSettings()` already merges defaults.

## UI & interactions

### Project row (All tab)

- Row click still expands/collapses (unchanged muscle memory).
- On hover, two icon buttons fade in before the chevron:
  - **☆** star/unstar the project (starred → ★ always visible).
  - **↗** open the project homepage (`/project/{id}`); records a recent
    with icon 🏠 and `starRef` of type `project`.
- Both buttons `stopPropagation` so they don't toggle expansion.

### Tool tiles

- Hover-reveal ☆ in the top-right corner of each tile; starred tools show ★
  persistently. Clicking the star doesn't navigate.

### Dashboards / insights foldouts

- Unchanged (already have star toggles).

### Starred tab

- Search box at top, autofocused when the tab is active. Filters across
  item name + project name. Case-insensitive substring, same as All tab.
- Project groups with section headers (current visual style).
- dnd-kit drag-and-drop: rows reorder within their group; groups reorder by
  dragging their header. Drag disabled while a search filter is active.
- Rows: `starIcon` + name + ★ (unstar). Project rows read "🏠 {project name}".
- Clicking a row opens `starUrl` and records a recent (with `starRef`).

### Recent tab

- Right-aligned relative timestamp per row (`formatTimeAgo`, already in
  lib/utils.ts).
- ☆ toggle on rows that carry a `starRef`.
- Cap 25.

### Empty states & polish

- Starred empty state: "Nothing starred yet. Hover any project, tool,
  dashboard or insight and press ☆."
- Consistent hover/focus/selection states across all row types.
- Subtle transitions on foldouts and hover-reveals (CSS only, ~120ms).
- Demo mode (`DEMO_SETTINGS`, `DEMO_RECENTS`) updated to include a starred
  project, a starred tool, and timestamped recents so screenshots show the
  new features.

## Keyboard quick-launch

### Global shortcut

`manifest.commands` entry binding `_execute_action` with suggested key
**Ctrl+Shift+P** (Windows/Linux) / **Command+Shift+P** (macOS), configured
via the `manifest` key in package.json (Plasmo passes it through).
Users can rebind at `chrome://extensions/shortcuts`. Combined with the
existing last-active-tab persistence, the core flow is ⌘⇧P → type → Enter.

### In-popup navigation — hooks/useKeyboardNav.ts (new)

- **↑/↓** move a highlighted selection through the visible, openable rows of
  the active tab (all three tabs). Selection wraps at list ends and scrolls
  into view.
- **Enter** opens the selected row (same handler as click, records recent).
- While typing in a search box, the first result is auto-selected so
  search → Enter works without arrows.
- **←/→** switch tabs only when the focused search input is empty (caret
  movement wins otherwise).
- Selection styled with the PostHog-orange highlight used for hover.

## Architecture

Split `popup.tsx` into:

- `popup.tsx` — shell: data loading, settings/cache state, tab state,
  shared handlers (open link, toggle star).
- `components/Header.tsx`
- `components/ProjectCard.tsx` (incl. tool grid + foldouts)
- `components/StarredTab.tsx` (incl. dnd-kit wiring + search)
- `components/RecentTab.tsx`
- `hooks/useKeyboardNav.ts`
- `lib/starring.ts`

`popup.css` stays the single stylesheet, extended for new affordances.

## Error handling

- Starring, ordering, and recents are chrome.storage-only — no new API
  calls, no new failure modes.
- Demo mode: star toggles and drag reorders update local state only
  (no persistence), matching the existing demo-mode pattern.
- Rows whose tool id no longer exists in `TOOLS` (future-proofing) render
  with a fallback 🔗 icon and still open their URL.

## Testing

- Unit tests for pure logic: `starKey` / `starUrl` / `starIcon`, and the
  group-ordering (sort by `starredProjectOrder` with append semantics).
  Runner: `bun test` (no runner is configured in the repo today; bun runs
  TypeScript test files directly with zero config).
- Manual verification pass in a dev build (`pnpm dev`): star each type,
  reorder groups and rows, homepage button, keyboard flow end-to-end
  (shortcut → search → Enter), Recent star toggles, demo mode.
- No UI test harness exists in the repo; not adding one this round.
