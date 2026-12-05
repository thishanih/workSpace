export const TODO_STATUSES = ["pending", "in_progress", "completed"] as const;

export type TodoStatus = (typeof TODO_STATUSES)[number];

export const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  pending: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

export interface TodoAssignee {
  id: string;
  name: string;
}

export interface TodoCreator {
  id: string;
  name: string;
}

export interface Todo {
  id: string;
  creator: TodoCreator | null;
  assignees: TodoAssignee[];
  title: string;
  description: string | null;
  status: TodoStatus;
  created_at: string;
  updated_at: string;
}

export interface TodoListResponse {
  items: Todo[];
  page: number;
  page_size: number;
  total: number;
}

export interface CreateTodoInput {
  title: string;
  description?: string | null;
  assignee_ids?: string[];
}

export interface UpdateTodoInput {
  title?: string;
  description?: string | null;
  status?: TodoStatus;
  assignee_ids?: string[];
}
