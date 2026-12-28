import { expect, test } from "@playwright/test";

test.describe("EduX End-to-End Platform Workflows (Student, Teacher, Parent & Mobile PWA)", () => {
  test("Student workflow: video-style lesson plays, resumes, branches on choices and selections, grades quizzes", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const uid = Math.random().toString(36).slice(2, 8);
    await page.goto("/register");

    await page.getByTestId("role-tab-student").click();
    await page.locator("#reg-name").fill("Ananya Nair");
    await page.locator("#reg-username").fill(`ananya_${uid}`);
    await page.locator("#reg-password").fill("StudentPass123");
    await page.getByTestId("next-parent-step-btn").click();
    await page.locator("#reg-p-name").fill("Deepa Nair");
    await page.locator("#reg-p-email").fill(`deepa_${uid}@example.com`);
    await page.locator("#reg-p-pass").fill("ParentStrong123!");
    await page.getByTestId("parent-consent-checkbox").check();

    await page.getByTestId("complete-student-signup-btn").click();
    await expect(page).toHaveURL(/\/student/);
    await expect(page.getByText(/Ananya Nair/i).first()).toBeVisible();

    // Open the Water Cycle lesson
    const waterCard = page
      .locator("[data-testid^='lesson-card-']")
      .filter({ hasText: /The Water Cycle & States of Water/i })
      .first();
    await waterCard.getByRole("button", { name: /Start Interactive Lesson/i }).click();
    await expect(page).toHaveURL(/\/student\/lessons\//);

    const stage = page.getByTestId("cinema-stage");
    await expect(stage).toBeVisible();

    // Start playback like a video; clock advances
    await page.getByTestId("start-lesson-btn").click();
    await expect(page.getByTestId("play-pause-btn")).toHaveAttribute("aria-label", "Pause");

    // Skip to next scene, then reload: lesson resumes at the saved scene
    await expect(page.getByText(/Scene 1 of 6/i)).toBeVisible();
    await page.getByTestId("complete-and-next-scene-btn").click();
    await expect(page.getByText(/Scene 2 of 6/i)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Scene 2 of 6/i)).toBeVisible();

    // Branching on a learner choice: jump to the choice point, pick, and the video continues with a tailored example
    await page.getByTestId("transcript-item").filter({ hasText: /Which of these is most like your everyday life/i }).first().click();
    await stage.getByTestId("choice-outdoors").click();
    await expect(stage.getByText(/Your example: Rainwater in a Kerala courtyard/i)).toBeVisible({ timeout: 30000 });

    // Branching on a selected element: tap a diagram part and the video zooms in on it
    await page.getByTestId("transcript-item").filter({ hasText: /Tap any part to zoom in/i }).first().click();
    await stage.getByTestId("select-element-evaporation").first().click();
    await expect(stage.getByTestId("spotlight-visual")).toBeVisible({ timeout: 15000 });

    // 3D model segment renders inside the video stage
    await page.getByTestId("transcript-item").filter({ hasText: /Drag to rotate, scroll or pinch to zoom/i }).first().click();
    await expect(stage.getByTestId("three-3d-canvas")).toBeVisible({ timeout: 15000 });

    // Quick check is graded by the server and inserts a feedback segment
    await page.getByTestId("transcript-item").filter({ hasText: /tiny water droplets appear on the outside/i }).first().click();
    await stage.getByRole("button", { name: /cooled and condensed on the cold surface/i }).click();
    await expect(stage.getByTestId("question-feedback")).toContainText(/Correct/i, { timeout: 15000 });

    // Ask the AI tutor: pauses the video and opens the live tutor board
    await page.getByTestId("ask-me-btn").click();
    await expect(page.getByRole("region", { name: /Interactive 3D and 2D Teaching Smartboard/i })).toBeVisible();
    await page.getByTestId("tab-3d-lab").click();
    await expect(page.getByTestId("three-3d-canvas")).toBeVisible();
    await page.getByTestId("toggle-exploded-3d").click();
    await page.getByTestId("tab-sketchboard").click();
    await expect(page.getByTestId("konva-2d-layer")).toBeVisible();
    await page.getByTestId("tab-2d-lab").click();
    await expect(page.getByTestId("interactive-diagram-layer")).toBeVisible();
    await page.getByTestId("start-tutor-btn").click();
    await page.getByTestId("tutor-input").fill("Can you explain this concept simply?");
    await page.getByTestId("tutor-send-btn").click();
    await expect(page.getByTestId("live-tutor-panel")).toContainText(/EduX AI Tutor/i);
    await page.getByTestId("end-tutor-btn").click();
    await page.getByTestId("close-tutor-board-btn").click();
    await expect(stage).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("Teacher workflow: register, generate structured AI lesson draft, review in studio, and publish with zero pageerrors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const uid = Math.random().toString(36).slice(2, 8);
    await page.goto("/register");

    await page.getByTestId("role-tab-teacher").click();
    await page.locator("#reg-name").fill("Prof. Varma");
    await page.locator("#reg-username").fill(`varma_${uid}`);
    await page.locator("#reg-email").fill(`varma_${uid}@school.edu`);
    await page.locator("#reg-password").fill("TeacherPass123!");
    await page.getByRole("button", { name: /Create teacher Account/i }).click();

    await expect(page).toHaveURL(/\/teacher/);
    await page.getByTestId("open-ai-generator-btn").click();

    await page.locator("#ai-topic").fill("Monsoon Evaporation and Clouds");
    await page.getByRole("button", { name: /Generate Lesson Draft/i }).click();

    const reviewBtn = page.getByTestId("review-generated-draft-btn");
    await expect(reviewBtn).toBeVisible({ timeout: 45000 });
    await reviewBtn.click();

    await expect(page).toHaveURL(/\/teacher\/studio\//);
    await expect(page.getByText(/DRAFT/i).first()).toBeVisible();

    await page.getByTestId("studio-publish-btn").click();
    await expect(page.getByText(/PUBLISHED/i).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("Parent workflow: register, create child profile, toggle microphone consent, and execute DPDP account deletion with zero pageerrors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const uid = Math.random().toString(36).slice(2, 8);
    await page.goto("/register");

    await page.getByTestId("role-tab-parent").click();
    await page.locator("#reg-name").fill("Rajesh Menon");
    await page.locator("#reg-username").fill(`rajesh_${uid}`);
    await page.locator("#reg-email").fill(`rajesh_${uid}@family.org`);
    await page.locator("#reg-password").fill("ParentPass123!");
    await page.getByRole("button", { name: /Create parent Account/i }).click();

    await expect(page).toHaveURL(/\/parent/);
    await page.getByTestId("add-child-toggle-btn").click();

    await page.getByPlaceholder("Child Display Name").fill("Dev Menon");
    await page.getByPlaceholder("Child Username").fill(`dev_${uid}`);
    await page.getByPlaceholder("Child Password (min 6 chars)").fill("ChildPass123");
    await page.getByTestId("submit-create-child-btn").click();

    await expect(page.getByText(/Dev Menon/i).first()).toBeVisible();

    const micBtn = page.getByTestId("toggle-mic-consent-btn");
    await expect(micBtn).toHaveText(/Allowed/i);
    await micBtn.click();
    await expect(micBtn).toHaveText(/Blocked/i);

    await page.getByTestId("request-delete-child-btn").click();
    await page.getByTestId("confirm-delete-child-btn").click();
    await expect(page.getByText(/permanently deleted/i)).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
