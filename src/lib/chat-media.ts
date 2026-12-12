import { deleteObject, getBytes, getMetadata, ref, uploadBytes } from "firebase/storage";
import { chatStorage } from "@/lib/firebase";

const photoTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const videoTypes = ["video/mp4", "video/webm"];
const photoLimit = 5 * 1024 * 1024;
const videoLimit = 25 * 1024 * 1024;

export const CHAT_ATTACHMENT_ACCEPT = [...photoTypes, ...videoTypes].join(",");
export type ChatAttachmentKind = "photo" | "video";

export function validateAttachment(file: Blob): ChatAttachmentKind {
  const photo = photoTypes.includes(file.type);
  if (!photo && !videoTypes.includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, WebP, GIF, MP4, or WebM file.");
  }
  if (!file.size || file.size > (photo ? photoLimit : videoLimit)) {
    throw new Error(photo ? "Choose a photo up to 5 MB." : "Choose a video up to 25 MB.");
  }
  return photo ? "photo" : "video";
}

function attachmentRef(conversationId: string, senderId: string, messageId: string) {
  if (!chatStorage) throw new Error("Chat attachments are currently unavailable.");
  return ref(chatStorage, `chat-media/${conversationId}/${senderId}/${messageId}`);
}

export function uploadChatAttachment(conversationId: string, senderId: string, messageId: string, file: Blob) {
  return uploadBytes(attachmentRef(conversationId, senderId, messageId), file, { contentType: file.type });
}

export function removeChatAttachment(conversationId: string, senderId: string, messageId: string) {
  return deleteObject(attachmentRef(conversationId, senderId, messageId));
}

export async function loadChatAttachment(conversationId: string, senderId: string, messageId: string, kind: ChatAttachmentKind) {
  const object = attachmentRef(conversationId, senderId, messageId);
  const metadata = await getMetadata(object);
  const types = kind === "photo" ? photoTypes : videoTypes;
  const limit = kind === "photo" ? photoLimit : videoLimit;
  if (!metadata.contentType || !types.includes(metadata.contentType) || metadata.size < 1 || metadata.size > limit) {
    throw new Error("This attachment is invalid.");
  }

  const bytes = await getBytes(object);
  if (bytes.byteLength !== metadata.size) throw new Error("The attachment was not fully downloaded.");
  return new Blob([bytes], { type: metadata.contentType });
}
