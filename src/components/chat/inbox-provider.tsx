"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { hasUnreadMessages, subscribeToConversations, type Conversation } from "@/lib/chat";

type InboxState = { uid: string; conversations: Conversation[]; error: string };
const InboxContext = createContext({ conversations: [] as Conversation[], loading: true, error: "", unread: 0 });

export function InboxProvider({ uid, children }: { uid: string | null; children: ReactNode }) {
  const [state, setState] = useState<InboxState | null>(null);

  useEffect(() => {
    if (!uid) return;
    return subscribeToConversations(uid,
      (conversations) => setState({ uid, conversations, error: "" }),
      () => setState({ uid, conversations: [], error: "Unable to load conversations. Refresh and try again." }),
    );
  }, [uid]);

  const inbox = state?.uid === uid ? state : null;
  return (
    <InboxContext.Provider value={{
      conversations: inbox?.conversations ?? [],
      loading: !inbox,
      error: inbox?.error ?? "",
      unread: uid ? inbox?.conversations.filter((item) => hasUnreadMessages(item, uid)).length ?? 0 : 0,
    }}>
      {children}
    </InboxContext.Provider>
  );
}

export function useInbox() {
  return useContext(InboxContext);
}
