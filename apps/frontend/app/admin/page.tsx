"use client";

import { useEffect, useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";

interface Stats {
  users: { role: string; _count: number }[];
  interviews: number;
  questions: number;
}

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/admin/stats`, { headers: authHeaders() })
      .then(r => r.json()).then(setStats).catch(() => {});
  }, []);

  const userCount   = stats?.users.reduce((s, u) => s + u._count, 0) ?? "—";
  const candidates  = stats?.users.find(u => u.role === "CANDIDATE")?._count ?? 0;
  const interviewers = stats?.users.find(u => u.role === "INTERVIEWER")?._count ?? 0;

  const tiles = [
    { label: "Total Users",    value: userCount,           sub: `${candidates} candidates · ${interviewers} interviewers`, color: "text-white" },
    { label: "Interviews",     value: stats?.interviews ?? "—", sub: "All time",   color: "text-blue-400"   },
    { label: "Questions",      value: stats?.questions ?? "—",  sub: "In question bank", color: "text-green-400" },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight">Overview</h1>
        <p className="text-zinc-400 text-sm mt-0.5">Platform health at a glance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {tiles.map(t => (
          <div key={t.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <p className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1">{t.label}</p>
            <p className={`text-3xl font-extrabold ${t.color}`}>{String(t.value)}</p>
            <p className="text-zinc-500 text-xs mt-1">{t.sub}</p>
          </div>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="font-bold text-base mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { href: "/admin/announcement", label: "Update Announcement", desc: "Broadcast a message to all users" },
            { href: "/admin/interviews",   label: "View Interviews",     desc: "See all scheduled interviews"      },
            { href: "/admin/users",        label: "Manage Users",        desc: "View and update user roles"        },
          ].map(a => (
            <a
              key={a.href}
              href={a.href}
              className="flex flex-col gap-1 p-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-sm font-semibold text-zinc-100">{a.label}</span>
              <span className="text-xs text-zinc-400">{a.desc}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
