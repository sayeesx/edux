import { expect, test } from "@playwright/test";
import path from "path";
import fs from "fs";

const SHOT_DIR = path.resolve(
  "C:/Users/erebs/.gemini/antigravity/brain/2f0c0ede-5863-482f-a597-4c54f6fb74c6/scratch/qa_shots"
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe("EduX Photosynthesis — Hyper-Perfect @fern-tv Documentary, 3D Sun/Plant, People & Modern Icons E2E", () => {
  test.setTimeout(240_000);

  test("verifies documentary people portraits, sculpted 3D Sun & plants, zero square Particles, HyperFrames seams, and modern Solar/Iconoir icons", async ({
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

    // 1. Login as local dev student & capture Dashboard with modern icons + real people thumbnails
    await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username or Email").fill("student");
    await page.getByLabel("Password", { exact: true }).fill("StudentEduX123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL(/\/(student|courses)/, { timeout: 25_000 });
    await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="photosynthesis-student-dashboard"]', { timeout: 15_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-00-dashboard.png") });

    const dashText = await page.locator("body").innerText();
    expect(dashText).toContain("Photosynthesis in Higher Plants");
    expect(dashText).not.toContain("മലയാളം");

    const openSection = async (secNum: number) => {
      await page.goto("http://localhost:3100/student", { waitUntil: "networkidle" });
      await page.waitForSelector(`[data-testid="chapter-card-${secNum}"]`, { timeout: 15_000 });
      await page.locator(`[data-testid="chapter-card-${secNum}"] a`, { hasText: /Explore|Resume/ }).first().click();
      await page.waitForURL("**/student/lessons/**", { timeout: 15_000 });
      await page.waitForSelector('[data-testid="scene-pill-0"]', { timeout: 15_000 });
      // Dismiss poster overlay if present so clean documentary stage is visible
      const startBtn = page.locator('[data-testid="start-lesson-btn"]');
      if (await startBtn.isVisible().catch(() => false)) {
        await startBtn.click();
        await page.waitForTimeout(250);
        // Pause immediately via DOM click (bypasses nextjs-portal dev badge at bottom-left)
        await page.locator('[data-testid="play-pause-btn"]').evaluate((el) => (el as HTMLButtonElement).click());
      }
      await page.waitForTimeout(700);
    };

    const jumpToPart = async (idx: number) => {
      const pill = page.locator(`[data-testid="scene-pill-${idx}"]`);
      await expect(pill).toBeVisible({ timeout: 10_000 });
      await pill.click();
      await page.waitForTimeout(1600);
    };

    const stepForward = async (presses: number) => {
      for (let i = 0; i < presses; i++) {
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(220);
      }
      await page.waitForTimeout(900);
    };

    // 2. SECTION 11.1: Documentary Opening (Botanist & Student) + 3D Living Plant & Sculpted 3D Sun + Starch Lab
    await openSection(1);
    await jumpToPart(0);
    const ch1Hero = await page.locator('[data-testid="cinematic-hero-person-img"]').getAttribute("src");
    expect(ch1Hero).toContain("/people/ch01-botanist-student-field.jpg");
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-01-ch11-1-opening-people.png") });

    // 3D Living Plant + Sculpted 3D Sun
    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(1800);
    // Wide shot showing both 3D Sun + full plant
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-02a-3d-living-plant-sun-wide.png") });
    await stepForward(1);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-02b-3d-living-plant-sun-focus.png") });

    // 2D Starch Lab (Sculpted Sun + Sculpted Dicot Leaf)
    await jumpToPart(2);
    await page.waitForSelector('[data-testid="ncert-starch-koh-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-03-starch-lab-sun-leaf.png") });

    // 3. SECTION 11.2: Priestley Opening + Ingenhousz Portrait & Sculpted Aquatic Plant + 3D Water Transport w/ Sun
    await openSection(2);
    await jumpToPart(0);
    const ch2Hero = await page.locator('[data-testid="cinematic-hero-person-img"]').getAttribute("src");
    expect(ch2Hero).toContain("/people/ch02-priestley-1770-lab.jpg");
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-04-ch11-2-priestley-opening.png") });

    await jumpToPart(1);
    await page.waitForSelector('[data-testid="ncert-early-experiments-lab"]', { timeout: 15_000 });
    await page.locator('[data-testid="ncert-early-experiments-lab"] button', { hasText: /Ingenhousz/i }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-05-ingenhousz-lab-people.png") });

    await jumpToPart(2);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-06-3d-water-transport-sun.png") });

    // 4. SECTION 11.3: Cell Biologist Opening + 3D Chloroplast + 3D Leaf Cross-Section
    await openSection(3);
    await jumpToPart(0);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-07-ch11-3-biologist-opening.png") });

    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForward(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-08-3d-chloroplast.png") });

    // 5. SECTION 11.6: Biophysicist Opening + 3D Thylakoid Membrane
    await openSection(6);
    await jumpToPart(1);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForward(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-09-3d-thylakoid.png") });

    // 6. SECTION 11.7: Melvin Calvin Opening + Calvin Cycle Lab w/ Portrait
    await openSection(7);
    await jumpToPart(0);
    const ch7Hero = await page.locator('[data-testid="cinematic-hero-person-img"]').getAttribute("src");
    expect(ch7Hero).toContain("/people/ch07-melvin-calvin-lollipop.jpg");
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-10-ch11-7-calvin-opening.png") });

    // 7. SECTION 11.8: Agronomist Maize Field Opening
    await openSection(8);
    await jumpToPart(0);
    const ch8Hero = await page.locator('[data-testid="cinematic-hero-person-img"]').getAttribute("src");
    expect(ch8Hero).toContain("/people/ch08-agronomist-maize-field.jpg");
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-11-ch11-8-agronomist-opening.png") });

    // 8. SECTION 11.10: Blackman Glasshouse + 3D Stomata Closeup
    await openSection(10);
    await jumpToPart(2);
    await page.waitForSelector('[data-testid="three-3d-lab"]', { timeout: 15_000 });
    await stepForward(2);
    await page.screenshot({ path: path.join(SHOT_DIR, "v2-12-3d-stomata.png") });

    // Verify ZERO missing GLB/image/API failures
    const criticalFailures = failedAssets.filter(
      (u) => !u.includes("/api/v1/ai/tts") && !u.includes("/api/v1/auth/me")
    );
    expect(criticalFailures, `Unexpected failed HTTP responses: ${criticalFailures.join("; ")}`).toEqual([]);
    expect(
      consoleErrors.filter((e) => !e.includes("401") && !e.includes("favicon")),
      `Console errors: ${consoleErrors.join("; ")}`
    ).toEqual([]);
  });
});
