import { test as base, expect, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Every test gets the same guards from the replica-test rules:
 *  - fail on console errors
 *  - fail on any 5xx response
 *  - axe accessibility scan of each screen the test visits (serious + critical must be 0)
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      const serverErrors: string[] = [];
      page.on("console", (m) => {
        // Hydration/dev noise is not expected in production builds; only real errors count.
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("response", (r) => {
        if (r.status() >= 500) serverErrors.push(`${r.status()} ${r.url()}`);
      });
      await use();
      // A test may declare an expected status (e.g. the 404 of an unknown video) with
      // test.info().annotations.push({ type: "allow-console-status", description: "404" }).
      const allowed = test.info().annotations
        .filter((a) => a.type === "allow-console-status")
        .map((a) => a.description);
      const unexpected = errors.filter(
        (e) => !allowed.some((code) => e.includes(`status of ${code}`))
      );
      expect.soft(serverErrors, "5xx responses").toEqual([]);
      expect.soft(unexpected, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
export type { Page };

export async function axeScreen(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const bad = results.violations.filter((v) => ["serious", "critical"].includes(v.impact || ""));
  expect(
    bad.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help} — ${v.nodes
          .map((n) => n.html.slice(0, 120))
          .join(" | ")}`
    ),
    `axe on ${label}`
  ).toEqual([]);
}

let counter = 0;
/** Unique account per test so runs don't collide. */
export async function registerUser(page: Page, prefix = "tester") {
  counter += 1;
  const stamp = `${Date.now()}-${counter}`;
  const creds = {
    email: `${prefix}-${stamp}@example.com`,
    password: "secret123",
    displayName: `${prefix} ${stamp.slice(-4)}`,
  };
  await page.goto("/register");
  await page.getByLabel("Display name").fill(creds.displayName);
  await page.getByLabel("Email").fill(creds.email);
  await page.getByLabel("Password").fill(creds.password);
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.waitForURL("/");
  return creds;
}

// Generate with scripts/make-test-media.sh (TEST_MEDIA_DIR overrides the location).
const MEDIA = process.env.TEST_MEDIA_DIR || "/tmp/seed";
export const SAMPLE_VIDEO = `${MEDIA}/v1.mp4`;
export const SAMPLE_THUMB = `${MEDIA}/t1.jpg`;

/** Uploads a video through the real UI and returns its watch id. */
export async function uploadVideo(page: Page, title: string, category = "Tech") {
  await page.goto("/upload");
  await page.locator('input[type="file"][accept^="video"]').setInputFiles(SAMPLE_VIDEO);
  await page.getByLabel(/Title/).fill(title);
  await page.getByLabel("Category").selectOption(category);
  await page.getByRole("button", { name: "Publish" }).click();
  await page.waitForURL(/\/watch\//, { timeout: 60_000 });
  return page.url().split("/watch/")[1];
}
