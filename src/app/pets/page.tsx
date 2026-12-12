"use client";

import { useAuth } from "@/components/auth/providers";
import { PetBrowser } from "@/components/dashboard/pet-browser";
import { PetCard } from "@/components/pets/pet-card";
import { getPets } from "@/lib/pets";

export default function BrowsePetsPage() {
  const { user, loading } = useAuth();
  const pets = getPets();

  if (loading) return <p role="status" className="mx-auto max-w-7xl px-5 py-12 text-sm text-[#68736f]">Loading pets...</p>;

  if (user) {
    return (
      <main className="min-h-full bg-[#fbfaf7]">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
          <PetBrowser key={user.uid} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#fbfaf7]">
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16 lg:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#dc8a5c]">Meet your match</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-[#17372f] sm:text-5xl">Find a pet to love</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#68736f]">
          Get to know the pets looking for a home. Select a card to learn more about each companion.
        </p>
        <p className="mt-5 inline-flex rounded-full bg-[#e5efe9] px-4 py-2 text-sm font-semibold text-[#276452]">
          {pets.length} pet profiles in this preview
        </p>
      </section>
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-10 lg:pb-24" aria-label="Available pets">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
        </div>
        <p className="mt-8 rounded-2xl border border-[#e2e8e2] bg-white px-5 py-4 text-sm leading-6 text-[#68736f]">
          Sign in to browse live shelter listings.
        </p>
      </section>
    </main>
  );
}
