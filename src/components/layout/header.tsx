"use client";

import Link from "next/link";
import { Suspense } from "react";
import { SiteNavigation } from "./site-navigation";
import { useAuth } from "@/components/auth/providers";
import { LogoutButton } from "@/components/auth/logout-button";

function PawMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e6b55] text-white" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
        <ellipse cx="12" cy="16" rx="5" ry="4" />
        <ellipse cx="5" cy="10" rx="2" ry="2.5" transform="rotate(-25 5 10)" />
        <ellipse cx="9" cy="6.5" rx="2" ry="2.5" />
        <ellipse cx="15" cy="6.5" rx="2" ry="2.5" />
        <ellipse cx="19" cy="10" rx="2" ry="2.5" transform="rotate(25 19 10)" />
      </svg>
    </span>
  );
}

export function Header() {
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-[#e6e7df] bg-[#fbfaf7]/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex h-[4.5rem] items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="PawConnect home">
            <PawMark />
            <span className="text-xl font-bold tracking-tight text-[#17372f]">PawConnect</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {!loading && user ? (
              <>
                <Link href="/dashboard" className="hidden text-sm font-semibold text-[#17372f] sm:block">
                  Hi, {user.displayName?.split(" ")[0] ?? "there"}
                </Link>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/register" className="rounded-full bg-[#1e6b55] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(30,107,85,.16)] transition hover:bg-[#195944] sm:px-5">
                  Join now
                </Link>
              </>
            )}
          </div>
        </div>
        <Suspense fallback={<nav className="h-[3.25rem] border-t border-[#e6e7df]" aria-label="Main navigation" />}>
          <SiteNavigation />
        </Suspense>
      </div>
    </header>
  );
}
