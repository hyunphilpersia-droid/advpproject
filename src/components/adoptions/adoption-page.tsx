"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { useAuth } from "@/components/auth/providers";
import { FormField } from "@/components/forms/form-field";
import { approveAdoption, hasUnreadApplication, markApplicationSeen, submitAdoption, updateAdoption, type Adoption } from "@/lib/adoptions";
import { conversationId, getOrCreateConversation } from "@/lib/chat";
import { useApplicationInbox } from "./application-inbox-provider";
import { getFirestorePet, type FirestorePet } from "@/lib/pet-firestore";

const card = "rounded-2xl border border-[#e2e8e2] bg-white p-6";
const primary = "rounded-full bg-[#1e6b55] px-5 py-3 text-sm font-bold text-white disabled:opacity-60";
const secondary = "rounded-full border border-[#cfd9d2] px-5 py-3 text-sm font-bold text-[#17372f] disabled:opacity-60";

export function AdoptionPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const petId = useSearchParams().get("pet");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, router, user]);

  return user ? <AccountApplications key={user.uid} user={user} petId={petId} /> :
    <p role="status" className="mx-auto max-w-7xl px-5 py-12 text-sm text-[#68736f]">Loading applications...</p>;
}

function AccountApplications({ user, petId }: { user: User; petId: string | null }) {
  const { role, error } = useApplicationInbox();
  const shelter = role === "SHELTER_ADMIN";
  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-10 sm:px-8 lg:px-10">
        <h1 className="text-3xl font-bold text-[#17372f] sm:text-4xl">
          {shelter ? "Adoption applications" : "My adoption applications"}
        </h1>
        {!role && error ? <p role="alert" className={card}>{error}</p> :
          !role ? <p role="status">Loading applications...</p> :
            petId && !shelter ? <ApplicationForm key={petId} petId={petId} user={user} /> :
              <ApplicationList shelter={shelter} user={user} />}
      </div>
    </main>
  );
}


function ApplicationForm({ petId, user }: { petId: string; user: User }) {
  const router = useRouter();
  const [pet, setPet] = useState<FirestorePet | null | undefined>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (petId.includes("/") || petId === "." || petId === "..") {
      void Promise.resolve().then(() => { if (active) setPet(null); });
    } else {
      getFirestorePet(petId)
        .then((result) => { if (active) setPet(result); })
        .catch(() => { if (active) setPet(null); });
    }
    return () => { active = false; };
  }, [petId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pet || sending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    setSending(true);
    setError("");
    try {
      await submitAdoption(user, pet, {
        adopterName: text("adopterName"), reason: text("reason"), household: text("household"),
      });
      router.replace("/adoptions");
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith("You already submitted") ?
        cause.message : "Unable to submit the application. Check your details and whether the pet is still available.");
      setSending(false);
    }
  }

  if (pet === undefined) return <p role="status">Loading pet details...</p>;
  if (!pet?.shelterId || pet.availability !== "Available") {
    return <div className={card}>
      <p role="alert">This pet is unavailable for adoption applications.</p>
      <Link href="/pets" className="mt-3 inline-block font-bold text-[#1e6b55] underline">Browse available pets</Link>
    </div>;
  }

  return (
    <form className={card} onSubmit={submit}>
      <h2 className="text-xl font-bold text-[#17372f]">Apply to adopt {pet.name}</h2>
      <p className="mt-1 text-sm text-[#68736f]">{pet.shelterName}</p>
      <fieldset className="mt-5 grid gap-4" disabled={sending}>
        <FormField label="Full name" name="adopterName" required maxLength={100} defaultValue={user.displayName ?? ""} />
        <p className="text-sm text-[#344740]">Contact email <span className="font-semibold">{user.email}</span></p>
        {[
          ["reason", "Why would you like to adopt this pet?"],
          ["household", "Tell us about your home, household, and other pets."],
        ].map(([name, label]) => (
          <label key={name} className="grid gap-2 text-sm font-semibold text-[#344740]">
            {label}
            <textarea name={name} maxLength={2000} rows={4} required className="rounded-xl border border-[#dce3dd] px-4 py-3 font-normal" />
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-[#a13c2b]">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button className={primary} disabled={sending}>{sending ? "Submitting..." : "Submit application"}</button>
        <Link href={`/pets/${encodeURIComponent(pet.id)}`} className={secondary}>Back to pet</Link>
      </div>
    </form>
  );
}

function ApplicationList({ shelter, user }: { shelter: boolean; user: User }) {
  const { applications, error } = useApplicationInbox();
  const [pendingId, setPendingId] = useState("");
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (!applications) return;

    const unreadApplications = applications.filter((application) => hasUnreadApplication(application, shelter));
    void Promise.all(unreadApplications.map((application) => markApplicationSeen(application, shelter)))
      .catch(() => undefined);
  }, [applications, shelter]);

  async function decide(application: Adoption, status: "Approved" | "Rejected" | "Withdrawn") {
    if (pendingId || !window.confirm(
      status === "Approved" ? `Approve this application and mark ${application.petName} as adopted?` :
        `${status === "Rejected" ? "Reject" : "Withdraw"} the application for ${application.petName}?`,
    )) return;
    setPendingId(application.id);
    setFeedback(null);
    try {
      if (status === "Approved") await approveAdoption(application.id, application.petId);
      else await updateAdoption(application.id, status);
      setFeedback({ text: `Application ${status.toLowerCase()}.` });
    } catch {
      setFeedback({ text: "Unable to update the application. It may have changed, or the pet may no longer be available.", error: true });
    } finally {
      setPendingId("");
    }
  }

  if (error) return <p role="alert" className={card}>{error}</p>;
  if (!applications) return <p role="status" className={card}>Loading applications...</p>;
  if (applications.length === 0) return (
    <div className={card}>
      <p>{shelter ? "Your shelter has no adoption applications yet." : "You have no adoption applications yet."}</p>
      {!shelter && <Link href="/pets" className="mt-3 inline-block font-bold text-[#1e6b55] underline">Browse available pets</Link>}
    </div>
  );

  return (
    <>
      {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-[#a13c2b]" : "text-[#1e6b55]"}>{feedback.text}</p>}
      <ul className="grid gap-4">
        {applications.map((application) => (
          <li key={application.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-[#17372f]">{application.petName}</h2>
                  {hasUnreadApplication(application, shelter) && <span className="rounded-full bg-[#e5efe9] px-2 py-1 text-xs font-bold text-[#1e6b55]">Unread</span>}
                </div>
                <p className="mt-1 break-all text-sm text-[#68736f]">
                  {shelter ? `${application.adopterName} · ${application.adopterEmail}` : application.shelterName}
                </p>
                <p className="mt-1 text-xs text-[#68736f]">{application.createdAt?.toDate().toLocaleDateString()}</p>
              </div>
              <span className="rounded-full bg-[#e5efe9] px-4 py-2 text-xs font-bold text-[#1e6b55]">{application.status}</span>
            </div>
            <ApplicationDetails application={application} shelter={shelter} />
            <ApplicationConversationLink application={application} shelter={shelter} user={user} />
            {application.status === "Pending" && (
              <div className="mt-4 flex flex-wrap gap-3">
                {shelter ? (
                  <>
                    <button className={primary} disabled={Boolean(pendingId)} onClick={() => void decide(application, "Approved")}>Approve</button>
                    <button className={secondary} disabled={Boolean(pendingId)} onClick={() => void decide(application, "Rejected")}>Reject</button>
                  </>
                ) : <button className={secondary} disabled={Boolean(pendingId)} onClick={() => void decide(application, "Withdrawn")}>Withdraw application</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function ApplicationConversationLink({ application, shelter, user }: {
  application: Adoption;
  shelter: boolean;
  user: User;
}) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const id = conversationId(application.adopterId, application.shelterId, application.petId);

  async function openConversation() {
    if (opening) return;
    setOpening(true);
    setError("");

    try {
      if (!shelter) {
        await getOrCreateConversation({
          adopter: user,
          shelterId: application.shelterId,
          shelterName: application.shelterName,
          petId: application.petId,
          petName: application.petName,
        });
      }
      router.push(`/messages/${encodeURIComponent(id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to open this conversation.");
      setOpening(false);
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => void openConversation()}
        disabled={opening}
        className="text-sm font-bold text-[#1e6b55] underline underline-offset-4 disabled:opacity-60"
      >
        {opening ? "Opening conversation..." : "Open conversation"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-[#a13c2b]">{error}</p>}
    </div>
  );
}

function ApplicationDetails({ application, shelter }: { application: Adoption; shelter: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open && hasUnreadApplication(application, shelter)) {
      void markApplicationSeen(application, shelter).catch(() => undefined);
    }
  }, [application, open, shelter]);

  return (
    <details className="mt-4" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-bold text-[#1e6b55]">Application details</summary>
      <dl className="mt-3 grid gap-2 text-sm text-[#344740]">
        <dt className="font-bold">Reason for adoption</dt>
        <dd className="whitespace-pre-wrap break-words">{application.reason}</dd>
        <dt className="font-bold">Household</dt>
        <dd className="whitespace-pre-wrap break-words">{application.household}</dd>
      </dl>
    </details>
  );
}

