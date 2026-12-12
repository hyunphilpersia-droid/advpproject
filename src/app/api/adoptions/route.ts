import { PetStatus } from "@/generated/prisma/enums";
import { NextResponse } from "next/server";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { adoptionCreateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();
    const where =
      user.role === "SYSTEM_ADMIN"
        ? {}
        : user.role === "SHELTER_ADMIN"
          ? { pet: { shelterId: user.id } }
          : { userId: user.id };

    const adoptions = await prisma.adoption.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        pet: { include: { shelter: { select: { id: true, name: true } } } },
        reviewedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ adoptions });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(["ADOPTER"]);
    const input = await readJson(request, adoptionCreateSchema);
    const adoption = await prisma.$transaction(async (transaction) => {
      const pet = await transaction.pet.findUnique({
        where: { id: input.petId },
        select: { id: true, status: true },
      });

      if (!pet || pet.status !== PetStatus.AVAILABLE) {
        throw new ApiError("This pet is not available for adoption.", 409);
      }

      return transaction.adoption.create({
        data: {
          userId: user.id,
          petId: pet.id,
          message: input.message || null,
        },
        include: { pet: true },
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ adoption }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
