import { expect, test } from "@playwright/test";
import { loginViaUI, registerVerifyAndSubmitCandidate } from "./internship-helpers";

const ARTIFACT_DIR =
  process.env.E2E_SCREENSHOT_DIR ||
  "C:/Users/hp/.gemini/antigravity/brain/0b59bdd0-f089-4eef-a224-9c0db5716763";

test.describe("PMRG Internship Sprint A3 Full-Stack E2E", () => {
  test("corporate website pages remain publicly accessible", async ({ page }) => {
    for (const route of ["/", "/solutions", "/platforms", "/industries", "/company/about", "/contact"]) {
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(resp?.status()).toBe(200);
      await expect(page.locator("body")).not.toContainText("Sign in to view your portal");
      await expect(page.locator("header a[href='/']").first()).toBeVisible();
      await expect(page.locator("footer a[href='/contact']").first()).toBeVisible();
    }
  });

  test("end-to-end interview scheduling, rescheduling, evaluation, final selection, seat reservation & RBAC", async ({
    browser,
    request,
  }) => {
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const cand1Email = `a3.cand1.${suffix}@pmrg.test`;
    const cand2Email = `a3.cand2.${suffix}@pmrg.test`;

    // 1. Seed programme, cohort (max_seats=5), and track via Admin API
    const adminLogin = await request.post("/api/v1/auth/login", {
      data: { email: "admin.local@pmrg.test", password: "LocalDevAdmin!2026" },
    });
    expect(adminLogin.status()).toBe(200);
    const st1 = await request.storageState();
    const csrf1 = st1.cookies.find((c) => c.name === "pmrg_csrf")?.value || "";

    // CSRF negative check: mutating request without X-CSRF-Token must return 403
    const noCsrfResp = await request.post("/api/v1/admin/programmes", {
      headers: { Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { code: "bad", name: "Bad", is_active: true, max_tracks_selectable: 1 },
    });
    expect(noCsrfResp.status()).toBe(403);

    const enroll = await request.post("/api/v1/auth/mfa/enroll", {
      headers: { "X-CSRF-Token": csrf1, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { friendly_name: "totp" },
    });
    const { factor_id } = await enroll.json();
    await request.post("/api/v1/auth/mfa/verify", {
      headers: { "X-CSRF-Token": csrf1, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { factor_id, code: "123456" },
    });
    const st2 = await request.storageState();
    const csrf2 = st2.cookies.find((c) => c.name === "pmrg_csrf")?.value || "";
    const hdr = { "X-CSRF-Token": csrf2, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" };

    const progResp = await request.post("/api/v1/admin/programmes", {
      headers: hdr,
      data: { code: `a3-prog-${suffix}`, name: `A3 Programme ${suffix}`, is_active: true, max_tracks_selectable: 2 },
    });
    expect(progResp.status()).toBe(201);
    const prog = await progResp.json();

    const cohResp = await request.post("/api/v1/admin/cohorts", {
      headers: hdr,
      data: {
        programme_id: prog.id,
        code: `a3-coh-${suffix}`,
        name: `A3 Cohort ${suffix}`,
        status: "open",
        registration_open: true,
        max_seats: 5,
        slot_duration_minutes: 30,
        reservation_duration_hours: 48,
      },
    });
    expect(cohResp.status()).toBe(201);
    const cohort = await cohResp.json();

    const trResp = await request.post("/api/v1/admin/tracks", {
      headers: hdr,
      data: {
        programme_id: prog.id,
        slug: `a3-go-${suffix}`,
        title: `Go Backend ${suffix}`,
        short_title: "Go Backend",
        is_active: true,
      },
    });
    expect(trResp.status()).toBe(201);
    const track = await trResp.json();

    // 2. Separate browser contexts for Cand1 & Cand2
    const cand1Ctx = await registerVerifyAndSubmitCandidate(browser, cand1Email, `A3 Cand One ${suffix}`, prog.id);
    const cand2Ctx = await registerVerifyAndSubmitCandidate(browser, cand2Email, `A3 Cand Two ${suffix}`, prog.id);
    void track;
    const cand1Page = await cand1Ctx.newPage();
    const cand2Page = await cand2Ctx.newPage();

    // 3. Admin browser context: create interview day + 3 slots assigned to Local Dev Interviewer
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await loginViaUI(adminPage, "admin.local@pmrg.test", "LocalDevAdmin!2026", "123456");
    await expect(adminPage).toHaveURL(/\/admin/);

    const existingSlots = await request.get("/api/v1/admin/interviews/slots").then((response) => response.json());
    const latest = (existingSlots.slots ?? []).reduce(
      (max: number, slot: { starts_at: string }) => Math.max(max, Date.parse(slot.starts_at) || 0),
      Date.now(),
    );
    const interviewDay = new Date(latest + 72 * 3600_000);
    await adminPage.goto("/admin/slots", { waitUntil: "domcontentloaded" });
    await adminPage.getByLabel("Filter by cohort").selectOption(cohort.id);
    const localPart = (n: number) => String(n).padStart(2, "0");
    const localDay = `${interviewDay.getFullYear()}-${localPart(interviewDay.getMonth() + 1)}-${localPart(interviewDay.getDate())}`;
    await adminPage.getByLabel("Interview Date").fill(localDay);
    await adminPage.getByLabel("Day Label").fill(`Day A3 ${suffix}`);
    await adminPage.getByRole("button", { name: /add day/i }).click();
    await expect(adminPage.getByText(/Interview day .* saved/i)).toBeVisible();

    const staffSelect = adminPage.getByLabel(/Interviewer \(Optional\)/i);
    const interviewerOption = await staffSelect.locator("option", { hasText: "Local Dev Interviewer" }).getAttribute("value");
    for (let i = 0; i < 3; i++) {
      const localVal = `${localDay}T${localPart(10 + i)}:00`;
      await adminPage.getByLabel(/Start Time/i).fill(localVal);
      if (interviewerOption) {
        await staffSelect.selectOption(interviewerOption);
      }
      await adminPage.getByLabel(/^Meeting Link \(Optional/i).fill(`https://meet.google.com/pmrg-e2e-${i}`);
      await adminPage.getByRole("button", { name: /create slot/i }).click();
      await expect(adminPage.getByText(/Interview slot created/i)).toBeVisible();
    }
    await adminPage.screenshot({ path: `${ARTIFACT_DIR}/e2e_a3_admin_slots.png`, fullPage: false });

    // 4. Scenario A — Cand1 self-books first open slot, reloads, verifies persistence & no reschedule controls
    await cand1Page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(cand1Page.getByRole("button", { name: /book interview slot/i }).first()).toBeVisible();
    await cand1Page.getByRole("button", { name: /book interview slot/i }).first().click();
    await expect(cand1Page.getByText(/Interview slot booked and confirmed/i)).toBeVisible();
    await expect(cand1Page.getByRole("link", { name: /join online interview/i })).toBeVisible();
    await cand1Page.reload({ waitUntil: "domcontentloaded" });
    await expect(cand1Page.getByText(/Confirmed Interview/i)).toBeVisible();
    await expect(cand1Page.getByRole("button", { name: /reschedule/i })).toHaveCount(0);

    // 5. Scenario B — Admin assigns slot to Cand2
    await adminPage.reload({ waitUntil: "domcontentloaded" });
    await adminPage.getByLabel("Filter by cohort").selectOption(cohort.id);
    const assignCandSelect = adminPage.getByLabel("Submitted Candidate");
    const cand2Opt = await assignCandSelect.locator("option", { hasText: `A3 Cand Two ${suffix}` }).getAttribute("value");
    expect(cand2Opt).toBeTruthy();
    await assignCandSelect.selectOption(cand2Opt!);
    const assignSlotSelect = adminPage.getByLabel("Available Open Slot");
    const firstOpenOpt = await assignSlotSelect.locator("option").nth(1).getAttribute("value");
    await assignSlotSelect.selectOption(firstOpenOpt!);
    await adminPage.getByRole("button", { name: /assign interview slot/i }).click();
    await expect(adminPage.getByText(/Interview slot assigned to candidate/i)).toBeVisible();

    // 6. Scenario C — Admin reschedules Cand2 to remaining open slot
    const cand2Row = adminPage.locator("tr", { hasText: `A3 Cand Two ${suffix}` });
    await cand2Row.getByRole("button", { name: /^Reschedule$/i }).click();
    const targetSelect = adminPage.getByLabel("Target Open Slot");
    const targetOpt = await targetSelect.locator("option").nth(1).getAttribute("value");
    await targetSelect.selectOption(targetOpt!);
    await adminPage.getByLabel(/Reason \(required\)/i).fill("Panelist schedule update");
    await adminPage.getByRole("button", { name: /confirm reschedule/i }).click();
    await expect(adminPage.getByText(/Interview rescheduled atomically/i)).toBeVisible();

    await cand2Page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(cand2Page.getByText(/Rescheduled by Admin: Panelist schedule update/i)).toBeVisible();

    // 7. Scenario E — Interviewer (mentor + aal2) completes & evaluates Cand1 & Cand2 in separate context
    const intCtx = await browser.newContext();
    const intPage = await intCtx.newPage();
    await loginViaUI(intPage, "interviewer.local@pmrg.test", "LocalDevInterviewer!2026", "123456");
    await expect(intPage).toHaveURL(/\/interviewer/);

    for (const cName of [`A3 Cand One ${suffix}`, `A3 Cand Two ${suffix}`]) {
      const card = intPage
        .locator("div.rounded-2xl", { hasText: cName })
        .filter({ has: intPage.getByRole("button", { name: /mark interview completed/i }) })
        .first();
      await card.getByRole("button", { name: /mark interview completed/i }).click();
      const completedCard = intPage
        .locator("div.rounded-2xl", { hasText: cName })
        .filter({ has: intPage.getByRole("button", { name: "Record Evaluation" }) })
        .first();
      await expect(completedCard.getByRole("button", { name: "Record Evaluation" })).toBeVisible();
      if (!(await completedCard.getByLabel(/Evaluation Score/i).isVisible())) {
        await completedCard.getByRole("button", { name: "Record Evaluation" }).click();
      }
      await expect(completedCard.getByLabel(/Evaluation Score/i)).toBeVisible();
      await completedCard.getByLabel(/Evaluation Score/i).fill("90");
      await completedCard.getByLabel(/Evaluation Remarks/i).fill(`Confidential evaluator notes for ${cName}`);
      await completedCard.getByRole("button", { name: /submit evaluation/i }).click();
      await expect(intPage.getByText(/Evaluation submitted/i)).toBeVisible();
    }
    await intPage.screenshot({ path: `${ARTIFACT_DIR}/e2e_a3_interviewer.png`, fullPage: false });

    // Candidate cannot see confidential evaluation remarks
    await cand1Page.reload({ waitUntil: "domcontentloaded" });
    await expect(cand1Page.locator("body")).not.toContainText("Confidential evaluator notes");

    // 8. Scenario F & G — Admin selects Cand1 (reserves 1 seat) and marks Cand2 Not Selected (0 seats)
    await adminPage.goto("/admin", { waitUntil: "domcontentloaded" });
    await adminPage.getByPlaceholder(/search/i).fill(cand1Email);
    await expect(adminPage.locator("tr", { hasText: cand1Email })).toBeVisible();
    await adminPage.locator("tr", { hasText: cand1Email }).getByRole("button", { name: /inspect|view/i }).click();
    await expect(adminPage.getByText(/Interviewer Recommendation \(Not Final\)/i)).toBeVisible();
    await adminPage.getByRole("button", { name: /select candidate \(reserves 1 seat\)/i }).click();
    await adminPage.getByRole("button", { name: /confirm decision/i }).click();
    await expect(adminPage.getByText(/Final Decision: SELECTED/i)).toBeVisible();
    await expect(adminPage.getByText(/1\/5 reserved/i)).toBeVisible();

    await adminPage.getByPlaceholder(/search/i).fill(cand2Email);
    await expect(adminPage.locator("tr", { hasText: cand2Email })).toBeVisible();
    await adminPage.locator("tr", { hasText: cand2Email }).getByRole("button", { name: /inspect|view/i }).click();
    await adminPage.getByRole("button", { name: /mark not selected/i }).click();
    await adminPage.getByRole("button", { name: /confirm decision/i }).click();
    await expect(adminPage.getByText(/Final Decision: REJECTED/i)).toBeVisible();

    // Candidate 1 sees SELECTED + RESERVED + future payment eligibility (Sprint A4)
    await cand1Page.reload({ waitUntil: "domcontentloaded" });
    await expect(cand1Page.getByText("SELECTED", { exact: true })).toBeVisible();
    await expect(cand1Page.getByText(/Cohort Seat Reservation:\s*RESERVED/i)).toBeVisible();
    await expect(cand1Page.getByText(/Payment not yet available/i)).toBeVisible();
    await cand1Page.screenshot({ path: `${ARTIFACT_DIR}/e2e_a3_candidate_selected.png`, fullPage: false });

    // Mobile responsive check (390px)
    await cand1Page.setViewportSize({ width: 390, height: 844 });
    await expect(cand1Page.getByText(/Interview & Selection Status/i)).toBeVisible();

    // 9. Scenario H — Authorization boundaries (candidate denied on /admin/slots & /interviewer)
    await cand1Page.goto("/admin/slots", { waitUntil: "domcontentloaded" });
    await expect(cand1Page.getByText(/Admin or HR Access Required/i)).toBeVisible();
    await cand1Page.goto("/interviewer", { waitUntil: "domcontentloaded" });
    await expect(cand1Page.getByText(/Authorized Interviewer Access Required/i)).toBeVisible();

    await cand1Ctx.close();
    await cand2Ctx.close();
    await adminCtx.close();
    await intCtx.close();
  });
});
