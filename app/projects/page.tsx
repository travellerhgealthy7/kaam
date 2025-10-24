"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { ProjectFilters } from "@/components/projects/project-filters";
import { ProjectCard } from "@/components/projects/project-card";
import { useProjects } from "@/hooks/use-projects";

export default function ProjectsPage() {
  const searchParams = useSearchParams();
  const { projects, loading, error } = useProjects();

  const filteredProjects = useMemo(() => {
    const location = searchParams?.get("location")?.toLowerCase();
    const category = searchParams?.get("category")?.toLowerCase();
    const budget = searchParams?.get("budget")?.toLowerCase();

    return projects.filter((project) => {
      const matchesLocation = location ? project.location.toLowerCase() === location : true;
      const matchesCategory = category ? project.category === category : true;
      const matchesBudget = budget ? project.budget === budget : true;

      return matchesLocation && matchesCategory && matchesBudget;
    });
  }, [projects, searchParams]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 py-12">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Live client projects</h1>
          <p className="text-sm text-slate-600">
            Discover active construction projects from clients looking for contractors and designers.
          </p>
        </div>
        <Link
          href="/dashboard/post-project"
          className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 sm:w-auto"
        >
          Post a project
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        <ProjectFilters />

        <section className="flex flex-col gap-4">
          {loading ? (
            <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
              Loading projects...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
          ) : filteredProjects.length ? (
            filteredProjects.map((project) => <ProjectCard key={project.id} project={project} />)
          ) : (
            <div className="rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
              <p>No projects match the filters yet.</p>
              <p className="mt-2">Check back soon or broaden your filters.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
