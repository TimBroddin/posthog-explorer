import { hedgehog, Icon } from "./ExplorerArt"
import { PanelButton } from "./PanelButton"

export function Header({ onSettings }: { onSettings: () => void }) {
  return (
    <div className="header">
      <img className="header-logo" src={hedgehog} alt="" />
      <span className="header-title">
        PostHog <span>Explorer</span>
      </span>
      <PanelButton compact />
      <button
        className="header-settings"
        onClick={onSettings}
        title="Settings"
        aria-label="Settings">
        <Icon name="settings" />
      </button>
    </div>
  )
}
