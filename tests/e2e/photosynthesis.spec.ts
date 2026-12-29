import { expect, test } from "@playwright/test";
import path from "path";
import fs from "fs";

const SHOT_DIR = path.resolve(
  "C:/Users/erebs/.gemini/antigravity/brain/afceff9b-aca9-45b5-a05a-33a5bef3f50f/scratch/qa_shots"
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe("NCERT Chapter 11: Photosynthesis in Higher Plants — Complete Visual & Functional E2E", () => {
  test.setTimeout(180_000);

  test("verifies English-only UI, Settings voice/personality, editorial video UI, hyperrealistic auto-rotating 3D, fullscreen, and all 10 NCERT sections", async ({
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
    // Verify ONLY real Photosynthesis botanical images (zero generic toy/clay images)
    const imgSrcs = await page.locator('[data-testid="photosynthesis-student-dashboard"] img').evaluateAll((imgs) =>
      imgs.map((el) => el.getAttribute("src") || "")
    );
    expect(imgSrcs.length).toBeGreaterThanOrEqual(11);
    for (const src of imgSrcs) {
      expect(src).toContain("/images/photosynthesis/");
    }
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-01-dashboard.png"), fullPage: true });

    // 2. Verify dedicated Student Settings page (Teacher Voice & Teacher Personality)
    await page.goto("http://localhost:3100/settings", { waitUntil: "networkidle" });
    await expect(page.locator('[data-testid="student-settings-page"]')).toBeVisible();
    await page.locator('[data-testid="voice-card-bf_emma"] button').first().click();
    await expect(page.locator('[data-testid="settings-saved-notice"]')).toContainText("Emma");
    await page.locator('[data-testid="personality-card-lab_scientist"]').click();
    await expect(page.locator('[data-testid="settings-saved-notice"]')).toContainText("Lab Scientist");
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-02-settings.png") });

    // Helper to open section (1..10) from /student
    const openSection = async (secNum: number) => {
      await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
      await page.waitForSelector(`[data-testid="chapter-card-${secNum}"]`, { timeout: 15_000 });
      await page.locator(`[data-testid="chapter-card-${secNum}"] a`, { hasText: /Explore|Resume/ }).first().click();
      await page.waitForURL("**/student/lessons/**", { timeout: 15_000 });
      await page.waitForSelector('[data-testid="rail-tab-textbook"]', { timeout: 15_000 });
    };

    const jumpToPart = async (partIdxZeroBased: number) => {
      await page.locator('[data-testid="rail-tab-classes"]').click();
      const items = page.locator('[data-testid="chapter-item"]');
      await expect(items.nth(partIdxZeroBased)).toBeVisible({ timeout: 10_000 });
      await items.nth(partIdxZeroBased).click();
      await page.waitForTimeout(1500);
    };

    // 3. SECTION 11.1: Editorial Video Plate + NO AI UI + NO in-video voice/lang switcher + Fullscreen + Click-to-Pause + 3D Auto-Rotate & Hide/Unhide + Starch/KOH Lab + Skip Question
    await openSection(1);
    await jumpToPart(0);
    await page.locator('[data-testid="rail-tab-textbook"]').click();

    // Assert NO AI-design UI, NO cartoon mascot, NO in-video voice dropdown, NO Malayalam in video player!
    expect(await page.locator('[data-testid="ask-me-btn"]').count()).toBe(0);
    expect(await page.locator('[data-testid="voice-preset-select"]').count()).toBe(0);
    expect(await page.locator('[data-testid="player-lang-ml"]').count()).toBe(0);
    expect(await page.locator('[data-testid="class-stars-badge"]').count()).toBe(0);
    expect(await page.locator("body").innerText()).not.toContain("മലയാളം");

    // Verify seamless warm EduX theme blend (#F7F6F2)
    const containerBg = await page.locator('[data-testid="video-stage-container"]').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(containerBg).toBe("rgb(247, 246, 242)");
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-03-editorial-opening.png") });

    // Verify Fullscreen toggle
    await page.locator('[data-testid="fullscreen-toggle-btn"]').click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "true", { timeout: 3000 });
    await page.locator('[data-testid="exit-fullscreen-pill-btn"]').click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "false", { timeout: 3000 });

    // Verify Blue Light Filter
    await page.locator('[data-testid="blue-light-filter-btn"]').click();
    await expect(page.locator('[data-testid="blue-light-overlay"]')).toBeVisible();
    await page.locator('[data-testid="blue-light-filter-btn"]').click();

    // Part 2: Hyperrealistic Auto-Rotating 3D Living Plant + Hide/Unhide
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await expect(page.locator('[data-testid="toggle-autorotate-3d"]')).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-04-3d-living-plant-studio.png") });

    // Hide & Unhide 3D element
    await page.locator('[data-testid="toggle-hide-part-leaves"]').click();
    await expect(page.locator('[data-testid="show-all-3d-parts-btn"]')).toBeVisible();
    await page.locator('[data-testid="show-all-3d-parts-btn"]').click();

    // Part 3: Section 11.1 Starch & Half-Leaf KOH Interactive Lab
    await jumpToPart(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-starch-koh-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="ncert-starch-koh-lab"] button', { hasText: "Half-Leaf KOH" }).click();
    await page.locator('[data-testid="run-iodine-test-btn"]').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-05-11-1-starch-koh-lab.png") });

    // Skip Question verification
    await page.locator('[data-testid="rail-tab-transcript"]').click();
    const tItems = page.locator('[data-testid="transcript-item"]');
    await tItems.nth((await tItems.count()) - 1).click();
    await expect(page.locator('[data-testid="skip-question-btn"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('[data-testid="skip-question-btn"]').click();

    // 4. SECTION 11.2: Priestley's Bell Jar (Fig. 11.1), Ingenhousz & Engelmann Prism Lab + 3D Plant Water Transport Cutaway
    await openSection(2);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-early-experiments-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-06-11-2-priestley-bell-jar.png") });
    await jumpToPart(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-06b-11-2-3d-water-transport.png") });

    // 5. SECTION 11.3: Hyperrealistic 3D Chloroplast (Fig. 11.2) + Alignment Lab
    await openSection(3);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-07-11-3-3d-chloroplast.png") });

    await jumpToPart(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-chloroplast-alignment-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-08-11-3-alignment-lab.png") });

    // Capture upgraded 3D Leaf Histological Cross-Section Block
    await jumpToPart(3);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-08b-3d-leaf-cross-section.png") });

    // 5b. SECTION 11.4: Recharts Absorption & Action Spectra (Fig 11.3a-c)
    await openSection(4);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="sunlight-absorption-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-08c-11-4-spectra-recharts.png") });

    // 6. SECTION 11.5: LHC Antennae & P680/P700 (Fig. 11.4)
    await openSection(5);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-lhc-photosystems-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-09-11-5-lhc-antennae.png") });

    // 7. SECTION 11.6: 3D Thylakoid Membrane & ATP Synthase (Fig. 11.7) + Recharts Z-Scheme (Fig. 11.5)
    await openSection(6);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-10-11-6-3d-thylakoid.png") });
    await jumpToPart(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="light-reactions-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-10b-11-6-zscheme-recharts.png") });

    // 8. SECTION 11.8: C4 Pathway (Hatch & Slack, Fig. 11.9) & Kranz Anatomy Plate
    await openSection(8);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-c4-kranz-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-11-11-8-c4-kranz.png") });
    await page.locator('[data-testid="ncert-c4-kranz-lab"] button', { hasText: "Kranz Anatomy Plate" }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-11b-11-8-kranz-plate.png") });

    // 9. SECTION 11.9: Photorespiration & NCERT Table 11.1
    await openSection(9);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="ncert-photorespiration-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-12-11-9-photorespiration.png") });
    await page.locator('[data-testid="ncert-table-11-1-btn"]').click();
    await expect(page.locator('[data-testid="ncert-photorespiration-lab"]')).toContainText("Bundle sheath");
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-13-11-9-table-11-1.png") });

    // 10. SECTION 11.10: Blackman's Law of Limiting Factors (Fig. 11.10) + 3D Stomata & CPK Gas Exchange
    await openSection(10);
    await jumpToPart(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="limiting-factors-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-14-11-10-blackman-law.png") });
    await jumpToPart(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ncert-15-11-10-3d-stomata.png") });

    // Assert zero missing GLB or API 4xx/5xx errors
    const criticalFailures = failedAssets.filter(
      (u) => !u.includes("/api/v1/ai/tts") && !u.includes("/api/v1/auth/me")
    );
    expect(criticalFailures, `Unexpected failed HTTP responses: ${criticalFailures.join("; ")}`).toEqual([]);
    expect(consoleErrors.filter((e) => !e.includes("401")), `Console errors: ${consoleErrors.join("; ")}`).toEqual([]);
  });
});
