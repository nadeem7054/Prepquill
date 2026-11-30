"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import FloatingBackground from "../components/FloatingBackground";
import Sticker from "../components/Sticker";
import { useInterview } from "../lib/InterviewContext";
import { buildPrepQuestions } from "../lib/prepQuestions";
import { loadCloudProfile } from "../lib/supabasePersistence";
import { readUserProfile } from "../lib/userProfile";

export default function Home() {
  const store = useInterview();
  const [streak, setStreak] = useState(0);
  const [sessions, setSessions] = useState<number[]>([]);
  const [preparation, setPreparation] = useState(0);
  const [subtitle, setSubtitle] = useState("");
  const [unfinished, setUnfinished] = useState(false);

  useEffect(() => {
    const savedStreak = Number(window.localStorage.getItem("interview-streak") ?? 0);
    setStreak(Number.isFinite(savedStreak) ? Math.max(0, savedStreak) : 0);
    loadCloudProfile().then((profile) => {
      if (!profile) return;
      setStreak(profile.streak);
      window.localStorage.setItem("interview-streak", String(profile.streak));
    }).catch((error) => {
      console.error("Could not load cloud streak:", error);
    });
    setUnfinished(Boolean(window.localStorage.getItem("unfinished-interview")));
    try {
      const savedSessions: unknown = JSON.parse(window.localStorage.getItem("interview-history") ?? "[]");
      if (!Array.isArray(savedSessions)) throw new Error("Saved score history is not a list");
      setSessions(savedSessions.filter((score): score is number => typeof score === "number" && Number.isFinite(score)));
    } catch (error) {
      console.error("Could not load home practice history:", error);
      setSessions([]);
    }
    const profile = readUserProfile();
    const role = store.role || profile.role || "Frontend Developer";
    const level = store.level || profile.level || "Fresher";
    const questionCount = buildPrepQuestions(role, level).length;
    try {
      const savedLearned: unknown = JSON.parse(window.localStorage.getItem(`learned:${role}:${level}`) ?? "[]");
      const learnedCount = Array.isArray(savedLearned)
        ? new Set(savedLearned.filter((index): index is number =>
            typeof index === "number" && Number.isInteger(index) && index >= 0 && index < questionCount
          )).size
        : 0;
      setPreparation(questionCount ? Math.round((learnedCount / questionCount) * 100) : 0);
    } catch (error) {
      console.error("Could not load study progress:", error);
      setPreparation(0);
    }
  }, [store.role, store.level]);

  useEffect(() => {
    const text = "Practice for Frontend / Backend / Data / AI/ML / DSA & Core CS interviews";
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setSubtitle(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, 38);
    return () => window.clearInterval(timer);
  }, []);

  function burstConfetti(event: React.MouseEvent<HTMLAnchorElement>) {
    const target = event.currentTarget;
    for (let i = 0; i < 12; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.setProperty("--x", `${(i - 6) * 18}px`);
      piece.style.setProperty("--r", `${(i % 2 ? 1 : -1) * (90 + i * 18)}deg`);
      target.appendChild(piece);
      window.setTimeout(() => piece.remove(), 700);
    }
  }

  return (
    <div className="landing-page">
      <FloatingBackground />
      <Sticker emoji="💻" className="sticker-one" />
      <Sticker emoji="🎯" className="sticker-two" />
      <Sticker emoji="⚡" className="sticker-three" />
      <Sticker emoji="🚀" className="sticker-four" />
      <Sticker emoji="🔥" className="sticker-five" />
      <Sticker emoji="⭐" className="sticker-six" />

      <section className="hero-card">
        <div className="hero-copy">
          <div className="eyebrow"><span>Prepquill · AI-powered practice</span></div>
          <h1>Crack your next <span className="gradient-word">interview</span></h1>
          <p className="typing-subtitle">{subtitle}<span className="typing-cursor">|</span></p>
          <p className="hero-description">
            Prepare smarter with role-specific questions, track your progress, and build confidence for your next interview.
          </p>
          <div className="hero-actions">
            <Link href="/setup?mode=test" onClick={burstConfetti} className="primary-cta">
              Test my knowledge <span aria-hidden="true">→</span>
            </Link>
            <Link href="/setup?mode=prepare" className="secondary-cta">
              Prepare with questions <span aria-hidden="true">→</span>
            </Link>
            {unfinished && (
              <Link href="/interview" className="secondary-cta continue-cta">
                Continue where you left off
              </Link>
            )}
          </div>
        </div>
        <div className="hero-mascot" aria-hidden="true">
          <div className="mascot-speech">You got this! 🚀</div>
          <div className="robot">
            <span className="robot-ear left" />
            <span className="robot-ear right" />
            <div className="robot-head">
              <span className="robot-eye left" />
              <span className="robot-eye right" />
              <span className="robot-mouth" />
            </div>
            <div className="robot-body">
              <span>AI</span>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-row" aria-label="Practice statistics">
        <div><strong>{streak}</strong><span>Day streak 🔥</span></div>
        <div><strong>{sessions.length}</strong><span>Saved sessions</span></div>
        <div><strong>{preparation}%</strong><span>Preparation</span></div>
        <div><strong>130+</strong><span>Interview questions</span></div>
      </section>

      <section className="feature-grid">
        {[
          ["🤖", "AI feedback", "Understand what worked and what to improve."],
          ["⏱️", "Timed practice", "Build speed and confidence under pressure."],
          ["📊", "Progress tracking", "See streaks, scores, and weak areas clearly."],
          ["🎯", "130+ questions", "Study questions matched to role and experience."],
        ].map(([icon, title, description]) => (
          <article className="feature-card" key={title}>
            <span className="feature-icon">{icon}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </section>

      <section className="how-section">
        <h2>How it works</h2>
        <div className="how-grid">
          {[
            ["1", "Pick your role", "Choose a role and experience level."],
            ["2", "Practice", "Answer questions with or without a timer."],
            ["3", "Improve", "Review AI feedback and focus weak areas."],
          ].map(([number, title, text]) => (
            <article key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
