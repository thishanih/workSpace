import type { Page, Route } from "@playwright/test";

export const validRefreshToken =
  "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMDI0NDQ4MDB9.";
export const rotatedRefreshToken =
  "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMzM5ODA4MDB9.";

async function fulfillJson(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

export async function openAuthenticatedDashboard(page: Page) {
  await page.route("**/api/users/me", async (route) => {
    await fulfillJson(route, 200, {
      id: "user-1",
      email: "user@example.com",
      name: "Todo User",
      role: "user",
      workspace_id: "workspace-1",
      created_at: "2026-12-01T00:00:00Z",
    });
  });

  await page.goto("/login");
  await page.evaluate((refreshToken) => {
    document.cookie = "accessToken=playwright-token; path=/; SameSite=Lax";
    document.cookie = `refreshToken=${refreshToken}; path=/; SameSite=Lax`;
  }, validRefreshToken);
  await page.goto("/");
}
