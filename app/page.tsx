"use client";

import Link from "next/link";
import { useMemo } from "react";

import { useProjects } from "@/hooks/use-projects";
import { useUsers } from "@/hooks/use-users";
import { useSupplyListings } from "@/hooks/use-supply-listings";
import { ProjectCard } from "@/components/projects/project-card";
import { SupplyCard } from "@/components/supply/supply-card";
import { usePortfolio } from "@/hooks/use-portfolio";

export default function HomePage() {
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const { users } = useUsers();
  const { listings: supplyListings, loading: supplyLoading, error: supplyError } = useSupplyListings();

  const contractorsWithPortfolio = useMemo(() => {
    return users
      .filter((user) => user.role === "contractor" || user.role === "designer")
      .slice(0, 6);
  }, [users]);

  return (
    <div className="bg-slate-50">
      <section className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-16 text-center sm:py-20">
        <div className="space-y-4">
          <span className="inline-flex items-center rounded-full bg-slate-200 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
            BuildLink Phase 2
          </span>
          <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
            Discover professionals, materials, and active projects in one place
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-600 sm:text-base">
            BuildLink connects clients, contractors, designers, suppliers, and agents to collaborate on construction projects across Nepal.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
          <Link
            href="/projects"
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Browse live client projects
          </Link>
          <Link
            href="/dashboard/post-project"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            Post a project
          </Link>
        </div>
      </section>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-6 pb-20">
        <section className="space-y-4">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Featured projects</h2>
              <p className="text-sm text-slate-600">New leads from clients looking to hire now.</p>
            </div>
            <Link
              href="/projects"
              className="text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
            >
              View all projects →
            </Link>
          </header>

          {projectsLoading ? (
            <p className="text-sm text-slate-500">Loading projects...</p>
          ) : projectsError ? (
            <p className="text-sm text-red-600">{projectsError}</p>
          ) : projects.length ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {projects.slice(0, 4).map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">No live projects yet. Check back soon.</p>
          )}
        </section>

        <section className="space-y-4">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Standout work from contractors & designers</h2>
              <p className="text-sm text-slate-600">Case studies recently added to BuildLink portfolios.</p>
            </div>
            <Link
              href="/dashboard/portfolio"
              className="text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
            >
              Share your work →
            </Link>
          </header>

          {contractorsWithPortfolio.length ? (
            <div className="grid gap-5 sm:grid-cols-3">
              {contractorsWithPortfolio.map((profile) => (
                <PortfolioPreview key={profile.uid} ownerId={profile.uid} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">Portfolio highlights will appear here as professionals add them.</p>
          )}
        </section>

        <section className="space-y-4">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Supplier spotlight</h2>
              <p className="text-sm text-slate-600">Materials and equipment currently available through BuildLink.</p>
            </div>
            <Link
              href="/dashboard/supply"
              className="text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
            >
              List your inventory →
            </Link>
          </header>

          {supplyLoading ? (
            <p className="text-sm text-slate-500">Loading supplier listings...</p>
          ) : supplyError ? (
            <p className="text-sm text-red-600">{supplyError}</p>
          ) : supplyListings.length ? (
            <div className="grid gap-5 sm:grid-cols-3">
              {supplyListings.slice(0, 3).map((listing) => (
                <SupplyCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">Supplier listings will appear here once published.</p>
          )}
        </section>
      </main>
    </div>
  );
}

function PortfolioPreview({ ownerId }: { ownerId: string }) {
  const { items, loading } = usePortfolio(ownerId);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-500">Loading portfolio...</div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
        <p>No showcased work yet.</p>
        <Link
          href={`/profile/${ownerId}`}
          className="mt-3 inline-flex text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
        >
          View profile →
        </Link>
      </div>
    );
  }

  const [latest] = items;

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-5 shadow-sm">
      {latest.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={latest.imageUrl} alt={latest.title} className="h-40 w-full rounded-lg object-cover" />
      ) : null}
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-slate-900">{latest.title}</h3>
        {latest.description ? <p className="text-sm text-slate-600 line-clamp-3">{latest.description}</p> : null}
      </div>
      <Link
        href={`/profile/${ownerId}`}
        className="text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
      >
        View profile →
      </Link>
    </article>
  );
}
