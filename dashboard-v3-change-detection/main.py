"""
Backend for the student timetable dashboard.

Endpoints:
  GET  /api/timetable        raw scraped timetable grid
  GET  /api/status           when the data was last synced
  POST /api/refresh          re-run the scraper now
  GET  /api/attendance       all recorded attendance + per-subject %
  POST /api/attendance       mark one class present/absent/cancelled
  GET  /api/export.ics       calendar file for the whole weekly schedule
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
import json
import os
import re
import subprocess
import sys
import uuid
from datetime import datetime, timedelta, date

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

SCRAPED_FILE = "scraped_data.json"
ATTENDANCE_FILE = "attendance.json"

DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
DAY_TO_ICAL = {"Mon": "MO", "Tue": "TU", "Wed": "WE", "Thu": "TH", "Fri": "FR", "Sat": "SA", "Sun": "SU"}
DAY_TO_WEEKDAY_INDEX = {"Mon": 0, "Tue": 1, "Wed": 2, "Thu": 3, "Fri": 4, "Sat": 5, "Sun": 6}

CELL_PATTERN = re.compile(r"^([\w\-]+):(\w*)::([^:]*):\s*By\s+(.*?)\(([^)]*)\)\s*at\s*(.*)$")
TIME_RANGE_PATTERN = re.compile(r"(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})")


# ---------- shared parsing helpers ----------

def load_timetable():
    with open(SCRAPED_FILE, "r") as f:
        return json.load(f)


def load_attendance():
    if not os.path.exists(ATTENDANCE_FILE):
        return {"entries": {}}
    with open(ATTENDANCE_FILE, "r") as f:
        return json.load(f)


def save_attendance(data):
    with open(ATTENDANCE_FILE, "w") as f:
        json.dump(data, f, indent=2)


def parse_cell(raw):
    """Break a raw timetable cell like '25CAH-108:L::GP-All: By X(Y) at Z' into parts."""
    match = CELL_PATTERN.match(raw.strip())
    if not match:
        return {"code": raw.strip(), "type": "", "group": "", "teacher": "", "room": "", "raw": raw}
    code, type_, group, teacher, teacher_id, room = match.groups()
    return {"code": code, "type": type_, "group": group.strip(), "teacher": teacher.strip(), "room": room.strip(), "raw": raw}


def hour_to_24(hour):
    """University-day heuristic: 8-11 -> AM, 12 -> noon(12), 1-7 -> PM. Covers a typical 8am-7pm day."""
    if 8 <= hour <= 11:
        return hour
    if hour == 12:
        return 12
    if 1 <= hour <= 7:
        return hour + 12
    return hour


def parse_time_range(raw_range):
    match = TIME_RANGE_PATTERN.search(raw_range)
    if not match:
        return None
    sh, sm, eh, em = (int(x) for x in match.groups())
    return {"start": (hour_to_24(sh), sm), "end": (hour_to_24(eh), em)}


def build_class_list_from_rows(rows):
    """Flatten a scraped grid (list of rows) into a list of {day, start, end, timeRange, cell}."""
    if not rows:
        return []
    header = rows[0]
    day_cols = {i: header[i] for i in range(1, len(header)) if header[i] in DAY_TO_ICAL}

    classes = []
    for row in rows[1:]:
        if not row or not row[0]:
            continue
        time_range = row[0]
        parsed_time = parse_time_range(time_range)
        if not parsed_time:
            continue
        for col_index, day in day_cols.items():
            if col_index >= len(row):
                continue
            raw_cell = row[col_index].strip()
            if not raw_cell:
                continue
            classes.append({
                "day": day,
                "timeRange": time_range,
                "start": parsed_time["start"],
                "end": parsed_time["end"],
                "cell": parse_cell(raw_cell),
            })
    return classes


def build_class_list():
    """Flatten the currently saved scraped grid into a list of {day, start, end, timeRange, cell}."""
    data = load_timetable()
    return build_class_list_from_rows(data.get("timetable", []))


def subject_key(cell):
    return cell["code"] or cell["raw"][:20]


# ---------- timetable + status ----------

@app.get("/api/timetable")
def get_timetable():
    try:
        return load_timetable()
    except FileNotFoundError:
        return {"status": "Error", "message": "No data found. Run scraper.py first!"}
    except json.JSONDecodeError:
        return {"status": "Error", "message": "Data file corrupted. Please re-run scraper.py."}


@app.get("/api/status")
def get_status():
    if not os.path.exists(SCRAPED_FILE):
        return {"synced": False, "lastSynced": None}
    mtime = os.path.getmtime(SCRAPED_FILE)
    return {"synced": True, "lastSynced": datetime.fromtimestamp(mtime).isoformat()}


@app.post("/api/refresh")
def refresh():
    """Re-run the scraper synchronously, then diff the new data against what was there before."""
    if not os.path.exists("auth_state.json"):
        raise HTTPException(status_code=400, detail="No saved session. Run setup_login.py first.")

    old_rows = None
    if os.path.exists(SCRAPED_FILE):
        try:
            old_rows = load_timetable().get("timetable", [])
        except (json.JSONDecodeError, FileNotFoundError):
            old_rows = None

    result = subprocess.run([sys.executable, "scraper.py"], capture_output=True, text=True, timeout=120)
    if result.returncode != 0:
        raise HTTPException(status_code=500, detail=f"Scraper failed: {result.stderr[-500:]}")

    new_rows = load_timetable().get("timetable", [])
    diff = diff_class_lists(old_rows, new_rows) if old_rows is not None else None
    if diff and (diff["added"] or diff["removed"] or diff["changed"]):
        log_change(diff)

    return {**get_status(), "diff": diff}


# ---------- attendance ----------

class AttendanceMark(BaseModel):
    date: str          # "2026-08-23"
    day: str           # "Sun"
    timeRange: str      # "09:30 - 10:20 AM"
    subjectCode: str
    status: str          # "present" | "absent" | "cancelled"


@app.get("/api/attendance")
def get_attendance():
    data = load_attendance()
    entries = data.get("entries", {})

    totals = {}
    for entry in entries.values():
        key = entry["subjectCode"]
        totals.setdefault(key, {"present": 0, "absent": 0, "cancelled": 0})
        status = entry.get("status")
        if status in totals[key]:
            totals[key][status] += 1

    summary = {}
    for code, counts in totals.items():
        held = counts["present"] + counts["absent"]
        summary[code] = {
            **counts,
            "percentage": round((counts["present"] / held) * 100, 1) if held else None,
        }

    return {"entries": entries, "summary": summary}


@app.post("/api/attendance")
def mark_attendance(mark: AttendanceMark):
    data = load_attendance()
    key = f"{mark.date}_{mark.timeRange}"
    data.setdefault("entries", {})[key] = mark.dict()
    save_attendance(data)
    return {"status": "Success"}


# ---------- change detection ----------

CHANGES_FILE = "changes.json"
MAX_CHANGE_HISTORY = 20


def diff_class_lists(old_rows, new_rows):
    """Compare two scraped grids slot-by-slot (keyed on day + time range).
    Returns which classes were added, removed, or changed in place (e.g. a room swap)."""
    old_classes = build_class_list_from_rows(old_rows)
    new_classes = build_class_list_from_rows(new_rows)

    old_map = {(c["day"], c["timeRange"]): c for c in old_classes}
    new_map = {(c["day"], c["timeRange"]): c for c in new_classes}

    added, removed, changed = [], [], []

    for key, new_c in new_map.items():
        if key not in old_map:
            added.append({"day": key[0], "timeRange": key[1], "cell": new_c["cell"]})
        elif old_map[key]["cell"]["raw"] != new_c["cell"]["raw"]:
            changed.append({
                "day": key[0],
                "timeRange": key[1],
                "before": old_map[key]["cell"],
                "after": new_c["cell"],
            })

    for key, old_c in old_map.items():
        if key not in new_map:
            removed.append({"day": key[0], "timeRange": key[1], "cell": old_c["cell"]})

    return {"added": added, "removed": removed, "changed": changed}


def log_change(diff):
    history = []
    if os.path.exists(CHANGES_FILE):
        try:
            with open(CHANGES_FILE, "r") as f:
                history = json.load(f).get("history", [])
        except json.JSONDecodeError:
            history = []

    history.insert(0, {"timestamp": datetime.now().isoformat(), **diff})
    history = history[:MAX_CHANGE_HISTORY]

    with open(CHANGES_FILE, "w") as f:
        json.dump({"history": history}, f, indent=2)


@app.get("/api/changes")
def get_changes():
    if not os.path.exists(CHANGES_FILE):
        return {"history": []}
    with open(CHANGES_FILE, "r") as f:
        return json.load(f)


# ---------- calendar export ----------

def ics_escape(text):
    return text.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\n", "\\n")


def next_date_for_weekday(weekday_index):
    today = date.today()
    days_ahead = (weekday_index - today.weekday()) % 7
    return today + timedelta(days=days_ahead)


@app.get("/api/export.ics")
def export_ics():
    classes = build_class_list()
    if not classes:
        raise HTTPException(status_code=404, detail="No timetable data to export yet.")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//student-dashboard//timetable-export//EN",
        "CALSCALE:GREGORIAN",
    ]

    for cls in classes:
        weekday_index = DAY_TO_WEEKDAY_INDEX[cls["day"]]
        start_date = next_date_for_weekday(weekday_index)
        sh, sm = cls["start"]
        eh, em = cls["end"]
        dtstart = datetime.combine(start_date, datetime.min.time()).replace(hour=sh, minute=sm)
        dtend = datetime.combine(start_date, datetime.min.time()).replace(hour=eh, minute=em)

        cell = cls["cell"]
        summary = cell["code"] or "Class"
        description_parts = [p for p in [cell["type"], cell["group"], f"Taught by {cell['teacher']}" if cell["teacher"] else ""] if p]
        description = " | ".join(description_parts) or cell["raw"]

        lines += [
            "BEGIN:VEVENT",
            f"UID:{uuid.uuid4()}@student-dashboard",
            f"DTSTAMP:{datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}",
            f"DTSTART:{dtstart.strftime('%Y%m%dT%H%M%S')}",
            f"DTEND:{dtend.strftime('%Y%m%dT%H%M%S')}",
            f"RRULE:FREQ=WEEKLY;BYDAY={DAY_TO_ICAL[cls['day']]};COUNT=15",
            f"SUMMARY:{ics_escape(summary)}",
            f"DESCRIPTION:{ics_escape(description)}",
        ]
        if cell["room"]:
            lines.append(f"LOCATION:{ics_escape(cell['room'])}")
        lines.append("END:VEVENT")

    lines.append("END:VCALENDAR")
    ics_content = "\r\n".join(lines)
    return Response(
        content=ics_content,
        media_type="text/calendar",
        headers={"Content-Disposition": "attachment; filename=timetable.ics"},
    )


# ---------- optional: auto-refresh on a schedule ----------
# Set AUTO_REFRESH_HOURS to enable (e.g. AUTO_REFRESH_HOURS=6). Requires apscheduler.
try:
    from apscheduler.schedulers.background import BackgroundScheduler

    refresh_hours = os.getenv("AUTO_REFRESH_HOURS")
    if refresh_hours:
        scheduler = BackgroundScheduler()

        def scheduled_refresh():
            if not os.path.exists("auth_state.json"):
                return
            old_rows = None
            if os.path.exists(SCRAPED_FILE):
                try:
                    old_rows = load_timetable().get("timetable", [])
                except (json.JSONDecodeError, FileNotFoundError):
                    old_rows = None
            result = subprocess.run([sys.executable, "scraper.py"], capture_output=True, timeout=120)
            if result.returncode == 0 and old_rows is not None:
                try:
                    new_rows = load_timetable().get("timetable", [])
                    diff = diff_class_lists(old_rows, new_rows)
                    if diff["added"] or diff["removed"] or diff["changed"]:
                        log_change(diff)
                except (json.JSONDecodeError, FileNotFoundError):
                    pass

        scheduler.add_job(scheduled_refresh, "interval", hours=float(refresh_hours))
        scheduler.start()
except ImportError:
    pass  # apscheduler not installed -> auto-refresh simply stays off
