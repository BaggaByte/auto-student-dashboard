import { useEffect, useState } from "react";

export default function Header({ lastSynced, onRefresh, refreshing }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const syncedLabel = lastSynced
    ? new Date(lastSynced).toLocaleString([], { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" })
    : "never";

  return (
    <header className="flex items-center justify-between px-5 py-4 sm:px-8 border-b border-panel-2">
      <div>
        <p className="text-eyebrow">TIMETABLE</p>
        <h1 className="font-display text-xl sm:text-2xl text-text tracking-tight">Board</h1>
      </div>

      <div className="flex items-center gap-5">
        <div className="text-right hidden sm:block">
          <p className="font-mono text-lg text-text tabular-nums">
            {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </p>
          <p className="text-xs text-text-muted">synced {syncedLabel}</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="text-xs font-mono px-3 py-2 rounded-md border border-panel-2 text-text-muted hover:text-accent hover:border-accent/50 transition-colors disabled:opacity-50"
        >
          {refreshing ? "SYNCING…" : "SYNC NOW"}
        </button>
      </div>
    </header>
  );
}
