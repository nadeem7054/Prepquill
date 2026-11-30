"use client";

import { getSupabaseBrowser, getSupabaseSession } from "./supabaseBrowser";
import type { UserProfile } from "./userProfile";
import type { SavedPracticeSession } from "./localPractice";

export type CloudProfile = UserProfile & {
  streak: number;
  xp: number;
  lastPracticeDate: string | null;
};

export type CloudChatMessage = {
  role: "assistant" | "user";
  content: string;
  turnIndex: number;
  createdAt: string;
  metadata: Record<string, unknown>;
};

export type CloudChat = {
  id: string;
  sessionId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: CloudChatMessage[];
};

async function getIdentity() {
  const supabase = getSupabaseBrowser();
  if (!supabase) return null;
  const session = await getSupabaseSession();
  if (!session) return null;
  return { supabase, userId: session.user.id };
}

export async function loadCloudProfile(): Promise<CloudProfile | null> {
  const identity = await getIdentity();
  if (!identity) return null;
  const { data, error } = await identity.supabase
    .from("profiles")
    .select("name,email,role,level,daily_goal_minutes,streak,xp,last_practice_date")
    .eq("user_id", identity.userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    name: data.name ?? "",
    email: data.email ?? "",
    role: data.role ?? "",
    level: data.level ?? "",
    dailyGoalMinutes: data.daily_goal_minutes ?? 20,
    streak: data.streak ?? 0,
    xp: data.xp ?? 0,
    lastPracticeDate: data.last_practice_date ?? null,
  };
}

export async function saveCloudProfile(profile: UserProfile): Promise<boolean> {
  const identity = await getIdentity();
  if (!identity) return false;
  const { error } = await identity.supabase.from("profiles").upsert(
    {
      user_id: identity.userId,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      level: profile.level,
      daily_goal_minutes: profile.dailyGoalMinutes,
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
  return true;
}

export async function loadCloudPreferences(): Promise<{
  learned: string[];
  bookmarks: string[];
} | null> {
  const identity = await getIdentity();
  if (!identity) return null;

  const [learnedResult, bookmarkResult] = await Promise.all([
    identity.supabase
      .from("learned_questions")
      .select("question_id")
      .eq("user_id", identity.userId),
    identity.supabase
      .from("bookmarked_questions")
      .select("question_id")
      .eq("user_id", identity.userId),
  ]);
  if (learnedResult.error) throw learnedResult.error;
  if (bookmarkResult.error) throw bookmarkResult.error;
  return {
    learned: learnedResult.data.map((item) => item.question_id),
    bookmarks: bookmarkResult.data.map((item) => item.question_id),
  };
}

export async function saveCloudPreference(
  kind: "learned" | "bookmarked",
  questionId: string,
  active: boolean
): Promise<boolean> {
  const identity = await getIdentity();
  if (!identity) return false;
  const table = kind === "learned" ? "learned_questions" : "bookmarked_questions";

  const { error } = active
    ? await identity.supabase.from(table).upsert(
        { user_id: identity.userId, question_id: questionId },
        { onConflict: "user_id,question_id" }
      )
    : await identity.supabase.from(table)
        .delete()
        .eq("user_id", identity.userId)
        .eq("question_id", questionId);
  if (error) throw error;
  return true;
}

export async function syncLocalPracticePreferences(): Promise<void> {
  const identity = await getIdentity();
  if (!identity) return;

  const bookmarkData = window.localStorage.getItem("bookmarked-questions");
  const bookmarkValues: unknown = bookmarkData ? JSON.parse(bookmarkData) : [];
  if (!Array.isArray(bookmarkValues)) throw new Error("Saved bookmarks are not a list");
  const bookmarks = bookmarkValues.filter((item): item is string => typeof item === "string");
  const learned: string[] = [];
  for (const key of Object.keys(window.localStorage).filter((item) => item.startsWith("learned:"))) {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) throw new Error("Saved preparation progress is not a list");
    learned.push(...saved.filter((item): item is string => typeof item === "string"));
  }

  const [learnedResult, bookmarkResult] = await Promise.all([
    learned.length
      ? identity.supabase.from("learned_questions").upsert(
          Array.from(new Set(learned)).map((question_id) => ({ user_id: identity.userId, question_id })),
          { onConflict: "user_id,question_id" }
        )
      : Promise.resolve({ error: null }),
    bookmarks.length
      ? identity.supabase.from("bookmarked_questions").upsert(
          Array.from(new Set(bookmarks)).map((question_id) => ({ user_id: identity.userId, question_id })),
          { onConflict: "user_id,question_id" }
        )
      : Promise.resolve({ error: null }),
  ]);
  if (learnedResult.error) throw learnedResult.error;
  if (bookmarkResult.error) throw bookmarkResult.error;
}

export async function loadDueCloudReviews(): Promise<string[] | null> {
  const identity = await getIdentity();
  if (!identity) return null;
  const [answerResult, bookmarkResult] = await Promise.all([
    identity.supabase
      .from("answers")
      .select("question,score,created_at")
      .eq("user_id", identity.userId)
      .order("created_at", { ascending: false })
      .limit(2000),
    identity.supabase
      .from("bookmarked_questions")
      .select("question_id,created_at")
      .eq("user_id", identity.userId),
  ]);
  if (answerResult.error) throw answerResult.error;
  if (bookmarkResult.error) throw bookmarkResult.error;

  const historyByQuestion = new Map<string, Array<{ score: number; created_at: string }>>();
  for (const answer of answerResult.data) {
    const history = historyByQuestion.get(answer.question) ?? [];
    history.push({ score: answer.score, created_at: answer.created_at });
    historyByQuestion.set(answer.question, history);
  }
  const bookmarks = new Map(
    bookmarkResult.data.map((item) => [item.question_id, new Date(item.created_at).getTime()])
  );
  const questions = Array.from(new Set(
    Array.from(historyByQuestion.keys()).concat(Array.from(bookmarks.keys()))
  ));
  const now = Date.now();
  const due: Array<{ question: string; dueAt: number }> = [];
  for (const question of questions) {
    const history = historyByQuestion.get(question) ?? [];
    const bookmarkAt = bookmarks.get(question);
    const relevantHistory = bookmarkAt === undefined
      ? history
      : history.filter((item) => new Date(item.created_at).getTime() >= bookmarkAt);
    const hasLowScore = relevantHistory.some((item) => item.score < 6);
    const bookmarked = bookmarkAt !== undefined;
    const latest = relevantHistory[0];
    if (!bookmarked && (!hasLowScore || (latest?.score >= 6 && relevantHistory.length >= 4))) continue;

    const latestAt = latest ? new Date(latest.created_at).getTime() : 0;
    const anchor = Math.max(bookmarkAt ?? 0, latestAt);
    const step = bookmarked
      ? Math.min(relevantHistory.length, 2)
      : Math.min(Math.max(relevantHistory.length - 1, 0), 2);
    const dueAt = anchor + [1, 3, 7][step] * 24 * 60 * 60 * 1000;
    if (dueAt <= now) due.push({ question, dueAt });
  }
  return due.sort((left, right) => left.dueAt - right.dueAt)
    .slice(0, 10)
    .map((item) => item.question);
}

export async function createCloudSession(role: string, level: string): Promise<string | null> {
  const identity = await getIdentity();
  if (!identity) return null;
  const { data, error } = await identity.supabase
    .from("sessions")
    .insert({
      user_id: identity.userId,
      role,
      level,
      status: "in_progress",
      current_index: 0,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function saveCloudInterviewRequest(
  url: string,
  payload: unknown
): Promise<boolean> {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Invalid interview save payload");
  }
  const body = payload as Record<string, unknown>;
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!sessionId || sessionId.startsWith("local-")) return false;
  const identity = await getIdentity();
  if (!identity) return false;

  if (url === "/api/answer") {
    const turnIndex = typeof body.turnIndex === "number" && Number.isInteger(body.turnIndex)
      ? body.turnIndex
      : -1;
    if (
      typeof body.question !== "string" ||
      typeof body.answer !== "string" ||
      typeof body.score !== "number" ||
      turnIndex < 0
    ) {
      throw new Error("Invalid answer save payload");
    }
    const { error } = await identity.supabase.from("answers").upsert(
      {
        session_id: sessionId,
        user_id: identity.userId,
        question: body.question,
        user_answer: body.answer,
        score: body.score,
        feedback: body.feedback ?? {},
        topic: typeof body.topic === "string" ? body.topic : null,
      },
      { onConflict: "session_id,question" }
    );
    if (error) throw error;

    const { data: chat, error: chatError } = await identity.supabase
      .from("chats")
      .select("id")
      .eq("session_id", sessionId)
      .eq("user_id", identity.userId)
      .maybeSingle();
    if (chatError) throw chatError;
    if (!chat) throw new Error("Conversation record is missing; apply the latest database schema.");

    const { error: messageError } = await identity.supabase.from("messages").upsert(
      [
        {
          chat_id: chat.id,
          user_id: identity.userId,
          role: "assistant",
          content: body.question,
          turn_index: turnIndex,
          metadata: { topic: typeof body.topic === "string" ? body.topic : null },
        },
        {
          chat_id: chat.id,
          user_id: identity.userId,
          role: "user",
          content: body.answer,
          turn_index: turnIndex,
          metadata: { score: body.score, feedback: body.feedback ?? {} },
        },
      ],
      { onConflict: "chat_id,turn_index,role" }
    );
    if (messageError) throw messageError;
    return true;
  }

  if (url === "/api/session-progress") {
    if (typeof body.currentIndex !== "number") throw new Error("Invalid session progress payload");
    const { data, error } = await identity.supabase
      .from("sessions")
      .update({ current_index: body.currentIndex, status: "in_progress" })
      .eq("id", sessionId)
      .eq("user_id", identity.userId)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Interview session was not found");
    return true;
  }

  if (url === "/api/session-complete") {
    if (
      typeof body.currentIndex !== "number" ||
      typeof body.finalScore !== "number" ||
      typeof body.durationSec !== "number"
    ) {
      throw new Error("Invalid session completion payload");
    }
    const { data: session, error: sessionError } = await identity.supabase
      .from("sessions")
      .update({
        status: "completed",
        current_index: body.currentIndex,
        final_score: body.finalScore,
        duration_sec: body.durationSec,
      })
      .eq("id", sessionId)
      .eq("user_id", identity.userId)
      .select("id")
      .maybeSingle();
    if (sessionError) throw sessionError;
    if (!session) throw new Error("Interview session was not found");

    const { error: streakError } = await identity.supabase.rpc("update_streak_and_xp", {
      p_user_id: identity.userId,
      p_xp_gain: typeof body.xpGain === "number" ? body.xpGain : 100,
      p_session_id: sessionId,
    });
    if (streakError) throw streakError;
    return true;
  }

  throw new Error(`Unsupported interview save endpoint: ${url}`);
}

export async function loadCloudPracticeSessions() {
  const identity = await getIdentity();
  if (!identity) return null;
  const { data: sessions, error } = await identity.supabase
    .from("sessions")
    .select("id,role,level,current_index,final_score,duration_sec,updated_at")
    .eq("user_id", identity.userId)
    .eq("status", "completed")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  if (!sessions.length) return [];

  const { data: answers, error: answersError } = await identity.supabase
    .from("answers")
    .select("session_id,question,user_answer,score,feedback,topic")
    .eq("user_id", identity.userId)
    .in("session_id", sessions.map((session) => session.id));
  if (answersError) throw answersError;

  return sessions.map((session) => ({
    ...session,
    answers: answers
      .filter((answer) => answer.session_id === session.id)
      .map((answer) => ({
        question: answer.question,
        answer: answer.user_answer,
        score: answer.score,
        category: answer.topic ?? "Role specific",
        missing: Array.isArray(answer.feedback?.missing)
          ? answer.feedback.missing.filter((item: unknown): item is string => typeof item === "string")
          : [],
      })),
  }));
}

export async function loadCloudChats(limit = 20): Promise<CloudChat[] | null> {
  const identity = await getIdentity();
  if (!identity) return null;

  const { data: chats, error: chatsError } = await identity.supabase
    .from("chats")
    .select("id,session_id,title,created_at,updated_at")
    .eq("user_id", identity.userId)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (chatsError) throw chatsError;
  if (!chats.length) return [];

  const { data: messages, error: messagesError } = await identity.supabase
    .from("messages")
    .select("chat_id,role,content,turn_index,created_at,metadata")
    .eq("user_id", identity.userId)
    .in("chat_id", chats.map((chat) => chat.id))
    .order("turn_index", { ascending: true })
    .order("role", { ascending: true });
  if (messagesError) throw messagesError;

  return chats.map((chat) => ({
    id: chat.id,
    sessionId: chat.session_id,
    title: chat.title,
    createdAt: chat.created_at,
    updatedAt: chat.updated_at,
    messages: messages
      .filter((message) => message.chat_id === chat.id)
      .map((message) => ({
        role: message.role as CloudChatMessage["role"],
        content: message.content,
        turnIndex: message.turn_index,
        createdAt: message.created_at,
        metadata: message.metadata ?? {},
      })),
  }));
}

export async function syncLocalPracticeSessions(
  records: SavedPracticeSession[]
): Promise<number> {
  const identity = await getIdentity();
  if (!identity || !records.length) return 0;

  const mappingKey = `prepquill-cloud-session-map:${identity.userId}`;
  const savedMapping = window.localStorage.getItem(mappingKey);
  const mapping: Record<string, string> = savedMapping ? JSON.parse(savedMapping) : {};
  const { data: existingSessions, error: existingSessionsError } = await identity.supabase
    .from("sessions")
    .select("id")
    .eq("user_id", identity.userId)
    .limit(1000);
  if (existingSessionsError) throw existingSessionsError;
  const existingIds = new Set(existingSessions.map((session) => session.id));
  let synced = 0;

  for (const record of records) {
    let cloudId = mapping[record.id] ??
      (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(record.id)
        ? record.id
        : "");
    if (!cloudId) {
      cloudId = crypto.randomUUID();
      mapping[record.id] = cloudId;
      window.localStorage.setItem(mappingKey, JSON.stringify(mapping));
    }

    if (!existingIds.has(cloudId)) {
      const { error: sessionError } = await identity.supabase.from("sessions").insert({
        id: cloudId,
        user_id: identity.userId,
        role: record.role,
        level: record.level,
        status: "completed",
        current_index: record.questionCount,
        final_score: record.score,
        duration_sec: record.durationSec ?? 0,
        xp_awarded: true,
        created_at: record.completedAt,
        updated_at: record.completedAt,
      });
      if (sessionError) throw sessionError;
      existingIds.add(cloudId);
    }

    const { error: chatError } = await identity.supabase.from("chats").upsert(
      {
        id: cloudId,
        session_id: cloudId,
        user_id: identity.userId,
        title: `${record.role} · ${record.level}`.trim(),
        created_at: record.completedAt,
        updated_at: record.completedAt,
      },
      { onConflict: "session_id" }
    );
    if (chatError) throw chatError;

    if (record.turns.length) {
      const { error: answerError } = await identity.supabase.from("answers").upsert(
        record.turns.map((turn) => ({
          session_id: cloudId,
          user_id: identity.userId,
          question: turn.question,
          user_answer: turn.answer,
          score: turn.score,
          feedback: { score: turn.score, missing: turn.missing ?? [] },
          topic: turn.category ?? null,
          created_at: record.completedAt,
        })),
        { onConflict: "session_id,question" }
      );
      if (answerError) throw answerError;

      const { error: messagesError } = await identity.supabase.from("messages").upsert(
        record.turns.flatMap((turn, turnIndex) => [
          {
            chat_id: cloudId,
            user_id: identity.userId,
            role: "assistant",
            content: turn.question,
            turn_index: turnIndex,
            metadata: { topic: turn.category ?? null },
            created_at: record.completedAt,
          },
          {
            chat_id: cloudId,
            user_id: identity.userId,
            role: "user",
            content: turn.answer,
            turn_index: turnIndex,
            metadata: { score: turn.score, missing: turn.missing ?? [] },
            created_at: record.completedAt,
          },
        ]),
        { onConflict: "chat_id,turn_index,role" }
      );
      if (messagesError) throw messagesError;
    }
    synced += 1;
  }

  const { data: cloudProfile, error: profileError } = await identity.supabase
    .from("profiles")
    .select("xp")
    .eq("user_id", identity.userId)
    .maybeSingle();
  if (profileError) throw profileError;
  if ((cloudProfile?.xp ?? 0) === 0) {
    const savedHistory: unknown = JSON.parse(window.localStorage.getItem("interview-history") ?? "[]");
    if (!Array.isArray(savedHistory)) throw new Error("Saved score history is not a list");
    const savedStreak = Number(window.localStorage.getItem("interview-streak") ?? 0);
    const lastPracticeDate = window.localStorage.getItem("interview-last-practice-date");
    const { error: progressError } = await identity.supabase
      .from("profiles")
      .update({
        xp: savedHistory.length * 100,
        streak: Number.isFinite(savedStreak) ? Math.max(0, savedStreak) : 0,
        last_practice_date: lastPracticeDate && /^\d{4}-\d{2}-\d{2}$/.test(lastPracticeDate)
          ? lastPracticeDate
          : null,
      })
      .eq("user_id", identity.userId);
    if (progressError) throw progressError;
  }
  return synced;
}
