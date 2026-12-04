import type { DragEvent } from "react";
import {
  TODO_STATUSES,
  TODO_STATUS_LABELS,
  type Todo,
  type TodoStatus,
} from "@/interfaces/todo";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TodoCardProps {
  todo: Todo;
  isUpdating?: boolean;
  onStatusChange?: (todoId: string, status: TodoStatus) => void;
  onEditTodo?: (todo: Todo) => void;
  onDeleteTodo?: (todo: Todo) => void;
}

export default function TodoCard({
  todo,
  isUpdating = false,
  onStatusChange,
  onEditTodo,
  onDeleteTodo,
}: TodoCardProps) {
  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    if (!onStatusChange || isUpdating) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData("text/plain", todo.id);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <article
      className="overflow-hidden rounded-lg border bg-white shadow-sm"
      draggable={Boolean(onStatusChange) && !isUpdating}
      onDragStart={handleDragStart}
    >
      <div
        className="flex items-start justify-between gap-3 bg-white px-4 py-3"
        data-testid="todo-title-background"
      >
        <h3 className="font-semibold text-slate-950">{todo.title}</h3>
        {(onStatusChange || onEditTodo || onDeleteTodo) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Todo actions for ${todo.title}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              disabled={isUpdating}
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {onEditTodo && (
                <DropdownMenuItem onClick={() => onEditTodo(todo)}>
                  Edit
                </DropdownMenuItem>
              )}
              {onDeleteTodo && (
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => onDeleteTodo(todo)}
                >
                  Delete
                </DropdownMenuItem>
              )}
              {(onEditTodo || onDeleteTodo) && onStatusChange && (
                <DropdownMenuSeparator />
              )}
              {onStatusChange &&
                TODO_STATUSES.filter((status) => status !== todo.status).map(
                  (status) => (
                    <DropdownMenuItem
                      key={status}
                      onClick={() => onStatusChange(todo.id, status)}
                    >
                      Move to {TODO_STATUS_LABELS[status]}
                    </DropdownMenuItem>
                  ),
                )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {todo.description && (
        <p className="bg-white px-4 py-3 text-sm text-slate-700">
          {todo.description}
        </p>
      )}
    </article>
  );
}
