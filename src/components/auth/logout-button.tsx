"use client";

import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await signOut(auth);
    router.replace("/");
    router.refresh();
  }

  return (
    <Button variant="secondary" type="button" onClick={handleLogout}>
      Log out
    </Button>
  );
}
