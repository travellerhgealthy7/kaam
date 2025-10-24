import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where, type QueryDocumentSnapshot } from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { SupplyListing } from "@/types/supply";

function mapSnapshotToSupply(docSnap: QueryDocumentSnapshot): SupplyListing {
  const data = docSnap.data();
  const createdAtValue = data.createdAt;
  const updatedAtValue = data.updatedAt;

  const createdAt = typeof createdAtValue?.toMillis === "function" ? createdAtValue.toMillis() : createdAtValue ?? Date.now();
  const updatedAt = typeof updatedAtValue?.toMillis === "function" ? updatedAtValue.toMillis() : createdAt;

  return {
    id: docSnap.id,
    ownerId: data.ownerId,
    name: data.name,
    category: data.category,
    description: data.description,
    priceRange: data.priceRange,
    availability: data.availability,
    deliveryAreas: data.deliveryAreas ?? [],
    imageUrl: data.imageUrl,
    contactVisible: data.contactVisible ?? true,
    createdAt,
    updatedAt,
  };
}

export function useSupplyListings(ownerId?: string) {
  const [listings, setListings] = useState<SupplyListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);

    const baseQuery = ownerId
      ? query(
          collection(db, "supplies"),
          where("ownerId", "==", ownerId),
          orderBy("createdAt", "desc")
        )
      : query(collection(db, "supplies"), orderBy("createdAt", "desc"));

    setLoading(true);
    const unsubscribe = onSnapshot(
      baseQuery,
      (snapshot) => {
        setListings(snapshot.docs.map(mapSnapshotToSupply));
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load supplies", err);
        setError("Failed to load supplier listings");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [ownerId]);

  return { listings, loading, error };
}
