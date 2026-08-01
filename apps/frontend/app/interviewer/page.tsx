"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function InterviewerDashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState("Interviewer");

  useEffect(() => {
    setUserName(localStorage.getItem("user_name") || "Interviewer");
  }, []);

  const generateRoomId = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const rand = (n: number) =>
      Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `${rand(3)}-${rand(4)}-${rand(3)}`;
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Welcome back, {userName}</h1>
        <p className="text-zinc-500 mt-1">Manage your recruitment pipeline.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Question Bank */}
        <div
          onClick={() => router.push("/interviewer/questions")}
          className="bg-zinc-900 text-white p-6 rounded-2xl shadow-md flex flex-col justify-between hover:bg-zinc-800 transition-colors cursor-pointer group"
        >
          <div>
            <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center mb-4 text-orange-400 group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
              </svg>
            </div>
            <h3 className="text-lg font-bold">Question Bank</h3>
            <p className="text-zinc-400 text-sm mt-1">Create and manage coding problems.</p>
          </div>
          <div className="mt-6 flex items-center text-sm font-semibold text-orange-400">
            Manage Questions &rarr;
          </div>
        </div>

        {/* Create Assessment */}
        <div
          onClick={() => router.push("/interviewer/assessments")}
          className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between hover:border-zinc-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div>
            <div className="w-10 h-10 bg-green-50 border border-green-100 rounded-lg flex items-center justify-center mb-4 text-green-600 group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <h3 className="text-lg font-bold">Assessments</h3>
            <p className="text-zinc-500 text-sm mt-1">Create OAs and assign question sets.</p>
          </div>
          <div className="mt-6 flex items-center text-sm font-semibold text-green-600">
            View Assessments &rarr;
          </div>
        </div>

        {/* Instant Interview */}
        <div
          onClick={() => router.push(`/room/${generateRoomId()}`)}
          className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between hover:border-zinc-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div>
            <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600 group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>
            <h3 className="text-lg font-bold">Instant Live Interview</h3>
            <p className="text-zinc-500 text-sm mt-1">Generate a room and share the link.</p>
          </div>
          <div className="mt-6 flex items-center text-sm font-semibold text-blue-600">
            Start Call &rarr;
          </div>
        </div>

        {/* Collab Editor */}
        <div
          onClick={() => {
            const id = generateRoomId();
            router.push(`/collab/${id}`);
          }}
          className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between hover:border-zinc-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div>
            <div className="w-10 h-10 bg-purple-50 border border-purple-100 rounded-lg flex items-center justify-center mb-4 text-purple-600 group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
            </div>
            <h3 className="text-lg font-bold">Collab Code Editor</h3>
            <p className="text-zinc-500 text-sm mt-1">Real-time collaborative coding session.</p>
          </div>
          <div className="mt-6 flex items-center text-sm font-semibold text-purple-600">
            Start Session &rarr;
          </div>
        </div>

        {/* Stats row */}
        <div className="col-span-1 md:col-span-2 grid grid-cols-3 gap-4">
          {[
            { label: "Active OAs",       value: "—",   colour: "text-zinc-900" },
            { label: "Pending Reviews",  value: "—",   colour: "text-zinc-900" },
            { label: "Questions Created",value: "—",   colour: "text-zinc-900" },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col">
              <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">{s.label}</span>
              <span className={`text-2xl font-bold ${s.colour}`}>{s.value}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
