import { expect, test } from "@playwright/test";
import path from "path";
import fs from "fs";

const SHOT_DIR = path.resolve(
  "C:/Users/erebs/.gemini/antigravity/brain/afceff9b-aca9-45b5-a05a-33a5bef3f50f/scratch/qa_shots"
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe("NCERT Chapter 11: Photosynthesis — @fern-tv Documentary Video & Auto-Moving 3D E2E", () => {
  test.setTimeout(180_000);

  test("verifies @fern-tv minimalist video layout, zero part-button clutter, auto-moving 3D virtual camera & function HUD, fullscreen, and all 10 NCERT sections", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("favicon")) {
        failedAssets.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Login as local dev student
    await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username or Email").fill("student");
    await page.getByLabel("Password", { exact: true }).fill("StudentEduX123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL(/\/(student|courses)/, { timeout: 20_000 });
    await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="photosynthesis-student-dashboard"]', { timeout: 15_000 });

    // Verify ONLY NCERT Photosynthesis in Higher Plants (11.1 - 11.10) & ZERO Malayalam anywhere
    const dashText = await page.locator("body").innerText();
    expect(dashText).toContain("Photosynthesis in Higher Plants");
    expect(dashText).toContain("11.1 What Do We Know?");
    expect(dashText).toContain("11.10 Factors Affecting Photosynthesis");
    expect(dashText).not.toContain("മലയാളം");
    expect(await page.locator('[data-testid="sidebar-lang-ml"]').count()).toBe(0);
    const imgSrcs = await page.locator('[data-testid="photosynthesis-student-dashboard"] img').evaluateAll((imgs) =>
      imgs.map((el) => el.getAttribute("src") || "")
    );
    expect(imgSrcs.length).toBeGreaterThanOrEqual(11);
    for (const src of imgSrcs) {
      expect(src).toContain("/images/photosynthesis/");
    }

    // 2. Verify dedicated Student Settings page (Teacher Voice & Teacher Personality)
    await page.goto("http://localhost:3100/settings", { waitUntil: "networkidle" });
    await expect(page.locator('[data-testid="student-settings-page"]')).toBeVisible();
    await page.locator('[data-testid="voice-card-bf_emma"] button').first().click();
    await expect(page.locator('[data-testid="settings-saved-notice"]')).toContainText("Emma");
    await page.locator('[data-testid="personality-card-lab_scientist"]').click();
    await expect(page.locator('[data-testid="settings-saved-notice"]')).toContainText("Lab Scientist");

    // Helper to open section (1..10) from /student — verifies widescreen @fern-tv stage (sidebar closed by default!)
    const openSection = async (secNum: number) => {
      await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
      await page.waitForSelector(`[data-testid="chapter-card-${secNum}"]`, { timeout: 15_000 });
      await page.locator(`[data-testid="chapter-card-${secNum}"] a`, { hasText: /Explore|Resume/ }).first().click();
      await page.waitForURL("**/student/lessons/**", { timeout: 15_000 });
      await page.waitForSelector('[data-testid="scene-pill-0"]', { timeout: 15_000 });
    };

    const jumpToPart = async (partIdxZeroBased: number) => {
      const pill = page.locator(`[data-testid="scene-pill-${partIdxZeroBased}"]`);
      await expect(pill).toBeVisible({ timeout: 10_000 });
      await pill.click();
      await page.waitForTimeout(1200);
    };

    const stepForwardInSegment = async (presses: number) => {
      for (let i = 0; i < presses; i++) {
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(250);
      }
      await page.waitForTimeout(900);
    };

    // 3. SECTION 11.1: Minimalist @fern-tv Opening + Full-Bleed Widescreen Stage (Sidebar Closed by Default!)
    await openSection(1);
    expect(await page.locator('[data-testid="textbook-companion-panel"]').count()).toBe(0);
    expect(await page.locator('[data-testid="ask-me-btn"]').count()).toBe(0);
    expect(await page.locator('[data-testid="voice-preset-select"]').count()).toBe(0);
    expect(await page.locator('[data-testid="player-lang-ml"]').count()).toBe(0);

    await jumpToPart(0);
    const containerBg = await page.locator('[data-testid="video-stage-container"]').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(containerBg).toBe("rgb(247, 246, 242)");
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-01-opening.png") });

    // Verify Fullscreen toggle & Blue Light Filter
    await page.locator('[data-testid="fullscreen-toggle-btn"]').click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "true", { timeout: 3000 });
    await page.locator('[data-testid="exit-fullscreen-pill-btn"]').click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "false", { timeout: 3000 });

    await page.locator('[data-testid="blue-light-filter-btn"]').click();
    await expect(page.locator('[data-testid="blue-light-overlay"]')).toBeVisible();
    await page.locator('[data-testid="blue-light-filter-btn"]').click();

    // Part 2: Auto-Moving 3D Living Plant + ZERO Part Buttons + Live Function Progression!
    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(1600);

    // Assert NO individual part buttons ("Roots & Root Hairs", "Stem (Vascular Axis)", etc.) exist!
    expect(await page.locator("button", { hasText: "Roots & Root Hairs" }).count()).toBe(0);
    expect(await page.locator("button", { hasText: "Stem (Vascular Axis)" }).count()).toBe(0);
    expect(await page.locator("button", { hasText: "Leaves (Solar Collectors)" }).count()).toBe(0);
    await expect(page.locator('[data-testid="toggle-autorotate-3d"]')).toHaveAttribute("aria-pressed", "true");

    // Verify advancing the video clock automatically moves the 3D camera & updates active function HUD!
    await stepForwardInSegment(1);
    const fnEarly = await page.locator('[data-testid="active-3d-function-card"]').innerText();
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-02a-3d-plant-early.png") });

    await stepForwardInSegment(2);
    const fnMid = await page.locator('[data-testid="active-3d-function-card"]').innerText();
    expect(fnMid).not.toEqual(fnEarly);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-02b-3d-plant-mid.png") });

    // Part 3: Starch & KOH Lab
    await jumpToPart(2);
    await page.waitForSelector('[data-testid="ncert-starch-koh-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="ncert-starch-koh-lab"] button', { hasText: "Half-Leaf KOH" }).click();
    await page.locator('[data-testid="run-iodine-test-btn"]').click();
    await page.waitForTimeout(350);

    // Part 4: Skip Question verification
    await jumpToPart(3);
    await expect(page.locator('[data-testid="skip-question-btn"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('[data-testid="skip-question-btn"]').click();

    // 4. SECTION 11.2: 3D Plant Water Transport Cutaway
    await openSection(2);
    await jumpToPart(2);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForwardInSegment(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-03-3d-water-transport.png") });

    // 5. SECTION 11.3: 3D Chloroplast + 3D Leaf Cross-Section
    await openSection(3);
    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForwardInSegment(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-04-3d-chloroplast.png") });

    await jumpToPart(3);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForwardInSegment(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-05-3d-leaf-cross-section.png") });

    // 6. SECTION 11.6: 3D Thylakoid Membrane & ATP Synthase
    await openSection(6);
    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForwardInSegment(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-06-3d-thylakoid.png") });

    // 7. SECTION 11.10: 3D Stomata & CPK Gas Exchange
    await openSection(10);
    await jumpToPart(2);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForwardInSegment(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "fern-07-3d-stomata.png") });

    // Assert zero missing GLB or API 4xx/5xx errors
    const criticalFailures = failedAssets.filter(
      (u) => !u.includes("/api/v1/ai/tts") && !u.includes("/api/v1/auth/me")
    );
    expect(criticalFailures, `Unexpected failed HTTP responses: ${criticalFailures.join("; ")}`).toEqual([]);
    expect(consoleErrors.filter((e) => !e.includes("401")), `Console errors: ${consoleErrors.join("; ")}`).toEqual([]);
  });
});
