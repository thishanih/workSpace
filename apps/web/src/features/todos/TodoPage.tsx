import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTodoStore } from "@/stores/todo-store";

export default function TodoPage() {
  const [title, setTitle] = useState("");
  const todos = useTodoStore((state) => state.todos);
  const addTodo = useTodoStore((state) => state.addTodo);
  const toggleTodo = useTodoStore((state) => state.toggleTodo);
  const validationMessage =
    title.length > 0 && !title.trim() ? "Enter a todo title." : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }

    addTodo(title);
    setTitle("");
  };

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Todo</h1>
      <form className="mt-6 flex gap-2" onSubmit={handleSubmit}>
        <Input
          aria-label="New todo"
          onChange={(event) => setTitle(event.target.value)}
          value={title}
        />
        <Button disabled={!title.trim()} type="submit">
          Add todo
        </Button>
      </form>
      {validationMessage && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {validationMessage}
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {todos.map((todo) => (
          <li className="flex items-center gap-3" key={todo.id}>
            <input
              aria-label={todo.title}
              checked={todo.completed}
              onChange={() => toggleTodo(todo.id)}
              type="checkbox"
            />
            <span className={todo.completed ? "line-through" : undefined}>
              {todo.title}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
