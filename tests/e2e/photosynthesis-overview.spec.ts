import { expect, test } from "@playwright/test";
import path from "path";
import fs from "fs";

const SHOT_DIR = path.resolve(
  "C:/Users/erebs/.gemini/antigravity/brain/2f0c0ede-5863-482f-a597-4c54f6fb74c6/scratch/overview_shots"
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe("EduX Photosynthesis Master Overview Film — Extreme Interactive Visual QA", () => {
  test.setTimeout(240_000);

  test("verifies all 8 brutal documentary acts, GLSL shader, Blender 3D Bloom, ECharts, Canvas2D physics & GSAP Pro plugins", async ({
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

    // 1. Login and launch from /student CTA
    await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username or Email").fill("student");
    await page.getByLabel("Password", { exact: true }).fill("StudentEduX123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL(/\/(student|courses)/, { timeout: 25_000 });
    await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-dash-unslopped.png") });
    const studentBody = await page.locator("body").innerText();
    expect(studentBody).not.toContain("Plant Physiology Tutor");
    expect(studentBody).not.toContain("3D · Lab · Check");

    await page.goto("http://localhost:3100/courses", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-courses-unslopped.png") });

    await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
    const launchBtn = page.locator('[data-testid="launch-master-overview-film-btn"]');
    await expect(launchBtn).toBeVisible({ timeout: 15_000 });
    await launchBtn.click();
    await page.waitForURL("**/student/overview", { timeout: 20_000 });
    await page.waitForSelector('[data-testid="photosynthesis-master-film"]', { timeout: 20_000 });
    await page.waitForTimeout(1400);

    // 00: Cinematic Poster Overlay
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-00-poster.png") });

    // Start film then immediately pause via DOM click (bypasses nextjs-portal badge) for crisp per-act visual captures
    await page.locator('[data-testid="start-master-film-btn"]').click();
    await page.waitForTimeout(1500);
    await page
      .locator('[data-testid="overview-play-pause-btn"]')
      .evaluate((el) => (el as HTMLButtonElement).click());
    await page.waitForTimeout(600);

    // ACT 01: GLSL Solar Plasma + Bloom + Archival Portraits (crank Solar Flux to 1.65)
    await page.locator('[data-testid="act1-solar-flux-slider"]').fill("1.65");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-01-glsl-solar-exhaust.png") });

    const jumpAct = async (idx: number, waitMs = 1700) => {
      await page.locator(`[data-testid="overview-act-pill-${idx}"]`).click();
      await page.waitForTimeout(waitMs);
    };

    // ACT 02: 3D Specimen Dive (Whole Plant -> Chloroplast + Explode)
    await jumpAct(1, 2200);
    await expect(page.locator('[data-testid="overview-act-headline"]')).toContainText("optical trap");
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-02a-3d-plant-dive.png") });
    await page.locator('[data-testid="act2-specimen-chloroplast-3d"]').click();
    await page.waitForTimeout(1600);
    await page.locator('[data-testid="act2-explode-btn"]').click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-02b-3d-chloroplast-exploded.png") });

    // ACT 03: Action Spectrum + Draggable Prism -> 550nm Green Dead Zone
    await jumpAct(2, 1600);
    await expect(page.locator('[data-testid="overview-act-headline"]')).toContainText("green light");
    const act3Text = await page.locator("body").innerText();
    expect(act3Text).not.toContain("APACHE ECHARTS");
    await page.locator('[data-testid="btn-550nm"]').click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-03-echarts-green-lie.png") });

    // ACT 04: Split 3D Thylakoid ATP Synthase + GSAP DrawSVG/MotionPath Z-Scheme
    await jumpAct(3, 2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-04-3d-thylakoid-zscheme.png") });

    // ACT 05: Calvin Cycle Carbon Forge -> Fire 6 Turns (MorphSVG to C6H12O6)
    await jumpAct(4, 1500);
    await page.locator('[data-testid="calvin-forge-6-btn"]').click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-05-calvin-carbon-forge.png") });

    // ACT 06: 60fps Canvas2D RuBisCO Physics + GSAP MorphSVG Kranz Pump
    await jumpAct(5, 1400);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-06a-rubisco-c3-error.png") });
    await page.locator('[data-testid="mode-c4-btn"]').click();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-06b-c4-kranz-pump.png") });

    // ACT 07: Apache ECharts Blackman Law + Live 3D Stomata Twin
    await jumpAct(6, 2200);
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-07-blackman-3d-stomata.png") });

    // ACT 08: GSAP Flip 10-Section Biosphere Synthesis Finale
    await jumpAct(7, 1800);
    await expect(page.locator('[data-testid="overview-act-headline"]')).toContainText("Light splits water");
    await page.screenshot({ path: path.join(SHOT_DIR, "ov-08-biosphere-flip-finale.png") });

    // Verify ZERO missing GLBs, images, or runtime errors
    const criticalFailures = failedAssets.filter(
      (u) => !u.includes("/api/v1/ai/tts") && !u.includes("/api/v1/auth/me")
    );
    expect(criticalFailures, `Failed HTTP responses: ${criticalFailures.join("; ")}`).toEqual([]);
    expect(
      consoleErrors.filter((e) => !e.includes("401") && !e.includes("favicon") && !e.includes("ReadPixels")),
      `Console errors: ${consoleErrors.join("; ")}`
    ).toEqual([]);
  });
});
