"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [role, setRole] = useState<"INTERVIEWER" | "CANDIDATE" | null>(null);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    // Determine what to show based on local storage
    const storedRole = localStorage.getItem("user_role") as "INTERVIEWER" | "CANDIDATE";
    setRole(storedRole || "CANDIDATE"); // Default to candidate if missing
    setUserName(localStorage.getItem("user_name") || "Guest");
  }, []);

  const generateRoomId = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    const randomStr = (length: number) => Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `${randomStr(3)}-${randomStr(4)}-${randomStr(3)}`;
  };

  const handleInstantMeeting = () => {
    router.push(`/room/${generateRoomId()}`);
  };

  // --------------------------------------------------------
  // INTERVIEWER VIEW (HR & Technical Leads)
  // --------------------------------------------------------
  if (role === "INTERVIEWER") {
    return (
      <div className="p-8 max-w-6xl mx-auto w-full animate-in fade-in duration-500">
        <header className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Welcome back, {userName}</h1>
          <p className="text-zinc-500 mt-1">Here is what's happening with your recruitment pipeline today.</p>
        </header>

        {/* The Bento Box Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Main Action Panel */}
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            
            {/* Create OA Card */}
            <div className="bg-zinc-900 text-white p-6 rounded-2xl shadow-md flex flex-col justify-between hover:bg-zinc-800 transition-colors cursor-pointer group">
              <div>
                <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center mb-4 text-orange-400 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                </div>
                <h3 className="text-lg font-bold">Create Online Assessment</h3>
                <p className="text-zinc-400 text-sm mt-1">Upload questions and generate bulk invite links.</p>
              </div>
              <div className="mt-6 flex items-center text-sm font-semibold text-orange-400">
                Draft OA &rarr;
              </div>
            </div>

            {/* Instant Interview Card */}
            <div 
              onClick={handleInstantMeeting}
              className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between hover:border-zinc-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div>
                <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                </div>
                <h3 className="text-lg font-bold">Instant Live Interview</h3>
                <p className="text-zinc-500 text-sm mt-1">Generate a secure room and share the link.</p>
              </div>
              <div className="mt-6 flex items-center text-sm font-semibold text-blue-600">
                Start Call &rarr;
              </div>
            </div>

            {/* Stats Span across the bottom of the left section */}
            <div className="col-span-2 grid grid-cols-3 gap-4">
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col">
                <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Active OAs</span>
                <span className="text-2xl font-bold text-zinc-900">3</span>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col">
                <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Pending Reviews</span>
                <span className="text-2xl font-bold text-zinc-900">12</span>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col">
                <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Avg Score</span>
                <span className="text-2xl font-bold text-green-600">74%</span>
              </div>
            </div>
          </div>

          {/* Right Column: Schedule / Calendar */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 flex flex-col">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Upcoming Schedule
            </h3>
            
            <div className="flex-1 flex flex-col gap-3">
              {/* Mock Schedule Items */}
              <div className="p-3 rounded-lg border border-zinc-100 bg-zinc-50 flex flex-col gap-1">
                <div className="flex justify-between items-start">
                  <span className="text-sm font-semibold">Frontend SDE II</span>
                  <span className="text-xs font-mono bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">2:00 PM</span>
                </div>
                <span className="text-xs text-zinc-500">Candidate: Alex Chen</span>
              </div>

              <div className="p-3 rounded-lg border border-zinc-100 bg-zinc-50 flex flex-col gap-1">
                <div className="flex justify-between items-start">
                  <span className="text-sm font-semibold">Backend Architect</span>
                  <span className="text-xs font-mono bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">4:30 PM</span>
                </div>
                <span className="text-xs text-zinc-500">Candidate: Sarah Jenkins</span>
              </div>
            </div>
            
            <button className="mt-4 w-full py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-sm font-medium rounded-md transition-colors">
              View Full Calendar
            </button>
          </div>

        </div>
      </div>
    );
  }

  // --------------------------------------------------------
  // CANDIDATE VIEW (Students)
  // --------------------------------------------------------
  return (
    <div className="p-8 max-w-5xl mx-auto w-full animate-in fade-in duration-500">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Hi, {userName}</h1>
        <p className="text-zinc-500 mt-1">Ready to ace your next technical interview?</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Active Tasks Panel */}
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            Pending Assessments
          </h3>
          
          <div className="border border-zinc-200 rounded-xl p-4 flex items-center justify-between hover:border-zinc-300 transition-colors bg-zinc-50 cursor-pointer">
            <div>
              <h4 className="font-semibold text-sm">Google - SDE Intern OA</h4>
              <p className="text-xs text-zinc-500 mt-0.5">Due in 2 days • 90 mins</p>
            </div>
            <button className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-md hover:bg-zinc-800">
              Start
            </button>
          </div>
          
          <div className="mt-6 pt-6 border-t border-zinc-100">
            <h3 className="font-bold text-sm text-zinc-400 mb-3 uppercase tracking-wider">Join Live Room</h3>
            <div className="flex gap-2">
              <input type="text" placeholder="Paste Room ID (e.g. abc-def-ghi)" className="flex-1 px-3 py-2 border border-zinc-300 rounded-md text-sm focus:ring-2 focus:ring-zinc-900 outline-none" />
              <button className="px-4 py-2 bg-white border border-zinc-200 text-zinc-900 font-medium text-sm rounded-md hover:bg-zinc-50">Join</button>
            </div>
          </div>
        </div>

        {/* AI Practice Sandbox */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 text-white rounded-2xl shadow-lg p-6 flex flex-col justify-between relative overflow-hidden group cursor-pointer">
          <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>
          </div>
          
          <div className="relative z-10">
            <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider mb-4 inline-block">New Feature</span>
            <h3 className="text-2xl font-bold mb-2">AI Practice Sandbox</h3>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-[80%]">
              Hone your skills in a simulated environment. The AI agent will ask you real-world LeetCode and System Design questions.
            </p>
          </div>
          
          <div className="relative z-10 mt-8 flex items-center justify-between">
            <div className="flex -space-x-2">
              {/* Decorative avatars for algorithms */}
              <div className="w-8 h-8 rounded-full bg-zinc-700 border-2 border-zinc-800 flex items-center justify-center text-[10px] font-bold">DP</div>
              <div className="w-8 h-8 rounded-full bg-zinc-600 border-2 border-zinc-800 flex items-center justify-center text-[10px] font-bold">BFS</div>
              <div className="w-8 h-8 rounded-full bg-zinc-500 border-2 border-zinc-800 flex items-center justify-center text-[10px] font-bold">SQL</div>
            </div>
            <div className="flex items-center text-sm font-semibold text-orange-400">
              Start Mock Interview &rarr;
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}