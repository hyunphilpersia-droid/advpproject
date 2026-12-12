import Image from "next/image";
import Link from "next/link";
import { AuthForm } from "@/components/forms/auth-form";

export default function LoginPage() {
  return (
    <main className="bg-[#f5f4ee] px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_70px_rgba(27,62,49,.12)] lg:grid-cols-2">
        <section className="px-6 py-9 sm:px-10 sm:py-12 lg:px-12">
          <Link href="/" className="text-sm font-bold text-[#1e6b55]">← Back to home</Link>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.17em] text-[#dc8a5c]">Welcome back</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#17372f] sm:text-4xl">Log in to PawConnect</h1>
          <p className="mb-8 mt-3 text-sm leading-6 text-[#738079]">Sign in to continue your adoption journey and manage your pet visits.</p>
          <AuthForm mode="login" />
        </section>
        <aside className="relative hidden min-h-[580px] overflow-hidden bg-[#31463c] lg:block">
          <Image src="/images/cat.jpg" alt="A cat waiting to meet its new family" fill loading="eager" sizes="(max-width: 1024px) 0px, 50vw" className="object-cover opacity-65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#17372f]/90 via-[#17372f]/15 to-transparent" />
          <div className="absolute bottom-10 left-10 right-10 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.15em] text-white/75">A new chapter starts here</p>
            <p className="mt-3 text-3xl font-bold leading-tight">Every pet deserves a loving place to call home.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
