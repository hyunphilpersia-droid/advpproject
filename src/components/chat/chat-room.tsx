"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/components/auth/providers";
import { chatStorage, db } from "@/lib/firebase";
import { CHAT_ATTACHMENT_ACCEPT, validateAttachment } from "@/lib/chat-media";
import { ChatAttachment } from "./chat-attachment";
import { useInbox } from "./inbox-provider";
import {
  markConversationRead,
  sendMessage,
  subscribeToMessages,
  type ChatMessage,
  type Conversation,
} from "@/lib/chat";

export function ChatRoom({ conversationId }: { conversationId: string }) {
  const { user, loading } = useAuth();
  const { conversations } = useInbox();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fetching, setFetching] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading || !user) return;

    let active = true;
    let unsubscribeMessages: (() => void) | undefined;

    getDoc(doc(db, "conversations", conversationId))
      .then((snapshot) => {
        if (!active) return;

        if (!snapshot.exists()) {
          setErrorMessage("Conversation not found.");
          setFetching(false);
          return;
        }

        const data = snapshot.data();
        if (!data.participantIds.includes(user.uid)) {
          setErrorMessage("You do not have access to this conversation.");
          setFetching(false);
          return;
        }

        setConversation({ id: snapshot.id, ...data } as Conversation);
        unsubscribeMessages = subscribeToMessages(
          conversationId,
          (items) => {
            setMessages(items);
            setFetching(false);
          },
          (error) => {
            setErrorMessage(error.message);
            setFetching(false);
          },
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(error instanceof Error ? error.message : "Unable to load this conversation.");
        setFetching(false);
      });

    return () => {
      active = false;
      unsubscribeMessages?.();
    };
  }, [conversationId, loading, user]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!user || !conversation || !messages.length) return;

    const incoming = messages.findLast((item) => item.senderId !== user.uid && item.createdAt);
    const seenAt = incoming?.createdAt;
    if (!seenAt) return;
    const snapshot = conversations.find((item) => item.id === conversation.id) ?? conversation;
    const existing = user.uid === snapshot.adopterId ? snapshot.adopterReadAt : snapshot.shelterReadAt;
    if (existing && existing.toMillis() >= seenAt.toMillis()) return;

    function markRead() {
      if (document.visibilityState === "visible" && conversation && user && seenAt) {
        void markConversationRead(conversation, user.uid, seenAt).catch(() => undefined);
      }
    }

    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [conversation, conversations, messages, user]);


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !conversation || sending) return;

    setSending(true);
    setErrorMessage("");

    try {
      await sendMessage(conversation.id, user.uid, message, file ?? undefined);
      setMessage("");
      setFile(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to send the message.");
    } finally {
      setSending(false);
    }
  }

  if (loading || fetching) {
    return <p className="text-sm font-semibold text-[#68736f]">Loading conversation...</p>;
  }

  if (!conversation) {
    return (
      <div className="rounded-2xl border border-[#e2e8e2] bg-white px-6 py-12 text-center">
        <p role="alert" className="font-bold text-[#a13c2b]">{errorMessage || "Conversation unavailable."}</p>
        <Link href="/messages" className="mt-4 inline-block font-bold text-[#1e6b55] underline underline-offset-4">
          Return to messages
        </Link>
      </div>
    );
  }

  const otherName = user?.uid === conversation.adopterId
    ? conversation.shelterName
    : conversation.adopterName;

  return (
    <section className="overflow-hidden rounded-[2rem] border border-[#e2e8e2] bg-white shadow-[0_16px_44px_rgba(44,72,62,.08)]">
      <header className="border-b border-[#e2e8e2] px-5 py-5 sm:px-7">
        <p className="text-xs font-bold uppercase tracking-wider text-[#dc8a5c]">Conversation with</p>
        <h1 className="mt-1 text-2xl font-bold text-[#17372f]">{otherName}</h1>
        <p className="mt-1 text-sm text-[#68736f]">About {conversation.petName}</p>
      </header>

      <div className="h-[55vh] min-h-[380px] overflow-y-auto bg-[#fbfaf7] px-4 py-5 sm:px-7" aria-live="polite">
        {messages.length === 0 ? (
          <p className="text-center text-sm text-[#68736f]">No messages yet. Send the first message below.</p>
        ) : (
          <div className="grid gap-3">
            {messages.map((item) => {
              const isOwnMessage = item.senderId === user?.uid;
              return (
                <div key={item.id} className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${isOwnMessage ? "bg-[#1e6b55] text-white" : "border border-[#e2e8e2] bg-white text-[#344740]"}`}>
                    {item.attachment && <ChatAttachment conversationId={conversationId} senderId={item.senderId} messageId={item.id} kind={item.attachment} />}
                    {item.text && <p className="whitespace-pre-wrap break-words text-sm leading-6">{item.text}</p>}
                    <p className={`mt-1 text-[0.7rem] ${isOwnMessage ? "text-white/65" : "text-[#8a948f]"}`}>
                      {item.createdAt?.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ?? "Sending..."}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messageEndRef} />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-[#e2e8e2] p-4 sm:p-5">
        {errorMessage && <p role="alert" className="mb-3 text-sm text-[#a13c2b]">{errorMessage}</p>}
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <label className={`rounded-full border border-[#cfd9d2] px-4 py-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-[#1e6b55]/30 ${chatStorage && !sending ? "cursor-pointer text-[#1e6b55]" : "cursor-not-allowed text-[#68736f]"}`}>
            Attach photo or video
            <input
              type="file"
              className="sr-only"
              accept={CHAT_ATTACHMENT_ACCEPT}
              disabled={!chatStorage || sending}
              aria-describedby={chatStorage ? "chat-attachment-help" : undefined}
              onChange={(event) => {
                const next = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (!next) return;
                try {
                  validateAttachment(next);
                  setFile(next);
                  setErrorMessage("");
                } catch (error) {
                  setErrorMessage(error instanceof Error ? error.message : "Unable to attach the file.");
                }
              }}
            />
          </label>
          {file && (
            <div className="flex min-w-0 items-center gap-2 text-sm text-[#344740]">
              <span className="truncate">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} disabled={sending} className="font-semibold underline">Remove attachment</button>
            </div>
          )}
          {chatStorage && (
            <span id="chat-attachment-help" className="text-xs text-[#68736f]">
              Photos up to 5 MB, videos up to 25 MB.
            </span>
          )}
        </div>

        <div className="flex gap-3">
          <label className="sr-only" htmlFor="message">Message</label>
          <textarea
            id="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            disabled={sending}
            maxLength={2000}
            rows={2}
            placeholder="Write a message..."
            className="min-h-12 flex-1 resize-none rounded-xl border border-[#cfd9d2] px-4 py-3 text-sm text-[#17372f] outline-none focus:border-[#1e6b55] focus:ring-2 focus:ring-[#1e6b55]/15"
          />
          <button
            type="submit"
            disabled={sending || (!message.trim() && !file)}
            className="min-h-12 rounded-full bg-[#1e6b55] px-5 text-sm font-bold text-white transition hover:bg-[#195944] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
