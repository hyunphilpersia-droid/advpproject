"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/providers";
import { ChatRoom } from "@/components/chat/chat-room";

export function ConversationPage({ conversationId }: { conversationId: string }) {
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
        <p className="text-sm font-semibold text-[#68736f]">Loading conversation...</p>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <Link href="/messages" className="text-sm font-bold text-[#1e6b55] underline underline-offset-4">
          ← Back to messages
        </Link>
        <div className="mt-5">
          <ChatRoom key={JSON.stringify([user.uid, conversationId])} conversationId={conversationId} />
        </div>
      </div>
    </main>
  );
}
