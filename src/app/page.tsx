import { Hero } from "@/components/home/hero";
import { PetGrid } from "@/components/pets/pet-grid";

export default function Home() {
  return (
    <main className="min-h-full bg-[#fbfaf7]">
      <Hero />
      <PetGrid />
    </main>
  );
}
