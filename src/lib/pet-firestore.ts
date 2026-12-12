import { addDoc, collection, deleteDoc, doc, getDocFromServer, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type FirestorePet = {
  id: string;
  name: string;
  type: string;
  breed: string;
  age: string;
  image: string;
  shelterName: string;
  shelterId: string;
  availability: "Available" | "Pending" | "Adopted";
  sex: string;
  size: string;
  description: string;
  approvedAdoptionId?: string;
};

function toPet(id: string, data: Record<string, unknown>): FirestorePet {
  return {
    id,
    name: String(data.name ?? "Unnamed pet"),
    type: String(data.type ?? "Other"),
    breed: String(data.breed ?? "Mixed breed"),
    age: String(data.age ?? "Age unknown"),
    image: String(data.image ?? "/images/puppy.jpg"),
    shelterName: String(data.shelterName ?? "Independent shelter"),
    shelterId: String(data.shelterId ?? ""),
    availability: data.availability === "Pending" || data.availability === "Adopted"
      ? data.availability
      : "Available",
    sex: String(data.sex ?? "Unknown"),
    size: String(data.size ?? "Unknown"),
    approvedAdoptionId: typeof data.approvedAdoptionId === "string" ? data.approvedAdoptionId : undefined,
    description: String(data.description ?? "This pet is waiting to meet a loving family."),
  };
}

export function subscribeToAvailablePets(
  onChange: (pets: FirestorePet[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    query(collection(db, "pets"), where("availability", "==", "Available")),
    (snapshot) => onChange(snapshot.docs.map((pet) => toPet(pet.id, pet.data()))),
    onError,
  );
}

export async function getFirestorePet(id: string) {
  const snapshot = await getDocFromServer(doc(db, "pets", id));

  if (!snapshot.exists()) {
    return null;
  }

  return toPet(snapshot.id, snapshot.data());
}

export const PET_TYPES = ["Dog", "Cat", "Other"] as const;
export const PET_AVAILABILITY = ["Available", "Pending", "Adopted"] as const;

export type PetListing = Omit<FirestorePet, "id" | "shelterId" | "shelterName" | "approvedAdoptionId">;

export type ShelterProfile = {
  id: string;
  name: string;
};

export async function getDashboardRole(uid: string) {
  const profile = await getDocFromServer(doc(db, "users", uid));
  return profile.data()?.role === "SHELTER_ADMIN" ? "SHELTER_ADMIN" : "ADOPTER";
}

export async function getShelterProfile(uid: string): Promise<ShelterProfile> {
  const snapshot = await getDocFromServer(doc(db, "shelters", uid));
  const shelter = snapshot.data();
  if (shelter?.adminUid !== uid || typeof shelter.name !== "string" || !shelter.name.trim()) {
    throw new Error("A verified shelter profile is required.");
  }
  return { id: uid, name: shelter.name };
}

export function subscribeToShelterPets(
  uid: string,
  onChange: (pets: FirestorePet[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    query(collection(db, "pets"), where("shelterId", "==", uid)),
    (snapshot) => onChange(snapshot.docs.map((pet) => toPet(pet.id, pet.data()))
      .sort((a, b) => a.name.localeCompare(b.name))),
    onError,
  );
}

export function addShelterPet(shelter: ShelterProfile, listing: PetListing) {
  return addDoc(collection(db, "pets"), {
    ...listing, shelterId: shelter.id, shelterName: shelter.name,
  });
}

export function updateShelterPet(id: string, listing: PetListing) {
  return updateDoc(doc(db, "pets", id), listing);
}

export function deleteShelterPet(id: string) {
  return deleteDoc(doc(db, "pets", id));
}
