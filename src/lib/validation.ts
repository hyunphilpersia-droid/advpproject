import { PetSex, PetSize, PetSpecies } from "@/generated/prisma/enums";
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().max(191),
  password: z.string().min(12).max(72).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes.",
  ),
});

export const petCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  species: z.enum(PetSpecies),
  breed: z.string().trim().min(1).max(120),
  ageMonths: z.number().int().min(0).max(360),
  sex: z.enum(PetSex).default(PetSex.UNKNOWN),
  size: z.enum(PetSize).default(PetSize.MEDIUM),
  description: z.string().trim().min(10).max(5000),
  imageUrl: z.union([z.url().max(2048), z.literal("")]).optional(),
});

export const petUpdateSchema = petCreateSchema.extend({
  status: z.enum(["AVAILABLE", "ON_HOLD"]).optional(),
}).partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field must be provided.",
);

export const adoptionCreateSchema = z.object({
  petId: z.string().min(1).max(30),
  message: z.string().trim().max(3000).optional(),
});

export const adoptionDecisionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export const appointmentCreateSchema = z.object({
  petId: z.string().min(1).max(30),
  vetName: z.string().trim().min(2).max(120),
  startsAt: z.string().datetime(),
  reason: z.string().trim().min(3).max(500),
});

export const appointmentUpdateSchema = z.object({
  vetName: z.string().trim().min(2).max(120).optional(),
  startsAt: z.string().datetime().optional(),
  reason: z.string().trim().min(3).max(500).optional(),
}).refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
);

export const petQuerySchema = z.object({
  species: z.enum(PetSpecies).optional(),
  search: z.string().trim().max(100).optional(),
});
