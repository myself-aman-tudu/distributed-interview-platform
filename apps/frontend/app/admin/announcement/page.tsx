"use client";

import { useEffect, useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";

export default function AnnouncementPage() {
  const [current, setCurrent] = useState("");
  const [draft,   setDraft]   = useState("");
  const [saving,  setSaving]  = useState(false);
  const [status,  setStatus]  = useState<"idle" | "saved" | "cleared">("idle");

  useEffect(() => {
    fetch(`${API_BASE}/admin/announcement`, { headers: authHeaders() })
      .then(r => r.json())
      .then(data => {
        const msg = data?.message ?? "";
        setCurrent(msg);
        setDraft(msg);
      }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`${API_BASE}/admin/announcement`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ message: draft }),
      });
      setCurrent(draft);
      setStatus(draft.trim() ? "saved" : "cleared");
      setTimeout(() => setStatus("idle"), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setDraft("");
    setSaving(true);
    try {
      await fetch(`${API_BASE}/admin/announcement`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ message: "" }),
      });
      setCurrent("");
      setStatus("cleared");
      setTimeout(() => setStatus("idle"), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight">Announcement</h1>
        <p className="text-zinc-400 text-sm mt-0.5">
          This message is displayed on all user dashboards. Leave empty to show nothing.
        </p>
      </div>

      {/* Current live banner preview */}
      {current && (
        <div className="mb-6 p-4 bg-orange-950/40 border border-orange-800 rounded-xl flex items-start gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" className="text-orange-400 mt-0.5 shrink-0">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <div>
            <p className="text-xs font-semibold text-orange-400 mb-0.5">Currently live</p>
            <p className="text-sm text-orange-200">{current}</p>
          </div>
        </div>
      )}

      {/* Editor */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
          Message
        </label>
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          rows={4}
          placeholder="e.g. Platform maintenance on Sunday 10pm–midnight. Interviews scheduled during this time will be rescheduled."
          className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:ring-2 focus:ring-orange-500 outline-none resize-none transition-all"
        />
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-zinc-500">{draft.length} characters</p>
          <div className="flex items-center gap-3">
            {status !== "idle" && (
              <span className={`text-xs font-medium ${status === "saved" ? "text-green-400" : "text-zinc-400"}`}>
                {status === "saved" ? "✓ Saved and live" : "✓ Cleared"}
              </span>
            )}
            {current && (
              <button
                onClick={handleClear}
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-red-400 border border-zinc-700 hover:border-red-800 rounded-lg transition-colors disabled:opacity-50"
              >
                Clear
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving || draft === current}
              className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? "Saving…" : "Publish"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
