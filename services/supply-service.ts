import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { CreateSupplyListingInput, SupplyListing, UpdateSupplyListingInput } from "@/types/supply";

const SUPPLIES_COLLECTION = "supplies";

export async function createSupplyListing(input: CreateSupplyListingInput) {
  const suppliesRef = collection(db, SUPPLIES_COLLECTION);

  const docRef = await addDoc(suppliesRef, {
    ...input,
    description: input.description.trim(),
    contactVisible: input.contactVisible ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateSupplyListing(id: string, updates: UpdateSupplyListingInput) {
  const docRef = doc(db, SUPPLIES_COLLECTION, id);
  const filteredUpdates = Object.fromEntries(
    Object.entries(updates).filter(([, value]) => value !== undefined)
  );

  await updateDoc(docRef, {
    ...filteredUpdates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSupplyListing(id: string) {
  const docRef = doc(db, SUPPLIES_COLLECTION, id);
  await deleteDoc(docRef);
}

export async function getSupplyListing(id: string): Promise<SupplyListing | null> {
  const docRef = doc(db, SUPPLIES_COLLECTION, id);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    id: snapshot.id,
    ownerId: data.ownerId,
    name: data.name,
    category: data.category,
    description: data.description,
    priceRange: data.priceRange,
    availability: data.availability,
    deliveryAreas: data.deliveryAreas ?? [],
    imageUrl: data.imageUrl,
    contactVisible: data.contactVisible ?? true,
    createdAt: data.createdAt?.toMillis?.() ?? 0,
    updatedAt: data.updatedAt?.toMillis?.() ?? 0,
  };
}

export async function getSupplyListingsByOwner(ownerId: string): Promise<SupplyListing[]> {
  const colRef = collection(db, SUPPLIES_COLLECTION);
  const q = query(colRef, where("ownerId", "==", ownerId), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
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
      createdAt: data.createdAt?.toMillis?.() ?? 0,
      updatedAt: data.updatedAt?.toMillis?.() ?? 0,
    } as SupplyListing;
  });
}

export async function getAllSupplyListings(): Promise<SupplyListing[]> {
  const colRef = collection(db, SUPPLIES_COLLECTION);
  const q = query(colRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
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
      createdAt: data.createdAt?.toMillis?.() ?? 0,
      updatedAt: data.updatedAt?.toMillis?.() ?? 0,
    } as SupplyListing;
  });
}
