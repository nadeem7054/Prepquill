type PlanTurn = {
  category?: string;
  feedback?: {
    missing?: string[];
    score?: number;
  };
};

export function buildSevenDayStudyPlan(turns: PlanTurn[]): string[] {
  const missingPoints = Array.from(new Set(
    turns.flatMap((turn) => turn.feedback?.missing ?? [])
      .filter((point): point is string => typeof point === "string" && point.trim().length > 0)
  )).slice(0, 12);
  const categoryScores = new Map<string, { score: number; count: number }>();
  for (const turn of turns) {
    const category = turn.category?.trim() || "Your target role";
    const score = turn.feedback?.score;
    if (typeof score !== "number" || !Number.isFinite(score)) continue;
    const current = categoryScores.get(category) ?? { score: 0, count: 0 };
    current.score += score;
    current.count += 1;
    categoryScores.set(category, current);
  }
  const weakestCategory = Array.from(categoryScores.entries())
    .sort((left, right) =>
      left[1].score / left[1].count - right[1].score / right[1].count
    )[0]?.[0] ?? "your target role";
  const focusList = missingPoints.length
    ? missingPoints.slice(0, 3).join("; ")
    : `core concepts in ${weakestCategory}`;

  if (!turns.length) {
    return [
      "Day 1: Choose a target role and review its core skills.",
      "Day 2: Practice one concise project story using Situation, Task, Action, Result.",
      "Day 3: Solve two role-relevant problems and explain your approach aloud.",
      "Day 4: Review a system or process design and discuss trade-offs.",
      "Day 5: Practice behavioral questions with specific evidence.",
      "Day 6: Complete a short timed mock interview.",
      "Day 7: Review your answers, note improvements, and repeat the hardest question.",
    ];
  }

  return [
    `Day 1: Review these missing points from your answers: ${focusList}.`,
    `Day 2: Study ${weakestCategory}; write a short explanation for each key concept you missed.`,
    `Day 3: Practice two questions in ${weakestCategory} and include a concrete example in each answer.`,
    "Day 4: Revisit your lowest-scoring answer; add your individual actions, trade-offs, and measurable result.",
    `Day 5: Answer questions about ${focusList} aloud, then check whether each missing point is covered.`,
    "Day 6: Complete a timed mock interview and keep each answer structured and specific.",
    "Day 7: Retake the weakest questions and compare scores and missing points with this session.",
  ];
}
