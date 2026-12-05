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

export function useTodos(searchTerm = "") {
  return useQuery({
    queryKey: [...TODOS_QUERY_KEY, searchTerm],
    queryFn: () => GetTodosApi(searchTerm),
    placeholderData: (previousTodos) => previousTodos,
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTodoInput) => CreateTodoApi(input),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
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
      const previousTodos = queryClient.getQueriesData<Todo[]>({
        queryKey: TODOS_QUERY_KEY,
      });
      queryClient.setQueriesData<Todo[]>(
        { queryKey: TODOS_QUERY_KEY },
        (currentTodos) =>
          currentTodos?.map((todo) =>
            todo.id === todoId ? { ...todo, ...input } : todo,
          ),
      );
      return { previousTodos };
    },
    onError: (_error, _variables, context) => {
      if (context) {
        for (const [queryKey, previousTodos] of context.previousTodos) {
          queryClient.setQueryData<Todo[]>(queryKey, previousTodos);
        }
      }
    },
    onSuccess: ({ data }) => {
      queryClient.setQueriesData<Todo[]>(
        { queryKey: TODOS_QUERY_KEY },
        (currentTodos) =>
          currentTodos?.map((todo) => (todo.id === data.id ? data : todo)),
      );
      return queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: DeleteTodoApi,
    onSuccess: (_response, todoId) => {
      queryClient.setQueriesData<Todo[]>(
        { queryKey: TODOS_QUERY_KEY },
        (currentTodos) => currentTodos?.filter((todo) => todo.id !== todoId),
      );
    },
  });
}
