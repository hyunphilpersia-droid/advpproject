"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/components/auth/providers";

export function Hero() {
  const { user, loading } = useAuth();

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1fr_.95fr] lg:px-10 lg:py-16">
      <div className="max-w-xl">
        <p className="mb-4 inline-flex rounded-full bg-[#e5efe9] px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#276452]">
          Adopt love. Save a life.
        </p>
        <h1 className="text-[3.25rem] font-bold leading-[1.02] tracking-[-0.045em] text-[#17372f] sm:text-[4.25rem] lg:text-[5rem]">
          Find your
          <span className="block text-[#dc8a5c]">new best friend.</span>
        </h1>
        <p className="mt-6 max-w-lg text-base leading-7 text-[#68736f] sm:text-lg">
          Browse loving pets near you, submit an adoption application, and keep every vet visit in one place.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="#pets" className="inline-flex h-13 items-center justify-center rounded-full bg-[#1e6b55] px-7 text-sm font-bold text-white shadow-[0_12px_24px_rgba(30,107,85,.18)] transition hover:-translate-y-0.5 hover:bg-[#195944]">
            Explore pets
          </Link>
          <Link
            href={user ? "/vet-visits" : "/login"}
            className={`inline-flex h-13 items-center justify-center rounded-full border border-[#ccd5cf] bg-white px-7 text-sm font-bold text-[#17372f] transition hover:border-[#1e6b55] ${loading ? "invisible" : ""}`}
          >
            {user ? "Book a vet visit" : "Sign in to book a visit"}
          </Link>
        </div>
      </div>

      <div className="relative mx-auto min-h-[390px] w-full max-w-[560px] overflow-hidden rounded-[2.25rem] bg-[#e8d7c8] sm:min-h-[470px]">
        <div className="absolute -left-12 -top-12 h-52 w-52 rounded-full border-[36px] border-white/35" />
        <div className="absolute bottom-0 right-0 h-44 w-44 rounded-tl-[100%] bg-[#1e6b55]" />
        <Image
          src="/images/golden-dog.jpg"
          alt="A happy golden retriever available for adoption"
          fill
          priority
          loading="eager"
          sizes="(max-width: 1024px) 100vw, 560px"
          className="object-cover object-[center_38%]"
        />
        <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl bg-white/92 px-5 py-4 shadow-xl backdrop-blur sm:right-auto sm:w-[260px]">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#858f8b]">Featured friend</p>
            <p className="mt-1 font-bold text-[#17372f]">Buddy, 2 years</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4ede4] text-lg" aria-hidden="true">♥</span>
        </div>
      </div>
    </section>
  );
}
