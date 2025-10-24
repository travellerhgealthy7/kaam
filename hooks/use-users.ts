import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { UserProfile } from "@/types/user";

function normalizeTimestamp(value: unknown, fallback: number) {
  if (!value) return fallback;

  if (typeof value === "number") return value;

  if (typeof value === "object" && value !== null && "toMillis" in value) {
    try {
      const result = (value as { toMillis: () => number }).toMillis();
      if (Number.isFinite(result)) return result;
    } catch (error) {
      console.warn("Failed to convert Firestore timestamp", error);
    }
  }

  return fallback;
}

export function useUsers() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const usersQuery = query(collection(db, "users"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      usersQuery,
      (snapshot) => {
        const mapped = snapshot.docs.map((doc) => {
          const data = doc.data() as Record<string, unknown>;
          const now = Date.now();

          const createdAt = normalizeTimestamp(data.createdAt, now);
          const updatedAt = normalizeTimestamp(data.updatedAt, now);

          const services = Array.isArray(data.services) ? (data.services as string[]) : [];
          const supplyCategories = Array.isArray(data.supplyCategories)
            ? (data.supplyCategories as string[])
            : [];
          const agentSpecialties = Array.isArray(data.agentSpecialties)
            ? (data.agentSpecialties as string[])
            : [];

          return {
            uid: (data.uid as string) ?? doc.id,
            email: (data.email as string) ?? "",
            role: (data.role as UserProfile["role"]) ?? "client",
            name: data.name as string | undefined,
            phone: data.phone as string | undefined,
            city: data.city as string | undefined,
            companyName: data.companyName as string | undefined,
            services,
            supplyCategories,
            agentSpecialties,
            profileImageUrl: data.profileImageUrl as string | undefined,
            isVerified: data.isVerified as boolean | undefined,
            profileCompleted: Boolean(data.profileCompleted),
            createdAt,
            updatedAt,
          } satisfies UserProfile;
        });

        setUsers(mapped);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load users", err);
        setError("Failed to load users");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { users, loading, error };
}
