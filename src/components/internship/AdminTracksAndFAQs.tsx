"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";

export type AdminTrackItem = {
  id: string;
  programme_id: string;
  slug: string;
  badge: string;
  title: string;
  short_title: string;
  tagline: string;
  description: string;
  tools: string[] | string | null;
  capstone_example: string;
  display_order: number;
  is_active: boolean;
};

function parseToolsList(tools: unknown): string[] {
  if (Array.isArray(tools)) return tools.map(String).filter(Boolean);
  if (typeof tools === "string" && tools.trim() !== "") {
    try {
      const parsed = JSON.parse(tools);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      try {
        const decoded = JSON.parse(atob(tools));
        if (Array.isArray(decoded)) return decoded.map(String).filter(Boolean);
      } catch {
        return tools.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
  }
  return [];
}

export type AdminFAQItem = {
  id: string;
  cohort_id: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
};

type Props = {
  programmes: { id: string; name: string }[];
  cohorts: { id: string; name: string }[];
  tracks: AdminTrackItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
  onSuccess: (msg: string) => void;
};

export function AdminTracksAndFAQs({
  programmes,
  cohorts,
  tracks,
  onRefresh,
  onError,
  onSuccess,
}: Props) {
  const [busy, setBusy] = useState(false);

  // Track create state
  const [progId, setProgId] = useState(programmes[0]?.id ?? "");
  const [slug, setSlug] = useState("");
  const [badge, setBadge] = useState("");
  const [title, setTitle] = useState("");
  const [shortTitle, setShortTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [toolsCsv, setToolsCsv] = useState("");
  const [capstone, setCapstone] = useState("");
  const [trackOrder, setTrackOrder] = useState("1");

  // Track inline edit state
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTrackBadge, setEditTrackBadge] = useState("");
  const [editTrackTitle, setEditTrackTitle] = useState("");
  const [editTrackShort, setEditTrackShort] = useState("");
  const [editTrackTagline, setEditTrackTagline] = useState("");
  const [editTrackDesc, setEditTrackDesc] = useState("");
  const [editTrackTools, setEditTrackTools] = useState("");
  const [editTrackCapstone, setEditTrackCapstone] = useState("");
  const [editTrackOrder, setEditTrackOrder] = useState("1");

  // FAQ state
  const [faqs, setFaqs] = useState<AdminFAQItem[]>([]);
  const [faqCohortId, setFaqCohortId] = useState(cohorts[0]?.id ?? "");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [faqOrder, setFaqOrder] = useState("1");

  // FAQ inline edit state
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQ, setEditFaqQ] = useState("");
  const [editFaqA, setEditFaqA] = useState("");
  const [editFaqOrder, setEditFaqOrder] = useState("1");

  useEffect(() => {
    if (!progId && programmes[0]?.id) setProgId(programmes[0].id);
  }, [programmes, progId]);

  useEffect(() => {
    if (!faqCohortId && cohorts[0]?.id) setFaqCohortId(cohorts[0].id);
  }, [cohorts, faqCohortId]);

  const loadFAQs = useCallback(async () => {
    if (!faqCohortId) {
      setFaqs([]);
      return;
    }
    try {
      const res = await apiFetch<{ faqs: AdminFAQItem[] }>(`/admin/faqs?cohort_id=${faqCohortId}`);
      setFaqs(res.faqs ?? []);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to load FAQs.");
    }
  }, [faqCohortId, onError]);

  useEffect(() => {
    void loadFAQs();
  }, [loadFAQs]);

  async function handleCreateTrack(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !progId) return;
    onError("");
    onSuccess("");
    setBusy(true);
    try {
      const tools = toolsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch("/admin/tracks", {
        method: "POST",
        body: {
          programme_id: progId,
          slug: slug.trim().toLowerCase(),
          badge: badge.trim(),
          title: title.trim(),
          short_title: shortTitle.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          tools,
          capstone_example: capstone.trim(),
          display_order: Number(trackOrder) || 1,
          is_active: true,
        },
      });
      setSlug("");
      setBadge("");
      setTitle("");
      setShortTitle("");
      setTagline("");
      setDescription("");
      setToolsCsv("");
      setCapstone("");
      onSuccess("Track created.");
      await onRefresh();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to create track.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleTrack(t: AdminTrackItem) {
    if (busy) return;
    onError("");
    onSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/tracks/${t.id}`, {
        method: "PATCH",
        body: { is_active: !t.is_active },
      });
      onSuccess(`Updated ${t.title} (${!t.is_active ? "active" : "inactive"}).`);
      await onRefresh();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to update track.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTrackEdit(t: AdminTrackItem) {
    if (busy) return;
    onError("");
    onSuccess("");
    setBusy(true);
    try {
      const tools = editTrackTools
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch(`/admin/tracks/${t.id}`, {
        method: "PATCH",
        body: {
          badge: editTrackBadge.trim(),
          title: editTrackTitle.trim(),
          short_title: editTrackShort.trim(),
          tagline: editTrackTagline.trim(),
          description: editTrackDesc.trim(),
          tools,
          capstone_example: editTrackCapstone.trim(),
          display_order: Number(editTrackOrder) || t.display_order,
        },
      });
      setEditingTrackId(null);
      onSuccess(`Updated track ${editTrackTitle.trim()}.`);
      await onRefresh();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to save track.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveFAQEdit(f: AdminFAQItem) {
    if (busy) return;
    onError("");
    onSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/faqs/${f.id}`, {
        method: "PATCH",
        body: {
          question: editFaqQ.trim(),
          answer: editFaqA.trim(),
          display_order: Number(editFaqOrder) || f.display_order,
        },
      });
      setEditingFaqId(null);
      onSuccess("FAQ updated.");
      await loadFAQs();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to update FAQ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateFAQ(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !faqCohortId) return;
    onError("");
    onSuccess("");
    setBusy(true);
    try {
      await apiFetch("/admin/faqs", {
        method: "POST",
        body: {
          cohort_id: faqCohortId,
          question: faqQ.trim(),
          answer: faqA.trim(),
          display_order: Number(faqOrder) || 1,
          is_published: true,
        },
      });
      setFaqQ("");
      setFaqA("");
      onSuccess("FAQ created.");
      await loadFAQs();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to create FAQ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleFAQ(f: AdminFAQItem) {
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/faqs/${f.id}`, {
        method: "PATCH",
        body: { is_published: !f.is_published },
      });
      await loadFAQs();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to update FAQ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteFAQ(id: string) {
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/faqs/${id}`, { method: "DELETE" });
      onSuccess("FAQ deleted.");
      await loadFAQs();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to delete FAQ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Tracks Management */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Tracks ({tracks.length})</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((t) => {
            const isEditing = editingTrackId === t.id;
            return (
              <div key={t.id} className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" value={editTrackBadge} onChange={(e) => setEditTrackBadge(e.target.value)} className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Badge" />
                      <input type="number" min={1} value={editTrackOrder} onChange={(e) => setEditTrackOrder(e.target.value)} className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Order" />
                    </div>
                    <input type="text" value={editTrackTitle} onChange={(e) => setEditTrackTitle(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Track Title" />
                    <input type="text" value={editTrackShort} onChange={(e) => setEditTrackShort(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Short Title" />
                    <input type="text" value={editTrackTagline} onChange={(e) => setEditTrackTagline(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Tagline" />
                    <textarea rows={2} value={editTrackDesc} onChange={(e) => setEditTrackDesc(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Description" />
                    <input type="text" value={editTrackTools} onChange={(e) => setEditTrackTools(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Tools (comma-separated)" />
                    <input type="text" value={editTrackCapstone} onChange={(e) => setEditTrackCapstone(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Sample Capstone" />
                    <div className="flex gap-2">
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleSaveTrackEdit(t)}>
                        <Save className="h-3 w-3" /> Save
                      </Button>
                      <Button type="button" variant="secondary" size="sm" onClick={() => setEditingTrackId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="font-bold text-white">{t.title}</p>
                    <p className="font-mono text-[11px] text-brand-cyan">
                      {t.slug} · order={t.display_order} · {t.is_active ? "active" : "inactive"}
                    </p>
                    {t.tagline && <p className="mt-1 text-fg-muted">{t.tagline}</p>}
                  </div>
                )}

                {!isEditing && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingTrackId(t.id);
                        setEditTrackBadge(t.badge || "");
                        setEditTrackTitle(t.title);
                        setEditTrackShort(t.short_title);
                        setEditTrackTagline(t.tagline || "");
                        setEditTrackDesc(t.description || "");
                        setEditTrackTools(parseToolsList(t.tools).join(", "));
                        setEditTrackCapstone(t.capstone_example || "");
                        setEditTrackOrder(String(t.display_order ?? 1));
                      }}
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-fg-muted hover:text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleTrack(t)}
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-fg-muted hover:text-white"
                    >
                      {t.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateTrack} className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
          <select
            value={progId}
            onChange={(e) => setProgId(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#0F172A] px-3 py-2 text-xs text-white"
          >
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="slug (e.g. cloud-devops)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Badge (e.g. Track 07)"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            placeholder="Track Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            placeholder="Short Title"
            value={shortTitle}
            onChange={(e) => setShortTitle(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Tools (comma-separated: Go, Docker, SQL)"
            value={toolsCsv}
            onChange={(e) => setToolsCsv(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Sample Capstone"
            value={capstone}
            onChange={(e) => setCapstone(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={trackOrder}
              onChange={(e) => setTrackOrder(e.target.value)}
              className="w-20 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
              placeholder="Order"
            />
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-3.5 w-3.5" /> Add Track
            </Button>
          </div>
          <textarea
            rows={2}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white sm:col-span-3"
          />
        </form>
      </div>

      {/* FAQs Management */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Batch FAQs ({faqs.length})</h2>
          <select
            value={faqCohortId}
            onChange={(e) => setFaqCohortId(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#0F172A] px-3 py-2 text-xs text-white"
          >
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          {faqs.map((f) => {
            const isEditingFaq = editingFaqId === f.id;
            return (
              <div key={f.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                {isEditingFaq ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input type="text" value={editFaqQ} onChange={(e) => setEditFaqQ(e.target.value)} className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white sm:col-span-3" placeholder="Question" />
                      <input type="number" min={1} value={editFaqOrder} onChange={(e) => setEditFaqOrder(e.target.value)} className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Order" />
                    </div>
                    <textarea rows={2} value={editFaqA} onChange={(e) => setEditFaqA(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white" placeholder="Answer" />
                    <div className="flex gap-2">
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleSaveFAQEdit(f)}>
                        <Save className="h-3 w-3" /> Save
                      </Button>
                      <Button type="button" variant="secondary" size="sm" onClick={() => setEditingFaqId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="max-w-3xl">
                      <p className="font-bold text-white">{f.question}</p>
                      <p className="mt-1 text-fg-muted">{f.answer}</p>
                      <p className="mt-1 font-mono text-[11px] text-brand-cyan">
                        order={f.display_order} · {f.is_published ? "published" : "draft"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setEditingFaqId(f.id);
                          setEditFaqQ(f.question);
                          setEditFaqA(f.answer);
                          setEditFaqOrder(String(f.display_order ?? 1));
                        }}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-fg-muted hover:text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleToggleFAQ(f)}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-fg-muted hover:text-white"
                      >
                        {f.is_published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteFAQ(f.id)}
                        className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateFAQ} className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Question"
            value={faqQ}
            onChange={(e) => setFaqQ(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white sm:col-span-3"
          />
          <input
            type="number"
            min={1}
            value={faqOrder}
            onChange={(e) => setFaqOrder(e.target.value)}
            placeholder="Order"
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white"
          />
          <textarea
            rows={2}
            required
            placeholder="Answer"
            value={faqA}
            onChange={(e) => setFaqA(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white sm:col-span-3"
          />
          <div className="flex items-end">
            <Button type="submit" size="sm" disabled={busy || !faqCohortId}>
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
