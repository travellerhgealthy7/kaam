import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  increment,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { CreateProjectListingInput, ProjectListing } from "@/types/listing";

const PROJECTS_COLLECTION = "projects";

export async function createProjectListing(input: CreateProjectListingInput) {
  const projectsRef = collection(db, PROJECTS_COLLECTION);

  const docRef = await addDoc(projectsRef, {
    ...input,
    contactVisible: input.contactVisible ?? true,
    contactRevealCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getProjectListing(id: string): Promise<ProjectListing | null> {
  const docRef = doc(db, PROJECTS_COLLECTION, id);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    id: snapshot.id,
    ownerId: data.ownerId,
    title: data.title,
    description: data.description,
    location: data.location,
    category: data.category,
    budget: data.budget,
    contactVisible: data.contactVisible,
    createdAt: data.createdAt?.toMillis?.() ?? 0,
    updatedAt: data.updatedAt?.toMillis?.() ?? 0,
    contactRevealCount: data.contactRevealCount ?? 0,
  };
}

export async function incrementProjectContactReveal(id: string) {
  const docRef = doc(db, PROJECTS_COLLECTION, id);

  await updateDoc(docRef, {
    contactRevealCount: increment(1),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProjectListing(id: string) {
  const docRef = doc(db, PROJECTS_COLLECTION, id);
  await deleteDoc(docRef);
}
