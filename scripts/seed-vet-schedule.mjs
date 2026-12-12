import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, join } from "node:path";

const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => arg !== "--production")) {
  throw new Error("Usage: npm run firebase:seed-vet -- [--production]");
}
const production = args.includes("--production");
const project = production ? "pawconnect-ed58c" : "demo-pawconnect";
const apiPath = `/v1/projects/${project}/databases/(default)/documents`;

async function openFirestore() {
  if (!production) {
    return async (method, path, body) => {
      const response = await fetch("http://127.0.0.1:8080" + path, {
        method,
        headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "error",
      });
      return { status: response.status, body: await response.json() };
    };
  }

  const packageFile = process.env.PATH?.split(delimiter)
    .map((directory) => join(directory, "..", "firebase-tools", "package.json"))
    .find((file) => existsSync(file));
  if (!packageFile) throw new Error("Run through the firebase:seed-vet npm script.");
  const load = createRequire(packageFile);
  const account = load("./lib/auth").getGlobalDefaultAccount();
  if (!account) throw new Error("Sign in with Firebase CLI first.");
  await load("./lib/requireAuth").requireAuth({ project, ...account });
  const client = new (load("./lib/apiv2").Client)({ urlPrefix: "https://firestore.googleapis.com" });
  return (method, path, body) => client.request({ method, path, body, resolveOnHTTPError: true });
}

const services = [
  { id: "checkup", name: "General checkup", hour: 9 },
  { id: "vaccination", name: "Vaccination visit", hour: 10 },
  { id: "wellness", name: "Wellness consultation", hour: 11 },
];

const manilaNow = new Date(Date.now() + 8 * 60 * 60 * 1000);
const firestore = await openFirestore();
let created = 0;
let skipped = 0;
for (let day = 1, daysAdded = 0; daysAdded < 6; day++) {
  const localDate = new Date(Date.UTC(manilaNow.getUTCFullYear(), manilaNow.getUTCMonth(), manilaNow.getUTCDate() + day));
  if ([0, 6].includes(localDate.getUTCDay())) continue;
  daysAdded++;
  for (const service of services) {
    const startsAt = new Date(localDate.getTime() + (service.hour - 8) * 60 * 60 * 1000);
    const slotId = `demo_${localDate.toISOString().slice(0, 10)}_${service.id}`;
    const path = `${apiPath}/vetSlots/${slotId}`;
    const result = await firestore("PATCH", path + "?currentDocument.exists=false", {
      fields: {
        serviceId: { stringValue: service.id },
        serviceName: { stringValue: service.name },
        startsAt: { timestampValue: startsAt.toISOString() },
        bookingId: { nullValue: null },
        demo: { booleanValue: true },
      },
    });
    if (result.status === 200) {
      created++;
      continue;
    }
    if (![400, 409, 412].includes(result.status)) {
      throw new Error(`Could not create ${slotId} in ${project} (HTTP ${result.status}).`);
    }
    const existing = await firestore("GET", path);
    if (existing.status !== 200 || existing.body.fields?.demo?.booleanValue !== true ||
        existing.body.fields?.serviceId?.stringValue !== service.id ||
        Date.parse(existing.body.fields?.startsAt?.timestampValue) !== startsAt.getTime()) {
      throw new Error(`Schedule conflict for ${slotId} in ${project} (HTTP ${result.status}).`);
    }
    skipped++;
  }
}
console.log(`Demo vet schedule in ${project}: ${created} created, ${skipped} existing slots preserved.`);

