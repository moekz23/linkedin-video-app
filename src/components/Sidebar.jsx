export default function Sidebar({ types, activeId, onSelect, onQueue, queueActive }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        Dream<span>well</span>
      </div>
      {types.map(t => (
        <button
          key={t.id}
          className={`sidebar-btn${activeId === t.id && !queueActive ? ' active' : ''}`}
          onClick={() => onSelect(t.id)}
        >
          <span className="sidebar-btn-icon">{t.icon}</span>
          <div>
            <div className="sidebar-btn-label">{t.label}</div>
            <div className="sidebar-btn-sub">{t.description}</div>
          </div>
        </button>
      ))}
      <div className="sidebar-divider" />
      <button
        className={`sidebar-btn${queueActive ? ' active' : ''}`}
        onClick={onQueue}
      >
        <span className="sidebar-btn-icon">📋</span>
        <div>
          <div className="sidebar-btn-label">Review Queue</div>
          <div className="sidebar-btn-sub">Approve or reject drafts</div>
        </div>
      </button>
    </aside>
  )
}
