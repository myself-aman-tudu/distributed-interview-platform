"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { API_BASE, authHeaders } from "@/lib/api";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// ─── Types ────────────────────────────────────────────────────────────────────

interface TestCase {
  id?: string;       // present when loaded from DB
  input: string;
  output: string;
  isSample: boolean;
}

interface FormState {
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  starterCode: string;   // C++ template shown to candidate
  driverCode: string;    // C++ harness (hidden), must contain {{CANDIDATE_CODE}}
  testCases: TestCase[];
}

const DEFAULT_STARTER = `int solution(/* your params */) {
    // TODO: implement
    return 0;
}`;

const DEFAULT_DRIVER = `#include <bits/stdc++.h>
using namespace std;

{{CANDIDATE_CODE}}

int main() {
    // Read input, call solution(), print output
    // Example:
    // int a, b;
    // cin >> a >> b;
    // cout << solution(a, b) << endl;
    return 0;
}`;

const DIFF_OPTIONS = ["Easy", "Medium", "Hard"] as const;
const DIFF_STYLE: Record<string, string> = {
  Easy:   "bg-green-100 text-green-700 border-green-200",
  Medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Hard:   "bg-red-100 text-red-700 border-red-200",
};

// ─── Section wrapper ──────────────────────────────────────────────────────────
const Section = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
  <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
    <div className="mb-4">
      <h2 className="font-bold text-base text-zinc-900">{title}</h2>
      {subtitle && <p className="text-zinc-400 text-xs mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────
export default function QuestionEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew  = id === "new";
  const router = useRouter();

  const [form, setForm] = useState<FormState>({
    title:       "",
    difficulty:  "Easy",
    description: "",
    starterCode: DEFAULT_STARTER,
    driverCode:  DEFAULT_DRIVER,
    testCases:   [{ input: "", output: "", isSample: true }],
  });

  const [loading,  setLoading]  = useState(!isNew);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");
  const [preview,  setPreview]  = useState(false);
  const [activeTab, setActiveTab] = useState<"starter" | "driver">("starter");

  // ── Load existing question ──────────────────────────────────────────────────
  useEffect(() => {
    if (isNew) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/challenges/${id}`, { headers: authHeaders() });
        if (!res.ok) throw new Error("Not found");
        const data = await res.json();
        setForm({
          title:       data.title,
          difficulty:  data.difficulty,
          description: data.description,
          starterCode: data.templates?.[0]?.code ?? DEFAULT_STARTER,
          driverCode:  data.drivers?.[0]?.code   ?? DEFAULT_DRIVER,
          testCases:   data.testCases?.length
            ? data.testCases.map((tc: TestCase) => ({ id: tc.id, input: tc.input, output: tc.output, isSample: tc.isSample }))
            : [{ input: "", output: "", isSample: true }],
        });
      } catch {
        setError("Failed to load question.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isNew]);

  // ── Field helpers ───────────────────────────────────────────────────────────
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const updateTestCase = (idx: number, field: keyof TestCase, value: string | boolean) =>
    setForm(prev => {
      const tcs = [...prev.testCases];
      tcs[idx] = { ...tcs[idx], [field]: value };
      return { ...prev, testCases: tcs };
    });

  const addTestCase = () =>
    setForm(prev => ({
      ...prev,
      testCases: [...prev.testCases, { input: "", output: "", isSample: false }],
    }));

  const removeTestCase = (idx: number) =>
    setForm(prev => ({
      ...prev,
      testCases: prev.testCases.filter((_, i) => i !== idx),
    }));

  // ── Save ────────────────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!form.title.trim()) { setError("Title is required."); return; }
    if (!form.driverCode.includes("{{CANDIDATE_CODE}}")) {
      setError("Driver code must contain {{CANDIDATE_CODE}} placeholder.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const body = {
        title:       form.title.trim(),
        difficulty:  form.difficulty,
        description: form.description.trim(),
        templates: [{ language: "cpp", code: form.starterCode }],
        drivers:   [{ language: "cpp", code: form.driverCode  }],
        testCases: form.testCases
          .filter(tc => tc.input.trim() || tc.output.trim())
          .map(tc => ({ input: tc.input, output: tc.output, isSample: tc.isSample })),
      };

      const res = await fetch(`${API_BASE}/challenges`, {
        method:  "POST",
        headers: authHeaders(),
        body:    JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Save failed");
      }
      router.push("/interviewer/questions");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }, [form, router]);

  if (loading) return (
    <div className="p-8 text-zinc-400 text-sm">Loading question…</div>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">

      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/interviewer/questions")}
            className="text-zinc-400 hover:text-zinc-900 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <h1 className="text-xl font-extrabold tracking-tight">
            {isNew ? "New Question" : "Edit Question"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <span className="text-red-500 text-xs font-medium bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
              {error}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-700 transition-colors disabled:opacity-50"
          >
            {saving ? (
              <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="14" height="14"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
              </svg>
            )}
            {saving ? "Saving…" : "Save Question"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* ── Left column ── */}
        <div className="flex flex-col gap-5">

          {/* Basic info */}
          <Section title="Basic Info">
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => set("title", e.target.value)}
                  placeholder="e.g. Two Sum"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none placeholder-zinc-400 transition-all"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Difficulty</label>
                <div className="flex gap-2">
                  {DIFF_OPTIONS.map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => set("difficulty", d)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        form.difficulty === d
                          ? DIFF_STYLE[d]
                          : "bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          {/* Problem description */}
          <Section
            title="Problem Description"
            subtitle="Supports markdown. Use **bold**, `code`, ## Heading, etc."
          >
            <div className="flex gap-2 mb-3">
              {(["write", "preview"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setPreview(tab === "preview")}
                  className={`px-3 py-1 text-xs font-semibold rounded-md capitalize transition-colors ${
                    (tab === "preview") === preview
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:text-zinc-900 bg-zinc-100"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            {preview ? (
              <div
                className="min-h-[200px] p-3 border border-zinc-200 rounded-lg text-sm text-zinc-700 bg-zinc-50 prose prose-sm max-w-none leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: form.description
                    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                    .replace(/`(.+?)`/g, "<code class='bg-zinc-200 px-1 rounded text-xs font-mono'>$1</code>")
                    .replace(/^## (.+)$/gm, "<h3 class='font-bold text-zinc-900 mt-3 mb-1'>$1</h3>")
                    .replace(/\n/g, "<br>") || "<span class='text-zinc-400'>Nothing to preview.</span>",
                }}
              />
            ) : (
              <textarea
                value={form.description}
                onChange={e => set("description", e.target.value)}
                rows={10}
                placeholder={`## Problem\n\nGiven two integers a and b, return their sum.\n\n## Examples\n\n**Input:** \`3 5\`\n**Output:** \`8\`\n\n## Constraints\n- -10⁹ ≤ a, b ≤ 10⁹`}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none placeholder-zinc-400 resize-y transition-all"
              />
            )}
          </Section>

          {/* Test cases */}
          <Section
            title="Test Cases"
            subtitle="Sample cases are visible to candidates. Hidden cases are used for final scoring."
          >
            <div className="flex flex-col gap-3">
              {form.testCases.map((tc, idx) => (
                <div key={idx} className="border border-zinc-200 rounded-xl p-4 bg-zinc-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-zinc-500">Case {idx + 1}</span>
                    <div className="flex items-center gap-3">
                      {/* Sample toggle */}
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <div
                          onClick={() => updateTestCase(idx, "isSample", !tc.isSample)}
                          className={`w-8 h-4 rounded-full transition-colors relative ${tc.isSample ? "bg-green-500" : "bg-zinc-300"}`}
                        >
                          <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${tc.isSample ? "translate-x-4" : "translate-x-0.5"}`} />
                        </div>
                        <span className={`text-xs font-medium ${tc.isSample ? "text-green-700" : "text-zinc-400"}`}>
                          {tc.isSample ? "Sample" : "Hidden"}
                        </span>
                      </label>
                      {form.testCases.length > 1 && (
                        <button
                          onClick={() => removeTestCase(idx)}
                          className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-semibold text-zinc-400 uppercase mb-1 block">Input</label>
                      <textarea
                        value={tc.input}
                        onChange={e => updateTestCase(idx, "input", e.target.value)}
                        rows={2}
                        placeholder="3 5"
                        className="w-full px-2.5 py-1.5 border border-zinc-300 rounded-md text-xs font-mono focus:ring-2 focus:ring-zinc-900 outline-none resize-y bg-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-zinc-400 uppercase mb-1 block">Expected Output</label>
                      <textarea
                        value={tc.output}
                        onChange={e => updateTestCase(idx, "output", e.target.value)}
                        rows={2}
                        placeholder="8"
                        className="w-full px-2.5 py-1.5 border border-zinc-300 rounded-md text-xs font-mono focus:ring-2 focus:ring-zinc-900 outline-none resize-y bg-white transition-all"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addTestCase}
                className="flex items-center gap-2 px-4 py-2 border border-dashed border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 rounded-xl text-sm font-medium transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Add Test Case
              </button>
            </div>
          </Section>
        </div>

        {/* ── Right column: code editors ── */}
        <div className="flex flex-col gap-5">
          <Section
            title="Code Templates (C++)"
            subtitle="Starter code is shown to the candidate. Driver code wraps their solution — keep {{CANDIDATE_CODE}} where their function should be inserted."
          >
            {/* Tab switcher */}
            <div className="flex gap-1 mb-3 bg-zinc-100 p-1 rounded-lg w-fit">
              {(["starter", "driver"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-all ${
                    activeTab === tab
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  {tab === "starter" ? "Starter Template" : "Driver / Harness"}
                </button>
              ))}
            </div>

            {activeTab === "starter" ? (
              <div>
                <p className="text-xs text-zinc-400 mb-2">
                  This is what the candidate sees in the editor. Write the function signature they need to implement.
                </p>
                <div className="border border-zinc-200 rounded-xl overflow-hidden">
                  <MonacoEditor
                    height="320px"
                    language="cpp"
                    theme="vs-dark"
                    value={form.starterCode}
                    onChange={v => set("starterCode", v ?? "")}
                    options={{
                      fontSize: 13,
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false,
                      tabSize: 4,
                      automaticLayout: true,
                      padding: { top: 12 },
                    }}
                  />
                </div>
              </div>
            ) : (
              <div>
                <p className="text-xs text-zinc-400 mb-2">
                  The driver wraps the candidate&apos;s code. Use <code className="bg-zinc-100 px-1 rounded font-mono text-[11px]">{"{{CANDIDATE_CODE}}"}</code> to inject their solution. Read stdin and print to stdout.
                </p>
                <div className={`border rounded-xl overflow-hidden ${!form.driverCode.includes("{{CANDIDATE_CODE}}") ? "border-red-300" : "border-zinc-200"}`}>
                  <MonacoEditor
                    height="320px"
                    language="cpp"
                    theme="vs-dark"
                    value={form.driverCode}
                    onChange={v => set("driverCode", v ?? "")}
                    options={{
                      fontSize: 13,
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false,
                      tabSize: 4,
                      automaticLayout: true,
                      padding: { top: 12 },
                    }}
                  />
                </div>
                {!form.driverCode.includes("{{CANDIDATE_CODE}}") && (
                  <p className="text-red-500 text-xs mt-1.5 font-medium">
                    Driver must contain {"{{CANDIDATE_CODE}}"} placeholder.
                  </p>
                )}
              </div>
            )}
          </Section>

          {/* Quick guide */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 text-xs text-zinc-500 space-y-2">
            <p className="font-semibold text-zinc-700 mb-2">How it works</p>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Candidate sees the <strong className="text-zinc-700">Starter Template</strong> in their editor</li>
              <li>On submit, their code replaces <code className="bg-zinc-200 px-1 rounded font-mono">{"{{CANDIDATE_CODE}}"}</code> in the Driver</li>
              <li>The full Driver is compiled with <code className="bg-zinc-200 px-1 rounded font-mono">g++</code> inside a Docker container</li>
              <li>Each test case is fed via <code className="bg-zinc-200 px-1 rounded font-mono">stdin</code> — stdout is compared to expected output</li>
              <li>Sample cases are shown to candidates; hidden cases are used for scoring</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
