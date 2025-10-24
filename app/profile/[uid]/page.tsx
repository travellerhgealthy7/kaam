"use client";

import Image from "next/image";
import { notFound } from "next/navigation";

import { useUsers } from "@/hooks/use-users";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useSupplyListings } from "@/hooks/use-supply-listings";
import { PortfolioGrid } from "@/components/profiles/portfolio-grid";
import { SupplyCard } from "@/components/supply/supply-card";

function useUserById(uid: string) {
  const { users, loading, error } = useUsers();
  const user = users.find((item) => item.uid === uid);
  return { user, loading, error };
}

function formatRole(role: string) {
  switch (role) {
    case "client":
      return "Client";
    case "contractor":
      return "Contractor";
    case "designer":
      return "Designer";
    case "supplier":
      return "Supplier";
    case "agent":
      return "Agent";
    default:
      return role;
  }
}

export default function PublicProfilePage({ params }: { params: { uid: string } }) {
  const { user, loading, error } = useUserById(params.uid);
  const isContractorOrDesigner = user?.role === "contractor" || user?.role === "designer";
  const isSupplier = user?.role === "supplier";
  const isAgent = user?.role === "agent";

  const { items: portfolioItems, loading: portfolioLoading } = usePortfolio(user?.uid);
  const {
    listings: supplyListings,
    loading: supplyLoading,
    error: supplyError,
  } = useSupplyListings(isSupplier ? user?.uid : undefined);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-red-600">
        Failed to load profile. Please try again later.
      </div>
    );
  }

  if (!user) {
    notFound();
  }

  const badge = user?.isVerified ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
      ✔️ Verified
    </span>
  ) : null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 py-12">
      <header className="flex flex-col gap-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 sm:flex-row sm:items-center sm:gap-8">
        <div className="relative h-32 w-32 overflow-hidden rounded-full bg-slate-100">
          {user?.profileImageUrl ? (
            <Image src={user.profileImageUrl} alt={user.name ?? "Profile"} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-3xl text-slate-500">
              {user?.name ? user.name.charAt(0).toUpperCase() : "?"}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold text-slate-900">{user?.name ?? "Unnamed professional"}</h1>
            {badge}
          </div>
          <p className="text-sm text-slate-600">{formatRole(user?.role ?? "")}</p>
          <p className="text-sm text-slate-600">{user?.city ?? "City not provided"}</p>
          {user?.services?.length ? (
            <div className="flex flex-wrap gap-2">
              {user.services.map((service) => (
                <span
                  key={service}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {service}
                </span>
              ))}
            </div>
          ) : null}
          {isSupplier && user?.supplyCategories?.length ? (
            <div className="flex flex-wrap gap-2">
              {user.supplyCategories.map((category) => (
                <span
                  key={category}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {category}
                </span>
              ))}
            </div>
          ) : null}
          {isAgent && user?.agentSpecialties?.length ? (
            <div className="flex flex-wrap gap-2">
              {user.agentSpecialties.map((specialty) => (
                <span
                  key={specialty}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {specialty}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Contact</h2>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <p>Email: {user?.email}</p>
          <p>Phone: {user?.phone ?? "Not provided"}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">About</h2>
        <p className="mt-3 text-sm text-slate-600">
          This professional joined BuildLink on {new Date(user?.createdAt ?? Date.now()).toLocaleDateString()}.
          {user?.companyName ? ` They represent ${user.companyName}.` : ""}
        </p>
      </section>

      {isContractorOrDesigner ? (
        <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
          {portfolioLoading ? (
            <p className="text-sm text-slate-500">Loading portfolio...</p>
          ) : portfolioItems.length ? (
            <PortfolioGrid items={portfolioItems} />
          ) : (
            <div className="space-y-2 text-sm text-slate-600">
              <h2 className="text-lg font-semibold text-slate-900">Portfolio</h2>
              <p>This professional hasn&apos;t added any portfolio items yet.</p>
            </div>
          )}
        </section>
      ) : null}

      {isSupplier ? (
        <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
          <header className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-slate-900">Supply listings</h2>
            <p className="text-sm text-slate-600">
              Materials, equipment, or properties currently offered by this supplier.
            </p>
          </header>

          {supplyLoading ? (
            <p className="mt-4 text-sm text-slate-500">Loading listings...</p>
          ) : supplyError ? (
            <p className="mt-4 text-sm text-red-600">Unable to load listings right now.</p>
          ) : supplyListings.length ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {supplyListings.slice(0, 4).map((listing) => (
                <SupplyCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-600">No active listings published yet.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
