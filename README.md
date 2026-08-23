# Auto Student Dashboard

A fully automated, local-first dashboard designed to extract, parse, and present your university timetable in a premium **Split-Flap Departure Board** aesthetic. Beyond just viewing your schedule, this tool acts as a comprehensive student companion, offering attendance tracking, smart change detection, and native calendar exports.

---

## ✨ Key Features

- 🛫 **Split-Flap UI:** A stunning, animated interface inspired by vintage airport departure boards, built with React and Tailwind CSS (Ink Navy & Amber palette).
- 🔄 **Smart Change Detection:** Automatically diffs new schedule syncs against historical data. Instantly alerts you to room swaps, time changes, or cancelled classes.
- 📊 **Official Attendance Integration:** Automatically scrapes your real, live attendance percentages directly from the university portal. Percentages are seamlessly integrated into your class cards and footer, with at-risk subjects (<75%) highlighted in red.
- 📅 **Calendar Export:** Download your entire semester's timetable as a recurring `.ics` file, ready to import into Google Calendar, Apple Calendar, or Outlook.
- ⏳ **Now/Next Countdown:** Live countdown timers showing exactly how much time is left in your current class or when your next class begins.
- 🤖 **Automated Scraping:** Uses Playwright to securely hijack your authenticated session (locally) and scrape complex university timetable grids into clean JSON data.
- ⏱️ **Scheduled Auto-Refresh:** Optional background scheduling (via `apscheduler`) to keep your timetable synced without manual intervention.

---

## 🛠️ Tech Stack

**Backend:**
- Python 3
- FastAPI (REST API framework)
- Playwright (Headless browser automation & session management)
- APScheduler (Background task scheduling)

**Frontend:**
- React (Vite)
- Tailwind CSS (Styling & animations)
- Lucide React (Iconography)
- date-fns (Time manipulation)

---

## 🚀 Setup & Installation

### Prerequisites
- Python 3.10+ installed
- Node.js (v18+) and npm installed
- Git installed

### 1. Clone the Repository
```bash
git clone https://github.com/BaggaByte/auto-student-dashboard.git
cd auto-student-dashboard
```

### 2. Backend Setup
It is recommended to use a virtual environment, though not strictly required.
```bash
# Install Python dependencies
pip install -r requirements.txt

# Install Playwright browser binaries
playwright install
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cd ..
```

---

## 💻 Usage Guide

### Step 1: Secure Session Capture
Before the app can scrape your timetable, it needs an authenticated session cookie.
```bash
python setup_login.py
```
> **Action Required:** A browser window will open. Manually enter your Roll Number, Password, and CAPTCHA, then click login. Once you see your dashboard, return to the terminal and press `ENTER`. Your session tokens will be securely saved locally to `auth_state.json` (which is safely `.gitignore`'d).

### Step 2: Initial Scrape
Extract your latest timetable data for the first time.
```bash
python scraper.py
```

### Step 3: Start the Backend API
Run the FastAPI backend server.
```bash
uvicorn main:app
```
*(The backend runs on `http://localhost:8000` by default).*

### Step 4: Start the Frontend Interface
In a **new terminal window**, start the Vite development server.
```bash
cd frontend
npm run dev
```
*(The frontend will be available at `http://localhost:5173`).*

---

## ⚙️ Configuration & Environment Variables

You can customize the application's behavior using Environment Variables:

### Backend
- `PORTAL_URL`: Overrides the base URL for the university portal (default: `https://student.culko.in`).
- `AUTO_REFRESH_HOURS`: If set, the backend will automatically re-run the scraper every `N` hours in the background (e.g., `AUTO_REFRESH_HOURS=6 uvicorn main:app`).

### Frontend
- `VITE_API_URL`: Overrides the backend API URL (Create a `.env` file inside the `frontend` folder). Defaults to `http://localhost:8000`.

---

## 🛡️ Security & Privacy

**This application is local-first.** 
Your session cookies (`auth_state.json`), scraped schedule (`scraped_data.json`), official attendance records (`scraped_attendance.json`), and change logs (`changes.json`) are stored strictly on your local machine. They are explicitly added to `.gitignore` and are never pushed to GitHub. 

> **Warning:** Do not remove these files from `.gitignore`. Committing your `auth_state.json` exposes your live university portal session.

---

## ⚠️ Known Limitations

- **AM/PM Parsing Heuristic:** The scraper encounters a limitation where the university portal does not explicitly mark AM/PM on both ends of a time range. The parser successfully resolves this by assuming standard university hours (8:00 AM to 7:00 PM). If you have classes scheduled outside this window, you may need to adjust the `hour_to_24()` function in `main.py` and `frontend/src/lib/timetable.js`.
- **Session Expiration:** There is no automated way to detect when your university portal session expires. If syncing begins to fail or return errors, simply re-run `python setup_login.py` to capture a fresh session token.
