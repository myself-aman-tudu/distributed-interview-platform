"use client";

import { useEffect, useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";

interface User {
  id: string;
  name: string;
  email: string;
  role: "CANDIDATE" | "INTERVIEWER" | "ADMIN";
  createdAt: string;
}

const ROLE_STYLE: Record<string, string> = {
  CANDIDATE:   "bg-zinc-700 text-zinc-300",
  INTERVIEWER: "bg-blue-900/50 text-blue-300",
  ADMIN:       "bg-red-900/50 text-red-300",
};

export default function AdminUsersPage() {
  const [users,   setUsers]   = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/admin/users`, { headers: authHeaders() })
      .then(r => r.json())
      .then(data => setUsers(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdating(userId);
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole as User["role"] } : u));
      }
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Users</h1>
        <p className="text-zinc-400 text-sm mt-0.5">{users.length} registered accounts</p>
      </div>

      {loading ? (
        <p className="text-zinc-500 text-sm">Loading…</p>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                {["Name", "Email", "Role", "Joined", "Change Role"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-zinc-100">{u.name}</td>
                  <td className="px-5 py-3.5 text-zinc-400 text-xs">{u.email}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ROLE_STYLE[u.role]}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-400 text-xs">
                    {new Date(u.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      value={u.role}
                      disabled={updating === u.id}
                      onChange={e => handleRoleChange(u.id, e.target.value)}
                      className="bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs rounded-md px-2 py-1.5 focus:ring-2 focus:ring-zinc-500 outline-none cursor-pointer disabled:opacity-50 transition-all"
                    >
                      <option value="CANDIDATE">CANDIDATE</option>
                      <option value="INTERVIEWER">INTERVIEWER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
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
