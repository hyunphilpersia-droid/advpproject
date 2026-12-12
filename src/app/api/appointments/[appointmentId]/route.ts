import { AppointmentStatus } from "@/generated/prisma/enums";
import { NextResponse } from "next/server";
import { apiErrorResponse, ApiError, readJson } from "@/lib/api-error";
import { requireUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { appointmentUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ appointmentId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { appointmentId } = await params;
    const input = await readJson(request, appointmentUpdateSchema);

    if (input.startsAt && new Date(input.startsAt) <= new Date()) {
      throw new ApiError("Appointment time must be in the future.", 400);
    }

    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
      throw new ApiError("Appointment not found.", 404);
    }
    if (user.role !== "SYSTEM_ADMIN" && existing.userId !== user.id) {
      throw new ApiError("You may only reschedule your own appointments.", 403);
    }
    if (existing.status !== AppointmentStatus.SCHEDULED) {
      throw new ApiError("Only scheduled appointments can be rescheduled.", 409);
    }

    const updated = await prisma.appointment.updateMany({
      where: {
        id: appointmentId,
        ...(user.role === "SYSTEM_ADMIN" ? {} : { userId: user.id }),
        status: AppointmentStatus.SCHEDULED,
      },
      data: {
        ...input,
        ...(input.startsAt ? { startsAt: new Date(input.startsAt) } : {}),
      },
    });

    if (updated.count !== 1) {
      throw new ApiError("Only scheduled appointments can be rescheduled.", 409);
    }

    const appointment = await prisma.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      include: { pet: { select: { id: true, name: true, species: true, breed: true } } },
    });
    return NextResponse.json({ appointment });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { appointmentId } = await params;
    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });

    if (!existing) {
      throw new ApiError("Appointment not found.", 404);
    }
    if (user.role !== "SYSTEM_ADMIN" && existing.userId !== user.id) {
      throw new ApiError("You may only cancel your own appointments.", 403);
    }
    if (existing.status !== AppointmentStatus.SCHEDULED) {
      throw new ApiError("Only scheduled appointments can be cancelled.", 409);
    }

    const cancelled = await prisma.appointment.updateMany({
      where: {
        id: appointmentId,
        ...(user.role === "SYSTEM_ADMIN" ? {} : { userId: user.id }),
        status: AppointmentStatus.SCHEDULED,
      },
      data: { status: AppointmentStatus.CANCELLED },
    });

    if (cancelled.count !== 1) {
      throw new ApiError("Only scheduled appointments can be cancelled.", 409);
    }

    return NextResponse.json({ message: "Appointment cancelled." });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
