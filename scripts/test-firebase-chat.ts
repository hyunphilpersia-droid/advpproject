import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { deleteApp, getApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getDocsFromServer, getFirestore,
  onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";

process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS = "true";
const { auth, chatStorage, db } = await import("../src/lib/firebase");
const { getOrCreateConversation, sendMessage, subscribeToMessages } = await import("../src/lib/chat");

const projectId = "demo-pawconnect";
const suffix = randomUUID();
const testPassword = randomUUID();
const shelterApp = initializeApp({ apiKey: "demo-key", projectId }, "shelter");
const visitorApp = initializeApp({ apiKey: "demo-key", projectId }, "visitor");
const denied = { code: "permission-denied" };

async function register(accountAuth: typeof auth, store: typeof db, name: string) {
  const { user } = await createUserWithEmailAndPassword(
    accountAuth, `${name}-${suffix}@example.test`, testPassword,
  );
  await setDoc(doc(store, "users", user.uid), {
    name, email: user.email, role: "ADOPTER",
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return user;
}

function waitForMessage(subscribe: (resolve: (texts: string[]) => void, reject: (error: Error) => void) => () => void, text: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      unsubscribe();
      reject(new Error(`Live message did not arrive: ${text}`));
    }, 8000);
    const finish = (error?: Error) => {
      clearTimeout(timer);
      unsubscribe();
      if (error) reject(error);
      else resolve();
    };
    const unsubscribe = subscribe((texts) => {
      if (texts.includes(text)) finish();
    }, finish);
  });
}

try {
  const shelterAuth = getAuth(shelterApp);
  const visitorAuth = getAuth(visitorApp);
  const shelterDb = getFirestore(shelterApp);
  const visitorDb = getFirestore(visitorApp);
  for (const account of [shelterAuth, visitorAuth]) {
    connectAuthEmulator(account, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  for (const store of [shelterDb, visitorDb]) connectFirestoreEmulator(store, "127.0.0.1", 8080);

  const adopter = await register(auth, db, "Adopter");
  const shelter = await register(shelterAuth, shelterDb, "Shelter");
  await assert.rejects(updateDoc(doc(db, "users", adopter.uid), {
    role: "SHELTER_ADMIN", updatedAt: serverTimestamp(),
  }), denied);

  const petId = "buddy";
  const pet = { name: "Buddy", shelterName: "Paw Haven Shelter" };
  const endpoint = `http://127.0.0.1:8080/v1/projects/${projectId}/databases/(default)/documents`;
  const { execFileSync } = await import("node:child_process");
  assert.ok(shelter.email);
  const provisionArgs = ["scripts/provision-shelter.mjs", shelter.email, "--emulator"];
  const runProvision = (...args: string[]) =>
    execFileSync(process.execPath, [...provisionArgs, ...args], { encoding: "utf8" });
  assert.match(runProvision(), /Preflight passed/);
  assert.equal((await getDocFromServer(doc(db, "pets", petId))).exists(), false);
  assert.match(runProvision("--apply"), /Provisioned Paw Haven Shelter/);
  const buddyChange = await fetch(`${endpoint}/pets/${petId}?updateMask.fieldPaths=age`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { age: { stringValue: "3 years" } } }),
  });
  assert.ok(buddyChange.ok);
  assert.match(runProvision("--apply"), /already linked/);
  const shelterRecord = await fetch(`${endpoint}/shelters/${shelter.uid}`, {
    headers: { Authorization: "Bearer owner" },
  });
  assert.equal((await shelterRecord.json()).fields?.adminUid?.stringValue, shelter.uid);
  assert.equal((await getDocFromServer(doc(shelterDb, "users", shelter.uid))).data()?.role, "SHELTER_ADMIN");
  assert.equal((await getDocFromServer(doc(db, "pets", petId))).data()?.age, "3 years");

  const seedArgs = ["--import", "tsx", "scripts/seed-firebase.ts", shelter.uid];
  execFileSync(process.execPath, seedArgs);
  const samplePet = doc(db, "pets", "buddy");
  const seeded = await getDocFromServer(samplePet);
  assert.equal(seeded.data()?.shelterId, shelter.uid);
  assert.match(execFileSync(process.execPath, seedArgs, { encoding: "utf8" }), /Skipped existing pet buddy/);
  assert.deepEqual((await getDocFromServer(samplePet)).data(), seeded.data());

  const input = { adopter, shelterId: shelter.uid, shelterName: pet.shelterName, petId, petName: pet.name };
  await assert.rejects(getOrCreateConversation({ ...input, shelterId: adopter.uid }), denied);
  const [id, reopened] = await Promise.all([getOrCreateConversation(input), getOrCreateConversation(input)]);
  assert.equal(id, reopened);

  const messageQuery = query(collection(shelterDb, "conversations", id, "messages"), orderBy("createdAt"));
  const incoming = waitForMessage((read, fail) =>
    onSnapshot(messageQuery, (snapshot) => read(snapshot.docs.map((message) => message.data().text)), fail),
  "Hello from the adopter");
  await Promise.all([incoming, sendMessage(id, adopter.uid, "Hello from the adopter")]);

  const reply = waitForMessage((read, fail) =>
    subscribeToMessages(id, (messages) => read(messages.map((message) => message.text)), fail),
  "Hello from the shelter");
  const shelterThread = doc(shelterDb, "conversations", id);
  const { writeBatch } = await import("firebase/firestore");
  const batch = writeBatch(shelterDb);
  batch.set(doc(collection(shelterThread, "messages")), {
    senderId: shelter.uid, text: "Hello from the shelter", createdAt: serverTimestamp(),
  });
  batch.update(shelterThread, {
    lastSenderId: shelter.uid, lastMessage: "Hello from the shelter",
    lastMessageAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await Promise.all([reply, batch.commit()]);
  assert.equal((await getDocFromServer(doc(db, "conversations", id))).data()?.lastMessage, "Hello from the shelter");

  await register(visitorAuth, visitorDb, "Visitor");
  await assert.rejects(getDocFromServer(doc(visitorDb, "conversations", id)), denied);
  await assert.rejects(setDoc(doc(collection(visitorDb, "conversations", id, "messages")), {
    senderId: adopter.uid, text: "Unauthorized", createdAt: serverTimestamp(),
  }), denied);
  await assert.rejects(sendMessage(id, shelter.uid, "Impersonation"), denied);
  console.log("Passed chat creation, concurrent reopening, live messages and replies, and access checks.");

  const { getStorage, connectStorageEmulator, getBytes, ref, uploadBytes } = await import("firebase/storage");
  assert.ok(chatStorage);
  const otherStorage = [shelterApp, visitorApp].map((app) => {
    const instance = getStorage(app, "gs://demo-pawconnect.appspot.com");
    connectStorageEmulator(instance, "127.0.0.1", 9199);
    return instance;
  });
  const [shelterStorage, visitorStorage] = otherStorage;
  const { hasUnreadMessages, markConversationRead } = await import("../src/lib/chat");
  const original = (await getDocFromServer(doc(db, "conversations", id))).data();
  const thread = { ...original, id } as import("../src/lib/chat").Conversation;
  assert.equal(hasUnreadMessages(thread, adopter.uid), true);
  assert.equal(hasUnreadMessages(thread, shelter.uid), false);
  await markConversationRead(thread, adopter.uid, thread.lastMessageAt!);
  const read = (await getDocFromServer(doc(db, "conversations", id))).data();
  assert.equal(hasUnreadMessages({ ...read, id } as import("../src/lib/chat").Conversation, adopter.uid), false);
  await assert.rejects(updateDoc(doc(db, "conversations", id), { shelterReadAt: thread.lastMessageAt }), denied);

  const photoBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=", "base64");
  await sendMessage(id, adopter.uid, "", new Blob([photoBytes], { type: "image/png" }));
  const mediaQuery = await getDocsFromServer(collection(db, "conversations", id, "messages"));
  const photo = mediaQuery.docs.find((item) => item.data().attachment === "photo");
  assert.ok(photo);
  const photoPath = `chat-media/${id}/${adopter.uid}/${photo.id}`;
  assert.deepEqual(Buffer.from(await getBytes(ref(shelterStorage, photoPath))), photoBytes);
  await assert.rejects(getBytes(ref(visitorStorage, photoPath)), { code: "storage/unauthorized" });
  await assert.rejects(uploadBytes(ref(visitorStorage, `chat-media/${id}/${visitorAuth.currentUser!.uid}/outsider`), photoBytes, { contentType: "image/png" }), { code: "storage/unauthorized" });
  await assert.rejects(uploadBytes(ref(shelterStorage, `chat-media/${id}/${shelter.uid}/invalid`), photoBytes, { contentType: "text/html" }), { code: "storage/unauthorized" });

  await signInWithEmailAndPassword(auth, shelter.email!, testPassword);
  const video = new Blob([new Uint8Array([26, 69, 223, 163])], { type: "video/webm" });
  await sendMessage(id, shelter.uid, "A clip", video);
  const media = await getDocsFromServer(collection(db, "conversations", id, "messages"));
  const saved = media.docs.find((item) => item.data().attachment === "video");
  assert.ok(saved);
  await signInWithEmailAndPassword(auth, adopter.email!, testPassword);
  assert.equal((await getBytes(ref(chatStorage, `chat-media/${id}/${shelter.uid}/${saved.id}`))).byteLength, video.size);
  const latest = (await getDocFromServer(doc(db, "conversations", id))).data();
  assert.equal(hasUnreadMessages({ ...latest, id } as import("../src/lib/chat").Conversation, adopter.uid), true);
  console.log("Passed unread receipts, two-way chat attachments, media validation, and outsider access checks.");


  const { addShelterPet, deleteShelterPet, getDashboardRole, getFirestorePet, getShelterProfile,
    subscribeToAvailablePets, subscribeToShelterPets, updateShelterPet } = await import("../src/lib/pet-firestore");
  assert.equal(await getDashboardRole(adopter.uid), "ADOPTER");
  await assert.rejects(getShelterProfile(shelter.uid), denied);

  const otherShelter = visitorAuth.currentUser;
  assert.ok(otherShelter);
  for (const [path, fields] of [
    [`users/${otherShelter.uid}?updateMask.fieldPaths=role`, { role: "SHELTER_ADMIN" }],
    [`shelters/${otherShelter.uid}`, { name: "Other Shelter", adminUid: otherShelter.uid }],
  ] as const) {
    const response = await fetch(`${endpoint}/${path}`, {
      method: "PATCH",
      headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { stringValue: value }])),
      }),
    });
    assert.ok(response.ok, `Fixture request failed (HTTP ${response.status})`);
  }

  const listing = {
    name: "Phase 4 test pet",
    type: "Dog",
    breed: "Mixed breed",
    age: "2 years",
    sex: "Male",
    size: "Medium",
    image: "/images/puppy.jpg",
    description: "A friendly dog.",
    availability: "Available",
  } as const;

  await assert.rejects(addShelterPet({ id: adopter.uid, name: "Unauthorized Shelter" }, listing), denied);
  await assert.rejects(updateDoc(doc(db, "pets", "buddy"), { age: "4 years" }), denied);
  await assert.rejects(deleteDoc(doc(db, "pets", "buddy")), denied);

  await signInWithEmailAndPassword(auth, shelter.email!, testPassword);
  assert.equal(await getDashboardRole(shelter.uid), "SHELTER_ADMIN");
  const profile = await getShelterProfile(shelter.uid);
  assert.equal(profile.name, "Paw Haven Shelter");
  await assert.rejects(getShelterProfile(otherShelter.uid), denied);
  await assert.rejects(setDoc(doc(db, "shelters", shelter.uid), { name: "Changed" }), denied);
  await assert.rejects(addShelterPet({ ...profile, name: "Spoofed name" }, listing), denied);
  await assert.rejects(addShelterPet(profile, { ...listing, description: "  " }), denied);
  await assert.rejects(addShelterPet(profile, { ...listing, image: "https://example.test/image.jpg" }), denied);
  await assert.rejects(addShelterPet(profile, { ...listing, age: "x".repeat(41) }), denied);

  const otherPet = doc(collection(visitorDb, "pets"));
  await setDoc(otherPet, { ...listing, name: "Other test pet", shelterId: otherShelter.uid, shelterName: "Other Shelter" });
  const listed = waitForMessage((read, fail) => subscribeToShelterPets(shelter.uid, (pets) => {
    assert.ok(pets.every((pet) => pet.shelterId === shelter.uid));
    read(pets.map((pet) => pet.name));
  }, fail), listing.name);

  const publiclyListed = waitForMessage((read, fail) => subscribeToAvailablePets(
    (pets) => read(pets.map((pet) => pet.name)), fail,
  ), listing.name);

  const petRef = await addShelterPet(profile, listing);
  await Promise.all([listed, publiclyListed]);
  assert.equal((await getFirestorePet(petRef.id))?.shelterId, shelter.uid);
  const crossShelterRef = doc(visitorDb, "pets", petRef.id);
  await assert.rejects(updateDoc(crossShelterRef, { name: "Unauthorized edit" }), denied);
  await assert.rejects(deleteDoc(crossShelterRef), denied);
  await assert.rejects(updateDoc(petRef, { shelterId: otherShelter.uid }), denied);
  await assert.rejects(updateDoc(petRef, { shelterName: "Other Shelter" }), denied);

  const hidden = waitForMessage((read, fail) => subscribeToAvailablePets((pets) => {
    if (!pets.some((pet) => pet.name === listing.name)) read(["hidden"]);
  }, fail), "hidden");
  await Promise.all([hidden, updateShelterPet(petRef.id, { ...listing, availability: "Pending" })]);
  assert.equal((await getFirestorePet(petRef.id))?.availability, "Pending");
  await updateShelterPet(petRef.id, { ...listing, name: "Renamed", availability: "Adopted" });
  assert.equal((await getFirestorePet(petRef.id))?.name, "Renamed");
  assert.equal((await getFirestorePet(petRef.id))?.availability, "Adopted");
  await deleteShelterPet(petRef.id);
  assert.equal(await getFirestorePet(petRef.id), null);
  assert.ok(await getFirestorePet(otherPet.id));
  console.log("Passed shelter dashboard role and profile, listing CRUD, availability, and ownership checks.");

  const { approveAdoption, hasUnreadApplication, markApplicationSeen, submitAdoption, subscribeToAdoptions, updateAdoption } = await import("../src/lib/adoptions");
  const candidateRef = await addShelterPet(profile, { ...listing, name: "Adoption candidate" });
  const withdrawalRef = await addShelterPet(profile, { ...listing, name: "Withdrawal candidate" });
  const rejectionRef = await addShelterPet(profile, { ...listing, name: "Rejection candidate" });
  const candidate = await getFirestorePet(candidateRef.id);
  const withdrawalPet = await getFirestorePet(withdrawalRef.id);
  const rejectionPet = await getFirestorePet(rejectionRef.id);
  assert.ok(candidate && withdrawalPet && rejectionPet);

  const answers = { adopterName: "Demo adopter", reason: "Prepared for a long-term commitment.", household: "Two adults." };
  await assert.rejects(submitAdoption(auth.currentUser!, candidate, answers), denied);
  await signInWithEmailAndPassword(auth, adopter.email!, testPassword);
  await assert.rejects(submitAdoption(adopter, { ...candidate, shelterId: otherShelter.uid }, answers), denied);

  const firstId = `${adopter.uid}_${candidate.id}`;
  const firstRef = doc(db, "adoptions", firstId);
  const ownList = waitForMessage((read, fail) =>
    subscribeToAdoptions(adopter.uid, false, (applications) => read(applications.map((item) => item.id)), fail),
  firstId);
  await Promise.all([ownList, submitAdoption(adopter, candidate, answers)]);
  const shelterApplication = doc(shelterDb, "adoptions", firstId);
  const pendingSnapshot = await getDocFromServer(shelterApplication);
  const pendingApp = { ...pendingSnapshot.data(), id: firstId } as import("../src/lib/adoptions").Adoption;
  assert.equal(hasUnreadApplication(pendingApp, true), true);
  assert.equal(hasUnreadApplication(pendingApp, false), false);
  await assert.rejects(updateDoc(firstRef, { shelterSeenAt: pendingApp.updatedAt }), denied);
  await assert.rejects(updateDoc(doc(visitorDb, "adoptions", firstId), { shelterSeenAt: pendingApp.updatedAt }), denied);
  await assert.rejects(updateDoc(shelterApplication, { shelterSeenAt: serverTimestamp() }), denied);
  await updateDoc(shelterApplication, { shelterSeenAt: pendingApp.updatedAt });
  assert.equal(hasUnreadApplication({
    ...(await getDocFromServer(shelterApplication)).data(), id: firstId,
  } as import("../src/lib/adoptions").Adoption, true), false);

  await assert.rejects(submitAdoption(adopter, candidate, answers), /already submitted/);
  await assert.rejects(updateAdoption(firstId, "Rejected"), denied);
  await assert.rejects(getDocFromServer(doc(visitorDb, "adoptions", firstId)), denied);
  await assert.rejects(updateDoc(doc(visitorDb, "adoptions", firstId), {
    status: "Rejected", updatedAt: serverTimestamp(),
  }), denied);
  await assert.rejects(updateDoc(firstRef, { household: "Changed after submission" }), denied);

  await submitAdoption(adopter, withdrawalPet, answers);
  const withdrawalId = `${adopter.uid}_${withdrawalPet.id}`;
  await updateAdoption(withdrawalId, "Withdrawn");
  assert.equal((await getDocFromServer(doc(db, "adoptions", withdrawalId))).data()?.status, "Withdrawn");
  await submitAdoption(adopter, rejectionPet, answers);

  const otherAdopter = await register(auth, db, "Second-adopter");
  await assert.rejects(getDocFromServer(firstRef), denied);
  await submitAdoption(otherAdopter, candidate, answers);
  const secondId = `${otherAdopter.uid}_${candidate.id}`;

  await signInWithEmailAndPassword(auth, shelter.email!, testPassword);
  await waitForMessage((read, fail) =>
    subscribeToAdoptions(shelter.uid, true, (applications) => read(applications.map((item) => item.id)), fail),
  firstId);
  await assert.rejects(updateDoc(firstRef, { status: "Approved", updatedAt: serverTimestamp() }), denied);
  await assert.rejects(updateDoc(candidateRef, { availability: "Adopted", approvedAdoptionId: firstId }), denied);
  await assert.rejects(updateAdoption(withdrawalId, "Rejected"), denied);

  const decisions = await Promise.allSettled([approveAdoption(firstId, candidate.id), approveAdoption(secondId, candidate.id)]);
  assert.equal(decisions.filter((result) => result.status === "fulfilled").length, 1);
  const approved = await getFirestorePet(candidate.id);
  assert.equal(approved?.availability, "Adopted");
  assert.ok(approved?.approvedAdoptionId === firstId || approved?.approvedAdoptionId === secondId);
  const winning = doc(db, "adoptions", approved.approvedAdoptionId);
  assert.equal((await getDocFromServer(winning)).data()?.status, "Approved");
  await assert.rejects(updateDoc(candidateRef, { availability: "Available" }), denied);
  await assert.rejects(deleteShelterPet(candidate.id), denied);
  const rejectionId = `${adopter.uid}_${rejectionPet.id}`;
  await updateAdoption(rejectionId, "Rejected");

  await signInWithEmailAndPassword(auth, adopter.email!, testPassword);
  const rejected = (await getDocFromServer(doc(db, "adoptions", rejectionId))).data();
  assert.equal(rejected?.status, "Rejected");
  const rejectedApp = { ...rejected, id: rejectionId } as import("../src/lib/adoptions").Adoption;
  assert.equal(hasUnreadApplication(rejectedApp, false), true);
  assert.equal(hasUnreadApplication(rejectedApp, true), false);
  await assert.rejects(updateDoc(doc(shelterDb, "adoptions", rejectionId), { adopterSeenAt: rejectedApp.updatedAt }), denied);
  await markApplicationSeen(rejectedApp, false);
  assert.equal(hasUnreadApplication({
    ...(await getDocFromServer(doc(db, "adoptions", rejectionId))).data(), id: rejectionId,
  } as import("../src/lib/adoptions").Adoption, false), false);

  await assert.rejects(submitAdoption(adopter, { ...candidate, id: candidate.id }, answers), /already submitted/);
  console.log("Passed adoption submission, duplicate prevention, privacy, withdrawal, rejection, atomic approval, and concurrent review checks.");


  const { bookVetAppointment, changeVetAppointment, subscribeToVetAppointments, subscribeToVetSlots } =
    await import("../src/lib/vet-appointments");
  const runVetSeed = () => execFileSync(process.execPath, ["scripts/seed-vet-schedule.mjs"], { encoding: "utf8" });
  assert.match(runVetSeed(), /18 created, 0 existing/);
  assert.match(runVetSeed(), /0 created, 18 existing/);
  const owner = approved.approvedAdoptionId === firstId ? adopter : otherAdopter;
  const nonOwner = owner.uid === adopter.uid ? otherAdopter : adopter;
  const ownedAdoption = { ...answers, adopterId: owner.uid, adopterEmail: owner.email!, id: winning.id,
    petId: candidate.id, petName: candidate.name, shelterId: shelter.uid, shelterName: profile.name,
    status: "Approved", createdAt: null,
  } as const;
  let slotIds: string[] = [];
  await waitForMessage((read, fail) => subscribeToVetSlots((slots) => {
    slotIds = slots.filter((slot) => slot.serviceId === "checkup").map((slot) => slot.id);
    if (slotIds.length > 1) read(["ready"]);
  }, fail), "ready");
  const [slotA, slotB] = slotIds;
  assert.ok(slotA && slotB);

  await signInWithEmailAndPassword(auth, nonOwner.email!, testPassword);
  await assert.rejects(bookVetAppointment(nonOwner.uid, ownedAdoption, slotA, "Checkup"), denied);
  await assert.rejects(updateDoc(doc(db, "vetSlots", slotA), { bookingId: "forged" }), denied);
  await signInWithEmailAndPassword(auth, owner.email!, testPassword);

  const attempts = await Promise.allSettled([
    bookVetAppointment(owner.uid, ownedAdoption, slotA, "Routine visit"),
    bookVetAppointment(owner.uid, ownedAdoption, slotA, "Routine visit"),
  ]);
  assert.equal(attempts.filter((item) => item.status === "fulfilled").length, 1);
  const booked = attempts.find((item) => item.status === "fulfilled");
  assert.ok(booked);
  const bookingId = booked.value;
  const appointmentRef = doc(db, "appointments", bookingId);
  const firstSlot = doc(db, "vetSlots", slotA);
  const nextSlot = doc(db, "vetSlots", slotB);

  await waitForMessage((read, fail) =>
    subscribeToVetAppointments(owner.uid, (appointments) => read(appointments.map((item) => item.id)), fail),
  bookingId);
  assert.equal((await getDocFromServer(firstSlot)).data()?.bookingId, bookingId);
  assert.match(runVetSeed(), /0 created, 18 existing/);
  assert.equal((await getDocFromServer(firstSlot)).data()?.bookingId, bookingId);
  await assert.rejects(updateDoc(firstSlot, { bookingId: null }), denied);
  await assert.rejects(updateDoc(appointmentRef, { status: "Cancelled", updatedAt: serverTimestamp() }), denied);

  await signInWithEmailAndPassword(auth, nonOwner.email!, testPassword);
  await assert.rejects(getDocFromServer(appointmentRef), denied);
  await assert.rejects(changeVetAppointment(bookingId), denied);
  await assert.rejects(getDocFromServer(doc(shelterDb, "appointments", bookingId)), denied);

  await signInWithEmailAndPassword(auth, owner.email!, testPassword);
  await changeVetAppointment(bookingId, slotB);
  assert.equal((await getDocFromServer(firstSlot)).data()?.bookingId, null);
  assert.equal((await getDocFromServer(nextSlot)).data()?.bookingId, bookingId);
  assert.equal((await getDocFromServer(appointmentRef)).data()?.slotId, slotB);
  const runReset = (...flags: string[]) => execFileSync(
    process.execPath, ["scripts/reset-test-adoption.mjs", candidate.id, ...flags], { encoding: "utf8" },
  );
  assert.throws(() => runReset("--apply"), /upcoming vet visit/);
  await changeVetAppointment(bookingId);
  assert.equal((await getDocFromServer(nextSlot)).data()?.bookingId, null);
  assert.equal((await getDocFromServer(appointmentRef)).data()?.status, "Cancelled");
  await assert.rejects(changeVetAppointment(bookingId, slotA), /can no longer be changed/);
  console.log("Passed vet schedule seeding, adopted-pet eligibility, competing bookings, privacy, rescheduling, and cancellation.");

  assert.match(runReset(), /Preview.*Available.*Withdrawn/);
  assert.equal((await getFirestorePet(candidate.id))?.availability, "Adopted");
  assert.match(runReset("--apply"), /is available.*Withdrawn/);
  assert.equal((await getFirestorePet(candidate.id))?.availability, "Available");
  assert.equal((await getDocFromServer(winning)).data()?.status, "Withdrawn");
  assert.match(runReset("--apply"), /already available/);
  console.log("Passed preview and reset of a test adoption, including an active-appointment safeguard.");
} finally {
  await Promise.all([deleteApp(getApp()), deleteApp(shelterApp), deleteApp(visitorApp)]);
}
