"use client";

import { useState } from "react";
import { CheckCircle2, Clock, CreditCard, IndianRupee, Receipt } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { PaymentCheckoutModal } from "@/components/internship/PaymentCheckoutModal";
import { cn } from "@/lib/utils";

export default function PaymentsPage() {
  const { user, payFirstInstallment, paySecondInstallment } = useAuth();
  const [activeInstallment, setActiveInstallment] = useState<"m1-3" | "m4-6" | null>(null);

  if (!user) return null;

  const stipendMonths = [
    { month: "Month 4", amount: 12000, status: user.pathway === "ppo" ? "Scheduled" : "Pending Month-3" },
    { month: "Month 5", amount: 12000, status: user.pathway === "ppo" ? "Scheduled" : "Pending Month-3" },
    { month: "Month 6", amount: 12000, status: user.pathway === "ppo" ? "Scheduled" : "Pending Month-3" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Fee Schedule &amp; Stipend
        </span>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Payments &amp; Stipend Tracker
        </h1>
        <p className="mt-1 text-sm text-fg-muted">
          Programme Fee: <strong className="text-white">₹4,000/month</strong> paid in two 3-month installments (M1–3 at registration, M4–6 in Month 2).
        </p>
      </div>

      {/* Fee Installments */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {user.installments.map((inst) => {
          const isPaid = inst.status === "paid";
          const isDue = inst.status === "due";
          return (
            <div
              key={inst.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-6",
                isPaid
                  ? "border-emerald-400/30 bg-[#0A132A]"
                  : isDue
                  ? "border-amber-400/40 bg-amber-500/[0.06]"
                  : "border-line bg-[#0A132A]"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase",
                      isPaid
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                        : isDue
                        ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                        : "bg-white/10 text-fg-muted"
                    )}
                  >
                    {isPaid ? "Paid" : isDue ? "Due Now (Month 2)" : "Upcoming"}
                  </span>
                  <span className="font-mono text-2xl font-bold text-white">
                    ₹{inst.amount.toLocaleString("en-IN")}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-white">{inst.label}</h2>
                <p className="mt-1 text-xs text-fg-muted">{inst.monthsCovered}</p>

                {isPaid ? (
                  <div className="mt-4 space-y-1 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-fg-muted">
                    <p className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Paid on {inst.paidDate}
                    </p>
                    <p>Method: {inst.method}</p>
                    <p className="font-mono text-[11px]">Txn ID: {inst.transactionId}</p>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-fg-muted">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-amber-300" />
                      {inst.dueLabel}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-white/10">
                {isPaid ? (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-brand-cyan hover:underline"
                  >
                    <Receipt className="h-4 w-4" /> Print / Save Receipt
                  </button>
                ) : (
                  <Button
                    type="button"
                    size="md"
                    onClick={() => setActiveInstallment(inst.id)}
                    className="w-full"
                  >
                    <CreditCard className="h-4 w-4" />
                    Pay ₹{inst.amount.toLocaleString("en-IN")} Now
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Months 4–6 Stipend Tracker */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">
              Merit Stipend Schedule (Months 4–6)
            </h2>
            <p className="text-xs text-fg-muted">
              ₹12,000/month paid to interns selected for the PPO Pathway after Month-3 review.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
            <IndianRupee className="h-3.5 w-3.5" /> Up to ₹36,000 Total
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stipendMonths.map((s) => (
            <div
              key={s.month}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <p className="font-mono text-xs text-fg-subtle">{s.month}</p>
              <p className="mt-1 font-mono text-xl font-bold text-white">
                ₹{s.amount.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-brand-cyan">{s.status}</p>
            </div>
          ))}
        </div>
      </div>

      <PaymentCheckoutModal
        open={activeInstallment !== null}
        onClose={() => setActiveInstallment(null)}
        title={
          activeInstallment === "m1-3"
            ? "Installment 1 — Months 1 to 3"
            : "Installment 2 — Months 4 to 6"
        }
        subtitle="3 × ₹4,000/month"
        amount={12000}
        studentName={user.fullName}
        studentEmail={user.email}
        onSuccess={(method, txId) => {
          if (activeInstallment === "m1-3") {
            payFirstInstallment(method, txId);
          } else {
            paySecondInstallment(method, txId);
          }
          setActiveInstallment(null);
        }}
      />
    </div>
  );
}
