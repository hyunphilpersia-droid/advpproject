import { hash } from "bcryptjs";
import { z } from "zod";
import { UserRole } from "../src/generated/prisma/enums";
import { prisma } from "../src/lib/prisma";

const seedAccountSchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(72).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes.",
  ),
});

function getSeedAccount(emailVariable: string, passwordVariable: string) {
  const parsed = seedAccountSchema.safeParse({
    email: process.env[emailVariable],
    password: process.env[passwordVariable],
  });

  if (!parsed.success) {
    throw new Error(
      `${emailVariable} and ${passwordVariable} must be set; the password must contain at least 12 characters.`,
    );
  }

  return {
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  };
}

async function seedUser(input: {
  name: string;
  emailVariable: string;
  passwordVariable: string;
  role: UserRole;
}) {
  const credentials = getSeedAccount(input.emailVariable, input.passwordVariable);
  const passwordHash = await hash(credentials.password, 12);

  return prisma.user.upsert({
    where: { email: credentials.email },
    update: { name: input.name, passwordHash, role: input.role },
    create: {
      name: input.name,
      email: credentials.email,
      passwordHash,
      role: input.role,
    },
  });
}

async function main() {
  const [shelter, adopter] = await Promise.all([
    seedUser({
      name: "Paw Haven Shelter",
      emailVariable: "SEED_SHELTER_EMAIL",
      passwordVariable: "SEED_SHELTER_PASSWORD",
      role: UserRole.SHELTER_ADMIN,
    }),
    seedUser({
      name: "Demo Adopter",
      emailVariable: "SEED_ADOPTER_EMAIL",
      passwordVariable: "SEED_ADOPTER_PASSWORD",
      role: UserRole.ADOPTER,
    }),
    seedUser({
      name: "System Administrator",
      emailVariable: "SEED_SYSTEM_ADMIN_EMAIL",
      passwordVariable: "SEED_SYSTEM_ADMIN_PASSWORD",
      role: UserRole.SYSTEM_ADMIN,
    }),
  ]);

  const pets = [
    {
      name: "Buddy",
      species: "DOG" as const,
      breed: "Golden Retriever",
      ageMonths: 24,
      sex: "MALE" as const,
      size: "LARGE" as const,
      description: "A gentle, cheerful companion who loves walks and sunny naps.",
      imageUrl: "/images/golden-dog.jpg",
    },
    {
      name: "Milo",
      species: "CAT" as const,
      breed: "Domestic Shorthair",
      ageMonths: 12,
      sex: "MALE" as const,
      size: "MEDIUM" as const,
      description: "A curious, bright-eyed cat who enjoys exploring at his own pace.",
      imageUrl: "/images/cat.jpg",
    },
    {
      name: "Luna",
      species: "DOG" as const,
      breed: "Beagle Mix",
      ageMonths: 8,
      sex: "FEMALE" as const,
      size: "MEDIUM" as const,
      description: "A playful young dog ready to learn and grow with a loving family.",
      imageUrl: "/images/beagle.jpg",
    },
    {
      name: "Charlie",
      species: "DOG" as const,
      breed: "Terrier Mix",
      ageMonths: 36,
      sex: "MALE" as const,
      size: "SMALL" as const,
      description: "A sweet little friend with a big personality and lots of affection.",
      imageUrl: "/images/puppy.jpg",
    },
  ];

  for (const pet of pets) {
    const existing = await prisma.pet.findFirst({
      where: { name: pet.name, shelterId: shelter.id },
    });

    if (existing) {
      await prisma.pet.update({
        where: { id: existing.id },
        data: { ...pet, status: "AVAILABLE" },
      });
    } else {
      await prisma.pet.create({
        data: { ...pet, shelterId: shelter.id },
      });
    }
  }

  console.info(`Seeded shelter, adopter, system administrator, and ${pets.length} pet listings.`);
  console.info(`Development adopter account configured for ${adopter.email}.`);
}

main()
  .catch((error: unknown) => {
    console.error("Development seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
