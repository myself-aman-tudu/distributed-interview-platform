export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function authHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/** Persist session in both localStorage (for API calls) and cookies (for middleware). */
export function saveSession(data: { access_token: string; role: string; name: string; email?: string }) {
  localStorage.setItem("access_token", data.access_token);
  localStorage.setItem("user_role", data.role);
  localStorage.setItem("user_name", data.name);
  if (data.email) localStorage.setItem("user_email", data.email);

  // Cookies are read by the Next.js edge middleware for server-side route protection
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  document.cookie = `access_token=${data.access_token}; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `user_role=${data.role}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function clearSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("user_role");
  localStorage.removeItem("user_name");
  localStorage.removeItem("user_email");
  document.cookie = "access_token=; path=/; max-age=0";
  document.cookie = "user_role=; path=/; max-age=0";
}
