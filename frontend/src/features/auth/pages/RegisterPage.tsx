import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { RegisterForm } from "../components/RegisterForm";
import { PATHS } from "@/routes/paths";

export function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join NexTalk in a few seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link to={PATHS.login} className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
