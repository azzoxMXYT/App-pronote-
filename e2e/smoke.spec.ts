// Every public screen renders and passes the accessibility scan.
import { test, expect, axeScreen } from "./fixtures";

const screens = ["/", "/login", "/register", "/search?q=test", "/upload", "/manage"];
for (const path of screens) {
  test(`screen ${path} loads and is accessible`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBeLessThan(400);
    await axeScreen(page, path);
  });
}
