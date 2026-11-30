"use client";

import { getSupabaseAuthHeaders } from "./supabaseBrowser";
import { localMode } from "./localMode";
import { saveCloudInterviewRequest } from "./supabasePersistence";

export type QueuedWrite = {
  id: string;
  url: string;
  body: unknown;
  createdAt: number;
};

const QUEUE_KEY = "supabase-offline-queue";

export function queueWrite(url: string, body: unknown) {
  const writes = getQueuedWrites();
  writes.push({
    id: crypto.randomUUID(),
    url,
    body,
    createdAt: Date.now(),
  });
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(writes));
}

export function getQueuedWrites(): QueuedWrite[] {
  try {
    return JSON.parse(window.localStorage.getItem(QUEUE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export async function flushOfflineQueue(): Promise<number> {
  if (!navigator.onLine) return 0;
  const writes = getQueuedWrites();
  if (!writes.length) return 0;

  const remaining: QueuedWrite[] = [];
  for (const write of writes) {
    try {
      if (localMode) {
        if (await saveCloudInterviewRequest(write.url, write.body)) continue;
        remaining.push(write);
        continue;
      }
      const authHeaders = await getSupabaseAuthHeaders();
      const response = await fetch(write.url, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(write.body),
      });
      if (!response.ok) {
        remaining.push(write);
      } else {
        const result = await response.json();
        if (result.saved === false) remaining.push(write);
      }
    } catch {
      remaining.push(write);
    }
  }
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return writes.length - remaining.length;
}
