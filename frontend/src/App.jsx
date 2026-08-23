import React, { useState, useEffect } from 'react';

export default function App() {
  const [data, setData] = useState(null);

  // We are using mock data here just to see the UI. 
  // Later, this will fetch directly from our Python scraper!
  // REAL API CONNECTION 🔌
  useEffect(() => {
    // Adding a slight 1-second delay just to keep that cool hacker loading effect
    setTimeout(() => {
      fetch('http://localhost:8000/api/timetable', {
        headers: {
          'x-api-key': 'dev_secret_key'
        }
      })
        .then(response => response.json())
        .then(json => {
          if (json.status === "Success") {
            setData({
              status: "CONNECTED",
              user: "STUDENT_ID_HIDDEN", 
              timetable: json.timetable // This is your REAL data!
            });
          } else {
            console.error("Failed to load real data:", json.message);
          }
        })
        .catch(error => console.error("API Offline. Is uvicorn running?", error));
    }, 1000); 
  }, []);
  return (
    <div className="min-h-screen bg-black text-hacker-green font-mono p-4 sm:p-8 selection:bg-hacker-green selection:text-black">
      
      {/* Main Terminal Window */}
      <div className="max-w-5xl mx-auto border border-hacker-green shadow-[0_0_20px_rgba(0,255,0,0.2)] p-1 rounded-sm">
        
        {/* Terminal Header bar */}
        <div className="bg-hacker-green text-black px-4 py-1 flex justify-between items-center text-sm font-bold">
          <span>root@student-portal:~</span>
          <span>[ STATUS: {data ? "ONLINE" : "ESTABLISHING CONNECTION..."} ]</span>
        </div>

        <div className="p-6 bg-hacker-dark min-h-[500px]">
          
          {/* Loading State */}
          {!data ? (
            <div className="animate-pulse">
              <p>&gt; Executing exploit payload...</p>
              <p>&gt; Bypassing authentication...</p>
              <p>&gt; Fetching timetable.json <span className="animate-ping">_</span></p>
            </div>
          ) : (
            
            /* Loaded State */
            <div className="space-y-8">
              
              {/* Profile Section */}
              <div className="border-l-2 border-hacker-green pl-4">
                <h1 className="text-2xl font-bold mb-2">&gt; ACCESS GRANTED</h1>
                <p className="opacity-80">TARGET_ID : {data.user}</p>
                <p className="opacity-80">DATETIME  : {new Date().toLocaleString()}</p>
              </div>

              {/* Data Table Section */}
              <div>
                <p className="mb-4 text-xl">&gt; cat timetable.csv <span className="animate-pulse">_</span></p>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-hacker-green/30">
                    <tbody>
                      {data.timetable.map((row, rowIndex) => (
                        <tr 
                          key={rowIndex} 
                          className={`
                            border-b border-hacker-green/30 
                            hover:bg-hacker-green/10 transition-colors duration-200
                            ${rowIndex === 0 ? 'bg-hacker-green/20 font-bold tracking-wider' : ''}
                          `}
                        >
                          {row.map((cell, cellIndex) => (
                            <td key={cellIndex} className="p-3 border-r border-hacker-green/30 last:border-0">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <p className="text-sm opacity-50 mt-8">&gt; System awaiting next command...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}