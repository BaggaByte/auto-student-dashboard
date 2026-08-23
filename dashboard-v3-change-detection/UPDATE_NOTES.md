# Applying this update

## File placement
- `main.py` → repo root (replaces existing)
- `requirements.txt` → repo root (replaces existing)
- `.gitignore` → repo root (replaces existing — now also excludes `attendance.json`)
- `frontend/tailwind.config.js` → replaces existing
- `frontend/src/App.jsx` → replaces existing
- `frontend/src/index.css` → replaces existing
- `frontend/src/lib/timetable.js` → new file
- `frontend/src/components/*.jsx` → new files
- Delete `frontend/src/App.css` — it was unused Vite boilerplate, nothing imports it anymore

## New backend dependency
`apscheduler` was added to `requirements.txt` (powers the optional auto-refresh). Re-run:
```
pip install -r requirements.txt --break-system-packages
```

## Auto-refresh (optional)
Off by default. To turn it on, set an env var before starting uvicorn:
```
AUTO_REFRESH_HOURS=6 uvicorn main:app --reload
```
This re-runs `scraper.py` every N hours in the background, as long as `auth_state.json` is still valid.
If your session expires, re-run `setup_login.py` manually — there's no way to auto-detect an expired login.

## Frontend API URL
Still defaults to `http://localhost:8000`. Override with a `frontend/.env`:
```
VITE_API_URL=http://localhost:8000
```

## What's new in this round: change detection
- Every `/api/refresh` (manual or scheduled) now diffs the new scrape against the previous one — room swaps, added/removed classes are all detected, keyed by (day, time slot)
- Diffs are logged to `changes.json` (last 20 kept, gitignored — it's your personal schedule history)
- New `GET /api/changes` endpoint returns that history
- Frontend shows a dismissible banner under the header listing what changed since your last sync (dismissal state lives in the browser's localStorage, not the backend)
- The very first-ever refresh has nothing to diff against, so it's silently skipped rather than reported as "everything added"

## What's new (previous round)
- **Now/Next hero card** with a live countdown and a split-flap flip animation when the current class changes
- **Day tabs** — jump between any day, not just today
- **Free-period gaps** shown inline in the day view
- **Attendance tracker** — mark Present/Absent/Cancelled per class, with a running % per subject in the footer (< 75% shown in red)
- **Export to Google/Apple Calendar** — `.ics` download with a recurring weekly event per class (15-week semester by default — change `COUNT=15` in `main.py` if your term is longer/shorter)
- **Sync status + manual "Sync now"** button, plus optional scheduled auto-refresh
- **Redesigned UI** — moved off the hacker-terminal look to a dark "departure board" identity (ink navy + amber, IBM Plex Mono for data/time, Inter for UI text)

## Known limitation
Time parsing assumes a normal 8am–7pm university day to resolve AM/PM (the scraped format doesn't mark AM/PM on both ends of a range). It was verified against every time slot in your current `scraped_data.json` and resolved correctly, but if a class is ever scheduled before 8am or after 7pm, check `hour_to_24()` in `main.py` and the matching function in `frontend/src/lib/timetable.js`.
