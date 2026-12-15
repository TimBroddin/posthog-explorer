import { PanelRightOpen } from "lucide-react"
import { useEffect, useState } from "react"

export function PanelButton({ compact = false }: { compact?: boolean }) {
  const [windowId, setWindowId] = useState<number>()
  const [error, setError] = useState(false)

  // Keep the native call synchronous with the click once the window is known.
  useEffect(() => {
    if (chrome.sidePanel?.open) {
      chrome.windows
        .getCurrent()
        .then((win) => setWindowId(win.id))
        .catch(() => setWindowId(undefined))
    }
  }, [])

  async function openSidebar() {
    setError(false)
    try {
      if (!chrome.sidePanel?.open) throw new Error("Side panel unavailable")
      const id = windowId ?? (await chrome.windows.getCurrent()).id
      if (id === undefined) throw new Error("Window unavailable")
      await chrome.sidePanel.open({ windowId: id })
    } catch {
      // Unpacked installs can load new JS before Chrome reloads the manifest.
      // Keep the same panel usable in browsers without native side panels.
      try {
        const url = chrome.runtime.getURL("sidepanel.html#window")
        await chrome.windows.create({
          url,
          type: "popup",
          width: 400,
          height: Math.min(900, screen.availHeight)
        })
      } catch {
        setError(true)
        return
      }
    }
    if (compact) window.close()
  }

  return (
    <>
      <button
        className="panel-button"
        aria-label="Open sidebar"
        title="Open sidebar"
        onClick={openSidebar}>
        <PanelRightOpen size={18} />
        {!compact && <span>Open sidebar</span>}
      </button>
      {error && (
        <span role="alert" className="panel-error">
          Couldn’t open sidebar. Reload PostHog Explorer at chrome://extensions.
        </span>
      )}
    </>
  )
}
