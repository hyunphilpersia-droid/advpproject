"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { loadChatAttachment, type ChatAttachmentKind } from "@/lib/chat-media";

export function ChatAttachment({ conversationId, senderId, messageId, kind }: {
  conversationId: string;
  senderId: string;
  messageId: string;
  kind: ChatAttachmentKind;
}) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function open() {
    setLoading(true);
    setError("");
    try {
      const media = await loadChatAttachment(conversationId, senderId, messageId, kind);
      if (active.current) setUrl(URL.createObjectURL(media));
    } catch {
      if (active.current) setError("Could not open this attachment. Try again.");
    } finally {
      if (active.current) setLoading(false);
    }
  }

  if (url) {
    return kind === "photo" ?
      <Image src={url} unoptimized width={320} height={240} alt="Photo attachment" className="h-auto max-w-full rounded-lg" /> :
      <video src={url} controls playsInline aria-label="Video attachment" className="max-h-64 w-full rounded-lg" />;
  }

  return <>
    <button type="button" onClick={() => void open()} disabled={loading} className="rounded-xl border border-current px-3 py-2 text-sm font-semibold disabled:opacity-60">
      {loading ? "Loading..." : `Open ${kind}`}
    </button>
    {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
  </>;
}

