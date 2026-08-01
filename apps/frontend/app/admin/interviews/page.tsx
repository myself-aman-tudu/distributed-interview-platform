"use client";

import { useEffect, useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";

interface Interview {
  id: string;
  status: string;
  createdAt: string;
  interviewer: { name: string; email: string };
  candidate:   { name: string; email: string };
}

const STATUS_STYLE: Record<string, string> = {
  SCHEDULED:  "bg-blue-900/40 text-blue-300 border-blue-800",
  ONGOING:    "bg-green-900/40 text-green-300 border-green-800",
  COMPLETED:  "bg-zinc-800 text-zinc-400 border-zinc-700",
  CANCELLED:  "bg-red-900/30 text-red-400 border-red-900",
};

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading]       = useState(true);
  const [filter, setFilter]         = useState("ALL");

  useEffect(() => {
    fetch(`${API_BASE}/admin/interviews`, { headers: authHeaders() })
      .then(r => r.json())
      .then(data => setInterviews(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statuses = ["ALL", "SCHEDULED", "ONGOING", "COMPLETED", "CANCELLED"];
  const filtered = filter === "ALL" ? interviews : interviews.filter(i => i.status === filter);

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Interviews</h1>
        <p className="text-zinc-400 text-sm mt-0.5">{interviews.length} total sessions</p>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {statuses.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              filter === s
                ? "bg-zinc-100 text-zinc-900 border-zinc-200"
                : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500"
            }`}
          >
            {s === "ALL" ? `All (${interviews.length})` : `${s} (${interviews.filter(i => i.status === s).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-zinc-500 text-sm">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-zinc-500 text-sm">No interviews found.</div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                {["Interviewer", "Candidate", "Status", "Created"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filtered.map(iv => (
                <tr key={iv.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-zinc-100">{iv.interviewer.name}</p>
                    <p className="text-xs text-zinc-500">{iv.interviewer.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-zinc-100">{iv.candidate.name}</p>
                    <p className="text-xs text-zinc-500">{iv.candidate.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_STYLE[iv.status] ?? STATUS_STYLE.SCHEDULED}`}>
                      {iv.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-400 text-xs">
                    {new Date(iv.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
