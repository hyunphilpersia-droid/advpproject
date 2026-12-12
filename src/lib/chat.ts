import { FirebaseError } from "firebase/app";
import type { User } from "firebase/auth";
import {
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { removeChatAttachment, uploadChatAttachment, validateAttachment, type ChatAttachmentKind } from "@/lib/chat-media";

export type Conversation = {
  id: string;
  adopterId: string;
  shelterId: string;
  adopterName: string;
  shelterName: string;
  petId: string;
  petName: string;
  participantIds: string[];
  lastMessage: string;
  lastMessageAt: Timestamp | null;
  lastSenderId: string;
  createdAt?: Timestamp;
  updatedAt: Timestamp | null;
  adopterReadAt?: Timestamp;
  shelterReadAt?: Timestamp;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  text: string;
  attachment?: ChatAttachmentKind;
  createdAt: Timestamp | null;
};

type ConversationInput = {
  adopter: User;
  shelterId: string;
  shelterName: string;
  petId: string;
  petName: string;
};

export function conversationId(adopterId: string, shelterId: string, petId: string) {
  return `${adopterId}_${shelterId}_${petId}`;
}

export async function getOrCreateConversation(input: ConversationInput) {
  const id = conversationId(input.adopter.uid, input.shelterId, input.petId);
  const conversationRef = doc(db, "conversations", id);

  try {
    await setDoc(conversationRef, {
      adopterId: input.adopter.uid,
      shelterId: input.shelterId,
      adopterName: input.adopter.displayName ?? "PawConnect adopter",
      shelterName: input.shelterName,
      petId: input.petId,
      petName: input.petName,
      participantIds: [input.adopter.uid, input.shelterId],
      lastMessage: "Conversation started",
      lastMessageAt: serverTimestamp(),
      lastSenderId: input.adopter.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (!(error instanceof FirebaseError) || error.code !== "permission-denied") throw error;

    const existing = await getDocFromServer(conversationRef).catch(() => null);
    const data = existing?.data();
    if (data?.adopterId !== input.adopter.uid || data?.shelterId !== input.shelterId
        || data?.petId !== input.petId) throw error;
  }

  return id;
}

export function subscribeToConversations(
  userId: string,
  onChange: (conversations: Conversation[]) => void,
  onError: (error: Error) => void,
) {
  const conversationsQuery = query(
    collection(db, "conversations"),
    where("participantIds", "array-contains", userId),
  );

  return onSnapshot(
    conversationsQuery,
    (snapshot) => {
      const conversations = snapshot.docs.map((conversationDocument) => ({
        id: conversationDocument.id,
        ...conversationDocument.data(),
      })) as Conversation[];

      conversations.sort((left, right) => {
        const leftTime = left.updatedAt?.toMillis() ?? 0;
        const rightTime = right.updatedAt?.toMillis() ?? 0;
        return rightTime - leftTime;
      });

      onChange(conversations);
    },
    (error) => onError(error),
  );
}

export function subscribeToMessages(
  conversationIdValue: string,
  onChange: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
) {
  const messagesQuery = query(
    collection(db, "conversations", conversationIdValue, "messages"),
    orderBy("createdAt", "asc"),
  );

  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      onChange(snapshot.docs.map((messageDocument) => ({
        id: messageDocument.id,
        ...messageDocument.data(),
      })) as ChatMessage[]);
    },
    (error) => onError(error),
  );
}

export function hasUnreadMessages(conversation: Conversation, uid: string) {
  const receipt = uid === conversation.adopterId ? conversation.adopterReadAt : conversation.shelterReadAt;
  return conversation.lastSenderId !== uid && (!conversation.createdAt || !conversation.lastMessageAt?.isEqual(conversation.createdAt))
    && Boolean(conversation.lastMessageAt && (!receipt || conversation.lastMessageAt.toMillis() > receipt.toMillis()));
}

export function markConversationRead(conversation: Conversation, uid: string, seenAt: Timestamp) {
  const field = uid === conversation.adopterId ? "adopterReadAt" : "shelterReadAt";
  return updateDoc(doc(db, "conversations", conversation.id), { [field]: seenAt });
}

export async function sendMessage(conversationIdValue: string, senderId: string, text: string, file?: Blob) {
  const normalizedText = text.trim();
  if (!normalizedText && !file) {
    throw new Error("Enter a message or attach a file before sending.");
  }
  if (normalizedText.length > 2000) {
    throw new Error("Messages must be 2,000 characters or fewer.");
  }

  const attachment = file ? validateAttachment(file) : undefined;
  const conversationRef = doc(db, "conversations", conversationIdValue);
  const messageRef = doc(collection(conversationRef, "messages"));

  if (file) await uploadChatAttachment(conversationIdValue, senderId, messageRef.id, file);

  try {
    await runTransaction(db, async (transaction) => {
      const conversation = await transaction.get(conversationRef);
      if (!conversation.exists()) throw new Error("Conversation not found.");

      transaction.set(messageRef, {
        senderId,
        text: normalizedText,
        ...(attachment ? { attachment } : {}),
        createdAt: serverTimestamp(),
      });
      transaction.update(conversationRef, {
        lastMessage: normalizedText || (attachment === "photo" ? "Photo attachment" : "Video attachment"),
        lastMessageAt: serverTimestamp(),
        lastSenderId: senderId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (file) {
      // Storage rules protect committed messages if the write outcome was ambiguous.
      await removeChatAttachment(conversationIdValue, senderId, messageRef.id).catch(() => undefined);
    }
    throw error;
  }
}

