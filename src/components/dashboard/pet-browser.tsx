"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { PetCard } from "@/components/pets/pet-card";
import { useAvailablePets } from "@/components/pets/use-available-pets";


const categories = ["All", "Dog", "Cat", "Other"] as const;

export function PetBrowser() {
  const { pets, usingSamples } = useAvailablePets();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const deferredSearch = useDeferredValue(search);

  const filteredPets = useMemo(() => {
    const normalizedSearch = deferredSearch.trim().toLowerCase();

    return (pets ?? []).filter((pet) => {
      const matchesCategory = category === "All" || pet.type === category;
      const searchableText = `${pet.name} ${pet.breed} ${pet.location}`.toLowerCase();
      return matchesCategory && (!normalizedSearch || searchableText.includes(normalizedSearch));
    });
  }, [category, deferredSearch, pets]);

  return (
    <section id="pets" className="scroll-mt-28" aria-labelledby="pet-directory-title">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#dc8a5c]">Meet your match</p>
          <h2 id="pet-directory-title" className="mt-2 text-3xl font-bold tracking-tight text-[#17372f] sm:text-4xl">
            Pets waiting for a home
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#68736f]">
            Search available pets and open a profile to learn more about their shelter and adoption status.
          </p>
        </div>
        <label className="block w-full lg:max-w-sm">
          <span className="sr-only">Search pets</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            type="search"
            placeholder="Search by name, breed, or shelter"
            className="h-12 w-full rounded-full border border-[#cfd9d2] bg-white px-5 text-sm text-[#17372f] outline-none transition placeholder:text-[#929d98] focus:border-[#1e6b55] focus:ring-2 focus:ring-[#1e6b55]/15"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter pets by category">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
            className={`min-h-10 rounded-full px-4 text-sm font-bold transition ${
              category === item
                ? "bg-[#1e6b55] text-white"
                : "border border-[#d8ded9] bg-white text-[#4f625a] hover:border-[#1e6b55]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {usingSamples && pets && (
        <p className="mt-6 rounded-xl border border-[#eadbc9] bg-[#fffaf2] px-4 py-3 text-sm leading-6 text-[#76583f]">
          <strong>Sample data:</strong> Live pet listings are temporarily unavailable. These are preview profiles.
        </p>
      )}

      {!pets ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-[390px] animate-pulse rounded-[1.5rem] bg-[#e8ece7]" />
          ))}
        </div>
      ) : filteredPets.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredPets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-[#e2e8e2] bg-white px-6 py-12 text-center">
          <p className="font-bold text-[#17372f]">{pets.length === 0 ? "No pets are available right now." : "No pets match your filters."}</p>
          {pets.length > 0 && <p className="mt-2 text-sm text-[#68736f]">Try another category or a broader search.</p>}
        </div>
      )}
    </section>
  );
}
