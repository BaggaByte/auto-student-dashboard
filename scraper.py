import asyncio
import os
import json
from playwright.async_api import async_playwright

async def fetch_timetable():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(storage_state="auth_state.json")
        page = await context.new_page()

        print("🥷 Extracting raw timetable data...")
        portal_url = os.getenv("PORTAL_URL", "https://student.culko.in")
        await page.goto(f"{portal_url}/frmMyTimeTable.aspx") 
        await page.wait_for_load_state("networkidle")

        # --- THE EXTRACTION ZONE ---
        try:
            # 💉 PRO MOVE: Inject JavaScript to scrape all table rows instantly
            table_data = await page.evaluate('''() => {
                const rows = document.querySelectorAll('table tr');
                return Array.from(rows).map(row => {
                    const cells = row.querySelectorAll('td, th');
                    return Array.from(cells).map(cell => cell.innerText.trim());
                });
            }''')
            
            # Filter out any completely empty rows to keep our data clean
            clean_data = [row for row in table_data if any(row)]
            
            data = {
                "status": "Success",
                "timetable": clean_data
            }
            
            # Save the extracted data to a JSON file so we can inspect it
            with open("scraped_data.json", "w") as f:
                json.dump(data, f, indent=4)
                
            print("✅ Data extracted and saved to scraped_data.json!")
            
            print("🥷 Navigating to Attendance Page...")
            att_url = await page.evaluate('''() => {
                const link = Array.from(document.querySelectorAll('a')).find(a => a.href && a.href.includes('frmStudentCourseWiseAttendanceSummary.aspx'));
                return link ? link.href : null;
            }''')
            
            if att_url:
                await page.goto(att_url)
                await page.wait_for_load_state("networkidle")
                
                attendance_data = await page.evaluate('''() => {
                    const rows = document.querySelectorAll('table#SortTable tbody tr');
                    const result = {};
                    Array.from(rows).forEach(row => {
                        const cells = row.querySelectorAll('td');
                        if (cells.length >= 11) {
                            const code = cells[0].innerText.trim();
                            const percentStr = cells[10].innerText.trim();
                            const percent = parseFloat(percentStr);
                            if (!isNaN(percent)) {
                                result[code] = { percentage: percent };
                            }
                        }
                    });
                    return result;
                }''')
                
                with open("scraped_attendance.json", "w") as f:
                    json.dump(attendance_data, f, indent=4)
                    
                print("✅ Official attendance extracted and saved to scraped_attendance.json!")
            else:
                print("⚠️ Could not find Attendance link on the page.")
                
        except Exception as e:
            data = {"status": "Error", "message": str(e)}

        await browser.close()
        return data

if __name__ == "__main__":
    result = asyncio.run(fetch_timetable())
    
    # We will print just a quick preview of the first 3 rows to the terminal
    if result.get("status") == "Success":
        print(f"\n📊 Total Rows Extracted: {len(result['timetable'])}")
        print("Preview of the first 3 rows:")
        for row in result['timetable'][:3]:
            print(row)