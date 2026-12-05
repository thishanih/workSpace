import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "@/interfaces/todo";
import {
  CreateTodoApi,
  DeleteTodoApi,
  GetTodosApi,
  UpdateTodoApi,
} from "@/services/todo.service";

export const TODOS_QUERY_KEY = ["todos"] as const;

interface UpdateTodoVariables {
  todoId: string;
  input: UpdateTodoInput;
}

export function useTodos() {
  return useQuery({
    queryKey: TODOS_QUERY_KEY,
    queryFn: GetTodosApi,
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTodoInput) => CreateTodoApi(input),
    onSuccess: ({ data }) => {
      queryClient.setQueryData<Todo[]>(TODOS_QUERY_KEY, (currentTodos) => [
        ...(currentTodos ?? []),
        data,
      ]);
    },
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ todoId, input }: UpdateTodoVariables) =>
      UpdateTodoApi(todoId, input),
    onMutate: async ({ todoId, input }) => {
      await queryClient.cancelQueries({ queryKey: TODOS_QUERY_KEY });
      const previousTodos = queryClient.getQueryData<Todo[]>(TODOS_QUERY_KEY);
      queryClient.setQueryData<Todo[]>(TODOS_QUERY_KEY, (currentTodos) =>
        currentTodos?.map((todo) =>
          todo.id === todoId ? { ...todo, ...input } : todo,
        ),
      );
      return { previousTodos };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousTodos) {
        queryClient.setQueryData(TODOS_QUERY_KEY, context.previousTodos);
      }
    },
    onSuccess: ({ data }) => {
      queryClient.setQueryData<Todo[]>(TODOS_QUERY_KEY, (currentTodos) =>
        currentTodos?.map((todo) => (todo.id === data.id ? data : todo)),
      );
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: DeleteTodoApi,
    onSuccess: (_response, todoId) => {
      queryClient.setQueryData<Todo[]>(TODOS_QUERY_KEY, (currentTodos) =>
        currentTodos?.filter((todo) => todo.id !== todoId),
      );
    },
  });
}
