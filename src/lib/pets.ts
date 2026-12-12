import type { PetCardData } from "@/components/pets/pet-card";

const pets: PetCardData[] = [
  {
    id: "buddy",
    name: "Buddy",
    type: "Dog",
    breed: "Golden Retriever",
    age: "2 years",
    image: "/images/golden-dog.jpg",
    location: "Paw Haven Shelter",
    availability: "Available",
    sex: "Male",
    size: "Large",
    description: "Buddy is a gentle, cheerful companion who loves a good walk and a sunny spot to nap. He is looking for a family ready to share plenty of affection and adventures.",
  },
  {
    id: "milo",
    name: "Milo",
    type: "Cat",
    breed: "Domestic Shorthair",
    age: "1 year",
    image: "/images/cat.jpg",
    location: "Whiskers Welcome",
    availability: "Available",
    sex: "Male",
    size: "Medium",
    description: "Milo is a curious, bright-eyed cat who enjoys exploring at his own pace. He would make a lovely companion in a calm, caring home.",
  },
  {
    id: "luna",
    name: "Luna",
    type: "Dog",
    breed: "Beagle Mix",
    age: "8 months",
    image: "/images/beagle.jpg",
    location: "Paw Haven Shelter",
    availability: "Available",
    sex: "Female",
    size: "Medium",
    description: "Luna is a playful young dog with a happy spirit. She is ready to learn, explore, and grow alongside a patient and loving family.",
  },
  {
    id: "charlie",
    name: "Charlie",
    type: "Dog",
    breed: "Terrier Mix",
    age: "3 years",
    image: "/images/puppy.jpg",
    location: "Happy Tails Rescue",
    availability: "Available",
    sex: "Male",
    size: "Small",
    description: "Charlie is a sweet little friend with a big personality. He enjoys being around people and would love a cozy place to call home.",
  },
];

export function getPets() {
  return pets;
}

export function getPetById(id: string) {
  return pets.find((pet) => pet.id === id);
}
