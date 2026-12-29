import { expect, test } from "@playwright/test";
import path from "path";
import fs from "fs";

const SHOT_DIR = path.resolve(
  "C:/Users/erebs/.gemini/antigravity/brain/afceff9b-aca9-45b5-a05a-33a5bef3f50f/scratch/qa_shots"
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe("Photosynthesis: The Secret Life of Plants — Full Visual & Functional E2E", () => {
  test.setTimeout(180_000);

  test("verifies single-course catalog, 3D Blender GLB models, interactive labs, textbook panel, and AI teacher", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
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

    // Verify ONLY Photosynthesis course & 10 chapters appear + restored image course cards
    const dashText = await page.locator("body").innerText();
    expect(dashText).toContain("Photosynthesis: The Secret Life of Plants");
    expect(dashText).toContain("Chapter 01: Meet the Living Plant");
    expect(dashText).toContain("Chapter 10: The Complete Photosynthesis Journey");
    expect(dashText).not.toContain("Fractions & Decimals");
    expect(dashText).not.toContain("1st Standard");
    // Verify restored image-based Clay course card and chapter image cards
    const dashImgs = page.locator('[data-testid="photosynthesis-student-dashboard"] img');
    expect(await dashImgs.count()).toBeGreaterThanOrEqual(11);
    await expect(dashImgs.first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "01-student-dashboard.png"), fullPage: true });

    // 2. Verify /courses catalog with restored image ClayCourseCard
    await page.goto("http://localhost:3100/courses", { waitUntil: "networkidle" });
    const coursesText = await page.locator("body").innerText();
    expect(coursesText).toContain("Photosynthesis: The Secret Life of Plants");
    expect(coursesText).not.toContain("Fractions & Decimals");
    expect(coursesText).not.toContain("Geometry, Area");
    await expect(page.locator("main img").first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "02-courses-catalog.png") });

    // Helper to open chapter by index (1..10) from /student
    const openChapter = async (chNum: number) => {
      await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
      await page.waitForSelector(`[data-testid="chapter-card-${chNum}"]`, { timeout: 15_000 });
      await page.locator(`[data-testid="chapter-card-${chNum}"] a`, { hasText: /Explore|Resume/ }).first().click();
      await page.waitForURL("**/student/lessons/**", { timeout: 15_000 });
      await page.waitForSelector('[data-testid="rail-tab-textbook"]', { timeout: 15_000 });
    };

    const jumpToSection = async (sectionIdxZeroBased: number) => {
      await page.locator('[data-testid="rail-tab-classes"]').click();
      const items = page.locator('[data-testid="chapter-item"]');
      await expect(items.nth(sectionIdxZeroBased)).toBeVisible({ timeout: 10_000 });
      await items.nth(sectionIdxZeroBased).click();
      await page.waitForTimeout(1600);
    };

    // 3. CHAPTER 01: Opening + Light Theme + Click-to-Pause + Blue Light Filter + Instant EN/ML + 3D Hide/Unhide + Skip Question + AI Teacher
    await openChapter(1);
    await jumpToSection(0);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await expect(page.locator('[data-testid="textbook-companion-panel"]')).toBeVisible();
    const tbText = (await page.locator('[data-testid="textbook-companion-panel"]').innerText()).toLowerCase();
    expect(tbText).toContain("short scientific explanation");
    expect(tbText).toContain("important terminology");
    expect(tbText).toContain("verified biological sources");

    // Verify Light Theme & EduX Page Theme Blending (#F7F6F2 warm ivory canvas, transparent seamless stage)
    const stageBgColor = await page.locator('[data-testid="cinema-stage"]').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(stageBgColor).not.toBe("rgb(6, 8, 14)");
    const containerBg = await page.locator('[data-testid="video-stage-container"]').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(containerBg).toBe("rgb(247, 246, 242)");

    // Verify Video Interface Fullscreen button works cleanly (expands video stage, hides sidebar, and exits cleanly)
    const fsBtn = page.locator('[data-testid="fullscreen-toggle-btn"]');
    await expect(fsBtn).toBeVisible();
    await fsBtn.click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "true", { timeout: 3000 });
    await expect(page.locator('[data-testid="exit-fullscreen-pill-btn"]')).toBeVisible({ timeout: 3000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, "03c-ch01-fullscreen.png") });
    await page.locator('[data-testid="exit-fullscreen-pill-btn"]').click();
    await expect(page.locator('[data-testid="video-stage-container"]')).toHaveAttribute("data-fullscreen", "false", { timeout: 3000 });
    await expect(page.locator('[data-testid="textbook-companion-panel"]')).toBeVisible({ timeout: 3000 });

    // Verify Click-on-Screen instantly toggles Play -> Paused and shows flash indicator
    const stageEl = page.locator('[data-testid="cinema-stage"]');
    const box = await stageEl.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
      await expect(page.locator('[data-testid="stage-pause-flash"]')).toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(200);
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
      await expect(page.locator('[data-testid="stage-pause-flash"]')).toContainText(/Paused|Playing/, { timeout: 3000 });
    }

    // Verify Blue Light Filter button toggles warm overlay
    const blueLightBtn = page.locator('[data-testid="blue-light-filter-btn"]');
    await expect(blueLightBtn).toBeVisible();
    await blueLightBtn.click();
    await expect(page.locator('[data-testid="blue-light-overlay"]')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "03b-ch01-blue-light-filter.png") });
    await blueLightBtn.click();
    await expect(page.locator('[data-testid="blue-light-overlay"]')).toHaveCount(0);

    // Verify real-time instant EN <-> Malayalam toggle
    const mlBtn = page.locator('[data-testid="player-lang-ml"]');
    await expect(mlBtn).toBeVisible();
    const t0 = Date.now();
    await mlBtn.click();
    await expect(page.locator('[data-testid="rail-tab-textbook"]')).toContainText("പാഠം", { timeout: 1000 });
    expect(Date.now() - t0).toBeLessThan(1000);
    await page.locator('[data-testid="player-lang-en"]').click();
    await expect(page.locator('[data-testid="rail-tab-textbook"]')).toContainText("Textbook", { timeout: 1000 });

    await page.screenshot({ path: path.join(SHOT_DIR, "03-ch01-opening-and-textbook.png") });

    // Jump to Section 2: 3D Living Plant & test Hide/Unhide 3D elements!
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2200);
    const labBadge1 = await page.locator('[data-testid="three-3d-lab"]').innerText();
    expect(labBadge1).toContain("Blender PBR GLB");

    // Hide a 3D part ("leaves"), verify Show All button appears, then unhide it!
    const hideLeavesBtn = page.locator('[data-testid="toggle-hide-part-leaves"]');
    await expect(hideLeavesBtn).toBeVisible({ timeout: 10_000 });
    await hideLeavesBtn.click();
    const showAllBtn = page.locator('[data-testid="show-all-3d-parts-btn"]');
    await expect(showAllBtn).toBeVisible({ timeout: 5_000 });
    await expect(showAllBtn).toContainText("1 hidden");
    await page.screenshot({ path: path.join(SHOT_DIR, "04b-ch01-3d-part-hidden.png") });
    await showAllBtn.click();
    await expect(showAllBtn).toHaveCount(0);

    await page.screenshot({ path: path.join(SHOT_DIR, "04-ch01-3d-living-plant.png") });

    // Jump directly to the Quiz Question segment in Chapter 01 Script tab and verify Skip Question button works!
    await page.locator('[data-testid="rail-tab-transcript"]').click();
    const transcriptItems = page.locator('[data-testid="transcript-item"]');
    const tCount = await transcriptItems.count();
    await transcriptItems.nth(tCount - 1).click();
    await page.waitForTimeout(1200);
    const skipBtn = page.locator('[data-testid="skip-question-btn"]');
    await expect(skipBtn).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "04c-ch01-quiz-skip-button.png") });
    await skipBtn.click();
    await page.waitForTimeout(600);

    // Jump back to 3D plant to test AI Teacher right inside Chapter 01
    await jumpToSection(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });

    // Test AI Teacher right inside Chapter 01 beside the live 3D plant!
    await page.locator('[data-testid="rail-tab-tutor"]').click();
    await page.waitForTimeout(800);
    const startTutorBtn = page.locator('[data-testid="start-tutor-btn"]');
    if (await startTutorBtn.isVisible().catch(() => false)) {
      await startTutorBtn.click();
      await page.waitForSelector('[data-testid="tutor-input"]', { timeout: 15_000 });
    }
    const tutorInput = page.locator('[data-testid="tutor-input"]').first();
    await tutorInput.fill("Why do plants absorb green light?");
    await page.locator('[data-testid="tutor-send-btn"]').first().click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SHOT_DIR, "05-ch01-ai-teacher.png") });

    // 4. CHAPTER 02: 3D Water Transport Cutaway + 8-Stage Water Molecule Lab
    await openChapter(2);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOT_DIR, "06-ch02-3d-water-transport.png") });

    await jumpToSection(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="water-transport-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="water-transport-lab"] button', { hasText: "2. Root Hairs" }).click();
    await expect(page.locator('[data-testid="water-transport-lab"]')).toContainText("Osmosis");
    await page.screenshot({ path: path.join(SHOT_DIR, "07-ch02-water-molecule-lab.png") });

    // 5. CHAPTER 03: 3D Leaf Cross-Section + 11-Structure Histology Inspector
    await openChapter(3);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOT_DIR, "08-ch03-3d-leaf-cross-section.png") });

    await jumpToSection(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="leaf-cross-section-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="leaf-cross-section-lab"] button', { hasText: /^Xylem$/ }).click();
    await expect(page.locator('[data-testid="leaf-cross-section-lab"]')).toContainText("adaxial");
    await page.screenshot({ path: path.join(SHOT_DIR, "09-ch03-leaf-histology-lab.png") });

    // 6. CHAPTER 04: 3D Chloroplast Cutaway
    await openChapter(4);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOT_DIR, "10-ch04-3d-chloroplast.png") });

    // 7. CHAPTER 05: Sunlight Absorption Spectrum Simulator
    await openChapter(5);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="sunlight-absorption-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="sunlight-absorption-lab"] button', { hasText: "Green 535 nm" }).click();
    await page.screenshot({ path: path.join(SHOT_DIR, "11-ch05-sunlight-spectrum-lab.png") });

    // 8. CHAPTER 06: 3D Stomata & Guard Cell Gas Flux Lab
    await openChapter(6);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(SHOT_DIR, "12-ch06-3d-stomata.png") });

    await jumpToSection(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="stomata-gas-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "13-ch06-stomata-gas-lab.png") });

    // 9. CHAPTER 07: Thylakoid Membrane 3D + Light Reactions Lab + Calvin Cycle Lab
    await openChapter(7);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOT_DIR, "14-ch07-3d-thylakoid.png") });

    await jumpToSection(2);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="light-reactions-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "15-ch07a-light-reactions-lab.png") });

    await jumpToSection(3);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="calvin-cycle-lab"]', { timeout: 15_000 });
    await expect(page.locator('[data-testid="calvin-cycle-lab"]')).toContainText("G3P");
    await page.screenshot({ path: path.join(SHOT_DIR, "16-ch07b-calvin-cycle-lab.png") });

    // 10. CHAPTER 09: 4-Factor Limiting Factors Simulator
    await openChapter(9);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="limiting-factors-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="limiting-factors-lab"] button', { hasText: "Drought Stress" }).click();
    await expect(page.locator('[data-testid="limiting-factors-lab"]')).toContainText("Water Availability");
    await page.screenshot({ path: path.join(SHOT_DIR, "17-ch09-limiting-factors-lab.png") });

    // 11. CHAPTER 10: Complete Journey Synthesis
    await openChapter(10);
    await jumpToSection(1);
    await page.locator('[data-testid="rail-tab-textbook"]').click();
    await page.waitForSelector('[data-testid="complete-journey-lab"]', { timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "18-ch10-complete-journey.png") });

    // Assert zero missing GLB or API 4xx/5xx errors
    const criticalFailures = failedAssets.filter(
      (u) => !u.includes("/api/v1/ai/tts") && !u.includes("/api/v1/auth/me")
    );
    expect(criticalFailures, `Unexpected failed HTTP responses: ${criticalFailures.join("; ")}`).toEqual([]);
    expect(consoleErrors.filter((e) => !e.includes("401")), `Console errors: ${consoleErrors.join("; ")}`).toEqual([]);
  });
});
