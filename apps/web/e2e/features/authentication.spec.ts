import { expect, test } from "@playwright/test";
import {
  rotatedRefreshToken,
  validRefreshToken,
} from "../helpers/authenticated";
import { mockTodoApi, openTodoDashboard } from "../helpers/todo";

test.describe("authentication", () => {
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

    await expect(
      page.getByText("Email or password is incorrect."),
    ).toBeVisible();
  });

  test("refreshes an expired access token before entering a protected route", async ({
    page,
  }) => {
    let userInfoRequests = 0;
    let refreshRequests = 0;
    let refreshedAuthorizationSeen = false;

    await mockTodoApi(page, []);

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
      document.cookie =
        "accessToken=expired-access-token; path=/; SameSite=Lax";
      document.cookie = `refreshToken=${refreshToken}; path=/; SameSite=Lax`;
    }, validRefreshToken);
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Todo" })).toBeVisible();
    await expect.poll(() => refreshedAuthorizationSeen).toBe(true);
    expect(userInfoRequests).toBeGreaterThanOrEqual(2);
    expect(refreshRequests).toBe(1);
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .toContain(`refreshToken=${rotatedRefreshToken}`);
  });

  test("redirects protected routes to login without authentication", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Login to your account" }),
    ).toBeVisible();
  });

  test("revokes the refresh token when signing out", async ({ page }) => {
    await mockTodoApi(page, []);
    let logoutPayload: unknown;
    await page.route("**/api/auth/logout", async (route) => {
      logoutPayload = route.request().postDataJSON();
      await route.fulfill({ status: 204 });
    });

    await openTodoDashboard(page);
    await page
      .getByRole("button", { name: "Open account menu for Todo User" })
      .click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect(logoutPayload).toEqual({ refresh_token: validRefreshToken });
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .not.toContain("accessToken=");
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .not.toContain("refreshToken=");
  });
});
