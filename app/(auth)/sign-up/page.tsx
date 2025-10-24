"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { auth } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { createUserProfile } from "@/services/user-service";
import { USER_ROLES } from "@/constants/user";
import { useAuth } from "@/components/providers/auth-provider";

const SignUpSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["client", "contractor", "designer", "supplier", "agent"]),
});

type SignUpValues = z.infer<typeof SignUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: {
      role: "client",
    },
  });

  useEffect(() => {
    if (loading) return;
    if (user) {
      if (profile?.profileCompleted) {
        router.replace("/dashboard");
      } else {
        router.replace("/complete-profile");
      }
    }
  }, [user, profile, loading, router]);

  const onSubmit = async (values: SignUpValues) => {
    setSubmitError(null);
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );

      await createUserProfile({
        uid: credential.user.uid,
        email: values.email,
        role: values.role,
      });

      router.push("/complete-profile");
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to create account. Please try again.";
      setSubmitError(message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Create your account</h1>
        <p className="text-sm text-slate-600">
          Join BuildLink to connect with professionals in the construction industry.
        </p>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className={cn(
                "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                errors.email && "border-red-500 focus:ring-red-200"
              )}
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-sm text-red-600">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className={cn(
                "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                errors.password && "border-red-500 focus:ring-red-200"
              )}
              placeholder="Minimum 6 characters"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-red-600">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">I&apos;m signing up as</p>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {USER_ROLES.map((role) => (
                <label
                  key={role.value}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400",
                    "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                  )}
                >
                  <input
                    type="radio"
                    value={role.value}
                    className="peer sr-only"
                    {...register("role")}
                  />
                  {role.label}
                </label>
              ))}
            </div>
            {errors.role ? (
              <p className="text-sm text-red-600">{errors.role.message}</p>
            ) : null}
          </div>
        </div>

        {submitError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-slate-900 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
