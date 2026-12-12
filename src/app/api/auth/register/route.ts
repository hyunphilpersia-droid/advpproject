import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { apiErrorResponse, readJson } from "@/lib/api-error";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const input = await readJson(request, registerSchema);
    const passwordHash = await hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash,
        role: "ADOPTER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
