"use client";

import { useEffect, useState } from "react";
import { subscribeToAvailablePets, type FirestorePet } from "@/lib/pet-firestore";
import { getPets } from "@/lib/pets";
import type { PetCardData } from "./pet-card";

function toCardData({ shelterName, ...pet }: FirestorePet): PetCardData {
  return { ...pet, location: shelterName, verified: true };
}

export function useAvailablePets() {
  const [pets, setPets] = useState<PetCardData[] | null>(null);
  const [usingSamples, setUsingSamples] = useState(false);

  useEffect(() => subscribeToAvailablePets(
    (listings) => {
      setPets(listings.map(toCardData));
      setUsingSamples(false);
    },
    () => {
      setPets(getPets());
      setUsingSamples(true);
    },
  ), []);

  return { pets, usingSamples };
}

