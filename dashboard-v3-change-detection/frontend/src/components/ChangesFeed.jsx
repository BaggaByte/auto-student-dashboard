import { useEffect, useState } from "react";

const LAST_SEEN_KEY = "timetable_changes_last_seen";

function ChangeLine({ entry }) {
  const parts = [];
  entry.changed.forEach((c, i) =>
    parts.push(
      <li key={`c${i}`} className="flex items-start gap-2">
        <span className="text-accent shrink-0">~</span>
        <span>
          <span className="text-text">{c.after.code || c.after.raw}</span>{" "}
          <span className="text-text-muted">
            {c.day} {c.timeRange} — {c.before.room !== c.after.room ? `room ${c.before.room || "?"} → ${c.after.room || "?"}` : "details updated"}
          </span>
        </span>
      </li>
    )
  );
  entry.added.forEach((a, i) =>
    parts.push(
      <li key={`a${i}`} className="flex items-start gap-2">
        <span className="text-accent-2 shrink-0">+</span>
        <span>
          <span className="text-text">{a.cell.code || a.cell.raw}</span>{" "}
          <span className="text-text-muted">added {a.day} {a.timeRange}</span>
        </span>
      </li>
    )
  );
  entry.removed.forEach((r, i) =>
    parts.push(
      <li key={`r${i}`} className="flex items-start gap-2">
        <span className="text-danger shrink-0">−</span>
        <span>
          <span className="text-text">{r.cell.code || r.cell.raw}</span>{" "}
          <span className="text-text-muted">removed from {r.day} {r.timeRange}</span>
        </span>
      </li>
    )
  );
  return parts;
}

export default function ChangesFeed({ apiUrl, refreshTrigger }) {
  const [history, setHistory] = useState([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch(`${apiUrl}/api/changes`)
      .then((r) => r.json())
      .then((json) => {
        setHistory(json.history || []);
        setDismissed(false); // a fresh sync may have new changes worth re-showing
      })
      .catch(() => {});
  }, [apiUrl, refreshTrigger]);

  if (history.length === 0 || dismissed) return null;

  const lastSeen = localStorage.getItem(LAST_SEEN_KEY);
  const hasUnseen = !lastSeen || new Date(history[0].timestamp) > new Date(lastSeen);
  if (!hasUnseen) return null;

  const handleDismiss = () => {
    localStorage.setItem(LAST_SEEN_KEY, history[0].timestamp);
    setDismissed(true);
  };

  const latest = history[0];
  const totalChanges = latest.added.length + latest.removed.length + latest.changed.length;

  return (
    <div className="mx-5 sm:mx-8 mt-4 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3">
      <div className="flex items-center justify-between">
        <p className="text-eyebrow text-accent">
          {totalChanges} change{totalChanges !== 1 ? "s" : ""} since last sync
        </p>
        <button onClick={handleDismiss} className="text-xs text-text-muted hover:text-text">
          dismiss
        </button>
      </div>
      <ul className="mt-2 space-y-1.5 text-sm">
        <ChangeLine entry={latest} />
      </ul>
    </div>
  );
}
