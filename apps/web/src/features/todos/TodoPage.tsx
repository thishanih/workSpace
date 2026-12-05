import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import { useDebounce } from "@/hooks/useDebounce";
import type { CreateTodoInput, Todo, TodoStatus } from "@/interfaces/todo";
import TodoFormDialog from "./components/TodoFormDialog";
import TodoBoard from "./components/TodoBoard";
import {
  useCreateTodo,
  useDeleteTodo,
  useTodos,
  useUpdateTodo,
} from "./hooks/useTodos";

export default function TodoPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm);
  const [isAddTodoOpen, setIsAddTodoOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [todoToDelete, setTodoToDelete] = useState<Todo | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null,
  );
  const {
    data: todos = [],
    isError,
    isPending,
    isFetching,
    refetch,
  } = useTodos(debouncedSearchTerm);
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();

  const handleCreateTodo = (input: CreateTodoInput) => {
    if (createTodo.isPending) {
      return;
    }

    setCreateError(null);
    createTodo.mutate(input, {
      onSuccess: () => {
        setIsAddTodoOpen(false);
        setCreateError(null);
      },
      onError: () => {
        setCreateError("Could not add todo. Please try again.");
      },
    });
  };

  const handleUpdateTodo = async (input: CreateTodoInput) => {
    if (!editingTodo || updateTodo.isPending) {
      return;
    }

    setEditError(null);
    const { assignee_ids = [], ...todoFields } = input;
    const existingAssigneeIds = editingTodo.assignees
      .map((assignee) => assignee.id)
      .sort();
    const nextAssigneeIds = [...assignee_ids].sort();
    const assignmentsChanged =
      existingAssigneeIds.length !== nextAssigneeIds.length ||
      existingAssigneeIds.some((id, index) => id !== nextAssigneeIds[index]);
    const updateInput = {
      ...todoFields,
      ...(assignmentsChanged ? { assignee_ids: nextAssigneeIds } : {}),
    };

    try {
      if (Object.keys(updateInput).length > 0) {
        await updateTodo.mutateAsync({
          todoId: editingTodo.id,
          input: updateInput,
        });
      }
      setEditingTodo(null);
      setEditError(null);
    } catch {
      setEditError("Could not save todo changes. Please try again.");
    }
  };

  const handleTodoFormSubmit = (input: CreateTodoInput) => {
    if (editingTodo) {
      handleUpdateTodo(input);
      return;
    }

    handleCreateTodo(input);
  };

  const handleStatusChange = (todoId: string, status: TodoStatus) => {
    const todo = todos.find((item) => item.id === todoId);
    if (!todo || todo.status === status || updateTodo.isPending) {
      return;
    }

    setStatusUpdateError(null);
    updateTodo.mutate(
      { todoId, input: { status } },
      {
        onError: () => {
          setStatusUpdateError(
            "Could not update todo status. The previous status has been restored.",
          );
        },
        onSuccess: () => {
          setStatusUpdateError(null);
        },
      },
    );
  };

  const handleDeleteTodo = () => {
    if (!todoToDelete || deleteTodo.isPending) {
      return;
    }

    setDeleteError(null);
    deleteTodo.mutate(todoToDelete.id, {
      onSuccess: () => {
        setTodoToDelete(null);
        setDeleteError(null);
      },
      onError: () => {
        setDeleteError("Could not delete todo. Please try again.");
      },
    });
  };

  const handleEditTodo = (todo: Todo) => {
    setIsAddTodoOpen(false);
    setEditError(null);
    setEditingTodo(todo);
  };

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col p-6">
      <header className="mb-6 flex shrink-0 items-center justify-between gap-x-8">
        <h1 className="text-2xl font-semibold">Todo</h1>

        <div className="flex items-end gap-2">
          <Input
            aria-label="Search todos"
            className="w-36 sm:w-56 md:w-64"
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search todos..."
            type="search"
            value={searchTerm}
          />

          <Button
            onClick={() => {
              setEditingTodo(null);
              setCreateError(null);
              setIsAddTodoOpen(true);
            }}
            type="button"
          >
            Add todo
          </Button>
        </div>
      </header>

      {isPending ? (
        <p className="py-8 text-center text-muted-foreground" role="status">
          Loading todos...
        </p>
      ) : isError ? (
        <section
          aria-labelledby="todo-load-error"
          className="flex flex-col items-center gap-3 rounded-lg border p-8 text-center"
          role="alert"
        >
          <h2 className="font-semibold" id="todo-load-error">
            Could not load todos
          </h2>
          <p className="text-sm text-muted-foreground">
            Please check your connection and try again.
          </p>
          <Button
            disabled={isFetching}
            onClick={() => void refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </section>
      ) : (
        <>
          <TodoFormDialog
            error={editingTodo ? editError : createError}
            isSubmitting={
              editingTodo ? updateTodo.isPending : createTodo.isPending
            }
            onOpenChange={(open) => {
              if (!open && (createTodo.isPending || updateTodo.isPending)) {
                return;
              }
              if (open) {
                setCreateError(null);
                setEditError(null);
              } else {
                setIsAddTodoOpen(false);
                setEditingTodo(null);
              }
            }}
            onSubmit={handleTodoFormSubmit}
            open={isAddTodoOpen || editingTodo !== null}
            todo={editingTodo}
          />
          <ConfirmationDialog
            confirmLabel="Delete todo"
            description={`Are you sure you want to delete "${todoToDelete?.title ?? "this todo"}"? This action cannot be undone.`}
            error={deleteError}
            isConfirming={deleteTodo.isPending}
            onConfirm={handleDeleteTodo}
            onOpenChange={(open) => {
              if (!open && !deleteTodo.isPending) {
                setTodoToDelete(null);
                setDeleteError(null);
              }
            }}
            open={todoToDelete !== null}
            title="Delete todo?"
          />
          {todos.length === 0 && !debouncedSearchTerm && (
            <p className="mb-4 text-sm text-muted-foreground" role="status">
              No todos yet.
            </p>
          )}
          {statusUpdateError && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {statusUpdateError}
            </p>
          )}
          <TodoBoard
            isUpdatingTodoId={
              updateTodo.isPending
                ? (updateTodo.variables?.todoId ?? null)
                : null
            }
            onDeleteTodo={(todo) => {
              setDeleteError(null);
              setTodoToDelete(todo);
            }}
            onEditTodo={handleEditTodo}
            onStatusChange={handleStatusChange}
            todos={todos}
          />
        </>
      )}
    </main>
  );
}
