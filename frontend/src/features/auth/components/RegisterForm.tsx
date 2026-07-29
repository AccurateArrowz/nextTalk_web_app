import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { registerUserSchema, type RegisterUserInput } from "@nexttalk/shared";
import { useAuth } from "../hooks/useAuth";
import { getApiErrorMessage } from "@/lib/api/get-api-error-message";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { PATHS } from "@/routes/paths";

export function RegisterForm() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterUserInput>({
    resolver: zodResolver(registerUserSchema),
  });

  async function onSubmit(values: RegisterUserInput) {
    setFormError(null);
    try {
      await registerUser(values);
      navigate(PATHS.home, { replace: true });
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Couldn't create your account. Please try again."));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="First name"
          autoComplete="given-name"
          error={errors.firstName?.message}
          {...register("firstName")}
        />
        <Input
          label="Last name"
          autoComplete="family-name"
          error={errors.lastName?.message}
          {...register("lastName")}
        />
      </div>
      <Input
        label="Username"
        autoComplete="username"
        error={errors.username?.message}
        {...register("username")}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      {formError && (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      )}

      <Button type="submit" isLoading={isSubmitting}>
        Create account
      </Button>
    </form>
  );
}
