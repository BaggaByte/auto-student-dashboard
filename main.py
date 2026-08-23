from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

# Restrict CORS to specific origins instead of wildcard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/api/timetable")
def get_timetable():
    try:
        # Read the real data you scraped!
        with open("scraped_data.json", "r") as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        return {"status": "Error", "message": "No data found. Run scraper.py first!"}
    except json.JSONDecodeError:
        return {"status": "Error", "message": "Data file corrupted. Please re-run scraper.py."}