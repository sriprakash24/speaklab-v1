import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { getLocalSessionId } from "./session";
import { uploadAudioToCloudinary } from "./cloudinary";
import type { PracticeSession } from "../types";

const COLLECTION = "practiceSessions";

/** Upload a recorded audio Blob to Cloudinary (free tier) and return its playback URL. */
export async function uploadSessionAudio(
  blob: Blob,
  module: string
): Promise<string> {
  const sessionId = getLocalSessionId();
  return uploadAudioToCloudinary(blob, `audio/${sessionId}`, `${module}-${Date.now()}`);
}

/** Save a completed practice session document to Firestore. */
export async function saveSession(
  session: Omit<PracticeSession, "id" | "sessionId" | "createdAt">
): Promise<string> {
  const doc = await addDoc(collection(db, COLLECTION), {
    ...session,
    sessionId: getLocalSessionId(),
    createdAt: Date.now(),
  });
  return doc.id;
}

/** List all sessions for this local student, newest first, across all modules. */
export async function listSessions(): Promise<PracticeSession[]> {
  const sessionId = getLocalSessionId();
  const q = query(
    collection(db, COLLECTION),
    where("sessionId", "==", sessionId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

/**
 * Admin-only: list EVERY student's sessions, newest first, regardless of
 * whose local sessionId created them. Used by the /admin page only — there
 * is no auth gate here (see README/Admin.tsx notes), so treat the URL itself
 * as the "key".
 */
export async function listAllSessions(): Promise<PracticeSession[]> {
  const q = query(collection(db, COLLECTION), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}
