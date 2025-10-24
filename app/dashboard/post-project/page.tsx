"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/components/providers/auth-provider";
import { BUDGET_RANGES, PROJECT_CATEGORIES } from "@/constants/listing";
import { cn } from "@/lib/utils";
import { createProjectListing } from "@/services/project-service";

const CATEGORY_VALUES = ["contractor", "designer"] as const;
const BUDGET_VALUES = [
  "under_10_lakhs",
  "10_50_lakhs",
  "50_100_lakhs",
  "over_1_crore",
] as const;

const CreateProjectSchema = z.object({
  title: z.string().min(8, "Add a project title"),
  description: z.string().min(20, "Provide a few more project details"),
  location: z.string().min(2, "Enter a valid city or district"),
  category: z.enum(CATEGORY_VALUES),
  budget: z.enum(BUDGET_VALUES),
  contactVisible: z.boolean(),
});

type CreateProjectValues = z.infer<typeof CreateProjectSchema>;

export default function PostProjectPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const isClient = useMemo(() => profile?.role === "client", [profile?.role]);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectValues>({
    resolver: zodResolver(CreateProjectSchema),
    defaultValues: {
      title: "",
      description: "",
      location: "Kathmandu",
      category: "contractor",
      budget: "under_10_lakhs",
      contactVisible: true,
    },
  });

  useEffect(() => {
    if (loading) return;

    if (!user || !profile) {
      router.replace("/sign-in");
      return;
    }

    if (!profile.profileCompleted) {
      router.replace("/complete-profile");
      return;
    }

    if (profile.role !== "client") {
      router.replace("/dashboard");
    }
  }, [user, profile, loading, router]);

  const onSubmit = async (values: CreateProjectValues) => {
    if (!user) return;
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await createProjectListing({
        ownerId: user.uid,
        title: values.title,
        description: values.description,
        location: values.location,
        category: values.category,
        budget: values.budget,
        contactVisible: values.contactVisible,
      });

      setSubmitSuccess("Project posted successfully. Contractors and designers can now reach you.");
      reset({
        title: "",
        description: "",
        location: values.location,
        category: values.category,
        budget: values.budget,
        contactVisible: values.contactVisible,
      });
    } catch (error) {
      console.error(error);
      setSubmitError("Unable to post your project right now. Please try again in a moment.");
    }
  };

  if (loading || !profile || !isClient) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        {loading ? "Preparing project form..." : "Redirecting..."}
      </div>
    );
  }

  const contactVisible = watch("contactVisible");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 py-12">
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          ← Back to dashboard
        </button>
        <h1 className="text-3xl font-semibold text-slate-900">Post a new project</h1>
        <p className="text-sm text-slate-600">
          Share your requirement so vetted contractors and designers can reach out quickly with proposals.
        </p>
      </div>

      <form className="space-y-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700" htmlFor="title">
              Project title
            </label>
            <input
              id="title"
              className={cn(
                "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                errors.title && "border-red-500 focus:ring-red-200"
              )}
              placeholder="Need a contractor for a 2-storey house"
              {...register("title")}
            />
            {errors.title ? <p className="text-sm text-red-600">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              rows={5}
              className={cn(
                "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                errors.description && "border-red-500 focus:ring-red-200"
              )}
              placeholder="Share timeline, size, and any special requirements."
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-sm text-red-600">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="location">
                City / District
              </label>
              <input
                id="location"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.location && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Kathmandu"
                {...register("location")}
              />
              {errors.location ? <p className="text-sm text-red-600">{errors.location.message}</p> : null}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Category</p>
              <div className="flex gap-2">
                {PROJECT_CATEGORIES.map((category) => (
                  <label
                    key={category.value}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400",
                      "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                    )}
                  >
                    <input
                      type="radio"
                      value={category.value}
                      className="peer sr-only"
                      {...register("category")}
                    />
                    {category.label}
                  </label>
                ))}
              </div>
              {errors.category ? <p className="text-sm text-red-600">{errors.category.message}</p> : null}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Budget range</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {BUDGET_RANGES.map((budget) => (
                <label
                  key={budget.value}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400",
                    "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                  )}
                >
                  <input
                    type="radio"
                    value={budget.value}
                    className="peer sr-only"
                    {...register("budget")}
                  />
                  {budget.label}
                </label>
              ))}
            </div>
            {errors.budget ? <p className="text-sm text-red-600">{errors.budget.message}</p> : null}
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border border-slate-300"
                {...register("contactVisible")}
              />
              <span className="text-sm text-slate-700">
                Display my phone number to interested professionals.
                {!contactVisible ? " You can still share it manually after initial contact." : ""}
              </span>
            </label>
          </div>
        </div>

        {submitError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </div>
        ) : null}

        {submitSuccess ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {submitSuccess}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Posting..." : "Post project"}
        </button>
      </form>
    </div>
  );
}
