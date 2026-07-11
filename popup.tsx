import { useCallback, useEffect, useMemo, useState } from "react"

import { Header } from "~components/Header"
import { ProjectCard } from "~components/ProjectCard"
import { RecentTab } from "~components/RecentTab"
import { StarredTab } from "~components/StarredTab"
import { useKeyboardNav, type NavRow } from "~hooks/useKeyboardNav"
import { fetchProjectDetails } from "~lib/api"
import {
  DEFAULT_SETTINGS,
  DEMO_DATA,
  DEMO_RECENTS,
  DEMO_SETTINGS,
  TOOLS
} from "~lib/constants"
import {
  orderStarredGroups,
  reorderWithinGroup,
  starIcon,
  starKey,
  starUrl
} from "~lib/starring"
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
  const [starredSearch, setStarredSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTabState] = useState<"all" | "starred" | "recent">(
    "all"
  )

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
        setSettings({
          ...s,
          starredItems: DEMO_SETTINGS.starredItems,
          starredProjectOrder: DEMO_SETTINGS.starredProjectOrder
        })
        setCache(DEMO_DATA)
        setRecents(DEMO_RECENTS)
        setExpandedProjects(
          s.expandedProjects.length > 0 ? s.expandedProjects : [1001]
        )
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
    const listener = (changes: {
      [key: string]: chrome.storage.StorageChange
    }) => {
      if (changes.settings?.newValue) {
        const newSettings = {
          ...DEFAULT_SETTINGS,
          ...changes.settings.newValue
        } as Settings
        if (newSettings.demoMode) {
          setSettings({
            ...newSettings,
            starredItems: DEMO_SETTINGS.starredItems,
            starredProjectOrder: DEMO_SETTINGS.starredProjectOrder
          })
          setCache(DEMO_DATA)
          setRecents(DEMO_RECENTS)
          setExpandedProjects(
            newSettings.expandedProjects.length > 0
              ? newSettings.expandedProjects
              : [1001]
          )
        } else {
          setSettings(newSettings)
        }
      }
      if (changes.cachedData?.newValue && !demoMode)
        setCache(changes.cachedData.newValue)
      if (changes.recents?.newValue && !demoMode)
        setRecents(changes.recents.newValue)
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
          prev.includes(projectId)
            ? prev.filter((id) => id !== projectId)
            : [...prev, projectId]
        )
        return
      }
      const newExpanded = await toggleExpandedProject(projectId)
      setExpandedProjects(newExpanded)
      if (newExpanded.includes(projectId) && settings && cache) {
        const project = cache.organizations
          .flatMap((o) => o.projects)
          .find((p) => p.id === projectId)
        if (project && !project.dashboards) {
          setLoadingProjects((prev) => new Set([...prev, projectId]))
          try {
            const details = await fetchProjectDetails(
              settings.instanceUrl,
              settings.apiKey,
              projectId
            )
            const updated: CachedData = {
              ...cache,
              organizations: cache.organizations.map((org) => ({
                ...org,
                projects: org.projects.map((p) =>
                  p.id === projectId
                    ? {
                        ...p,
                        dashboards: details.dashboards,
                        insights: details.insights
                      }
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

  const handleReorderStarredItems = useCallback(
    async (projectId: number, fromKey: string, toKey: string) => {
      if (!settings) return
      const starredItems = reorderWithinGroup(
        settings.starredItems,
        projectId,
        fromKey,
        toKey
      )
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
      setSettings(
        await saveSettings({ starredProjectOrder: orderedProjectIds })
      )
    },
    [settings, demoMode]
  )

  const sortedOrgs = useMemo(() => {
    if (!cache?.organizations || !settings) return []
    const visible = cache.organizations
      .filter((org) => !settings.hiddenOrgs.includes(org.id))
      .map((org) => ({
        ...org,
        projects: org.projects.filter(
          (p) => !settings.hiddenProjects.includes(p.id)
        )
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
    const visibleToolNames = TOOLS.filter((t) =>
      settings?.visibleTools.includes(t.id)
    )
    return sortedOrgs
      .map((org) => {
        const filteredProjects = org.projects.filter((project) => {
          if (project.name.toLowerCase().includes(q)) return true
          if (project.dashboards?.some((d) => d.name.toLowerCase().includes(q)))
            return true
          if (project.insights?.some((i) => i.name.toLowerCase().includes(q)))
            return true
          if (visibleToolNames.some((t) => t.name.toLowerCase().includes(q)))
            return true
          return false
        })
        if (filteredProjects.length === 0) return null
        return { ...org, projects: filteredProjects }
      })
      .filter(Boolean) as CachedOrganization[]
  }, [sortedOrgs, search, settings])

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
      return orderStarredGroups(
        settings.starredItems,
        settings.starredProjectOrder
      )
        .flatMap((g) => g.items)
        .filter(
          (it) =>
            !q ||
            it.itemName.toLowerCase().includes(q) ||
            it.projectName.toLowerCase().includes(q)
        )
        .map((item) => ({
          key: starKey(item),
          open: () => handleOpenItem(null, item)
        }))
    }
    // "all" tab: visible tool links + open foldout rows, top to bottom
    const rows: NavRow[] = []
    const searching = search.trim().length > 0
    for (const org of filteredOrgs) {
      for (const project of org.projects) {
        if (!(expandedProjects.includes(project.id) || searching)) continue
        const visibleTools =
          settings.projectToolOverrides[project.id] ?? settings.visibleTools
        for (const tool of TOOLS.filter((t) => visibleTools.includes(t.id))) {
          if (tool.id === "dashboards" || tool.id === "insights") continue
          const item: StarredItem = {
            type: "tool",
            projectId: project.id,
            projectName: project.name,
            itemId: tool.id,
            itemName: tool.name
          }
          rows.push({
            key: starKey(item),
            open: () => handleOpenItem(null, item)
          })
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
            rows.push({
              key: starKey(item),
              open: () => handleOpenItem(null, item)
            })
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
            rows.push({
              key: starKey(item),
              open: () => handleOpenItem(null, item)
            })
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

  const TAB_ORDER: Array<"all" | "starred" | "recent"> = [
    "all",
    "starred",
    "recent"
  ]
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
      visibleTools={
        settings.projectToolOverrides[project.id] ?? settings.visibleTools
      }
      instanceUrl={settings.instanceUrl}
      isStarred={isStarred}
      selectedKey={selectedKey}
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
        <button
          className={`tab ${activeTab === "all" ? "is-active" : ""}`}
          onClick={() => setActiveTab("all")}>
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
              <div className="org-group">
                {filteredOrgs.flatMap((org) =>
                  org.projects.map(renderProjectCard)
                )}
              </div>
            ) : (
              filteredOrgs.map((org) => (
                <div key={org.id}>
                  <div className="section-header">{org.name}</div>
                  <div className="org-group">
                    {org.projects.map(renderProjectCard)}
                  </div>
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
          search={starredSearch}
          onSearchChange={setStarredSearch}
          isStarred={isStarred}
          selectedKey={selectedKey}
          onOpenItem={handleOpenItem}
          onToggleStar={handleToggleStar}
          onReorderItems={handleReorderStarredItems}
          onReorderGroups={handleReorderStarredGroups}
        />
      )}

      {activeTab === "recent" && (
        <RecentTab
          recents={recents}
          isStarred={isStarred}
          selectedKey={selectedKey}
          onOpenRecent={handleOpenRecent}
          onToggleStar={handleToggleStar}
        />
      )}
    </div>
  )
}

export default Popup
