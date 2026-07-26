import { Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { HomePage } from "@/features/home/pages/HomePage";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { PATHS } from "@/routes/paths";

export function AppRoutes() {
  return (
    <Routes>
      <Route path={PATHS.login} element={<LoginPage />} />
      <Route path={PATHS.register} element={<RegisterPage />} />
      <Route
        path={PATHS.home}
        element={
            <HomePage />
        }
      />
      <Route path="*" element={<Navigate to={PATHS.home} replace />} />
    </Routes>
  );
}
