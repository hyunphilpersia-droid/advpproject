"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/providers";
import { getOrCreateConversation } from "@/lib/chat";
import { getDashboardRole, getFirestorePet } from "@/lib/pet-firestore";
import { getPetById } from "@/lib/pets";
import { VerifiedShelterBadge, type PetCardData } from "./pet-card";

export function PetDetails({ petId }: { petId: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const samplePet = getPetById(petId);
  const [pet, setPet] = useState<PetCardData | null>(samplePet ?? null);
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(Boolean(samplePet));
  const [messageNotice, setMessageNotice] = useState("");
  const [startingChat, setStartingChat] = useState(false);
  const [adopterUid, setAdopterUid] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    let active = true;

    getFirestorePet(petId)
      .then((firestorePet) => {
        if (!active) return;

        if (firestorePet) {
          setPet({
            id: firestorePet.id,
            name: firestorePet.name,
            type: firestorePet.type,
            breed: firestorePet.breed,
            age: firestorePet.age,
            image: firestorePet.image,
            location: firestorePet.shelterName,
            shelterId: firestorePet.shelterId,
            verified: true,
            availability: firestorePet.availability,
            sex: firestorePet.sex,
            size: firestorePet.size,
            description: firestorePet.description,
          });
          setUsingSample(false);
        } else {
          setPet(null);
          setUsingSample(false);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, petId, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getDashboardRole(user.uid).then((role) => {
      if (active) setAdopterUid(role === "ADOPTER" ? user.uid : null);
    }).catch(() => {
      if (active) setAdopterUid(null);
    });
    return () => { active = false; };
  }, [user]);

  async function handleChat() {
    if (!pet) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!pet.shelterId) {
      setMessageNotice("Chat is unavailable until this pet is linked to a shelter account.");
      return;
    }

    setStartingChat(true);
    setMessageNotice("");

    try {
      const conversationId = await getOrCreateConversation({
        adopter: user,
        shelterId: pet.shelterId,
        shelterName: pet.location,
        petId: pet.id,
        petName: pet.name,
      });
      router.push(`/messages/${encodeURIComponent(conversationId)}`);
    } catch (error) {
      setMessageNotice(error instanceof Error ? error.message : "Unable to start this conversation.");
      setStartingChat(false);
    }
  }

  if (authLoading || (loading && (user || !pet))) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#fbfaf7]">
        <p className="text-sm font-semibold text-[#68736f]">Loading pet details...</p>
      </main>
    );
  }

  if (!pet) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#fbfaf7] px-5 text-center">
        <div>
          <h1 className="text-2xl font-bold text-[#17372f]">Pet not found</h1>
          <Link href="/pets" className="mt-4 inline-block font-bold text-[#1e6b55] underline underline-offset-4">
            Return to pet browsing
          </Link>
        </div>
      </main>
    );
  }

  const isOwnShelter = Boolean(user && user.uid === pet.shelterId);

  return (
    <main className="min-h-full bg-[#fbfaf7] px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/pets" className="inline-flex items-center gap-2 text-sm font-bold text-[#1e6b55]">
          <span aria-hidden="true">←</span> Back to all pets
        </Link>
        <article className="mt-6 grid overflow-hidden rounded-[2rem] border border-[#e8ebe5] bg-white shadow-[0_12px_42px_rgba(44,72,62,.07)] lg:grid-cols-2">
          <div className="relative min-h-[340px] bg-[#edf0ea] sm:min-h-[500px]">
            <Image
              src={pet.image}
              alt={`${pet.name}, ${pet.breed}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="p-6 sm:p-10 lg:p-12">
            <span className="inline-flex rounded-full bg-[#e5efe9] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#276452]">
              {pet.type} · {pet.availability ?? "Available"}
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#17372f] sm:text-5xl">{pet.name}</h1>
            <p className="mt-2 text-lg text-[#738079]">{pet.breed}</p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              <Detail label="Age" value={pet.age} />
              <Detail label="Sex" value={pet.sex} />
              <Detail label="Size" value={pet.size} />
              <div className="rounded-xl bg-[#f7f8f5] px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#8a948f]">Shelter</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#344740]">{pet.location}</p>
                  {pet.verified && <VerifiedShelterBadge />}
                </div>
              </div>
            </div>
            <div className="mt-8">
              <h2 className="text-lg font-bold text-[#17372f]">About {pet.name}</h2>
              <p className="mt-3 text-sm leading-7 text-[#68736f]">{pet.description}</p>
            </div>
            <div className="mt-8 rounded-2xl bg-[#f5f4ed] p-5">
              {isOwnShelter ? (
                <>
                  <p className="font-bold text-[#17372f]">Messages about {pet.name}</p>
                  <Link
                    href="/messages"
                    className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-[#1e6b55] px-6 text-sm font-bold text-white transition hover:bg-[#195944]"
                  >
                    Open shelter inbox
                  </Link>
                </>
              ) : (
                <>
                  <p className="font-bold text-[#17372f]">Ready to meet {pet.name}?</p>
                  <p className="mt-1 text-sm leading-6 text-[#68736f]">
                    Start a conversation with {pet.location} about the adoption process.
                  </p>
                  <button
                    type="button"
                    onClick={handleChat}
                    disabled={authLoading || startingChat}
                    className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-[#1e6b55] px-6 text-sm font-bold text-white transition hover:bg-[#195944] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {startingChat ? "Opening chat..." : "Chat with Shelter"}
                  </button>
                  {user && adopterUid === user.uid && pet.shelterId && pet.availability === "Available" && (
                    <Link href={`/adoptions?pet=${encodeURIComponent(pet.id)}`} className="mt-4 ml-3 inline-flex min-h-12 items-center rounded-full border border-[#cfd9d2] px-5 text-sm font-bold text-[#1e6b55] hover:bg-white">
                      Apply to adopt
                    </Link>
                  )}

                  {messageNotice && (
                    <p role="status" className="mt-3 text-sm leading-6 text-[#68736f]">{messageNotice}</p>
                  )}
                </>
              )}
            </div>
            {usingSample && (
              <p className="mt-5 text-xs leading-5 text-[#8a948f]">Sample profile shown for testing; add a matching Firestore document to replace it.</p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f7f8f5] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#8a948f]">{label}</p>
      <p className="mt-1 text-sm font-bold text-[#344740]">{value}</p>
    </div>
  );
}
