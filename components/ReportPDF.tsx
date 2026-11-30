"use client";

type ReportTurn = {
  question: string;
  answer: string;
  feedback: {
    score: number;
    improved_answer: string;
    missing?: string[];
  };
};

export default function ReportPDFLink({
  role,
  level,
  turns,
  avgScore,
}: {
  role: string;
  level: string;
  turns: ReportTurn[];
  avgScore: number;
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      aria-label={`Print or save PDF report for ${role}, ${level}`}
      title={`${turns.length} answers · ${avgScore}% total score`}
      className="secondary-button"
    >
      Print / Save PDF
    </button>
  );
}
