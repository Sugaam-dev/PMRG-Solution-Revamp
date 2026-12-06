import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

const VALID_PDF = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n", "ascii");

export async function loginViaUI(page: Page, email: string, password: string, mfaCode?: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  const emailInput = page.getByLabel("Email Address");
  const passInput = page.getByLabel("Password", { exact: true });
  await emailInput.fill(email);
  await passInput.fill(password);
  await expect(emailInput).toHaveValue(email);
  await expect(passInput).toHaveValue(password);
  await page.getByRole("button", { name: /^Sign In$/i }).click();
  if (mfaCode) {
    await expect(page.getByLabel(/verification code|mfa|6-digit|totp/i)).toBeVisible();
    await page.getByLabel(/verification code|mfa|6-digit|totp/i).fill(mfaCode);
    await page.getByRole("button", { name: /verify/i }).click();
  }
}

export async function registerVerifyAndSubmitCandidate(
  browser: Browser,
  email: string,
  fullName: string,
  progId: string
): Promise<BrowserContext> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // Register via UI
  await page.goto("/register");
  await page.getByLabel(/Full Name/i).fill(fullName);
  await page.getByLabel(/Personal Email Address/i).fill(email);
  await page.getByLabel(/Date of Birth/i).fill("2001-06-15");
  await page.getByLabel(/Phone Number/i).fill("+919876543210");
  await page.getByLabel(/Password/i).fill("CandPass!2026");
  await page.getByRole("checkbox", { name: /Programme Terms/i }).check();
  await page.getByRole("checkbox", { name: /Privacy Policy/i }).check();
  await page.getByRole("button", { name: /Register & Verify Email/i }).click();

  await expect(page).toHaveURL(/\/verify-email/);
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("Registered Email")).toHaveValue(email);
  const otpInput = page.getByLabel("Verification Code / Token");
  await otpInput.fill("valid-otp");
  await expect(otpInput).toHaveValue("valid-otp");
  await page.getByRole("button", { name: /Verify & Activate Account/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  // Complete profile + upload clean PDF
  await page.goto("/profile", { waitUntil: "domcontentloaded" });
  await page.getByLabel(/Date of Birth/i).fill("2001-06-15");
  await page.getByLabel("City").fill("Bengaluru");
  await page.getByLabel(/College \/ University/i).click();
  await page.getByRole("option", { name: /Others/i }).click();
  await page.getByLabel(/Specify College \/ University Name/i).fill("NIT Synthetic");
  await page.getByLabel(/Degree \/ Branch/i).click();
  await page.getByRole("option", { name: /Others/i }).click();
  await page.getByLabel(/Specify Degree \/ Branch/i).fill("B.Tech CS");
  await page.getByLabel("Graduation Year").fill("2026");

  await page.locator('input[type="file"]').setInputFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: VALID_PDF,
  });
  await expect(page.getByText(/Scan:\s*Clean/i)).toBeVisible();
  await page.getByRole("button", { name: /Save Profile/i }).click();
  await expect(page.getByText(/Candidate profile saved to backend/i)).toBeVisible();

  // Create draft & submit application via UI
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Programme").selectOption(progId);
  await page.getByRole("button", { name: /Go Backend/i }).first().click();
  await page.getByRole("button", { name: /Create Draft Application/i }).click();
  await expect(page.getByTestId("application-status-badge")).toHaveText("draft");
  await page.getByRole("button", { name: /Submit Application/i }).click();
  await expect(page.getByTestId("application-status-badge")).toHaveText("submitted");
  return ctx;
}

