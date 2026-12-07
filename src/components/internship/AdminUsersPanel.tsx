"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, ShieldCheck, Trash2, UserPlus, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";

export type AdminStaffUserItem = {
  user_id: string;
  full_name: string;
  email: string;
  status: string;
  roles: string[];
  last_login_at?: string | null;
  created_at: string;
};

type AdminUsersPanelProps = {
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
};

const roleBadgeClass: Record<string, string> = {
  admin: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  hr: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  mentor: "bg-violet-500/20 text-violet-300 border-violet-500/30",
};

function formatShortDate(value?: string | null): string {
  if (!value) return "Never";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminUsersPanel({ onError, onSuccess }: AdminUsersPanelProps) {
  const { session } = useAuth();
  const [users, setUsers] = useState<AdminStaffUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "hr" | "mentor">("admin");

  const [deleteTarget, setDeleteTarget] = useState<AdminStaffUserItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ users: AdminStaffUserItem[] }>("/admin/users");
      setUsers(res.users || []);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to load admin accounts.");
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const activeAdminCount = users.filter(
    (u) => u.roles.includes("admin") && u.status !== "suspended" && u.status !== "deleted"
  ).length;

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) {
      onError("Full name must be at least 2 characters.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      onError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      onError("Temporary password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    onError("");
    onSuccess("");
    try {
      await apiFetch("/admin/users", {
        method: "POST",
        body: {
          full_name: trimmedName,
          email: trimmedEmail,
          password,
          role,
        },
      });
      setShowCreate(false);
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("admin");
      onSuccess(`${role.toUpperCase()} account created for ${trimmedEmail}.`);
      await loadUsers();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to create admin/staff account.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    setDeleting(true);
    onError("");
    onSuccess("");
    try {
      await apiFetch(`/admin/users/${deleteTarget.user_id}`, {
        method: "DELETE",
      });
      const removedEmail = deleteTarget.email;
      setDeleteTarget(null);
      onSuccess(`Deleted account ${removedEmail}.`);
      await loadUsers();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to delete account.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-cyan" />
            Admin &amp; Staff Accounts ({users.length})
          </h2>
          <p className="text-xs text-fg-muted mt-1">
            View administrator, HR, and mentor accounts, create new accounts, or revoke and delete unused ones.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
          <UserPlus className="w-4 h-4 mr-1" /> Add Account
        </Button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateUser}
          className="p-4 rounded-xl bg-white/[0.02] border border-white/10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div>
            <label className="text-xs text-slate-400">Full Name *</label>
            <input
              required
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="mt-1 w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Email *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pmrgsolution.com"
              className="mt-1 w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Password (min 8 chars) *</label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Role *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "admin" | "hr" | "mentor")}
              className="mt-1 w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
            >
              <option value="admin">Admin</option>
              <option value="hr">HR</option>
              <option value="mentor">Mentor</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Account"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center text-slate-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading admin &amp; staff accounts...
        </div>
      ) : users.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">No admin or staff accounts found.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Account</th>
                <th className="py-2.5 px-3">Roles</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Last Login</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => {
                const isSelf = session?.user?.id === u.user_id;
                const isLastActiveAdmin =
                  u.roles.includes("admin") && u.status !== "suspended" && activeAdminCount <= 1;
                const disableDelete = isSelf || isLastActiveAdmin;

                return (
                  <tr key={u.user_id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{u.full_name}</span>
                        {isSelf && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        {u.roles.map((r) => (
                          <span
                            key={r}
                            className={`text-[11px] px-2 py-0.5 rounded-full border uppercase font-medium ${
                              roleBadgeClass[r] || "bg-slate-800 text-slate-300 border-white/10"
                            }`}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-xs capitalize ${
                          u.status === "suspended" ? "text-amber-300" : "text-emerald-300"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400">{formatShortDate(u.last_login_at)}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        disabled={disableDelete}
                        onClick={() => setDeleteTarget(u)}
                        title={
                          isSelf
                            ? "You cannot delete your own signed-in account"
                            : isLastActiveAdmin
                            ? "Cannot delete the last active admin account"
                            : `Delete ${u.email}`
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/20 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-rose-500/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-rose-300">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="font-semibold text-base text-white">Delete Admin / Staff Account</h3>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setDeleteTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-300">
              Are you sure you want to permanently delete <span className="font-semibold text-white">{deleteTarget.full_name}</span>{" "}
              (<span className="text-slate-200">{deleteTarget.email}</span>)? All active sessions and roles for this account will be revoked immediately, and any unassigned future interview slots will become unassigned.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteUser}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
