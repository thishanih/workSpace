import { expect, test, type Page, type Route } from "@playwright/test";

const validRefreshToken = "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMDI0NDQ4MDB9.";
const rotatedRefreshToken = "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMzM5ODA4MDB9.";
const workspaceUsers = [
  { id: "user-1", name: "Todo User" },
  { id: "user-2", name: "Assignee User" },
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `user-${index + 3}`,
    name: `Workspace Member ${index + 3}`,
  })),
];

type TodoAssigneeFixture = { id: string; name: string };
type TodoAssigneeInput = TodoAssigneeFixture | TodoAssigneeFixture[] | null;

type TodoFixture = {
  id: string;
  creator: { id: string; name: string } | null;
  assignees: TodoAssigneeFixture[];
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "completed";
  created_at: string;
  updated_at: string;
};

function makeTodo(
  id: string,
  title: string,
  status: TodoFixture["status"],
  description: string | null = null,
  assignee: TodoAssigneeInput = null,
): TodoFixture {
  const assignees = Array.isArray(assignee)
    ? assignee
    : assignee
      ? [assignee]
      : [];

  return {
    id,
    creator: { id: "user-1", name: "Todo User" },
    assignees,
    title,
    description,
    status,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };
}

async function fulfillJson(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function mockTodoApi(
  page: Page,
  todos: TodoFixture[],
  options: { failTodoUpdate?: boolean; failTodoDelete?: boolean } = {},
) {
  await page.route("**/api/todos**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.method() === "GET") {
      const currentPage = Number(url.searchParams.get("page") ?? "1");
      const pageSize = Number(url.searchParams.get("page_size") ?? "20");
      const searchTerm =
        url.searchParams.get("search")?.trim().toLowerCase() ?? "";
      const matchingTodos = searchTerm
        ? todos.filter(
            (todo) =>
              todo.title.toLowerCase().includes(searchTerm) ||
              todo.description?.toLowerCase().includes(searchTerm),
          )
        : todos;
      const start = (currentPage - 1) * pageSize;
      await fulfillJson(route, 200, {
        items: matchingTodos.slice(start, start + pageSize),
        page: currentPage,
        page_size: pageSize,
        total: matchingTodos.length,
      });
      return;
    }

    if (request.method() === "POST") {
      const input = request.postDataJSON() as {
        title: string;
        description?: string | null;
        assignee_ids?: string[];
      };
      const created = makeTodo(
        `todo-${todos.length + 1}`,
        input.title,
        "pending",
        input.description ?? null,
        workspaceUsers.filter((user) => input.assignee_ids?.includes(user.id)),
      );
      todos.push(created);
      await fulfillJson(route, 201, created);
      return;
    }

    if (request.method() === "PATCH") {
      if (options.failTodoUpdate) {
        await fulfillJson(route, 500, { detail: "Unable to update todo." });
        return;
      }

      const todoId = url.pathname.split("/").at(-1);
      const todo = todos.find((item) => item.id === todoId);
      if (!todo) {
        await fulfillJson(route, 404, { detail: "Todo not found." });
        return;
      }

      const input = request.postDataJSON() as Partial<
        Pick<TodoFixture, "title" | "description" | "status">
      > & { assignee_ids?: string[] };
      const { assignee_ids: assigneeIds, ...todoFields } = input;
      Object.assign(todo, todoFields);
      if (assigneeIds !== undefined) {
        todo.assignees = workspaceUsers.filter((user) =>
          assigneeIds.includes(user.id),
        );
      }
      todo.updated_at = "2026-12-04T00:00:00Z";
      await fulfillJson(route, 200, todo);
      return;
    }

    if (request.method() === "DELETE") {
      if (options.failTodoDelete) {
        await fulfillJson(route, 500, { detail: "Unable to delete todo." });
        return;
      }

      const todoId = url.pathname.split("/").at(-1);
      const todoIndex = todos.findIndex((item) => item.id === todoId);
      if (todoIndex === -1) {
        await fulfillJson(route, 404, { detail: "Todo not found." });
        return;
      }

      todos.splice(todoIndex, 1);
      await route.fulfill({ status: 204, body: "" });
      return;
    }

    await route.fallback();
  });
}

async function openAuthenticatedDashboard(page: Page) {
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
  await page.route("**/api/users", async (route) => {
    await fulfillJson(route, 200, workspaceUsers);
  });

  await page.goto("/login");
  await page.evaluate((refreshToken) => {
    document.cookie = "accessToken=playwright-token; path=/; SameSite=Lax";
    document.cookie = `refreshToken=${refreshToken}; path=/; SameSite=Lax`;
  }, validRefreshToken);
  await page.goto("/");
}

test("searches todos by title or description", async ({ page }) => {
  await mockTodoApi(page, [
    makeTodo("todo-1", "Plan release", "pending", "Review the roadmap"),
    makeTodo("todo-2", "Write notes", "in_progress", "Release checklist"),
    makeTodo("todo-3", "Clean desk", "completed"),
  ]);
  const searchRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const searchTerm = url.searchParams.get("search");
    if (request.method() === "GET" && searchTerm) {
      searchRequests.push(searchTerm);
    }
  });
  await openAuthenticatedDashboard(page);

  const search = page.getByRole("searchbox", { name: "Search todos" });
  const addTodoButton = page.getByRole("button", { name: "Add todo" });
  const todoColumn = page.getByRole("region", { name: "To Do" });
  const inProgressColumn = page.getByRole("region", { name: "In Progress" });

  await expect(search).toHaveCSS("height", "40px");
  await expect(search).toHaveCSS("width", "256px");
  await expect(addTodoButton).toHaveCSS("height", "40px");

  await search.fill("RELEASE");
  await expect.poll(() => searchRequests).toContain("RELEASE");
  await expect(todoColumn.getByText("Plan release")).toBeVisible();
  await expect(inProgressColumn.getByText("Write notes")).toBeVisible();
  await expect(page.getByText("Clean desk")).toHaveCount(0);

  await search.fill("missing todo");
  await expect.poll(() => searchRequests).toContain("missing todo");
  await expect(page.getByText("Plan release")).toHaveCount(0);

  await search.fill("");
  await expect(page.getByText("Clean desk")).toBeVisible();
});

test("loads todos, creates a todo, and persists a dragged status change", async ({
  page,
}) => {
  const todos = [
    makeTodo("todo-1", "Draft todo", "pending", "A todo to move"),
    makeTodo("todo-2", "Active todo", "in_progress"),
    makeTodo("todo-3", "Finished todo", "completed"),
  ];
  await mockTodoApi(page, todos);
  await openAuthenticatedDashboard(page);

  await expect(
    page.getByRole("heading", { name: "Todo", exact: true }),
  ).toBeVisible();
  const todoColumn = page.getByRole("region", { name: "To Do" });
  const inProgressColumn = page.getByRole("region", { name: "In Progress" });
  const completedColumn = page.getByRole("region", { name: "Completed" });
  const draftCard = todoColumn
    .locator("article")
    .filter({ hasText: "Draft todo" });
  const draftTitleBackground = draftCard.getByTestId("todo-title-background");
  await expect(draftTitleBackground).toHaveCSS("background-image", "none");
  await expect(draftTitleBackground).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await expect(draftCard).toHaveCSS("background-image", "none");
  await expect(draftCard).toHaveCSS("background-color", "rgb(255, 255, 255)");

  const columnBottom = await todoColumn.evaluate(
    (column) => column.getBoundingClientRect().bottom,
  );
  const mainContentBottom = await page.getByRole("main").evaluate((main) => {
    const mainStyle = window.getComputedStyle(main);
    return (
      main.getBoundingClientRect().bottom -
      Number.parseFloat(mainStyle.paddingBottom)
    );
  });
  expect(columnBottom).toBeCloseTo(mainContentBottom, 0);
  await expect(todoColumn.getByText("Draft todo")).toBeVisible();
  await expect(inProgressColumn.getByText("Active todo")).toBeVisible();
  await expect(completedColumn.getByText("Finished todo")).toBeVisible();

  const openAddTodoButton = page.getByRole("button", { name: "Add todo" });
  await openAddTodoButton.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.mouse.click(10, 10);
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await openAddTodoButton.click();
  await expect(dialog).toBeVisible();

  const input = page.getByLabel("Title");
  const createButton = page.getByRole("button", { name: "Create todo" });

  await input.fill("   ");
  await createButton.click();
  await expect(page.getByRole("alert")).toHaveText("Enter a todo title.");

  await input.fill("Playwright setup");
  await page.getByLabel(/Description/).fill("API-backed task");
  await createButton.click();
  await expect(dialog).toBeHidden();

  const newCard = page
    .locator("article")
    .filter({ hasText: "Playwright setup" });
  await expect(todoColumn.getByText("Playwright setup")).toBeVisible();
  await expect(newCard.getByText("API-backed task")).toBeVisible();
  const titleBackground = newCard.getByTestId("todo-title-background");
  await expect(titleBackground).toHaveCSS("background-image", "none");
  await expect(titleBackground).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await expect(newCard).toHaveCSS("background-image", "none");
  await expect(newCard).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const titleBackgroundColor = await titleBackground.evaluate(
    (title) => window.getComputedStyle(title).backgroundColor,
  );

  await newCard.dragTo(inProgressColumn, {
    targetPosition: { x: 32, y: 64 },
  });
  await expect(inProgressColumn.getByText("Playwright setup")).toBeVisible();
  const movedCard = inProgressColumn
    .locator("article")
    .filter({ hasText: "Playwright setup" });
  await expect(movedCard.getByTestId("todo-title-background")).toHaveCSS(
    "background-color",
    titleBackgroundColor,
  );
  await page.reload();
  const reloadedCard = page
    .getByRole("region", { name: "In Progress" })
    .locator("article")
    .filter({ hasText: "Playwright setup" });
  await expect(reloadedCard.getByText("Playwright setup")).toBeVisible();
  await expect(reloadedCard.getByTestId("todo-title-background")).toHaveCSS(
    "background-color",
    titleBackgroundColor,
  );
});

test("creates and edits todos with selected workspace assignees", async ({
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
  await openAuthenticatedDashboard(page);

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

test("shows the assigned user and creation date in the todo card footer", async ({
  page,
}) => {
  const createdAt = "2026-12-01T00:00:00Z";
  const todos = [
    makeTodo("todo-1", "Assigned todo", "pending", null, [
      { id: "user-2", name: "Assigned User" },
      { id: "user-3", name: "Second Assignee" },
      { id: "user-5", name: "Third Assignee" },
      { id: "user-6", name: "Fourth Assignee" },
    ]),
    makeTodo("todo-3", "Single assignee todo", "pending", null, {
      id: "user-4",
      name: "Todo User",
    }),
    makeTodo("todo-2", "Unassigned todo", "pending"),
  ];
  await mockTodoApi(page, todos);
  await openAuthenticatedDashboard(page);

  const assignedCard = page
    .locator("article")
    .filter({ hasText: /^Assigned todo/ });
  const firstAvatar = assignedCard.getByRole("img", {
    name: "Assigned User",
  });
  await expect(firstAvatar).toBeVisible();
  const firstAvatarColor = await firstAvatar.evaluate(
    (avatar) => getComputedStyle(avatar).backgroundColor,
  );
  const secondAvatarColor = await assignedCard
    .getByRole("img", { name: "Second Assignee" })
    .evaluate((avatar) => getComputedStyle(avatar).backgroundColor);
  expect(firstAvatarColor).not.toBe(secondAvatarColor);
  const firstAvatarFace = firstAvatar.locator("boop-face");
  const secondAvatarFace = assignedCard
    .getByRole("img", { name: "Second Assignee" })
    .locator("boop-face");
  await expect(firstAvatarFace).toHaveAttribute("color", /^hsl\(/);
  await expect(firstAvatarFace).toHaveAttribute("motion", "reduce");
  expect(await firstAvatarFace.getAttribute("color")).not.toBe(
    await secondAvatarFace.getAttribute("color"),
  );
  await firstAvatar.hover();
  await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText(
    "Assigned User",
  );
  await expect(
    assignedCard.getByRole("img", { name: "Second Assignee" }),
  ).toBeVisible();
  await expect(
    assignedCard.getByRole("img", { name: "Third Assignee" }),
  ).toBeVisible();
  const overflowCount = assignedCard.getByRole("button", {
    name: "1 additional assignee",
  });
  await expect(overflowCount).toBeVisible();
  await overflowCount.hover();
  await expect(
    page.locator('[data-slot="tooltip-content"][data-open]'),
  ).toHaveText("Fourth Assignee");
  await expect(
    assignedCard.getByRole("img", { name: "Fourth Assignee" }),
  ).toHaveCount(0);
  const createdTime = assignedCard.locator("time");
  await expect(createdTime).toHaveAttribute("datetime", createdAt);
  await expect(createdTime).not.toBeEmpty();

  const unassignedCard = page
    .locator("article")
    .filter({ hasText: /^Unassigned todo/ });
  await expect(
    unassignedCard.getByText("Assigned to", { exact: true }),
  ).toBeVisible();
  await expect(
    unassignedCard.getByText("Unassigned", { exact: true }),
  ).toBeVisible();

  const singleAssigneeCard = page
    .locator("article")
    .filter({ hasText: /^Single assignee todo/ });
  const singleAssigneeAvatar = singleAssigneeCard.getByRole("img", {
    name: "Todo User",
  });
  const headerAvatar = page.locator("header").getByRole("img", {
    name: "Todo User",
  });
  const headerAvatarFace = headerAvatar.locator("boop-face");
  await expect(singleAssigneeAvatar).toBeVisible();
  await expect(headerAvatar).toBeVisible();
  await expect(headerAvatarFace).toHaveAttribute("color", /^hsl\(/);
  const headerAvatarFaceColor =
    (await headerAvatarFace.getAttribute("color")) ?? "";
  expect(headerAvatarFaceColor).toMatch(/^hsl\(/);
  await expect(singleAssigneeAvatar).toHaveCSS(
    "background-color",
    await headerAvatar.evaluate(
      (avatar) => getComputedStyle(avatar).backgroundColor,
    ),
  );
  await expect(singleAssigneeAvatar.locator("boop-face")).toHaveAttribute(
    "color",
    headerAvatarFaceColor,
  );
});

test("restores a todo's status when the update request fails", async ({
  page,
}) => {
  const todos = [makeTodo("todo-1", "Recoverable todo", "pending")];
  await mockTodoApi(page, todos, { failTodoUpdate: true });
  await openAuthenticatedDashboard(page);

  const todoCard = page
    .locator("article")
    .filter({ hasText: "Recoverable todo" });
  await todoCard
    .getByRole("button", { name: "Todo actions for Recoverable todo" })
    .click();
  await page.getByRole("menuitem", { name: "Move to Completed" }).click();

  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "previous status has been restored" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "To Do" }).getByText("Recoverable todo"),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Completed" })
      .getByText("Recoverable todo"),
  ).toHaveCount(0);
});

test("edits and deletes todos through API with shared delete confirmation", async ({
  page,
}) => {
  const todos = [makeTodo("todo-1", "Editable todo", "pending", "Old details")];
  await mockTodoApi(page, todos);
  await openAuthenticatedDashboard(page);

  const card = page.locator("article").filter({ hasText: "Editable todo" });
  await card
    .getByRole("button", { name: "Todo actions for Editable todo" })
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();

  const editDialog = page.getByRole("dialog", { name: "Edit todo" });
  await expect(editDialog).toBeVisible();
  await page.getByLabel("Title").fill("Updated todo");
  await page.getByLabel(/Description/).fill("Updated details");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog).toBeHidden();
  const updatedCard = page
    .locator("article")
    .filter({ hasText: "Updated todo" });
  await expect(updatedCard).toContainText("Updated todo");
  await expect(updatedCard).toContainText("Updated details");
  await updatedCard
    .getByRole("button", { name: "Todo actions for Updated todo" })
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByLabel(/Description/).fill("");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(updatedCard.getByText("Updated details")).toHaveCount(0);

  await updatedCard
    .getByRole("button", { name: "Todo actions for Updated todo" })
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();

  const confirmationDialog = page.getByRole("dialog", {
    name: "Delete todo?",
  });
  await expect(confirmationDialog).toBeVisible();
  await expect(confirmationDialog.getByText(/Updated todo/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmationDialog).toBeHidden();
  await expect(updatedCard).toBeVisible();

  await updatedCard
    .getByRole("button", { name: "Todo actions for Updated todo" })
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete todo" }).click();

  await expect(confirmationDialog).toBeHidden();
  await expect(page.getByText("Updated todo")).toHaveCount(0);
});

test("keeps the existing todo and reports edit or delete API failures", async ({
  page,
}) => {
  const todos = [
    makeTodo("todo-1", "Stable todo", "pending", "Original details"),
  ];
  await mockTodoApi(page, todos, {
    failTodoUpdate: true,
    failTodoDelete: true,
  });
  await openAuthenticatedDashboard(page);

  const card = page.locator("article").filter({ hasText: "Stable todo" });
  await card
    .getByRole("button", { name: "Todo actions for Stable todo" })
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();

  const editDialog = page.getByRole("dialog", { name: "Edit todo" });
  await page.getByLabel("Title").fill("Unsaved title");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog.getByRole("alert")).toHaveText(
    "Could not save todo changes. Please try again.",
  );
  await expect(page.getByLabel("Title")).toHaveValue("Unsaved title");
  await expect(card).toContainText("Stable todo");
  await page.getByRole("button", { name: "Cancel" }).click();

  await card
    .getByRole("button", { name: "Todo actions for Stable todo" })
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete todo" }).click();

  const confirmationDialog = page.getByRole("dialog", {
    name: "Delete todo?",
  });
  await expect(confirmationDialog.getByRole("alert")).toHaveText(
    "Could not delete todo. Please try again.",
  );
  await expect(card).toBeVisible();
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
    document.cookie = "accessToken=expired-access-token; path=/; SameSite=Lax";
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

test("redirects unauthenticated users from protected routes to login", async ({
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

  await openAuthenticatedDashboard(page);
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

test("shows a not found page for unknown routes", async ({ page }) => {
  await openAuthenticatedDashboard(page);
  await page.goto("/missing-page");

  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  const backToHomeLink = page.getByRole("link", { name: "Back to home" });
  await expect(backToHomeLink).toHaveAttribute("href", "/");
});
