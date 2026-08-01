"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { API_BASE } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [userName, setUserName]         = useState("there");
  const [roomInput, setRoomInput]       = useState("");
  const [announcement, setAnnouncement] = useState<string | null>(null);

  useEffect(() => {
    setUserName(localStorage.getItem("user_name") || "there");
    fetch(`${API_BASE}/announcement`)
      .then(r => r.json())
      .then(data => { if (data?.message) setAnnouncement(data.message); })
      .catch(() => {});
  }, []);

  const handleJoinRoom = () => {
    const id = roomInput.trim();
    if (id) router.push(`/room/${id}`);
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto w-full">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
          Hi, {userName} 👋
        </h1>
        <p className="text-zinc-500 text-sm mt-1">
          Ready to ace your next technical interview?
        </p>
      </div>

      {/* Announcement banner */}
      {announcement && (
        <div className="mb-6 flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-xl">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" className="text-orange-500 mt-0.5 shrink-0">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p className="text-sm text-orange-800 font-medium">{announcement}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-5">

        {/* ── Left column (3/5) ── */}
        <div className="md:col-span-3 flex flex-col gap-5">

          {/* Pending Assessments */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Pending Assessments
              </h2>
              <button
                onClick={() => router.push("/assessment")}
                className="text-xs text-zinc-400 hover:text-zinc-900 font-medium transition-colors"
              >
                View all →
              </button>
            </div>

            {/* Assessment item */}
            <div className="flex items-center justify-between p-4 bg-zinc-50 border border-zinc-200 rounded-xl hover:border-zinc-300 transition-colors">
              <div>
                <p className="font-semibold text-sm">Google — SDE Intern OA</p>
                <p className="text-xs text-zinc-400 mt-0.5">Due in 2 days · 90 mins</p>
              </div>
              <button
                onClick={() => router.push("/assessment")}
                className="px-4 py-1.5 bg-zinc-900 text-white text-xs font-bold rounded-lg hover:bg-zinc-700 transition-colors shrink-0"
              >
                Start
              </button>
            </div>

            <p className="text-xs text-zinc-400 text-center mt-4">No more pending assessments</p>
          </div>

          {/* Join Live Room */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-base mb-1">Join Live Interview</h2>
            <p className="text-zinc-400 text-xs mb-4">Paste the room ID your interviewer shared with you.</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                placeholder="e.g. abc-defg-hij"
                className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none placeholder-zinc-400 transition-all"
              />
              <button
                onClick={handleJoinRoom}
                className="px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-700 transition-colors shrink-0"
              >
                Join
              </button>
            </div>

            {/* Collab session join */}
            <div className="mt-4 pt-4 border-t border-zinc-100">
              <p className="text-zinc-400 text-xs mb-3">
                Or join a <span className="font-semibold text-purple-600">collab coding session</span> with a room ID.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  id="collab-input"
                  placeholder="Collab room ID"
                  className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 outline-none placeholder-zinc-400 transition-all"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const val = (e.target as HTMLInputElement).value.trim();
                      if (val) router.push(`/collab/${val}`);
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const el = document.getElementById("collab-input") as HTMLInputElement;
                    const val = el?.value.trim();
                    if (val) router.push(`/collab/${val}`);
                  }}
                  className="px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-500 transition-colors shrink-0"
                >
                  Code
                </button>
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Solved",      value: "0",   color: "text-zinc-900" },
              { label: "Streak",      value: "0d",  color: "text-orange-600" },
              { label: "Interviews",  value: "0",   color: "text-blue-600" },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col items-center text-center">
                <span className={`text-2xl font-extrabold ${s.color}`}>{s.value}</span>
                <span className="text-zinc-400 text-xs mt-1 font-medium">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right column (2/5) ── */}
        <div className="md:col-span-2 flex flex-col gap-5">

          {/* AI Practice Sandbox */}
          <div
            onClick={() => router.push("/assessment")}
            className="bg-zinc-900 text-white rounded-2xl p-6 flex flex-col justify-between cursor-pointer hover:bg-zinc-800 transition-colors relative overflow-hidden group"
          >
            {/* Background decoration */}
            <div className="absolute -top-6 -right-6 opacity-5 group-hover:opacity-10 transition-opacity">
              <svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" />
              </svg>
            </div>

            <div className="relative">
              <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-3 inline-block">
                Practice
              </span>
              <h3 className="text-lg font-bold mb-1.5">Code Practice</h3>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Solve real interview problems with a full coding environment and instant test feedback.
              </p>
            </div>

            <div className="relative mt-6 flex items-center justify-between">
              <div className="flex -space-x-2">
                {["C++", "Py", "JS"].map((lang) => (
                  <div key={lang}
                    className="w-8 h-8 rounded-full bg-zinc-800 border-2 border-zinc-900 flex items-center justify-center text-[9px] font-bold text-zinc-300">
                    {lang}
                  </div>
                ))}
              </div>
              <span className="text-orange-400 text-sm font-semibold">Start →</span>
            </div>
          </div>

          {/* Recent activity placeholder */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm flex-1">
            <h2 className="font-bold text-base mb-4">Recent Activity</h2>
            <div className="flex flex-col items-center justify-center h-24 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.5" className="text-zinc-300 mb-2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-zinc-400 text-xs">No activity yet. Start solving!</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
