"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useInterview } from "../../lib/InterviewContext";
import { buildSevenDayStudyPlan } from "../../lib/studyPlan";
import ReportPDFLink from "../../components/ReportPDF";

export default function ResultsPage() {
  const router = useRouter();
  const store = useInterview();

  useEffect(() => {
    if (!store.hydrated) return;
    if (!store.role || !store.level) router.replace("/setup");
  }, [store.hydrated, store.role, store.level, router]);

  const average = store.turns.length
    ? store.turns.reduce((sum, turn) => sum + turn.feedback.score, 0) / store.turns.length
    : 0;
  const score = Math.round(average * 10);
  const accuracy = store.turns.length
    ? Math.round((store.turns.filter((turn) => turn.feedback.score >= 6).length / store.turns.length) * 100)
    : 0;
  const weakTopics = Array.from(new Set(
    store.turns.flatMap((turn) => turn.feedback.missing ?? [])
  )).slice(0, 5);
  const studyPlan = buildSevenDayStudyPlan(store.turns);

  async function shareLink() {
    try {
      const summary = [
        `Prepquill interview results: ${store.role} · ${store.level}`,
        `Score: ${score}%`,
        `Questions completed: ${store.turns.length + store.skippedQuestions.length}`,
      ].join("\n");
      if (navigator.share) {
        await navigator.share({ title: "My Prepquill interview result", text: summary });
      } else {
        await navigator.clipboard.writeText(summary);
        window.dispatchEvent(new CustomEvent("app-toast", {
          detail: "Your result summary was copied.",
        }));
      }
    } catch (error) {
      console.error("Could not share interview results:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Results could not be shared. Try copying the page address.",
      }));
    }
  }

  async function shareScoreCard() {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not create the result card.");
      const background = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      background.addColorStop(0, "#111c32");
      background.addColorStop(1, "#312e81");
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#a5b4fc";
      context.font = "600 34px system-ui";
      context.fillText("PREPQUILL · INTERVIEW RESULTS", 72, 96);
      context.fillStyle = "#ffffff";
      context.font = "700 56px system-ui";
      context.fillText(`${store.role} · ${store.level}`.slice(0, 36), 72, 190);
      context.font = "700 148px system-ui";
      context.fillText(`${score}%`, 72, 390);
      context.font = "500 32px system-ui";
      context.fillStyle = "#e0e7ff";
      context.fillText(`${accuracy}% accuracy · ${store.turns.length} answers`, 76, 455);
      context.font = "400 24px system-ui";
      context.fillText("Practice makes progress.", 76, 555);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("Could not export the score card."));
        }, "image/png");
      });
      const file = new File([blob], "prepquill-score.png", { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "My Prepquill score", files: [file] });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Could not create or share the score card:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Could not create the score card. Try the text share instead.",
      }));
    }
  }

  return (
    <div className="inner-page">
      <section className="content-card results-card">
        <div className="report-print-header">
          <strong>Prepquill Interview Report</strong>
          <span>{new Date().toLocaleDateString()}</span>
        </div>
        <div className="section-heading">
          <span className="section-kicker">Session complete</span>
          <h1>Your interview results</h1>
          <p>{store.role} · {store.level}</p>
        </div>
        <div className="result-stats">
          <article><small>Total score</small><strong>{score}%</strong></article>
          <article><small>Accuracy (answers scoring 6+)</small><strong>{accuracy}%</strong></article>
          <article><small>Questions</small><strong>{store.turns.length + store.skippedQuestions.length}</strong></article>
        </div>

        {weakTopics.length > 0 && (
          <aside className="weak-area-card">
            <h2>Weak areas</h2>
            <div>{weakTopics.map((topic) => <span key={topic}>{topic}</span>)}</div>
            <button type="button" className="secondary-button" onClick={() => router.push("/test-options")}>
              Practice weak areas
            </button>
          </aside>
        )}

        <aside className="weak-area-card">
          <h2>Your 7-day study plan</h2>
          <ol>{studyPlan.map((day) => <li key={day}>{day}</li>)}</ol>
        </aside>

        <div className="review-list">
          <h2>Question review</h2>
          {store.turns.map((turn, index) => (
            <details key={index}>
              <summary>
                <span>{index + 1}. {turn.question}</span>
                <strong>{turn.feedback.score}/10</strong>
              </summary>
              <div>
                <p><strong>Your answer:</strong> {turn.answer}</p>
                <p><strong>Ideal answer:</strong> {turn.feedback.improved_answer}</p>
              </div>
            </details>
          ))}
          {store.turns.length === 0 && (
            <div className="empty-state">No answers recorded yet. Start an interview to build your review.</div>
          )}
        </div>

        <div className="button-row split result-actions">
          <button type="button" className="secondary-button" onClick={() => { store.resetSession(); router.push("/interview"); }}>Retry</button>
          <ReportPDFLink role={store.role} level={store.level} turns={store.turns} avgScore={score} />
          <button type="button" className="secondary-button" onClick={shareLink}>Share result</button>
          <button type="button" className="secondary-button" onClick={shareScoreCard}>Share score card</button>
          <button type="button" className="primary-button" onClick={() => router.push("/dashboard")}>Save to dashboard</button>
        </div>
      </section>
    </div>
  );
}
