"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, ApiError, refreshAccessToken } from "@/lib/api-client";

export type AuthUser = {
  id: string;
  full_name: string;
  primary_email: string;
  phone?: string | null;
  status: string;
};

export type AuthSessionState = {
  user: AuthUser;
  roles: string[];
  aal: string;
  mfa_enrolled: boolean;
};

type AuthContextValue = {
  session: AuthSessionState | null;
  role: "student" | "hr" | "admin" | "mentor" | null;
  hydrated: boolean;
  isAuthenticated: boolean;
  isAdminOrHR: boolean;
  isAdmin: boolean;
  isAAL2: boolean;
  refreshSession: () => Promise<AuthSessionState | null>;
  login: (email: string, password: string) => Promise<AuthSessionState | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function resolvePrimaryRole(roles: string[]): "student" | "hr" | "admin" | "mentor" | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("hr")) return "hr";
  if (roles.includes("mentor")) return "mentor";
  if (roles.includes("student")) return "student";
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSessionState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const refreshSession = useCallback(async (): Promise<AuthSessionState | null> => {
    try {
      const data = await apiFetch<AuthSessionState>("/auth/me");
      setSession(data);
      return data;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setSession(null);
        return null;
      }
      setSession(null);
      return null;
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleUnauthorized = () => {
      setSession(null);
      setHydrated(true);
    };
    window.addEventListener("pmrg:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("pmrg:unauthorized", handleUnauthorized);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthSessionState | null> => {
      await apiFetch("/auth/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      return refreshSession();
    },
    [refreshSession]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST", body: {} });
    } catch {
      // Clear local session state even if server session was already expired/revoked.
    } finally {
      setSession(null);
    }
  }, []);

  const roles = session?.roles || [];
  const role = resolvePrimaryRole(roles);
  const isAuthenticated = Boolean(session?.user?.id);
  const isAdmin = roles.includes("admin");
  const isAdminOrHR = roles.includes("admin") || roles.includes("hr");
  const isAAL2 = session?.aal === "aal2";

  // Keep the 15-minute access cookie renewed silently before it expires while a tab is open.
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;
    const id = window.setInterval(() => {
      void refreshAccessToken();
    }, 12 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [isAuthenticated]);

  return (
    <AuthContext.Provider
      value={{
        session,
        role,
        hydrated,
        isAuthenticated,
        isAdminOrHR,
        isAdmin,
        isAAL2,
        refreshSession,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
