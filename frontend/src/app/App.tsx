import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/features/auth/components/AuthProvider";
import { BroadcastListener } from "@/features/admin/components/BroadcastListener";
import { AppRoutes } from "./AppRoutes";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <BroadcastListener />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
