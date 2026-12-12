"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PetListingForm } from "@/components/shelter/pet-listing-form";
import {
  addShelterPet, deleteShelterPet, PET_AVAILABILITY, subscribeToShelterPets, updateShelterPet,
  type FirestorePet, type PetListing, type ShelterProfile,
} from "@/lib/pet-firestore";

const card = "rounded-2xl border border-[#e2e8e2] bg-white p-6";
const action = "rounded-full border px-4 py-2 text-sm font-bold disabled:opacity-60";

export function ShelterDashboard({ shelter, email }: { shelter: ShelterProfile; email: string | null }) {
  const [pets, setPets] = useState<FirestorePet[] | null>(null);
  const [editor, setEditor] = useState<"new" | FirestorePet | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => subscribeToShelterPets(shelter.id, setPets, () => setLoadError(true)), [shelter.id]);

  async function save(listing: PetListing) {
    if (editor === "new") await addShelterPet(shelter, listing);
    else if (editor) await updateShelterPet(editor.id, listing);
    setEditor(null);
    setError("");
    setNotice(`${listing.name} was saved.`);
  }

  async function remove(pet: FirestorePet) {
    if (deleting || !window.confirm(`Permanently delete the listing for ${pet.name}?`)) return;

    setDeleting(pet.id);
    setNotice("");
    setError("");
    try {
      await deleteShelterPet(pet.id);
      setNotice(`The listing for ${pet.name} was deleted.`);
    } catch {
      setError("The listing could not be deleted. Try again.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-10 sm:px-8 lg:px-10">
        <section className="rounded-[2rem] bg-[#17372f] px-6 py-8 text-white sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f0bd91]">Shelter dashboard</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{shelter.name}</h1>
          <Link href="/messages" className="mt-5 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-[#17372f]">
            Open shelter inbox
          </Link>
        </section>

        {pets && !loadError && (
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Listing totals">
            {[["Total pets", pets.length], ...PET_AVAILABILITY.map((status) => [
              status, pets.filter((pet) => pet.availability === status).length,
            ])].map(([label, count]) => (
              <div key={label} className={card}>
                <dt className="text-sm font-semibold text-[#68736f]">{label}</dt>
                <dd className="mt-1 text-2xl font-bold text-[#17372f]">{count}</dd>
              </div>
            ))}
          </dl>
        )}

        <section id="listings" className="grid scroll-mt-44 gap-4" aria-labelledby="listing-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="listing-title" className="text-2xl font-bold text-[#17372f]">Pet listings</h2>
            {!editor && !loadError && pets && (
              <button type="button" disabled={Boolean(deleting)} className="rounded-full bg-[#1e6b55] px-5 py-3 text-sm font-bold text-white disabled:opacity-60" onClick={() => setEditor("new")}>
                Add pet
              </button>
            )}
          </div>
          {notice && <p role="status" className="text-[#1e6b55]">{notice}</p>}
          {error && <p role="alert" className="text-[#a13c2b]">{error}</p>}
          {editor && (
            <PetListingForm key={editor === "new" ? "new" : editor.id}
              initial={editor === "new" ? undefined : editor}
              approved={editor !== "new" && Boolean(editor.approvedAdoptionId)}
              onSave={save}
              onCancel={() => setEditor(null)}
            />
          )}
          {loadError ? <p role="alert" className={card}>Pet listings could not be loaded. Refresh the page to try again.</p> : !pets ? (
            <p role="status" className={card}>Loading pet listings...</p>
          ) : pets.length === 0 ? (
            <p className={card}>Your shelter has no pet listings yet.</p>
          ) : (
            <ul className="grid gap-3">
              {pets.map((pet) => (
                <li key={pet.id} className={`${card} flex flex-wrap items-center justify-between gap-4`}>
                  <div>
                    <Link href={`/pets/${encodeURIComponent(pet.id)}`} className="font-bold text-[#17372f] underline-offset-4 hover:underline">
                      {pet.name}
                    </Link>
                    <p className="mt-1 text-sm text-[#68736f]">{pet.breed} · {pet.age} · {pet.availability}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={Boolean(editor || deleting)} className={`${action} border-[#cfd9d2] text-[#1e6b55]`} onClick={() => setEditor(pet)} aria-label={`Edit ${pet.name}`}>
                      Edit
                    </button>
                    <button type="button" disabled={Boolean(editor || deleting || pet.approvedAdoptionId)} className={`${action} border-[#e1c6bf] text-[#a13c2b]`} onClick={() => void remove(pet)} aria-label={`Delete ${pet.name}`} title={pet.approvedAdoptionId ? "This listing is linked to an approved adoption." : undefined}>
                      {deleting === pet.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="profile" className={`${card} scroll-mt-44`}>
          <h2 className="text-xl font-bold text-[#17372f]">Shelter profile</h2>
          <p className="mt-2 font-semibold text-[#344740]">{shelter.name}</p>
          {email && <p className="mt-1 break-all text-sm text-[#68736f]">{email}</p>}
        </section>
      </div>
    </main>
  );
}
