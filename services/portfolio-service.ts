import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import type {
  CreatePortfolioItemInput,
  PortfolioItem,
  UpdatePortfolioItemInput,
} from "@/types/portfolio";

const PORTFOLIO_COLLECTION = "portfolio";

export async function createPortfolioItem(input: CreatePortfolioItemInput) {
  const colRef = collection(db, PORTFOLIO_COLLECTION);

  const docRef = await addDoc(colRef, {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updatePortfolioItem(id: string, updates: UpdatePortfolioItemInput) {
  const docRef = doc(db, PORTFOLIO_COLLECTION, id);
  const filteredUpdates = Object.fromEntries(
    Object.entries(updates).filter(([, value]) => value !== undefined)
  );

  await updateDoc(docRef, {
    ...filteredUpdates,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePortfolioItem(id: string) {
  const docRef = doc(db, PORTFOLIO_COLLECTION, id);
  await deleteDoc(docRef);
}

export async function getPortfolioForUser(ownerId: string): Promise<PortfolioItem[]> {
  const colRef = collection(db, PORTFOLIO_COLLECTION);
  const q = query(colRef, where("ownerId", "==", ownerId), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ownerId: data.ownerId,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl,
      projectUrl: data.projectUrl,
      createdAt: data.createdAt?.toMillis?.() ?? 0,
      updatedAt: data.updatedAt?.toMillis?.() ?? 0,
    } as PortfolioItem;
  });
}
