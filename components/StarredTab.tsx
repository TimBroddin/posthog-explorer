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
  const groups = orderStarredGroups(
    settings.starredItems,
    settings.starredProjectOrder
  )

  if (groups.length === 0) {
    return (
      <div className="no-results">
        Nothing starred yet. Hover any project, tool, dashboard or insight and
        press ☆.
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
                <button
                  className="star-btn is-starred"
                  onClick={() => onToggleStar(item)}
                  title="Unstar">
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
