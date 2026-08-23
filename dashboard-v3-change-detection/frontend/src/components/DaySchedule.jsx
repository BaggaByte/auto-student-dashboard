import { DAY_ORDER, computeFreeGaps, formatMinutes } from "../lib/timetable";

const STATUS_STYLES = {
  present: "bg-accent-2/15 text-accent-2 border-accent-2/40",
  absent: "bg-danger/15 text-danger border-danger/40",
  cancelled: "bg-panel-2 text-text-muted border-panel-2",
};

function AttendanceControls({ cls, dateStr, selectedDay, attendanceEntries, onMark }) {
  const key = `${dateStr}_${cls.timeRange}`;
  const current = attendanceEntries[key]?.status;

  return (
    <div className="flex gap-1.5 shrink-0">
      {["present", "absent", "cancelled"].map((status) => (
        <button
          key={status}
          onClick={() => onMark({ date: dateStr, day: selectedDay, timeRange: cls.timeRange, subjectCode: cls.cell.code, status })}
          className={`text-[10px] uppercase tracking-wide font-mono px-2 py-1 rounded border transition-colors
            ${current === status ? STATUS_STYLES[status] : "border-panel-2 text-text-muted hover:border-text-muted/60"}`}
        >
          {status === "present" ? "P" : status === "absent" ? "A" : "C"}
        </button>
      ))}
    </div>
  );
}

export default function DaySchedule({ weekSchedule, selectedDay, onSelectDay, dateForSelectedDay, attendanceEntries, onMark }) {
  const dayClasses = weekSchedule[selectedDay] || [];
  const gaps = computeFreeGaps(dayClasses);

  const rows = [];
  dayClasses.forEach((cls, i) => {
    rows.push({ type: "class", cls });
    const gap = gaps.find((g) => g.afterIndex === i);
    if (gap) rows.push({ type: "gap", gap });
  });

  return (
    <div className="px-5 sm:px-8">
      {/* Day tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
        {DAY_ORDER.map((day) => (
          <button
            key={day}
            onClick={() => onSelectDay(day)}
            className={`font-mono text-xs px-3 py-1.5 rounded-md whitespace-nowrap transition-colors border
              ${day === selectedDay
                ? "bg-accent/15 text-accent border-accent/40"
                : "border-transparent text-text-muted hover:text-text"}`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Schedule list */}
      <div className="mt-4 space-y-2 pb-6">
        {rows.length === 0 && (
          <p className="text-text-muted text-sm py-8 text-center">No classes scheduled.</p>
        )}
        {rows.map((row, i) =>
          row.type === "class" ? (
            <div key={i} className="flex items-center justify-between gap-3 bg-panel border border-panel-2 rounded-lg px-4 py-3">
              <div className="min-w-0">
                <p className="font-mono text-xs text-text-muted">{row.cls.timeRange}</p>
                <p className="text-text font-medium truncate">{row.cls.cell.code || row.cls.cell.raw}</p>
                {row.cls.cell.room && <p className="text-xs text-text-muted">{row.cls.cell.room}</p>}
              </div>
              <AttendanceControls
                cls={row.cls}
                dateStr={dateForSelectedDay}
                selectedDay={selectedDay}
                attendanceEntries={attendanceEntries}
                onMark={onMark}
              />
            </div>
          ) : (
            <div key={i} className="flex items-center gap-3 px-4 py-1.5 text-xs text-accent-2/80 font-mono">
              <span className="flex-1 border-t border-dashed border-accent-2/20" />
              free · {formatMinutes(row.gap.startMinutes)}–{formatMinutes(row.gap.endMinutes)} ({row.gap.minutes}m)
              <span className="flex-1 border-t border-dashed border-accent-2/20" />
            </div>
          )
        )}
      </div>
    </div>
  );
}
