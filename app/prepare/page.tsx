"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buildPrepQuestions } from "../../lib/prepQuestions";
import { useInterview } from "../../lib/InterviewContext";
import { setSaveStatus } from "../../lib/saveIndicator";
import {
  readQuestionBookmarks,
  toggleQuestionBookmark,
  writeQuestionBookmarks,
} from "../../lib/questionBookmarks";
import {
  loadCloudPreferences,
  saveCloudPreference,
} from "../../lib/supabasePersistence";

export default function PreparePage() {
  const router = useRouter();
  const store = useInterview();
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [learned, setLearned] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const items = useMemo(() => buildPrepQuestions(store.role || "Frontend Developer", store.level || "Fresher"), [store.role, store.level]);

  useEffect(() => {
    if (!store.hydrated) return;
    if (!store.role || !store.level) router.replace("/setup");
  }, [store.hydrated, store.role, store.level, router]);

  useEffect(() => {
    if (!store.hydrated || !store.role || !store.level) return;
    let active = true;
    let localLearned: number[] = [];
    let localBookmarks: string[] = [];
    try {
      const savedLearned: unknown = JSON.parse(window.localStorage.getItem(`learned:${store.role}:${store.level}`) ?? "[]");
      localLearned = Array.isArray(savedLearned)
        ? Array.from(new Set(savedLearned.filter((item): item is number =>
            typeof item === "number" && Number.isInteger(item) && item >= 0 && item < items.length
          )))
        : [];
      localBookmarks = readQuestionBookmarks(items);
      setLearned(localLearned);
      setBookmarks(localBookmarks);
    } catch (error) {
      console.error("Could not load saved study progress:", error);
      setLearned([]);
      setBookmarks([]);
    }
    const role = store.role || "Frontend Developer";
    const level = store.level || "Fresher";
    const learnedKey = `learned:${role}:${level}`;
    const learnedPrefix = `${learnedKey}:`;
    void loadCloudPreferences().then(async (remote) => {
      if (!active || !remote) return;
      const remoteLearned = remote.learned.flatMap((id) => {
        if (!id.startsWith(learnedPrefix)) return [];
        const index = Number(id.slice(learnedPrefix.length));
        return Number.isInteger(index) && index >= 0 && index < items.length ? [index] : [];
      });
      const oldBookmarkPrefix = `bookmark:${role}:${level}:`;
      const remoteBookmarks = remote.bookmarks.flatMap((id) => {
        if (!id.startsWith(oldBookmarkPrefix)) return [id];
        const index = Number(id.slice(oldBookmarkPrefix.length));
        return Number.isInteger(index) && items[index] ? [items[index].question] : [];
      });
      const mergedLearned = Array.from(new Set([...localLearned, ...remoteLearned]));
      const mergedBookmarks = Array.from(new Set([...localBookmarks, ...remoteBookmarks]));
      window.localStorage.setItem(learnedKey, JSON.stringify(mergedLearned));
      writeQuestionBookmarks(mergedBookmarks);
      setLearned(mergedLearned);
      setBookmarks(mergedBookmarks);

      const missingRemotePreferences = [
        ...mergedLearned
          .filter((index) => !remote.learned.includes(`${learnedPrefix}${index}`))
          .map((index) => saveCloudPreference("learned", `${learnedPrefix}${index}`, true)),
        ...mergedBookmarks
          .filter((question) => !remoteBookmarks.includes(question))
          .map((question) => saveCloudPreference("bookmarked", question, true)),
        ...remote.bookmarks
          .filter((id) => id.startsWith(oldBookmarkPrefix))
          .map((id) => saveCloudPreference("bookmarked", id, false)),
      ];
      if (missingRemotePreferences.length) {
        setSaveStatus("saving");
        await Promise.all(missingRemotePreferences);
        if (active) setSaveStatus("saved");
      }
    }).catch((error) => {
      console.error("Could not sync study preferences with Supabase:", error);
      if (active) {
        setSaveStatus("offline");
      }
    });
    return () => { active = false; };
  }, [items, store.role, store.level]);

  const categories = ["All", ...Array.from(new Set(items.map((item) => item.category)))];
  const categoryCounts = new Map(
    categories.map((category) => [
      category,
      category === "All"
        ? items.length
        : items.filter((item) => item.category === category).length,
    ])
  );
  const filtered = items.filter((item, index) => {
    const matchesSearch = `${item.question} ${item.answer} ${item.explanation ?? ""} ${item.code ?? ""}`.toLowerCase().includes(search.toLowerCase());
    const matchesTopic = topic === "All" || item.category === topic;
    const matchesDifficulty = difficulty === "All" || (
      difficulty === "Easy" ? item.category === "Experience level" : item.category !== "Experience level"
    );
    return matchesSearch && matchesTopic && matchesDifficulty;
  });

  function save(key: string, value: number[]) {
    window.localStorage.setItem(key, JSON.stringify(value));
  }

  function toggleLearned(index: number) {
    const next = learned.includes(index) ? learned.filter((item) => item !== index) : [...learned, index];
    try {
      save(`learned:${store.role}:${store.level}`, next);
      setLearned(next);
      void savePreference("learned", `learned:${store.role}:${store.level}:${index}`, next.includes(index));
    } catch (error) {
      console.error("Could not save study progress:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Study progress could not be saved on this device.",
      }));
    }
  }

  function toggleBookmark(question: string) {
    try {
      const next = toggleQuestionBookmark(question, items);
      setBookmarks(next);
      void savePreference("bookmarked", question, next.includes(question));
    } catch (error) {
      console.error("Could not save question bookmark:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "This question could not be bookmarked on this device.",
      }));
    }
  }

  const progress = Math.min(100, Math.round((learned.length / items.length) * 100));

  function startPracticeFromFiltered() {
    const focusTopics = Array.from(new Set([
      ...(topic === "All" ? [] : [topic]),
      ...(search.trim() ? [search.trim()] : []),
    ]));
    store.setTopics(focusTopics);
    router.push("/test-options");
  }

  async function savePreference(kind: "learned" | "bookmarked", questionId: string, active: boolean) {
    setSaveStatus("saving");
    try {
      const saved = await saveCloudPreference(kind, questionId, active);
      setSaveStatus(saved ? "saved" : "offline");
    } catch (error) {
      console.error("Preference save error:", error);
      setSaveStatus("offline");
    }
  }

  return (
    <div className="inner-page prepare-page">
      <section className="content-card">
        <div className="section-heading">
          <span className="section-kicker">Study center</span>
          <h1>Interview question bank</h1>
          <p>{store.role} · {store.level} · {items.length} curated questions with explanations</p>
        </div>
        <div className="prep-toolbar">
          <input className="text-field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions..." />
          <select className="text-field" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
            <option>All</option><option>Easy</option><option>Hard</option>
          </select>
        </div>
        <div className="study-categories" aria-label="Question types">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className={topic === category ? "study-category selected" : "study-category"}
              aria-pressed={topic === category}
              onClick={() => setTopic(category)}
            >
              <span>{category}</span>
              <small>{categoryCounts.get(category)}</small>
            </button>
          ))}
        </div>
        <div className="study-progress">
          <div><span>Learned progress</span><strong>{progress}%</strong></div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="study-list">
          {filtered.map((item) => {
            const index = items.indexOf(item);
            return (
              <div className="study-entry" key={item.question}>
                <details className={learned.includes(index) ? "study-item learned" : "study-item"}>
                  <summary>
                    <span><small>{item.category}</small>{index + 1}. {item.question}</span>
                  </summary>
                  <div className="sample-answer">
                    <strong>Interview-ready answer</strong>
                    <p>{item.answer}</p>
                    {item.explanation && <p><strong>Why it works:</strong> {item.explanation}</p>}
                    {item.code && (
                      <div className="study-code">
                        <div>{item.codeLanguage ?? "Solution"} {item.complexity && <span>{item.complexity}</span>}</div>
                        <pre><code>{item.code}</code></pre>
                      </div>
                    )}
                    {!item.code && item.complexity && (
                      <p className="study-complexity"><strong>Complexity:</strong> {item.complexity}</p>
                    )}
                  </div>
                  <button type="button" className={learned.includes(index) ? "learned-button" : "secondary-button"} onClick={() => toggleLearned(index)}>
                    {learned.includes(index) ? "✓ Learned" : "Mark as learned"}
                  </button>
                </details>
                <button
                  type="button"
                  className="study-bookmark"
                  aria-label={bookmarks.includes(item.question) ? "Remove bookmark" : "Bookmark question"}
                  onClick={() => toggleBookmark(item.question)}
                >
                  {bookmarks.includes(item.question) ? "★" : "☆"}
                </button>
              </div>
            );
          })}
          {filtered.length === 0 && <div className="empty-state">No questions match this filter.</div>}
        </div>
        <button
          type="button"
          className="primary-button sticky-primary"
          onClick={startPracticeFromFiltered}
          disabled={filtered.length === 0}
          title={filtered.length === 0 ? "Adjust the filters to include at least one question" : undefined}
        >
          Test myself on these →
        </button>
      </section>
    </div>
  );
}
