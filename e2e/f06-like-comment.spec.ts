// F06 Like and comment. F06-H1 like toggles, F06-H2 comment appears, F06-E1 empty comment
// blocked, F06-E2 signed-out vote goes to sign in, F06-E3 long comment accepted, F06-E4 emoji.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F06 like and comment", () => {
  test("F06-H1 like toggles and count updates", async ({ page }) => {
    await registerUser(page, "liker");
    await uploadVideo(page, `Like me ${Date.now()}`);
    const likeBtn = page.getByRole("button", { name: "Like", exact: true });
    await expect(likeBtn).toHaveAttribute("aria-pressed", "false");
    await likeBtn.click();
    await expect(likeBtn).toHaveAttribute("aria-pressed", "true");
    await expect(likeBtn).toHaveText(/1/);
    await likeBtn.click();
    await expect(likeBtn).toHaveAttribute("aria-pressed", "false");
    await axeScreen(page, "watch with votes");
  });

  test("F06-H2 comment is posted and listed first", async ({ page }) => {
    await registerUser(page, "commenter");
    await uploadVideo(page, `Talk to me ${Date.now()}`);
    await page.getByPlaceholder("Add a comment…").fill("First!");
    await page.getByRole("button", { name: "Comment", exact: true }).click();
    await expect(page.getByText("First!")).toBeVisible();
    await expect(page.getByPlaceholder("Add a comment…")).toHaveValue("");
  });

  test("F06-E1 empty comment cannot be posted", async ({ page }) => {
    await registerUser(page, "emptyc");
    await uploadVideo(page, `Quiet ${Date.now()}`);
    await page.getByPlaceholder("Add a comment…").fill("   ");
    await expect(page.getByRole("button", { name: "Comment", exact: true })).toHaveCount(0);
  });

  test("F06-E2 signed-out like goes to sign in", async ({ page }) => {
    await registerUser(page, "owner6");
    const id = await uploadVideo(page, `Guest like ${Date.now()}`);
    await page.request.post("/api/auth/logout");
    await page.goto(`/watch/${id}`);
    await page.getByRole("button", { name: "Like", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("F06-E3/E4 long and emoji comments are stored intact", async ({ page }) => {
    await registerUser(page, "longc");
    await uploadVideo(page, `Long text ${Date.now()}`);
    const body = "Émoji test 🎉 " + "x".repeat(400);
    await page.getByPlaceholder("Add a comment…").fill(body);
    await page.getByRole("button", { name: "Comment", exact: true }).click();
    await expect(page.getByText(body)).toBeVisible();
  });
});
