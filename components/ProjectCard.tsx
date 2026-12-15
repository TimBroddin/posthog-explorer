import { TOOLS } from "~lib/constants"
import { starKey, starUrl } from "~lib/starring"
import type {
  CachedProject,
  Dashboard,
  Insight,
  StarredItem,
  ToolDefinition
} from "~lib/types"

import { Avatar, Icon, ToolIcon } from "./ExplorerArt"

export function ProjectCard({
  project,
  expanded,
  loading,
  showDashboards,
  showInsights,
  visibleTools,
  instanceUrl,
  isStarred,
  selectedKey,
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
  selectedKey: string | null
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

  const projectItem = (): StarredItem => ({
    type: "project",
    projectId: project.id,
    projectName: project.name,
    itemId: project.id,
    itemName: project.name
  })

  return (
    <div className="project-card">
      <div className="project-header" onClick={onToggle}>
        <button
          className="project-name"
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation()
            onToggle()
          }}>
          <Avatar id={project.id} name={project.name} />
          {project.name}
        </button>
        <span className="project-actions">
          <button
            className={`row-btn star-btn ${isStarred(projectItem()) ? "is-starred" : ""}`}
            onClick={(e) => {
              e.stopPropagation()
              onToggleStar(projectItem())
            }}
            title={
              isStarred(projectItem()) ? "Unstar project" : "Star project"
            }>
            <Icon name="star" size={16} />
          </button>
          <button
            className="row-btn home-btn"
            onClick={(e) => {
              e.stopPropagation()
              onOpenItem(null, projectItem())
            }}
            title="Open project homepage">
            <Icon name="tool" size={16} />
          </button>
        </span>
        <span className="project-chevron">
          <Icon name="down" size={16} />
        </span>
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
                    href={starUrl(toolItem(tool), instanceUrl)}
                    onClick={(e) => {
                      e.preventDefault()
                      onToggleDashboards()
                    }}>
                    <ToolIcon id={tool.id} /> {tool.name}{" "}
                    {showDashboards ? "▴" : "▾"}
                  </a>
                )
              }
              if (tool.id === "insights") {
                return (
                  <a
                    key={tool.id}
                    className="tool-link"
                    href={starUrl(toolItem(tool), instanceUrl)}
                    onClick={(e) => {
                      e.preventDefault()
                      onToggleInsights()
                    }}>
                    <ToolIcon id={tool.id} /> {tool.name}{" "}
                    {showInsights ? "▴" : "▾"}
                  </a>
                )
              }
              const item = toolItem(tool)
              const starred = isStarred(item)
              return (
                <span key={tool.id} className="tool-cell">
                  <a
                    className={`tool-link ${selectedKey === starKey(item) ? "is-selected" : ""}`}
                    data-nav-key={starKey(item)}
                    href={starUrl(item, instanceUrl)}
                    onClick={(e) => onOpenItem(e, item)}>
                    <ToolIcon id={tool.id} /> {tool.name}
                  </a>
                  <button
                    className={`tool-star star-btn ${starred ? "is-starred" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleStar(item)
                    }}
                    title={starred ? "Unstar" : "Star"}>
                    <Icon name="star" size={14} />
                  </button>
                </span>
              )
            })}
          </div>

          {loading && <div className="spinner">Loading details...</div>}

          {showDashboards &&
            project.dashboards &&
            project.dashboards.length > 0 && (
              <div className="foldout">
                <div className="foldout-header">Dashboards</div>
                {project.dashboards.map((dashboard) => {
                  const item = dashboardItem(dashboard)
                  const starred = isStarred(item)
                  return (
                    <div key={dashboard.id} className="foldout-row">
                      <a
                        className={`foldout-item ${selectedKey === starKey(item) ? "is-selected" : ""}`}
                        data-nav-key={starKey(item)}
                        href={starUrl(item, instanceUrl)}
                        onClick={(e) => onOpenItem(e, item)}>
                        {dashboard.name}
                      </a>
                      <button
                        className={`star-btn ${starred ? "is-starred" : ""}`}
                        onClick={() => onToggleStar(item)}
                        title={starred ? "Unstar" : "Star"}>
                        <Icon name="star" size={14} />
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
                      className={`foldout-item ${selectedKey === starKey(item) ? "is-selected" : ""}`}
                      data-nav-key={starKey(item)}
                      href={starUrl(item, instanceUrl)}
                      onClick={(e) => onOpenItem(e, item)}>
                      {insight.name}
                    </a>
                    <button
                      className={`star-btn ${starred ? "is-starred" : ""}`}
                      onClick={() => onToggleStar(item)}
                      title={starred ? "Unstar" : "Star"}>
                      <Icon name="star" size={14} />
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
