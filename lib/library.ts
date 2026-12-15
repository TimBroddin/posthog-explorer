import { orderStarredGroups, starKey } from "./starring"
import type { CachedData, CachedProject, Settings, StarredItem } from "./types"

export function visibleOrganizations(
  cache: CachedData | null,
  settings: Settings | null
) {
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
}

export function projectLink(project: CachedProject): StarredItem {
  return {
    type: "project",
    projectId: project.id,
    projectName: project.name,
    itemId: project.id,
    itemName: project.name
  }
}

export function dashboardLinks(project: CachedProject): StarredItem[] {
  return (project.dashboards ?? []).map((dashboard) => ({
    ...projectLink(project),
    type: "dashboard",
    itemId: dashboard.id,
    itemName: dashboard.name || `Dashboard ${dashboard.id}`
  }))
}

export function buildLibrary(cache: CachedData | null, settings: Settings) {
  const projects = visibleOrganizations(cache, settings).flatMap((org) =>
    org.projects.map((project) => ({ ...project, org: org.name }))
  )
  const byId = new Map(projects.map((p) => [p.id, p]))
  const hidden = new Set(settings.hiddenProjects)
  for (const org of cache?.organizations ?? []) {
    if (settings.hiddenOrgs.includes(org.id)) {
      for (const project of org.projects) hidden.add(project.id)
    }
  }

  // Saved links remain usable offline, even before the first successful sync.
  const groups = orderStarredGroups(
    settings.starredItems,
    settings.starredProjectOrder
  )
    .filter((group) => !hidden.has(group.projectId))
    .map((group) => {
      const project = byId.get(group.projectId) ?? {
        id: group.projectId,
        name: group.projectName,
        org: ""
      }
      const dashboards = dashboardLinks(project)
      const items = group.items
        .filter((item) => item.type !== "project")
        .map(
          (item) =>
            dashboards.find((d) => starKey(d) === starKey(item)) ?? {
              ...item,
              projectName: project.name
            }
        )
      return { project, items }
    })

  const links = new Map<string, StarredItem>()
  for (const { project, items } of groups) {
    for (const item of [projectLink(project), ...items])
      links.set(starKey(item), item)
  }
  for (const project of projects) {
    for (const item of [projectLink(project), ...dashboardLinks(project)])
      links.set(starKey(item), item)
  }
  return { projects, groups, hidden, links: [...links.values()] }
}
