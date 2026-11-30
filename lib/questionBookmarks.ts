import type { PrepQuestion } from "./prepQuestions";

const BOOKMARKS_KEY = "bookmarked-questions";

export function readQuestionBookmarks(items: readonly PrepQuestion[]): string[] {
  const saved = window.localStorage.getItem(BOOKMARKS_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved question bookmarks are not a list");
  }

  return Array.from(new Set(parsed.flatMap((item) => {
    if (typeof item === "string") return [item];
    return typeof item === "number" && Number.isInteger(item) && items[item]
      ? [items[item].question]
      : [];
  })));
}

export function toggleQuestionBookmark(question: string, items: readonly PrepQuestion[]): string[] {
  const current = readQuestionBookmarks(items);
  const next = current.includes(question)
    ? current.filter((item) => item !== question)
    : [...current, question];
  writeQuestionBookmarks(next);
  return next;
}

export function writeQuestionBookmarks(questions: string[]): void {
  const next = Array.from(new Set(questions));
  window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
}
