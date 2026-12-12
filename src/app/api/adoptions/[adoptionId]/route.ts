import { AdoptionStatus, PetStatus } from "@/generated/prisma/enums";
import { NextResponse } from "next/server";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { adoptionDecisionSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ adoptionId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(["SHELTER_ADMIN", "SYSTEM_ADMIN"]);
    const { adoptionId } = await params;
    const input = await readJson(request, adoptionDecisionSchema);

    const adoption = await prisma.$transaction(async (transaction) => {
      const current = await transaction.adoption.findUnique({
        where: { id: adoptionId },
        include: { pet: true },
      });

      if (!current) {
        throw new ApiError("Adoption application not found.", 404);
      }
      if (user.role !== "SYSTEM_ADMIN" && current.pet.shelterId !== user.id) {
        throw new ApiError("You may only review applications for your shelter's pets.", 403);
      }
      if (current.status !== AdoptionStatus.PENDING) {
        throw new ApiError("This application has already been reviewed.", 409);
      }

      if (input.status === AdoptionStatus.APPROVED) {
        const claimedPet = await transaction.pet.updateMany({
          where: { id: current.petId, status: PetStatus.AVAILABLE },
          data: { status: PetStatus.ADOPTED },
        });
        if (claimedPet.count !== 1) {
          throw new ApiError("This pet is no longer available.", 409);
        }
      }

      const updated = await transaction.adoption.updateMany({
        where: { id: adoptionId, status: AdoptionStatus.PENDING },
        data: {
          status: input.status,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });
      if (updated.count !== 1) {
        throw new ApiError("This application has already been reviewed.", 409);
      }

      if (input.status === AdoptionStatus.APPROVED) {
        await transaction.adoption.updateMany({
          where: {
            petId: current.petId,
            id: { not: adoptionId },
            status: AdoptionStatus.PENDING,
          },
          data: {
            status: AdoptionStatus.REJECTED,
            reviewedById: user.id,
            reviewedAt: new Date(),
          },
        });
      }

      return transaction.adoption.findUniqueOrThrow({
        where: { id: adoptionId },
        include: { pet: true, user: { select: { id: true, name: true, email: true } } },
      });
    });

    return NextResponse.json({ adoption });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(["ADOPTER"]);
    const { adoptionId } = await params;
    const withdrawn = await prisma.adoption.updateMany({
      where: {
        id: adoptionId,
        userId: user.id,
        status: AdoptionStatus.PENDING,
      },
      data: { status: AdoptionStatus.WITHDRAWN },
    });

    if (withdrawn.count === 0) {
      const existing = await prisma.adoption.findFirst({
        where: { id: adoptionId, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new ApiError("Adoption application not found.", 404);
      }
      throw new ApiError("Only pending applications can be withdrawn.", 409);
    }

    return NextResponse.json({ message: "Adoption application withdrawn." });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
