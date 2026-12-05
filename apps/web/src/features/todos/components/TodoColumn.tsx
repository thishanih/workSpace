import type { DragEvent } from "react";
import {
  TODO_STATUS_LABELS,
  type Todo,
  type TodoStatus,
} from "@/interfaces/todo";
import TodoCard from "./TodoCard";

const statusIndicatorClasses: Record<TodoStatus, string> = {
  pending: "bg-amber-500",
  in_progress: "bg-blue-500",
  completed: "bg-green-500",
};

interface TodoColumnProps {
  status: TodoStatus;
  todos: Todo[];
  isUpdatingTodoId?: string | null;
  onStatusChange?: (todoId: string, status: TodoStatus) => void;
  onEditTodo?: (todo: Todo) => void;
  onDeleteTodo?: (todo: Todo) => void;
}

export default function TodoColumn({
  status,
  todos,
  isUpdatingTodoId,
  onStatusChange,
  onEditTodo,
  onDeleteTodo,
}: TodoColumnProps) {
  const headingId = `todo-column-${status}`;

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!onStatusChange) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!onStatusChange) {
      return;
    }

    event.preventDefault();
    const todoId = event.dataTransfer.getData("text/plain");
    if (todoId) {
      onStatusChange(todoId, status);
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className="h-full min-w-64 flex-1 rounded-lg bg-slate-50 p-4"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="mb-3 flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`size-2.5 rounded-full ${statusIndicatorClasses[status]}`}
        />
        <h2 className="font-semibold" id={headingId}>
          {TODO_STATUS_LABELS[status]}
        </h2>
        <span className="text-sm text-muted-foreground">{todos.length}</span>
      </div>
      {todos.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          No todos in this column.
        </p>
      ) : (
        <ul className="space-y-3">
          {todos.map((todo) => (
            <li key={todo.id}>
              <TodoCard
                isUpdating={Boolean(isUpdatingTodoId)}
                onStatusChange={onStatusChange}
                onEditTodo={onEditTodo}
                onDeleteTodo={onDeleteTodo}
                todo={todo}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
