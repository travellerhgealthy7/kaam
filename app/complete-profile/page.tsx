"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/components/providers/auth-provider";
import {
  CONTRACTOR_DESIGNER_SERVICES,
  CITY_OPTIONS,
  SUPPLIER_CATEGORIES,
  AGENT_SPECIALTIES,
} from "@/constants/user";
import { cn } from "@/lib/utils";
import { storage } from "@/lib/firebase";
import { updateUserProfile } from "@/services/user-service";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const ProfileSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(7, "Enter a valid phone number"),
  city: z.string().min(1, "Select your city"),
  companyName: z.string().optional(),
  services: z.array(z.string()).optional(),
  supplyCategories: z.array(z.string()).optional(),
  agentSpecialties: z.array(z.string()).optional(),
});

type ProfileFormValues = z.infer<typeof ProfileSchema>;

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);

  const isContractorOrDesigner = useMemo(
    () => profile?.role === "contractor" || profile?.role === "designer",
    [profile?.role]
  );
  const isSupplier = useMemo(() => profile?.role === "supplier", [profile?.role]);
  const isAgent = useMemo(() => profile?.role === "agent", [profile?.role]);
  const showCompanyField = useMemo(() => profile?.role && profile.role !== "client", [profile?.role]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      name: profile?.name ?? "",
      phone: profile?.phone ?? "",
      city: profile?.city ?? CITY_OPTIONS[0],
      companyName: profile?.companyName ?? "",
      services: profile?.services ?? [],
      supplyCategories: profile?.supplyCategories ?? [],
      agentSpecialties: profile?.agentSpecialties ?? [],
    },
  });

  useEffect(() => {
    if (loading) return;
    if (!user || !profile) {
      router.replace("/sign-in");
      return;
    }
    if (profile.profileCompleted) {
      router.replace("/dashboard");
    }
  }, [user, profile, loading, router]);

  useEffect(() => {
    if (profile?.profileImageUrl) {
      setProfileImageUrl(profile.profileImageUrl);
    }
  }, [profile?.profileImageUrl]);

  const onDrop = async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length || !user) return;
    const file = acceptedFiles[0];

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setSubmitError("Please upload a JPEG, PNG, or WEBP image.");
      return;
    }

    try {
      setUploading(true);
      const storageRef = ref(storage, `profiles/${user.uid}/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);
      setProfileImageUrl(downloadUrl);
      await updateUserProfile(user.uid, { profileImageUrl: downloadUrl });
    } catch (error) {
      console.error(error);
      setSubmitError("Failed to upload profile image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpeg", ".jpg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxFiles: 1,
  });

  const onSubmit = async (values: ProfileFormValues) => {
    if (!user || !profile) return;

    setSubmitError(null);

    if (isContractorOrDesigner && (!values.services || values.services.length === 0)) {
      setError("services", { type: "manual", message: "Select at least one service" });
      return;
    }

    if (isSupplier && (!values.supplyCategories || values.supplyCategories.length === 0)) {
      setError("supplyCategories", { type: "manual", message: "Select at least one category" });
      return;
    }

    if (isAgent && (!values.agentSpecialties || values.agentSpecialties.length === 0)) {
      setError("agentSpecialties", { type: "manual", message: "Select at least one specialty" });
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        name: values.name,
        phone: values.phone,
        city: values.city,
        profileCompleted: true,
      };

      if (showCompanyField) {
        payload.companyName = values.companyName ?? "";
      }

      if (isContractorOrDesigner) {
        payload.services = values.services ?? [];
        payload.supplyCategories = [];
        payload.agentSpecialties = [];
      } else if (isSupplier) {
        payload.services = [];
        payload.supplyCategories = values.supplyCategories ?? [];
        payload.agentSpecialties = [];
      } else if (isAgent) {
        payload.services = [];
        payload.supplyCategories = [];
        payload.agentSpecialties = values.agentSpecialties ?? [];
      } else {
        payload.services = [];
        payload.supplyCategories = [];
        payload.agentSpecialties = [];
      }

      await updateUserProfile(user.uid, payload);
      router.push("/dashboard");
    } catch (error) {
      console.error(error);
      setSubmitError("Unable to complete profile. Please try again.");
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 py-12">
      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-500">Step 2 of 2</span>
        <h1 className="text-3xl font-semibold text-slate-900">Complete your profile</h1>
        <p className="text-sm text-slate-600">
          Help other professionals know more about you. We&apos;ll use this information to build trust
          and make relevant connections.
        </p>
      </div>

      <div className="flex flex-col gap-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <div className="space-y-4">
          <h2 className="text-lg font-medium text-slate-900">Profile photo</h2>
          <div
            {...getRootProps()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition",
              isDragActive && "border-slate-500 bg-white",
              uploading && "pointer-events-none opacity-70"
            )}
          >
            <input {...getInputProps()} />
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-200 text-sm font-medium text-slate-700">
              {profileImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImageUrl}
                  alt="Profile"
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                "Upload"
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900">Drag & drop or click to upload</p>
              <p className="text-xs text-slate-500">JPEG, PNG, or WEBP up to 5MB</p>
            </div>
            {uploading ? <span className="text-xs text-slate-500">Uploading...</span> : null}
          </div>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="name">
                Full name
              </label>
              <input
                id="name"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.name && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Your full name"
                {...register("name")}
              />
              {errors.name ? <p className="text-sm text-red-600">{errors.name.message}</p> : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="phone">
                Phone number
              </label>
              <input
                id="phone"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.phone && "border-red-500 focus:ring-red-200"
                )}
                placeholder="Mobile number"
                {...register("phone")}
              />
              {errors.phone ? <p className="text-sm text-red-600">{errors.phone.message}</p> : null}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="city">
                City
              </label>
              <select
                id="city"
                className={cn(
                  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200",
                  errors.city && "border-red-500 focus:ring-red-200"
                )}
                {...register("city")}
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {errors.city ? <p className="text-sm text-red-600">{errors.city.message}</p> : null}
            </div>

            {showCompanyField ? (
              <div className="space-y-2 md:col-span-2">
                <label className="block text-sm font-medium text-slate-700" htmlFor="companyName">
                  Company name (optional)
                </label>
                <input
                  id="companyName"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                  placeholder="Your company or firm"
                  {...register("companyName")}
                />
              </div>
            ) : null}

            {isContractorOrDesigner ? (
              <div className="space-y-3 md:col-span-2">
                <p className="text-sm font-medium text-slate-700">Services offered</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CONTRACTOR_DESIGNER_SERVICES.map((service) => (
                    <label
                      key={service}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-400",
                        "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                      )}
                    >
                      <input
                        type="checkbox"
                        value={service}
                        className="peer sr-only"
                        {...register("services")}
                      />
                      {service}
                    </label>
                  ))}
                </div>
                {errors.services ? (
                  <p className="text-sm text-red-600">{errors.services.message as string}</p>
                ) : null}
              </div>
            ) : null}

            {isSupplier ? (
              <div className="space-y-3 md:col-span-2">
                <p className="text-sm font-medium text-slate-700">Supply categories</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SUPPLIER_CATEGORIES.map((category) => (
                    <label
                      key={category}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-400",
                        "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                      )}
                    >
                      <input
                        type="checkbox"
                        value={category}
                        className="peer sr-only"
                        {...register("supplyCategories")}
                      />
                      {category}
                    </label>
                  ))}
                </div>
                {errors.supplyCategories ? (
                  <p className="text-sm text-red-600">{errors.supplyCategories.message as string}</p>
                ) : null}
              </div>
            ) : null}

            {isAgent ? (
              <div className="space-y-3 md:col-span-2">
                <p className="text-sm font-medium text-slate-700">Specialties</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {AGENT_SPECIALTIES.map((specialty) => (
                    <label
                      key={specialty}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover-border-slate-400",
                        "[input:checked+&]:border-slate-900 [input:checked+&]:bg-slate-900 [input:checked+&]:text-white"
                      )}
                    >
                      <input
                        type="checkbox"
                        value={specialty}
                        className="peer sr-only"
                        {...register("agentSpecialties")}
                      />
                      {specialty}
                    </label>
                  ))}
                </div>
                {errors.agentSpecialties ? (
                  <p className="text-sm text-red-600">{errors.agentSpecialties.message as string}</p>
                ) : null}
              </div>
            ) : null}
          </div>

          {submitError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {submitError}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting || uploading}
            className="flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Saving..." : "Save and continue"}
          </button>
        </form>
      </div>

      <div className="rounded-2xl bg-slate-900 p-6 text-white">
        <h3 className="text-lg font-semibold">Why complete your profile?</h3>
        <ul className="mt-3 space-y-2 text-sm text-slate-200">
          <li>• Boost trust when other professionals discover you</li>
          <li>• Receive more relevant project invitations</li>
          <li>• Showcase your expertise and services</li>
        </ul>
      </div>
    </div>
  );
}
