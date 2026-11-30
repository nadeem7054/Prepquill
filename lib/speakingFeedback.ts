export type SpeakingFeedback = {
  wordCount: number;
  fillerCount: number;
  wordsPerMinute: number | null;
};

export function getSpeakingFeedback(
  answer: string,
  durationMs?: number
): SpeakingFeedback {
  const words = answer.trim().match(/\S+/g) ?? [];
  const fillers = answer.match(/\b(?:um+|uh+|erm+|like|you know|actually|basically|literally|matlab|toh)\b/gi) ?? [];
  const wordsPerMinute = durationMs && durationMs > 0
    ? Math.round(words.length * 60000 / durationMs)
    : null;
  return {
    wordCount: words.length,
    fillerCount: fillers.length,
    wordsPerMinute,
  };
}
