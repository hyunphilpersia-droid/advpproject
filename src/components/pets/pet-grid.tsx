"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/providers";
import { getPets } from "@/lib/pets";
import { PetCard, type PetCardData } from "./pet-card";
import { useAvailablePets } from "./use-available-pets";

export function PetGrid() {
  const { user, loading } = useAuth();

  return (
    <section id="pets" className="mx-auto max-w-7xl px-5 pb-16 pt-8 sm:px-8 lg:px-10 lg:pb-24" aria-labelledby="explore-pets-title">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#dc8a5c]">Ready for a home</p>
          <h2 id="explore-pets-title" className="mt-2 text-3xl font-bold tracking-tight text-[#17372f] sm:text-4xl">Pets waiting for you</h2>
        </div>
        <Link href="/pets" className="text-sm font-bold text-[#1e6b55] underline decoration-[#b8cbc1] underline-offset-4">View all pets</Link>
      </div>
      {loading ? <p role="status" className="text-sm text-[#68736f]">Loading pets...</p> :
        user ? <LivePetGrid key={user.uid} /> : (
          <>
            <p className="mb-4 text-sm text-[#68736f]">Sample profiles. <Link href="/login" className="font-bold text-[#1e6b55] underline">Sign in</Link> to see current shelter listings.</p>
            <PetCards pets={getPets()} />
          </>
        )}
    </section>
  );
}

function LivePetGrid() {
  const { pets, usingSamples } = useAvailablePets();
  if (!pets) return <p role="status" className="text-sm text-[#68736f]">Loading pets...</p>;
  if (pets.length === 0) return <p className="text-sm text-[#68736f]">No pets are available right now.</p>;

  return (
    <>
      {usingSamples && <p className="mb-4 text-sm text-[#68736f]">Live listings are temporarily unavailable. These are sample profiles.</p>}
      <PetCards pets={pets} />
    </>
  );
}

function PetCards({ pets }: { pets: PetCardData[] }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {pets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
  </div>;
}

