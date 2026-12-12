import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, join } from "node:path";

const [email, ...options] = process.argv.slice(2);
if (!email || !/^[^\s@]+@[^\s@]+$/.test(email) ||
    options.some((option) => !["--apply", "--emulator"].includes(option))) {
  console.error("Usage: npm run firebase:provision-shelter -- EMAIL [--emulator] [--apply]");
  process.exit(1);
}

const emulator = options.includes("--emulator");
const apply = options.includes("--apply");
const project = emulator ? "demo-pawconnect" : "pawconnect-ed58c";
const authHost = "https://identitytoolkit.googleapis.com";
const firestoreHost = "https://firestore.googleapis.com";
const database = `projects/${project}/databases/(default)`;
const shelterName = "Paw Haven Shelter";

function productionClients() {
  const packageFile = process.env.PATH?.split(delimiter)
    .map((directory) => join(directory, "..", "firebase-tools", "package.json"))
    .find((file) => existsSync(file));
  if (!packageFile) throw new Error("Run this command through the firebase:provision-shelter npm script.");
  const load = createRequire(packageFile);
  const { Client } = load("./lib/apiv2");
  return {
    auth: new Client({ urlPrefix: authHost }),
    firestore: new Client({ urlPrefix: firestoreHost }),
    async authorize() {
      const account = load("./lib/auth").getGlobalDefaultAccount();
      if (!account) throw new Error("Sign in with Firebase CLI first.");
      await load("./lib/requireAuth").requireAuth({ project, ...account });
    },
  };
}

function emulatorClient(url) {
  return {
    async request({ method, path, body }) {
      const result = await fetch(url + path, {
        method,
        redirect: "error",
        headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: result.status, body: await result.json() };
    },
  };
}

async function provision() {
  const clients = emulator ? {
    auth: emulatorClient("http://127.0.0.1:9099/identitytoolkit.googleapis.com"),
    firestore: emulatorClient("http://127.0.0.1:8080"),
    authorize: async () => {},
  } : productionClients();
  await clients.authorize();

  async function request(client, method, path, body, allowMissing = false) {
    const result = await client.request({ method, path, body, resolveOnHTTPError: true });
    if (allowMissing && result.status === 404) return null;
    if (result.status !== 200) {
      throw new Error(`Firebase ${method} failed (HTTP ${result.status}). Verify CLI permissions or emulator availability.`);
    }
    return result.body;
  }

  const auth = await request(clients.auth, "POST", `/v1/projects/${project}/accounts:lookup`, { email: [email] });
  const [account] = auth.users ?? [];
  if (auth.users?.length !== 1 || account.email?.toLowerCase() !== email.toLowerCase() ||
      account.disabled || !account.localId || account.localId.includes("/")) {
    throw new Error("Expected one enabled Firebase Authentication account matching the supplied email.");
  }

  const uid = account.localId;
  const getDoc = (path, allowMissing = false) =>
    request(clients.firestore, "GET", `/v1/${database}/documents/${path}`, undefined, allowMissing);
  const [profile, buddy, shelter] = await Promise.all([
    getDoc(`users/${encodeURIComponent(uid)}`),
    getDoc("pets/buddy", emulator),
    getDoc(`shelters/${encodeURIComponent(uid)}`, true),
  ]);

  const field = (document, key) => document?.fields?.[key]?.stringValue;
  const role = field(profile, "role");
  if (field(profile, "email")?.toLowerCase() !== email.toLowerCase() ||
      !["ADOPTER", "SHELTER_ADMIN"].includes(role)) {
    throw new Error("The Firebase user must have a matching PawConnect profile.");
  }
  if (buddy && (field(buddy, "name") !== "Buddy" || field(buddy, "shelterName") !== shelterName ||
      (field(buddy, "shelterId") && field(buddy, "shelterId") !== uid))) {
    throw new Error("Buddy is missing, belongs to another shelter, or already has a different shelter link.");
  }
  if (shelter && (field(shelter, "adminUid") !== uid || field(shelter, "name") !== shelterName)) {
    throw new Error("An existing shelter record conflicts with the requested link.");
  }

  if (shelter && field(buddy, "shelterId") === uid && role === "SHELTER_ADMIN") {
    console.log(`Buddy is already linked to the verified shelter account in ${project}.`);
    return;
  }

  const update = (document, fields, updateTime, timestamps = []) => ({
    update: { name: document, fields },
    updateMask: { fieldPaths: Object.keys(fields) },
    currentDocument: updateTime ? { updateTime } : { exists: false },
    updateTransforms: timestamps.map((fieldPath) => ({ fieldPath, setToServerValue: "REQUEST_TIME" })),
  });
  let buddyFields = { shelterId: { stringValue: uid } };
  if (!buddy) {
    const { getPetById } = await import("../src/lib/pets.ts");
    const { id, location, ...sample } = getPetById("buddy");
    if (id !== "buddy" || location !== shelterName) throw new Error("Buddy fixture is invalid.");
    buddyFields = Object.fromEntries(
      Object.entries({ ...sample, shelterId: uid, shelterName }).map(([key, value]) => [key, { stringValue: value }]),
    );
  }

  const writes = [
    update(profile.name, { role: { stringValue: "SHELTER_ADMIN" } }, profile.updateTime, ["updatedAt"]),
    update(buddy?.name ?? `${database}/documents/pets/buddy`, buddyFields, buddy?.updateTime),
    shelter ? { verify: shelter.name, currentDocument: { updateTime: shelter.updateTime } } :
      update(`${database}/documents/shelters/${uid}`, {
        name: { stringValue: shelterName },
        adminUid: { stringValue: uid },
      }, undefined, ["createdAt"]),
  ];

  if (!apply) {
    console.log(`Preflight passed in ${project}. Add --apply to provision the shelter and link Buddy.`);
    return;
  }

  await request(clients.firestore, "POST", `/v1/${database}/documents:commit`, { writes });
  console.log(`Provisioned Paw Haven Shelter and linked Buddy in ${project}.`);
}

try {
  await provision();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Shelter provisioning failed.");
  process.exitCode = 1;
}
