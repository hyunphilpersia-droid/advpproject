import { Suspense } from "react";
import { AdoptionPage } from "@/components/adoptions/adoption-page";

export default function ApplicationsRoute() {
  return <Suspense fallback={<p role="status" className="mx-auto max-w-7xl px-5 py-12 text-sm text-[#68736f]">Loading applications...</p>}>
    <AdoptionPage />
  </Suspense>;
}
