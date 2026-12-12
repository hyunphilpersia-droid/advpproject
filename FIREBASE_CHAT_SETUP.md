# PawConnect Phase 3 Chat Setup

This phase uses Firebase Authentication and Cloud Firestore for real-time shelter messaging. No simulated messages are used.

## Firestore structure

### `users/{uid}`

Created by the application during registration.

| Field | Type | Value |
|---|---|---|
| `name` | string | User's display name |
| `email` | string | Auth email address |
| `role` | string | `ADOPTER` or `SHELTER_ADMIN` |
| `createdAt` | timestamp | Server timestamp |
| `updatedAt` | timestamp | Server timestamp |

A normal registration always creates `role: "ADOPTER"`. Users cannot change their own role because the Firestore rules protect it.

### `pets/{petId}`

The application reads this collection for pet browsing and chat.

| Field | Type | Value |
|---|---|---|
| `name` | string | Pet name |
| `type` | string | `Dog`, `Cat`, or `Other` |
| `breed` | string | Breed |
| `age` | string | Age label |
| `image` | string | Local path or HTTPS URL |
| `shelterName` | string | Shelter display name |
| `shelterId` | string | Firebase Auth UID of the shelter account |
| `availability` | string | `Available`, `Pending`, or `Adopted` |
| `sex` | string | Sex |
| `size` | string | Size |
| `description` | string | Pet description |

### `conversations/{conversationId}`

Created automatically when an adopter chooses **Chat with Shelter**.

The document ID is:

```text
{adopterUid}_{shelterUid}_{petId}
```

| Field | Type | Value |
|---|---|---|
| `adopterId` | string | Adopter Firebase Auth UID |
| `shelterId` | string | Shelter Firebase Auth UID |
| `adopterName` | string | Adopter display name |
| `shelterName` | string | Shelter name |
| `petId` | string | Pet document ID |
| `petName` | string | Pet name |
| `participantIds` | array of strings | `[adopterUid, shelterUid]` |
| `lastMessage` | string | Latest message text |
| `lastMessageAt` | timestamp | Server timestamp |
| `lastSenderId` | string | UID of the latest sender |
| `createdAt` | timestamp | Server timestamp |
| `updatedAt` | timestamp | Server timestamp |

### `conversations/{conversationId}/messages/{messageId}`

Created automatically when a participant sends a message.

| Field | Type | Value |
|---|---|---|
| `senderId` | string | Authenticated sender UID |
| `text` | string | 1-2,000 characters |
| `createdAt` | timestamp | Server timestamp |


## Firebase CLI and local testing

Use the project scripts from the repository root. The CLI defaults to the isolated `demo-pawconnect` project. Install Java 21 or later and ensure `java` is on your PATH. Node.js 24 LTS is recommended for the CLI.

```powershell
npm run firebase:test
npm run firebase:emulators
```

The test script starts both emulators itself. Stop any running emulator instance before using it. The test covers conversation creation and reuse, live messages and replies, outsider access, sender impersonation, and role changes.

For a browser check, keep `npm run firebase:emulators` running. In a separate PowerShell terminal, start the app with demo connections enabled.

```powershell
$env:NEXT_PUBLIC_FIREBASE_USE_EMULATORS = 'true'
npm run dev
```

Follow the local setup in [the demonstration guide](DEMO_GUIDE.md) to register both accounts and provision Paw Haven Shelter and Buddy. Open Buddy as the adopter and choose **Chat with Shelter**. Open **Messages** as the shelter to reply and verify both browsers update live.

## Approved production deployment

Compare the deployed rules with `firestore.rules` and review any differences before requesting approval. Sign in with an authorized Firebase account. Run the deployment command only after explicit approval.

```powershell
npx --yes firebase-tools@15.39.0 login
npx --yes firebase-tools@15.39.0 deploy --only firestore:rules --project pawconnect-ed58c
```


## Provision Paw Haven Shelter and link Buddy

Register the dedicated test shelter account through PawConnect in a separate browser profile. Keep the password in that browser and share only the email address with the project operator. The new account starts as an `ADOPTER`.

Run a read-only preflight with Firebase CLI signed in. Add `--apply` for the authorized provisioning run.

```powershell
npm run firebase:provision-shelter -- SHELTER_EMAIL
npm run firebase:provision-shelter -- SHELTER_EMAIL --apply
```

The command verifies the Firebase Authentication account and its Firestore profile. It updates the role, creates `shelters/{uid}` with `name` and `adminUid`, and assigns Buddy's `shelterId` in a single Firestore commit. The shelter document ID is the administrator UID for compatibility with the current chat implementation. Buddy's other fields are preserved. The command refuses a conflicting link and can be rerun safely. Use `--emulator` with the local emulators to exercise this flow against a local account. The emulator mode bootstraps Buddy from the sample listing when needed.

After provisioning, use Buddy's **Chat with Shelter** button in the adopter browser. In the shelter browser, open **Messages** and reply. Verify delivery in both browsers without refreshing.

## Unread messages and chat attachments

The Messages link counts unread conversations for the signed-in account. Opening a conversation clears its badge once the latest incoming message is displayed. The inbox highlights unread threads and shows a preview of the latest message.

The local Storage emulator enables **Attach photo or video** in chat. Each message can have an optional caption and one file. Supported photos are JPEG, PNG, WebP, and GIF up to 5 MB. Supported videos are MP4 and WebM up to 25 MB. Participants open media from inside the conversation.

For a live rollout, the Firebase project needs a Cloud Storage bucket. Firebase requires Blaze for Cloud Storage. After creating a bucket with billing approval, review the active Storage rules, deploy the version-controlled Firestore and Storage rules, and enable the Storage service account's Firestore rules access if Firebase prompts for it. Configure the bucket CORS to allow GET requests from the app's origins, including `http://localhost:3000` for local use against the live project. Set `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` to that bucket and `NEXT_PUBLIC_FIREBASE_CHAT_MEDIA=true` in the app environment, then restart the dev server or rebuild. Media is fetched with Firebase authentication through the SDK.


## Security behavior

- Only authenticated users can read pets.
- Only an adopter can create a conversation.
- The conversation's adopter UID must match the authenticated UID.
- The shelter UID must belong to a `users/{uid}` document with role `SHELTER_ADMIN`.
- The pet's `shelterId`, `shelterName`, and `name` must match the conversation values.
- Only conversation participants can read a conversation or its messages.
- A message's `senderId` must match the authenticated UID.
- Users cannot update or delete messages.
- Users cannot change conversation identities or participant lists.
- Users cannot modify their own role.
