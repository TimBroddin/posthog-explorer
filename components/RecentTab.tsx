import type { RecentItem, StarredItem } from "~lib/types"
import { formatTimeAgo } from "~lib/utils"

import { Icon } from "./ExplorerArt"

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
    <div className="recents">
      {recents.map((item, i) => {
        const starred = item.starRef ? isStarred(item.starRef) : false
        return (
          <div key={i} className="starred-row">
            <a
              className={`recent-item ${selectedKey === `recent:${item.url}` ? "is-selected" : ""}`}
              data-nav-key={`recent:${item.url}`}
              href={item.url}
              onClick={(e) => onOpenRecent(e, item)}>
              <span className="recent-icon">
                <Icon name={item.starRef?.type ?? "tool"} size={16} />
              </span>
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
                <Icon name="star" size={16} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
