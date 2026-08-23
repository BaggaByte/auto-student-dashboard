from playwright.sync_api import sync_playwright
import os

def save_session():
    with sync_playwright() as p:
        # Open a visible browser
        browser = p.chromium.launch(headless=False)
        context = browser.new_context()
        page = context.new_page()

        print("🌐 Opening University Portal...")
        portal_url = os.getenv("PORTAL_URL", "https://student.culko.in")
        page.goto(f"{portal_url}/Login.aspx") 

        print("\n🛑 MANUAL LOGIN REQUIRED FOR SETUP:")
        print("1. Look at the automated browser that just opened.")
        print("2. Type your Roll Number, Password, and the CAPTCHA manually.")
        print("3. Click the Login button.")
        print("4. Wait until your dashboard fully loads on the screen.")
        
        # The script completely pauses here. It won't crash.
        input("\nPress ENTER here in the terminal ONLY AFTER you see your dashboard...")

        # Once you press enter, it steals the keys to the castle
        context.storage_state(path="auth_state.json")
        print("✅ Session tokens hijacked and saved to auth_state.json!")

        browser.close()

if __name__ == "__main__":
    save_session()