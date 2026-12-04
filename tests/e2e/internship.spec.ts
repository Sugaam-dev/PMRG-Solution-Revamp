import { expect, test } from "@playwright/test";
import path from "node:path";

const SCREENSHOT_DIR =
  process.env.E2E_SCREENSHOT_DIR ||
  "C:/Users/hp/.gemini/antigravity/brain/9647937f-1896-445d-a1da-1b3672ffeab2";

const VALID_PDF = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n", "ascii");
const EICAR_PDF = Buffer.from(
  "%PDF-1.4\nX5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*\n%%EOF\n",
  "ascii"
);

test.describe("PMRG Internship Sprint A2.1 Browser E2E", () => {
  test("corporate website pages render cleanly without auth gating", async ({ page }) => {
    for (const route of ["/", "/solutions", "/platforms", "/industries", "/company/about", "/contact"]) {
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(resp?.status()).toBe(200);
      await expect(page.locator("body")).not.toContainText("Sign in to view your portal");
    }
  });

  test("full candidate registration, verification, profile, document scan, application submit, and admin verification", async ({
    page,
    request,
  }) => {
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const candEmail = `e2e.cand.${suffix}@pmrg.test`;
    const candName = `E2E Candidate ${suffix}`;
    const noAppEmail = `e2e.noapp.${suffix}@pmrg.test`;
    const noAppName = `E2E NoApp ${suffix}`;
    const hrEmail = `e2e.hr.${suffix}@pmrg.test`;

    // 1. Seed a live programme/cohort/tracks via admin API (idempotent synthetic fixture)
    const adminLoginResp = await request.post("/api/v1/auth/login", {
      data: { email: "admin.local@pmrg.test", password: "LocalDevAdmin!2026" },
    });
    expect(adminLoginResp.status()).toBe(200);
    const adminCookies = await request.storageState();
    const csrf1 = adminCookies.cookies.find((c) => c.name === "pmrg_csrf")?.value || "";
    const enrollResp = await request.post("/api/v1/auth/mfa/enroll", {
      headers: { "X-CSRF-Token": csrf1, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { friendly_name: "totp" },
    });
    expect(enrollResp.status()).toBe(200);
    const { factor_id } = await enrollResp.json();
    const mfaResp = await request.post("/api/v1/auth/mfa/verify", {
      headers: { "X-CSRF-Token": csrf1, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { factor_id, code: "123456" },
    });
    expect(mfaResp.status()).toBe(200);
    const adminCookies2 = await request.storageState();
    const csrf2 = adminCookies2.cookies.find((c) => c.name === "pmrg_csrf")?.value || "";

    const progResp = await request.post("/api/v1/admin/programmes", {
      headers: { "X-CSRF-Token": csrf2, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: {
        code: `e2e-prog-${suffix}`,
        name: `E2E Programme ${suffix}`,
        is_active: true,
        max_tracks_selectable: 2,
      },
    });
    expect(progResp.status()).toBe(201);
    const prog = await progResp.json();

    const cohResp = await request.post("/api/v1/admin/cohorts", {
      headers: { "X-CSRF-Token": csrf2, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: {
        programme_id: prog.id,
        code: `e2e-coh-${suffix}`,
        name: `E2E Cohort ${suffix}`,
        status: "open",
        registration_open: true,
        max_seats: 40,
      },
    });
    expect(cohResp.status()).toBe(201);

    for (const [slug, title, shortTitle] of [
      [`e2e-fs-${suffix}`, "E2E Fullstack", "Fullstack"],
      [`e2e-ai-${suffix}`, "E2E Agentic AI", "Agentic AI"],
      [`e2e-go-${suffix}`, "E2E Backend Go", "Backend Go"],
    ]) {
      const trResp = await request.post("/api/v1/admin/tracks", {
        headers: { "X-CSRF-Token": csrf2, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
        data: { programme_id: prog.id, slug, title, short_title: shortTitle, is_active: true },
      });
      expect(trResp.status()).toBe(201);
    }

    // Create a pre-application candidate (no profile, no enrollment) and an HR user
    const noAppReg = await request.post("/api/v1/auth/register", {
      data: {
        full_name: noAppName,
        email: noAppEmail,
        password: "CandPassword!2026",
        date_of_birth: "2002-01-15",
        accepted_terms: true,
        accepted_privacy: true,
      },
    });
    expect(noAppReg.status()).toBe(201);

    const hrReg = await request.post("/api/v1/auth/register", {
      data: {
        full_name: `E2E HR ${suffix}`,
        email: hrEmail,
        password: "HrPassword!2026",
        date_of_birth: "1995-05-10",
        accepted_terms: true,
        accepted_privacy: true,
      },
    });
    expect(hrReg.status()).toBe(201);
    const hrRegJson = await hrReg.json();
    const grantHR = await request.post(`/api/v1/admin/users/${hrRegJson.user_id}/roles`, {
      headers: { "X-CSRF-Token": csrf2, Origin: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000" },
      data: { role: "hr" },
    });
    expect(grantHR.status()).toBe(200);
    await request.post("/api/v1/auth/verify-email", {
      data: { email: hrEmail, token: "valid-otp", type: "signup" },
    });

    // Clear request cookies before browser flows
    await page.context().clearCookies();

    // 2. Public /internship page loads live backend programme
    await page.goto("/internship");
    await expect(page.getByTestId(`programme-card-e2e-prog-${suffix}`)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_internship_live.png"), fullPage: false });

    // 3. Candidate registration: underage rejection -> eligible registration
    await page.goto("/register");
    await page.getByLabel("Full Name").fill(candName);
    await page.getByLabel("Personal Email Address").fill(candEmail);
    await page.getByLabel("Date of Birth (18+ required)").fill("2012-01-01");
    await page.getByLabel("Password (minimum 8 characters)").fill("CandPassword!2026");
    await page.getByRole("checkbox", { name: /Programme Terms/i }).check();
    await page.getByRole("checkbox", { name: /Privacy Policy/i }).check();
    await page.getByRole("button", { name: /Register & Verify Email/i }).click();
    await expect(page.getByText("Candidates must be at least 18 years old")).toBeVisible();

    await page.getByLabel("Date of Birth (18+ required)").fill("2002-05-10");
    await page.getByRole("button", { name: /Register & Verify Email/i }).click();
    await expect(page).toHaveURL(/\/verify-email/);
    await page.waitForTimeout(250);
    await expect(page.getByLabel("Registered Email")).toHaveValue(candEmail);

    // 4. Local simulated email verification
    await page.getByLabel("Verification Code / Token").fill("valid-otp");
    await page.getByRole("button", { name: /Verify & Activate Account/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.waitForTimeout(250);
    await expect(page.getByText("Email verified! Please sign in with your password.")).toBeVisible();

    // 5. Candidate login & protected dashboard access
    await page.getByLabel("Email Address").fill(candEmail);
    await page.getByLabel("Password", { exact: true }).fill("CandPassword!2026");
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("CandPassword!2026");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(candName)).toBeVisible();

    // Candidate denied admin panel
    await page.goto("/admin");
    await expect(page.getByText(/Admin or HR Access Required/i)).toBeVisible();

    // 6. Profile completion + EICAR quarantine check + clean PDF upload
    await page.goto("/profile");
    await page.getByLabel("Date of Birth (18+ required)").fill("2002-05-10");
    await page.getByLabel("City").fill("Bengaluru");
    await page.getByLabel("College / University").fill("NIT Bengaluru");
    await page.getByLabel("Degree / Branch").fill("B.Tech CSE");
    await page.getByLabel("Graduation Year").fill("2026");

    // Upload EICAR first -> Quarantined
    await page.locator('input[type="file"]').setInputFiles({
      name: "eicar_test.pdf",
      mimeType: "application/pdf",
      buffer: EICAR_PDF,
    });
    await expect(page.getByText(/Quarantined \(Infected\)/i)).toBeVisible();

    // Upload valid PDF -> Scan: Clean
    await page.locator('input[type="file"]').setInputFiles({
      name: "candidate_resume.pdf",
      mimeType: "application/pdf",
      buffer: VALID_PDF,
    });
    await expect(page.getByText(/Scan: Clean/i)).toBeVisible();
    await page.getByRole("button", { name: /Save Profile/i }).click();
    await expect(page.getByText(/Candidate profile saved to backend/i)).toBeVisible();

    // 7. Create draft application, enforce max_tracks_selectable=2, submit & persist across refresh
    await page.goto("/dashboard");
    await page.getByLabel("Programme").selectOption(prog.id);
    await page.getByRole("button", { name: /E2E Fullstack/i }).click();
    await page.getByRole("button", { name: /E2E Agentic AI/i }).click();
    await page.getByRole("button", { name: /E2E Backend Go/i }).click();
    await expect(page.getByText(/at most 2 tracks/i)).toBeVisible();

    await page.getByRole("button", { name: /Create Draft Application/i }).click();
    await expect(page.getByTestId("application-status-badge")).toHaveText("draft");

    await page.getByRole("button", { name: /Submit Application/i }).click();
    await expect(page.getByTestId("application-status-badge")).toHaveText("submitted");
    await page.reload();
    await expect(page.getByTestId("application-status-badge")).toHaveText("submitted");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_candidate_dashboard.png"), fullPage: false });

    // Candidate logout & unauthenticated redirect/block
    await page.getByRole("button", { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/dashboard");
    await expect(page.getByText(/Sign in to view your portal/i)).toBeVisible();

    // 8. Admin login + MFA (aal2) + Dashboard stats + Search/Filter/Detail/Document
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("admin.local@pmrg.test");
    await page.getByLabel("Password", { exact: true }).fill("LocalDevAdmin!2026");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page.getByLabel("MFA Verification Code")).toBeVisible();
    await page.getByLabel("MFA Verification Code").fill("123456");
    await page.getByRole("button", { name: /Verify & Enter Admin Panel/i }).click();
    await expect(page).toHaveURL(/\/admin/);

    await expect(page.getByTestId("stat-total-candidates")).toBeVisible();

    // Search for newly registered candidate
    await page.getByLabel("Search candidates").fill(candEmail);
    await expect(page.getByText(candName)).toBeVisible();
    await page.getByRole("button", { name: /Inspect/i }).first().click();
    await expect(page.getByText(/Candidate Registration Detail/i)).toBeVisible();
    await expect(page.getByText("candidate_resume.pdf")).toBeVisible();
    await page.getByRole("button", { name: /^Metadata$/i }).first().click();
    await expect(page.getByText(/Metadata verified/i)).toBeVisible();
    await page.getByRole("button", { name: /^Download$/i }).last().click();
    await expect(page.getByText(/File failed malware scan/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "e2e_admin_detail.png"), fullPage: false });

    // Search for pre-application candidate (no enrollment)
    await page.getByLabel("Close detail panel").click();
    await page.getByLabel("Search candidates").fill(noAppEmail);
    await expect(page.getByText(noAppName)).toBeVisible();
    await expect(page.getByText(/No application yet/i)).toBeVisible();

    // Empty search state
    await page.getByLabel("Search candidates").fill("nonexistent-candidate-xyz-999");
    await expect(page.getByText(/No registered candidates match/i)).toBeVisible();

    // Mobile viewport responsive check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /^Clear$/i }).click();
    await expect(page.getByText(/Candidate Registrations/i)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });

    // Admin logout
    await page.getByRole("button", { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.waitForTimeout(250);

    // 9. HR login + MFA (aal2) can view /admin, denied /admin/settings
    await page.getByLabel("Email Address").fill(hrEmail);
    await page.getByLabel("Password", { exact: true }).fill("HrPassword!2026");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await page.getByLabel("MFA Verification Code").fill("123456");
    await page.getByRole("button", { name: /Verify & Enter Admin Panel/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText(/Candidate Registrations/i)).toBeVisible();
    await page.goto("/admin/settings");
    await expect(page.getByText(/Admin Role Required/i)).toBeVisible();
  });
});
