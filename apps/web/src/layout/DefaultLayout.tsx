import HeaderBar from "@/components/HeaderBar";
import TodoPage from "@/features/todos/TodoPage";

export default function DefaultLayout() {
  return (
    <>
      <HeaderBar />
      <TodoPage />
    </>
  );
}
