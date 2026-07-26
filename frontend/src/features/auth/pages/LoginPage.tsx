import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { LoginForm } from "../components/LoginForm";
import { PATHS } from "@/routes/paths";

export function LoginPage() {
  return (
    <AuthLayout
      title="Log in to NexTalk"
      subtitle="Welcome back — enter your details to continue."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to={PATHS.register} className="font-medium text-indigo-600 hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
