import type { PrepCategory, PrepQuestion } from "./prepQuestions";

type CompanyPackQuestion = {
  question: string;
  answer: string;
  category: PrepCategory;
};

const COMPANY_QUESTIONS: Record<string, Array<Omit<CompanyPackQuestion, "answer">>> = {
  TCS: [
    { question: "How would you explain the difference between an array and a linked list, and when would you choose each?", category: "DSA & Core CS" },
    { question: "Describe how you would validate and handle errors in a REST API for a business application.", category: "Role specific" },
    { question: "A project deadline is at risk because a dependency is late. How would you communicate and respond?", category: "Behavioral" },
  ],
  Infosys: [
    { question: "How would you break a large programming problem into smaller, testable steps?", category: "Role specific" },
    { question: "Explain a project where you learned a new technology and how you verified your implementation.", category: "Behavioral" },
    { question: "How would you find the first non-repeating character in a string?", category: "Coding & DSA" },
  ],
  Wipro: [
    { question: "How do you diagnose a slow application when you do not yet know the bottleneck?", category: "System Design" },
    { question: "How would you test a form that accepts user-submitted data?", category: "Role specific" },
    { question: "Tell me about a time you adapted your approach after receiving feedback.", category: "Behavioral" },
  ],
  Amazon: [
    { question: "Describe a user problem you solved, the trade-offs you considered, and how you measured the outcome.", category: "Behavioral" },
    { question: "How would you design a service that remains useful when one dependency is unavailable?", category: "System Design" },
    { question: "Given a list of numbers and a target, how would you find two values that sum to the target?", category: "Coding & DSA" },
  ],
};

export const COMPANY_PACKS = Object.keys(COMPANY_QUESTIONS);

export function getCompanyPackQuestions(company: string, role: string): PrepQuestion[] {
  return (COMPANY_QUESTIONS[company] ?? []).map(({ question, category }) => ({
    question,
    category,
    answer: `For a ${role} interview, explain the core idea, give a concrete example, discuss one trade-off, and describe how you would verify the result.`,
    explanation: `Original ${company} placement-style practice question. Focus on clear reasoning and evidence from your own work.`,
  }));
}
