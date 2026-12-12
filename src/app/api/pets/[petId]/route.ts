import { PetStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { petUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ petId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { petId } = await params;
    let visibility: Prisma.PetWhereInput = { id: petId, status: PetStatus.AVAILABLE };
    const session = await auth();

    if (session?.user?.id) {
      const currentUser = await requireUser();
      if (currentUser.role === "SYSTEM_ADMIN") {
        visibility = { id: petId };
      } else if (currentUser.role === "SHELTER_ADMIN") {
        visibility = { id: petId, shelterId: currentUser.id };
      }
    }

    const pet = await prisma.pet.findFirst({
      where: visibility,
      include: { shelter: { select: { id: true, name: true } } },
    });

    if (!pet) {
      throw new ApiError("Pet not found.", 404);
    }

    return NextResponse.json({ pet });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(["SHELTER_ADMIN", "SYSTEM_ADMIN"]);
    const { petId } = await params;
    const input = await readJson(request, petUpdateSchema);
    const existing = await prisma.pet.findUnique({ where: { id: petId } });

    if (!existing) {
      throw new ApiError("Pet not found.", 404);
    }
    if (user.role !== "SYSTEM_ADMIN" && existing.shelterId !== user.id) {
      throw new ApiError("You may only update pets listed by your shelter.", 403);
    }
    if (existing.status === PetStatus.ADOPTED || existing.status === PetStatus.ARCHIVED) {
      throw new ApiError("Adopted or archived pet listings cannot be edited.", 409);
    }

    const updated = await prisma.pet.updateMany({
      where: {
        id: petId,
        ...(user.role === "SYSTEM_ADMIN" ? {} : { shelterId: user.id }),
        status: { notIn: [PetStatus.ADOPTED, PetStatus.ARCHIVED] },
      },
      data: {
        ...input,
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl || null } : {}),
      },
    });

    if (updated.count !== 1) {
      throw new ApiError("This pet listing can no longer be edited.", 409);
    }

    const pet = await prisma.pet.findUniqueOrThrow({ where: { id: petId } });
    return NextResponse.json({ pet });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(["SHELTER_ADMIN", "SYSTEM_ADMIN"]);
    const { petId } = await params;
    const existing = await prisma.pet.findUnique({ where: { id: petId } });

    if (!existing) {
      throw new ApiError("Pet not found.", 404);
    }
    if (user.role !== "SYSTEM_ADMIN" && existing.shelterId !== user.id) {
      throw new ApiError("You may only remove pet listings created by your shelter.", 403);
    }
    if (existing.status === PetStatus.ADOPTED) {
      throw new ApiError("An adopted pet record cannot be removed.", 409);
    }

    const archived = await prisma.pet.updateMany({
      where: {
        id: petId,
        ...(user.role === "SYSTEM_ADMIN" ? {} : { shelterId: user.id }),
        status: { not: PetStatus.ADOPTED },
      },
      data: { status: PetStatus.ARCHIVED },
    });

    if (archived.count !== 1) {
      throw new ApiError("This pet record can no longer be archived.", 409);
    }

    const pet = await prisma.pet.findUniqueOrThrow({ where: { id: petId } });
    return NextResponse.json({ pet });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
