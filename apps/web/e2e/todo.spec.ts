import { expect, test } from "@playwright/test";

const validRefreshToken = "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMDI0NDQ4MDB9.";

const rotatedRefreshToken = "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMzM5ODA4MDB9.";

test("adds and completes a todo", async ({ page }) => {
  await page.route("**/api/users/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "user-1",
        email: "user@example.com",
        name: "Todo User",
        role: "user",
        created_at: "2026-12-01T00:00:00Z",
      }),
    });
  });

  await page.goto("/login");
  await page.evaluate((refreshToken) => {
    document.cookie = "accessToken=playwright-token; path=/; SameSite=Lax";
    document.cookie = `refreshToken=${refreshToken}; path=/; SameSite=Lax`;
  }, validRefreshToken);
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Todo" })).toBeVisible();
  const input = page.getByLabel("New todo");
  const addButton = page.getByRole("button", { name: "Add todo" });

  await input.fill("   ");
  await expect(page.getByRole("alert")).toHaveText("Enter a todo title.");
  await expect(addButton).toBeDisabled();

  await input.fill("Playwright setup");
  await expect(addButton).toBeEnabled();
  await page.getByRole("button", { name: "Add todo" }).click();

  const checkbox = page.getByRole("checkbox", { name: "Playwright setup" });
  await expect(checkbox).toBeVisible();
  await checkbox.check();
  await expect(page.getByText("Playwright setup")).toHaveClass(/line-through/);
});

test("shows the API error when login fails", async ({ page }) => {
  await page.route("**/api/auth/login", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Email or password is incorrect." }),
    });
  });

  await page.goto("/login");
  await page.getByLabel("Email").fill("user@example.com");
  await page
    .getByRole("textbox", { name: "Password" })
    .fill("incorrect-password");
  await page.getByRole("button", { name: "Login" }).click();

  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
});

test("refreshes an expired access token before entering a protected route", async ({
  page,
}) => {
  let userInfoRequests = 0;
  let refreshRequests = 0;
  let refreshedAuthorizationSeen = false;

  await page.route("**/api/users/me", async (route) => {
    userInfoRequests += 1;
    const requestHeaders = await route.request().allHeaders();
    if (!requestHeaders.authorization?.endsWith("fresh-access-token")) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Not authenticated" }),
      });
      return;
    }

    refreshedAuthorizationSeen = true;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "user-1",
        email: "user@example.com",
        name: "Todo User",
        role: "user",
        created_at: "2026-12-01T00:00:00Z",
      }),
    });
  });

  await page.route("**/api/auth/refresh", async (route) => {
    refreshRequests += 1;
    expect(route.request().postDataJSON()).toEqual({
      refresh_token: validRefreshToken,
    });
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        access_token: "fresh-access-token",
        refresh_token: rotatedRefreshToken,
        token_type: "bearer",
        user: {
          id: "user-1",
          email: "user@example.com",
          name: "Todo User",
          role: "user",
          created_at: "2026-12-01T00:00:00Z",
        },
      }),
    });
  });

  await page.goto("/login");
  await page.evaluate((refreshToken) => {
    document.cookie = "accessToken=expired-access-token; path=/; SameSite=Lax";
    document.cookie = `refreshToken=${refreshToken}; path=/; SameSite=Lax`;
  }, validRefreshToken);
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Todo" })).toBeVisible();
  await expect.poll(() => refreshedAuthorizationSeen).toBe(true);
  expect(userInfoRequests).toBeGreaterThanOrEqual(2);
  expect(refreshRequests).toBe(1);
  await expect
    .poll(() => page.evaluate(() => document.cookie))
    .toContain(`refreshToken=${rotatedRefreshToken}`);
});

test("redirects unauthenticated users from protected routes to login", async ({
  page,
}) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Login to your account" }),
  ).toBeVisible();
});
