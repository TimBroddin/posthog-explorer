import type { RecentItem, StarredItem } from "~lib/types"
import { formatTimeAgo } from "~lib/utils"

export function RecentTab({
  recents,
  isStarred,
  selectedKey,
  onOpenRecent,
  onToggleStar
}: {
  recents: RecentItem[]
  isStarred: (item: StarredItem) => boolean
  selectedKey: string | null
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
            <a
              className={`recent-item ${selectedKey === `recent:${item.url}` ? "is-selected" : ""}`}
              data-nav-key={`recent:${item.url}`}
              href={item.url}
              onClick={(e) => onOpenRecent(e, item)}>
              <span className="recent-icon">{item.icon}</span>
              <span className="recent-name">{item.name}</span>
              <span className="recent-project">{item.projectName}</span>
              <span className="recent-time">
                {formatTimeAgo(item.timestamp)}
              </span>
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
