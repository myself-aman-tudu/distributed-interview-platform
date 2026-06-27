"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [userName, setUserName] = useState("Guest");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      router.push("/auth/login"); // Kick them out if not logged in
    }
    setUserName(localStorage.getItem("user_name") || "Guest");
  }, [router]);

  const handleSignOut = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_role");
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans flex flex-col">
      {/* Sleek Top Navigation */}
      <header className="h-16 border-b border-zinc-200 bg-white flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-zinc-900 rounded-md flex items-center justify-center">
             <span className="text-white font-bold text-sm">IP</span>
          </div>
          <span className="font-extrabold text-lg tracking-tight hidden sm:block">InterviewPlatform</span>
        </div>

        {/* Global Action Center & Profile */}
        <div className="flex items-center gap-4 relative">
          <button className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors hidden md:block">
            Documentation
          </button>
          
          <div className="h-4 w-px bg-zinc-300 hidden md:block"></div>

          {/* Profile Dropdown Trigger */}
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 hover:bg-zinc-100 p-1.5 rounded-full transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 font-bold text-xs flex items-center justify-center border border-orange-200">
              {userName.charAt(0).toUpperCase()}
            </div>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute top-12 right-0 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg py-1 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-zinc-100 mb-1">
                <p className="text-sm font-semibold truncate">{userName}</p>
                <p className="text-[10px] text-zinc-500 font-mono">Pro Plan</p>
              </div>
              <Link href="/dashboard/profile" className="px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors">
                My Profile
              </Link>
              <Link href="/dashboard/settings" className="px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors">
                Settings
              </Link>
              <div className="h-px bg-zinc-100 my-1"></div>
              <button 
                onClick={handleSignOut}
                className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left transition-colors font-medium"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Page Content injected here */}
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}