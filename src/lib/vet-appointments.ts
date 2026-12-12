import {
  collection, doc, onSnapshot, query, runTransaction, serverTimestamp, Timestamp, where,
  type DocumentData, type DocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Adoption } from "@/lib/adoptions";

export type VetSlot = {
  id: string;
  serviceId: string;
  serviceName: string;
  startsAt: Timestamp;
  bookingId: string | null;
  demo?: boolean;
};

export type VetAppointment = Pick<VetSlot, "serviceId" | "serviceName" | "startsAt"> & {
  id: string;
  petId: string;
  petName: string;
  userId: string;
  slotId: string;
  reason: string;
  status: "Scheduled" | "Cancelled";
};

export function subscribeToVetSlots(onChange: (slots: VetSlot[]) => void, onError: (error: Error) => void) {
  return onSnapshot(
    query(collection(db, "vetSlots"), where("startsAt", ">", Timestamp.now())),
    (snapshot) => onChange(snapshot.docs.map((item) => ({ ...item.data(), id: item.id } as VetSlot))
      .filter((slot) => slot.startsAt.toMillis() > Date.now())
      .sort((a, b) => a.startsAt.toMillis() - b.startsAt.toMillis())),
    onError,
  );
}

export function subscribeToVetAppointments(
  uid: string,
  onChange: (appointments: VetAppointment[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    query(collection(db, "appointments"), where("userId", "==", uid)),
    (snapshot) => onChange(snapshot.docs.map((item) => ({ ...item.data(), id: item.id } as VetAppointment))
      .sort((a, b) => b.startsAt.toMillis() - a.startsAt.toMillis())),
    onError,
  );
}

function openSlot(snapshot: DocumentSnapshot<DocumentData>) {
  const slot = snapshot.data() as Omit<VetSlot, "id"> | undefined;
  if (!slot || slot.bookingId !== null || slot.startsAt.toMillis() <= Date.now()) {
    throw new Error("This time is no longer available. Choose another.");
  }
  return slot;
}

export async function bookVetAppointment(uid: string, pet: Adoption, slotId: string, reason: string) {
  const note = reason.trim();
  if (!note || note.length > 500) throw new Error("Enter a visit reason of 1 to 500 characters.");
  const appointmentRef = doc(collection(db, "appointments"));
  const slotRef = doc(db, "vetSlots", slotId);
  await runTransaction(db, async (transaction) => {
    const slot = openSlot(await transaction.get(slotRef));
    transaction.set(appointmentRef, {
      userId: uid, petId: pet.petId, petName: pet.petName, slotId,
      serviceId: slot.serviceId, serviceName: slot.serviceName, startsAt: slot.startsAt,
      reason: note, status: "Scheduled", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    transaction.update(slotRef, { bookingId: appointmentRef.id });
  });
  return appointmentRef.id;
}

export async function changeVetAppointment(appointmentId: string, newSlotId?: string) {
  const appointmentRef = doc(db, "appointments", appointmentId);
  await runTransaction(db, async (transaction) => {
    const appointment = (await transaction.get(appointmentRef)).data() as VetAppointment | undefined;
    if (!appointment || appointment.status !== "Scheduled" || appointment.startsAt.toMillis() <= Date.now()) {
      throw new Error("This appointment can no longer be changed.");
    }

    const priorSlotRef = doc(db, "vetSlots", appointment.slotId);
    if (newSlotId) {
      const slotRef = doc(db, "vetSlots", newSlotId);
      const slot = openSlot(await transaction.get(slotRef));
      if (slot.serviceId !== appointment.serviceId) throw new Error("Choose a time for the same service.");
      transaction.update(appointmentRef, { slotId: newSlotId, startsAt: slot.startsAt, updatedAt: serverTimestamp() });
      transaction.update(slotRef, { bookingId: appointmentId });
    } else {
      transaction.update(appointmentRef, { status: "Cancelled", updatedAt: serverTimestamp() });
    }
    transaction.update(priorSlotRef, { bookingId: null });
  });
}

export function formatVetTime(date: Timestamp) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short",
  }).format(date.toDate());
}

