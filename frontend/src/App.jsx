import { useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import NowNextCard from "./components/NowNextCard";
import DaySchedule from "./components/DaySchedule";
import WeekGrid from "./components/WeekGrid";
import FooterBar from "./components/FooterBar";
import ChangesFeed from "./components/ChangesFeed";
import { buildWeekSchedule, todayAbbrev, computeNowNext } from "./lib/timetable";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function isoDateForDay(dayAbbrev) {
  // Nearest date (today or the coming week) matching the given weekday abbreviation.
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const targetIndex = order.indexOf(dayAbbrev);
  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7;
  const diff = (targetIndex - todayIndex + 7) % 7;
  const result = new Date(today);
  result.setDate(today.getDate() + diff);
  return result.toISOString().slice(0, 10);
}

export default function App() {
  const [rawTimetable, setRawTimetable] = useState(null);
  const [status, setStatus] = useState(null);
  const [attendance, setAttendance] = useState({ entries: {}, summary: {} });
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState(todayAbbrev());
  const [weekGridOpen, setWeekGridOpen] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(new Date().getHours() * 60 + new Date().getMinutes());

  const fetchAll = () => {
    fetch(`${API_URL}/api/timetable`)
      .then((r) => r.json())
      .then((json) => {
        if (json.status === "Success" || json.timetable) {
          setRawTimetable(json.timetable);
          setError(null);
        } else {
          setError(json.message || "Could not load timetable");
        }
      })
      .catch(() => setError("API offline — is uvicorn running?"));

    fetch(`${API_URL}/api/status`).then((r) => r.json()).then(setStatus).catch(() => {});
    fetch(`${API_URL}/api/attendance`).then((r) => r.json()).then(setAttendance).catch(() => {});
  };

  useEffect(fetchAll, []);

  useEffect(() => {
    const id = setInterval(() => setNowMinutes(new Date().getHours() * 60 + new Date().getMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const weekSchedule = useMemo(() => buildWeekSchedule(rawTimetable), [rawTimetable]);
  const isToday = selectedDay === todayAbbrev();
  const { current, next } = useMemo(
    () => (isToday ? computeNowNext(weekSchedule[selectedDay] || [], nowMinutes) : { current: null, next: null }),
    [weekSchedule, selectedDay, nowMinutes, isToday]
  );

  const [changesTick, setChangesTick] = useState(0);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`${API_URL}/api/refresh`, { method: "POST" });
      if (res.ok) {
        fetchAll();
        setChangesTick((t) => t + 1); // nudge ChangesFeed to re-fetch
      }
    } catch {
      // ignore — status bar will just stay at its last known sync time
    } finally {
      setRefreshing(false);
    }
  };

  const handleMarkAttendance = async (payload) => {
    await fetch(`${API_URL}/api/attendance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    fetch(`${API_URL}/api/attendance`).then((r) => r.json()).then(setAttendance);
  };

  return (
    <div className="min-h-screen bg-bg text-text font-sans">
      <div className="max-w-3xl mx-auto">
        <Header lastSynced={status?.lastSynced} onRefresh={handleRefresh} refreshing={refreshing} />
        <ChangesFeed apiUrl={API_URL} refreshTrigger={changesTick} />

        {error ? (
          <p className="px-5 sm:px-8 py-10 text-danger text-sm">{error}</p>
        ) : !rawTimetable ? (
          <p className="px-5 sm:px-8 py-10 text-text-muted text-sm">Loading…</p>
        ) : (
          <>
            {isToday && <NowNextCard current={current} next={next} nowMinutes={nowMinutes} />}
            <DaySchedule
              weekSchedule={weekSchedule}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              dateForSelectedDay={isoDateForDay(selectedDay)}
              attendanceEntries={attendance.entries}
              onMark={handleMarkAttendance}
            />
            {weekGridOpen && <WeekGrid weekSchedule={weekSchedule} />}
            <FooterBar
              summary={attendance.summary}
              weekGridOpen={weekGridOpen}
              onToggleWeekGrid={() => setWeekGridOpen((v) => !v)}
              apiUrl={API_URL}
            />
          </>
        )}
      </div>
    </div>
  );
}
