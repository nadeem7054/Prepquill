import { buildPrepQuestions } from "./prepQuestions";
import { getDueLocalReviews } from "./questionReview";

export type SavedPracticeSession = {
  id: string;
  role: string;
  level: string;
  score: number;
  questionCount: number;
  completedAt: string;
  durationSec?: number;
  turns: Array<{
    question: string;
    answer: string;
    score: number;
    category?: string;
    missing?: string[];
  }>;
};

export function readLocalSessionRecords(): SavedPracticeSession[] {
  try {
    const records = JSON.parse(window.localStorage.getItem("interview-sessions") ?? "[]");
    if (!Array.isArray(records)) throw new Error("Saved interview history is not a list");
    return records;
  } catch (error) {
    console.error("Could not load saved practice sessions:", error);
    return [];
  }
}

export function chooseLocalQuestion(
  role: string,
  level: string,
  previous: string[],
  topics: string[],
  company = "",
  roundType = "Technical",
  dueQuestions = getDueLocalReviews()
): string {
  const allQuestions = buildPrepQuestions(role, level, company);
  const roundCategories: Record<string, string[]> = {
    Technical: [
      "Role specific",
      "Coding & DSA",
      "DSA & Core CS",
      "System Design",
      "SQL & Databases",
      "AI/ML",
    ],
    Aptitude: ["Aptitude"],
    Verbal: ["Verbal"],
    "HR / Behavioral": ["Behavioral", "Experience level"],
    "Group Discussion": ["Group Discussion"],
  };
  const selectedCategories = roundCategories[roundType];
  const scopedQuestions = selectedCategories
    ? allQuestions.filter((item) => selectedCategories.includes(item.category))
    : allQuestions;
  const questionPool = scopedQuestions.length ? scopedQuestions : allQuestions;
  const dueQuestion = questionPool.find((item) =>
    dueQuestions.includes(item.question) && !previous.includes(item.question)
  );
  if (dueQuestion) return dueQuestion.question;
  const unseen = questionPool.filter((item) => !previous.includes(item.question));
  const topicMatches = topics.length
    ? unseen.filter((item) => {
        const searchable = `${item.category} ${item.question} ${item.answer}`.toLowerCase();
        return topics.some((topic) => searchable.includes(topic.toLowerCase()));
      })
    : unseen;
  const candidates = topicMatches.length ? topicMatches : unseen;
  const fallback = candidates.length ? candidates : questionPool.length ? questionPool : allQuestions;
  return fallback[Math.floor(Math.random() * fallback.length)].question;
}

export function evaluateLocalAnswer(
  role: string,
  level: string,
  question: string,
  answer: string,
  company = ""
) {
  const expected = buildPrepQuestions(role, level, company).find((item) => item.question === question);
  const idealAnswer = expected
    ? [
        expected.answer,
        expected.explanation,
        expected.code && `Example ${expected.codeLanguage ?? "code"} solution:\n${expected.code}`,
        expected.complexity && `Complexity: ${expected.complexity}`,
      ].filter(Boolean).join("\n\n")
    : `Explain your approach to the question using a clear example relevant to ${role}.`;
  const ignored = new Set([
    "about", "after", "also", "and", "are", "because", "been", "being", "but",
    "can", "could", "does", "during", "each", "from", "have", "into", "just",
    "more", "most", "only", "other", "should", "some", "such", "than", "that",
    "their", "them", "then", "there", "these", "they", "this", "through", "using",
    "very", "what", "when", "where", "which", "while", "with", "would", "your",
  ]);
  const synonymGroups = [
    ["build", "create", "develop", "implement"],
    ["add", "insert", "push", "enqueue"],
    ["contain", "include", "hold", "store"],
    ["choose", "select", "decide"],
    ["describe", "explain", "discuss"],
    ["find", "identify", "detect"],
    ["improve", "optimize", "enhance"],
    ["use", "apply", "leverage"],
    ["problem", "issue", "challenge"],
    ["secure", "protect", "safeguard"],
    ["test", "validate", "verify"],
    ["data", "information"],
    ["fast", "quick", "rapid"],
    ["reliable", "robust", "resilient"],
    ["measure", "metric", "track"],
    ["result", "outcome", "impact"],
    ["requirement", "need", "specification"],
    ["team", "collaborate", "cooperate"],
    ["example", "instance", "case"],
    ["design", "architecture", "structure"],
    ["performance", "speed", "efficiency"],
    ["list", "lists"],
    ["node", "element", "item", "value"],
    ["remove", "extract", "pop", "dequeue"],
    ["smallest", "minimum", "lowest"],
    ["sorted", "ordered"],
  ];
  const canonicalWords = new Map<string, string>();
  synonymGroups.forEach(([canonical, ...synonyms]) => {
    for (const word of [canonical, ...synonyms]) canonicalWords.set(word, canonical);
  });
  const normalizeWord = (word: string) => {
    let root = word;
    if (word.endsWith("ies") && word.length > 5) root = `${word.slice(0, -3)}y`;
    else if (word.endsWith("ing") && word.length > 6) root = word.slice(0, -3);
    else if (word.endsWith("s") && !/(?:ss|us|is|ous)$/.test(word) && word.length > 4) {
      root = word.slice(0, -1);
    }
    return canonicalWords.get(root) ?? root;
  };
  const tokenize = (text: string) => (text.match(/[a-z][a-z0-9+#.-]{3,}/g) ?? [])
    .map((word) => word.replace(/[.-]+$/g, ""))
    .filter((word) => word.length >= 4);
  const scoringReference = expected?.answer ?? idealAnswer;
  const keyIdeas = Array.from(new Set(
    tokenize(scoringReference.toLowerCase())
      .filter((word) => !ignored.has(word))
      .map(normalizeWord)
  ));
  const answerWords = new Set(tokenize(answer.toLowerCase()).map(normalizeWord));
  const covered = keyIdeas.filter((word) => answerWords.has(word));
  const missingIdeas = keyIdeas.filter((word) => !answerWords.has(word));
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const coverage = keyIdeas.length ? covered.length / keyIdeas.length : 0;
  const score = Math.max(1, Math.min(10, Math.round(coverage * 7 + Math.min(wordCount / 60, 1) * 3)));

  return {
    score,
    strengths: covered.length
      ? [`Your answer included relevant ideas such as ${covered.slice(0, 3).join(", ")}.`]
      : ["You attempted the question; add role-specific ideas to make your answer stronger."],
    missing: missingIdeas.length
      ? missingIdeas.slice(0, 4).map((idea) => `Consider covering ${idea}.`)
      : ["Add a specific example and explain its outcome."],
    improved_answer: idealAnswer,
    tip: "This offline score checks answer length and key-concept overlap, including common synonyms. Add a concrete example, your actions, and the result.",
  };
}

export function saveLocalSessionResult(
  score: number,
  session: {
    sessionId?: string;
    role: string;
    level: string;
    questionCount?: number;
    durationSec?: number;
    turns: Array<{
      question: string;
      answer: string;
      category?: string;
      feedback: { score: number; missing?: string[] };
    }>;
  }
) {
  try {
    const history = JSON.parse(window.localStorage.getItem("interview-history") ?? "[]");
    if (!Array.isArray(history)) throw new Error("Saved score history is not a list");
    const records = readLocalSessionRecords();
    const savedSession: SavedPracticeSession = {
      id: session.sessionId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session.sessionId)
        ? session.sessionId
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      role: session.role,
      level: session.level,
      score,
      questionCount: session.questionCount ?? session.turns.length,
      completedAt: new Date().toISOString(),
      durationSec: session.durationSec ?? 0,
      turns: session.turns.map((turn) => ({
        question: turn.question,
        answer: turn.answer,
        score: turn.feedback.score,
        category: turn.category,
        missing: turn.feedback.missing ?? [],
      })),
    };
    window.localStorage.setItem("interview-history", JSON.stringify([score, ...history]));
    window.localStorage.setItem("interview-sessions", JSON.stringify([savedSession, ...records].slice(0, 100)));

    const today = new Date().toISOString().slice(0, 10);
    const lastPractice = window.localStorage.getItem("interview-last-practice-date");
    if (lastPractice !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const streak = Number(window.localStorage.getItem("interview-streak") ?? 0);
      window.localStorage.setItem("interview-streak", String(lastPractice === yesterday ? streak + 1 : 1));
      window.localStorage.setItem("interview-last-practice-date", today);
    }
  } catch (error) {
    console.error("Could not save local practice results:", error);
    window.dispatchEvent(new CustomEvent("app-toast", {
      detail: "Practice results could not be saved on this device.",
    }));
  }
}
