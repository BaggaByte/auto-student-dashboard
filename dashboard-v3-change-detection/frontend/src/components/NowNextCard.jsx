import { useEffect, useRef, useState } from "react";
import { formatMinutes } from "../lib/timetable";

function FlapValue({ value }) {
  const [display, setDisplay] = useState(value);
  const [flipping, setFlipping] = useState(false);
  const prevValue = useRef(value);

  useEffect(() => {
    if (value !== prevValue.current) {
      setFlipping(true);
      const timeout = setTimeout(() => {
        setDisplay(value);
        setFlipping(false);
      }, 220);
      prevValue.current = value;
      return () => clearTimeout(timeout);
    }
  }, [value]);

  return (
    <span className={`inline-block ${flipping ? "animate-flip" : ""}`}>
      {display}
    </span>
  );
}

export default function NowNextCard({ current, next, nowMinutes }) {
  const minutesToNext = next ? next.startMinutes - nowMinutes : null;

  return (
    <div className="grid sm:grid-cols-2 gap-3 px-5 sm:px-8 py-5">
      {/* NOW */}
      <div className="rounded-lg bg-panel border border-panel-2 p-5 relative overflow-hidden">
        <p className="text-eyebrow text-accent">NOW</p>
        {current ? (
          <>
            <h2 className="font-display text-2xl sm:text-3xl text-text mt-1">
              <FlapValue value={current.cell.code} />
            </h2>
            <p className="text-sm text-text-muted mt-1">
              {current.cell.room && `${current.cell.room} · `}
              {formatMinutes(current.startMinutes)}–{formatMinutes(current.endMinutes)}
            </p>
            {current.cell.teacher && <p className="text-xs text-text-muted mt-2">{current.cell.teacher}</p>}
          </>
        ) : (
          <h2 className="font-display text-2xl sm:text-3xl text-text-muted mt-1">Free</h2>
        )}
      </div>

      {/* NEXT */}
      <div className="rounded-lg bg-panel border border-panel-2 p-5">
        <p className="text-eyebrow text-accent-2">NEXT</p>
        {next ? (
          <>
            <h2 className="font-display text-2xl sm:text-3xl text-text mt-1">{next.cell.code}</h2>
            <p className="text-sm text-text-muted mt-1">
              {next.cell.room && `${next.cell.room} · `}
              starts {formatMinutes(next.startMinutes)}
            </p>
            <p className="font-mono text-xs text-accent-2 mt-2">
              in {Math.floor(minutesToNext / 60) > 0 ? `${Math.floor(minutesToNext / 60)}h ` : ""}
              {minutesToNext % 60}m
            </p>
          </>
        ) : (
          <h2 className="font-display text-2xl sm:text-3xl text-text-muted mt-1">Done for today</h2>
        )}
      </div>
    </div>
  );
}
