import { Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { ProfilePage } from "@/features/auth/pages/ProfilePage";
import { HomePage } from "@/features/home/pages/HomePage";
import { ConversationsPage } from "@/features/conversations/pages/ConversationsPage";
import { CreateNewChatPage } from "@/features/conversations/pages/CreateNewChatPage";
import { AdminPage } from "@/features/admin/pages/AdminPage";
import { AdminRoute } from "@/components/layout/AdminRoute";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { PATHS } from "@/routes/paths";

export function AppRoutes() {
  return (
    <Routes>
      <Route path={PATHS.login} element={<LoginPage />} />
      <Route path={PATHS.register} element={<RegisterPage />} />
      <Route path={PATHS.home} element={<HomePage />} />
      <Route
        path={PATHS.conversations}
        element={
          <ProtectedRoute>
            <ConversationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={PATHS.conversation}
        element={
          <ProtectedRoute>
            <ConversationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={PATHS.profile}
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path={PATHS.createNewChat}
        element={
          <ProtectedRoute>
            <CreateNewChatPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={PATHS.admin}
        element={
          <ProtectedRoute>
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={PATHS.home} replace />} />
    </Routes>
  );
}
