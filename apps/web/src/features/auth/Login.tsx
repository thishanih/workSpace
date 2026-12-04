import { useState } from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import * as yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setCookie } from "@/helpers/cookies";
import type { ApiErrorResponse } from "@/interfaces/api-response";
import { LoginApi } from "@/services/auth.service";
import { TokenType } from "@/reusable/enum";
import { MainLogo } from "@/reusable/images";
import { useAppStore } from "@/stores";
import { LoginImageCarousel } from "./components/LoginImageCarousel";

const loginSchema = yup.object({
  email: yup
    .string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .required("Password is required"),
});

type LoginFormValues = yup.InferType<typeof loginSchema>;

function getLoginErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      const messages = detail
        .map((issue) => issue.msg)
        .filter((message): message is string => Boolean(message));
      if (messages.length > 0) {
        return messages.join(". ");
      }
    }
  }

  if (error instanceof Error && error.message.includes("VITE_API_BASE_URL")) {
    return error.message;
  }

  return "Unable to login. Check your email and password.";
}

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const setUserInfo = useAppStore((state) => state.setUserInfo);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useMutation({
    mutationFn: LoginApi,
    onSuccess: ({ data }) => {
      setCookie(TokenType.ACCESS_TOKEN, data.access_token);
      setCookie(TokenType.REFRESH_TOKEN, data.refresh_token);
      setUserInfo(data.user);
      toast.success("Login successful");
      navigate("/dashboard");
    },
    onError: (error: unknown) => {
      toast.error(getLoginErrorMessage(error));
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate({ email: values.email, password: values.password });
  };

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-white md:h-screen md:overflow-hidden">
      <div className="flex min-h-screen w-full flex-col md:h-full md:min-h-0 md:flex-row">
        <div className="flex w-full flex-col px-6 py-8 sm:px-16 sm:py-10 md:w-1/2">
          <div className="mb-12 flex items-center gap-2 sm:mb-16 md:mb-24">
            <img src={MainLogo} alt="" className="h-20 object-contain" />
            <span className="text-2xl font-semibold text-neutral-900">
              WorkSpace
            </span>
          </div>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pb-8 md:pb-0">
            <h1 className="text-left text-2xl font-semibold text-neutral-900">
              Login to your account
            </h1>
            <p className="mt-2 mb-8 text-left text-neutral-500">
              Enter your details to access your account.
            </p>

            <form
              className="flex flex-col gap-y-4"
              noValidate
              onSubmit={handleSubmit(onSubmit)}
            >
              <div>
                <Label htmlFor="email" className="mb-1.5">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  size="lg"
                  className="bg-background"
                  {...register("email")}
                />
                {errors.email && (
                  <p
                    className="mt-1 text-sm text-destructive"
                    id="email-error"
                    role="alert"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="password" className="mb-1.5">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    size="lg"
                    className="bg-background pr-12"
                    {...register("password")}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {errors.password && (
                  <p
                    className="mt-1 text-sm text-destructive"
                    id="password-error"
                    role="alert"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                size="lg"
                type="submit"
                disabled={loginMutation.isPending}
                className="mt-6 w-full"
              >
                {loginMutation.isPending && (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                )}
                {loginMutation.isPending ? "Logging in..." : "Login"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-500">
              Don&apos;t have an account?{" "}
              <span className="font-semibold text-neutral-900">Sign up</span>
            </p>
          </div>
        </div>

        <div className="relative hidden w-full overflow-hidden bg-neutral-200 md:block md:h-full md:min-h-0 md:w-1/2">
          <LoginImageCarousel />
        </div>
      </div>
    </div>
  );
}
