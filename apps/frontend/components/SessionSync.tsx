"use client";

import { useEffect } from "react";

/**
 * Runs once on mount and syncs localStorage session values into cookies
 * so the Next.js edge middleware can read them for route protection.
 * This handles the case where a user was logged in before cookies were introduced.
 */
export default function SessionSync() {
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const role  = localStorage.getItem("user_role");

    if (token && role) {
      const maxAge = 60 * 60 * 24 * 7;
      // Only write if the cookies are missing to avoid unnecessary writes
      if (!document.cookie.includes("access_token=")) {
        document.cookie = `access_token=${token}; path=/; max-age=${maxAge}; SameSite=Lax`;
      }
      if (!document.cookie.includes("user_role=")) {
        document.cookie = `user_role=${role}; path=/; max-age=${maxAge}; SameSite=Lax`;
      }
    }
  }, []);

  return null;
}
