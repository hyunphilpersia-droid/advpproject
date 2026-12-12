import type { User } from "firebase/auth";
import {
  collection, doc, getDocFromServer, onSnapshot, query, runTransaction, serverTimestamp,
  setDoc, updateDoc, where, type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { FirestorePet } from "@/lib/pet-firestore";

export type AdoptionStatus = "Pending" | "Approved" | "Rejected" | "Withdrawn";

export type Adoption = {
  id: string;
  adopterId: string;
  adopterName: string;
  adopterEmail: string;
  petId: string;
  petName: string;
  shelterId: string;
  shelterName: string;
  reason: string;
  household: string;
  status: AdoptionStatus;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
  adopterSeenAt?: Timestamp;
  shelterSeenAt?: Timestamp;
};

export function subscribeToAdoptions(
  uid: string,
  shelter: boolean,
  onChange: (applications: Adoption[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    query(collection(db, "adoptions"), where(shelter ? "shelterId" : "adopterId", "==", uid)),
    (snapshot) => onChange(snapshot.docs.map((item) => ({ ...item.data(), id: item.id } as Adoption))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))),
    onError,
  );
}

export function hasUnreadApplication(application: Adoption, shelter: boolean) {
  const relevant = shelter
    ? application.status === "Pending" || application.status === "Withdrawn"
    : application.status === "Approved" || application.status === "Rejected";
  const receipt = shelter ? application.shelterSeenAt : application.adopterSeenAt;
  return relevant && Boolean(application.updatedAt &&
    (!receipt || application.updatedAt.toMillis() > receipt.toMillis()));
}

export function markApplicationSeen(application: Adoption, shelter: boolean) {
  if (!application.updatedAt || !hasUnreadApplication(application, shelter)) return Promise.resolve();
  const field = shelter ? "shelterSeenAt" : "adopterSeenAt";
  return updateDoc(doc(db, "adoptions", application.id), { [field]: application.updatedAt });
}


export async function submitAdoption(
  user: User,
  pet: FirestorePet,
  input: Pick<Adoption, "adopterName" | "reason" | "household">,
) {
  const application = doc(db, "adoptions", `${user.uid}_${pet.id}`);
  const adopterName = input.adopterName.trim();
  const reason = input.reason.trim();
  const household = input.household.trim();
  if (!adopterName || !reason || !household || !user.email) {
    throw new Error("Complete all application fields before submitting.");
  }

  try {
    await setDoc(application, {
      adopterId: user.uid,
      adopterName,
      adopterEmail: user.email,
      petId: pet.id,
      petName: pet.name,
      shelterId: pet.shelterId,
      shelterName: pet.shelterName,
      reason,
      household,
      status: "Pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const existing = await getDocFromServer(application).catch(() => null);
    if (existing?.exists()) throw new Error("You already submitted an application for this pet.");
    throw error;
  }
}

export function updateAdoption(id: string, status: "Rejected" | "Withdrawn") {
  return updateDoc(doc(db, "adoptions", id), { status, updatedAt: serverTimestamp() });
}

export async function approveAdoption(id: string, petId: string) {
  const applicationRef = doc(db, "adoptions", id);
  const petRef = doc(db, "pets", petId);
  await runTransaction(db, async (transaction) => {
    const [application, pet] = await Promise.all([
      transaction.get(applicationRef), transaction.get(petRef),
    ]);
    const applicationData = application.data();
    const petData = pet.data();
    if (applicationData?.status !== "Pending" || applicationData.petId !== petId) {
      throw new Error("This application is no longer pending.");
    }
    if (!petData || !["Available", "Pending"].includes(petData.availability) || petData.approvedAdoptionId) {
      throw new Error("This pet is no longer available for approval.");
    }
    transaction.update(applicationRef, { status: "Approved", updatedAt: serverTimestamp() });
    transaction.update(petRef, { availability: "Adopted", approvedAdoptionId: id });
  });
}
