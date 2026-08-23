# Auto Student Dashboard

A fully automated, local dashboard that extracts and displays your university timetable and portal data.

## Setup Instructions

### 1. Backend Setup
Make sure you have Python installed. From the root of the project, run:

```bash
pip install -r requirements.txt
playwright install
```

### 2. Login & Data Extraction
First, generate your authenticated session token. This tool will securely store your session locally (it is gitignored to protect your privacy).
```bash
python setup_login.py
```
*Note: A browser will open. Manually enter your login details and CAPTCHA. Follow the terminal prompts.*

Next, extract your latest timetable data:
```bash
python scraper.py
```
*(Tip: You can set up a local scheduled task or cron job to run this script daily if you want your timetable to auto-refresh).*

### 3. Run the Application
Start the backend API server:
```bash
uvicorn main:app
```

In a new terminal window, start the frontend interface:
```bash
cd frontend
npm install
npm run dev
```

The frontend will start on `http://localhost:5173` and securely fetch your timetable from the backend!
