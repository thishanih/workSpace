import axiosInstance from "@/helpers/api-client";
import type { ApiResponse } from "@/interfaces/api-response";
import type {
  CreateTodoInput,
  Todo,
  TodoListResponse,
  UpdateTodoInput,
} from "@/interfaces/todo";

const TODO_PAGE_SIZE = 100;

export const GetTodosApi = async (searchTerm = ""): Promise<Todo[]> => {
  const todos: Todo[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (todos.length < total) {
    const response = await axiosInstance.get<TodoListResponse>("/todos", {
      params: {
        page,
        page_size: TODO_PAGE_SIZE,
        ...(searchTerm ? { search: searchTerm } : {}),
      },
    });

    todos.push(...response.data.items);
    total = response.data.total;

    if (response.data.items.length === 0 && todos.length < total) {
      throw new Error(
        "Todo list pagination ended before all todos were loaded.",
      );
    }

    page += 1;
  }

  return todos;
};

export const CreateTodoApi = (
  input: CreateTodoInput,
): Promise<ApiResponse<Todo>> => axiosInstance.post<Todo>("/todos", input);

export const UpdateTodoApi = (
  todoId: string,
  input: UpdateTodoInput,
): Promise<ApiResponse<Todo>> =>
  axiosInstance.patch<Todo>(`/todos/${todoId}`, input);

export const DeleteTodoApi = async (todoId: string): Promise<void> => {
  await axiosInstance.delete<void>(`/todos/${todoId}`);
};
