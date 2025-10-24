"use client";

import { useState } from "react";
import Link from "next/link";

import { SUPPLY_PRICE_RANGES } from "@/constants/supply";
import { cn } from "@/lib/utils";
import { getUserProfile } from "@/services/user-service";
import type { SupplyListing } from "@/types/supply";

const PRICE_LABEL_LOOKUP = Object.fromEntries(
  SUPPLY_PRICE_RANGES.map((range) => [range.value, range.label])
);

interface SupplyCardProps {
  listing: SupplyListing;
}

export function SupplyCard({ listing }: SupplyCardProps) {
  const [contactInfo, setContactInfo] = useState<{ phone?: string; name?: string } | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const revealContact = async () => {
    if (!listing.contactVisible) {
      setError("Supplier prefers to share contact after initial enquiry.");
      return;
    }

    setError(null);
    setRevealing(true);

    try {
      const profile = await getUserProfile(listing.ownerId);
      if (!profile || !profile.phone) {
        setError("Contact information is not available yet.");
        setContactInfo(null);
        return;
      }

      setContactInfo({ phone: profile.phone, name: profile.name ?? undefined });
    } catch (err) {
      console.error("Failed to reveal contact", err);
      setError("Unable to show contact right now. Please try again later.");
    } finally {
      setRevealing(false);
    }
  };

  const whatsappLink = contactInfo?.phone
    ? `https://wa.me/${contactInfo.phone}?text=${encodeURIComponent(
        `Hi, I saw your "${listing.name}" on BuildLink and I'd like to learn more.`
      )}`
    : undefined;

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      {listing.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={listing.imageUrl} alt={listing.name} className="h-48 w-full rounded-xl object-cover" />
      ) : null}

      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-slate-900">{listing.name}</h3>
        <p className="text-xs uppercase text-slate-500">{listing.category}</p>
        <p className="text-sm text-slate-600 line-clamp-3">{listing.description}</p>
        <p className="text-xs text-slate-500">
          Price range: {PRICE_LABEL_LOOKUP[listing.priceRange] ?? listing.priceRange}
        </p>
        <p className="text-xs text-slate-500">
          Delivery areas: {listing.deliveryAreas.length ? listing.deliveryAreas.join(", ") : "On request"}
        </p>
        <p className="text-xs text-slate-500">Availability: {listing.availability}</p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>
      ) : null}

      <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/profile/${listing.ownerId}`}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
        >
          View supplier profile
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={cn(
              "inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800",
              revealing && "cursor-not-allowed opacity-70"
            )}
            disabled={revealing}
            onClick={revealContact}
          >
            {revealing ? "Loading contact..." : contactInfo?.phone ? "Contact revealed" : "Reveal contact"}
          </button>

          {contactInfo?.phone ? (
            <div className="flex gap-2">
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
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
