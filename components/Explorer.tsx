import { useEffect, useMemo, useRef, useState } from "react"

import { Avatar, Icon, Landscape, ToolIcon } from "~components/ExplorerArt"
import { useExplorer, useSnapshot } from "~hooks/useExplorer"
import { buildLibrary, dashboardLinks, projectLink } from "~lib/library"
import { starIcon, starKey, starUrl } from "~lib/starring"
import { addRecent } from "~lib/storage"
import type { CachedProject, RecentItem, StarredItem } from "~lib/types"
import { formatTimeAgo } from "~lib/utils"

import { PanelButton } from "./PanelButton"

import "../newtab.css"

const options = () => chrome.runtime.openOptionsPage()

function Header({
  panel,
  children
}: {
  panel: boolean
  children?: React.ReactNode
}) {
  return (
    <header>
      <div className="scenery">
        <Landscape />
      </div>
      <div className="masthead">
        <h1>
          PostHog <span>Explorer</span>
        </h1>
        {children}
        {!panel && <PanelButton />}
        <button
          className="square"
          title="Settings"
          aria-label="Settings"
          onClick={options}>
          <Icon name="settings" size={19} />
        </button>
      </div>
    </header>
  )
}

export function ExplorerPage({ panel = false }: { panel?: boolean }) {
  const snapshot = useSnapshot()
  const [preview, setPreview] = useState(false)
  if (!snapshot) return null
  const { apiKey, demoMode, instanceUrl } = snapshot.settings
  const demo = demoMode || (!apiKey && preview)
  if (!apiKey && !demo)
    return (
      <main className="setup">
        <Header panel={panel} />
        <section className="welcome">
          <h2>Your PostHog shortcuts</h2>
          <p>
            Connect PostHog to open your favorite projects and dashboards from{" "}
            {panel ? "the sidebar" : "every new tab"}.
          </p>
          <div className="actions">
            <button className="primary" onClick={options}>
              Connect PostHog <Icon name="arrow" />
            </button>
            <button onClick={() => setPreview(true)}>Try demo</button>
          </div>
        </section>
      </main>
    )
  return (
    <Explorer
      key={demo ? "demo" : instanceUrl}
      panel={panel}
      snapshot={snapshot}
      demo={demo}
      exit={() => setPreview(false)}
    />
  )
}

function Explorer({
  panel,
  snapshot,
  demo,
  exit
}: {
  panel: boolean
  snapshot: ReturnType<typeof useSnapshot>
  demo: boolean
  exit: () => void
}) {
  const {
    settings,
    cache,
    recents,
    toggle,
    refresh,
    loading,
    errors,
    notice,
    loadDashboards,
    controller
  } = useExplorer(snapshot, demo)
  const { projects, groups, hidden, links } = useMemo(
    () => buildLibrary(cache, settings),
    [cache, settings]
  )
  const [tab, setTab] = useState<"favorites" | "projects">()
  const favorites =
    (tab ?? (groups.length ? "favorites" : "projects")) === "favorites"
  const [expanded, setExpanded] = useState<number>()
  const [search, setSearch] = useState("")
  const [cursor, setCursor] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const query = search.trim().toLowerCase()
  const matches = query
    ? links.filter((link) =>
        `${link.projectName} ${link.itemName}`.toLowerCase().includes(query)
      )
    : []
  const missing = projects.filter((p) => !p.dashboards)
  const starred = new Set(settings.starredItems.map(starKey))
  const recent = recents
    .filter((r) => !r.starRef || !hidden.has(r.starRef.projectId))
    .slice(0, 5)
  const cards = favorites
    ? groups
    : projects.map((project) => ({ project, items: [] as StarredItem[] }))
  const [message, setMessage] = useState("")
  const [, tick] = useState(0)

  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.target !== input.current
      ) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    const timer = setInterval(() => tick((t) => t + 1), 60000)
    window.addEventListener("keydown", focus)
    return () => {
      window.removeEventListener("keydown", focus)
      clearInterval(timer)
    }
  }, [])
  function clear() {
    setSearch("")
    setCursor(0)
    input.current?.focus()
  }

  function linkProps(item: StarredItem, previous?: RecentItem) {
    const url = previous?.url ?? starUrl(item, settings.instanceUrl)
    const record = () =>
      addRecent({
        ...(previous ?? {
          url,
          name: item.itemName,
          icon: starIcon(item),
          projectName: item.projectName,
          starRef: item
        }),
        timestamp: Date.now()
      })
    return {
      href: demo ? "#" : url,
      target: panel ? "_blank" : undefined,
      onClick: async (e: React.MouseEvent) => {
        if (demo) {
          e.preventDefault()
          setMessage(
            "Demo links stay here. Connect PostHog to open your own projects."
          )
          return
        }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          void record()
          return
        }
        e.preventDefault()
        try {
          await record()
        } finally {
          if (panel) await chrome.tabs.create({ url })
          else window.location.assign(url)
        }
      },
      onAuxClick: (e: React.MouseEvent) => {
        if (!demo && e.button === 1) void record()
      }
    }
  }

  function star(item: StarredItem) {
    const active = starred.has(starKey(item))
    const label = `${active ? "Unstar" : "Star"} ${item.itemName}`
    return (
      <button
        aria-pressed={active}
        className="star"
        aria-label={label}
        title={label}
        onClick={() => {
          setTab(favorites ? "favorites" : "projects")
          void toggle(item)
        }}>
        <Icon name="star" />
      </button>
    )
  }

  function row(item: StarredItem, index?: number) {
    const result = index !== undefined
    return (
      <div
        key={starKey(item)}
        className={`row ${cursor === index ? "selected" : ""}`}>
        <a {...linkProps(item)}>
          {item.type === "tool" ? (
            <ToolIcon id={item.itemId} />
          ) : (
            <Icon name={item.type} />
          )}
          <span>{item.itemName}</span>
          {result && (
            <small>
              {item.type === "project" ? "Project" : item.projectName}
            </small>
          )}
        </a>
        {star(item)}
      </div>
    )
  }

  function card(
    project: CachedProject & { org: string },
    items: StarredItem[]
  ) {
    const home = projectLink(project)
    const open = expanded === project.id
    const failed = errors.includes(project.id)
    const other = open
      ? dashboardLinks(project).filter(
          (d) => !favorites || !starred.has(starKey(d))
        )
      : []
    return (
      <article key={project.id}>
        <div className="project">
          <a {...linkProps(home)}>
            <Avatar id={project.id} name={project.name} />
            <div>
              <strong>{project.name}</strong>
              <small>{project.org}</small>
            </div>
          </a>
          {star(home)}
        </div>
        {items.map((item) => row(item))}
        <button
          className="browse"
          aria-expanded={open}
          onClick={() => {
            setExpanded(open ? undefined : project.id)
            if (!open && !project.dashboards) void loadDashboards([project.id])
          }}>
          {open
            ? "Hide dashboards"
            : favorites
              ? "Browse dashboards"
              : "Dashboards"}
          <Icon name="down" size={16} />
        </button>
        {open && (
          <div className="details">
            {failed && <p role="alert">Couldn’t load dashboards.</p>}
            {other.map((item) => row(item))}
            {!other.length && !failed && (
              <p>
                {project.dashboards
                  ? project.dashboards.length
                    ? "All dashboards starred"
                    : "No dashboards yet"
                  : controller
                    ? "Loading dashboards…"
                    : "Dashboards not loaded"}
              </p>
            )}
            {!demo && (
              <button
                disabled={!!controller}
                onClick={() => loadDashboards([project.id])}>
                <Icon name="refresh" size={14} />
                {failed ? "Retry" : "Refresh dashboards"}
              </button>
            )}
          </div>
        )}
      </article>
    )
  }

  return (
    <main className={panel ? "panel" : "tab-page"}>
      <Header panel={panel}>
        {!demo && (
          <>
            <small
              className="status"
              data-synced={!!cache?.lastRefreshed && !cache.lastError}>
              {loading
                ? "Refreshing…"
                : cache?.lastError
                  ? "Sync failed"
                  : cache?.lastRefreshed
                    ? `Updated ${formatTimeAgo(cache.lastRefreshed)}`
                    : "Waiting for sync"}
            </small>
            <button
              className="square"
              aria-label="Refresh projects"
              title="Refresh projects"
              disabled={loading}
              onClick={refresh}>
              <Icon name="refresh" />
            </button>
          </>
        )}
      </Header>
      <div className="search">
        <Icon name="search" size={22} />
        <input
          ref={input}
          aria-label="Search projects and dashboards"
          placeholder={
            panel
              ? "Search projects & dashboards"
              : "Search projects and dashboards…"
          }
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setCursor(0)
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") clear()
            if (!query || !matches.length) return
            if (e.key === "Enter")
              results.current?.querySelectorAll("a")[cursor]?.click()
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault()
              const next =
                (cursor + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
                matches.length
              setCursor(next)
              results.current?.children[next]?.scrollIntoView({
                block: "nearest"
              })
            }
          }}
        />
        {search ? (
          <button aria-label="Clear search" onClick={clear}>
            <Icon name="close" />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
      </div>
      {demo && (
        <div className="banner demo">
          <span>{message || "Demo mode · Changes are temporary."}</span>
          <button onClick={snapshot.settings.demoMode ? options : exit}>
            {snapshot.settings.demoMode ? "Demo settings" : "Exit demo"}
          </button>
        </div>
      )}
      {(notice || cache?.lastError) && (
        <p role="alert" className="banner">
          {notice || cache.lastError}{" "}
          <button onClick={options}>Check connection</button>
        </p>
      )}
      {query ? (
        <section>
          <h2 aria-live="polite">
            {matches.length} {matches.length === 1 ? "result" : "results"}
          </h2>
          <div className="list" ref={results}>
            {matches.map((item, i) => row(item, i))}
          </div>
          {!matches.length && <p>No matches for “{search}”.</p>}
          {errors.length > 0 && (
            <p role="alert">
              Some dashboards couldn’t load. Check your connection and dashboard
              access.
            </p>
          )}
          {!!missing.length && !controller && (
            <button
              className="more"
              onClick={() => loadDashboards(missing.map((p) => p.id))}>
              Search dashboards in {missing.length} more project
              {missing.length === 1 ? "" : "s"} <Icon name="arrow" />
            </button>
          )}
        </section>
      ) : (
        <>
          <nav>
            {(["favorites", "projects"] as const).map((t) => (
              <button
                key={t}
                aria-pressed={favorites === (t === "favorites")}
                onClick={() => {
                  setTab(t)
                  setExpanded(undefined)
                }}>
                <Icon name={t === "favorites" ? "star" : "project"} />
                {t === "favorites" ? "Favorites" : "All projects"}
                <span>
                  {t === "favorites" ? groups.length : projects.length}
                </span>
              </button>
            ))}
          </nav>
          {!groups.length && !!projects.length && (
            <p>Star a project or dashboard to keep it in Favorites.</p>
          )}
          <div className="grid">
            {cards.map(({ project, items }) => card(project, items))}
          </div>
          {!cards.length && (
            <div className="empty">
              {favorites ? (
                <button className="primary" onClick={() => setTab("projects")}>
                  Browse projects
                </button>
              ) : !cache && !notice ? (
                <p>Loading projects…</p>
              ) : (
                <p>
                  No visible projects.{" "}
                  <button onClick={options}>Open settings</button>
                </p>
              )}
            </div>
          )}
          {!!recent.length && (
            <section>
              <h2>
                <Icon name="clock" />
                Recently opened
              </h2>
              <div className="list">
                {recent.map((r) => (
                  <div key={r.url + r.timestamp} className="row recent">
                    <a {...linkProps(r.starRef, r)}>
                      <Icon name={r.starRef?.type ?? "tool"} />
                      <span>{r.name}</span>
                      <small>{r.projectName}</small>
                      <time>{formatTimeAgo(r.timestamp)}</time>
                    </a>
                    {r.starRef && star(r.starRef)}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {controller && (
        <button className="progress" onClick={() => controller.abort()}>
          Loading dashboards… <Icon name="close" size={16} /> Cancel
        </button>
      )}
    </main>
  )
}
