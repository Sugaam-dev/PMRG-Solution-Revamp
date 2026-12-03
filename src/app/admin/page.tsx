"use client";

import { useEffect, useState } from "react";
import {
  Award,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  IndianRupee,
  MailCheck,
  Plus,
  Search,
  Send,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_EVALUATIONS, TECHNICAL_TRACKS } from "@/lib/internship-data";
import { Button } from "@/components/ui/Button";
import type { EvaluationCategory } from "@/types/internship";
import { cn } from "@/lib/utils";

type AdminStudentRow = {
  id: string;
  name: string;
  email: string;
  college: string;
  track: string;
  slot: string;
  resume: string;
  meetingLink: string;
  interactionDone: boolean;
  mentorName: string;
  capstoneTitle: string;
  attendance: number;
  evaluations: EvaluationCategory[];
  pathway: "pending-review" | "ppo" | "improvement";
  ppoStatus: "evaluating" | "shortlisted" | "offered";
  installment1Status: "paid" | "due";
  installment2Status: "upcoming" | "due" | "paid";
  stipendPaidMonths: number; // 0..3
  isActiveUser?: boolean;
};

const INITIAL_SAMPLE_STUDENTS: AdminStudentRow[] = [
  {
    id: "PMRG-2026-0412",
    name: "Sneha Kulkarni",
    email: "sneha.k@coep.ac.in",
    college: "COEP Technological University, Pune",
    track: "AI & ML",
    slot: "Mon 08 Dec · 11:30 AM – 12:30 PM",
    resume: "Sneha_Kulkarni_Resume.pdf",
    meetingLink: "https://meet.google.com/pmrg-aiml-104",
    interactionDone: true,
    mentorName: "Debaabrata Ghosh",
    capstoneTitle: "Telecom Churn Predictor",
    attendance: 94,
    evaluations: DEFAULT_EVALUATIONS,
    pathway: "ppo",
    ppoStatus: "shortlisted",
    installment1Status: "paid",
    installment2Status: "paid",
    stipendPaidMonths: 1,
  },
  {
    id: "PMRG-2026-0415",
    name: "Rohan Verma",
    email: "rohan.v@nitk.edu.in",
    college: "NIT Surathkal",
    track: "Backend / Analytics",
    slot: "Wed 10 Dec · 04:00 PM – 05:00 PM",
    resume: "Rohan_Verma_CV.pdf",
    meetingLink: "",
    interactionDone: false,
    mentorName: "Assigned after Interaction",
    capstoneTitle: "Assigned in Month 2",
    attendance: 88,
    evaluations: DEFAULT_EVALUATIONS.map((e) => ({ ...e, score: Math.round(e.weight * 0.72) })),
    pathway: "pending-review",
    ppoStatus: "evaluating",
    installment1Status: "due",
    installment2Status: "upcoming",
    stipendPaidMonths: 0,
  },
];

type InspectorTab = "interaction" | "progress" | "payments";

export default function AdminStudentsPage() {
  const { user, adminConfig, updateProfile, markInteractionCompleted } = useAuth();
  const [sampleList, setSampleList] = useState<AdminStudentRow[]>(INITIAL_SAMPLE_STUDENTS);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<InspectorTab>("interaction");
  const [toast, setToast] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add Student Modal state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCollege, setNewCollege] = useState("");
  const [newTrack, setNewTrack] = useState(adminConfig.tracks[0]?.shortTitle || "AI & ML");

  const activeUserTrack =
    adminConfig.tracks.find((t) => t.id === user?.track)?.shortTitle ||
    TECHNICAL_TRACKS.find((t) => t.id === user?.track)?.shortTitle ||
    "AI & ML";

  const activeUserRow: AdminStudentRow | null = user
    ? {
        id: user.internId,
        name: user.fullName,
        email: user.email,
        college: user.college,
        track: activeUserTrack,
        slot: user.bookedSlot
          ? `${user.bookedSlot.dayLabel.slice(0, 3)} ${user.bookedSlot.dateLabel.replace(" 2026", "")} · ${user.bookedSlot.timeRange}`
          : "Not booked",
        resume: user.resumeName || "Resume_Uploaded.pdf",
        meetingLink: user.meetingLink || "",
        interactionDone: user.interactionStatus === "completed",
        mentorName: user.mentorName,
        capstoneTitle: user.capstoneTitle,
        attendance: user.attendancePercent,
        evaluations: user.evaluations,
        pathway: user.pathway,
        ppoStatus: user.ppoStatus,
        installment1Status:
          user.installments.find((i) => i.id === "m1-3")?.status === "paid" ? "paid" : "due",
        installment2Status:
          user.installments.find((i) => i.id === "m4-6")?.status || "upcoming",
        stipendPaidMonths: user.pathway === "ppo" ? 1 : 0,
        isActiveUser: true,
      }
    : null;

  const allStudents: AdminStudentRow[] = [
    ...(activeUserRow ? [activeUserRow] : []),
    ...sampleList,
  ];

  const filtered = allStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.college.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase())
  );

  const selected =
    allStudents.find((s) => s.id === selectedId) || allStudents[0] || null;

  // Editable form state synced to whichever student is selected
  const [meetingInput, setMeetingInput] = useState("");
  const [mentorInput, setMentorInput] = useState("");
  const [capstoneInput, setCapstoneInput] = useState("");
  const [attendanceInput, setAttendanceInput] = useState(90);
  const [pathwayInput, setPathwayInput] = useState<"pending-review" | "ppo" | "improvement">(
    "pending-review"
  );
  const [ppoStatusInput, setPpoStatusInput] = useState<"evaluating" | "shortlisted" | "offered">(
    "evaluating"
  );
  const [evalScores, setEvalScores] = useState<EvaluationCategory[]>(DEFAULT_EVALUATIONS);

  useEffect(() => {
    if (!selected) return;
    setMeetingInput(selected.meetingLink || "");
    setMentorInput(selected.mentorName);
    setCapstoneInput(selected.capstoneTitle);
    setAttendanceInput(selected.attendance);
    setPathwayInput(selected.pathway);
    setPpoStatusInput(selected.ppoStatus);
    setEvalScores(selected.evaluations);
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const allOpenSlots = adminConfig.customDays.flatMap((d) =>
    d.slots.filter((s) => !s.isBookedByOther && !adminConfig.blockedSlotIds.includes(s.id))
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;

    if (selected.isActiveUser && user) {
      updateProfile({
        meetingLink: meetingInput.trim(),
        meetingEmailSent: !!meetingInput.trim(),
        mentorName: mentorInput.trim(),
        capstoneTitle: capstoneInput.trim(),
        attendancePercent: Number(attendanceInput),
        pathway: pathwayInput,
        ppoStatus: ppoStatusInput,
        evaluations: evalScores,
      });
      notify(`Saved & synced updates for ${user.fullName} to Student Portal!`);
    } else {
      setSampleList((prev) =>
        prev.map((row) =>
          row.id === selected.id
            ? {
                ...row,
                meetingLink: meetingInput.trim(),
                mentorName: mentorInput.trim(),
                capstoneTitle: capstoneInput.trim(),
                attendance: Number(attendanceInput),
                pathway: pathwayInput,
                ppoStatus: ppoStatusInput,
                evaluations: evalScores,
              }
            : row
        )
      );
      notify(`Saved updates for ${selected.name}.`);
    }
  }

  function handleAddStudentManually(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    const id = `PMRG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: AdminStudentRow = {
      id,
      name: newName.trim(),
      email: newEmail.trim(),
      college: newCollege.trim() || "Open Cohort",
      track: newTrack,
      slot: "To be scheduled",
      resume: "Manual_Entry_CV.pdf",
      meetingLink: "",
      interactionDone: false,
      mentorName: "Assigned after Interaction",
      capstoneTitle: "Assigned in Month 2",
      attendance: 100,
      evaluations: DEFAULT_EVALUATIONS.map((ev) => ({
        ...ev,
        score: Math.round(ev.weight * 0.72),
      })),
      pathway: "pending-review",
      ppoStatus: "evaluating",
      installment1Status: "due",
      installment2Status: "upcoming",
      stipendPaidMonths: 0,
    };
    setSampleList((prev) => [created, ...prev]);
    setSelectedId(id);
    setAddModalOpen(false);
    setNewName("");
    setNewEmail("");
    setNewCollege("");
    notify(`Added student ${created.name} (${created.id}).`);
  }

  function handleTriggerInstallment2() {
    if (!selected) return;
    if (selected.isActiveUser && user) {
      updateProfile({
        currentMonth: Math.max(user.currentMonth, 2),
        installments: user.installments.map((inst) =>
          inst.id === "m4-6"
            ? { ...inst, status: "due", dueLabel: "Due Now (Month 2)" }
            : inst
        ),
      });
    } else {
      setSampleList((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, installment2Status: "due" } : r))
      );
    }
    notify(`Installment 2 (₹${(adminConfig.monthlyFee * 3).toLocaleString("en-IN")}) marked Due Now.`);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-[#0A132A] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Admin Operations
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Student Management
          </h1>
          <p className="mt-1 text-xs text-fg-muted">
            Select a student on the left, then manage their Meeting, Rubric Scores, or Payments in clean tabs.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pl-10 pr-3 text-xs text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <Button type="button" size="sm" onClick={() => setAddModalOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add Student
          </Button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300">
          <MailCheck className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Main Split: Student List + Tabbed Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Student Selector List */}
        <div className="xl:col-span-4 space-y-3">
          {filtered.map((s) => {
            const active = selected?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-all",
                  active
                    ? "border-brand-cyan bg-brand/15 shadow-md"
                    : "border-line bg-[#0A132A] hover:border-white/25"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-white">{s.name}</p>
                      {s.isActiveUser && (
                        <span className="rounded-full bg-brand-cyan/20 border border-brand-cyan/40 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-brand-cyan">
                          Live
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-fg-muted">{s.college}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-brand-light">
                    {s.track}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-fg-subtle">
                  <span className="truncate">{s.id}</span>
                  <span className={s.meetingLink ? "text-emerald-300" : "text-amber-300"}>
                    {s.meetingLink ? "Meeting Linked ✓" : "Needs Link"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Tabbed Inspector */}
        <div className="xl:col-span-8">
          {selected && (
            <form
              onSubmit={handleSaveStudent}
              className="rounded-2xl border border-line-strong/30 bg-[#0A132A] p-6 space-y-5"
            >
              {/* Student Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase text-brand-cyan">{selected.id}</p>
                  <h2 className="text-xl font-bold text-white">{selected.name}</h2>
                  <p className="text-xs text-fg-muted">
                    {selected.email} · {selected.college}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs text-white">
                  <FileText className="h-3.5 w-3.5 text-brand-cyan" />
                  {selected.resume}
                </span>
              </div>

              {/* 3 Clean Inspector Tabs */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {(
                  [
                    { id: "interaction", label: "1. Interaction & Meeting", icon: Video },
                    { id: "progress", label: "2. Progress & Rubric", icon: Award },
                    { id: "payments", label: "3. Fees & Stipend", icon: IndianRupee },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[11px] font-bold transition-all sm:text-xs",
                        active ? "bg-brand text-white shadow" : "text-fg-muted hover:text-white"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: INTERACTION & MEETING */}
              {activeTab === "interaction" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-mono text-[10px] uppercase text-fg-subtle">
                      Booked 1-Hour Slot
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">{selected.slot}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                      1-Hour Meeting Link (Google Meet / Zoom / Teams)
                    </label>
                    <input
                      type="url"
                      value={meetingInput}
                      onChange={(e) => setMeetingInput(e.target.value)}
                      placeholder="https://meet.google.com/xxx-yyyy-zzz"
                      className="w-full rounded-xl border border-white/15 bg-[#060C1C] px-4 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-fg-subtle">
                      Shown immediately in the student&apos;s /dashboard notification card.
                    </p>
                  </div>

                  {selected.isActiveUser && allOpenSlots.length > 0 && (
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-fg-muted mb-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-brand-cyan" />
                        Reschedule Slot
                      </label>
                      <select
                        value={user?.bookedSlot?.id || ""}
                        onChange={(e) => {
                          const found = allOpenSlots.find((sl) => sl.id === e.target.value);
                          if (found) {
                            updateProfile({ bookedSlot: found });
                            notify(`Rescheduled to ${found.dayLabel}, ${found.timeRange}.`);
                          }
                        }}
                        className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="">-- Keep current slot --</option>
                        {allOpenSlots.map((sl) => (
                          <option key={sl.id} value={sl.id}>
                            {sl.dayLabel} ({sl.dateLabel}) · {sl.timeRange}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selected.isActiveUser && !selected.interactionDone && (
                    <button
                      type="button"
                      onClick={() => {
                        markInteractionCompleted();
                        notify("Interaction approved! Student can now pay Installment 1.");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Interaction Completed &amp; Unlock Payment
                    </button>
                  )}
                </div>
              )}

              {/* TAB 2: PROGRESS & RUBRIC */}
              {activeTab === "progress" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-fg-muted mb-1">
                        Assigned Mentor
                      </label>
                      <input
                        type="text"
                        value={mentorInput}
                        onChange={(e) => setMentorInput(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fg-muted mb-1">
                        Attendance (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={attendanceInput}
                        onChange={(e) => setAttendanceInput(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-fg-muted mb-1">
                        Capstone Project Title
                      </label>
                      <input
                        type="text"
                        value={capstoneInput}
                        onChange={(e) => setCapstoneInput(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fg-muted mb-1">
                        Months 4–6 Pathway
                      </label>
                      <select
                        value={pathwayInput}
                        onChange={(e) =>
                          setPathwayInput(
                            e.target.value as "pending-review" | "ppo" | "improvement"
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="pending-review">Pending Month-3 Review</option>
                        <option value="ppo">PPO Pathway (₹{adminConfig.ppoStipend}/mo)</option>
                        <option value="improvement">Improvement Pathway (OJT)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fg-muted mb-1">
                        PPO Offer &amp; Certificate
                      </label>
                      <select
                        value={ppoStatusInput}
                        onChange={(e) =>
                          setPpoStatusInput(
                            e.target.value as "evaluating" | "shortlisted" | "offered"
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="evaluating">Evaluating</option>
                        <option value="shortlisted">PPO Shortlisted</option>
                        <option value="offered">Full-Time Offer + Certificate Issued</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-white">Month-3 Rubric Scores</p>
                      <span className="font-mono text-xs font-bold text-brand-cyan">
                        Total: {evalScores.reduce((s, e) => s + e.score, 0)} / 100
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {evalScores.map((cat, idx) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0A132A] px-3 py-2"
                        >
                          <span className="truncate text-[11px] text-fg-muted">{cat.label}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min={0}
                              max={cat.weight}
                              value={cat.score}
                              onChange={(e) => {
                                const val = Math.min(
                                  cat.weight,
                                  Math.max(0, Number(e.target.value))
                                );
                                setEvalScores((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, score: val } : item
                                  )
                                );
                              }}
                              className="w-12 rounded bg-[#0F1B38] px-1.5 py-0.5 text-right font-mono text-xs font-bold text-white focus:outline-none"
                            />
                            <span className="font-mono text-[10px] text-fg-subtle">
                              /{cat.weight}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: FEES & STIPEND */}
              {activeTab === "payments" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="font-mono text-[10px] uppercase text-fg-subtle">
                        Installment 1 (M1–3)
                      </p>
                      <p className="mt-1 text-lg font-bold text-white">
                        ₹{(adminConfig.monthlyFee * 3).toLocaleString("en-IN")}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-brand-cyan">
                        Status: {selected.installment1Status.toUpperCase()}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="font-mono text-[10px] uppercase text-fg-subtle">
                        Installment 2 (M4–6)
                      </p>
                      <p className="mt-1 text-lg font-bold text-white">
                        ₹{(adminConfig.monthlyFee * 3).toLocaleString("en-IN")}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-amber-300">
                        Status: {selected.installment2Status.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTriggerInstallment2}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                  >
                    <CreditCard className="h-4 w-4" />
                    Trigger Installment 2 Due Now
                  </button>
                </div>
              )}

              <div className="border-t border-white/10 pt-4">
                <Button type="submit" size="lg" className="w-full">
                  <Send className="h-4 w-4" />
                  Save Changes &amp; Notify Student
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Add Student Manually Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line-strong/40 bg-[#0A132A] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold text-white">Add Student Manually</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-fg-muted hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddStudentManually} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-fg-muted mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-fg-muted mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-fg-muted mb-1">
                  College / University
                </label>
                <input
                  type="text"
                  value={newCollege}
                  onChange={(e) => setNewCollege(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-fg-muted mb-1">Track</label>
                <select
                  value={newTrack}
                  onChange={(e) => setNewTrack(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-sm text-white focus:outline-none"
                >
                  {adminConfig.tracks.map((t) => (
                    <option key={t.id} value={t.shortTitle}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" size="lg" className="w-full">
                <Plus className="h-4 w-4" /> Create Student Record
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
