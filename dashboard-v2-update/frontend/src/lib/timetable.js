// Parsing + scheduling helpers shared across components.

const DAY_TO_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CELL_PATTERN = /^([\w-]+):(\w*)::([^:]*):\s*By\s+(.*?)\(([^)]*)\)\s*at\s*(.*)$/;
const TIME_RANGE_PATTERN = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/;

export function parseCell(raw) {
  const trimmed = (raw || "").trim();
  const match = trimmed.match(CELL_PATTERN);
  if (!match) {
    return { code: trimmed, type: "", group: "", teacher: "", room: "", raw: trimmed };
  }
  const [, code, type, group, teacher, , room] = match;
  return { code, type, group: group.trim(), teacher: teacher.trim(), room: room.trim(), raw: trimmed };
}

// University-day heuristic: 8-11 -> AM, 12 -> noon, 1-7 -> PM. Matches the backend's assumption.
function hourTo24(hour) {
  if (hour >= 8 && hour <= 11) return hour;
  if (hour === 12) return 12;
  if (hour >= 1 && hour <= 7) return hour + 12;
  return hour;
}

export function parseTimeRange(raw) {
  const match = (raw || "").match(TIME_RANGE_PATTERN);
  if (!match) return null;
  const [, sh, sm, eh, em] = match.map(Number);
  const startMinutes = hourTo24(sh) * 60 + sm;
  const endMinutes = hourTo24(eh) * 60 + em;
  return { startMinutes, endMinutes };
}

export function formatMinutes(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const period = h >= 12 ? "PM" : "AM";
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${String(m).padStart(2, "0")} ${period}`;
}

// Turns the raw scraped grid into { Mon: [...], Tue: [...] , ... } sorted by start time.
export function buildWeekSchedule(timetableRows) {
  const schedule = Object.fromEntries(DAY_ORDER.map((d) => [d, []]));
  if (!timetableRows || timetableRows.length === 0) return schedule;

  const header = timetableRows[0];
  const dayColumns = {};
  header.forEach((label, i) => {
    if (DAY_ORDER.includes(label)) dayColumns[i] = label;
  });

  for (const row of timetableRows.slice(1)) {
    if (!row || !row[0]) continue;
    const timeRange = row[0];
    const parsedTime = parseTimeRange(timeRange);
    if (!parsedTime) continue;

    Object.entries(dayColumns).forEach(([colIndex, day]) => {
      const rawCell = row[Number(colIndex)];
      if (!rawCell || !rawCell.trim()) return;
      schedule[day].push({
        timeRange,
        ...parsedTime,
        cell: parseCell(rawCell),
      });
    });
  }

  Object.values(schedule).forEach((list) => list.sort((a, b) => a.startMinutes - b.startMinutes));
  return schedule;
}

export function todayAbbrev(date = new Date()) {
  return DAY_ORDER[(date.getDay() + 6) % 7]; // JS Sunday=0 -> shift so Mon is first
}

export function computeNowNext(dayClasses, nowMinutes) {
  let current = null;
  let next = null;
  for (const cls of dayClasses) {
    if (nowMinutes >= cls.startMinutes && nowMinutes < cls.endMinutes) {
      current = cls;
    } else if (cls.startMinutes > nowMinutes && !next) {
      next = cls;
    }
  }
  return { current, next };
}

// Gaps of 15+ minutes between consecutive classes in a day.
export function computeFreeGaps(dayClasses, minGapMinutes = 15) {
  const gaps = [];
  for (let i = 0; i < dayClasses.length - 1; i++) {
    const gap = dayClasses[i + 1].startMinutes - dayClasses[i].endMinutes;
    if (gap >= minGapMinutes) {
      gaps.push({ afterIndex: i, startMinutes: dayClasses[i].endMinutes, endMinutes: dayClasses[i + 1].startMinutes, minutes: gap });
    }
  }
  return gaps;
}
