import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingPage from "@/components/common/LoadingPage";

const Login = lazy(() => import("@/features/auth/Login"));
const DefaultLayout = lazy(() => import("@/layout/DefaultLayout"));
const ProtectRoute = lazy(() => import("@/layout/ProtectRoute"));

export default function App() {
  return (
    <Suspense fallback={<LoadingPage message="Loading page..." />}>
      <Routes>
        <Route element={<Login />} path="/login" />
        <Route element={<ProtectRoute />}>
          <Route element={<DefaultLayout />} path="*" />
        </Route>
      </Routes>
    </Suspense>
  );
}
