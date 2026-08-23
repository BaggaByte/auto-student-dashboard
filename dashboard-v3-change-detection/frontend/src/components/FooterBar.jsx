export default function FooterBar({ summary, weekGridOpen, onToggleWeekGrid, apiUrl }) {
  const subjects = Object.entries(summary);

  return (
    <div className="px-5 sm:px-8 py-4 border-t border-panel-2 space-y-4">
      {subjects.length > 0 && (
        <div>
          <p className="text-eyebrow mb-2">ATTENDANCE</p>
          <div className="flex flex-wrap gap-2">
            {subjects.map(([code, stats]) => (
              <div key={code} className="font-mono text-xs px-2.5 py-1.5 rounded-md bg-panel border border-panel-2">
                <span className="text-text">{code}</span>{" "}
                <span className={stats.percentage == null ? "text-text-muted" : stats.percentage < 75 ? "text-danger" : "text-accent-2"}>
                  {stats.percentage == null ? "—" : `${stats.percentage}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={onToggleWeekGrid}
          className="text-xs font-mono text-text-muted hover:text-text transition-colors"
        >
          {weekGridOpen ? "hide full week ▲" : "show full week ▼"}
        </button>
        <a
          href={`${apiUrl}/api/export.ics`}
          className="text-xs font-mono px-3 py-2 rounded-md bg-accent/15 text-accent border border-accent/40 hover:bg-accent/25 transition-colors"
        >
          Export to calendar (.ics)
        </a>
      </div>
    </div>
  );
}
