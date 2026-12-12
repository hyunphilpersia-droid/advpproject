"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { ShelterDashboard } from "@/components/shelter/shelter-dashboard";
import { getDashboardRole, getShelterProfile, type ShelterProfile } from "@/lib/pet-firestore";
import { useAuth } from "@/components/auth/providers";
import { AdopterProfile } from "@/components/dashboard/adopter-profile";
import { PetBrowser } from "@/components/dashboard/pet-browser";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, router, user]);

  if (loading || !user) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#f5f4ee]">
        <p className="text-sm font-semibold text-[#68736f]">Loading your dashboard...</p>
      </main>
    );
  }

  return <AccountDashboard key={user.uid} user={user} />;
}

function AccountDashboard({ user }: { user: User }) {
  const [access, setAccess] = useState<"adopter" | "error" | ShelterProfile | null>(null);

  useEffect(() => {
    let active = true;
    getDashboardRole(user.uid)
      .then<ShelterProfile | "adopter">((role) => role === "SHELTER_ADMIN" ? getShelterProfile(user.uid) : "adopter")
      .then((result) => { if (active) setAccess(result); })
      .catch(() => { if (active) setAccess("error"); });
    return () => { active = false; };
  }, [user.uid]);

  if (!access || access === "error") {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#f5f4ee] px-5 text-center">
        {access === "error" ? (
          <div>
            <p role="alert" className="text-sm font-semibold text-[#a13c2b]">Unable to load your dashboard. Check your connection or ask a PawConnect administrator to verify your account.</p>
            <Link href="/messages" className="mt-4 inline-block text-sm font-bold text-[#1e6b55] underline">Open messages</Link>
          </div>
        ) : <p role="status" className="text-sm font-semibold text-[#68736f]">Loading your dashboard...</p>}
      </main>
    );
  }

  if (access !== "adopter") return <ShelterDashboard shelter={access} email={user.email} />;


  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
        <section className="rounded-[2rem] bg-[#17372f] px-6 py-8 text-white shadow-[0_18px_48px_rgba(23,55,47,.16)] sm:px-10 sm:py-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f0bd91]">Adopter dashboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome back, {user.displayName?.split(" ")[0] ?? "friend"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">
            Find a companion, prepare for your first visit, and keep your adoption journey in one place.
          </p>
        </section>

        <div className="mt-10">
          <PetBrowser />
        </div>

        <section className="mt-12 grid scroll-mt-28 gap-5 md:grid-cols-3" aria-label="Dashboard shortcuts">
          <article id="messages" className="rounded-2xl border border-[#e2e8e2] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#dc8a5c]">Messages</p>
            <h2 className="mt-2 text-lg font-bold text-[#17372f]">Shelter conversations</h2>
            <Link href="/messages" className="mt-2 inline-block text-sm font-bold text-[#1e6b55] underline">Open messages</Link>
          </article>
          <article id="vet-visits" className="rounded-2xl border border-[#e2e8e2] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#dc8a5c]">Vet visits</p>
            <h2 className="mt-2 text-lg font-bold text-[#17372f]">Care planning</h2>
            <Link href="/vet-visits" className="mt-2 inline-block text-sm font-bold text-[#1e6b55] underline">Book or manage vet visits</Link>
          </article>
          <AdopterProfile user={user} />
        </section>
      </div>
    </main>
  );
}
