"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type PracticeMode = "test" | "prepare";
export type Turn = {
  question: string;
  answer: string;
  category?: string;
  isFollowUp?: boolean;
  feedback: {
    score: number;
    strengths: string[];
    missing: string[];
    improved_answer: string;
    tip: string;
  };
};

type InterviewState = {
  role: string;
  level: string;
  mode: PracticeMode;
  practiceType: "timed" | "challenge";
  questionCount: number;
  topics: string[];
  resumeSummary: string;
  language: "English" | "Hindi" | "Hinglish";
  company: string;
  roundType: "Technical" | "Aptitude" | "Verbal" | "HR / Behavioral" | "Group Discussion";
  sessionId: string;
  turns: Turn[];
  skippedQuestions: string[];
  startedAt: number | null;
};

const initialState: InterviewState = {
  role: "",
  level: "",
  mode: "test",
  practiceType: "timed",
  questionCount: 20,
  topics: [],
  resumeSummary: "",
  language: "English",
  company: "",
  roundType: "Technical",
  sessionId: "",
  turns: [],
  skippedQuestions: [],
  startedAt: null,
};

type ContextValue = InterviewState & {
  hydrated: boolean;
  setRole: (value: string) => void;
  setLevel: (value: string) => void;
  setMode: (value: PracticeMode) => void;
  setPracticeType: (value: "timed" | "challenge") => void;
  setQuestionCount: (value: number) => void;
  setTopics: (value: string[]) => void;
  setResumeSummary: (value: string) => void;
  setLanguage: (value: "English" | "Hindi" | "Hinglish") => void;
  setCompany: (value: string) => void;
  setRoundType: (value: InterviewState["roundType"]) => void;
  setSessionId: (value: string) => void;
  setTurns: (value: Turn[]) => void;
  setSkippedQuestions: (value: string[]) => void;
  setStartedAt: (value: number | null) => void;
  resetSession: () => void;
  resetAccountData: () => void;
};

const InterviewContext = createContext<ContextValue | null>(null);

export function InterviewProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("interview-selection");
      if (saved) setState((current) => ({
        ...current,
        ...JSON.parse(saved),
        resumeSummary: "",
      }));
    } catch (error) {
      console.error("Could not restore interview selection:", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      "interview-selection",
      JSON.stringify({ ...state, resumeSummary: "" })
    );
  }, [state, hydrated]);

  const update = (patch: Partial<InterviewState>) =>
    setState((current) => ({ ...current, ...patch }));

  return (
    <InterviewContext.Provider
      value={{
        ...state,
        hydrated,
        setRole: (role) => update({ role }),
        setLevel: (level) => update({ level }),
        setMode: (mode) => update({ mode }),
        setPracticeType: (practiceType) => update({ practiceType }),
        setQuestionCount: (questionCount) => update({ questionCount }),
        setTopics: (topics) => update({ topics }),
        setResumeSummary: (resumeSummary) => update({ resumeSummary }),
        setLanguage: (language) => update({ language }),
        setCompany: (company) => update({ company }),
        setRoundType: (roundType) => update({ roundType }),
        setSessionId: (sessionId) => update({ sessionId }),
        setTurns: (turns) => update({ turns }),
        setSkippedQuestions: (skippedQuestions) => update({ skippedQuestions }),
        setStartedAt: (startedAt) => update({ startedAt }),
        resetSession: () =>
          update({ sessionId: "", turns: [], skippedQuestions: [], startedAt: null }),
        resetAccountData: () => setState(initialState),
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const context = useContext(InterviewContext);
  if (!context) throw new Error("useInterview must be used inside InterviewProvider");
  return context;
}
