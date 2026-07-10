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
        <a
          key={i}
          className="recent-item"
          href={item.url}
          onClick={(e) => onOpenRecent(e, item)}>
          <span className="recent-icon">{item.icon}</span>
          <span className="recent-name">{item.name}</span>
          <span className="recent-project">{item.projectName}</span>
        </a>
      ))}
    </div>
  )
}
