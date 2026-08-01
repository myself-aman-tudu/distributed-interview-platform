"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { io, Socket } from "socket.io-client";
import type { editor } from "monaco-editor";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// ─── Constants ────────────────────────────────────────────────────────────────

const CURSOR_COLORS = [
  "#f97316", // orange
  "#3b82f6", // blue
  "#22c55e", // green
  "#a855f7", // purple
  "#ec4899", // pink
  "#14b8a6", // teal
];

const LANGUAGES = ["cpp", "python", "javascript", "java", "typescript"] as const;
type Lang = typeof LANGUAGES[number];

const LANG_LABELS: Record<Lang, string> = {
  cpp:        "C++",
  python:     "Python",
  javascript: "JavaScript",
  java:       "Java",
  typescript: "TypeScript",
};

const DEFAULT_CODE: Record<Lang, string> = {
  cpp:        `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Start coding...\n    return 0;\n}\n`,
  python:     `def solution():\n    # Start coding...\n    pass\n`,
  javascript: `function solution() {\n    // Start coding...\n}\n`,
  java:       `public class Solution {\n    public static void main(String[] args) {\n        // Start coding...\n    }\n}\n`,
  typescript: `function solution(): void {\n    // Start coding...\n}\n`,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface RemoteCursor {
  socketId: string;
  name: string;
  position: { lineNumber: number; column: number };
  color: string;
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CollabPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const router     = useRouter();

  const [code, setCode]           = useState("");
  const [language, setLanguage]   = useState<Lang>("cpp");
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState<string[]>([]);
  const [cursors, setCursors]     = useState<RemoteCursor[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput]       = useState<string | null>(null);

  const socketRef       = useRef<Socket | null>(null);
  const editorRef       = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef       = useRef<typeof import("monaco-editor") | null>(null);
  const suppressRef     = useRef(false); // prevent echo when receiving remote changes
  const decorationsRef  = useRef<string[]>([]); // Monaco decoration IDs for remote cursors
  const colorMapRef     = useRef<Map<string, string>>(new Map());
  const colorIdxRef     = useRef(0);

  const myName = typeof window !== "undefined"
    ? (localStorage.getItem("user_name") || "Anonymous")
    : "Anonymous";

  // Assign a stable color per remote socket
  const colorFor = (socketId: string): string => {
    if (!colorMapRef.current.has(socketId)) {
      colorMapRef.current.set(socketId, CURSOR_COLORS[colorIdxRef.current % CURSOR_COLORS.length]);
      colorIdxRef.current++;
    }
    return colorMapRef.current.get(socketId)!;
  };

  // ── Socket setup ────────────────────────────────────────────────────────────
  useEffect(() => {
    const sock = io("http://localhost:3001", { transports: ["websocket"] });
    socketRef.current = sock;

    sock.on("connect", () => {
      setConnected(true);
      sock.emit("collab-join", { roomId });
    });

    // Server sends the current state when we join (if room already had code)
    sock.on("collab-init", ({ code: c, language: l }: { code: string; language: string }) => {
      suppressRef.current = true;
      setCode(c);
      setLanguage(l as Lang);
      setTimeout(() => { suppressRef.current = false; }, 50);
    });

    // Remote code change
    sock.on("code-change", ({ code: c, language: l }: { code: string; language: string }) => {
      suppressRef.current = true;
      setCode(c);
      if (l !== language) setLanguage(l as Lang);
      setTimeout(() => { suppressRef.current = false; }, 50);
    });

    // Remote language change
    sock.on("language-change", ({ language: l }: { language: string }) => {
      setLanguage(l as Lang);
      setCode(DEFAULT_CODE[l as Lang] ?? "");
    });

    // Remote cursor
    sock.on("cursor-move", ({ socketId, name, position }: { socketId: string; name: string; position: { lineNumber: number; column: number } }) => {
      setCursors(prev => {
        const filtered = prev.filter(c => c.socketId !== socketId);
        return [...filtered, { socketId, name, position, color: colorFor(socketId) }];
      });
    });

    // Someone left — remove their cursor
    sock.on("cursor-leave", ({ socketId }: { socketId: string }) => {
      setCursors(prev => prev.filter(c => c.socketId !== socketId));
      setParticipants(prev => prev.filter(id => id !== socketId));
    });

    // Participants list from collab-join acks (we use a simple set)
    sock.on("collab-participant", (socketId: string) => {
      setParticipants(prev => prev.includes(socketId) ? prev : [...prev, socketId]);
    });

    return () => {
      sock.disconnect();
    };
  }, [roomId]);

  // ── Render remote cursors as Monaco decorations ─────────────────────────────
  useEffect(() => {
    const ed = editorRef.current;
    const monaco = monacoRef.current;
    if (!ed || !monaco) return;

    const newDecorations = cursors.map(cursor => ({
      range: new monaco.Range(
        cursor.position.lineNumber,
        cursor.position.column,
        cursor.position.lineNumber,
        cursor.position.column + 1,
      ),
      options: {
        className: `remote-cursor-${cursor.socketId.slice(0, 6)}`,
        beforeContentClassName: `remote-cursor-caret`,
        stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
        hoverMessage: { value: cursor.name },
      },
    }));

    // Inject CSS for this cursor color dynamically
    cursors.forEach(cursor => {
      const id = cursor.socketId.slice(0, 6);
      const existing = document.getElementById(`cursor-style-${id}`);
      if (!existing) {
        const style = document.createElement("style");
        style.id = `cursor-style-${id}`;
        style.textContent = `
          .remote-cursor-${id} { border-left: 2px solid ${cursor.color}; }
          .remote-cursor-${id}::after {
            content: "${cursor.name}";
            position: absolute;
            top: -18px;
            left: 0;
            background: ${cursor.color};
            color: white;
            font-size: 10px;
            padding: 1px 4px;
            border-radius: 3px;
            white-space: nowrap;
            pointer-events: none;
          }
        `;
        document.head.appendChild(style);
      }
    });

    decorationsRef.current = ed.deltaDecorations(decorationsRef.current, newDecorations);
  }, [cursors]);

  // ── Handle local code changes ───────────────────────────────────────────────
  const handleCodeChange = useCallback((value: string | undefined) => {
    if (suppressRef.current) return;
    const newCode = value ?? "";
    setCode(newCode);
    socketRef.current?.emit("code-change", { roomId, code: newCode, language });
  }, [roomId, language]);

  // ── Handle cursor position change ───────────────────────────────────────────
  const handleCursorChange = useCallback((e: editor.ICursorPositionChangedEvent) => {
    socketRef.current?.emit("cursor-move", {
      roomId,
      name: myName,
      position: { lineNumber: e.position.lineNumber, column: e.position.column },
    });
  }, [roomId, myName]);

  // ── Handle language change ──────────────────────────────────────────────────
  const handleLanguageChange = (lang: Lang) => {
    const newCode = DEFAULT_CODE[lang];
    setLanguage(lang);
    setCode(newCode);
    socketRef.current?.emit("language-change", { roomId, language: lang });
    socketRef.current?.emit("code-change", { roomId, code: newCode, language: lang });
  };

  // ── Editor mount ────────────────────────────────────────────────────────────
  const handleEditorMount = (ed: editor.IStandaloneCodeEditor, monaco: typeof import("monaco-editor")) => {
    editorRef.current  = ed;
    monacoRef.current  = monaco;

    ed.onDidChangeCursorPosition(handleCursorChange);

    // Set initial code if room has no state yet
    if (!code) {
      const initial = DEFAULT_CODE[language];
      setCode(initial);
      socketRef.current?.emit("code-change", { roomId, code: initial, language });
    }
  };

  // ── Run code ─────────────────────────────────────────────────────────────────
  const handleRun = async () => {
    setIsRunning(true);
    setOutput(null);
    try {
      const res = await fetch("http://localhost:3001/collab/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
        body: JSON.stringify({ code, language }),
      });
      const data = await res.json();
      setOutput(data.output ?? data.error ?? "No output");
    } catch {
      setOutput("Failed to run code.");
    } finally {
      setIsRunning(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-white font-sans overflow-hidden">

      {/* Top bar */}
      <header className="h-12 flex items-center justify-between px-4 border-b border-zinc-800 bg-zinc-900 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-zinc-500"}`} />
            <span className="text-sm font-semibold">Collab Room</span>
            <code className="text-xs text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded font-mono">{roomId}</code>
          </div>
          {/* Remote cursor legend */}
          {cursors.length > 0 && (
            <div className="flex items-center gap-2 ml-2">
              {cursors.map(c => (
                <div key={c.socketId} className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                  <span className="text-xs text-zinc-400">{c.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Language selector */}
          <select
            value={language}
            onChange={e => handleLanguageChange(e.target.value as Lang)}
            className="bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-mono rounded-md px-2 py-1.5 focus:ring-2 focus:ring-zinc-500 outline-none cursor-pointer"
          >
            {LANGUAGES.map(l => (
              <option key={l} value={l}>{LANG_LABELS[l]}</option>
            ))}
          </select>

          {/* Run button */}
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-xs font-semibold rounded-md transition-colors"
            title="Ctrl+Enter"
          >
            {isRunning ? (
              <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="12" height="12"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            )}
            {isRunning ? "Running…" : "Run"}
          </button>
        </div>
      </header>

      {/* Editor + output split */}
      <div className="flex-1 flex overflow-hidden">

        {/* Monaco editor */}
        <div className="flex-1 overflow-hidden">
          <MonacoEditor
            height="100%"
            language={language === "cpp" ? "cpp" : language}
            theme="vs-dark"
            value={code}
            onChange={handleCodeChange}
            onMount={handleEditorMount}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              tabSize: language === "python" ? 4 : 4,
              wordWrap: "off",
              automaticLayout: true,
              lineNumbersMinChars: 3,
              padding: { top: 12 },
              cursorBlinking: "smooth",
              renderLineHighlight: "gutter",
            }}
          />
        </div>

        {/* Output panel */}
        {output !== null && (
          <div className="w-80 flex flex-col border-l border-zinc-800 bg-zinc-900 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
              <span className="text-xs font-semibold text-zinc-300">Output</span>
              <button
                onClick={() => setOutput(null)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <pre className="flex-1 p-4 text-xs font-mono text-zinc-200 overflow-auto whitespace-pre-wrap break-words leading-relaxed">
              {output}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
