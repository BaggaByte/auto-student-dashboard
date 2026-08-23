import { DAY_ORDER } from "../lib/timetable";

export default function WeekGrid({ weekSchedule }) {
  // Build a unified sorted list of every distinct time range across the week.
  const timeRanges = [...new Set(Object.values(weekSchedule).flat().map((c) => c.timeRange))].sort((a, b) => {
    const first = Object.values(weekSchedule).flat().find((c) => c.timeRange === a);
    const second = Object.values(weekSchedule).flat().find((c) => c.timeRange === b);
    return (first?.startMinutes ?? 0) - (second?.startMinutes ?? 0);
  });

  return (
    <div className="px-5 sm:px-8 pb-6 overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr>
            <th className="text-eyebrow p-2 border-b border-panel-2">TIME</th>
            {DAY_ORDER.map((day) => (
              <th key={day} className="text-eyebrow p-2 border-b border-panel-2">{day}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {timeRanges.map((range) => (
            <tr key={range}>
              <td className="font-mono p-2 border-b border-panel-2 text-text-muted whitespace-nowrap">{range}</td>
              {DAY_ORDER.map((day) => {
                const cls = weekSchedule[day].find((c) => c.timeRange === range);
                return (
                  <td key={day} className="p-2 border-b border-panel-2 text-text">
                    {cls ? (
                      <>
                        <div className="font-medium">{cls.cell.code}</div>
                        {cls.cell.room && <div className="text-text-muted">{cls.cell.room}</div>}
                      </>
                    ) : (
                      <span className="text-panel-2">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
