import { getPets } from "../src/lib/pets";

const shelterId = process.argv[2];
if (!shelterId || !/^[A-Za-z0-9_-]{1,128}$/.test(shelterId)) {
  throw new Error("Pass the UID of a local shelter account.");
}

const documents = "http://127.0.0.1:8080/v1/projects/demo-pawconnect/databases/(default)/documents";
const headers = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const profile = await fetch(`${documents}/users/${shelterId}`, { headers });
if (!profile.ok || (await profile.json()).fields?.role?.stringValue !== "SHELTER_ADMIN") {
  throw new Error("The UID must belong to a SHELTER_ADMIN profile in the demo emulator.");
}

for (const { id, location, ...pet } of getPets().filter((pet) => pet.location === "Paw Haven Shelter")) {
  const response = await fetch(`${documents}/pets/${id}?currentDocument.exists=false`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      fields: Object.fromEntries(
        Object.entries({ ...pet, shelterName: location, shelterId })
          .map(([key, value]) => [key, { stringValue: value }]),
      ),
    }),
  });

  if (response.ok) {
    console.log(`Created ${id}.`);
    continue;
  }

  const existing = await fetch(`${documents}/pets/${id}`, { headers });
  if (!existing.ok) throw new Error(`Unable to seed ${id} (HTTP ${response.status}).`);
  console.log(`Skipped existing pet ${id}.`);
}
