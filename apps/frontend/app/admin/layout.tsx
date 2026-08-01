"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { clearSession } from "@/lib/api";

const NAV = [
  {
    href: "/admin",
    label: "Overview",
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  },
  {
    href: "/admin/announcement",
    label: "Announcement",
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  },
  {
    href: "/admin/interviews",
    label: "Interviews",
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [adminName, setAdminName] = useState("Admin");
  const [dropOpen, setDropOpen]   = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const role  = localStorage.getItem("user_role");
    if (!token || role !== "ADMIN") { window.location.href = "/auth/login"; return; }
    setAdminName(localStorage.getItem("user_name") || "Admin");
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSignOut = () => { clearSession(); window.location.href = "/"; };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans flex">

      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-zinc-900 border-r border-zinc-800 flex flex-col sticky top-0 h-screen">
        {/* Brand */}
        <div className="h-14 flex items-center gap-2 px-4 border-b border-zinc-800">
          <div className="w-7 h-7 bg-red-600 rounded-md flex items-center justify-center">
            <span className="text-white font-extrabold text-xs">A</span>
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-tight text-white leading-tight">Admin Panel</div>
            <div className="text-[10px] text-zinc-500">InterviewPlatform</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map(item => {
            const active = item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-zinc-800 relative" ref={dropRef}>
          <button
            onClick={() => setDropOpen(o => !o)}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-red-900 text-red-200 font-bold text-xs flex items-center justify-center shrink-0 border border-red-800">
              {adminName.charAt(0).toUpperCase()}
            </div>
            <div className="text-left min-w-0">
              <div className="text-xs font-semibold truncate text-zinc-200">{adminName}</div>
              <div className="text-[10px] text-zinc-500">Administrator</div>
            </div>
          </button>
          {dropOpen && (
            <div className="absolute bottom-14 left-3 right-3 bg-zinc-800 border border-zinc-700 rounded-xl shadow-2xl py-1 overflow-hidden z-50">
              <button
                onClick={handleSignOut}
                className="w-full px-4 py-2 text-sm text-red-400 hover:bg-zinc-700 text-left font-medium transition-colors"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
