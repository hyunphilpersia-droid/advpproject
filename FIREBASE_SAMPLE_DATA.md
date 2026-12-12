# PawConnect Firebase Sample Pet Data

The dashboard reads available pet listings from the Firestore `pets` collection. The dashboard shows an empty directory when no listings are available. If Firestore is unavailable, it shows labeled sample profiles.


Milo, Luna, and Charlie are available demonstration listings in pawconnect-ed58c under Paw Haven Shelter. The sample profile descriptions below show the original preview data.

## Seed the local emulator

Start `npm run firebase:emulators` and follow the local setup in [Firebase chat setup](FIREBASE_CHAT_SETUP.md) to create a shelter account. Then run:

```powershell
npm run firebase:seed -- SHELTER_UID
```

The script checks the shelter role in the loopback Firestore emulator, creates Buddy and Luna for Paw Haven Shelter, and skips existing documents. It targets only the `demo-pawconnect` emulator and uses no credentials.

## Sample document: `buddy`

| Field | Type | Value |
|---|---|---|
| `name` | string | `Buddy` |
| `type` | string | `Dog` |
| `breed` | string | `Golden Retriever` |
| `age` | string | `2 years` |
| `image` | string | `/images/golden-dog.jpg` |
| `shelterName` | string | `Paw Haven Shelter` |
| `shelterId` | string | Firebase Auth UID for the Paw Haven Shelter account |
| `availability` | string | `Available` |
| `sex` | string | `Male` |
| `size` | string | `Large` |
| `description` | string | `Buddy is a gentle, cheerful companion who loves a good walk and a sunny spot to nap. He is looking for a family ready to share plenty of affection and adventures.` |

## Sample document: `milo`

| Field | Type | Value |
|---|---|---|
| `name` | string | `Milo` |
| `type` | string | `Cat` |
| `breed` | string | `Domestic Shorthair` |
| `age` | string | `1 year` |
| `image` | string | `/images/cat.jpg` |
| `shelterName` | string | `Whiskers Welcome` |
| `shelterId` | string | Firebase Auth UID for the Whiskers Welcome account |
| `availability` | string | `Available` |
| `sex` | string | `Male` |
| `size` | string | `Medium` |
| `description` | string | `Milo is a curious, bright-eyed cat who enjoys exploring at his own pace. He would make a lovely companion in a calm, caring home.` |

## Sample document: `luna`

| Field | Type | Value |
|---|---|---|
| `name` | string | `Luna` |
| `type` | string | `Dog` |
| `breed` | string | `Beagle Mix` |
| `age` | string | `8 months` |
| `image` | string | `/images/beagle.jpg` |
| `shelterName` | string | `Paw Haven Shelter` |
| `shelterId` | string | Firebase Auth UID for the Paw Haven Shelter account |
| `availability` | string | `Available` |
| `sex` | string | `Female` |
| `size` | string | `Medium` |
| `description` | string | `Luna is a playful young dog with a happy spirit. She is ready to learn, explore, and grow alongside a patient and loving family.` |

## Sample document: `charlie`

| Field | Type | Value |
|---|---|---|
| `name` | string | `Charlie` |
| `type` | string | `Dog` |
| `breed` | string | `Terrier Mix` |
| `age` | string | `3 years` |
| `image` | string | `/images/puppy.jpg` |
| `shelterName` | string | `Happy Tails Rescue` |
| `shelterId` | string | Firebase Auth UID for the Happy Tails Rescue account |
| `availability` | string | `Available` |
| `sex` | string | `Male` |
| `size` | string | `Small` |
| `description` | string | `Charlie is a sweet little friend with a big personality. He enjoys being around people and would love a cozy place to call home.` |

## Image values

Local image paths such as `/images/cat.jpg` are supported by the app. To use Firebase Storage or another hosted image, enter a complete `https://` URL. The app accepts hosted images from Firebase Storage domains.
