"use client";

import { useState } from "react";
import Link from "next/link";
import { PhoneIcon } from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import type { ProjectListing } from "@/types/listing";
import { BUDGET_RANGES } from "@/constants/listing";
import { getUserProfile } from "@/services/user-service";
import { incrementProjectContactReveal } from "@/services/project-service";

interface ProjectCardProps {
  project: ProjectListing;
}

const BUDGET_LABEL_LOOKUP = Object.fromEntries(
  BUDGET_RANGES.map((range) => [range.value, range.label])
);

export function ProjectCard({ project }: ProjectCardProps) {
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [contactInfo, setContactInfo] = useState<{ phone?: string; name?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formattedBudget = BUDGET_LABEL_LOOKUP[project.budget] ?? "Not specified";

  const revealContact = async () => {
    if (!project.contactVisible) {
      setError("Client will share their contact details after initial discussion.");
      return;
    }

    setError(null);
    setRevealing(true);

    try {
      const profile = await getUserProfile(project.ownerId);
      if (!profile || !profile.phone) {
        setError("Contact information is not available yet.");
        setContactInfo(null);
        return;
      }

      setContactInfo({ phone: profile.phone, name: profile.name ?? undefined });
      await incrementProjectContactReveal(project.id);
    } catch (err) {
      console.error("Failed to reveal contact", err);
      setError("Unable to show contact right now. Please try again later.");
    } finally {
      setRevealing(false);
    }
  };

  const whatsappLink = contactInfo?.phone
    ? `https://wa.me/${contactInfo.phone}?text=${encodeURIComponent(
        `Hi, I saw your "${project.title}" on BuildLink and I'm interested.`
      )}`
    : undefined;

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-slate-200 p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <header className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold text-slate-900">{project.title}</h3>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {project.category === "contractor" ? "Contractor need" : "Designer need"}
          </span>
        </div>
        <div className="flex flex-wrap gap-3 text-sm text-slate-600">
          <span>{project.location}</span>
          <span>•</span>
          <span>Budget: {formattedBudget}</span>
          <span>•</span>
          <span>
            Posted {new Date(project.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
      </header>

      <div className="space-y-3 text-sm text-slate-700">
        <p className={cn(!showFullDescription && "line-clamp-3")}>{project.description}</p>
        {project.description.length > 180 ? (
          <button
            type="button"
            className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
            onClick={() => setShowFullDescription((prev) => !prev)}
          >
            {showFullDescription ? "Show less" : "Read more"}
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>
      ) : null}

      <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">
          Contact reveals: <strong>{project.contactRevealCount}</strong>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/profile/${project.ownerId}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            View profile
          </Link>
          <button
            type="button"
            disabled={revealing}
            onClick={revealContact}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <PhoneIcon className="h-4 w-4" />
            {revealing ? "Loading contact..." : contactInfo?.phone ? "Contact revealed" : "Reveal contact"}
          </button>

          {contactInfo?.phone ? (
            <>
              <a
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                href={`tel:${contactInfo.phone}`}
              >
                Call
              </a>
              {whatsappLink ? (
                <a
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Message on WhatsApp
                </a>
              ) : null}
            </>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
