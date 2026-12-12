"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/providers";
import { ConversationList } from "@/components/chat/conversation-list";

export default function MessagesPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, router, user]);

  if (loading || !user) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#f5f4ee]">
        <p className="text-sm font-semibold text-[#68736f]">Loading messages...</p>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#dc8a5c]">Messages</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#17372f] sm:text-4xl">Shelter conversations</h1>
        <p className="mt-3 text-sm leading-6 text-[#68736f]">Messages update in real time for each authorized participant.</p>
        <div className="mt-8">
          <ConversationList />
        </div>
      </div>
    </main>
  );
}
