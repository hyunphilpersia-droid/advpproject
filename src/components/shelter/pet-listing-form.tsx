"use client";

import { useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import { PET_AVAILABILITY, PET_TYPES, type PetListing } from "@/lib/pet-firestore";

const fields = [
  { name: "name", label: "Pet name", maxLength: 100 },
  { name: "breed", label: "Breed", maxLength: 100 },
  { name: "age", label: "Age", maxLength: 40 },
  { name: "sex", label: "Sex", maxLength: 40 },
  { name: "size", label: "Size", maxLength: 40 },
] as const;

const control = "w-full rounded-xl border border-[#dce3dd] bg-white px-4 py-3 text-sm text-[#17372f] focus:border-[#43836f]";
const imagePattern = /^(?:\/images\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)|https:\/\/(?:firebasestorage\.googleapis\.com\/v0\/b\/|[A-Za-z0-9-]+\.firebasestorage\.app\/)[^\s]+)$/;

type Props = {
  initial?: PetListing;
  approved?: boolean;
  onSave: (listing: PetListing) => Promise<void>;
  onCancel: () => void;
};

export function PetListingForm({ initial, approved = false, onSave, onCancel }: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const data = new FormData(event.currentTarget);
    const text = (field: string) => String(data.get(field) ?? "").trim();
    const availability = PET_AVAILABILITY.find((value) => value === (approved ? "Adopted" : text("availability")));
    const type = PET_TYPES.find((value) => value === text("type"));
    const listing = {
      name: text("name"), type, breed: text("breed"), age: text("age"),
      sex: text("sex"), size: text("size"), description: text("description"),
      image: text("image") || "/images/puppy.jpg", availability,
    };

    if (!type || !availability || fields.some((field) => !listing[field.name]) || !listing.description) {
      setError("Complete every required field.");
      return;
    }
    if (!imagePattern.test(listing.image)) {
      setError("Use an existing PawConnect image path or a Firebase Storage image URL.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSave({ ...listing, type, availability });
    } catch {
      setError("The listing could not be saved. Check your connection and shelter access, then try again.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-[#e2e8e2] bg-white p-6">
      <h2 className="text-xl font-bold text-[#17372f]">{initial ? `Edit ${initial.name}` : "Add a pet"}</h2>
      <fieldset disabled={saving} className="mt-4 grid gap-4 sm:grid-cols-2">
        {fields.map((field) => <FormField key={field.name} {...field} defaultValue={initial?.[field.name]} required />)}
        <label className="grid gap-2 text-sm font-semibold text-[#344740]">
          Pet type
          <select name="type" defaultValue={initial?.type ?? "Dog"} className={control}>
            {PET_TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold text-[#344740]">
          Availability
          <select name="availability" disabled={approved} defaultValue={initial?.availability ?? "Available"} className={control}>
            {PET_AVAILABILITY.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <FormField name="image" label="Image path or Firebase Storage URL (optional)" maxLength={2048} defaultValue={initial?.image} />
        <label className="grid gap-2 text-sm font-semibold text-[#344740] sm:col-span-2">
          Description
          <textarea name="description" rows={4} maxLength={2000} defaultValue={initial?.description} required className={control} />
        </label>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-[#a13c2b]">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button disabled={saving} className="rounded-full bg-[#1e6b55] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Save listing"}
        </button>
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-full border border-[#cfd9d2] px-5 py-3 text-sm font-bold text-[#17372f]">
          Cancel
        </button>
      </div>
    </form>
  );
}
