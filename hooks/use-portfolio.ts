import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where, type QueryDocumentSnapshot } from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { PortfolioItem } from "@/types/portfolio";

function mapSnapshotToPortfolioItem(docSnap: QueryDocumentSnapshot): PortfolioItem {
  const data = docSnap.data();
  const createdAtValue = data.createdAt;
  const updatedAtValue = data.updatedAt;

  const createdAt = typeof createdAtValue?.toMillis === "function" ? createdAtValue.toMillis() : createdAtValue ?? Date.now();
  const updatedAt = typeof updatedAtValue?.toMillis === "function" ? updatedAtValue.toMillis() : createdAt;

  return {
    id: docSnap.id,
    ownerId: data.ownerId,
    title: data.title,
    description: data.description,
    imageUrl: data.imageUrl,
    projectUrl: data.projectUrl,
    createdAt,
    updatedAt,
  };
}

export function usePortfolio(ownerId?: string) {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ownerId) {
      setItems([]);
      return;
    }

    setLoading(true);
    const portfolioQuery = query(
      collection(db, "portfolio"),
      where("ownerId", "==", ownerId),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      portfolioQuery,
      (snapshot) => {
        setItems(snapshot.docs.map(mapSnapshotToPortfolioItem));
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load portfolio", err);
        setError("Failed to load portfolio");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [ownerId]);

  return { items, loading, error };
}
