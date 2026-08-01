"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const role  = localStorage.getItem("user_role");
    if (token) {
      // Route to the correct dashboard based on stored role
      if (role === "INTERVIEWER") {
        router.push("/interviewer");
      } else {
        router.push("/dashboard");
      }
    }
  }, [router]);
  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-orange-100 selection:text-orange-900">
      
      {/* 1. Minimalist Navigation */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-200/60 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-zinc-900 rounded-md flex items-center justify-center">
             <span className="text-white font-bold text-sm">IP</span>
          </div>
          <span className="font-extrabold text-lg tracking-tight">InterviewPlatform</span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-zinc-600">
          <Link href="#features" className="hover:text-zinc-900 transition-colors">Features</Link>
          <Link href="#sandbox" className="hover:text-zinc-900 transition-colors">Sandbox</Link>
          <Link href="#ai" className="hover:text-zinc-900 transition-colors">AI Evaluation</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors px-2">
            Log in
          </Link>
          <div className="h-4 w-px bg-zinc-300"></div> {/* Subtle divider */}
          <Link href="/auth/register?role=CANDIDATE" className="px-4 py-2 bg-white border border-zinc-200 text-zinc-900 text-sm font-medium rounded-md hover:bg-zinc-50 transition-colors shadow-sm">
            I'm a Candidate
          </Link>
          <Link href="/auth/register?role=INTERVIEWER" className="px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors shadow-sm">
            Host Interviews
          </Link>
        </div>
      </header>

      {/* 2. High-Contrast Hero Section */}
      <main className="max-w-5xl mx-auto px-6 py-24 md:py-32 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-600 mb-8 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          v1.0 Distributed Sandbox is Live
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-zinc-900 mb-6 leading-[1.1]">
          The Next-Generation <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-linear-to-r from-orange-500 to-amber-500">
            Engineering Interview
          </span>
        </h1>

        <p className="text-lg md:text-xl text-zinc-500 mb-10 max-w-2xl leading-relaxed">
          Combining WebRTC video, decentralized CRDT code collaboration, and AI-driven evaluation into a single, highly scalable ecosystem.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
          <Link href="/auth/register" className="px-8 py-3.5 bg-zinc-900 text-white font-medium rounded-lg hover:bg-zinc-800 transition-all shadow-md hover:shadow-lg text-center">
            Start Interviewing
          </Link>
          <Link href="/demo" className="px-8 py-3.5 bg-white text-zinc-900 font-medium rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 transition-all shadow-sm text-center">
            View Live Demo
          </Link>
        </div>
      </main>

      {/* 3. Clean Feature Grid (pnpm style cards) */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Feature 1 */}
        <div className="p-8 rounded-2xl border border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white transition-all shadow-sm hover:shadow-md group">
          <div className="w-12 h-12 rounded-xl bg-orange-100/50 border border-orange-200 text-orange-600 flex items-center justify-center mb-6 font-bold text-xl group-hover:scale-105 transition-transform">
            {"</>"}
          </div>
          <h3 className="text-xl font-bold mb-3 text-zinc-900">Isolated Execution</h3>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Secure, containerized Docker sandboxes automatically spin up to evaluate candidate submissions against hidden test cases.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="p-8 rounded-2xl border border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white transition-all shadow-sm hover:shadow-md group">
          <div className="w-12 h-12 rounded-xl bg-blue-100/50 border border-blue-200 text-blue-600 flex items-center justify-center mb-6 font-bold text-xl group-hover:scale-105 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
          </div>
          <h3 className="text-xl font-bold mb-3 text-zinc-900">WebRTC Streaming</h3>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Peer-to-peer audio and video architecture managed by a robust WebSocket signaling server for zero-latency communication.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="p-8 rounded-2xl border border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white transition-all shadow-sm hover:shadow-md group">
          <div className="w-12 h-12 rounded-xl bg-purple-100/50 border border-purple-200 text-purple-600 flex items-center justify-center mb-6 font-bold text-xl group-hover:scale-105 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          </div>
          <h3 className="text-xl font-bold mb-3 text-zinc-900">CRDT Syncing</h3>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Real-time keystroke synchronization ensures the interviewer and candidate always share the exact same state without merge conflicts.
          </p>
        </div>

      </section>
    </div>
  );
}