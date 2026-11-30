"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useInterview } from "../../lib/InterviewContext";
import { COMPANY_PACKS } from "../../lib/companyPacks";
import { localMode } from "../../lib/localMode";

const topicsByRole: Record<string, string[]> = {
  "Frontend Developer": ["React", "JavaScript", "CSS", "Accessibility"],
  "Backend Developer": ["APIs", "Databases", "Security", "System Design"],
  "Full Stack Developer": ["React", "Node.js", "Databases", "System Design"],
  "Data Analyst": ["SQL", "Excel", "Statistics", "Dashboards"],
  "ML Engineer": ["Python", "Machine Learning", "Statistics", "Model Deployment"],
  "AI/ML Engineer": ["Python", "Machine Learning", "Statistics", "Model Deployment"],
  "DSA & Core CS": ["Data Structures", "Algorithms", "Operating Systems", "DBMS", "Computer Networks"],
  "QA Tester": ["Testing", "Automation", "APIs", "Security"],
};
const rounds = ["Technical", "Aptitude", "Verbal", "HR / Behavioral", "Group Discussion"] as const;
const companies = ["", ...COMPANY_PACKS];
const languages = ["English", "Hindi", "Hinglish"] as const;

export default function TestOptionsPage() {
  const router = useRouter();
  const store = useInterview();

  useEffect(() => {
    if (!store.hydrated) return;
    if (!store.role || !store.level) router.replace("/setup");
  }, [store.hydrated, store.role, store.level, router]);

  const topics = topicsByRole[store.role] ?? ["Fundamentals", "Problem Solving", "HR / Behavioral"];

  function toggleTopic(topic: string) {
    store.setTopics(
      store.topics.includes(topic)
        ? store.topics.filter((item) => item !== topic)
        : [...store.topics, topic]
    );
  }

  return (
    <div className="inner-page">
      <section className="content-card">
        <div className="section-heading">
          <span className="section-kicker">Practice settings</span>
          <h1>Build your interview</h1>
          <p>Choose the pace, number of questions, and topics you want to practice.</p>
        </div>

        <h2 className="subheading">Practice type</h2>
        <div className="option-grid two-grid">
          {[
            ["timed", "Timed practice", "2 minutes per answer"],
            ["challenge", "Challenge mode", "Focus on weak areas"],
          ].map(([value, title, description]) => (
            <button
              type="button"
              key={value}
              className={`choice-card wide-choice ${store.practiceType === value ? "selected" : ""}`}
              onClick={() => store.setPracticeType(value as "timed" | "challenge")}
            >
              {store.practiceType === value && <span className="check-icon">✓</span>}
              <strong>{title}</strong><small>{description}</small>
            </button>
          ))}
        </div>

        <div className="interview-options">
          <label>
            Interview round
            <select
              className="text-field"
              value={store.roundType}
              onChange={(event) => store.setRoundType(event.target.value as typeof rounds[number])}
            >
              {rounds.map((round) => <option key={round}>{round}</option>)}
            </select>
          </label>
          <label>
            Company practice pack
            <select
              className="text-field"
              value={store.company}
              onChange={(event) => store.setCompany(event.target.value)}
            >
              <option value="">General interview</option>
              {companies.filter(Boolean).map((company) => <option key={company}>{company}</option>)}
            </select>
          </label>
          <label>
            Question and feedback language
            <select
              className="text-field"
              value={store.language}
              onChange={(event) => store.setLanguage(event.target.value as typeof languages[number])}
            >
              {languages.map((language) => <option key={language}>{language}</option>)}
            </select>
          </label>
        </div>
        {localMode && store.language !== "English" && (
          <p className="language-mode-note" role="note">
            Hindi and Hinglish question generation needs online AI. Offline practice uses English questions and feedback.
          </p>
        )}

        <h2 className="subheading">Number of questions</h2>
        <div className="option-grid count-grid">
          {[10, 20, 30, 40, 50].map((count) => (
            <button
              type="button"
              key={count}
              className={`choice-card count-choice ${store.questionCount === count ? "selected" : ""}`}
              onClick={() => store.setQuestionCount(count)}
            >
              {store.questionCount === count && <span className="check-icon">✓</span>}
              {count}
            </button>
          ))}
        </div>

        <h2 className="subheading">Topics <span className="optional">Optional</span></h2>
        <div className="topic-grid">
          {[...topics, "HR / Behavioral", "Aptitude", "Verbal", "Group Discussion"].map((topic) => (
            <button
              type="button"
              key={topic}
              className={`topic-chip ${store.topics.includes(topic) ? "selected" : ""}`}
              onClick={() => toggleTopic(topic)}
            >
              {store.topics.includes(topic) && "✓ "}
              {topic}
            </button>
          ))}
        </div>

        <aside className="summary-card">
          <span><small>Role</small><strong>{store.role}</strong></span>
          <span><small>Level</small><strong>{store.level}</strong></span>
          <span><small>Mode</small><strong>{store.practiceType === "timed" ? "Timed" : "Challenge"}</strong></span>
          <span><small>Questions</small><strong>{store.questionCount}</strong></span>
        </aside>

        <button
          type="button"
          className="primary-button sticky-primary"
          onClick={() => {
            store.resetSession();
            router.push("/interview");
          }}
        >
          Start interview →
        </button>
      </section>
    </div>
  );
}
