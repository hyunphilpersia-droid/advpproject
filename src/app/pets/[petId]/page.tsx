import { Suspense } from "react";
import { PetDetails } from "@/components/pets/pet-details";
import { getPets } from "@/lib/pets";

export function generateStaticParams() {
  return getPets().map((pet) => ({ petId: pet.id }));
}

export default function PetDetailsPage({
  params,
}: {
  params: Promise<{ petId: string }>;
}) {
  return (
    <Suspense fallback={<PetDetailsLoading />}>
      <PetDetailsRoute params={params} />
    </Suspense>
  );
}

async function PetDetailsRoute({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params;
  return <PetDetails petId={petId} />;
}

function PetDetailsLoading() {
  return (
    <main className="grid min-h-[60vh] place-items-center bg-[#fbfaf7]">
      <p className="text-sm font-semibold text-[#68736f]">Loading pet details...</p>
    </main>
  );
}
