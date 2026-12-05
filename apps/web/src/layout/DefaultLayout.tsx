import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
const TodoPage = lazy(() => import("@/features/todos/TodoPage"));
const NotFoundPage = lazy(() => import("@/features/not-found/NotFoundPage"));
import HeaderBar from "@/components/HeaderBar";
import LoadingPage from "@/components/common/LoadingPage";

export default function DefaultLayout() {
  return (
    <div className="flex h-screen flex-col">
      <HeaderBar />
      <Suspense fallback={<LoadingPage message="Loading page..." />}>
        <Routes>
          <Route element={<TodoPage />} path="/" />
          <Route element={<NotFoundPage />} path="*" />
        </Routes>
      </Suspense>
    </div>
  );
}
