import HeaderBar from "@/components/HeaderBar";
import TodoPage from "@/features/todos/TodoPage";

export default function DefaultLayout() {
  return (
    <div className="flex h-screen flex-col">
      <HeaderBar />
      <TodoPage />
    </div>
  );
}
