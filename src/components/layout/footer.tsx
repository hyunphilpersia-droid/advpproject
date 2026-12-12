"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/providers";

export function Footer() {
  const { user, loading } = useAuth();

  return (
    <footer className="border-t border-[#e6e7df] bg-[#f4f3ee]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
        <div>
          <Link href="/" className="font-bold tracking-tight text-[#17372f]">PawConnect</Link>
          <p className="mt-1 text-sm text-[#738079]">A loving home is just around the corner.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-[#5d6864]" aria-label="Footer navigation">
          <Link href="/" className="transition hover:text-[#1e6b55]">Home</Link>
          <Link href="/pets" className="transition hover:text-[#1e6b55]">Browse pets</Link>
          {!loading && !user && (
            <>
              <Link href="/login" className="transition hover:text-[#1e6b55]">Log in</Link>
              <Link href="/register" className="transition hover:text-[#1e6b55]">Register</Link>
            </>
          )}
          {!loading && user && (
            <Link href="/dashboard" className="transition hover:text-[#1e6b55]">Dashboard</Link>
          )}
        </nav>
      </div>
    </footer>
  );
}
