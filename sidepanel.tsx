import { ExplorerPage } from "~components/Explorer"

export default function SidePanel() {
  const detached = location.hash === "#window"
  const needsReload = detached && !chrome.runtime.getManifest().side_panel
  return (
    <>
      {detached && (
        <div className="window-note" role="status">
          {needsReload
            ? "To dock this window, reload PostHog Explorer at chrome://extensions, then open a fresh tab."
            : "Opened in a separate window because the browser sidebar is unavailable."}
        </div>
      )}
      <ExplorerPage panel />
    </>
  )
}
