import { TOOLS } from "./constants"
import type { StarredItem } from "./types"

export interface StarredGroup {
  projectId: number
  projectName: string
  items: StarredItem[]
}

export function starKey(
  item: Pick<StarredItem, "type" | "projectId" | "itemId">
): string {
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
      group = {
        projectId: item.projectId,
        projectName: item.projectName,
        items: []
      }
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
