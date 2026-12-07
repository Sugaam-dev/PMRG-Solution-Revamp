"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type PaymentCheckoutModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  amount: number;
  studentName?: string;
  studentEmail?: string;
  onSuccess: (method: string, transactionId: string) => void;
};

type PayMethod = "upi" | "card" | "netbanking";

export function PaymentCheckoutModal({
  open,
  onClose,
  title,
  subtitle,
  amount,
  studentName = "Student",
  studentEmail = "",
  onSuccess,
}: PaymentCheckoutModalProps) {
  const [method, setMethod] = useState<PayMethod>("upi");
  const [upiId, setUpiId] = useState("student@okicici");
  const [cardNum, setCardNum] = useState("4532 •••• •••• 8891");
  const [cardExp, setCardExp] = useState("09/29");
  const [cardCvv, setCardCvv] = useState("•••");
  const [bank, setBank] = useState("HDFC Bank");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setDone(true);
      const txId = `PAY_PMRG_${Math.floor(100000 + Math.random() * 900000)}`;
      const methodLabel =
        method === "upi" ? `UPI (${upiId})` : method === "card" ? "Card (Visa)" : `NetBanking (${bank})`;
      setTimeout(() => {
        setDone(false);
        onSuccess(methodLabel, txId);
      }, 900);
    }, 1100);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-line-strong/40 bg-[#0A1124] text-fg shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#0F1E42] to-[#0A1124] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                  PMRG Secure Checkout (Frontend Preview)
                </p>
                <h3 className="text-lg font-bold text-white">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-fg-muted hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <motion.div
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/40"
                >
                  <CheckCircle2 className="h-9 w-9" />
                </motion.div>
                <h4 className="mt-4 text-xl font-bold text-white">Payment Successful!</h4>
                <p className="mt-1 text-sm text-fg-muted">
                  ₹{amount.toLocaleString("en-IN")} received. Unlocking your portal...
                </p>
              </div>
            ) : (
              <form onSubmit={handlePay} className="p-6 space-y-5">
                {/* Summary Strip */}
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <div>
                    <p className="text-xs text-fg-subtle">{subtitle}</p>
                    <p className="text-sm font-medium text-white">
                      {studentName} {studentEmail ? `· ${studentEmail}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[10px] uppercase text-fg-subtle">Payable</p>
                    <p className="font-mono text-xl font-bold text-brand-cyan">
                      ₹{amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {/* Method Tabs */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "upi" as const, label: "UPI / QR", icon: Smartphone },
                    { id: "card" as const, label: "Card", icon: CreditCard },
                    { id: "netbanking" as const, label: "NetBanking", icon: Building2 },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = method === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMethod(tab.id)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-xl border py-3 text-xs font-semibold transition-all",
                          active
                            ? "border-brand-cyan bg-brand/20 text-white shadow-sm shadow-brand-cyan/20"
                            : "border-white/10 bg-white/[0.02] text-fg-muted hover:border-white/25"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Method Inputs */}
                {method === "upi" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-fg-muted">
                      Enter UPI ID (GPay, PhonePe, Paytm, BHIM)
                    </label>
                    <input
                      type="text"
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                    />
                  </div>
                )}

                {method === "card" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-fg-muted mb-1">Card Number</label>
                      <input
                        type="text"
                        required
                        value={cardNum}
                        onChange={(e) => setCardNum(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-fg-muted mb-1">Expiry</label>
                        <input
                          type="text"
                          required
                          value={cardExp}
                          onChange={(e) => setCardExp(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-fg-muted mb-1">CVV</label>
                        <input
                          type="password"
                          required
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {method === "netbanking" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-fg-muted">Select Bank</label>
                    <select
                      value={bank}
                      onChange={(e) => setBank(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-4 py-3 text-sm text-white focus:border-brand-cyan focus:outline-none"
                    >
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>State Bank of India (SBI)</option>
                      <option>Axis Bank</option>
                      <option>Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                <Button type="submit" disabled={processing} className="w-full" size="lg">
                  <Lock className="h-4 w-4" />
                  {processing ? "Verifying Payment..." : `Pay ₹${amount.toLocaleString("en-IN")} Now`}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-fg-subtle">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  256-bit encrypted simulated checkout · Backend gateway (Razorpay/Cashfree) plugs in here
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
