"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  getSupabaseAuthHeaders,
  getSupabaseBrowser,
  getSupabaseSession,
  hasSupabaseConfig,
} from "../../lib/supabaseBrowser";
import { useInterview } from "../../lib/InterviewContext";
import { localMode } from "../../lib/localMode";
import { readLocalSessionRecords, SavedPracticeSession } from "../../lib/localPractice";
import {
  loadCloudPracticeSessions,
  loadCloudChats,
  loadCloudProfile,
  saveCloudProfile,
  CloudChat,
} from "../../lib/supabasePersistence";
import { setSaveStatus } from "../../lib/saveIndicator";
import {
  EMPTY_USER_PROFILE,
  PROFILE_LEVELS,
  PROFILE_ROLES,
  readUserProfile,
  UserProfile,
  writeUserProfile,
} from "../../lib/userProfile";

const SKILL_AREAS = ["Communication", "Role skills", "System thinking"] as const;
const DAILY_REMINDER_ID = 42118;

function minutesPractisedToday(records: SavedPracticeSession[]): number {
  const today = new Date();
  const seconds = records.reduce((total, record) => {
    const completedAt = new Date(record.completedAt);
    if (
      Number.isNaN(completedAt.getTime()) ||
      completedAt.getFullYear() !== today.getFullYear() ||
      completedAt.getMonth() !== today.getMonth() ||
      completedAt.getDate() !== today.getDate()
    ) {
      return total;
    }
    return total + (Number.isFinite(record.durationSec) ? Math.max(0, record.durationSec ?? 0) : 0);
  }, 0);
  return Math.floor(seconds / 60);
}

function getSkillCoverage(records: SavedPracticeSession[]) {
  const totals = Object.fromEntries(
    SKILL_AREAS.map((area) => [area, { earned: 0, missing: 0 }])
  ) as Record<(typeof SKILL_AREAS)[number], { earned: number; missing: number }>;

  for (const record of records) {
    for (const turn of record.turns) {
      if (!Array.isArray(turn.missing)) continue;
      const category = (turn.category ?? "").toLowerCase();
      const area = category.includes("behavioral") ||
        category.includes("experience") ||
        category.includes("communication")
        ? "Communication"
        : category.includes("system")
          ? "System thinking"
          : "Role skills";
      totals[area].earned += Number.isFinite(turn.score)
        ? Math.max(0, Math.min(10, turn.score))
        : 0;
      totals[area].missing += turn.missing.length;
    }
  }

  return SKILL_AREAS.map((area) => {
    const { earned, missing } = totals[area];
    const total = earned + missing;
    return { area, percentage: total ? Math.round((earned / total) * 100) : null };
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const store = useInterview();
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [records, setRecords] = useState<SavedPracticeSession[]>([]);
  const [chats, setChats] = useState<CloudChat[]>([]);
  const [unfinished, setUnfinished] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [profileMessage, setProfileMessage] = useState("");
  const [cloudMessage, setCloudMessage] = useState("Checking Supabase connection...");
  const [practiceMinutes, setPracticeMinutes] = useState(0);
  const [xp, setXp] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("18:00");
  const [reminderMessage, setReminderMessage] = useState("");
  const profileDirty = useRef(false);

  useEffect(() => {
    if (!store.hydrated) return;
    const refresh = async () => {
      const localStreak = Number(window.localStorage.getItem("interview-streak") ?? 0);
      setStreak(Number.isFinite(localStreak) ? Math.max(0, localStreak) : 0);
      const savedProfile = readUserProfile();
      try {
        const savedReminder = JSON.parse(
          window.localStorage.getItem("prepquill-daily-reminder") ?? "{}"
        );
        setReminderEnabled(savedReminder.enabled === true);
        if (typeof savedReminder.time === "string" && /^\d{2}:\d{2}$/.test(savedReminder.time)) {
          setReminderTime(savedReminder.time);
        }
      } catch (error) {
        console.error("Could not load daily reminder settings:", error);
      }
      if (!profileDirty.current) {
        setProfile({
          ...savedProfile,
          role: savedProfile.role || store.role,
          level: savedProfile.level || store.level,
        });
      }
      const localRecords = readLocalSessionRecords();
      setRecords(localRecords);
      setPracticeMinutes(minutesPractisedToday(localRecords));
      try {
        const savedHistory = JSON.parse(window.localStorage.getItem("interview-history") ?? "[]");
        if (!Array.isArray(savedHistory)) throw new Error("Saved score history is not a list");
        setHistory(savedHistory);
        setXp(savedHistory.length * 100);
        setUnfinished(Boolean(window.localStorage.getItem("unfinished-interview")));
      } catch (error) {
        console.error("Could not load dashboard progress:", error);
      }

      try {
        const [cloudProfile, cloudSessions] = await Promise.all([
          loadCloudProfile(),
          loadCloudPracticeSessions(),
        ]);
        let chatSyncError = "";
        try {
          setChats((await loadCloudChats()) ?? []);
        } catch (error) {
          console.error("Could not load saved conversations:", error);
          chatSyncError = error instanceof Error ? error.message : "check the database setup.";
        }
        const accountSession = await getSupabaseSession();
        if (!hasSupabaseConfig()) {
          setCloudMessage("Supabase is not configured. Add the project URL and anon key to .env.local.");
        } else if (!accountSession) {
          setCloudMessage("You’re practicing as a guest. Sign in to sync your data; practice history stays on this device.");
        } else if (cloudSessions === null) {
          setCloudMessage("Could not load cloud practice history for this account.");
        } else if (chatSyncError) {
          setCloudMessage(`Conversation history is unavailable: ${chatSyncError}`);
        } else {
          setCloudMessage(
            `Synced with your Prepquill account${accountSession?.user.email ? ` (${accountSession.user.email})` : ""}.`
          );
        }
        if (cloudProfile) {
          setStreak(cloudProfile.streak);
          setXp(cloudProfile.xp);
          window.localStorage.setItem("interview-streak", String(cloudProfile.streak));
          if (!profileDirty.current) {
            const syncedProfile = {
              name: savedProfile.name || cloudProfile.name,
              email: savedProfile.email || cloudProfile.email,
              role: savedProfile.role || cloudProfile.role || store.role,
              level: savedProfile.level || cloudProfile.level || store.level,
              dailyGoalMinutes: cloudProfile.dailyGoalMinutes,
            };
            writeUserProfile(syncedProfile);
            setProfile(syncedProfile);
            if (
              syncedProfile.name !== cloudProfile.name ||
              syncedProfile.email !== cloudProfile.email ||
              syncedProfile.role !== cloudProfile.role ||
              syncedProfile.level !== cloudProfile.level ||
              syncedProfile.dailyGoalMinutes !== cloudProfile.dailyGoalMinutes
            ) {
              const profileSaved = await saveCloudProfile(syncedProfile);
              setSaveStatus(profileSaved ? "saved" : "offline");
            }
          }
        } else if (!profileDirty.current) {
          const localProfile = {
            ...savedProfile,
            role: savedProfile.role || store.role,
            level: savedProfile.level || store.level,
          };
          if (localProfile.name || localProfile.email || localProfile.role || localProfile.level) {
            writeUserProfile(localProfile);
            setProfile(localProfile);
            const profileSaved = await saveCloudProfile(localProfile);
            setSaveStatus(profileSaved ? "saved" : "offline");
          }
        }
        if (cloudSessions?.length) {
          const syncedRecords: SavedPracticeSession[] = cloudSessions.map((session) => ({
            id: session.id,
            role: session.role ?? "",
            level: session.level ?? "",
            score: session.final_score ?? 0,
            questionCount: session.current_index ?? 0,
            completedAt: session.updated_at,
            durationSec: session.duration_sec ?? 0,
            turns: session.answers,
          }));
          setRecords(syncedRecords);
          setHistory(syncedRecords.map((record) => record.score));
          setPracticeMinutes(minutesPractisedToday(syncedRecords));
        }
      } catch (error) {
        console.error("Could not load Supabase dashboard data:", error);
        setCloudMessage(
          `Supabase sync unavailable: ${error instanceof Error ? error.message : "check the database setup."}`
        );
        setSaveStatus("offline");
      }

      if (!localMode) {
        try {
          const authHeaders = await getSupabaseAuthHeaders();
          const response = await fetch("/api/resume", { headers: authHeaders });
          if (!response.ok) return;
          const data = await response.json();
          if (data.session) {
            store.setSessionId(data.session.id);
            store.setRole(data.session.role ?? "");
            store.setLevel(data.session.level ?? "");
            store.setTurns((data.session.answers ?? []).map((answer: any) => ({
              question: answer.question,
              answer: answer.user_answer,
              feedback: answer.feedback,
            })));
            setUnfinished(true);
          }
        } catch (error) {
          console.error("Dashboard refresh error:", error instanceof Error ? error.message : error);
        }
      }
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [store.hydrated, store.role, store.level]);

  useEffect(() => {
    if (!store.hydrated) return;
    const supabase = getSupabaseBrowser();
    if (!supabase) return;

    let active = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let refreshTimer: number | null = null;
    const refreshChats = async () => {
      try {
        const cloudChats = await loadCloudChats();
        if (active && cloudChats) setChats(cloudChats);
      } catch (error) {
        console.error("Could not refresh conversations after a sync event:", error);
        if (active) {
          setCloudMessage(
            `Conversation sync unavailable: ${error instanceof Error ? error.message : "check the database setup."}`
          );
        }
      }
    };
    const scheduleRefresh = () => {
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        void refreshChats();
      }, 120);
    };

    getSupabaseSession().then((session) => {
      if (!active || !session || session.user.is_anonymous) return;
      const filter = `user_id=eq.${session.user.id}`;
      channel = supabase
        .channel(`prepquill-chats-${session.user.id}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "chats",
          filter,
        }, scheduleRefresh)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "messages",
          filter,
        }, scheduleRefresh)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "sessions",
          filter,
        }, scheduleRefresh)
        .subscribe((status) => {
          if (status === "SUBSCRIBED") scheduleRefresh();
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error(`Supabase conversation Realtime status: ${status}`);
          }
        });
      void refreshChats();
    }).catch((error) => {
      console.error("Could not start conversation Realtime sync:", error);
    });

    window.addEventListener("online", scheduleRefresh);
    return () => {
      active = false;
      window.removeEventListener("online", scheduleRefresh);
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [store.hydrated]);

  function updateProfile(field: Exclude<keyof UserProfile, "dailyGoalMinutes">, value: string): void;
  function updateProfile(field: "dailyGoalMinutes", value: number): void;
  function updateProfile(
    field: keyof UserProfile,
    value: string | number
  ) {
    profileDirty.current = true;
    setProfile((current) => field === "dailyGoalMinutes"
      ? { ...current, dailyGoalMinutes: Number(value) }
      : { ...current, [field]: String(value) });
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const savedProfile = {
      name: profile.name.trim(),
      email: profile.email.trim(),
      role: profile.role.trim(),
      level: profile.level,
      dailyGoalMinutes: Math.min(240, Math.max(1, Math.round(profile.dailyGoalMinutes))),
    };
    try {
      writeUserProfile(savedProfile);
      profileDirty.current = true;
      setProfile(savedProfile);
      store.setRole(savedProfile.role);
      store.setLevel(savedProfile.level);
      setSaveStatus("saving");
      const cloudSaved = await saveCloudProfile(savedProfile);
      profileDirty.current = false;
      setSaveStatus(cloudSaved ? "saved" : "offline");
      setProfileMessage(cloudSaved
        ? "Saved on this device and synced to Supabase."
        : "Saved on this device.");
    } catch (error) {
      console.error("Could not save your profile:", error);
      profileDirty.current = false;
      setSaveStatus("offline");
      setProfileMessage("Could not save your profile. Please try again.");
    }
  }

  async function saveReminder() {
    try {
      if (!Capacitor.isNativePlatform()) {
        setReminderMessage("Daily local notifications are available in the Android app.");
        return;
      }
      if (!reminderEnabled) {
        await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
        window.localStorage.setItem(
          "prepquill-daily-reminder",
          JSON.stringify({ enabled: false, time: reminderTime })
        );
        setReminderMessage("Daily reminder disabled.");
        return;
      }

      const permission = await LocalNotifications.requestPermissions();
      if (permission.display !== "granted") {
        setReminderEnabled(false);
        setReminderMessage("Notification permission was not granted.");
        return;
      }
      const [hour, minute] = reminderTime.split(":").map(Number);
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
      await LocalNotifications.schedule({
        notifications: [{
          id: DAILY_REMINDER_ID,
          title: "Time for interview practice",
          body: "A few minutes of practice keeps your streak going.",
          schedule: { on: { hour, minute }, allowWhileIdle: true },
        }],
      });
      window.localStorage.setItem(
        "prepquill-daily-reminder",
        JSON.stringify({ enabled: true, time: reminderTime })
      );
      setReminderMessage(`Daily reminder set for ${reminderTime}.`);
    } catch (error) {
      console.error("Could not schedule daily practice reminder:", error);
      setReminderMessage("Could not schedule the reminder. Check notification permissions.");
    }
  }

  const level = Math.floor(xp / 500) + 1;
  const strongAnswers = records.reduce(
    (count, record) => count + record.turns.filter((turn) => turn.score >= 8).length,
    0
  );
  const badges = [
    streak >= 7 ? "7-day streak" : "",
    strongAnswers >= 10 ? "10 answers over 8/10" : "",
    records.length >= 10 ? "10 practice sessions" : "",
  ].filter(Boolean);

  return (
    <div className="inner-page">
      <section className="content-card dashboard-card">
        <div className="section-heading">
          <span className="section-kicker">Your progress</span>
          <h1>Practice dashboard</h1>
          <p>Build consistency, review weak areas, and resume your practice.</p>
        </div>
        <section className="profile-section" aria-labelledby="profile-heading">
          <div>
            <h2 id="profile-heading">{profile.name ? `Welcome, ${profile.name}` : "Your details"}</h2>
            <p>Save your details once so your role and experience are ready next time.</p>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>
              Name
              <input
                className="text-field"
                value={profile.name}
                onChange={(event) => updateProfile("name", event.target.value)}
                autoComplete="name"
                required
              />
            </label>
            <label>
              Email (optional)
              <input
                className="text-field"
                type="email"
                value={profile.email}
                onChange={(event) => updateProfile("email", event.target.value)}
                autoComplete="email"
              />
            </label>
            <label>
              Target role
              <input
                className="text-field"
                list="profile-role-suggestions"
                value={profile.role}
                onChange={(event) => updateProfile("role", event.target.value)}
                required
              />
              <datalist id="profile-role-suggestions">
                {PROFILE_ROLES.map((role) => <option key={role} value={role} />)}
              </datalist>
            </label>
            <label>
              Experience level
              <select
                className="text-field"
                value={profile.level}
                onChange={(event) => updateProfile("level", event.target.value)}
                required
              >
                <option value="">Choose experience</option>
                {PROFILE_LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
            <label>
              Daily practice goal (minutes)
              <input
                className="text-field"
                type="number"
                min={1}
                max={240}
                step={1}
                value={profile.dailyGoalMinutes}
                onChange={(event) => updateProfile("dailyGoalMinutes", Number(event.target.value))}
                required
              />
            </label>
            <button type="submit" className="primary-button">Save my details</button>
            {profileMessage && <p className="profile-message" role="status">{profileMessage}</p>}
          </form>
          <p className="profile-storage-note" role="status">
            {cloudMessage}
            {cloudMessage.startsWith("Synced with") && " Your practice history is linked to your account."}
          </p>
        </section>

        <div className="dashboard-stats">
          <article><span>🔥</span><div><small>Streak</small><strong>{streak} days</strong></div></article>
          <article><span>🎯</span><div><small>Practised today / daily goal</small><strong>{practiceMinutes} / {profile.dailyGoalMinutes} min</strong></div></article>
          <article><span>⚡</span><div><small>XP · Level</small><strong>{xp} · {level}</strong></div></article>
        </div>
        <div className="saved-list">
          <h2>Achievements · Level {level}</h2>
          {badges.length ? (
            <div className="badge-list">{badges.map((badge) => <span className="achievement-badge" key={badge}>🏅 {badge}</span>)}</div>
          ) : (
            <div className="empty-state">Keep practising to unlock your first badge.</div>
          )}
        </div>
        <section className="saved-list reminder-settings" aria-labelledby="reminder-heading">
          <h2 id="reminder-heading">Daily practice reminder</h2>
          <p>Schedule a local notification on your Android device. It works offline and does not send your data to a push service.</p>
          <div className="reminder-controls">
            <label>
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(event) => setReminderEnabled(event.target.checked)}
              />
              Remind me every day
            </label>
            <input
              className="text-field"
              type="time"
              value={reminderTime}
              onChange={(event) => setReminderTime(event.target.value)}
              aria-label="Daily reminder time"
            />
            <button type="button" className="secondary-button" onClick={saveReminder}>
              Save reminder
            </button>
          </div>
          {reminderMessage && <p role="status">{reminderMessage}</p>}
        </section>
        <div className="chart-grid">
          <article className="chart-card">
            <h2>Score history</h2>
            <div className="line-bars">
              {(history.length ? history : [0]).slice(0, 8).reverse().map((score, index) => (
                <span key={index}><i style={{ height: `${Math.max(8, score)}%` }} /><small>{score}</small></span>
              ))}
            </div>
          </article>
          <article className="chart-card">
            <h2>Focus areas</h2>
            <p>Coverage is based on answer scores and identified missing points by question category.</p>
            {getSkillCoverage(records).map(({ area, percentage }) => (
              <div className="weak-bar" key={area}>
                <span>{area}{percentage === null ? " (—)" : ` (${percentage}%)`}</span>
                <i><b style={{ width: `${percentage ?? 0}%` }} /></i>
              </div>
            ))}
          </article>
        </div>
        <div className="saved-list">
          <h2>Recent practice</h2>
          {records.length ? records.slice(0, 5).map((record) => (
            <article className="saved-row" key={record.id}>
              <span>
                <strong>{record.role} · {record.level}</strong>
                <small>{new Date(record.completedAt).toLocaleDateString()} · {record.questionCount} questions</small>
              </span>
              <strong>{record.score}%</strong>
            </article>
          )) : (
            <div className="empty-state">Completed practice sessions will appear here.</div>
          )}
        </div>
        <div className="saved-list">
          <h2>Recent conversations</h2>
          {chats.length ? chats.slice(0, 5).map((chat) => (
            <details className="saved-row conversation-entry" key={chat.id}>
              <summary>
                <span>
                  <strong>{chat.title}</strong>
                  <small>
                    {new Date(chat.updatedAt).toLocaleDateString()} · {chat.messages.filter((message) => message.role === "user").length} answers
                  </small>
                </span>
                <span aria-hidden="true">⌄</span>
              </summary>
              <ol className="conversation-messages">
                {chat.messages.map((message, index) => (
                  <li key={`${chat.id}-${message.turnIndex}-${message.role}-${index}`}>
                    <strong>{message.role === "assistant" ? "Interviewer" : "You"}:</strong> {message.content}
                  </li>
                ))}
              </ol>
            </details>
          )) : (
            <div className="empty-state">Your saved interview conversations will appear here.</div>
          )}
        </div>
        <div className="saved-list">
          <h2>Saved and unfinished</h2>
          {unfinished ? (
            <div className="saved-row">
              <span><strong>Unfinished interview</strong><small>Saved on this device</small></span>
              <button type="button" className="primary-button" onClick={() => router.push("/interview")}>Resume</button>
            </div>
          ) : (
            <div className="empty-state">No unfinished session. Start a practice interview to continue later.</div>
          )}
        </div>
      </section>
    </div>
  );
}
