import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, type QueryDocumentSnapshot } from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { ProjectListing } from "@/types/listing";

function mapSnapshotToProject(docSnap: QueryDocumentSnapshot): ProjectListing {
  const data = docSnap.data();
  const createdAtValue = data.createdAt;
  const updatedAtValue = data.updatedAt;

  const createdAt = typeof createdAtValue?.toMillis === "function" ? createdAtValue.toMillis() : createdAtValue ?? Date.now();
  const updatedAt = typeof updatedAtValue?.toMillis === "function" ? updatedAtValue.toMillis() : updatedAtValue ?? createdAt;

  return {
    id: docSnap.id,
    ownerId: data.ownerId,
    title: data.title,
    description: data.description,
    location: data.location,
    category: data.category,
    budget: data.budget,
    contactVisible: data.contactVisible ?? true,
    contactRevealCount: data.contactRevealCount ?? 0,
    createdAt,
    updatedAt,
  };
}

export function useProjects() {
  const [projects, setProjects] = useState<ProjectListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const projectsQuery = query(collection(db, "projects"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      projectsQuery,
      (snapshot) => {
        setProjects(snapshot.docs.map(mapSnapshotToProject));
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load projects", err);
        setError("Failed to load projects");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { projects, loading, error };
}
