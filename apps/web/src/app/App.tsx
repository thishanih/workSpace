import { Route, Routes } from "react-router-dom";
import Login from "@/features/auth/Login";
import DefaultLayout from "@/layout/DefaultLayout";
import ProtectRoute from "@/layout/ProtectRoute";

export default function App() {
  return (
    <Routes>
      <Route element={<Login />} path="/login" />
      <Route element={<ProtectRoute />}>
        <Route element={<DefaultLayout />} path="*" />
      </Route>
    </Routes>
  );
}
