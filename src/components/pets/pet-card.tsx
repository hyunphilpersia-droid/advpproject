import Image from "next/image";
import Link from "next/link";

export type PetCardData = {
  id: string;
  name: string;
  type: string;
  breed: string;
  age: string;
  image: string;
  location: string;
  shelterId?: string;
  verified?: boolean;
  availability?: "Available" | "Pending" | "Adopted";
  sex: string;
  size: string;
  description: string;
};

export function PetCard({ pet }: { pet: PetCardData }) {
  return (
    <article className="group overflow-hidden rounded-[1.5rem] border border-[#e8ebe5] bg-white p-3 shadow-[0_10px_35px_rgba(44,72,62,.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(44,72,62,.12)]">
      <div className="relative h-64 overflow-hidden rounded-[1.1rem] bg-[#edf0ea]">
        <Image src={pet.image} alt={`${pet.name}, ${pet.breed}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#276452] shadow-sm">{pet.type}</span>
        <span className="absolute bottom-3 left-3 rounded-full bg-[#17372f]/90 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
          {pet.availability ?? "Available"}
        </span>
      </div>
      <div className="px-2 pb-2 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[#17372f]">{pet.name}</h3>
            <p className="mt-1 text-sm text-[#7d8883]">{pet.breed}</p>
          </div>
          <span className="rounded-full bg-[#f4ede4] px-3 py-1.5 text-xs font-bold text-[#94654b]">{pet.age}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold text-[#68736f]">{pet.location}</p>
          {pet.verified && <VerifiedShelterBadge />}
        </div>
        <Link href={`/pets/${pet.id}`} className="mt-5 flex h-11 items-center justify-center rounded-full border border-[#cfd9d2] text-sm font-bold text-[#1e6b55] transition hover:border-[#1e6b55] hover:bg-[#1e6b55] hover:text-white">
          View Details
        </Link>
      </div>
    </article>
  );
}

export function VerifiedShelterBadge() {
  return (
    <span
      title="Verified shelter account approved by PawConnect"
      className="inline-flex items-center gap-1 rounded-full bg-[#e5efe9] px-2 py-1 text-[0.65rem] font-bold text-[#1e6b55]"
    >
      <svg viewBox="0 0 20 20" className="h-3 w-3 fill-current" aria-hidden="true">
        <path fillRule="evenodd" d="M10 1.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5Zm3.7 6.35a.75.75 0 0 0-1.06-1.06L9 10.68 7.36 9.04a.75.75 0 1 0-1.06 1.06l2.17 2.17a.75.75 0 0 0 1.06 0l4.17-4.17Z" clipRule="evenodd" />
      </svg>
      Verified
    </span>
  );
}
