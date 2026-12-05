import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect } from "react";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import * as yup from "yup";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CreateTodoInput, Todo } from "@/interfaces/todo";
import { useWorkspaceUsers } from "../hooks/useWorkspaceUsers";

const todoSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("Enter a todo title.")
    .max(200, "Title must be 200 characters or fewer."),
  description: yup
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer.")
    .optional(),
  assignee_ids: yup.array(yup.string().required()).default([]),
});

type TodoFormValues = yup.InferType<typeof todoSchema>;

const defaultValues: TodoFormValues = {
  title: "",
  description: "",
  assignee_ids: [],
};

interface TodoFormDialogProps {
  open: boolean;
  isSubmitting: boolean;
  error: string | null;
  todo: Todo | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateTodoInput) => void;
}

export default function TodoFormDialog({
  open,
  isSubmitting,
  error,
  todo,
  onOpenChange,
  onSubmit,
}: TodoFormDialogProps) {
  const {
    data: workspaceUsers = [],
    isError: isWorkspaceUsersError,
    isFetching: isWorkspaceUsersFetching,
    refetch: refetchWorkspaceUsers,
  } = useWorkspaceUsers(open);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TodoFormValues>({
    resolver: yupResolver(todoSchema),
    defaultValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (!open) {
      reset(defaultValues);
      return;
    }

    reset({
      title: todo?.title ?? "",
      description: todo?.description ?? "",
      assignee_ids: todo?.assignees.map((assignee) => assignee.id) ?? [],
    });
  }, [open, reset, todo?.assignees, todo?.description, todo?.title]);

  const submitTodo: SubmitHandler<TodoFormValues> = (values) => {
    const description = values.description?.trim();
    onSubmit({
      title: values.title.trim(),
      ...(todo
        ? { description: description || null }
        : description
          ? { description }
          : {}),
      assignee_ids: values.assignee_ids ?? [],
    });
  };

  const isEditing = todo !== null;

  return (
    <Dialog disablePointerDismissal onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="gap-0 p-0 sm:max-w-lg"
        showCloseButton={!isSubmitting}
      >
        <DialogHeader className="px-6 pt-6 pr-12 pb-4">
          <DialogTitle className="text-xl">
            {isEditing ? "Edit todo" : "Add todo"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the title or description for this todo."
              : "Add a title and optional description for your todo."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(submitTodo)} noValidate>
          <div className="space-y-5 px-6 pb-6">
            <div className="space-y-2">
              <Label htmlFor="todo-title">Title</Label>
              <Input
                autoComplete="off"
                autoFocus
                id="todo-title"
                maxLength={200}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "todo-title-error" : undefined}
                {...register("title")}
              />
              {errors.title?.message && (
                <p
                  className="text-sm text-destructive"
                  id="todo-title-error"
                  role="alert"
                >
                  {errors.title.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="todo-description">
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <textarea
                className="min-h-24 w-full rounded-lg border-2 border-input bg-transparent px-3 py-2 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50"
                id="todo-description"
                maxLength={5000}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? "todo-description-error" : undefined
                }
                {...register("description")}
              />
              {errors.description?.message && (
                <p
                  className="text-sm text-destructive"
                  id="todo-description-error"
                  role="alert"
                >
                  {errors.description.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="todo-assignees">Assign users</Label>
              <Controller
                control={control}
                name="assignee_ids"
                render={({ field }) => {
                  return (
                    <Select
                      disabled={
                        isWorkspaceUsersFetching || isWorkspaceUsersError
                      }
                      multiple
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value ?? []}
                    >
                      <SelectTrigger
                        aria-describedby={
                          isWorkspaceUsersError
                            ? "todo-assignees-error"
                            : undefined
                        }
                        aria-label="Assign users"
                        className="h-auto min-h-10 w-full items-center border-2 border-input whitespace-normal"
                        id="todo-assignees"
                      >
                        <SelectValue
                          className="min-w-0 flex-1 flex-wrap gap-1 whitespace-normal"
                          placeholder="Select workspace members"
                        >
                          {(value: string[]) => {
                            const selectedUsers = workspaceUsers.filter(
                              (user) => value.includes(user.id),
                            );

                            return selectedUsers.length > 0 ? (
                              selectedUsers.map((user) => (
                                <span
                                  className="rounded-md bg-muted px-2 py-0.5 text-xs leading-5"
                                  key={user.id}
                                >
                                  {user.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-muted-foreground">
                                Select workspace members
                              </span>
                            );
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent
                        align="start"
                        alignItemWithTrigger={false}
                        className="max-h-56"
                      >
                        {workspaceUsers.map((workspaceUser) => (
                          <SelectItem
                            className="py-2.5 pl-3"
                            key={workspaceUser.id}
                            value={workspaceUser.id}
                          >
                            {workspaceUser.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                }}
              />
              <p className="text-xs text-muted-foreground">
                Select one or more members of your workspace.
              </p>
              {isWorkspaceUsersFetching && (
                <p className="text-sm text-muted-foreground" role="status">
                  Loading workspace members...
                </p>
              )}
              {isWorkspaceUsersError && (
                <div
                  className="flex items-center justify-between gap-3"
                  id="todo-assignees-error"
                >
                  <p className="text-sm text-destructive" role="alert">
                    Could not load workspace members.
                  </p>
                  <Button
                    onClick={() => void refetchWorkspaceUsers()}
                    type="button"
                    variant="outline"
                  >
                    Retry
                  </Button>
                </div>
              )}
            </div>
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-6 py-4 sm:flex-row sm:justify-end">
            <DialogClose
              render={
                <Button
                  disabled={isSubmitting}
                  type="button"
                  variant="outline"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting
                ? isEditing
                  ? "Saving..."
                  : "Adding..."
                : isEditing
                  ? "Save changes"
                  : "Create todo"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
