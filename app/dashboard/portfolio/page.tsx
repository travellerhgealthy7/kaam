"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useAuth } from "@/components/providers/auth-provider";
import { storage } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { usePortfolio } from "@/hooks/use-portfolio";
import {
  createPortfolioItem,
  deletePortfolioItem,
  updatePortfolioItem,
} from "@/services/portfolio-service";
import type { PortfolioItem } from "@/types/portfolio";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PortfolioSchema = z.object({
  title: z.string().min(3, "Add a project title"),
  description: z
    .string()
    .trim()
    .max(800, "Keep the description under 800 characters")
    .optional()
    .or(z.literal("")),
  projectUrl: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || value.length === 0 || /^https?:\/\//.test(value),
      "Enter a valid URL (include http or https)"
    ),
});

type PortfolioFormValues = z.infer<typeof PortfolioSchema>;

export default function PortfolioDashboardPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const isContractorOrDesigner = useMemo(
    () => profile?.role === "contractor" || profile?.role === "designer",
    [profile?.role]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PortfolioFormValues>({
    resolver: zodResolver(PortfolioSchema),
    defaultValues: {
      title: "",
      description: "",
      projectUrl: "",
    },
  });

  const ownerId = user?.uid;
  const { items, loading: portfolioLoading, error: portfolioError } = usePortfolio(ownerId);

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

    if (!isContractorOrDesigner) {
      router.replace("/dashboard");
    }
  }, [user, profile, loading, isContractorOrDesigner, router]);

  useEffect(() => {
    return () => {
      if (generatedPreview) {
        URL.revokeObjectURL(generatedPreview);
      }
    };
  }, [generatedPreview]);

  const updatePreview = (url: string | null, generated: boolean) => {
    if (generatedPreview && generatedPreview !== url) {
      URL.revokeObjectURL(generatedPreview);
    }

    setImagePreview(url);
    setGeneratedPreview(generated ? url : null);
  };

  const onDrop = (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    const file = acceptedFiles[0];

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setActionError("Please upload a JPEG, PNG, or WEBP image.");
      return;
    }

    setActionError(null);
    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    updatePreview(previewUrl, true);
    setRemoveImage(false);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    accept: {
      "image/jpeg": [".jpeg", ".jpg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    disabled: uploading || isSubmitting,
  });

  const resetForm = () => {
    reset({ title: "", description: "", projectUrl: "" });
    setEditingItem(null);
    setSelectedFile(null);
    setRemoveImage(false);
    updatePreview(null, false);
  };

  const startEditing = (item: PortfolioItem) => {
    setEditingItem(item);
    reset({
      title: item.title,
      description: item.description ?? "",
      projectUrl: item.projectUrl ?? "",
    });
    setSelectedFile(null);
    setRemoveImage(false);
    updatePreview(item.imageUrl ?? null, false);
    setActionError(null);
    setActionSuccess(null);
  };

  const normalizedUrl = (value?: string | null) => {
    if (!value) return undefined;
    const trimmed = value.trim();
    return trimmed.length ? trimmed : undefined;
  };

  const onSubmit = async (values: PortfolioFormValues) => {
    if (!user) return;

    setActionError(null);
    setActionSuccess(null);

    try {
      setUploading(true);

      let uploadedImageUrl: string | null | undefined = editingItem?.imageUrl;

      if (selectedFile) {
        const storageRef = ref(storage, `portfolio/${user.uid}/${Date.now()}-${selectedFile.name}`);
        await uploadBytes(storageRef, selectedFile);
        uploadedImageUrl = await getDownloadURL(storageRef);
      } else if (removeImage) {
        uploadedImageUrl = null;
      }

      const basePayload = {
        title: values.title.trim(),
        description: values.description?.trim() ? values.description.trim() : null,
        projectUrl: normalizedUrl(values.projectUrl),
      };

      if (editingItem) {
        await updatePortfolioItem(editingItem.id, {
          ...basePayload,
          imageUrl: uploadedImageUrl === undefined ? undefined : uploadedImageUrl,
        });
        setActionSuccess("Portfolio item updated.");
      } else {
        const createPayload = {
          ownerId: user.uid,
          title: basePayload.title,
          description: basePayload.description ?? undefined,
          projectUrl: basePayload.projectUrl,
          imageUrl: uploadedImageUrl ?? undefined,
        };
        await createPortfolioItem(createPayload);
        setActionSuccess("Portfolio item added.");
      }

      resetForm();
    } catch (error) {
      console.error(error);
      setActionError("Unable to save portfolio item right now. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item: PortfolioItem) => {
    if (!window.confirm("Delete this portfolio item? This cannot be undone.")) return;

    setActionError(null);
    setActionSuccess(null);

    try {
      await deletePortfolioItem(item.id);
      setActionSuccess("Portfolio item deleted.");
      if (editingItem?.id === item.id) {
        resetForm();
      }
    } catch (error) {
      console.error(error);
      setActionError("Failed to delete portfolio item.");
    }
  };

  if (loading || !profile || !isContractorOrDesigner) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        {loading ? "Loading portfolio..." : "Redirecting..."}
      </div>
    );
  }

  const isProcessing = uploading || isSubmitting;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 py-12">
      <header className="space-y-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          ← Back
        </button>
        <h1 className="text-3xl font-semibold text-slate-900">Portfolio</h1>
        <p className="text-sm text-slate-600">
          Showcase your past work so clients can understand your capabilities at a glance.
        </p>
      </header>

      {actionError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</div>
      ) : null}
      {actionSuccess ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{actionSuccess}</div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingItem ? "Edit portfolio item" : "Add a new portfolio item"}
            </h2>
            <p className="text-sm text-slate-500">
              {editingItem
                ? "Update the details below and save to keep your portfolio fresh."
                : "Highlight a project you&apos;re proud of. Include images and optional links."}
            </p>
          </div>
          {editingItem ? (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-600 transition hover:text-slate-900"
              disabled={isProcessing}
            >
              Cancel editing
            </button>
          ) : null}
        </div>

        <form className="mt-6 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="title">
                Project title
              </label>
              <input
                id="title"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.title && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Modular kitchen for luxury apartment"
                {...register("title")}
              />
              {errors.title ? <p className="text-sm text-red-600">{errors.title.message}</p> : null}
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="description">
                Description (optional)
              </label>
              <textarea
                id="description"
                rows={4}
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.description && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Explain the project scope, your role, and the outcome."
                {...register("description")}
              />
              {errors.description ? (
                <p className="text-sm text-red-600">{errors.description.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="projectUrl">
                Project link (optional)
              </label>
              <input
                id="projectUrl"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.projectUrl && "border-red-500 focus:ring-red-200"
                )}
                placeholder="https://"
                {...register("projectUrl")}
              />
              {errors.projectUrl ? (
                <p className="text-sm text-red-600">{errors.projectUrl.message}</p>
              ) : (
                <p className="text-xs text-slate-500">Include http or https if you share a link.</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <p className="text-sm font-medium text-slate-700">Featured image (optional)</p>
              <div
                {...getRootProps()}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center transition",
                  isDragActive && "border-slate-500 bg-white",
                  (uploading || isSubmitting) && "pointer-events-none opacity-70"
                )}
              >
                <input {...getInputProps()} />
                {imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imagePreview} alt="Preview" className="h-40 w-full max-w-sm rounded-lg object-cover" />
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-900">Drag & drop or click to upload</p>
                    <p className="text-xs text-slate-500">JPEG, PNG, or WEBP up to 5MB</p>
                  </div>
                )}
                {selectedFile ? (
                  <span className="text-xs text-slate-500">{selectedFile.name}</span>
                ) : null}
              </div>

              {editingItem?.imageUrl && !selectedFile ? (
                <button
                  type="button"
                  onClick={() => {
                    if (removeImage) {
                      updatePreview(editingItem.imageUrl ?? null, false);
                      setRemoveImage(false);
                    } else {
                      updatePreview(null, false);
                      setRemoveImage(true);
                    }
                  }}
                  className="text-xs font-medium text-slate-600 transition hover:text-slate-900"
                  disabled={isProcessing}
                >
                  {removeImage ? "Keep existing image" : "Remove existing image"}
                </button>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isProcessing ? (editingItem ? "Saving..." : "Uploading...") : editingItem ? "Save changes" : "Add to portfolio"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Your portfolio items</h2>
            <p className="text-sm text-slate-500">Keep this section updated with your best work.</p>
          </div>
          {portfolioLoading ? <span className="text-xs text-slate-500">Loading...</span> : null}
        </div>

        {portfolioError ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{portfolioError}</div>
        ) : items.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {items.map((item) => (
              <article key={item.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 shadow-sm">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-40 w-full rounded-lg object-cover"
                  />
                ) : null}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                  {item.description ? <p className="text-sm text-slate-600">{item.description}</p> : null}
                  <p className="text-xs text-slate-500">
                    Added {new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </p>
                  {item.projectUrl ? (
                    <a
                      href={item.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
                    >
                      View project ↗
                    </a>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(item)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                    disabled={isProcessing}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-red-200 px-3 py-1 text-sm font-medium text-red-600 transition hover:border-red-300"
                    disabled={isProcessing}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
            <p>No portfolio items yet.</p>
            <p className="mt-2">Add your first project to start impressing potential clients.</p>
          </div>
        )}
      </section>
    </div>
  );
}
