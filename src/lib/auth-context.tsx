"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiFetch, ApiError, checkSyncRevision, getLastSyncRevisionCheckAt, refreshAccessToken } from "@/lib/api-client";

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
  const lastAuthProbeRef = useRef<number>(0);

  const broadcastLogout = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      if ("BroadcastChannel" in window) {
        const ch = new BroadcastChannel("pmrg_auth");
        ch.postMessage({ type: "logout", ts: Date.now() });
        ch.close();
      }
    } catch {
      // ignore BroadcastChannel errors in restricted contexts
    }
    try {
      window.localStorage.setItem("pmrg_auth_logout", String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<AuthSessionState | null> => {
    try {
      const data = await apiFetch<AuthSessionState>("/auth/me");
      lastAuthProbeRef.current = Date.now();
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
    const clearAuth = () => {
      setSession(null);
      setHydrated(true);
    };
    const handleUnauthorized = () => {
      clearAuth();
      broadcastLogout();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "pmrg_auth_logout") {
        clearAuth();
      }
    };
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        void refreshSession();
      }
    };
    let bc: BroadcastChannel | null = null;
    try {
      if ("BroadcastChannel" in window) {
        bc = new BroadcastChannel("pmrg_auth");
        bc.onmessage = (ev) => {
          if (ev.data?.type === "logout") {
            clearAuth();
          }
        };
      }
    } catch {
      bc = null;
    }

    window.addEventListener("pmrg:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pmrg:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pageshow", handlePageShow);
      bc?.close();
    };
  }, [broadcastLogout, refreshSession]);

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
      broadcastLogout();
    }
  }, [broadcastLogout]);

  const roles = session?.roles || [];
  const role = resolvePrimaryRole(roles);
  const isAuthenticated = Boolean(session?.user?.id);
  const isAdmin = roles.includes("admin");
  const isAdminOrHR = roles.includes("admin") || roles.includes("hr");
  const isAAL2 = session?.aal === "aal2";

  // Keep the 15-minute access cookie renewed silently while a tab is open and verify
  // stateless revocation on focus and every 10s while visible (0 DB queries unless revoked).
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;
    const verifyActiveSession = (minGapMs: number) => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      const lastProbe = Math.max(lastAuthProbeRef.current, getLastSyncRevisionCheckAt());
      if (now - lastProbe < minGapMs) return;
      lastAuthProbeRef.current = now;
      void checkSyncRevision(null).catch(() => undefined);
    };
    const onWake = () => verifyActiveSession(1500);
    const keepAliveId = window.setInterval(() => {
      void refreshAccessToken();
    }, 12 * 60 * 1000);
    const sessionCheckId = window.setInterval(() => {
      verifyActiveSession(9000);
    }, 10 * 1000);
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.clearInterval(keepAliveId);
      window.clearInterval(sessionCheckId);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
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
