import { describe, expect, test } from "bun:test"

import { orderStarredGroups, starIcon, starKey, starUrl } from "./starring"
import type { StarredItem } from "./types"

const dash: StarredItem = {
  type: "dashboard",
  projectId: 1,
  projectName: "P1",
  itemId: 42,
  itemName: "KPIs"
}
const insight: StarredItem = {
  type: "insight",
  projectId: 1,
  projectName: "P1",
  itemId: 7,
  itemName: "WAU",
  shortId: "abc123"
}
const proj: StarredItem = {
  type: "project",
  projectId: 2,
  projectName: "P2",
  itemId: 2,
  itemName: "P2"
}
const tool: StarredItem = {
  type: "tool",
  projectId: 1,
  projectName: "P1",
  itemId: "replay",
  itemName: "Session Replay"
}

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
    expect(starUrl(dash, base)).toBe(
      "https://eu.posthog.com/project/1/dashboard/42"
    )
  })
  test("insight uses shortId", () => {
    expect(starUrl(insight, base)).toBe(
      "https://eu.posthog.com/project/1/insights/abc123"
    )
  })
  test("project homepage", () => {
    expect(starUrl(proj, base)).toBe("https://eu.posthog.com/project/2")
  })
  test("tool resolves path from TOOLS", () => {
    expect(starUrl(tool, base)).toBe("https://eu.posthog.com/project/1/replay")
  })
  test("strips trailing slash from instance URL", () => {
    expect(starUrl(proj, "https://eu.posthog.com/")).toBe(
      "https://eu.posthog.com/project/2"
    )
  })
  test("unknown tool id falls back to project homepage", () => {
    expect(starUrl({ ...tool, itemId: "gone" }, base)).toBe(
      "https://eu.posthog.com/project/1"
    )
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
    {
      type: "dashboard",
      projectId: 10,
      projectName: "Alpha",
      itemId: 1,
      itemName: "A1"
    },
    {
      type: "dashboard",
      projectId: 20,
      projectName: "Beta",
      itemId: 2,
      itemName: "B1"
    },
    {
      type: "insight",
      projectId: 10,
      projectName: "Alpha",
      itemId: 3,
      itemName: "A2",
      shortId: "x"
    }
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
      {
        type: "dashboard",
        projectId: 30,
        projectName: "Gamma",
        itemId: 4,
        itemName: "C1"
      }
    ]
    const groups = orderStarredGroups(more, [30])
    expect(groups.map((g) => g.projectId)).toEqual([30, 10, 20])
  })
})
