"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE, authHeaders } from "@/lib/api";

interface ChallengeSummary {
  id: string;
  title: string;
  difficulty: string;
}

const difficultyOrder: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 };

const difficultyColour: Record<string, string> = {
  Easy:   "text-green-600",
  Medium: "text-yellow-600",
  Hard:   "text-red-600",
};

export default function AssessmentListPage() {
  const router = useRouter();
  const [challenges, setChallenges] = useState<ChallengeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/challenges`, { headers: authHeaders() });
        if (res.status === 401) { router.push("/auth/login"); return; }
        if (!res.ok) throw new Error("Failed to load challenges");
        const data: ChallengeSummary[] = await res.json();
        setChallenges(data.sort((a, b) => (difficultyOrder[a.difficulty] ?? 9) - (difficultyOrder[b.difficulty] ?? 9)));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-10 font-sans">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-sm text-zinc-400 hover:text-zinc-900 flex items-center gap-1 mb-4 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Dashboard
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Online Assessment</h1>
          <p className="text-zinc-500 text-sm mt-1">Pick a problem and start coding.</p>
        </div>

        {loading && <p className="text-zinc-400 text-sm">Loading…</p>}
        {error   && <p className="text-red-500 text-sm">{error}</p>}

        {!loading && !error && challenges.length === 0 && (
          <div className="border border-dashed border-zinc-300 rounded-xl p-8 text-center text-zinc-400 text-sm">
            No challenges found. Ask an admin to seed the database.
          </div>
        )}

        <div className="space-y-2">
          {challenges.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => router.push(`/assessment/${c.id}`)}
              className="w-full text-left flex items-center gap-4 bg-white border border-zinc-200 hover:border-zinc-300 hover:shadow-sm transition-all rounded-xl px-5 py-4 group"
            >
              <span className="text-zinc-400 text-sm font-mono w-6 shrink-0">{idx + 1}.</span>
              <span className="flex-1 font-semibold text-zinc-900 group-hover:text-zinc-700 text-sm">
                {c.title}
              </span>
              <span className={`text-xs font-semibold ${difficultyColour[c.difficulty] ?? "text-zinc-500"}`}>
                {c.difficulty}
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className="text-zinc-300 group-hover:text-zinc-500 transition-colors">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
