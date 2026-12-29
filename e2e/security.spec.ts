// Security regression tests. Written before the fix (replica-test fix loop: failing test first).
// S1: the session secret used to fall back to a value written in the source code, so anyone
// could forge a session cookie for any user id.
import { test, expect } from "./fixtures";
import crypto from "crypto";

const CODE_DEFAULT = "dev-secret-change-me-please";

test.describe("sessions", () => {
  test("S1 a cookie signed with the public default secret is rejected", async ({ page }) => {
    // Create a real account to learn a real user id.
    await page.goto("/register");
    const stamp = Date.now();
    await page.getByLabel("Display name").fill(`sec ${stamp}`);
    await page.getByLabel("Email").fill(`sec-${stamp}@example.com`);
    await page.getByLabel("Password").fill("secret123");
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.waitForURL("/");
    const me = await (await page.request.get("/api/me")).json();
    const userId: string = me.user.id;

    // Forge a cookie with the value that is in the source code.
    const sig = crypto.createHmac("sha256", CODE_DEFAULT).update(userId).digest("base64url");
    const forged = `${userId}.${sig}`;

    const res = await page.request.get("/api/me", {
      headers: { cookie: `rt_session=${forged}` },
      failOnStatusCode: false,
    });
    const body = await res.json();
    expect(body.user, "forged session must not be accepted").toBeNull();
  });

  test("S1b session cookie is HttpOnly and SameSite=Lax", async ({ request }) => {
    const stamp = Date.now();
    const res = await request.post("/api/auth/register", {
      data: { email: `cookie-${stamp}@example.com`, password: "secret123", displayName: `cookie ${stamp}` },
    });
    const setCookie = res.headers()["set-cookie"] || "";
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });
});
