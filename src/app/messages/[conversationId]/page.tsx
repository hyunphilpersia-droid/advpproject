import { Suspense } from "react";
import { ConversationPage } from "@/components/chat/conversation-page";

export default function ConversationRoute({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  return (
    <Suspense fallback={<ConversationLoading />}>
      <ConversationParams params={params} />
    </Suspense>
  );
}

async function ConversationParams({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params;
  return <ConversationPage conversationId={conversationId} />;
}

function ConversationLoading() {
  return (
    <main className="grid min-h-[60vh] place-items-center bg-[#f5f4ee]">
      <p className="text-sm font-semibold text-[#68736f]">Loading conversation...</p>
    </main>
  );
}
