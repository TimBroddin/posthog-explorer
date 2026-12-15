import { useEffect, useState } from "react"

import { fetchDashboards } from "~lib/api"
import {
  API_CALL_DELAY_MS,
  DEMO_DATA,
  DEMO_RECENTS,
  DEMO_SETTINGS
} from "~lib/constants"
import { dashboardLinks, projectLink } from "~lib/library"
import { starKey } from "~lib/starring"
import {
  getCachedData,
  getRecents,
  getSettings,
  saveCachedData,
  saveSettings
} from "~lib/storage"
import type { CachedData, RecentItem, Settings, StarredItem } from "~lib/types"
import { delay } from "~lib/utils"

interface Snapshot {
  settings: Settings
  cache: CachedData | null
  recents: RecentItem[]
}

export function useSnapshot() {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  useEffect(() => {
    let generation = 0
    async function read() {
      const current = ++generation
      const [settings, cache, recents] = await Promise.all([
        getSettings(),
        getCachedData(),
        getRecents()
      ])
      if (current === generation) setSnapshot({ settings, cache, recents })
    }
    function changed(
      changes: Record<string, chrome.storage.StorageChange>,
      area: string
    ) {
      if (
        area === "local" &&
        (changes.settings || changes.cachedData || changes.recents)
      )
        void read()
    }
    chrome.storage.onChanged.addListener(changed)
    void read()
    return () => {
      generation++
      chrome.storage.onChanged.removeListener(changed)
    }
  }, [])
  return snapshot
}

export function useExplorer(snapshot: Snapshot, demo: boolean) {
  const [demoStars, setDemoStars] = useState(() => [
    ...DEMO_SETTINGS.starredItems,
    ...DEMO_DATA.organizations
      .flatMap((org) => org.projects)
      .slice(1)
      .flatMap((project) => [projectLink(project), ...dashboardLinks(project)])
  ])
  const settings = demo
    ? { ...DEMO_SETTINGS, starredItems: demoStars }
    : snapshot.settings
  const cache = demo ? DEMO_DATA : snapshot.cache
  const recents = demo ? DEMO_RECENTS : snapshot.recents
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<number[]>([])
  const [notice, setNotice] = useState("")
  const [controller, setController] = useState<AbortController>()
  useEffect(() => () => controller?.abort(), [controller])

  async function toggle(item: StarredItem) {
    const stars = settings.starredItems
    const others = stars.filter((s) => starKey(s) !== starKey(item))
    const starredItems =
      others.length === stars.length ? [...stars, item] : others
    if (demo) return setDemoStars(starredItems)
    try {
      await saveSettings({ starredItems })
    } catch {
      setNotice("Couldn’t save favorites. Try again.")
    }
  }

  async function refresh() {
    setNotice("")
    setLoading(true)
    try {
      await chrome.runtime.sendMessage({ type: "refresh" })
    } catch {
      setNotice("Couldn’t refresh projects. Try again.")
    } finally {
      setLoading(false)
    }
  }

  // Fetch only on request. Merge each result into the latest popup cache.
  async function loadDashboards(ids: number[]) {
    if (demo || !ids.length) return
    controller?.abort()
    const task = new AbortController()
    setController(task)
    setErrors((current) => current.filter((id) => !ids.includes(id)))
    try {
      for (const id of ids) {
        if (task.signal.aborted) break
        try {
          const dashboards = await fetchDashboards(
            settings.instanceUrl,
            settings.apiKey,
            id,
            task.signal
          )
          const [current, latest] = await Promise.all([
            getSettings(),
            getCachedData()
          ])
          if (
            task.signal.aborted ||
            current.instanceUrl !== settings.instanceUrl ||
            current.apiKey !== settings.apiKey
          )
            break
          const project = latest?.organizations
            .flatMap((org) => org.projects)
            .find((p) => p.id === id)
          if (project) {
            project.dashboards = dashboards
            await saveCachedData(latest)
          }
        } catch {
          if (!task.signal.aborted) setErrors((current) => [...current, id])
        }
        if (ids.length > 1) await delay(API_CALL_DELAY_MS)
      }
    } finally {
      setController((current) => (current === task ? undefined : current))
    }
  }

  return {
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
  }
}
