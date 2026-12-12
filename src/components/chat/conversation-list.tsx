"use client";

import Link from "next/link";
import { useInbox } from "./inbox-provider";
import { useAuth } from "@/components/auth/providers";
import { hasUnreadMessages } from "@/lib/chat";

export function ConversationList() {
  const { user, loading } = useAuth();
  const { conversations, loading: fetching, error: errorMessage } = useInbox();

  if (loading || fetching) {
    return <p className="text-sm font-semibold text-[#68736f]">Loading conversations...</p>;
  }

  if (errorMessage) {
    return <p role="alert" className="rounded-xl bg-[#fff0ed] px-4 py-3 text-sm text-[#a13c2b]">{errorMessage}</p>;
  }

  if (conversations.length === 0) {
    return (
      <div className="rounded-2xl border border-[#e2e8e2] bg-white px-6 py-12 text-center">
        <p className="font-bold text-[#17372f]">No conversations yet.</p>
        <p className="mt-2 text-sm leading-6 text-[#68736f]">Open a pet profile and choose Chat with Shelter to start one.</p>
        <Link href="/dashboard#pets" className="mt-5 inline-flex font-bold text-[#1e6b55] underline underline-offset-4">
          Browse pets
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {conversations.map((conversation) => {
        const unread = user ? hasUnreadMessages(conversation, user.uid) : false;
        const otherName = user?.uid === conversation.adopterId
          ? conversation.shelterName
          : conversation.adopterName;

        return (
          <Link
            key={conversation.id}
            href={`/messages/${encodeURIComponent(conversation.id)}`}
            className="rounded-2xl border border-[#e2e8e2] bg-white p-5 transition hover:border-[#b9cbc1] hover:shadow-[0_12px_30px_rgba(44,72,62,.08)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-bold text-[#17372f]">
                  {otherName}
                  {unread && <span className="rounded-full bg-[#e5efe9] px-2 py-1 text-xs text-[#1e6b55]">Unread</span>}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#7d8883]">About {conversation.petName}</p>
              </div>
              <span className="shrink-0 text-xs text-[#8a948f]">
                {conversation.updatedAt?.toDate().toLocaleDateString() ?? "Just now"}
              </span>
            </div>
            <p className="mt-3 truncate text-sm text-[#68736f]">{conversation.lastMessage}</p>
          </Link>
        );
      })}
    </div>
  );
}
