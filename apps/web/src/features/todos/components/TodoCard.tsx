import type { DragEvent } from "react";
import {
  TODO_STATUSES,
  TODO_STATUS_LABELS,
  type Todo,
  type TodoStatus,
} from "@/interfaces/todo";
import { MoreHorizontal } from "lucide-react";
import BoopFaceAvatar from "@/components/BoopFaceAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getAvatarColors } from "@/helpers/avatar-colors";

const MAX_ASSIGNEE_AVATARS = 3;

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
  const assignees = todo.assignees;
  const assigneeNames = assignees.map((assignee) => assignee.name).join(", ");
  const visibleAssignees = assignees.slice(0, MAX_ASSIGNEE_AVATARS);
  const remainingAssigneeCount = assignees.length - visibleAssignees.length;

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
        className="flex items-start justify-between gap-3 bg-white px-4 pt-3 pb-2"
        data-testid="todo-title-background"
      >
        <h3 className="font-semibold text-slate-950 first-letter:capitalize">
          {todo.title}
        </h3>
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
        <p className="bg-white px-4 pb-3 text-sm text-slate-700 first-letter:capitalize">
          {todo.description}
        </p>
      )}

      <footer className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs text-slate-600">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 font-medium text-slate-700">
            Assigned to
          </span>
          {assignees.length === 0 ? (
            <span>Unassigned</span>
          ) : (
            <div
              aria-label={`Assigned to ${assigneeNames}`}
              className="flex items-center -space-x-2"
              role="group"
            >
              {visibleAssignees.map((assignee) => {
                const avatarColors = getAvatarColors(assignee.name);
                return (
                  <Tooltip key={assignee.id}>
                    <TooltipTrigger
                      aria-label={assignee.name}
                      className="inline-flex rounded-full p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <BoopFaceAvatar
                        className="size-7 border-2 border-white"
                        color={avatarColors.faceColor}
                        name={assignee.name}
                        size={28}
                        motion="reduce"
                        style={{
                          backgroundColor: avatarColors.backgroundColor,
                        }}
                        view="2d"
                      />
                    </TooltipTrigger>
                    <TooltipContent>{assignee.name}</TooltipContent>
                  </Tooltip>
                );
              })}
              {remainingAssigneeCount > 0 && (
                <Tooltip>
                  <TooltipTrigger
                    aria-label={`${remainingAssigneeCount} additional ${
                      remainingAssigneeCount === 1 ? "assignee" : "assignees"
                    }`}
                    className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-slate-200 p-0 text-[10px] font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    +{remainingAssigneeCount}
                  </TooltipTrigger>
                  <TooltipContent>
                    {assignees
                      .slice(MAX_ASSIGNEE_AVATARS)
                      .map((assignee) => assignee.name)
                      .join(", ")}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          )}
        </div>
        <p className="shrink-0">
          Created{" "}
          <time dateTime={todo.created_at}>
            {new Date(todo.created_at).toLocaleDateString()}
          </time>
        </p>
      </footer>
    </article>
  );
}
