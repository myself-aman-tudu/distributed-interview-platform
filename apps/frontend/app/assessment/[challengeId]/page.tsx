"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { API_BASE, authHeaders } from "@/lib/api";

// Monaco is heavy — load it only on the client
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// ─── Types ───────────────────────────────────────────────────────────────────

interface TestCase {
  id: string;
  input: string;
  output: string;
  isSample: boolean;
}

interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  templates: { language: string; code: string }[];
  testCases: TestCase[];
}

interface TestResult {
  testCaseId: string;
  isSample: boolean;
  expected: string;
  actual: string;
  passed: boolean;
  error: string | null;
}

interface RunResult {
  success: boolean;
  summary: string;
  testResults: TestResult[];
}

// ─── Difficulty badge ─────────────────────────────────────────────────────────

function DifficultyBadge({ level }: { level: string }) {
  const colours: Record<string, string> = {
    Easy:   "bg-green-100 text-green-700",
    Medium: "bg-yellow-100 text-yellow-700",
    Hard:   "bg-red-100 text-red-700",
  };
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colours[level] ?? "bg-zinc-100 text-zinc-600"}`}>
      {level}
    </span>
  );
}

// ─── Markdown-ish renderer (no dep needed for simple cases) ──────────────────

function ProblemDescription({ text }: { text: string }) {
  // Very light formatting: bold, inline code, headings, newlines
  const lines = text.split("\n");
  return (
    <div className="text-sm text-zinc-700 leading-relaxed space-y-2">
      {lines.map((line, i) => {
        if (line.startsWith("## "))
          return <h3 key={i} className="font-bold text-zinc-900 mt-4 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith("**Input:**") || line.startsWith("**Output:**"))
          return (
            <p key={i} className="font-mono text-xs bg-zinc-50 border border-zinc-200 rounded px-2 py-1">
              {line.replace(/\*\*/g, "")}
            </p>
          );
        if (line.trim() === "") return <div key={i} className="h-1" />;
        // Replace **text** with bold, `text` with code
        const formatted = line
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/`(.+?)`/g, "<code class=\"bg-zinc-100 px-1 rounded font-mono text-xs\">$1</code>");
        return <p key={i} dangerouslySetInnerHTML={{ __html: formatted }} />;
      })}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AssessmentPage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const router = useRouter();

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState("");
  const [language] = useState("cpp");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [activeTab, setActiveTab] = useState<"description" | "results">("description");
  const [error, setError] = useState("");

  // ── Fetch challenge ──────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/challenges/${challengeId}?language=${language}`, {
          headers: authHeaders(),
        });
        if (res.status === 401) { router.push("/auth/login"); return; }
        if (!res.ok) throw new Error("Challenge not found");
        const data: Challenge = await res.json();
        setChallenge(data);
        setCode(data.templates[0]?.code ?? "");
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load challenge");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [challengeId, language, router]);

  // ── Run code ─────────────────────────────────────────────────────────────
  const handleRun = useCallback(async () => {
    if (!challenge) return;
    setRunning(true);
    setResult(null);
    setActiveTab("results");
    try {
      const res = await fetch(`${API_BASE}/execution/submit`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ challengeId: challenge.id, code, language }),
      });
      if (!res.ok) throw new Error("Execution failed");
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Execution error");
    } finally {
      setRunning(false);
    }
  }, [challenge, code, language]);

  // ── Keyboard shortcut: Ctrl/Cmd + Enter to run ───────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") handleRun();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleRun]);

  // ── Loading / error states ────────────────────────────────────────────────
  if (loading)
    return (
      <div className="h-screen flex items-center justify-center text-zinc-400 text-sm">
        Loading challenge…
      </div>
    );
  if (error || !challenge)
    return (
      <div className="h-screen flex items-center justify-center text-red-500 text-sm">
        {error || "Challenge not found"}
      </div>
    );

  const sampleTests = challenge.testCases.filter((t) => t.isSample);

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans">

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-zinc-400 hover:text-white transition-colors"
            title="Back to dashboard"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <span className="font-bold text-sm">{challenge.title}</span>
          <DifficultyBadge level={challenge.difficulty} />
        </div>

        <div className="flex items-center gap-2">
          {/* Language badge — C++ only for now */}
          <span className="text-xs font-mono bg-zinc-800 border border-zinc-700 px-2 py-1 rounded text-zinc-300">
            C++
          </span>
          <button
            onClick={handleRun}
            disabled={running}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded transition-colors"
            title="Ctrl+Enter"
          >
            {running ? (
              <>
                <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="14" height="14"
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Running…
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Run Code
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── Main split layout ─────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left panel: problem + results ─────────────────────────────── */}
        <aside className="w-[38%] min-w-[300px] flex flex-col border-r border-zinc-800 overflow-hidden">

          {/* Tab bar */}
          <div className="flex border-b border-zinc-800 shrink-0">
            {(["description", "results"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  activeTab === tab
                    ? "border-b-2 border-green-500 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === "description" && (
              <>
                <ProblemDescription text={challenge.description} />

                {/* Sample test cases */}
                {sampleTests.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Sample Test Cases
                    </h3>
                    {sampleTests.map((tc, idx) => (
                      <div key={tc.id} className="rounded-lg border border-zinc-700 bg-zinc-900 overflow-hidden">
                        <div className="px-3 py-1.5 bg-zinc-800 text-[10px] font-semibold text-zinc-400 uppercase">
                          Case {idx + 1}
                        </div>
                        <div className="p-3 space-y-1 font-mono text-xs">
                          <div>
                            <span className="text-zinc-500">Input:&nbsp;</span>
                            <span className="text-zinc-200">{tc.input}</span>
                          </div>
                          <div>
                            <span className="text-zinc-500">Output:&nbsp;</span>
                            <span className="text-zinc-200">{tc.output}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTab === "results" && (
              <>
                {running && (
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="16" height="16"
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    Running your code…
                  </div>
                )}

                {!running && !result && (
                  <p className="text-zinc-500 text-sm">Run your code to see test results here.</p>
                )}

                {result && (
                  <>
                    {/* Summary banner */}
                    <div className={`rounded-lg px-4 py-3 text-sm font-semibold ${
                      result.success
                        ? "bg-green-900/40 border border-green-700 text-green-300"
                        : "bg-red-900/30 border border-red-700 text-red-300"
                    }`}>
                      {result.success ? "✓ All tests passed" : "✗ Some tests failed"} — {result.summary}
                    </div>

                    {/* Per-test results */}
                    <div className="space-y-2 mt-2">
                      {result.testResults.map((tr, idx) => (
                        <div
                          key={tr.testCaseId}
                          className={`rounded-lg border overflow-hidden ${
                            tr.passed
                              ? "border-green-800 bg-green-900/20"
                              : "border-red-800 bg-red-900/20"
                          }`}
                        >
                          <div className={`flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold ${
                            tr.passed ? "bg-green-900/40 text-green-300" : "bg-red-900/40 text-red-300"
                          }`}>
                            <span>Test {idx + 1} {tr.isSample ? "(sample)" : "(hidden)"}</span>
                            <span>{tr.passed ? "PASS" : "FAIL"}</span>
                          </div>
                          {tr.isSample && (
                            <div className="p-3 font-mono text-xs space-y-1">
                              {tr.error ? (
                                <div className="text-red-400">Error: {tr.error}</div>
                              ) : (
                                <>
                                  <div>
                                    <span className="text-zinc-500">Expected: </span>
                                    <span className="text-zinc-200">{tr.expected}</span>
                                  </div>
                                  <div>
                                    <span className="text-zinc-500">Got:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
                                    <span className={tr.passed ? "text-green-300" : "text-red-300"}>
                                      {tr.actual}
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </aside>

        {/* ── Right panel: Monaco editor ────────────────────────────────── */}
        <main className="flex-1 overflow-hidden flex flex-col">
          <MonacoEditor
            height="100%"
            language="cpp"
            theme="vs-dark"
            value={code}
            onChange={(v) => setCode(v ?? "")}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              tabSize: 4,
              wordWrap: "on",
              automaticLayout: true,
              lineNumbersMinChars: 3,
              padding: { top: 16 },
            }}
          />
        </main>
      </div>
    </div>
  );
}
