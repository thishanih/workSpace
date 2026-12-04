import {
  TODO_STATUSES,
  TODO_STATUS_LABELS,
  type Todo,
  type TodoStatus,
} from "@/interfaces/todo";
import TodoColumn from "./TodoColumn";

interface TodoBoardProps {
  todos: Todo[];
  isUpdatingTodoId?: string | null;
  onStatusChange?: (todoId: string, status: TodoStatus) => void;
  onEditTodo?: (todo: Todo) => void;
  onDeleteTodo?: (todo: Todo) => void;
}

export default function TodoBoard({
  todos,
  isUpdatingTodoId,
  onStatusChange,
  onEditTodo,
  onDeleteTodo,
}: TodoBoardProps) {
  const todosByStatus = {
    pending: [] as Todo[],
    in_progress: [] as Todo[],
    completed: [] as Todo[],
  };
  const unsupportedTodos: Todo[] = [];

  for (const todo of todos) {
    if (Object.hasOwn(TODO_STATUS_LABELS, todo.status)) {
      todosByStatus[todo.status].push(todo);
    } else {
      unsupportedTodos.push(todo);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 md:grid-cols-3">
        {TODO_STATUSES.map((status) => (
          <TodoColumn
            key={status}
            status={status}
            todos={todosByStatus[status]}
            isUpdatingTodoId={isUpdatingTodoId}
            onStatusChange={onStatusChange}
            onEditTodo={onEditTodo}
            onDeleteTodo={onDeleteTodo}
          />
        ))}
      </div>
      {unsupportedTodos.length > 0 && (
        <section
          aria-labelledby="unsupported-todos-heading"
          className="rounded-lg border border-destructive/50 bg-destructive/5 p-4"
          role="alert"
        >
          <h2 className="font-semibold" id="unsupported-todos-heading">
            Some todos have an unsupported status
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These todos could not be placed in a status column:
          </p>
          <ul className="mt-2 list-inside list-disc text-sm">
            {unsupportedTodos.map((todo) => (
              <li key={todo.id}>{todo.title}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
