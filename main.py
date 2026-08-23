from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
import json
import os

app = FastAPI()

# Restrict CORS to specific origins instead of wildcard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/api/timetable")
def get_timetable(x_api_key: str = Header(None)):
    # Basic guardrail: Check for an API key
    expected_key = os.getenv("API_KEY", "dev_secret_key")
    if x_api_key != expected_key:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    try:
        # Read the real data you scraped!
        with open("scraped_data.json", "r") as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        return {"status": "Error", "message": "No data found. Run scraper.py first!"}