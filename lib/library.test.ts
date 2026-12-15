import { describe, expect, test } from "bun:test"

import { DEFAULT_SETTINGS, DEMO_DATA, DEMO_SETTINGS } from "./constants"
import { buildLibrary, dashboardLinks, projectLink } from "./library"
import { starKey } from "./starring"

const [web, mobile] = DEMO_DATA.organizations[0].projects
const [dashboard] = dashboardLinks(web)
const settings = {
  ...DEFAULT_SETTINGS,
  starredItems: [{ ...dashboard, itemName: "Old name" }, projectLink(mobile)],
  starredProjectOrder: [mobile.id, web.id]
}

describe("new tab library", () => {
  test("shows dashboard-only groups in popup order, using the current title", () => {
    const { groups, links } = buildLibrary(DEMO_DATA, settings)
    expect(groups.map((g) => g.project.id)).toEqual([mobile.id, web.id])
    expect(groups[1].items).toEqual([dashboard])
    expect(
      links.filter((item) => starKey(item) === starKey(dashboard))
    ).toEqual([dashboard])
  })
  test("applies visibility to favorites and search without changing stored data", () => {
    const { groups, links, projects } = buildLibrary(DEMO_DATA, {
      ...settings,
      hiddenOrgs: ["demo-org-2"],
      hiddenProjects: [web.id]
    })
    expect(groups.map((g) => g.project.id)).toEqual([mobile.id])
    expect(projects.map((p) => p.id)).toEqual([mobile.id])
    expect(links.every((item) => item.projectId === mobile.id)).toBe(true)
    expect(DEMO_DATA.organizations[0].projects).toEqual([web, mobile])
  })
  test("retains saved items when the cache is unavailable", () => {
    const { groups, links } = buildLibrary(null, DEMO_SETTINGS)
    expect(groups[0].items.map((i) => i.type)).toEqual([
      "dashboard",
      "insight",
      "tool"
    ])
    expect(links).toEqual(DEMO_SETTINGS.starredItems)
  })
  test("respects configured project order without stars", () => {
    const { groups, projects } = buildLibrary(DEMO_DATA, {
      ...DEFAULT_SETTINGS,
      orgOrder: ["demo-org-1"],
      projectOrder: [web.id, mobile.id]
    })
    expect(groups).toEqual([])
    expect(projects.map((p) => p.id)).toEqual([1001, 1002, 1003])
  })
})
