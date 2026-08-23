from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

# Only allow your local Vite dev server, not any origin.
# Update this if you deploy the frontend somewhere else.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/api/timetable")
def get_timetable():
    try:
        with open("scraped_data.json", "r") as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        return {"status": "Error", "message": "No data found. Run scraper.py first!"}
    except json.JSONDecodeError:
        return {"status": "Error", "message": "scraped_data.json is corrupted. Re-run scraper.py."}
