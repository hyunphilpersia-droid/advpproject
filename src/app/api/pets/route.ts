import { PetStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { petCreateSchema, petQuerySchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = petQuerySchema.safeParse({
      species: url.searchParams.get("species") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
    });

    if (!query.success) {
      throw new ApiError("Invalid pet search filters.", 400);
    }

    let visibility: Prisma.PetWhereInput = { status: PetStatus.AVAILABLE };
    const session = await auth();

    if (session?.user?.id) {
      const currentUser = await requireUser();
      if (currentUser.role === "SYSTEM_ADMIN") {
        visibility = {};
      } else if (currentUser.role === "SHELTER_ADMIN") {
        visibility = { shelterId: currentUser.id };
      }
    }

    const pets = await prisma.pet.findMany({
      where: {
        ...visibility,
        ...(query.data.species ? { species: query.data.species } : {}),
        ...(query.data.search
          ? {
              OR: [
                { name: { contains: query.data.search } },
                { breed: { contains: query.data.search } },
                { description: { contains: query.data.search } },
              ],
            }
          : {}),
      },
      include: { shelter: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ pets });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(["SHELTER_ADMIN", "SYSTEM_ADMIN"]);
    const input = await readJson(request, petCreateSchema);
    const pet = await prisma.pet.create({
      data: {
        ...input,
        imageUrl: input.imageUrl || null,
        shelterId: user.id,
      },
    });

    return NextResponse.json({ pet }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
