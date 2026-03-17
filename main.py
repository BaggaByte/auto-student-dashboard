from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

# This is crucial! It allows your React app (Port 5173) 
# to talk to your Python API (Port 8000) without being blocked.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_methods=["*"],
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