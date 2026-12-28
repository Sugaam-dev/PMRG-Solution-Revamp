"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Lock, Plus, Save, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { Button } from "@/components/ui/Button";
import { ProgrammePaymentFee } from "@/components/internship/ProgrammePaymentFee";
import { AdminPlansPanel } from "@/components/internship/AdminPlansPanel";
import { AdminTracksAndFAQs, type AdminTrackItem } from "@/components/internship/AdminTracksAndFAQs";
import { AdminUsersPanel } from "@/components/internship/AdminUsersPanel";
import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";

type ProgrammeDTO = {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  max_tracks_selectable: number | null;
};

type CohortDTO = {
  id: string;
  programme_id: string;
  code: string;
  name: string;
  status: string;
  registration_open: boolean;
  max_seats: number;
  reserved_seats: number;
  confirmed_seats: number;
  duration_months?: number;
  monthly_fee_paise?: number;
  ppo_stipend_paise?: number;
  indicative_ctc_label?: string;
  slot_duration_minutes?: number;
  reservation_duration_hours?: { Int32?: number; Valid?: boolean } | number | null;
};

type TrackDTO = AdminTrackItem;

export default function AdminSettingsPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [programmes, setProgrammes] = useState<ProgrammeDTO[]>([]);
  const [cohorts, setCohorts] = useState<CohortDTO[]>([]);
  const [tracks, setTracks] = useState<TrackDTO[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useAutoDismiss(success, () => setSuccess(""));

  // Create programme form
  const [newProgCode, setNewProgCode] = useState("");
  const [newProgName, setNewProgName] = useState("");
  const [newProgMaxTracks, setNewProgMaxTracks] = useState("2");

  // Edit programme inline
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [editProgName, setEditProgName] = useState("");
  const [editProgDesc, setEditProgDesc] = useState("");
  const [editProgActive, setEditProgActive] = useState(true);

  // Create cohort form
  const [newCohProgId, setNewCohProgId] = useState("");
  const [newCohCode, setNewCohCode] = useState("");
  const [newCohName, setNewCohName] = useState("");
  const [newCohSeats, setNewCohSeats] = useState("60");
  const [newCohMonths, setNewCohMonths] = useState("6");
  const [newCohMonthlyFee, setNewCohMonthlyFee] = useState("4000");
  const [newCohStipend, setNewCohStipend] = useState("12000");
  const [newCohCtc, setNewCohCtc] = useState("₹3–4 LPA");

  // Edit batch inline
  const [editingCohortId, setEditingCohortId] = useState<string | null>(null);
  const [editCohName, setEditCohName] = useState("");
  const [editCohSeats, setEditCohSeats] = useState("");
  const [editCohMonths, setEditCohMonths] = useState("");
  const [editCohFee, setEditCohFee] = useState("");
  const [editCohStipend, setEditCohStipend] = useState("");
  const [editCohCtc, setEditCohCtc] = useState("");
  const [editCohResHours, setEditCohResHours] = useState("");

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pRes, cRes] = await Promise.all([
        apiFetch<{ programmes: ProgrammeDTO[] }>("/admin/programmes"),
        apiFetch<{ cohorts: CohortDTO[] }>("/admin/cohorts"),
      ]);
      const programmes = pRes.programmes ?? [];
      setProgrammes(programmes);
      if (programmes[0]?.id) {
        setNewCohProgId((prev) => prev || programmes[0].id);
      }
      const loadedCohorts = cRes.cohorts ?? [];
      setCohorts(loadedCohorts);
      if (loadedCohorts[0]) {
        const prev = loadedCohorts[0];
        const nextNum = loadedCohorts.length + 1;
        const yr = new Date().getFullYear();
        setNewCohCode((cur) => cur || `batch-${yr}-0${nextNum}`);
        setNewCohName((cur) => cur || `Batch ${yr} - Intake ${nextNum}`);
        setNewCohSeats(String(prev.max_seats || 60));
        setNewCohMonths(String(prev.duration_months || 6));
        setNewCohMonthlyFee(String(Math.round((prev.monthly_fee_paise ?? 400000) / 100)));
        setNewCohStipend(String(Math.round((prev.ppo_stipend_paise ?? 1200000) / 100)));
        setNewCohCtc(prev.indicative_ctc_label || "₹3–4 LPA");
      }
      const trackResults = await Promise.allSettled(programmes.map((programme) =>
        apiFetch<{ tracks: TrackDTO[] }>(`/admin/tracks?programme_id=${programme.id}`),
      ));
      setTracks(trackResults.flatMap((result) => result.status === "fulfilled" ? result.value.tracks ?? [] : []));
      if (trackResults.some((result) => result.status === "rejected")) {
        setError("Some programme tracks could not be loaded.");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load programme configuration.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadConfig();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadConfig]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-[#0A132A] p-8 text-center">
        <Lock className="mx-auto h-9 w-9 text-rose-400" />
        <h1 className="mt-3 text-xl font-bold text-white">Admin Role Required</h1>
        <p className="mt-1.5 text-sm text-fg-muted">
          Programme, batch, and track configuration is restricted to <code className="text-white">admin</code> users. HR users cannot modify programme configuration.
        </p>
      </div>
    );
  }

  async function handleCreateProgramme(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch("/admin/programmes", {
        method: "POST",
        body: {
          code: newProgCode.trim().toLowerCase(),
          name: newProgName.trim(),
          is_active: true,
          max_tracks_selectable: Number(newProgMaxTracks) || 1,
        },
      });
      setNewProgCode("");
      setNewProgName("");
      setSuccess("Programme created.");
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create programme.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateMaxTracks(prog: ProgrammeDTO, nextMax: number) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/programmes/${prog.id}`, {
        method: "PATCH",
        body: { max_tracks_selectable: nextMax },
      });
      setSuccess(`Updated max_tracks_selectable for ${prog.name} to ${nextMax}.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update programme.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProgrammeEdit(prog: ProgrammeDTO) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/programmes/${prog.id}`, {
        method: "PATCH",
        body: {
          name: editProgName.trim(),
          description: editProgDesc.trim(),
          is_active: editProgActive,
        },
      });
      setEditingProgId(null);
      setSuccess(`Updated programme ${editProgName.trim()}.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update programme.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleCohortRegistration(coh: CohortDTO) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/cohorts/${coh.id}`, {
        method: "PATCH",
        body: {
          registration_open: !coh.registration_open,
          status: !coh.registration_open ? "open" : "closed",
        },
      });
      setSuccess(`Updated batch ${coh.name} registration_open=${!coh.registration_open}.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update batch.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateCohortInterviewConfig(coh: CohortDTO, slotDur: number, resHoursRaw: string) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const body: Record<string, unknown> = { slot_duration_minutes: slotDur };
      if (resHoursRaw.trim() !== "") {
        const parsed = Number(resHoursRaw.trim());
        if (!Number.isInteger(parsed) || parsed <= 0) {
          setError("Reservation duration hours must be a positive integer.");
          setBusy(false);
          return;
        }
        body.reservation_duration_hours = parsed;
      }
      await apiFetch(`/admin/cohorts/${coh.id}`, { method: "PATCH", body });
      setSuccess(`Updated interview/reservation config for ${coh.name}. Existing slots and reservations are preserved.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update batch config.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCohort(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !newCohProgId) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch("/admin/cohorts", {
        method: "POST",
        body: {
          programme_id: newCohProgId,
          code: newCohCode.trim().toLowerCase(),
          name: newCohName.trim(),
          status: "open",
          registration_open: true,
          max_seats: Number(newCohSeats) || 60,
          duration_months: Number(newCohMonths) || 6,
          monthly_fee_paise: Math.round((Number(newCohMonthlyFee) || 0) * 100),
          ppo_stipend_paise: Math.round((Number(newCohStipend) || 0) * 100),
          indicative_ctc_label: newCohCtc.trim(),
        },
      });
      setNewCohCode("");
      setNewCohName("");
      setSuccess("Batch created.");
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create batch.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCohortDetails(coh: CohortDTO) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/cohorts/${coh.id}`, {
        method: "PATCH",
        body: {
          ...(editCohName.trim().length >= 2 ? { name: editCohName.trim() } : {}),
          ...(editCohResHours.trim() && Number(editCohResHours) > 0
            ? { reservation_duration_hours: Number(editCohResHours) }
            : {}),
          max_seats: Number(editCohSeats) || coh.max_seats,
          duration_months: Number(editCohMonths) || coh.duration_months || 6,
          monthly_fee_paise: Math.round((Number(editCohFee) || 0) * 100),
          ppo_stipend_paise: Math.round((Number(editCohStipend) || 0) * 100),
          indicative_ctc_label: editCohCtc.trim(),
        },
      });
      setEditingCohortId(null);
      setSuccess(`Updated details for ${coh.name}.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update batch details.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-[#0A132A] p-8 text-sm text-fg-muted">
        <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" />
        Loading programme configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(error || success) && (
        <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-5 sm:w-full sm:max-w-sm">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-500/50 bg-[#1A0E18]/95 px-4 py-3 text-xs font-medium text-rose-200 shadow-2xl backdrop-blur-md"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setError("")}
                className="text-rose-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/50 bg-[#0A1F1C]/95 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="flex-1">{success}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setSuccess("")}
                className="text-emerald-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Admin Only · Platform &amp; Account Settings
        </span>
        <h1 className="mt-1 text-2xl font-bold text-white">Admin Accounts, Programmes &amp; Batches</h1>
        <p className="mt-1 text-xs text-fg-muted">
          Manage administrator &amp; staff accounts, admission fees per programme, payment window durations, and internship tracks.
        </p>
      </div>

      {/* Programmes */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Programmes ({programmes.length})</h2>
        <div className="space-y-3">
          {programmes.map((p) => {
            const isEditingProg = editingProgId === p.id;
            return (
              <div key={p.id} className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-white">{p.name}</p>
                    <p className="font-mono text-fg-muted">
                      {p.code} · {p.is_active ? "active" : "inactive"} · max_tracks_selectable={p.max_tracks_selectable ?? "unset"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdateMaxTracks(p, n)}
                        className={`rounded-lg border px-2.5 py-1 font-mono ${
                          p.max_tracks_selectable === n
                            ? "border-brand-cyan bg-brand/25 text-white"
                            : "border-white/15 text-fg-muted hover:text-white"
                        }`}
                      >
                        Max {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingProgId(isEditingProg ? null : p.id);
                        setEditProgName(p.name);
                        setEditProgDesc(p.description || "");
                        setEditProgActive(p.is_active);
                      }}
                      className="rounded-lg border border-white/15 px-2.5 py-1 font-mono text-fg-muted hover:text-white"
                    >
                      {isEditingProg ? "Cancel" : "Edit"}
                    </button>
                  </div>
                  <ProgrammePaymentFee programme={p.id} name={p.name} />
                </div>

                {isEditingProg && (
                  <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-4">
                    <input type="text" value={editProgName} onChange={(e) => setEditProgName(e.target.value)} placeholder="Programme Name" className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    <input type="text" value={editProgDesc} onChange={(e) => setEditProgDesc(e.target.value)} placeholder="Description" className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white sm:col-span-2" />
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-fg-muted">
                        <input type="checkbox" checked={editProgActive} onChange={(e) => setEditProgActive(e.target.checked)} />
                        Active
                      </label>
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleSaveProgrammeEdit(p)}>
                        <Save className="h-3.5 w-3.5" /> Save
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateProgramme} className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="code (e.g. pmrg-2027)"
            value={newProgCode}
            onChange={(e) => setNewProgCode(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            placeholder="Programme Name"
            value={newProgName}
            onChange={(e) => setNewProgName(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white sm:col-span-2"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={10}
              value={newProgMaxTracks}
              onChange={(e) => setNewProgMaxTracks(e.target.value)}
              className="w-20 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </form>
      </div>

      {/* Batches */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Batches ({cohorts.length})</h2>
        <div className="space-y-3">
          {cohorts.map((c) => {
            const resHours =
              typeof c.reservation_duration_hours === "number"
                ? c.reservation_duration_hours
                : c.reservation_duration_hours?.Valid
                ? c.reservation_duration_hours.Int32
                : null;
            const isEditing = editingCohortId === c.id;
            return (
              <div key={c.id} className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-white">{c.name}</p>
                    <p className="font-mono text-fg-muted">
                      {c.code} · status={c.status} · seats={c.max_seats} (reserved={c.reserved_seats}, confirmed={c.confirmed_seats}) · {c.duration_months ?? 6}m · fee=₹{Math.round((c.monthly_fee_paise ?? 0) / 100)}/mo · stipend=₹{Math.round((c.ppo_stipend_paise ?? 0) / 100)}/mo · ctc={c.indicative_ctc_label || "—"} · slot={c.slot_duration_minutes ?? 30}m · res={resHours ?? "unset"}h
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[15, 30, 45, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdateCohortInterviewConfig(c, m, resHours ? String(resHours) : "")}
                        className={`rounded-lg border px-2 py-1 font-mono ${
                          (c.slot_duration_minutes ?? 30) === m
                            ? "border-brand-cyan bg-brand/25 text-white"
                            : "border-white/15 text-fg-muted hover:text-white"
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingCohortId(isEditing ? null : c.id);
                        setEditCohName(c.name);
                        setEditCohSeats(String(c.max_seats));
                        setEditCohMonths(String(c.duration_months ?? 6));
                        setEditCohFee(String(Math.round((c.monthly_fee_paise ?? 0) / 100)));
                        setEditCohStipend(String(Math.round((c.ppo_stipend_paise ?? 0) / 100)));
                        setEditCohCtc(c.indicative_ctc_label ?? "");
                        setEditCohResHours(resHours ? String(resHours) : "24");
                      }}
                      className="rounded-lg border border-brand-cyan/40 bg-brand/20 px-2.5 py-1 font-mono text-brand-cyan hover:bg-brand/30"
                    >
                      {isEditing ? "Cancel" : "Edit Details"}
                    </button>
                    <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => handleToggleCohortRegistration(c)}>
                      <Save className="h-3.5 w-3.5" />
                      {c.registration_open ? "Close Registration" : "Open Registration"}
                    </Button>
                  </div>
                </div>

                {isEditing && (
                  <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3 sm:grid-cols-4 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-fg-muted mb-1">Batch Name</label>
                      <input type="text" value={editCohName} onChange={(e) => setEditCohName(e.target.value)} placeholder="Batch Name" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">Max Seats</label>
                      <input type="number" min={1} value={editCohSeats} onChange={(e) => setEditCohSeats(e.target.value)} placeholder="Max seats" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">Duration (Months)</label>
                      <input type="number" min={1} max={24} value={editCohMonths} onChange={(e) => setEditCohMonths(e.target.value)} placeholder="Months" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">Monthly Fee (₹/mo)</label>
                      <input type="number" min={0} value={editCohFee} onChange={(e) => setEditCohFee(e.target.value)} placeholder="Fee ₹/mo" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">PPO Stipend (₹/mo)</label>
                      <input type="number" min={0} value={editCohStipend} onChange={(e) => setEditCohStipend(e.target.value)} placeholder="Stipend ₹/mo" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">CTC Label</label>
                      <input type="text" value={editCohCtc} onChange={(e) => setEditCohCtc(e.target.value)} placeholder="e.g. ₹3–4 LPA" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-fg-muted mb-1">Seat Hold (Hours)</label>
                      <input type="number" min={1} value={editCohResHours} onChange={(e) => setEditCohResHours(e.target.value)} placeholder="24" className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" />
                    </div>
                    <div className="col-span-2 sm:col-span-4 flex justify-end">
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleSaveCohortDetails(c)}>
                        <Save className="h-3.5 w-3.5" /> Save Batch
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateCohort} className="space-y-3 border-t border-white/10 pt-4">
          <p className="text-xs font-semibold text-white">Add New Batch (pre-filled from latest batch — review &amp; edit before saving)</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">Programme</label>
              <select value={newCohProgId} onChange={(e) => setNewCohProgId(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#0F172A] px-3 py-2 text-xs text-white">
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">Batch Code (slug)</label>
              <input type="text" required placeholder="e.g. batch-2027-01" value={newCohCode} onChange={(e) => setNewCohCode(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-fg-muted mb-1">Batch Name</label>
              <input type="text" required placeholder="e.g. Batch 2027 - Intake 1" value={newCohName} onChange={(e) => setNewCohName(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">Max Seats</label>
              <input type="number" min={1} value={newCohSeats} onChange={(e) => setNewCohSeats(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">Duration (Months)</label>
              <input type="number" min={1} max={24} value={newCohMonths} onChange={(e) => setNewCohMonths(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">Monthly Fee (₹/mo)</label>
              <input type="number" min={0} value={newCohMonthlyFee} onChange={(e) => setNewCohMonthlyFee(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">PPO Stipend (₹/mo)</label>
              <input type="number" min={0} value={newCohStipend} onChange={(e) => setNewCohStipend(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-fg-muted mb-1">CTC Label</label>
              <input type="text" placeholder="e.g. ₹3–4 LPA" value={newCohCtc} onChange={(e) => setNewCohCtc(e.target.value)} className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white" />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                <Plus className="h-3.5 w-3.5" /> Add Batch
              </Button>
            </div>
          </div>
        </form>
      </div>

      <AdminPlansPanel onError={setError} onSuccess={setSuccess} />

      <AdminTracksAndFAQs
        programmes={programmes}
        cohorts={cohorts}
        tracks={tracks}
        onRefresh={loadConfig}
        onError={setError}
        onSuccess={setSuccess}
      />

      <AdminUsersPanel onError={setError} onSuccess={setSuccess} />

      <ChangePasswordCard />
    </div>
  );
}
