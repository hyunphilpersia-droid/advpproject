import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, join } from "node:path";

const [petId, ...flags] = process.argv.slice(2);
if (!petId || !/^[A-Za-z0-9_-]{1,120}$/.test(petId) ||
    flags.some((flag) => flag !== "--production" && flag !== "--apply")) {
  throw new Error("Usage: npm run firebase:reset-test-adoption -- PET_ID [--production] [--apply]");
}

const production = flags.includes("--production");
const apply = flags.includes("--apply");
const project = production ? "pawconnect-ed58c" : "demo-pawconnect";
const documents = `/v1/projects/${project}/databases/(default)/documents`;
const field = (document, key) => document.fields?.[key]?.stringValue;

async function connect() {
  if (!production) {
    return async ({ method, path, body, queryParams }) => {
      const url = new URL("http://127.0.0.1:8080" + path);
      for (const [key, value] of Object.entries(queryParams ?? {})) url.searchParams.set(key, value);
      const response = await fetch(url, {
        method,
        headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      return { status: response.status, body: await response.json() };
    };
  }

  const packageFile = process.env.PATH?.split(delimiter)
    .map((directory) => join(directory, "..", "firebase-tools", "package.json"))
    .find((file) => existsSync(file));
  if (!packageFile) throw new Error("Run through the firebase:reset-test-adoption npm script.");

  const load = createRequire(packageFile);
  const account = load("./lib/auth").getGlobalDefaultAccount();
  if (!account) throw new Error("Sign in with Firebase CLI first.");
  await load("./lib/requireAuth").requireAuth({ project, ...account });
  const client = new (load("./lib/apiv2").Client)({ urlPrefix: "https://firestore.googleapis.com" });
  return (options) => client.request({ ...options, resolveOnHTTPError: true });
}

async function reset() {
  const send = await connect();
  async function request(method, suffix, body, queryParams) {
    const response = await send({ method, path: documents + suffix, body, queryParams });
    if (response.status !== 200) {
      throw new Error(`Firestore request failed (HTTP ${response.status}). Verify the pet ID and Firebase access.`);
    }
    return response.body;
  }

  const { transaction } = await request("POST", ":beginTransaction", {
    options: apply ? { readWrite: {} } : { readOnly: {} },
  });
  let committed = false;
  try {
    async function getInTransaction(path) {
      const documentName = documents.slice(4) + path;
      const results = await request("POST", ":batchGet", { documents: [documentName], transaction });
      const found = results.find((result) => result.found?.name === documentName)?.found;
      if (!found) throw new Error("The specified Firestore record does not exist.");
      return found;
    }


    const petPath = `/pets/${petId}`;
    const pet = await getInTransaction(petPath);
    const name = field(pet, "name");
    const approvalId = field(pet, "approvedAdoptionId");
    const availability = field(pet, "availability");
    if (availability === "Available" && !approvalId) {
      console.log(`${name} is already available in ${project}. No changes needed.`);
      return;
    }
    if (availability !== "Adopted" || !approvalId || approvalId.includes("/")) {
      throw new Error("The listing has no approved adoption that this reset can reverse.");
    }

    const adoptionPath = `/adoptions/${approvalId}`;
    const adoption = await getInTransaction(adoptionPath);
    if (field(adoption, "status") !== "Approved" || field(adoption, "petId") !== petId ||
        field(adoption, "shelterId") !== field(pet, "shelterId")) {
      throw new Error("The approved application does not match the pet and shelter.");
    }

    const visits = await request("POST", ":runQuery", {
      transaction,
      structuredQuery: {
        from: [{ collectionId: "appointments" }],
        where: { fieldFilter: { field: { fieldPath: "petId" }, op: "EQUAL", value: { stringValue: petId } } },
        select: { fields: [{ fieldPath: "status" }, { fieldPath: "userId" }, { fieldPath: "startsAt" }] },
      },
    });
    if (visits.some(({ document: visit }) =>
      visit && field(visit, "userId") === field(adoption, "adopterId") && field(visit, "status") === "Scheduled" &&
      !(Date.parse(visit.fields?.startsAt?.timestampValue) <= Date.now()))) {
      throw new Error("This adoption has an upcoming vet visit. Resolve the appointment before resetting.");
    }

    if (!apply) {
      console.log(`Preview in ${project}: ${name} will become Available and the linked application will become Withdrawn.`);
      return;
    }

    await request("POST", ":commit", {
      transaction,
      writes: [
        {
          update: { name: pet.name, fields: { availability: { stringValue: "Available" } } },
          updateMask: { fieldPaths: ["availability", "approvedAdoptionId"] },
          currentDocument: { updateTime: pet.updateTime },
        },
        {
          update: { name: adoption.name, fields: { status: { stringValue: "Withdrawn" } } },
          updateMask: { fieldPaths: ["status"] },
          updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
          currentDocument: { updateTime: adoption.updateTime },
        },
      ],
    });
    committed = true;

    const [updatedPet, updatedAdoption] = await Promise.all([
      request("GET", petPath), request("GET", adoptionPath),
    ]);
    if (field(updatedPet, "availability") !== "Available" || field(updatedPet, "approvedAdoptionId") ||
        field(updatedAdoption, "status") !== "Withdrawn") {
      throw new Error("The reset was committed but could not be verified. Check the records before retrying.");
    }
    console.log(`${name} is available in ${project}. The test application remains in history as Withdrawn.`);
  } finally {
    if (!committed) await request("POST", ":rollback", { transaction }).catch(() => {});
  }
}

try {
  await reset();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Test adoption reset failed.");
  process.exitCode = 1;
}

