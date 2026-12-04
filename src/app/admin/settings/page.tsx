"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Lock, Plus, Save } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { ProgrammePaymentFee } from "@/components/internship/ProgrammePaymentFee";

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
  slot_duration_minutes?: number;
  reservation_duration_hours?: { Int32?: number; Valid?: boolean } | number | null;
};

type TrackDTO = {
  id: string;
  programme_id: string;
  slug: string;
  title: string;
  short_title: string;
  is_active: boolean;
};

export default function AdminSettingsPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [programmes, setProgrammes] = useState<ProgrammeDTO[]>([]);
  const [cohorts, setCohorts] = useState<CohortDTO[]>([]);
  const [tracks, setTracks] = useState<TrackDTO[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  // Create programme form
  const [newProgCode, setNewProgCode] = useState("");
  const [newProgName, setNewProgName] = useState("");
  const [newProgMaxTracks, setNewProgMaxTracks] = useState("2");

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
      setCohorts(cRes.cohorts ?? []);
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
          Programme, cohort, and track configuration is restricted to <code className="text-white">admin</code> users. HR users cannot modify programme configuration.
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
      setSuccess(`Updated cohort ${coh.name} registration_open=${!coh.registration_open}.`);
      await loadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update cohort.");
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
      setError(err instanceof ApiError ? err.message : "Failed to update cohort config.");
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
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Admin Only · Programme Configuration
        </span>
        <h1 className="mt-1 text-2xl font-bold text-white">Programmes, Cohorts &amp; Tracks</h1>
        <p className="mt-1 text-xs text-fg-muted">
          Configure admission fees per programme and payment window duration per cohort.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
        </div>
      )}

      {/* Programmes */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Programmes ({programmes.length})</h2>
        <div className="space-y-3">
          {programmes.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
              <div>
                <p className="font-bold text-white">{p.name}</p>
                <p className="font-mono text-fg-muted">{p.code} · max_tracks_selectable={p.max_tracks_selectable ?? "unset"}</p>
              </div>
              <div className="flex items-center gap-2">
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
              </div>
              <ProgrammePaymentFee programme={p.id} name={p.name} />
            </div>
          ))}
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

      {/* Cohorts */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Cohorts ({cohorts.length})</h2>
        <div className="space-y-3">
          {cohorts.map((c) => {
            const resHours =
              typeof c.reservation_duration_hours === "number"
                ? c.reservation_duration_hours
                : c.reservation_duration_hours?.Valid
                ? c.reservation_duration_hours.Int32
                : null;
            return (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                <div>
                  <p className="font-bold text-white">{c.name}</p>
                  <p className="font-mono text-fg-muted">
                    {c.code} · status={c.status} · seats={c.max_seats} (reserved={c.reserved_seats}, confirmed={c.confirmed_seats}) · slot_duration={c.slot_duration_minutes ?? 30}m · reservation_hours={resHours ?? "unset"}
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
                  <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => handleToggleCohortRegistration(c)}>
                    <Save className="h-3.5 w-3.5" />
                    {c.registration_open ? "Close Registration" : "Open Registration"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tracks */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Configured Tracks ({tracks.length})</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((t) => (
            <div key={t.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
              <p className="font-bold text-white">{t.title}</p>
              <p className="font-mono text-[11px] text-brand-cyan">{t.slug} · {t.is_active ? "active" : "inactive"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
