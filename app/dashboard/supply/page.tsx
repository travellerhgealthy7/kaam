"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/components/providers/auth-provider";
import { SUPPLIER_CATEGORIES, CITY_OPTIONS } from "@/constants/user";
import { SUPPLY_PRICE_RANGES } from "@/constants/supply";
import { storage } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { useSupplyListings } from "@/hooks/use-supply-listings";
import {
  createSupplyListing,
  deleteSupplyListing,
  updateSupplyListing,
} from "@/services/supply-service";
import type { SupplyListing } from "@/types/supply";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const SupplySchema = z.object({
  name: z.string().min(3, "Add a product or property name"),
  category: z.string().min(1, "Select a category"),
  description: z
    .string()
    .trim()
    .min(20, "Provide at least 20 characters")
    .max(1200, "Keep the description under 1200 characters"),
  priceRange: z.enum(["under_50k", "50k_200k", "200k_500k", "500k_1m", "over_1m"]),
  availability: z.string().min(3, "Share availability details"),
  deliveryAreas: z.array(z.string()).min(1, "Select at least one delivery area"),
  contactVisible: z.boolean(),
});

type SupplyFormValues = z.infer<typeof SupplySchema>;

export default function SupplyDashboardPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editingListing, setEditingListing] = useState<SupplyListing | null>(null);

  const isSupplier = useMemo(() => profile?.role === "supplier", [profile?.role]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SupplyFormValues>({
    resolver: zodResolver(SupplySchema),
    defaultValues: {
      name: "",
      category: "",
      description: "",
      priceRange: "under_50k",
      availability: "",
      deliveryAreas: [],
      contactVisible: true,
    },
  });

  const ownerId = user?.uid;
  const { listings, loading: listingsLoading, error: listingsError } = useSupplyListings(ownerId);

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

    if (!isSupplier) {
      router.replace("/dashboard");
    }
  }, [user, profile, loading, isSupplier, router]);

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
    reset({
      name: "",
      category: "",
      description: "",
      priceRange: "under_50k",
      availability: "",
      deliveryAreas: [],
      contactVisible: true,
    });
    setSelectedFile(null);
    setEditingListing(null);
    setRemoveImage(false);
    updatePreview(null, false);
  };

  const startEditing = (listing: SupplyListing) => {
    setEditingListing(listing);
    reset({
      name: listing.name,
      category: listing.category,
      description: listing.description,
      priceRange: listing.priceRange,
      availability: listing.availability,
      deliveryAreas: listing.deliveryAreas,
      contactVisible: listing.contactVisible,
    });
    setSelectedFile(null);
    setRemoveImage(false);
    updatePreview(listing.imageUrl ?? null, false);
    setActionError(null);
    setActionSuccess(null);
  };

  const deliveryAreas = watch("deliveryAreas");

  const toggleDeliveryArea = (city: string) => {
    const current = new Set(deliveryAreas ?? []);
    if (current.has(city)) {
      current.delete(city);
    } else {
      current.add(city);
    }
    setValue("deliveryAreas", Array.from(current));
  };

  const onSubmit = async (values: SupplyFormValues) => {
    if (!user) return;

    setActionError(null);
    setActionSuccess(null);

    try {
      setUploading(true);

      let uploadedImageUrl: string | null | undefined = editingListing?.imageUrl;

      if (selectedFile) {
        const storageRef = ref(storage, `supplies/${user.uid}/${Date.now()}-${selectedFile.name}`);
        await uploadBytes(storageRef, selectedFile);
        uploadedImageUrl = await getDownloadURL(storageRef);
      } else if (removeImage) {
        uploadedImageUrl = null;
      }

      const normalizedDescription = values.description.trim();

      const payload = {
        name: values.name.trim(),
        category: values.category,
        description: normalizedDescription,
        priceRange: values.priceRange,
        availability: values.availability.trim(),
        deliveryAreas: values.deliveryAreas,
        contactVisible: values.contactVisible,
      };

      const imageUrlUpdate: string | null | undefined =
        uploadedImageUrl === undefined ? undefined : uploadedImageUrl;

      if (editingListing) {
        await updateSupplyListing(editingListing.id, {
          ...payload,
          imageUrl: imageUrlUpdate,
        });
        setActionSuccess("Listing updated.");
      } else {
        await createSupplyListing({
          ownerId: user.uid,
          ...payload,
          imageUrl: uploadedImageUrl ?? undefined,
        });
        setActionSuccess("Listing added.");
      }

      resetForm();
    } catch (error) {
      console.error(error);
      setActionError("Unable to save listing right now. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (listing: SupplyListing) => {
    if (!window.confirm("Delete this listing? This cannot be undone.")) return;

    setActionError(null);
    setActionSuccess(null);

    try {
      await deleteSupplyListing(listing.id);
      setActionSuccess("Listing deleted.");
      if (editingListing?.id === listing.id) {
        resetForm();
      }
    } catch (error) {
      console.error(error);
      setActionError("Failed to delete listing.");
    }
  };

  if (loading || !profile || !isSupplier) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        {loading ? "Loading supplier tools..." : "Redirecting..."}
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
        <h1 className="text-3xl font-semibold text-slate-900">Supplier listings</h1>
        <p className="text-sm text-slate-600">
          Share materials, equipment, or properties available so BuildLink members can contact you directly.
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
              {editingListing ? "Edit supply listing" : "Add a new supply listing"}
            </h2>
            <p className="text-sm text-slate-500">
              {editingListing
                ? "Update the details below and save to keep your listing current."
                : "Highlight items or properties you can provide to BuildLink professionals."}
            </p>
          </div>
          {editingListing ? (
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
              <label className="block text-sm font-medium text-slate-700" htmlFor="name">
                Listing name
              </label>
              <input
                id="name"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.name && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Premium cement (50kg bags)"
                {...register("name")}
              />
              {errors.name ? <p className="text-sm text-red-600">{errors.name.message}</p> : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.category && "border-red-500 focus:ring-red-200"
                )}
                {...register("category")}
              >
                <option value="">Select</option>
                {SUPPLIER_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category ? <p className="text-sm text-red-600">{errors.category.message}</p> : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="priceRange">
                Price range
              </label>
              <select
                id="priceRange"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.priceRange && "border-red-500 focus:ring-red-200"
                )}
                {...register("priceRange")}
              >
                {SUPPLY_PRICE_RANGES.map((range) => (
                  <option key={range.value} value={range.value}>
                    {range.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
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
                placeholder="Explain specifications, quantity, or property highlights."
                {...register("description")}
              />
              {errors.description ? <p className="text-sm text-red-600">{errors.description.message}</p> : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="availability">
                Availability details
              </label>
              <input
                id="availability"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.availability && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Ready stock, lead time, rental period, etc."
                {...register("availability")}
              />
              {errors.availability ? <p className="text-sm text-red-600">{errors.availability.message}</p> : null}
            </div>

            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-slate-700">Delivery areas</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CITY_OPTIONS.map((city) => (
                  <label
                    key={city}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-400",
                      deliveryAreas?.includes(city) && "border-slate-900 bg-slate-900 text-white"
                    )}
                  >
                    <input
                      type="checkbox"
                      value={city}
                      className="peer sr-only"
                      checked={deliveryAreas?.includes(city) ?? false}
                      onChange={() => toggleDeliveryArea(city)}
                    />
                    {city}
                  </label>
                ))}
              </div>
              {errors.deliveryAreas ? (
                <p className="text-sm text-red-600">{errors.deliveryAreas.message}</p>
              ) : null}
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

              {editingListing?.imageUrl && !selectedFile ? (
                <button
                  type="button"
                  onClick={() => {
                    if (removeImage) {
                      updatePreview(editingListing.imageUrl ?? null, false);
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

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" {...register("contactVisible")} />
                Show my phone number to interested buyers
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isProcessing ? (editingListing ? "Saving..." : "Publishing...") : editingListing ? "Save changes" : "Publish listing"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Your listings</h2>
            <p className="text-sm text-slate-500">Keep this updated so professionals know what you can supply.</p>
          </div>
          {listingsLoading ? <span className="text-xs text-slate-500">Loading...</span> : null}
        </div>

        {listingsError ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{listingsError}</div>
        ) : listings.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {listings.map((listing) => (
              <article key={listing.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 shadow-sm">
                {listing.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={listing.imageUrl} alt={listing.name} className="h-40 w-full rounded-lg object-cover" />
                ) : null}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-slate-900">{listing.name}</h3>
                  <p className="text-xs uppercase text-slate-500">{listing.category}</p>
                  <p className="text-sm text-slate-600 line-clamp-3">{listing.description}</p>
                  <p className="text-xs text-slate-500">
                    Added {new Date(listing.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </p>
                  <p className="text-xs text-slate-500">Delivery: {listing.deliveryAreas.join(", ")}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(listing)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                    disabled={isProcessing}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(listing)}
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
            <p>No listings yet.</p>
            <p className="mt-2">Publish your first listing to start connecting with contractors and designers.</p>
          </div>
        )}
      </section>
    </div>
  );
}
