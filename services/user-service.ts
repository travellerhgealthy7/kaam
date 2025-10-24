import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { UserProfile, UserRole } from "@/types/user";

type CreateUserProfileInput = {
  uid: string;
  email: string;
  role: UserRole;
};

type UpdateUserProfileInput = Partial<Omit<UserProfile, "uid" | "email" | "createdAt">>; // ensure uid/email not overwritten

const USERS_COLLECTION = "users";

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    return null;
  }

  return snap.data() as UserProfile;
}

export async function createUserProfile({ uid, email, role }: CreateUserProfileInput) {
  const userRef = doc(db, USERS_COLLECTION, uid);

  const now = Date.now();
  const profile: UserProfile = {
    uid,
    email,
    role,
    profileCompleted: false,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(userRef, profile);

  return profile;
}

export async function updateUserProfile(uid: string, input: UpdateUserProfileInput) {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const filteredInput = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined)
  );

  await updateDoc(userRef, {
    ...filteredInput,
    updatedAt: Date.now(),
  });
}

export async function deleteUserProfile(uid: string) {
  const userRef = doc(db, USERS_COLLECTION, uid);
  await deleteDoc(userRef);
}
