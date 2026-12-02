import { create } from "zustand";

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

interface TodoStore {
  todos: Todo[];
  addTodo: (title: string) => void;
  toggleTodo: (id: number) => void;
}

let nextTodoId = 0;

export const useTodoStore = create<TodoStore>((set) => ({
  todos: [],
  addTodo: (title) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      return;
    }

    nextTodoId += 1;
    set((state) => ({
      todos: [
        ...state.todos,
        { id: nextTodoId, title: trimmedTitle, completed: false },
      ],
    }));
  },
  toggleTodo: (id) =>
    set((state) => ({
      todos: state.todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    })),
}));
