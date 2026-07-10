export function Header({ onSettings }: { onSettings: () => void }) {
  return (
    <div className="header">
      <span className="header-logo">🦔</span>
      <span className="header-title">PostHog Explorer</span>
      <button className="header-settings" onClick={onSettings} title="Settings">
        ⚙
      </button>
    </div>
  )
}
