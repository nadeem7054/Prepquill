import { NextResponse } from "next/server";
import { askJSON } from "@/lib/gemini";
import { buildSevenDayStudyPlan } from "@/lib/studyPlan";

export async function POST(req: Request) {
  const { sessionId, role, level, turns } = await req.json();

  // If we have turns with scores, compute locally (faster + no extra API call)
  if (turns && Array.isArray(turns) && turns.length > 0) {
    const total = turns.reduce((sum: number, t: any) => sum + (t.feedback?.score ?? 0), 0);
    const avg = turns.length ? total / turns.length : 0;
    const overallScore = Math.round(avg * 10);

    const strengths: string[] = [];
    const weak: string[] = [];
    turns.forEach((t: any) => {
      if (t.feedback?.strengths) strengths.push(...t.feedback.strengths);
      if (t.feedback?.missing) weak.push(...t.feedback.missing);
    });

    const uniq = (arr: string[]) => Array.from(new Set(arr)).slice(0, 5);

    return NextResponse.json({
      overall_score: overallScore,
      top_strengths: uniq(strengths),
      weak_areas: uniq(weak),
      study_plan: buildSevenDayStudyPlan(turns),
    });
  }

  // Fallback: use Gemini to generate a report
  try {
    const prompt = `You are an interview coach. The candidate practiced for a ${level} ${role} position.
Session ID: ${sessionId}
Generate a brief final report. Return ONLY JSON:
{
  "overall_score": <0-100>,
  "top_strengths": ["..."],
  "weak_areas": ["..."],
  "study_plan": ["..."]
}`;

    const result = await askJSON(prompt);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: "Report generation failed" },
      { status: 500 }
    );
  }
}
