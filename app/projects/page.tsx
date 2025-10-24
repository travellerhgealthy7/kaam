"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function ProjectsInner() {
  const params = useSearchParams();
  const filter = params.get("filter");

  return (
    <div>
      <h1>Projects</h1>
      <p>Filter: {filter || "none"}</p>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div>Loading projects...</div>}>
      <ProjectsInner />
    </Suspense>
  );
}
