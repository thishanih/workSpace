import type { Page, Route } from "@playwright/test";
import { openAuthenticatedDashboard } from "./authenticated";

export const workspaceUsers = [
  { id: "user-1", name: "Todo User" },
  { id: "user-2", name: "Assignee User" },
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `user-${index + 3}`,
    name: `Workspace Member ${index + 3}`,
  })),
];

type TodoAssigneeFixture = { id: string; name: string };
type TodoAssigneeInput = TodoAssigneeFixture | TodoAssigneeFixture[] | null;

export type TodoFixture = {
  id: string;
  creator: { id: string; name: string } | null;
  assignees: TodoAssigneeFixture[];
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "completed";
  created_at: string;
  updated_at: string;
};

export function makeTodo(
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

export async function mockTodoApi(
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

export async function openTodoDashboard(page: Page) {
  await page.route("**/api/users", async (route) => {
    await fulfillJson(route, 200, workspaceUsers);
  });
  await openAuthenticatedDashboard(page);
}
