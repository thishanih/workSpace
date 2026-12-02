import { expect, test } from "@playwright/test";

test("adds and completes a todo", async ({ page }) => {
  await page.goto("/");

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
