"use client";

import { updateProfile, type User } from "firebase/auth";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import { db } from "@/lib/firebase";

export function AdopterProfile({ user }: { user: User }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const name = String(new FormData(event.currentTarget).get("profileName") ?? "").trim();
    if (name.length < 2 || name.length > 100) {
      setError("Enter a name between 2 and 100 characters.");
      return;
    }

    setSaving(true);
    setNotice("");
    setError("");
    try {
      await updateDoc(doc(db, "users", user.uid), { name, updatedAt: serverTimestamp() });
      await updateProfile(user, { displayName: name });
      setNotice("Profile saved.");
    } catch {
      setError("Unable to finish updating your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return <section id="profile" className="scroll-mt-44 rounded-2xl border border-[#e2e8e2] bg-white p-6">
    <h2 className="text-lg font-bold text-[#17372f]">Profile</h2>
    <p className="mt-1 break-all text-sm text-[#68736f]">{user.email}</p>
    <form className="mt-4 grid gap-3" onSubmit={save}>
      <FormField label="Display name" name="profileName" defaultValue={user.displayName ?? ""} minLength={2} maxLength={100} required disabled={saving} />
      <button className="justify-self-start rounded-full bg-[#1e6b55] px-4 py-2 text-sm font-bold text-white disabled:opacity-60" disabled={saving}>
        {saving ? "Saving..." : "Save profile"}
      </button>
      {notice && <p role="status" className="text-sm text-[#1e6b55]">{notice}</p>}
      {error && <p role="alert" className="text-sm text-[#a13c2b]">{error}</p>}
    </form>
  </section>;
}

