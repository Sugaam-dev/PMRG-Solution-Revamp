import { expect, test, type BrowserContext } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { loginViaUI, registerVerifyAndSubmitCandidate } from "./internship-helpers";

const origin = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";
test.use({ actionTimeout: 15_000 });

async function post(context: BrowserContext, path: string, data: unknown, expected = 200) {
  const csrf = (await context.cookies()).find((cookie) => cookie.name === "pmrg_csrf")?.value || "";
  const response = await context.request.post(`${origin}/api/v1${path}`, {
    headers: { "X-CSRF-Token": csrf, Origin: origin }, data,
  });
  expect(response.status(), `${path}: ${await response.text()}`).toBe(expected);
  return response.json();
}

test("A4 synthetic fee activation, refused duplicate checkout, verified receipt and governed refund", async ({ browser }) => {
  test.setTimeout(120_000);
  const token = process.env.PLAYWRIGHT_PAYMENT_MOCK_CONTROL;
  test.skip(!token, "Start the isolated mock provider and supply the synthetic browser harness token.");
  const suffix = Date.now().toString(36);
  const candidateName = `A4 Candidate ${suffix}`;
  const admin = await browser.newContext({ baseURL: origin });
  const staff = await browser.newContext({ baseURL: origin });
  let candidate: BrowserContext | undefined;
  try {
    const adminPage = await admin.newPage();
    await loginViaUI(adminPage, "admin.local@pmrg.test", "LocalDevAdmin!2026", "123456");
    await expect(adminPage).toHaveURL(/\/admin/);
    const programme = await post(admin, "/admin/programmes", {
      code: `e2e-a4-${suffix}`, name: `A4 Payments ${suffix}`, is_active: true, max_tracks_selectable: 1,
    }, 201);
    const cohort = await post(admin, "/admin/cohorts", {
      programme_id: programme.id, code: `cohort-a4-${suffix}`, name: `A4 Cohort ${suffix}`,
      status: "open", registration_open: true, max_seats: 3, reservation_duration_hours: 24,
    }, 201);
    await post(admin, "/admin/tracks", {
      programme_id: programme.id, slug: `go-a4-${suffix}`, title: "Go Backend", short_title: "Go", is_active: true,
    }, 201);
    candidate = await registerVerifyAndSubmitCandidate(browser, `a4.${suffix}@pmrg.test`, candidateName, programme.id);
    const candidatePage = await candidate.newPage();
    const reg = await candidate.request.get(`${origin}/api/v1/student/registration`).then((r) => r.json());
    const enrollment = reg.applications[0].id as string;

    const interviewer = await staff.newPage();
    await loginViaUI(interviewer, "interviewer.local@pmrg.test", "LocalDevInterviewer!2026", "123456");
    await expect(interviewer).toHaveURL(/\/interviewer/);
    const interviewerSession = await staff.request.get(`${origin}/api/v1/auth/me`).then((r) => r.json());
    const schedules = await admin.request.get(`${origin}/api/v1/admin/interviews/slots`).then((r) => r.json());
    const latest = (schedules.slots ?? []).reduce(
      (max: number, slot: { starts_at: string }) => Math.max(max, Date.parse(slot.starts_at) || 0),
      Date.now(),
    );
    const start = new Date(latest + 48 * 3600_000);
    const day = await post(admin, "/admin/interviews/days", {
      cohort_id: cohort.id, interview_date: start.toISOString().slice(0, 10), day_label: "A4 test day", is_active: true,
    }, 201);
    const created = await post(admin, "/admin/interviews/slots", {
      day_id: day.day.id, starts_at: start.toISOString(), interviewer_user_id: interviewerSession.user.id,
    }, 201);
    const assigned = await post(admin, "/admin/bookings/assign", { enrollment_id: enrollment, slot_id: created.slot.id }, 201);
    await post(staff, `/staff/interviews/${assigned.booking.id}/complete`, {});
    await post(staff, `/staff/interviews/${assigned.booking.id}/evaluation`, {
      score: 90, remarks: "Synthetic payment workflow fixture", recommendation: "recommend_select",
    }, 201);
    await post(admin, `/admin/enrollments/${enrollment}/decision`, { decision: "selected" });

    await candidatePage.goto("/payments");
    await expect(candidatePage.getByText(/programme fee unconfigured/i)).toBeVisible();
    await expect(candidatePage.getByRole("button", { name: "Proceed to payment" })).toHaveCount(0);
    const paymentPath = `${origin}/api/v1/student/payments/${enrollment}`;
    const unavailable = await candidate.request.get(paymentPath).then((r) => r.json());
    expect(unavailable.obligation).toBeUndefined();

    await adminPage.goto("/admin/settings");
    const programmeSection = adminPage.locator("div.rounded-xl").filter({
      has: adminPage.getByText(programme.name, { exact: true }), hasText: "Save admission fee",
    }).last();
    await programmeSection.getByLabel("Admission fee in INR").fill("125.09");
    adminPage.once("dialog", (dialog) => dialog.accept());
    await programmeSection.getByRole("button", { name: "Save admission fee" }).click();
    await expect(programmeSection.getByText("Admission fee version saved.")).toBeVisible();

    await adminPage.goto("/admin/payments");
    await adminPage.getByLabel("Candidate name or enrolment ID").fill(candidateName);
    await adminPage.getByRole("button", { name: "Apply filters" }).click();
    await adminPage.getByRole("button", { name: `View payment for ${candidateName}` }).click();
    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Activate payment window" }).click();
    await expect(adminPage.getByText("Payment window activated.")).toBeVisible();

    await candidatePage.reload();
    await expect(candidatePage.getByText("₹125.09", { exact: true })).toBeVisible();
    await expect(candidatePage.getByText("Payment deadline", { exact: true })).toBeVisible();
    await candidatePage.getByRole("button", { name: "Proceed to payment" }).click();
    await candidatePage.getByRole("button", { name: "Confirm and open checkout" }).click();
    await candidatePage.getByLabel("Test control token").fill(token!);
    await candidatePage.getByRole("button", { name: "Run local checkout" }).click();
    await expect(candidatePage.getByText("Admission payment complete", { exact: true })).toBeVisible();
    await expect(candidatePage.getByText("confirmed", { exact: true })).toBeVisible();

    const downloadEvent = candidatePage.waitForEvent("download");
    await candidatePage.getByRole("link", { name: "Download PDF receipt" }).click();
    const receipt = await downloadEvent;
    expect(receipt.suggestedFilename()).toMatch(/^payment-receipt-.*\.pdf$/);
    const receiptPath = test.info().outputPath("synthetic-payment-receipt.pdf");
    await receipt.saveAs(receiptPath);
    expect((await readFile(receiptPath)).subarray(0, 5).toString()).toBe("%PDF-");
    await candidatePage.reload();
    await expect(candidatePage.getByRole("link", { name: "Download PDF receipt" })).toBeVisible();
    const after = await candidate.request.get(paymentPath).then((r) => r.json());
    expect(after.obligation.amount_paise).toBe(12509);
    expect(after.obligation.admission_paid_at).toBeTruthy();
    await post(candidate, `/student/payments/${enrollment}/checkout`, {}, 409);
    await candidatePage.goto("/dashboard");
    await expect(candidatePage.getByText("Admission payment complete", { exact: true })).toBeVisible();

    await adminPage.goto(`/admin/payments?enrollment=${enrollment}`);
    await expect(adminPage.getByRole("link", { name: "Download PDF receipt" })).toBeVisible();
    await adminPage.getByRole("combobox", { name: "Verified payment" }).selectOption(after.attempts[0].id);
    await adminPage.getByLabel("Reason for request").fill("Synthetic local refund test");
    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Request refund", exact: true }).click();
    await expect(adminPage.getByText("Refund request recorded.")).toBeVisible();
    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Approve synthetic refund" }).click();
    adminPage.once("dialog", (dialog) => dialog.accept());
    await adminPage.getByRole("button", { name: "Execute synthetic refund" }).click();
    await adminPage.getByLabel("Test control token").fill(token!);
    await adminPage.getByRole("button", { name: "Simulate refund success" }).click();
    await expect(adminPage.getByText("₹125.09 · verified", { exact: true })).toBeVisible();
    await expect(adminPage.getByText("confirmed", { exact: true })).toBeVisible();
    await adminPage.getByRole("heading", { name: "Candidate payment" }).locator("..")
      .screenshot({ path: test.info().outputPath("admin-verified-refund.png") });
    await candidatePage.setViewportSize({ width: 390, height: 844 });
    await candidatePage.goto("/payments");
    await expect(candidatePage.getByText("₹125.09 · verified", { exact: true })).toBeVisible();
    await expect(candidatePage.getByRole("link", { name: "Download PDF receipt" })).toBeVisible();
    await candidatePage.locator("article").filter({ hasText: programme.name })
      .screenshot({ path: test.info().outputPath("candidate-payment-mobile.png") });
    await candidatePage.goto("/admin/payments");
    await expect(candidatePage.getByRole("heading", { name: "Admin or HR Access Required" })).toBeVisible();
  } finally {
    await candidate?.close();
    await admin.close();
    await staff.close();
  }
});
