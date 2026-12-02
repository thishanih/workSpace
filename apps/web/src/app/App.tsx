import { Button } from "@/components/ui/button";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { Link, Route, Routes } from "react-router-dom";
import * as yup from "yup";
import { useTodoStore } from "../stores/todo-store";

const todoSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("Enter a todo title.")
    .max(200, "Todo titles must be 200 characters or fewer."),
});

type TodoFormValues = yup.InferType<typeof todoSchema>;

function TodoPage() {
  const todos = useTodoStore((state) => state.todos);
  const addTodo = useTodoStore((state) => state.addTodo);
  const toggleTodo = useTodoStore((state) => state.toggleTodo);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<TodoFormValues>({
    defaultValues: { title: "" },
    mode: "onChange",
    resolver: yupResolver(todoSchema),
  });

  const onSubmit = ({ title }: TodoFormValues) => {
    addTodo(title);
    reset();
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-12 text-slate-900">
      <section className="mx-auto max-w-xl rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Todo</h1>
        <form
          className="mt-6 flex gap-3"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <label className="sr-only" htmlFor="new-todo">
            New todo
          </label>
          <input
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
            id="new-todo"
            aria-describedby={errors.title ? "todo-title-error" : undefined}
            aria-invalid={Boolean(errors.title)}
            placeholder="What needs to be done?"
            {...register("title")}
          />
          <Button className="shrink-0" disabled={!isValid} type="submit">
            Add todo
          </Button>
        </form>
        {errors.title?.message && (
          <p
            className="mt-2 text-sm text-destructive"
            id="todo-title-error"
            role="alert"
          >
            {errors.title.message}
          </p>
        )}
        <ul className="mt-6 divide-y divide-slate-200">
          {todos.map((todo) => (
            <li className="py-3" key={todo.id}>
              <label className="flex items-center gap-3">
                <input
                  checked={todo.completed}
                  className="size-4 accent-blue-600"
                  onChange={() => toggleTodo(todo.id)}
                  type="checkbox"
                />
                <span
                  className={
                    todo.completed ? "text-slate-500 line-through" : ""
                  }
                >
                  {todo.title}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <section className="text-center">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <Link className="mt-4 inline-block text-primary underline" to="/">
          Return to todos
        </Link>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<TodoPage />} path="/" />
      <Route element={<NotFoundPage />} path="*" />
    </Routes>
  );
}
