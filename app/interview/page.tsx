"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { useInterview } from "../../lib/InterviewContext";
import { queueWrite } from "../../lib/offlineQueue";
import { setSaveStatus } from "../../lib/saveIndicator";
import { localMode } from "../../lib/localMode";
import { chooseLocalQuestion, evaluateLocalAnswer, saveLocalSessionResult } from "../../lib/localPractice";
import { buildPrepQuestions } from "../../lib/prepQuestions";
import { getSpeakingFeedback, SpeakingFeedback } from "../../lib/speakingFeedback";
import { readQuestionBookmarks, toggleQuestionBookmark } from "../../lib/questionBookmarks";
import { getDueLocalReviews, scheduleLocalReview } from "../../lib/questionReview";
import { getSupabaseAuthHeaders } from "../../lib/supabaseBrowser";
import {
  createCloudSession,
  loadDueCloudReviews,
  saveCloudInterviewRequest,
  saveCloudPreference,
} from "../../lib/supabasePersistence";

async function post<T>(url: string, body: unknown): Promise<T> {
  let authHeaders: Record<string, string> = {};
  try {
    authHeaders = await getSupabaseAuthHeaders();
  } catch (error) {
    console.error("Could not acquire Supabase auth for API request:", error);
  }
  const response = await fetch(url, {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

export default function InterviewPage() {
  const router = useRouter();
  const store = useInterview();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [seconds, setSeconds] = useState(120);
  const [bookmarked, setBookmarked] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [isFollowUpQuestion, setIsFollowUpQuestion] = useState(false);
  const [questionSpeaking, setQuestionSpeaking] = useState(false);
  const [speakingFeedback, setSpeakingFeedback] = useState<SpeakingFeedback | null>(null);
  const recognitionRef = useRef<any>(null);
  const voiceBaseRef = useRef("");
  const voiceStartedAtRef = useRef<number | null>(null);
  const usedVoiceRef = useRef(false);
  const finishingRef = useRef(false);
  const timedOutRef = useRef(false);

  async function saveAutomatic(url: string, body: unknown) {
    if (localMode) {
      setSaveStatus("saving");
      try {
        const saved = await saveCloudInterviewRequest(url, body);
        setSaveStatus(saved ? "saved" : "offline");
      } catch (error) {
        console.error("Supabase interview save error:", error);
        setSaveStatus("offline");
        try {
          queueWrite(url, body);
        } catch (queueError) {
          console.error("Could not queue interview data for cloud sync:", queueError);
        }
      }
      return;
    }
    setSaveStatus("saving");
    try {
      if (!navigator.onLine) {
        queueWrite(url, body);
        setSaveStatus("offline");
        return;
      }
      const response = await fetch(url, {
        method: "POST",
        headers: { ...(await getSupabaseAuthHeaders()), "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`Save failed (${response.status})`);
      const result = await response.json();
      if (result.saved === false) throw new Error("Supabase did not save the interview data");
      setSaveStatus("saved");
    } catch (error) {
      console.error("Automatic save error:", error instanceof Error ? error.message : error);
      queueWrite(url, body);
      setSaveStatus("offline");
    }
  }

  useEffect(() => {
    if (!store.hydrated) return;
    if (!store.role || !store.level) {
      router.replace("/setup");
      return;
    }
    start();
  }, [store.hydrated, store.role, store.level]);

  useEffect(() => {
    if (store.practiceType !== "timed" || feedback) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [store.practiceType, feedback, question]);

  async function start(skippedQuestions = store.skippedQuestions) {
    timedOutRef.current = false;
    setLoading(true);
    try {
      let sessionId = store.sessionId;
      if (!sessionId) {
        if (localMode) {
          try {
            sessionId = await createCloudSession(store.role, store.level) ?? "";
          } catch (error) {
            console.error("Could not create a Supabase interview session:", error);
          }
          if (!sessionId) {
            sessionId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
          }
        } else {
          const session = await post<{ sessionId: string }>("/api/session", {
            role: store.role,
            level: store.level,
          });
          sessionId = session.sessionId;
        }
        store.setSessionId(sessionId);
      }
      const previousQuestions = [
        ...store.turns.map((turn) => turn.question),
        ...skippedQuestions,
      ];
      let dueQuestions: string[] = [];
      try {
        dueQuestions = localMode
          ? getDueLocalReviews()
          : (await loadDueCloudReviews()) ?? [];
      } catch (error) {
        console.error("Could not load spaced-repetition questions:", error);
        window.dispatchEvent(new CustomEvent("app-toast", {
          detail: "Review reminders could not be loaded; continuing with new questions.",
        }));
      }
      setIsFollowUpQuestion(false);
      if (localMode) {
        setQuestion(chooseLocalQuestion(
          store.role,
          store.level,
          previousQuestions,
          store.topics,
          store.company,
          store.roundType,
          dueQuestions
        ));
      } else {
        const data = await post<{ question: string; fallback?: boolean }>("/api/question", {
          role: store.role,
          level: store.level,
          type: store.roundType,
          previous: previousQuestions,
          topics: store.topics,
          challenge: store.practiceType === "challenge",
          resumeSummary: store.resumeSummary,
          company: store.company,
          language: store.language,
          priorityQuestions: dueQuestions,
        });
        setQuestion(data.question);
        if (data.fallback) {
          window.dispatchEvent(new CustomEvent("app-toast", {
            detail: "Using a unique question from the practice library.",
          }));
        }
      }
      setSeconds(120);
      setFeedback(null);
      setAnswer("");
      setSpeakingFeedback(null);
      voiceStartedAtRef.current = null;
      usedVoiceRef.current = false;
      if (!store.startedAt) store.setStartedAt(Date.now());
      window.localStorage.setItem("unfinished-interview", JSON.stringify({
        role: store.role,
        level: store.level,
        turns: store.turns,
        skippedQuestions,
      }));
    } catch (error) {
      console.error("Could not load an interview question:", error);
      setQuestion(chooseLocalQuestion(
        store.role,
        store.level,
        [...store.turns.map((turn) => turn.question), ...skippedQuestions],
        store.topics,
        store.company,
        store.roundType
      ));
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Generated question unavailable. Using a unique practice-library question instead.",
      }));
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer() {
    if (answer.trim().length < 10) return;
    setLoading(true);
    try {
      const result = localMode
        ? evaluateLocalAnswer(store.role, store.level, question, answer, store.company)
        : await post<any>("/api/evaluate", {
            sessionId: store.sessionId,
            role: store.role,
            level: store.level,
            question,
            answer,
            resumeSummary: store.resumeSummary,
            language: store.language,
          });
      setFeedback(result);
      setSpeakingFeedback(getSpeakingFeedback(
        answer,
        usedVoiceRef.current && voiceStartedAtRef.current
          ? Date.now() - voiceStartedAtRef.current
          : undefined
      ));
      const questionCategory = buildPrepQuestions(store.role, store.level, store.company)
        .find((item) => item.question === question)?.category;
      const previousCategory = store.turns[store.turns.length - 1]?.category;
      const category = isFollowUpQuestion
        ? previousCategory ?? store.topics[0] ?? "Role specific"
        : questionCategory ?? store.topics[0] ?? "Role specific";
      const turn = { question, answer, category, isFollowUp: isFollowUpQuestion, feedback: result };
      const turns = [...store.turns, turn];
      store.setTurns(turns);
      window.localStorage.setItem("unfinished-interview", JSON.stringify({
        role: store.role,
        level: store.level,
        turns,
        skippedQuestions: store.skippedQuestions,
      }));
      void saveAutomatic("/api/answer", {
        sessionId: store.sessionId,
        turnIndex: turns.length - 1,
        question,
        answer,
        score: result.score,
        feedback: result,
        topic: category,
      });
      void saveAutomatic("/api/session-progress", {
        sessionId: store.sessionId,
        currentIndex: turns.length + store.skippedQuestions.length,
      });
      try {
        scheduleLocalReview(question, result.score, bookmarked);
      } catch (error) {
        console.error("Could not schedule local question review:", error);
      }
    } catch (error) {
      console.error("Could not evaluate the interview answer:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Your answer could not be scored. Check your connection and try again.",
      }));
    } finally {
      setLoading(false);
    }
  }

  async function askFollowUp() {
    const previousTurn = store.turns[store.turns.length - 1];
    if (!previousTurn || isFollowUpQuestion || completedCount >= store.questionCount) return;
    setLoading(true);
    try {
      if (localMode) {
        setQuestion("What specific action did you take, and how did you measure the result?");
      } else {
        const result = await post<{ question: string }>("/api/question", {
          role: store.role,
          level: store.level,
          resumeSummary: store.resumeSummary,
          language: store.language,
          followUp: {
            question: previousTurn.question,
            answer: previousTurn.answer,
          },
          previous: store.turns.map((turn) => turn.question),
        });
        setQuestion(result.question);
      }
      setAnswer("");
      setFeedback(null);
      setIsFollowUpQuestion(true);
      setSeconds(120);
      setSpeakingFeedback(null);
      voiceStartedAtRef.current = null;
      usedVoiceRef.current = false;
      timedOutRef.current = false;
    } catch (error) {
      console.error("Could not generate an interview follow-up:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Could not generate a follow-up. Continue to the next question instead.",
      }));
    } finally {
      setLoading(false);
    }
  }

  function finishInterview(skippedQuestions = store.skippedQuestions) {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const completedCount = store.turns.length + skippedQuestions.length;
    const scores = store.turns.map((turn) => turn.feedback.score);
    const finalScore = scores.length
      ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10)
      : 0;
    const durationSec = store.startedAt
      ? Math.max(1, Math.round((Date.now() - store.startedAt) / 1000))
      : 0;
    void saveAutomatic("/api/session-complete", {
      sessionId: store.sessionId,
      currentIndex: completedCount,
      finalScore,
      durationSec,
      xpGain: 100,
    });
    saveLocalSessionResult(finalScore, {
      sessionId: store.sessionId,
      role: store.role,
      level: store.level,
      questionCount: completedCount,
      durationSec,
      turns: store.turns,
    });
    window.localStorage.removeItem("unfinished-interview");
    router.push("/results");
  }

  function nextQuestion() {
    if (store.turns.length + store.skippedQuestions.length >= store.questionCount) {
      finishInterview();
    } else {
      start();
    }
  }

  function skipQuestion() {
    const skippedQuestions = [...store.skippedQuestions, question];
    store.setSkippedQuestions(skippedQuestions);
    if (store.turns.length + skippedQuestions.length >= store.questionCount) {
      finishInterview(skippedQuestions);
    } else {
      void start(skippedQuestions);
    }
  }

  function toggleVoice() {
    if (Capacitor.isNativePlatform()) {
      void toggleNativeVoice();
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Voice input is not supported in this browser. You can still type your answer.",
      }));
      return;
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = store.language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = false;
    usedVoiceRef.current = true;
    voiceStartedAtRef.current = Date.now();
    voiceBaseRef.current = answer.trim();
    recognition.onresult = (event: any) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) text += event.results[i][0].transcript;
      }
      if (text.trim()) {
        const base = voiceBaseRef.current;
        setAnswer(`${base}${base ? " " : ""}${text.trim()}`);
      }
    };
    recognition.onerror = (event: any) => {
      console.error("Browser speech recognition failed:", event.error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Voice input could not start. Check microphone permissions and try again.",
      }));
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setVoiceListening(false);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setVoiceListening(true);
    } catch (error) {
      recognitionRef.current = null;
      console.error("Browser speech recognition could not start:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Voice input could not start. Check microphone permissions and try again.",
      }));
    }
  }

  async function toggleNativeVoice() {
    if (voiceListening) {
      try {
        await SpeechRecognition.stop();
      } catch (error) {
        console.error("Could not stop native speech recognition:", error);
      } finally {
        setVoiceListening(false);
      }
      return;
    }

    try {
      const { available } = await SpeechRecognition.available();
      if (!available) {
        window.dispatchEvent(new CustomEvent("app-toast", {
          detail: "Speech recognition is not available on this device.",
        }));
        return;
      }
      const permission = await SpeechRecognition.requestPermissions();
      if (permission.speechRecognition !== "granted") {
        window.dispatchEvent(new CustomEvent("app-toast", {
          detail: "Microphone permission is required for voice input.",
        }));
        return;
      }

      setVoiceListening(true);
      usedVoiceRef.current = true;
      voiceStartedAtRef.current = Date.now();
      const result = await SpeechRecognition.start({
        language: store.language === "Hindi" ? "hi-IN" : "en-IN",
        maxResults: 1,
        prompt: "Speak your answer",
        partialResults: false,
        popup: true,
      });
      const transcript = result.matches?.[0]?.trim();
      if (transcript) {
        setAnswer((current) => `${current.trim()}${current.trim() ? " " : ""}${transcript}`);
      }
    } catch (error) {
      console.error("Native speech recognition failed:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Voice input failed. Check microphone permission and try again.",
      }));
    } finally {
      setVoiceListening(false);
    }
  }

  useEffect(() => () => {
    recognitionRef.current?.stop();
    if (Capacitor.isNativePlatform()) void SpeechRecognition.stop();
    window.speechSynthesis?.cancel();
  }, []);

  function speakQuestion() {
    if (typeof window.speechSynthesis === "undefined") {
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Text-to-speech is not supported on this device.",
      }));
      return;
    }
    if (questionSpeaking) {
      window.speechSynthesis.cancel();
      setQuestionSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.lang = store.language === "Hindi" ? "hi-IN" : "en-IN";
    utterance.onend = () => setQuestionSpeaking(false);
    utterance.onerror = (error) => {
      console.error("Question text-to-speech failed:", error);
      setQuestionSpeaking(false);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "Could not speak this question. Check device speech settings.",
      }));
    };
    setQuestionSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function toggleBookmark() {
    try {
      const next = toggleQuestionBookmark(
        question,
        buildPrepQuestions(store.role, store.level, store.company)
      );
      const active = next.includes(question);
      setBookmarked(active);
      scheduleLocalReview(question, null, active);
      setSaveStatus("saving");
      void saveCloudPreference("bookmarked", question, active).then((saved) => {
        setSaveStatus(saved ? "saved" : "offline");
      }).catch((error) => {
        console.error("Could not sync interview bookmark:", error);
        setSaveStatus("offline");
      });
    } catch (error) {
      console.error("Could not save interview bookmark:", error);
      window.dispatchEvent(new CustomEvent("app-toast", {
        detail: "This question could not be bookmarked on this device.",
      }));
    }
  }

  function exitInterview() {
    if (window.confirm("Save this interview and exit?")) router.push("/dashboard");
  }

  useEffect(() => {
    if (store.practiceType !== "timed" || seconds > 0 || feedback || loading || !question || timedOutRef.current) return;
    timedOutRef.current = true;
    if (answer.trim().length >= 10) void submitAnswer();
    else skipQuestion();
  }, [store.practiceType, seconds, feedback, loading, question, answer]);

  useEffect(() => {
    try {
      setBookmarked(
        readQuestionBookmarks(
          buildPrepQuestions(store.role, store.level, store.company)
        ).includes(question)
      );
    } catch (error) {
      console.error("Could not load interview bookmark:", error);
      setBookmarked(false);
    }
  }, [question, store.role, store.level]);

  const completedCount = store.turns.length + store.skippedQuestions.length;
  const currentNumber = Math.min(completedCount + (feedback ? 0 : 1), store.questionCount);
  const progress = Math.min(100, (completedCount / store.questionCount) * 100);

  return (
    <div className="inner-page">
      <section className="content-card interview-card-page">
        <div className="interview-top">
          <button type="button" className="back-button" onClick={exitInterview}>Exit</button>
          <span>Question {currentNumber} of {store.questionCount}</span>
          {store.practiceType === "timed" && (
            <strong className={seconds < 30 ? "timer danger" : "timer"}>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </strong>
          )}
        </div>
        <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>

        <article className="question-card">
          <span className="section-kicker">{isFollowUpQuestion ? "Follow-up question" : "Interviewer asks"}</span>
          {loading && !question ? <div className="loading-line">Preparing question...</div> : <h1>{question}</h1>}
          {question && (
            <button type="button" className="icon-button" onClick={speakQuestion}>
              {questionSpeaking ? "⏹ Stop speaking" : "🔊 Speak question"}
            </button>
          )}
        </article>

        {!feedback ? (
          <div className="answer-section">
            <label className="field-label" htmlFor="answer">Your answer</label>
            <textarea
              id="answer"
              className="answer-field"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Type your answer as you would say it..."
              rows={8}
            />
            <div className="answer-actions">
              <button type="button" className={voiceListening ? "icon-button selected" : "icon-button"} onClick={toggleVoice}>
                {voiceListening ? "⏹ Stop voice" : "🎙️ Voice"}
              </button>
              <button type="button" className={bookmarked ? "icon-button selected" : "icon-button"} onClick={toggleBookmark}>
                {bookmarked ? "★ Bookmarked" : "☆ Bookmark"}
              </button>
              <button type="button" className="secondary-button" onClick={skipQuestion} disabled={loading}>
                Skip
              </button>
              <button type="button" className="primary-button" onClick={submitAnswer} disabled={answer.trim().length < 10 || loading}>
                {loading ? "Scoring..." : "Submit answer"}
              </button>
            </div>
          </div>
        ) : (
          <div className="feedback-grid">
            <aside className="score-card">
              <span>Score</span><strong>{feedback.score}<small>/10</small></strong>
            </aside>
            <article className="feedback-card">
              <h2>What was missing</h2>
              <ul>{(feedback.missing ?? []).map((item: string, index: number) => <li key={index}>{item}</li>)}</ul>
            </article>
            {speakingFeedback && (
              <article className="feedback-card full">
                <h2>Speaking feedback</h2>
                <p>
                  {speakingFeedback.wordsPerMinute === null
                    ? "Use voice input to estimate speaking pace."
                    : `Estimated pace: ${speakingFeedback.wordsPerMinute} words/minute.`}
                  {" "}{speakingFeedback.fillerCount} filler words · {speakingFeedback.wordCount} words total
                </p>
              </article>
            )}
            <article className="feedback-card full">
              <h2>Sample better answer</h2>
              {localMode && <p className="optional">Offline assessment — no AI or API is used.</p>}
              <p>{feedback.improved_answer}</p>
              <p className="tip"><strong>Tip:</strong> {feedback.tip}</p>
            </article>
            <div className="button-row split full">
              {!isFollowUpQuestion && completedCount < store.questionCount && (
                <button type="button" className="secondary-button" onClick={askFollowUp} disabled={loading}>
                  Ask a follow-up
                </button>
              )}
              <button type="button" className="primary-button" onClick={nextQuestion}>
                {completedCount >= store.questionCount ? "See results" : "Next question"} →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
