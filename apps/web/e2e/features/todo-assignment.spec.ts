import { expect, test } from "@playwright/test";
import {
  mockTodoApi,
  openTodoDashboard,
  type TodoFixture,
} from "../helpers/todo";

test("selects, wraps, and updates multiple workspace todo assignees", async ({
  page,
}) => {
  const todos: TodoFixture[] = [];
  const todoRequests: { method: string; url: string; body: unknown }[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes("/api/todos/") &&
      ["PATCH", "PUT"].includes(request.method())
    ) {
      todoRequests.push({
        method: request.method(),
        url: request.url(),
        body: request.postDataJSON(),
      });
    }
  });
  await mockTodoApi(page, todos);
  await openTodoDashboard(page);

  await page.getByRole("button", { name: "Add todo" }).click();
  await page.getByLabel("Title").fill("Assigned from form");
  await page.getByRole("combobox", { name: "Assign users" }).click();
  const memberSelectContent = page.locator('[data-slot="select-content"]');
  await expect(memberSelectContent).toBeVisible();
  await page.getByRole("option", { name: "Todo User" }).click();
  await page.getByRole("option", { name: "Assignee User" }).click();
  await page.getByRole("option", { name: "Workspace Member 3" }).click();
  const lastMemberOption = page.getByRole("option", {
    name: "Workspace Member 12",
  });
  await lastMemberOption.scrollIntoViewIfNeeded();
  expect(
    await memberSelectContent.evaluate((content) => content.scrollTop),
  ).toBeGreaterThan(0);
  await lastMemberOption.click();
  const titleHeight = await page
    .getByLabel("Title")
    .evaluate((input) => input.getBoundingClientRect().height);
  const selectHeight = await page
    .getByRole("combobox", { name: "Assign users" })
    .evaluate((select) => select.getBoundingClientRect().height);
  expect(selectHeight).toBeGreaterThan(titleHeight);
  await page.getByRole("button", { name: "Create todo" }).click();

  const card = page
    .locator("article")
    .filter({ hasText: "Assigned from form" });
  await expect(card.getByRole("img", { name: "Todo User" })).toBeVisible();
  await expect(card.getByRole("img", { name: "Assignee User" })).toBeVisible();
  await expect(
    card.getByRole("img", { name: "Workspace Member 3" }),
  ).toBeVisible();
  const additionalAssignee = card.getByRole("button", {
    name: "1 additional assignee",
  });
  await additionalAssignee.hover();
  await expect(
    page.locator('[data-slot="tooltip-content"][data-open]'),
  ).toHaveText("Workspace Member 12");
  await card
    .getByRole("button", { name: "Todo actions for Assigned from form" })
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();

  const editDialog = page.getByRole("dialog", { name: "Edit todo" });
  await editDialog.getByRole("combobox", { name: "Assign users" }).click();
  await expect(page.getByRole("option", { name: "Todo User" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByRole("option", { name: "Assignee User" }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("option", { name: "Assignee User" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(card.getByRole("img", { name: "Todo User" })).toBeVisible();
  await expect(card.getByRole("img", { name: "Assignee User" })).toHaveCount(0);
  await expect(
    card.getByRole("img", { name: "Workspace Member 12" }),
  ).toBeVisible();
  expect(
    todoRequests.filter((request) => request.method === "PUT"),
  ).toHaveLength(0);
  expect(
    todoRequests.find(
      (request) =>
        request.method === "PATCH" && request.url.endsWith("/todos/todo-1"),
    )?.body,
  ).toEqual({
    title: "Assigned from form",
    description: null,
    assignee_ids: ["user-1", "user-12", "user-3"],
  });
});
