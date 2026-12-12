import { AdoptionStatus } from "@/generated/prisma/enums";
import { NextResponse } from "next/server";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { appointmentCreateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();
    const appointments = await prisma.appointment.findMany({
      where: user.role === "SYSTEM_ADMIN" ? {} : { userId: user.id },
      include: {
        pet: { select: { id: true, name: true, species: true, breed: true } },
      },
      orderBy: { startsAt: "asc" },
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(["ADOPTER"]);
    const input = await readJson(request, appointmentCreateSchema);
    const startsAt = new Date(input.startsAt);

    if (startsAt <= new Date()) {
      throw new ApiError("Appointment time must be in the future.", 400);
    }

    const adoption = await prisma.adoption.findFirst({
      where: {
        userId: user.id,
        petId: input.petId,
        status: AdoptionStatus.APPROVED,
      },
      select: { id: true },
    });
    if (!adoption) {
      throw new ApiError("A veterinary appointment can only be booked for a pet adopted by your account.", 403);
    }

    const appointment = await prisma.appointment.create({
      data: {
        userId: user.id,
        petId: input.petId,
        vetName: input.vetName,
        startsAt,
        reason: input.reason,
      },
      include: { pet: { select: { id: true, name: true, species: true, breed: true } } },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
