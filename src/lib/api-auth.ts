import { auth } from "@/auth";
import { ApiError } from "@/lib/api-error";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/client";

export async function requireUser(roles?: UserRole[]) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new ApiError("You must be logged in to perform this action.", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!user) {
    throw new ApiError("Your account is no longer available.", 401);
  }

  if (roles && !roles.includes(user.role)) {
    throw new ApiError("You do not have permission to perform this action.", 403);
  }

  return user;
}
