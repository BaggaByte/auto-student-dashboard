import React, { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setTimeout(() => {
      fetch(`${API_URL}/api/timetable`)
        .then(response => response.json())
        .then(json => {
          if (json.status === "Success") {
            setData({
              status: "CONNECTED",
              timetable: json.timetable, // user field removed — comes from backend/session, not hardcoded
            });
          } else {
            setError(json.message || "Unknown error loading timetable");
          }
        })
        .catch(err => setError("API Offline. Is uvicorn running?"));
    }, 1000);
  }, []);

  return (
    <div className="min-h-screen bg-black text-hacker-green font-mono p-4 sm:p-8 selection:bg-hacker-green selection:text-black">
      <div className="max-w-5xl mx-auto border border-hacker-green shadow-[0_0_20px_rgba(0,255,0,0.2)] p-1 rounded-sm">
        <div className="bg-hacker-green text-black px-4 py-1 flex justify-between items-center text-sm font-bold">
          <span>root@student-portal:~</span>
          <span>[ STATUS: {data ? "ONLINE" : error ? "ERROR" : "ESTABLISHING CONNECTION..."} ]</span>
        </div>

        <div className="p-6 bg-hacker-dark min-h-[500px]">
          {error ? (
            <p className="text-red-500">&gt; ERROR: {error}</p>
          ) : !data ? (
            <div className="animate-pulse">
              <p>&gt; Connecting to local API...</p>
              <p>&gt; Loading timetable.json <span className="animate-ping">_</span></p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="border-l-2 border-hacker-green pl-4">
                <h1 className="text-2xl font-bold mb-2">&gt; TIMETABLE LOADED</h1>
                <p className="opacity-80">DATETIME  : {new Date().toLocaleString()}</p>
              </div>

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
