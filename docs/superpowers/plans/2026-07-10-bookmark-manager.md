# Bookmark Manager & Quick-Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Starred tab into a first-class bookmark manager (star projects and tools, drag-reorder, search) with keyboard quick-launch and a project-homepage button.

**Architecture:** Extend the existing `StarredItem` model in place (no migration; URLs computed at render time from `instanceUrl`). New `lib/starring.ts` centralizes star identity/URL/icon/ordering logic. `popup.tsx` (509 lines) splits into focused components. dnd-kit (already a dependency, used in options.tsx) powers reordering.

**Tech Stack:** Plasmo 0.90 (Chrome MV3), React 18, TypeScript, @dnd-kit, chrome.storage.local. Tests: `bun test` for pure lib logic only.

**Spec:** `docs/superpowers/specs/2026-07-10-bookmark-manager-design.md`

## Global Constraints

- Build with `pnpm build` (Plasmo); dev server is `pnpm dev`. The build doubles as the typecheck gate — it must succeed at the end of every task.
- Tests run with `bun test` (zero config; the repo has no other runner). Only pure lib logic gets unit tests — no UI test harness this round.
- Code style: no semicolons, double quotes, 2-space indent (existing prettier config). Run `pnpm exec prettier --write <changed files>` before each commit.
- No new runtime dependencies.
- All storage changes must be backward compatible: existing `starredItems`, `recents`, and `settings` in users' chrome.storage must keep working without migration. `getSettings()` already merges `DEFAULT_SETTINGS` over stored values — new settings fields need a default there.
- Demo mode (`settings.demoMode`) must never persist to storage: state updates are local-only (existing pattern in popup.tsx handlers).
- Import alias: `~` maps to the project root (`~lib/...`, `~components/...`, `~hooks/...`).
- popup.tsx uses `React.MouseEvent` in type positions without importing React (Plasmo provides the global type). Follow that pattern.
- All React hooks in popup.tsx must appear before the early-return guards (`if (loading) return ...` etc.).

---

### Task 1: Starring lib — types, key/URL/icon, group ordering

**Files:**
- Modify: `lib/types.ts` (StarredItem, RecentItem, Settings)
- Modify: `lib/constants.ts` (DEFAULT_SETTINGS, DEMO_SETTINGS)
- Create: `lib/starring.ts`
- Test: `lib/starring.test.ts`

**Interfaces:**
- Consumes: `TOOLS` from `lib/constants.ts` (`{ id, name, icon, path }[]`), existing types.
- Produces (later tasks rely on these exact names):
  - `StarredItem` with `type: "dashboard" | "insight" | "project" | "tool"` and `itemId: number | string`
  - `RecentItem.starRef?: StarredItem`
  - `Settings.starredProjectOrder: number[]`
  - `starKey(item: Pick<StarredItem, "type" | "projectId" | "itemId">): string`
  - `starUrl(item: StarredItem, instanceUrl: string): string`
  - `starIcon(item: StarredItem): string`
  - `orderStarredGroups(items: StarredItem[], projectOrder: number[]): StarredGroup[]`
  - `interface StarredGroup { projectId: number; projectName: string; items: StarredItem[] }`

- [ ] **Step 1: Widen the types**

In `lib/types.ts`, replace the `StarredItem` interface:

```ts
export interface StarredItem {
  type: "dashboard" | "insight" | "project" | "tool"
  projectId: number
  projectName: string
  itemId: number | string // dashboard/insight id; projectId for projects; toolId ("replay") for tools
  itemName: string        // display name
  shortId?: string        // insights only
}
```

Replace the `RecentItem` interface:

```ts
export interface RecentItem {
  name: string
  url: string
  icon: string
  projectName: string
  timestamp: number
  starRef?: StarredItem // starrable identity, set when opened from the popup
}
```

Add one field to the `Settings` interface, after `starredItems`:

```ts
  starredProjectOrder: number[] // ordered project IDs for Starred-tab groups — unlisted groups appear after
```

- [ ] **Step 2: Add defaults**

In `lib/constants.ts`, add to `DEFAULT_SETTINGS` (after `starredItems: []`):

```ts
  starredProjectOrder: [],
```

Add the same `starredProjectOrder: [],` to `DEMO_SETTINGS` (after its `starredItems` array).

- [ ] **Step 3: Write the failing tests**

Create `lib/starring.test.ts`:

```ts
import { describe, expect, test } from "bun:test"

import { orderStarredGroups, starIcon, starKey, starUrl } from "./starring"
import type { StarredItem } from "./types"

const dash: StarredItem = { type: "dashboard", projectId: 1, projectName: "P1", itemId: 42, itemName: "KPIs" }
const insight: StarredItem = { type: "insight", projectId: 1, projectName: "P1", itemId: 7, itemName: "WAU", shortId: "abc123" }
const proj: StarredItem = { type: "project", projectId: 2, projectName: "P2", itemId: 2, itemName: "P2" }
const tool: StarredItem = { type: "tool", projectId: 1, projectName: "P1", itemId: "replay", itemName: "Session Replay" }

describe("starKey", () => {
  test("unique per type/project/item", () => {
    expect(starKey(dash)).toBe("dashboard:1:42")
    expect(starKey(tool)).toBe("tool:1:replay")
    expect(starKey(dash)).not.toBe(starKey(insight))
  })
})

describe("starUrl", () => {
  const base = "https://eu.posthog.com"
  test("dashboard", () => {
    expect(starUrl(dash, base)).toBe("https://eu.posthog.com/project/1/dashboard/42")
  })
  test("insight uses shortId", () => {
    expect(starUrl(insight, base)).toBe("https://eu.posthog.com/project/1/insights/abc123")
  })
  test("project homepage", () => {
    expect(starUrl(proj, base)).toBe("https://eu.posthog.com/project/2")
  })
  test("tool resolves path from TOOLS", () => {
    expect(starUrl(tool, base)).toBe("https://eu.posthog.com/project/1/replay")
  })
  test("strips trailing slash from instance URL", () => {
    expect(starUrl(proj, "https://eu.posthog.com/")).toBe("https://eu.posthog.com/project/2")
  })
  test("unknown tool id falls back to project homepage", () => {
    expect(starUrl({ ...tool, itemId: "gone" }, base)).toBe("https://eu.posthog.com/project/1")
  })
})

describe("starIcon", () => {
  test("icons by type", () => {
    expect(starIcon(dash)).toBe("📊")
    expect(starIcon(insight)).toBe("💡")
    expect(starIcon(proj)).toBe("🏠")
    expect(starIcon(tool)).toBe("🎬") // Session Replay's icon in TOOLS
  })
  test("unknown tool id falls back to link icon", () => {
    expect(starIcon({ ...tool, itemId: "gone" })).toBe("🔗")
  })
})

describe("orderStarredGroups", () => {
  const items: StarredItem[] = [
    { type: "dashboard", projectId: 10, projectName: "Alpha", itemId: 1, itemName: "A1" },
    { type: "dashboard", projectId: 20, projectName: "Beta", itemId: 2, itemName: "B1" },
    { type: "insight", projectId: 10, projectName: "Alpha", itemId: 3, itemName: "A2", shortId: "x" }
  ]
  test("groups by project, preserving item array order within groups", () => {
    const groups = orderStarredGroups(items, [])
    expect(groups.map((g) => g.projectId)).toEqual([10, 20])
    expect(groups[0].items.map((i) => i.itemName)).toEqual(["A1", "A2"])
  })
  test("orders groups by starredProjectOrder", () => {
    const groups = orderStarredGroups(items, [20, 10])
    expect(groups.map((g) => g.projectId)).toEqual([20, 10])
  })
  test("unlisted groups append after listed ones, in first-starred order", () => {
    const more: StarredItem[] = [
      ...items,
      { type: "dashboard", projectId: 30, projectName: "Gamma", itemId: 4, itemName: "C1" }
    ]
    const groups = orderStarredGroups(more, [30])
    expect(groups.map((g) => g.projectId)).toEqual([30, 10, 20])
  })
})
```

- [ ] **Step 4: Run tests to verify they fail**

Run: `bun test lib/starring.test.ts`
Expected: FAIL — `Cannot find module './starring'` (or equivalent resolution error).

- [ ] **Step 5: Implement lib/starring.ts**

```ts
import { TOOLS } from "./constants"
import type { StarredItem } from "./types"

export interface StarredGroup {
  projectId: number
  projectName: string
  items: StarredItem[]
}

export function starKey(item: Pick<StarredItem, "type" | "projectId" | "itemId">): string {
  return `${item.type}:${item.projectId}:${item.itemId}`
}

export function starUrl(item: StarredItem, instanceUrl: string): string {
  const base = `${instanceUrl.replace(/\/$/, "")}/project/${item.projectId}`
  switch (item.type) {
    case "dashboard":
      return `${base}/dashboard/${item.itemId}`
    case "insight":
      return `${base}/insights/${item.shortId}`
    case "project":
      return base
    case "tool": {
      const tool = TOOLS.find((t) => t.id === item.itemId)
      return tool ? `${base}/${tool.path}` : base
    }
  }
}

export function starIcon(item: StarredItem): string {
  switch (item.type) {
    case "dashboard":
      return "📊"
    case "insight":
      return "💡"
    case "project":
      return "🏠"
    case "tool":
      return TOOLS.find((t) => t.id === item.itemId)?.icon ?? "🔗"
  }
}

export function orderStarredGroups(
  items: StarredItem[],
  projectOrder: number[]
): StarredGroup[] {
  const groups: StarredGroup[] = []
  const byId = new Map<number, StarredGroup>()
  for (const item of items) {
    let group = byId.get(item.projectId)
    if (!group) {
      group = { projectId: item.projectId, projectName: item.projectName, items: [] }
      byId.set(item.projectId, group)
      groups.push(group)
    }
    group.items.push(item)
  }
  // Array.prototype.sort is stable: -1/-1 pairs keep first-starred order
  return groups.sort((a, b) => {
    const ai = projectOrder.indexOf(a.projectId)
    const bi = projectOrder.indexOf(b.projectId)
    if (ai === -1 && bi === -1) return 0
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `bun test lib/starring.test.ts`
Expected: PASS — 12 tests.

- [ ] **Step 7: Verify the extension still compiles**

popup.tsx still compares `s.type === item.type && ...` on the widened type — that stays valid TS. Run: `pnpm build`
Expected: `Finished in ...` with no TypeScript errors.

- [ ] **Step 8: Commit**

```bash
pnpm exec prettier --write lib/types.ts lib/constants.ts lib/starring.ts lib/starring.test.ts
git add lib/types.ts lib/constants.ts lib/starring.ts lib/starring.test.ts
git commit -m "feat: widen StarredItem to projects/tools, add starring lib"
```

---

### Task 2: Split popup.tsx into components, unify open-item handling

**Files:**
- Create: `components/Header.tsx`
- Create: `components/ProjectCard.tsx`
- Create: `components/StarredTab.tsx`
- Create: `components/RecentTab.tsx`
- Modify: `popup.tsx` (full rewrite of the shell)

**Interfaces:**
- Consumes: everything from Task 1 (`starKey`, `starUrl`, `starIcon`, `orderStarredGroups`).
- Produces (later tasks modify these components and rely on these exact props):
  - `Header({ onSettings: () => void })`
  - `ProjectCard({ project, expanded, loading, showDashboards, showInsights, visibleTools, instanceUrl, isStarred, onToggle, onToggleDashboards, onToggleInsights, onToggleStar, onOpenItem })`
  - `StarredTab({ settings, isStarred, onOpenItem, onToggleStar })`
  - `RecentTab({ recents, onOpenRecent })`
  - popup.tsx handlers: `handleOpenItem(e: React.MouseEvent | null, item: StarredItem)`, `handleOpenRecent(e: React.MouseEvent | null, item: RecentItem)`, `handleToggleStar(item: StarredItem)`, `isStarred(item: StarredItem): boolean`
- Behavior change (intended): recents saved from now on carry `starRef`; `buildUrl` and the old 5-arg `handleOpenLink` are deleted.

- [ ] **Step 1: Create components/Header.tsx**

```tsx
export function Header({ onSettings }: { onSettings: () => void }) {
  return (
    <div className="header">
      <span className="header-logo">🦔</span>
      <span className="header-title">PostHog Explorer</span>
      <button className="header-settings" onClick={onSettings} title="Settings">
        ⚙
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create components/ProjectCard.tsx**

Same rendering as today's inline `ProjectCard`, but links/stars are expressed as `StarredItem`s and URLs come from `starUrl`:

```tsx
import { TOOLS } from "~lib/constants"
import { starUrl } from "~lib/starring"
import type { CachedProject, Dashboard, Insight, StarredItem, ToolDefinition } from "~lib/types"

export function ProjectCard({
  project,
  expanded,
  loading,
  showDashboards,
  showInsights,
  visibleTools,
  instanceUrl,
  isStarred,
  onToggle,
  onToggleDashboards,
  onToggleInsights,
  onToggleStar,
  onOpenItem
}: {
  project: CachedProject
  expanded: boolean
  loading: boolean
  showDashboards: boolean
  showInsights: boolean
  visibleTools: string[]
  instanceUrl: string
  isStarred: (item: StarredItem) => boolean
  onToggle: () => void
  onToggleDashboards: () => void
  onToggleInsights: () => void
  onToggleStar: (item: StarredItem) => void
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
}) {
  const tools = TOOLS.filter((t) => visibleTools.includes(t.id))

  const toolItem = (tool: ToolDefinition): StarredItem => ({
    type: "tool",
    projectId: project.id,
    projectName: project.name,
    itemId: tool.id,
    itemName: tool.name
  })
  const dashboardItem = (d: Dashboard): StarredItem => ({
    type: "dashboard",
    projectId: project.id,
    projectName: project.name,
    itemId: d.id,
    itemName: d.name
  })
  const insightItem = (i: Insight): StarredItem => ({
    type: "insight",
    projectId: project.id,
    projectName: project.name,
    itemId: i.id,
    itemName: i.name,
    shortId: i.shortId
  })

  return (
    <div className="project-card">
      <div className="project-header" onClick={onToggle}>
        <span className="project-name">{project.name}</span>
        <span className="project-chevron">{expanded ? "▼" : "▶"}</span>
      </div>

      {expanded && (
        <div className="project-content">
          <div className="tool-grid">
            {tools.map((tool) => {
              if (tool.id === "dashboards") {
                return (
                  <a
                    key={tool.id}
                    className="tool-link"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      onToggleDashboards()
                    }}>
                    {tool.icon} {tool.name} {showDashboards ? "▴" : "▾"}
                  </a>
                )
              }
              if (tool.id === "insights") {
                return (
                  <a
                    key={tool.id}
                    className="tool-link"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      onToggleInsights()
                    }}>
                    {tool.icon} {tool.name} {showInsights ? "▴" : "▾"}
                  </a>
                )
              }
              const item = toolItem(tool)
              return (
                <a
                  key={tool.id}
                  className="tool-link"
                  href={starUrl(item, instanceUrl)}
                  onClick={(e) => onOpenItem(e, item)}>
                  {tool.icon} {tool.name}
                </a>
              )
            })}
          </div>

          {loading && <div className="spinner">Loading details...</div>}

          {showDashboards && project.dashboards && project.dashboards.length > 0 && (
            <div className="foldout">
              <div className="foldout-header">Dashboards</div>
              {project.dashboards.map((dashboard) => {
                const item = dashboardItem(dashboard)
                const starred = isStarred(item)
                return (
                  <div key={dashboard.id} className="foldout-row">
                    <a
                      className="foldout-item"
                      href={starUrl(item, instanceUrl)}
                      onClick={(e) => onOpenItem(e, item)}>
                      {dashboard.name}
                    </a>
                    <button
                      className={`star-btn ${starred ? "is-starred" : ""}`}
                      onClick={() => onToggleStar(item)}
                      title={starred ? "Unstar" : "Star"}>
                      {starred ? "★" : "☆"}
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {showInsights && project.insights && project.insights.length > 0 && (
            <div className="foldout">
              <div className="foldout-header">Product Analytics</div>
              {project.insights.map((insight) => {
                const item = insightItem(insight)
                const starred = isStarred(item)
                return (
                  <div key={insight.id} className="foldout-row">
                    <a
                      className="foldout-item"
                      href={starUrl(item, instanceUrl)}
                      onClick={(e) => onOpenItem(e, item)}>
                      {insight.name}
                    </a>
                    <button
                      className={`star-btn ${starred ? "is-starred" : ""}`}
                      onClick={() => onToggleStar(item)}
                      title={starred ? "Unstar" : "Star"}>
                      {starred ? "★" : "☆"}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create components/StarredTab.tsx**

Renders all four star types via the Task 1 helpers (project/tool stars already render correctly here even though nothing creates them yet):

```tsx
import { orderStarredGroups, starIcon, starKey, starUrl } from "~lib/starring"
import type { Settings, StarredItem } from "~lib/types"

export function StarredTab({
  settings,
  isStarred,
  onOpenItem,
  onToggleStar
}: {
  settings: Settings
  isStarred: (item: StarredItem) => boolean
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
  onToggleStar: (item: StarredItem) => void
}) {
  const groups = orderStarredGroups(settings.starredItems, settings.starredProjectOrder)

  if (groups.length === 0) {
    return (
      <div className="no-results">
        Nothing starred yet. Hover any project, tool, dashboard or insight and press ☆.
      </div>
    )
  }

  return (
    <>
      {groups.map((group) => (
        <div key={group.projectId}>
          <div className="section-header">{group.projectName}</div>
          <div className="recents">
            {group.items.map((item) => (
              <div key={starKey(item)} className="starred-row">
                <a
                  className="recent-item"
                  href={starUrl(item, settings.instanceUrl)}
                  onClick={(e) => onOpenItem(e, item)}>
                  <span className="recent-icon">{starIcon(item)}</span>
                  <span className="recent-name">{item.itemName}</span>
                </a>
                <button className="star-btn is-starred" onClick={() => onToggleStar(item)} title="Unstar">
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
```

- [ ] **Step 4: Create components/RecentTab.tsx**

```tsx
import type { RecentItem } from "~lib/types"

export function RecentTab({
  recents,
  onOpenRecent
}: {
  recents: RecentItem[]
  onOpenRecent: (e: React.MouseEvent | null, item: RecentItem) => void
}) {
  if (recents.length === 0) {
    return <div className="no-results">No recent visits yet</div>
  }
  return (
    <div className="recents" style={{ padding: "8px 14px" }}>
      {recents.map((item, i) => (
        <a key={i} className="recent-item" href={item.url} onClick={(e) => onOpenRecent(e, item)}>
          <span className="recent-icon">{item.icon}</span>
          <span className="recent-name">{item.name}</span>
          <span className="recent-project">{item.projectName}</span>
        </a>
      ))}
    </div>
  )
}
```

- [ ] **Step 5: Rewrite popup.tsx as the shell**

Full new content of `popup.tsx`:

```tsx
import { useCallback, useEffect, useMemo, useState } from "react"

import { Header } from "~components/Header"
import { ProjectCard } from "~components/ProjectCard"
import { RecentTab } from "~components/RecentTab"
import { StarredTab } from "~components/StarredTab"
import { fetchProjectDetails } from "~lib/api"
import { DEMO_DATA, DEMO_RECENTS, TOOLS } from "~lib/constants"
import { starIcon, starKey, starUrl } from "~lib/starring"
import {
  addRecent,
  getCachedData,
  getRecents,
  getSettings,
  saveCachedData,
  saveSettings,
  toggleExpandedProject
} from "~lib/storage"
import type {
  CachedData,
  CachedOrganization,
  CachedProject,
  RecentItem,
  Settings,
  StarredItem
} from "~lib/types"
import { formatTimeAgo } from "~lib/utils"

import "./popup.css"

function Popup() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [cache, setCache] = useState<CachedData | null>(null)
  const [recents, setRecents] = useState<RecentItem[]>([])
  const [expandedProjects, setExpandedProjects] = useState<number[]>([])
  const [loadingProjects, setLoadingProjects] = useState<Set<number>>(new Set())
  const [showDashboards, setShowDashboards] = useState<Set<number>>(new Set())
  const [showInsights, setShowInsights] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTabState] = useState<"all" | "starred" | "recent">("all")

  const demoMode = settings?.demoMode ?? false

  const setActiveTab = useCallback(
    (tab: "all" | "starred" | "recent") => {
      setActiveTabState(tab)
      if (!demoMode) chrome.storage.local.set({ activePopupTab: tab })
    },
    [demoMode]
  )

  useEffect(() => {
    async function load() {
      const [s, c, r, tabResult] = await Promise.all([
        getSettings(),
        getCachedData(),
        getRecents(),
        chrome.storage.local.get("activePopupTab")
      ])
      if (tabResult.activePopupTab) setActiveTabState(tabResult.activePopupTab)
      if (s.demoMode) {
        setSettings(s)
        setCache(DEMO_DATA)
        setRecents(DEMO_RECENTS)
        setExpandedProjects(s.expandedProjects.length > 0 ? s.expandedProjects : [1001])
      } else {
        setSettings(s)
        setCache(c)
        setRecents(r)
        setExpandedProjects(s.expandedProjects)
      }
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.settings?.newValue) {
        const newSettings = changes.settings.newValue as Settings
        setSettings(newSettings)
        if (newSettings.demoMode) {
          setCache(DEMO_DATA)
          setRecents(DEMO_RECENTS)
          setExpandedProjects(
            newSettings.expandedProjects.length > 0 ? newSettings.expandedProjects : [1001]
          )
        }
      }
      if (changes.cachedData?.newValue && !demoMode) setCache(changes.cachedData.newValue)
      if (changes.recents?.newValue && !demoMode) setRecents(changes.recents.newValue)
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [demoMode])

  const handleOpenSettings = useCallback(() => {
    chrome.runtime.openOptionsPage()
  }, [])

  const handleToggleProject = useCallback(
    async (projectId: number) => {
      if (demoMode) {
        setExpandedProjects((prev) =>
          prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
        )
        return
      }
      const newExpanded = await toggleExpandedProject(projectId)
      setExpandedProjects(newExpanded)
      if (newExpanded.includes(projectId) && settings && cache) {
        const project = cache.organizations.flatMap((o) => o.projects).find((p) => p.id === projectId)
        if (project && !project.dashboards) {
          setLoadingProjects((prev) => new Set([...prev, projectId]))
          try {
            const details = await fetchProjectDetails(settings.instanceUrl, settings.apiKey, projectId)
            const updated: CachedData = {
              ...cache,
              organizations: cache.organizations.map((org) => ({
                ...org,
                projects: org.projects.map((p) =>
                  p.id === projectId
                    ? { ...p, dashboards: details.dashboards, insights: details.insights }
                    : p
                )
              }))
            }
            setCache(updated)
            await saveCachedData(updated)
          } catch (e) {
            console.error("Failed to load project details:", e)
          } finally {
            setLoadingProjects((prev) => {
              const next = new Set(prev)
              next.delete(projectId)
              return next
            })
          }
        }
      }
    },
    [settings, cache, demoMode]
  )

  const starredKeys = useMemo(
    () => new Set((settings?.starredItems ?? []).map(starKey)),
    [settings]
  )

  const isStarred = useCallback(
    (item: StarredItem) => starredKeys.has(starKey(item)),
    [starredKeys]
  )

  const handleOpenItem = useCallback(
    async (e: React.MouseEvent | null, item: StarredItem) => {
      e?.preventDefault()
      if (!settings || demoMode) return
      const url = starUrl(item, settings.instanceUrl)
      await addRecent({
        name: item.itemName,
        url,
        icon: starIcon(item),
        projectName: item.projectName,
        timestamp: Date.now(),
        starRef: item
      })
      chrome.tabs.create({ url })
    },
    [settings, demoMode]
  )

  const handleOpenRecent = useCallback(
    async (e: React.MouseEvent | null, item: RecentItem) => {
      e?.preventDefault()
      if (demoMode) return
      await addRecent({ ...item, timestamp: Date.now() })
      chrome.tabs.create({ url: item.url })
    },
    [demoMode]
  )

  const handleToggleStar = useCallback(
    async (item: StarredItem) => {
      if (!settings) return
      const key = starKey(item)
      const exists = settings.starredItems.some((s) => starKey(s) === key)
      const starredItems = exists
        ? settings.starredItems.filter((s) => starKey(s) !== key)
        : [...settings.starredItems, item]
      if (demoMode) {
        setSettings({ ...settings, starredItems })
        return
      }
      const updated = await saveSettings({ starredItems })
      setSettings(updated)
    },
    [settings, demoMode]
  )

  const sortedOrgs = useMemo(() => {
    if (!cache?.organizations || !settings) return []
    const visible = cache.organizations
      .filter((org) => !settings.hiddenOrgs.includes(org.id))
      .map((org) => ({
        ...org,
        projects: org.projects.filter((p) => !settings.hiddenProjects.includes(p.id))
      }))
      .filter((org) => org.projects.length > 0)
    visible.sort((a, b) => {
      const ai = settings.orgOrder.indexOf(a.id),
        bi = settings.orgOrder.indexOf(b.id)
      if (ai === -1 && bi === -1) return a.name.localeCompare(b.name)
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    })
    for (const org of visible) {
      org.projects.sort((a, b) => {
        const ai = settings.projectOrder.indexOf(a.id),
          bi = settings.projectOrder.indexOf(b.id)
        if (ai === -1 && bi === -1) return a.name.localeCompare(b.name)
        if (ai === -1) return 1
        if (bi === -1) return -1
        return ai - bi
      })
    }
    return visible
  }, [cache, settings])

  const filteredOrgs = useMemo(() => {
    if (!search.trim()) return sortedOrgs
    const q = search.toLowerCase()
    const visibleToolNames = TOOLS.filter((t) => settings?.visibleTools.includes(t.id))
    return sortedOrgs
      .map((org) => {
        const filteredProjects = org.projects.filter((project) => {
          if (project.name.toLowerCase().includes(q)) return true
          if (project.dashboards?.some((d) => d.name.toLowerCase().includes(q))) return true
          if (project.insights?.some((i) => i.name.toLowerCase().includes(q))) return true
          if (visibleToolNames.some((t) => t.name.toLowerCase().includes(q))) return true
          return false
        })
        if (filteredProjects.length === 0) return null
        return { ...org, projects: filteredProjects }
      })
      .filter(Boolean) as CachedOrganization[]
  }, [sortedOrgs, search, settings])

  if (loading) return <div className="spinner">Loading...</div>

  if (!settings?.apiKey && !demoMode) {
    return (
      <div className="empty-state">
        <h3>Welcome to PostHog Explorer</h3>
        <p>Set up your API key to get started.</p>
        <button onClick={handleOpenSettings}>Open Settings</button>
      </div>
    )
  }

  if (cache?.lastError?.includes("401")) {
    return (
      <div className="empty-state">
        <h3>Authentication Failed</h3>
        <p>Your API key appears to be invalid. Check your settings.</p>
        <button onClick={handleOpenSettings}>Open Settings</button>
      </div>
    )
  }

  if (!cache || (cache.organizations.length === 0 && !cache.lastError)) {
    return (
      <div>
        <Header onSettings={handleOpenSettings} />
        <div className="spinner">Loading your projects...</div>
      </div>
    )
  }

  if (cache.organizations.length === 0 && cache.lastError) {
    return (
      <div>
        <Header onSettings={handleOpenSettings} />
        <div className="empty-state">
          <h3>Could not reach PostHog</h3>
          <p>{cache.lastError}</p>
          <button onClick={handleOpenSettings}>Check Settings</button>
        </div>
      </div>
    )
  }

  const hasResults = filteredOrgs.length > 0
  const isSearching = search.trim().length > 0

  const renderProjectCard = (project: CachedProject) => (
    <ProjectCard
      key={project.id}
      project={project}
      expanded={expandedProjects.includes(project.id) || isSearching}
      loading={loadingProjects.has(project.id)}
      showDashboards={showDashboards.has(project.id)}
      showInsights={showInsights.has(project.id)}
      visibleTools={settings.projectToolOverrides[project.id] ?? settings.visibleTools}
      instanceUrl={settings.instanceUrl}
      isStarred={isStarred}
      onToggle={() => handleToggleProject(project.id)}
      onToggleDashboards={() => {
        setShowDashboards((prev) => {
          const next = new Set(prev)
          next.has(project.id) ? next.delete(project.id) : next.add(project.id)
          return next
        })
        setShowInsights((prev) => {
          const next = new Set(prev)
          next.delete(project.id)
          return next
        })
      }}
      onToggleInsights={() => {
        setShowInsights((prev) => {
          const next = new Set(prev)
          next.has(project.id) ? next.delete(project.id) : next.add(project.id)
          return next
        })
        setShowDashboards((prev) => {
          const next = new Set(prev)
          next.delete(project.id)
          return next
        })
      }}
      onToggleStar={handleToggleStar}
      onOpenItem={handleOpenItem}
    />
  )

  return (
    <div>
      <Header onSettings={handleOpenSettings} />

      <div className="tabs">
        <button className={`tab ${activeTab === "all" ? "is-active" : ""}`} onClick={() => setActiveTab("all")}>
          All
        </button>
        <button
          className={`tab ${activeTab === "starred" ? "is-active" : ""}`}
          onClick={() => setActiveTab("starred")}>
          Starred
        </button>
        <button
          className={`tab ${activeTab === "recent" ? "is-active" : ""}`}
          onClick={() => setActiveTab("recent")}>
          Recent
        </button>
      </div>

      {activeTab === "all" && (
        <>
          <div className="search">
            <input
              type="text"
              placeholder="Search projects, dashboards, insights..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>

          {cache.lastError && cache.lastRefreshed > 0 && (
            <div className="error-banner">
              Last updated {formatTimeAgo(cache.lastRefreshed)} — refresh failed
            </div>
          )}

          {hasResults ? (
            settings.flatList ? (
              <div className="org-group">{filteredOrgs.flatMap((org) => org.projects.map(renderProjectCard))}</div>
            ) : (
              filteredOrgs.map((org) => (
                <div key={org.id}>
                  <div className="section-header">{org.name}</div>
                  <div className="org-group">{org.projects.map(renderProjectCard)}</div>
                </div>
              ))
            )
          ) : isSearching ? (
            <div className="no-results">No matches found</div>
          ) : null}
        </>
      )}

      {activeTab === "starred" && (
        <StarredTab
          settings={settings}
          isStarred={isStarred}
          onOpenItem={handleOpenItem}
          onToggleStar={handleToggleStar}
        />
      )}

      {activeTab === "recent" && <RecentTab recents={recents} onOpenRecent={handleOpenRecent} />}
    </div>
  )
}

export default Popup
```

- [ ] **Step 6: Build to verify no regressions**

Run: `pnpm build`
Expected: `Finished in ...`, no TS errors.

- [ ] **Step 7: Manual smoke test**

Run `pnpm dev`, load `build/chrome-mv3-dev` unpacked (or reload if already loaded). Verify: All tab renders orgs/projects, expanding loads dashboards/insights, foldout stars toggle, Starred tab shows existing stars, Recent tab lists visits, opening a link creates a tab and lands in Recent.

- [ ] **Step 8: Commit**

```bash
pnpm exec prettier --write popup.tsx components/*.tsx
git add popup.tsx components/
git commit -m "refactor: split popup into components, unify open-item handling"
```

---

### Task 3: Project row — star + homepage buttons

**Files:**
- Modify: `components/ProjectCard.tsx` (project header)
- Modify: `popup.css`

**Interfaces:**
- Consumes: `onOpenItem`, `onToggleStar`, `isStarred` props from Task 2.
- Produces: a `projectItem(): StarredItem` helper inside ProjectCard (`{ type: "project", projectId: project.id, projectName: project.name, itemId: project.id, itemName: project.name }`); CSS classes `.project-actions`, `.row-btn`, `.home-btn` used by later polish.

- [ ] **Step 1: Add the buttons to the project header**

In `components/ProjectCard.tsx`, add alongside the other item builders:

```tsx
  const projectItem = (): StarredItem => ({
    type: "project",
    projectId: project.id,
    projectName: project.name,
    itemId: project.id,
    itemName: project.name
  })
```

Replace the project header block:

```tsx
      <div className="project-header" onClick={onToggle}>
        <span className="project-name">{project.name}</span>
        <span className="project-actions">
          <button
            className={`row-btn star-btn ${isStarred(projectItem()) ? "is-starred" : ""}`}
            onClick={(e) => {
              e.stopPropagation()
              onToggleStar(projectItem())
            }}
            title={isStarred(projectItem()) ? "Unstar project" : "Star project"}>
            {isStarred(projectItem()) ? "★" : "☆"}
          </button>
          <button
            className="row-btn home-btn"
            onClick={(e) => {
              e.stopPropagation()
              onOpenItem(null, projectItem())
            }}
            title="Open project homepage">
            ↗
          </button>
        </span>
        <span className="project-chevron">{expanded ? "▼" : "▶"}</span>
      </div>
```

- [ ] **Step 2: Add CSS**

In `popup.css`, change `.project-chevron`'s `margin-left: auto;` to `margin-left: 8px;`, then append after the `.star-btn.is-starred` rule (order matters — `.row-btn` must come after `.star-btn` so its opacity wins):

```css
/* Project row action buttons (hover-reveal) */
.project-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 2px;
}

.home-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-muted);
  padding: 3px 6px;
  line-height: 1;
  border-radius: 4px;
}

.home-btn:hover {
  color: var(--accent);
  background: var(--bg-hover);
}

.row-btn {
  opacity: 0;
  transition: opacity 0.12s, color 0.12s, background 0.12s;
}

.project-header:hover .row-btn,
.row-btn.is-starred {
  opacity: 1;
}
```

- [ ] **Step 3: Build + manual verify**

Run: `pnpm build` — expected: success.
In the dev extension: hover a project row → ☆ and ↗ fade in; ☆ stars the project (appears in Starred tab as "🏠 {name}"); ↗ opens `https://<instance>/project/<id>` in a new tab and it appears in Recent with 🏠; clicking either button does not expand/collapse the card; a starred project's ★ stays visible without hover.

- [ ] **Step 4: Commit**

```bash
pnpm exec prettier --write components/ProjectCard.tsx popup.css
git add components/ProjectCard.tsx popup.css
git commit -m "feat: star + homepage buttons on project rows"
```

---

### Task 4: Tool tile stars

**Files:**
- Modify: `components/ProjectCard.tsx` (tool grid)
- Modify: `popup.css`

**Interfaces:**
- Consumes: `toolItem(tool)` builder and props from Task 2.
- Produces: CSS classes `.tool-cell`, `.tool-star`.

- [ ] **Step 1: Wrap regular tool links with a star**

In `components/ProjectCard.tsx`, replace the final `return` inside the `tools.map` callback (the non-dropdown branch — dashboards/insights dropdown branches stay plain `<a>`):

```tsx
              const item = toolItem(tool)
              const starred = isStarred(item)
              return (
                <span key={tool.id} className="tool-cell">
                  <a
                    className="tool-link"
                    href={starUrl(item, instanceUrl)}
                    onClick={(e) => onOpenItem(e, item)}>
                    {tool.icon} {tool.name}
                  </a>
                  <button
                    className={`tool-star star-btn ${starred ? "is-starred" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleStar(item)
                    }}
                    title={starred ? "Unstar" : "Star"}>
                    {starred ? "★" : "☆"}
                  </button>
                </span>
              )
```

- [ ] **Step 2: Add CSS**

Append to `popup.css` (after the `.row-btn` rules from Task 3):

```css
/* Tool tile stars (hover-reveal) */
.tool-cell {
  position: relative;
  display: flex;
  align-items: center;
}

.tool-cell .tool-link {
  flex: 1;
  padding-right: 24px;
}

.tool-star {
  position: absolute;
  right: 2px;
  font-size: 11px;
  padding: 2px 4px;
  opacity: 0;
}

.tool-cell:hover .tool-star,
.tool-star.is-starred {
  opacity: 1;
}
```

- [ ] **Step 3: Build + manual verify**

Run: `pnpm build` — expected: success.
In the dev extension: hover a tool tile → ☆ appears at its right edge; starring "Session Replay" shows "🎬 Session Replay" in the Starred tab; starred tools keep ★ visible; clicking the star does not navigate; the two dropdown tiles (Dashboards, Product Analytics) have no star.

- [ ] **Step 4: Commit**

```bash
pnpm exec prettier --write components/ProjectCard.tsx popup.css
git add components/ProjectCard.tsx popup.css
git commit -m "feat: starrable tool links"
```

---

### Task 5: Starred tab — search + drag-reorder

**Files:**
- Modify: `lib/starring.ts` (add `reorderWithinGroup`)
- Test: `lib/starring.test.ts`
- Modify: `components/StarredTab.tsx` (full rewrite)
- Modify: `popup.tsx` (starred search state + reorder handlers)
- Modify: `popup.css`

**Interfaces:**
- Consumes: Task 1 helpers, dnd-kit (same imports as options.tsx).
- Produces:
  - `reorderWithinGroup(all: StarredItem[], projectId: number, fromKey: string, toKey: string): StarredItem[]` in lib/starring.ts
  - popup.tsx state `starredSearch: string` and handlers `handleReorderStarredItems(projectId, fromKey, toKey)`, `handleReorderStarredGroups(orderedProjectIds: number[])`
  - StarredTab props gain: `search: string`, `onSearchChange: (v: string) => void`, `onReorderItems`, `onReorderGroups` (exact signatures matching the popup handlers)

- [ ] **Step 1: Write failing tests for reorderWithinGroup**

Append to `lib/starring.test.ts`:

```ts
import { reorderWithinGroup } from "./starring"

describe("reorderWithinGroup", () => {
  const all: StarredItem[] = [
    { type: "dashboard", projectId: 10, projectName: "Alpha", itemId: 1, itemName: "A1" },
    { type: "dashboard", projectId: 20, projectName: "Beta", itemId: 2, itemName: "B1" },
    { type: "insight", projectId: 10, projectName: "Alpha", itemId: 3, itemName: "A2", shortId: "x" },
    { type: "tool", projectId: 10, projectName: "Alpha", itemId: "replay", itemName: "A3" }
  ]
  test("reorders within a group, leaving other groups' positions untouched", () => {
    const next = reorderWithinGroup(all, 10, "tool:10:replay", "dashboard:10:1")
    expect(next.map((i) => i.itemName)).toEqual(["A3", "B1", "A1", "A2"])
  })
  test("moving down works", () => {
    const next = reorderWithinGroup(all, 10, "dashboard:10:1", "insight:10:3")
    expect(next.map((i) => i.itemName)).toEqual(["A2", "B1", "A1", "A3"])
  })
  test("unknown keys return the array unchanged", () => {
    expect(reorderWithinGroup(all, 10, "nope", "dashboard:10:1")).toEqual(all)
  })
})
```

(Adjust the top import line to pull `reorderWithinGroup` alongside the existing names rather than adding a second import statement.)

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `bun test lib/starring.test.ts`
Expected: FAIL — `reorderWithinGroup` is not exported.

- [ ] **Step 3: Implement reorderWithinGroup**

Append to `lib/starring.ts`:

```ts
export function reorderWithinGroup(
  all: StarredItem[],
  projectId: number,
  fromKey: string,
  toKey: string
): StarredItem[] {
  const indexes: number[] = []
  all.forEach((item, i) => {
    if (item.projectId === projectId) indexes.push(i)
  })
  const groupItems = indexes.map((i) => all[i])
  const from = groupItems.findIndex((item) => starKey(item) === fromKey)
  const to = groupItems.findIndex((item) => starKey(item) === toKey)
  if (from === -1 || to === -1) return all
  const reordered = [...groupItems]
  const [moved] = reordered.splice(from, 1)
  reordered.splice(to, 0, moved)
  const next = [...all]
  indexes.forEach((allIndex, j) => {
    next[allIndex] = reordered[j]
  })
  return next
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test lib/starring.test.ts`
Expected: PASS — 15 tests.

- [ ] **Step 5: Add starred search state + reorder handlers to popup.tsx**

Add state next to `search`:

```tsx
  const [starredSearch, setStarredSearch] = useState("")
```

Add `reorderWithinGroup` to the `~lib/starring` import. Add two handlers after `handleToggleStar`:

```tsx
  const handleReorderStarredItems = useCallback(
    async (projectId: number, fromKey: string, toKey: string) => {
      if (!settings) return
      const starredItems = reorderWithinGroup(settings.starredItems, projectId, fromKey, toKey)
      if (demoMode) {
        setSettings({ ...settings, starredItems })
        return
      }
      setSettings(await saveSettings({ starredItems }))
    },
    [settings, demoMode]
  )

  const handleReorderStarredGroups = useCallback(
    async (orderedProjectIds: number[]) => {
      if (!settings) return
      if (demoMode) {
        setSettings({ ...settings, starredProjectOrder: orderedProjectIds })
        return
      }
      setSettings(await saveSettings({ starredProjectOrder: orderedProjectIds }))
    },
    [settings, demoMode]
  )
```

Update the StarredTab render:

```tsx
      {activeTab === "starred" && (
        <StarredTab
          settings={settings}
          search={starredSearch}
          onSearchChange={setStarredSearch}
          isStarred={isStarred}
          onOpenItem={handleOpenItem}
          onToggleStar={handleToggleStar}
          onReorderItems={handleReorderStarredItems}
          onReorderGroups={handleReorderStarredGroups}
        />
      )}
```

- [ ] **Step 6: Rewrite components/StarredTab.tsx with search + DnD**

Full new content (nested DndContext pattern proven in options.tsx):

```tsx
import { useMemo } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import { orderStarredGroups, starIcon, starKey, starUrl, type StarredGroup } from "~lib/starring"
import type { Settings, StarredItem } from "~lib/types"

function SortableStarRow({
  item,
  instanceUrl,
  disabled,
  onOpenItem,
  onToggleStar
}: {
  item: StarredItem
  instanceUrl: string
  disabled: boolean
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
  onToggleStar: (item: StarredItem) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: starKey(item),
    disabled
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined
  }
  return (
    <div ref={setNodeRef} style={style} className="starred-row" {...attributes} {...listeners}>
      <a className="recent-item" href={starUrl(item, instanceUrl)} onClick={(e) => onOpenItem(e, item)}>
        <span className="recent-icon">{starIcon(item)}</span>
        <span className="recent-name">{item.itemName}</span>
      </a>
      <button className="star-btn is-starred" onClick={() => onToggleStar(item)} title="Unstar">
        ★
      </button>
    </div>
  )
}

function SortableStarGroup({
  group,
  disabled,
  children
}: {
  group: StarredGroup
  disabled: boolean
  children: React.ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `group-${group.projectId}`,
    disabled
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined
  }
  return (
    <div ref={setNodeRef} style={style}>
      <div className="section-header starred-group-header" {...attributes} {...listeners}>
        {group.projectName}
      </div>
      {children}
    </div>
  )
}

export function StarredTab({
  settings,
  search,
  onSearchChange,
  isStarred,
  onOpenItem,
  onToggleStar,
  onReorderItems,
  onReorderGroups
}: {
  settings: Settings
  search: string
  onSearchChange: (v: string) => void
  isStarred: (item: StarredItem) => boolean
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
  onToggleStar: (item: StarredItem) => void
  onReorderItems: (projectId: number, fromKey: string, toKey: string) => void
  onReorderGroups: (orderedProjectIds: number[]) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const groups = useMemo(
    () => orderStarredGroups(settings.starredItems, settings.starredProjectOrder),
    [settings.starredItems, settings.starredProjectOrder]
  )

  const q = search.trim().toLowerCase()
  const searching = q.length > 0
  const filtered = useMemo(() => {
    if (!searching) return groups
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (it) => it.itemName.toLowerCase().includes(q) || it.projectName.toLowerCase().includes(q)
        )
      }))
      .filter((g) => g.items.length > 0)
  }, [groups, q, searching])

  function handleGroupDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = groups.map((g) => g.projectId)
    const from = ids.indexOf(Number(String(active.id).replace("group-", "")))
    const to = ids.indexOf(Number(String(over.id).replace("group-", "")))
    if (from === -1 || to === -1) return
    const next = [...ids]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorderGroups(next)
  }

  if (settings.starredItems.length === 0) {
    return (
      <div className="no-results">
        Nothing starred yet. Hover any project, tool, dashboard or insight and press ☆.
      </div>
    )
  }

  return (
    <>
      <div className="search">
        <input
          type="text"
          placeholder="Search starred..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          autoFocus
        />
      </div>
      {filtered.length === 0 ? (
        <div className="no-results">No matches found</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleGroupDragEnd}>
          <SortableContext
            items={filtered.map((g) => `group-${g.projectId}`)}
            strategy={verticalListSortingStrategy}>
            {filtered.map((group) => (
              <SortableStarGroup key={group.projectId} group={group} disabled={searching}>
                <div className="recents">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e: DragEndEvent) => {
                      const { active, over } = e
                      if (over && active.id !== over.id) {
                        onReorderItems(group.projectId, String(active.id), String(over.id))
                      }
                    }}>
                    <SortableContext items={group.items.map(starKey)} strategy={verticalListSortingStrategy}>
                      {group.items.map((item) => (
                        <SortableStarRow
                          key={starKey(item)}
                          item={item}
                          instanceUrl={settings.instanceUrl}
                          disabled={searching}
                          onOpenItem={onOpenItem}
                          onToggleStar={onToggleStar}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                </div>
              </SortableStarGroup>
            ))}
          </SortableContext>
        </DndContext>
      )}
    </>
  )
}
```

Note: `isStarred` stays in StarredTab's props even though this rewrite doesn't call it (every row here is starred by definition) — it keeps the tab signatures consistent and TypeScript allows unused props.

- [ ] **Step 7: Add CSS**

Append to `popup.css`:

```css
/* Starred tab drag affordances */
.starred-group-header {
  cursor: grab;
}

.starred-group-header:active {
  cursor: grabbing;
}

.starred-row {
  cursor: grab;
}

.starred-row:active {
  cursor: grabbing;
}
```

- [ ] **Step 8: Build + manual verify**

Run: `pnpm build` — expected: success.
In the dev extension, on the Starred tab: search box filters across item and project names; with search empty, dragging a row reorders it within its group and the order survives closing/reopening the popup; dragging a group header reorders groups persistently; while searching, dragging is disabled; clicking a row still opens it; ★ unstars.

- [ ] **Step 9: Commit**

```bash
pnpm exec prettier --write lib/starring.ts lib/starring.test.ts components/StarredTab.tsx popup.tsx popup.css
git add lib/starring.ts lib/starring.test.ts components/StarredTab.tsx popup.tsx popup.css
git commit -m "feat: starred tab search and drag-reorder"
```

---

### Task 6: Recent tab polish — timestamps, star toggle, cap 25

**Files:**
- Modify: `lib/constants.ts` (MAX_RECENTS)
- Modify: `components/RecentTab.tsx`
- Modify: `popup.tsx` (pass props)
- Modify: `popup.css`

**Interfaces:**
- Consumes: `RecentItem.starRef` (Task 1), `isStarred` / `handleToggleStar` (Task 2), `formatTimeAgo` from `~lib/utils`.
- Produces: `RecentTab` props gain `isStarred: (item: StarredItem) => boolean` and `onToggleStar: (item: StarredItem) => void`.

- [ ] **Step 1: Raise the cap**

In `lib/constants.ts`: `export const MAX_RECENTS = 25`

- [ ] **Step 2: Rewrite components/RecentTab.tsx**

```tsx
import type { RecentItem, StarredItem } from "~lib/types"
import { formatTimeAgo } from "~lib/utils"

export function RecentTab({
  recents,
  isStarred,
  onOpenRecent,
  onToggleStar
}: {
  recents: RecentItem[]
  isStarred: (item: StarredItem) => boolean
  onOpenRecent: (e: React.MouseEvent | null, item: RecentItem) => void
  onToggleStar: (item: StarredItem) => void
}) {
  if (recents.length === 0) {
    return <div className="no-results">No recent visits yet</div>
  }
  return (
    <div className="recents" style={{ padding: "8px 14px" }}>
      {recents.map((item, i) => {
        const starred = item.starRef ? isStarred(item.starRef) : false
        return (
          <div key={i} className="starred-row">
            <a className="recent-item" href={item.url} onClick={(e) => onOpenRecent(e, item)}>
              <span className="recent-icon">{item.icon}</span>
              <span className="recent-name">{item.name}</span>
              <span className="recent-project">{item.projectName}</span>
              <span className="recent-time">{formatTimeAgo(item.timestamp)}</span>
            </a>
            {item.starRef && (
              <button
                className={`star-btn ${starred ? "is-starred" : ""}`}
                onClick={() => onToggleStar(item.starRef!)}
                title={starred ? "Unstar" : "Star"}>
                {starred ? "★" : "☆"}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 3: Pass the new props in popup.tsx**

```tsx
      {activeTab === "recent" && (
        <RecentTab
          recents={recents}
          isStarred={isStarred}
          onOpenRecent={handleOpenRecent}
          onToggleStar={handleToggleStar}
        />
      )}
```

- [ ] **Step 4: Add CSS**

Append to `popup.css`:

```css
/* Recent row timestamp */
.recent-time {
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
}
```

- [ ] **Step 5: Build + manual verify**

Run: `pnpm build` — expected: success.
In the dev extension: open a few items, check Recent shows "just now"/"3m ago" per row; rows opened after this change show a ☆ that stars the underlying item (and reflects starred state); pre-existing recents (no `starRef`) show no star and still open fine; list grows past 10 up to 25.

- [ ] **Step 6: Commit**

```bash
pnpm exec prettier --write lib/constants.ts components/RecentTab.tsx popup.tsx popup.css
git add lib/constants.ts components/RecentTab.tsx popup.tsx popup.css
git commit -m "feat: recent tab timestamps, star toggles, cap 25"
```

---

### Task 7: Keyboard quick-launch

**Files:**
- Modify: `package.json` (manifest commands)
- Create: `hooks/useKeyboardNav.ts`
- Modify: `popup.tsx` (nav rows, hook wiring, selectedKey to tabs)
- Modify: `components/ProjectCard.tsx`, `components/StarredTab.tsx`, `components/RecentTab.tsx` (selection styling + `data-nav-key`)
- Modify: `popup.css`

**Interfaces:**
- Consumes: all handlers from Tasks 2–6.
- Produces:
  - `interface NavRow { key: string; open: () => void }` and `useKeyboardNav({ rows, searching, onTabLeft, onTabRight }): string | null` (returns the selected row's key)
  - Every navigable row element carries `data-nav-key={key}` and gets class `is-selected` when its key equals the `selectedKey` prop.
  - `ProjectCard`, `StarredTab`, `RecentTab` each gain a `selectedKey: string | null` prop.

- [ ] **Step 1: Register the global shortcut**

In `package.json`, add to the existing `"manifest"` object:

```json
    "commands": {
      "_execute_action": {
        "suggested_key": { "default": "Ctrl+Shift+P", "mac": "Command+Shift+P" },
        "description": "Open PostHog Explorer"
      }
    }
```

- [ ] **Step 2: Create hooks/useKeyboardNav.ts**

```ts
import { useEffect, useRef, useState } from "react"

export interface NavRow {
  key: string
  open: () => void
}

export function useKeyboardNav({
  rows,
  searching,
  onTabLeft,
  onTabRight
}: {
  rows: NavRow[]
  searching: boolean
  onTabLeft: () => void
  onTabRight: () => void
}): string | null {
  const [index, setIndex] = useState(-1)
  const indexRef = useRef(index)
  indexRef.current = index

  // Auto-select the first row while searching; clear selection when the list changes
  const rowsKey = rows.map((r) => r.key).join("|")
  useEffect(() => {
    setIndex(searching && rows.length > 0 ? 0 : -1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsKey, searching])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (rows.length === 0) return
        e.preventDefault()
        const delta = e.key === "ArrowDown" ? 1 : -1
        setIndex((prev) => {
          if (prev === -1) return delta === 1 ? 0 : rows.length - 1
          return (prev + delta + rows.length) % rows.length
        })
      } else if (e.key === "Enter") {
        const i = indexRef.current
        if (i >= 0 && i < rows.length) {
          e.preventDefault()
          rows[i].open()
        }
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const el = document.activeElement as HTMLInputElement | null
        if (el?.tagName === "INPUT" && el.value !== "") return
        e.preventDefault()
        if (e.key === "ArrowLeft") onTabLeft()
        else onTabRight()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [rows, onTabLeft, onTabRight])

  const selectedKey = index >= 0 && index < rows.length ? rows[index].key : null

  useEffect(() => {
    if (!selectedKey) return
    const safe = selectedKey.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
    document.querySelector(`[data-nav-key="${safe}"]`)?.scrollIntoView({ block: "nearest" })
  }, [selectedKey])

  return selectedKey
}
```

- [ ] **Step 3: Build nav rows and wire the hook in popup.tsx**

Imports: add `orderStarredGroups` to the `~lib/starring` import, and:

```tsx
import { useKeyboardNav, type NavRow } from "~hooks/useKeyboardNav"
```

After `filteredOrgs` (still before the early returns), add:

```tsx
  const navRows = useMemo<NavRow[]>(() => {
    if (!settings) return []
    if (activeTab === "recent") {
      return recents.map((r) => ({
        key: `recent:${r.url}`,
        open: () => handleOpenRecent(null, r)
      }))
    }
    if (activeTab === "starred") {
      const q = starredSearch.trim().toLowerCase()
      return orderStarredGroups(settings.starredItems, settings.starredProjectOrder)
        .flatMap((g) => g.items)
        .filter(
          (it) =>
            !q || it.itemName.toLowerCase().includes(q) || it.projectName.toLowerCase().includes(q)
        )
        .map((item) => ({ key: starKey(item), open: () => handleOpenItem(null, item) }))
    }
    // "all" tab: visible tool links + open foldout rows, top to bottom
    const rows: NavRow[] = []
    const searching = search.trim().length > 0
    for (const org of filteredOrgs) {
      for (const project of org.projects) {
        if (!(expandedProjects.includes(project.id) || searching)) continue
        const visibleTools = settings.projectToolOverrides[project.id] ?? settings.visibleTools
        for (const tool of TOOLS.filter((t) => visibleTools.includes(t.id))) {
          if (tool.id === "dashboards" || tool.id === "insights") continue
          const item: StarredItem = {
            type: "tool",
            projectId: project.id,
            projectName: project.name,
            itemId: tool.id,
            itemName: tool.name
          }
          rows.push({ key: starKey(item), open: () => handleOpenItem(null, item) })
        }
        if (showDashboards.has(project.id)) {
          for (const d of project.dashboards ?? []) {
            const item: StarredItem = {
              type: "dashboard",
              projectId: project.id,
              projectName: project.name,
              itemId: d.id,
              itemName: d.name
            }
            rows.push({ key: starKey(item), open: () => handleOpenItem(null, item) })
          }
        }
        if (showInsights.has(project.id)) {
          for (const ins of project.insights ?? []) {
            const item: StarredItem = {
              type: "insight",
              projectId: project.id,
              projectName: project.name,
              itemId: ins.id,
              itemName: ins.name,
              shortId: ins.shortId
            }
            rows.push({ key: starKey(item), open: () => handleOpenItem(null, item) })
          }
        }
      }
    }
    return rows
  }, [
    settings,
    activeTab,
    recents,
    starredSearch,
    search,
    filteredOrgs,
    expandedProjects,
    showDashboards,
    showInsights,
    handleOpenItem,
    handleOpenRecent
  ])

  const TAB_ORDER: Array<"all" | "starred" | "recent"> = ["all", "starred", "recent"]
  const selectedKey = useKeyboardNav({
    rows: navRows,
    searching:
      activeTab === "all"
        ? search.trim().length > 0
        : activeTab === "starred"
          ? starredSearch.trim().length > 0
          : false,
    onTabLeft: () => {
      const i = TAB_ORDER.indexOf(activeTab)
      setActiveTab(TAB_ORDER[(i + TAB_ORDER.length - 1) % TAB_ORDER.length])
    },
    onTabRight: () => {
      const i = TAB_ORDER.indexOf(activeTab)
      setActiveTab(TAB_ORDER[(i + 1) % TAB_ORDER.length])
    }
  })
```

Pass `selectedKey={selectedKey}` to `ProjectCard` (inside `renderProjectCard`), `StarredTab`, and `RecentTab`.

- [ ] **Step 4: Render selection in the components**

Each component gains a `selectedKey: string | null` prop.

`components/RecentTab.tsx` — on the anchor:

```tsx
            <a
              className={`recent-item ${selectedKey === `recent:${item.url}` ? "is-selected" : ""}`}
              data-nav-key={`recent:${item.url}`}
              href={item.url}
              onClick={(e) => onOpenRecent(e, item)}>
```

`components/StarredTab.tsx` — thread `selectedKey` through to `SortableStarRow` and on its anchor:

```tsx
      <a
        className={`recent-item ${selectedKey === starKey(item) ? "is-selected" : ""}`}
        data-nav-key={starKey(item)}
        href={starUrl(item, instanceUrl)}
        onClick={(e) => onOpenItem(e, item)}>
```

`components/ProjectCard.tsx` — regular tool links (the `.tool-cell` branch):

```tsx
                  <a
                    className={`tool-link ${selectedKey === starKey(item) ? "is-selected" : ""}`}
                    data-nav-key={starKey(item)}
                    href={starUrl(item, instanceUrl)}
                    onClick={(e) => onOpenItem(e, item)}>
```

and both foldout anchors:

```tsx
                    <a
                      className={`foldout-item ${selectedKey === starKey(item) ? "is-selected" : ""}`}
                      data-nav-key={starKey(item)}
                      href={starUrl(item, instanceUrl)}
                      onClick={(e) => onOpenItem(e, item)}>
```

- [ ] **Step 5: Add selection CSS**

Append to `popup.css`:

```css
/* Keyboard selection */
.recent-item.is-selected,
.tool-link.is-selected,
.foldout-item.is-selected {
  background: var(--bg-hover);
  box-shadow: inset 2px 0 0 var(--accent);
}
```

- [ ] **Step 6: Build + manual verify**

Run: `pnpm build` — expected: success. Reload the extension (manifest changed — a full reload at `chrome://extensions` is required, and the shortcut may need enabling at `chrome://extensions/shortcuts`).
Verify: ⌘⇧P (mac) opens the popup; on Starred, typing filters and highlights the first row, Enter opens it; ↑/↓ move the highlight with wrap-around and the list scrolls to keep it visible; ←/→ switch tabs when the search box is empty but move the caret when it has text; arrows+Enter also work on All (expanded projects' tools + open foldouts) and Recent.

- [ ] **Step 7: Commit**

```bash
pnpm exec prettier --write package.json hooks/useKeyboardNav.ts popup.tsx components/*.tsx popup.css
git add package.json hooks/ popup.tsx components/ popup.css
git commit -m "feat: keyboard quick-launch — global shortcut, arrow nav, search-enter"
```

---

### Task 8: Demo data, README, final polish pass

**Files:**
- Modify: `lib/constants.ts` (DEMO_SETTINGS, DEMO_RECENTS)
- Modify: `README.md`
- Verify: full build + tests

**Interfaces:**
- Consumes: everything above. Produces: nothing new — this is the ship-readiness pass.

- [ ] **Step 1: Update demo data**

In `lib/constants.ts`, replace `DEMO_SETTINGS.starredItems` with:

```ts
  starredItems: [
    { type: "project", projectId: 1001, projectName: "Hogflix Web App", itemId: 1001, itemName: "Hogflix Web App" },
    { type: "dashboard", projectId: 1001, projectName: "Hogflix Web App", itemId: 1, itemName: "KPIs & North Star Metrics" },
    { type: "insight", projectId: 1001, projectName: "Hogflix Web App", itemId: 2, itemName: "Signup → Activation Funnel", shortId: "def456" },
    { type: "tool", projectId: 1001, projectName: "Hogflix Web App", itemId: "replay", itemName: "Session Replay" }
  ],
```

Replace `DEMO_RECENTS` with:

```ts
export const DEMO_RECENTS: import("./types").RecentItem[] = [
  {
    name: "KPIs & North Star Metrics",
    url: "#",
    icon: "📊",
    projectName: "Hogflix Web App",
    timestamp: Date.now() - 60000,
    starRef: { type: "dashboard", projectId: 1001, projectName: "Hogflix Web App", itemId: 1, itemName: "KPIs & North Star Metrics" }
  },
  {
    name: "Weekly Active Users",
    url: "#",
    icon: "💡",
    projectName: "Hogflix Web App",
    timestamp: Date.now() - 7200000,
    starRef: { type: "insight", projectId: 1001, projectName: "Hogflix Web App", itemId: 1, itemName: "Weekly Active Users", shortId: "abc123" }
  },
  {
    name: "Mobile Engagement",
    url: "#",
    icon: "📊",
    projectName: "Hogflix Mobile",
    timestamp: Date.now() - 86400000,
    starRef: { type: "dashboard", projectId: 1002, projectName: "Hogflix Mobile", itemId: 5, itemName: "Mobile Engagement" }
  }
]
```

- [ ] **Step 2: Update README features**

In `README.md`, update the Features list — replace the "Star favorites" and "Recent visits" bullets and add two new ones so the list includes:

```markdown
- **Bookmark manager** — Star projects, tools, dashboards and insights; drag to reorder items and project groups in the Starred tab
- **Project homepage** — Jump to a project's home with one click from any project row
- **Keyboard quick-launch** — Open the popup with Ctrl+Shift+P / ⌘⇧P, type to filter, Enter to launch; arrow keys navigate everywhere
- **Recent visits** — Your last 25 visited pages with timestamps, starrable in place
```

- [ ] **Step 3: Full verification**

Run: `bun test` — expected: 15 tests pass.
Run: `pnpm build` — expected: success.
Manual sweep in the dev extension with demo mode ON: Starred shows the four demo star types grouped under "Hogflix Web App"; Recent shows timestamps and stars; screenshots-ready. Demo mode OFF: real data unaffected; every Task 3–7 verification still holds.

- [ ] **Step 4: Commit**

```bash
pnpm exec prettier --write lib/constants.ts
git add lib/constants.ts README.md
git commit -m "feat: demo data for new features, README update"
```

---

## Post-plan checklist (executor)

- All 8 tasks committed individually on a feature branch (create `feat/bookmark-manager` from `trunk` before Task 1).
- `bun test` green, `pnpm build` green.
- Use superpowers:finishing-a-development-branch to decide merge/PR.
