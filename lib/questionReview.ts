export type QuestionReview = {
  question: string;
  dueAt: number;
  step: number;
};

const STORAGE_KEY = "question-review-schedule";
const REVIEW_INTERVAL_DAYS = [1, 3, 7];

function readSchedule(): QuestionReview[] {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) throw new Error("Saved review schedule is not a list");
  return parsed.filter((item): item is QuestionReview =>
    Boolean(
      item &&
      typeof item === "object" &&
      typeof item.question === "string" &&
      typeof item.dueAt === "number" &&
      Number.isInteger(item.step) &&
      item.step >= 0 &&
      item.step <= 2
    )
  );
}

export function getDueLocalReviews(now = Date.now()): string[] {
  return readSchedule()
    .filter((item) => item.dueAt <= now)
    .sort((left, right) => left.dueAt - right.dueAt)
    .map((item) => item.question);
}

export function scheduleLocalReview(
  question: string,
  score: number | null,
  bookmarked: boolean
): void {
  const schedule = readSchedule();
  const existing = schedule.find((item) => item.question === question);
  if (!bookmarked && score !== null && score >= 6 && existing?.step === 2) {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(schedule.filter((item) => item.question !== question))
    );
    return;
  }
  if (!bookmarked && score !== null && score >= 6 && !existing) return;

  const step = existing
    ? score === null ? existing.step : Math.min(existing.step + 1, 2)
    : 0;
  const dueAt = Date.now() + REVIEW_INTERVAL_DAYS[step] * 24 * 60 * 60 * 1000;
  const next = schedule.filter((item) => item.question !== question);
  next.push({ question, dueAt, step });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
