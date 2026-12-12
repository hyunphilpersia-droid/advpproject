<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# PawConnect

PawConnect is a pet adoption and vet visit system. The active Next.js App Router frontend uses Firebase Authentication and Cloud Firestore. The production Firebase project is `pawconnect-ed58c`. Local emulator work uses `demo-pawconnect`.

## Progress

- Registration, sign-in, sign-out, session persistence, and self-service `ADOPTER` profiles are in place.
- Pet browsing and details read Firestore. Explore Pets and Find a Pet share the live available listings for signed-in users. Signed-out visitors see labeled sample previews. A browser test verified both views. On 2026-12-11, Milo, Luna, and Charlie were added to production as available demonstration listings under the verified Paw Haven Shelter account. Buddy was preserved.
- Phase 3 is complete. Firebase CLI deployed and verified the chat rules on pawconnect-ed58c. Paw Haven Shelter was provisioned and linked to Buddy. The user confirmed the live two-browser chat check and a read-only production check verified messages from both accounts. Emulator tests cover conversation reuse, live replies, access controls, and repeat-safe provisioning.
- Phase 4 implements the role-aware shelter dashboard, live listing totals, shelter profile and inbox access, and Firestore pet listing creation, editing, availability, and deletion. Emulator tests passed for listing CRUD, ownership, validation, and adopter visibility. Lint and the Next.js production build passed. A two-account browser check against the emulators verified mobile shelter listing management, live adopter visibility, and the deleted listing detail page. Phase 4 Firestore rules were deployed with user approval to pawconnect-ed58c on 2026-12-11. The active release matches the tested local rules file. The read-only production provisioning check confirmed the Phase 4 shelter profile, administrator role, and Buddy link. A live dashboard browser check is pending.
- The repository includes a separate NextAuth and Prisma API path with pet, adoption, and appointment scaffolding. The Firebase frontend uses its own authentication and data flows.
- Phase 5 implements adopter application submission, tracking, and withdrawal, plus approval and rejection by the associated shelter. Each adopter can submit one application per pet. Approval atomically marks the pet Adopted and retains the linked listing. Lint, the production build, and Firebase emulator tests passed, including privacy and competing approvals. A two-account browser check verified submission from pet details, shelter approval, live adopter status, and removal from the available directory. The Phase 5 rules were deployed with the final rules release on 2026-12-11.
- Phase 6 implements the Firestore vet schedule, booking, history, rescheduling, and cancellation. The existing approved-adoption booking requirement was carried over from the legacy appointment API. No separate veterinary staff role was documented in the workspace proposal materials. Slot reservations and appointment writes are atomic, and competing bookings for the same time are rejected. Times are displayed in Asia/Manila. A trusted operator supplies clinic availability. The seeded times are labeled as presentation data.
- Phase 7 adds responsive role-aware navigation, useful dashboard links, adopter display-name editing, and status, empty, and error states for the adoption and vet workflows. The existing PawConnect branding was used throughout.
- Phase 8 verified lint, the production build, and the Firebase emulator suite. Browser checks against emulators covered registration, persisted sessions, profile edits, mobile navigation, listing CRUD, two-way chat, adoption, booking, rescheduling, cancellation, and logout. The remaining roadmap rules were deployed with the user's authorization to pawconnect-ed58c on 2026-12-11. The active release matches the local rules. A small production demo schedule was seeded, and no real clinic integration or remote frontend hosting was configured. See [the demonstration guide](DEMO_GUIDE.md).

- Messaging follow-up adds live unread badges and private photo (5 MB) and video (25 MB) attachments. Two-account browser tests verified receiving media and clearing unread badges. Updated Firestore rules were deployed and verified on pawconnect-ed58c. The production project has no Cloud Storage bucket, so attachments are enabled in the emulator while live uploads await bucket configuration and billing approval.

- Demo reset on 2026-12-11 cleared the live chat and adoption application records at the user's request. Buddy, Charlie, Luna, and Milo were verified Available after the reset.

## Development and security

- Preserve the existing design, authentication behavior, and pet browsing while extending features.
- Treat `firestore.rules` as the version-controlled rules source. Compare it with the live rules before any approved deployment. Deploy to Firebase only within the user-authorized scope. The user authorized the remaining roadmap rollout on 2026-12-11.
- Keep private keys, service account credentials, tokens, and local environment values out of source control, client code, and logs. Use Firebase CLI sign-in and existing IAM access for deployment.
- Keep role assignment privileged. Public registration creates only `ADOPTER` profiles. Allow chat access only to authorized participants, with sender identity enforced by Firestore rules.
- Keep fixture scripts local and use the demo emulators for development. Run lint, build, and the relevant emulator checks before reporting a phase complete.

See [Firebase chat setup](FIREBASE_CHAT_SETUP.md) for local testing and the approval-gated deployment command.

## Master roadmap baseline

The roadmap below records the original plan. See **Progress** above for current status.

# PAWCONNECT — MASTER PROJECT PLAN

You are my main development assistant for PawConnect. I am a college student with limited programming experience, so I need you to handle the technical implementation and minimize unnecessary manual configuration.

Before continuing, inspect the entire existing project and understand this development roadmap.

Create or update an AGENTS.md file in the project root containing this complete plan. Maintain the project progress in that file so future coding sessions understand what has been completed and what comes next.

## 1. Project Overview

Project Name: PawConnect — Pet Adoption and Vet Visit System

PawConnect is a web-based platform that connects potential pet adopters with animal shelters. Users can browse pets, communicate directly with shelters, apply for adoption, and schedule veterinary appointments.

The website should be fully functional, not just a frontend prototype.

## 2. Technology Stack

- Next.js
- React
- TypeScript
- Firebase Authentication
- Cloud Firestore
- Firebase CLI
- Visual Studio Code
- Existing Figma design as the visual reference

Firebase project ID: pawconnect-ed58c

Preserve the existing green and cream branding, typography, layouts, and overall visual identity.

## 3. Academic Requirements

- Functional frontend and backend integration.
- Secure user authentication.
- Multiple interconnected database entities.
- Functional Create, Read, Update, and Delete operations.
- Working database integration.
- Clean and responsive user interface.
- A system that can be demonstrated during our project presentation.

Preserve any additional requirements already documented in the existing project proposal.

## 4. User Roles

### ADOPTER

Regular users who can:
- Register and log in.
- Browse available pets.
- Search and filter pets.
- View pet details.
- Chat with shelters.
- Submit adoption applications.
- Track adoption application status.
- Book veterinary appointments.
- Manage their profile.

### SHELTER_ADMIN

Authorized shelter accounts who can:
- Access their own shelter dashboard.
- Add pets.
- View their listed pets.
- Edit pet information.
- Delete pet listings.
- Change adoption availability.
- Receive and reply to adopter messages.
- Review adoption applications.
- Approve or reject adoption requests.

Shelter administrators must only manage their own shelter's records.

Public registration must always assign the ADOPTER role. Shelter administrator accounts must be provisioned through a trusted administrative process.

## 5. Development Phases

### Phase 1 — Firebase Authentication (COMPLETED)

- Firebase project created.
- Firebase Authentication connected.
- Email/password registration.
- Login and logout.
- Session persistence.
- Protected routes.
- Firestore user profiles.
- Default ADOPTER role.
- Secure user profile rules.

These features are already working. Do not unnecessarily rebuild them.

### Phase 2 — Pet Browsing (COMPLETED)

- Authenticated user dashboard.
- Personalized welcome message.
- Pet search and category filters.
- Responsive pet cards.
- Individual pet details.
- Firestore pet retrieval.
- Pet images.
- Shelter information.
- Chat with Shelter button.

The pets collection already exists in Firestore.

Buddy is an existing pet document with the document ID buddy.

I have personally verified Firestore integration by changing Buddy's age from 2 years to 3 years and seeing the website update.

Preserve these working features.

### Phase 3 — Real-Time Shelter Chat (CURRENT PHASE)

Implement a fully functional messaging system between adopters and shelters.

Adopter features:
- Chat with Shelter button on pet details.
- Conversation list.
- Messenger-style chat interface.
- Real-time sending and receiving.
- Message timestamps.
- Last message previews.
- Persistent conversation history.

Shelter features:
- Basic shelter inbox.
- Receive adopter messages.
- Reply to messages.
- Identify the pet being discussed.

Database requirements:
- shelters collection.
- conversations collection.
- messages subcollection or equivalent secure structure.
- Relationship between pets and shelters.
- Relationship between shelter administrators and shelters.
- Prevent duplicate conversations about the same pet.
- Restrict conversation access to authorized participants.
- Use real Firestore data, not simulated replies.

IMPORTANT CURRENT ISSUE:

Buddy currently has a shelterName of Paw Haven Shelter, but its shelterId is empty.

We have not yet created the test shelter administrator account or completed the shelter database setup.

Do not assume that I already have a shelter administrator UID.

Instead, help provision a test shelter account using a secure administrative method, create the corresponding shelter record, and associate Buddy with it.

If administrative authorization or credentials are necessary, guide me through only the essential steps.

The existing adopter account and the new shelter account will be used to test real-time communication in two separate browser sessions.

### Phase 4 — Shelter Dashboard and Pet Management

Create a complete shelter administrator dashboard.

Features:
- Dashboard overview.
- Total pets.
- Available pets.
- Pending adoptions.
- Adopted pets.
- Add Pet form.
- Edit Pet form.
- Delete Pet functionality.
- Adoption availability management.
- Shelter profile.
- Messaging inbox.

Implement actual Firestore CRUD operations.

Shelters should be able to add pets directly through the website instead of requiring me to manually create documents in Firebase Console.

Ensure every pet belongs to a specific shelter.

### Phase 5 — Adoption Application System

Allow adopters to submit adoption applications for selected pets.

Application information:
- Adopter information.
- Selected pet.
- Shelter.
- Reason for adoption.
- Relevant household information.
- Application date.
- Application status.

Application statuses:
- Pending
- Approved
- Rejected

Shelter administrators can review and update applications associated with their own shelter.

Adopters can track their own application status and withdraw pending applications.

### Phase 6 — Veterinary Appointment System

Implement the veterinary appointment feature.

Users should be able to:
- Browse available veterinary services.
- Select an available appointment schedule.
- Enter pet information.
- Choose a service.
- Book an appointment.
- View appointment history.
- Reschedule appointments.
- Cancel appointments.

Store actual appointment records in Firestore and securely restrict access.

Inspect the existing proposal and determine whether a separate veterinary staff role is required.

### Phase 7 — UI and UX Improvements

- Consistent navigation.
- Responsive desktop and mobile layouts.
- Loading indicators.
- Success and error messages.
- Empty states.
- Confirmation dialogs.
- Functional buttons.
- Remove unnecessary placeholders.
- Maintain existing PawConnect branding.
- Make the website presentable for our final demonstration.

### Phase 8 — Final Testing and Documentation

- Test registration and login.
- Test role-based access.
- Test pet browsing.
- Test real-time chat using two accounts.
- Test shelter pet CRUD.
- Test adoption applications.
- Test vet appointments.
- Test Firestore security rules.
- Run lint and production build checks.
- Prepare sample data.
- Prepare a demonstration guide.
- Update project documentation.

## 6. Database Relationships

Use the following conceptual entities, adapting them to the existing implementation:

users — User profiles and roles.

shelters — Shelter information and authorized administrator account references.

pets — Pet information and associated shelterId.

conversations — Adopter, shelter, and pet relationships.

messages — Individual conversation messages.

adoptions — Adoption applications and statuses.

appointments — Veterinary appointment records.

Avoid unnecessary database complexity. Maintain a consistent schema throughout the project.

## 7. Development Automation

I want to minimize manual work.

Where safely possible:
- Configure Firebase CLI.
- Manage Firestore rules inside firestore.rules.
- Manage required Firestore indexes.
- Create reusable database seed scripts.
- Create sample shelter and pet records through authorized scripts.
- Automate testing.
- Inspect and fix errors directly.
- Update project documentation automatically.

Do not repeatedly ask me to manually enter individual Firestore fields when an authorized script can safely perform the same task.

Ask for approval before production deployments, destructive database changes, or actions that may incur costs.

Never expose service account private keys, user passwords, or other private credentials.

## 8. Security Requirements

- Users cannot change their own roles.
- Adopters cannot modify shelter pet listings.
- Shelters cannot modify other shelters' pets.
- Conversations are private to authorized participants.
- Message sender identities cannot be forged.
- Adoption applications are restricted to the relevant adopter and shelter.
- Appointments are restricted to authorized users.
- Do not use publicly writable Firestore security rules.

## 9. Instructions for Working With Me

- Complete one development phase at a time.
- Do not unnecessarily rebuild working features.
- Handle technical implementation directly.
- Make reasonable technical decisions based on the existing project.
- Only ask me questions when my input or authorization is genuinely necessary.
- Explain manual steps in simple, beginner-friendly language.
- Keep AGENTS.md updated after every completed phase.
- Verify actual functionality before marking a phase complete.
- Distinguish between implemented features and successfully tested features.

Start by reviewing the existing project and updating AGENTS.md with this roadmap.

Then continue Phase 3 by resolving the missing shelter account and shelterId relationship for Buddy, and completing the real-time messaging system.
