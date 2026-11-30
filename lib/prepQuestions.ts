import {
  CODING_QUESTIONS,
  SQL_QUESTIONS,
  SYSTEM_DESIGN_QUESTIONS,
} from "./codingQuestions";
import interviewQuestionBank from "./data/interviewQuestions.json";
import aiMlQuestionBank from "./data/aiMlEngineer.json";
import { getCompanyPackQuestions } from "./companyPacks";

export type PrepCategory =
  | "Experience level"
  | "Role specific"
  | "Behavioral"
  | "Coding & DSA"
  | "System Design"
  | "SQL & Databases"
  | "DSA & Core CS"
  | "AI/ML"
  | "Aptitude"
  | "Verbal"
  | "Group Discussion";

export type PrepQuestion = {
  question: string;
  answer: string;
  category: PrepCategory;
  explanation?: string;
  code?: string;
  codeLanguage?: string;
  complexity?: string;
};

const COMMON_QUESTIONS = [
  ["Tell me about yourself.", "Start with your current level and strongest relevant skill, summarize 1-2 practical achievements, and explain why this role is the next step."],
  ["Why do you want this role?", "Connect the role's responsibilities to your skills and career direction. Give one specific reason it fits your experience level."],
  ["Why should we hire you?", "Choose 2-3 skills from this role, support each with an example or project, and explain the value you would add."],
  ["What are your greatest strengths?", "Mention 2 strengths directly relevant to the role and support each with a measurable or concrete example."],
  ["What is one weakness you are working on?", "Use a real but manageable weakness, explain what you are doing to improve it, and show progress."],
  ["Where do you see yourself in five years?", "Describe growth toward deeper responsibility in this field while remaining realistic for your experience level."],
  ["Tell me about a challenging project.", "Use situation, task, action, and result: explain the challenge, your ownership, the action taken, and the outcome."],
  ["How do you handle deadlines?", "Explain how you prioritize, break work into milestones, communicate early about risks, and protect quality."],
  ["How do you handle feedback?", "Describe listening, clarifying the feedback, creating an action, and following up to confirm improvement."],
  ["How do you resolve conflict?", "Focus on facts, hear both perspectives, agree on a shared goal, and document or communicate the resolution."],
  ["Describe a mistake you made.", "Be honest, own the mistake, explain the immediate fix, and highlight the process or lesson that prevents repetition."],
  ["How do you prioritize tasks?", "Discuss impact, deadlines, dependencies, and stakeholder needs, then explain how you communicate changes."],
  ["How do you learn new technology?", "Explain your learning cycle: official documentation, a small project, testing, review, and applying the skill with a team."],
  ["Describe your teamwork style.", "Show that you communicate clearly, share context, ask for help early, deliver commitments, and respect others' expertise."],
  ["How do you manage pressure?", "Describe a calm framework: clarify the goal, rank work, use a checklist, communicate risks, and take a short reset when useful."],
  ["What motivates you?", "Link motivation to useful outcomes: solving meaningful problems, improving quality, and seeing your work help users or the team."],
  ["How do you approach new requirements?", "Clarify the outcome, ask about users and constraints, identify unknowns, estimate, and agree on an acceptance plan."],
  ["How do you keep your work quality high?", "Mention planning, peer review, testing, documentation, and learning from defects or feedback."],
  ["Describe a time you showed initiative.", "Explain what you noticed, why it mattered, the action you took without waiting, and the result."],
  ["How do you explain technical work to non-technical people?", "Use plain language, start with the user or business impact, and use a simple example before details."],
  ["How do you handle uncertainty?", "State the known facts, isolate assumptions, create the smallest safe experiment, and communicate the decision point."],
  ["How do you make decisions?", "Explain the criteria, evidence, alternatives, risk, and who needs to approve or be informed."],
  ["What does good customer or user service mean to you?", "Listen for the real need, set clear expectations, respond consistently, and verify that the solution helped."],
  ["How do you work without direct supervision?", "Describe setting goals, planning checkpoints, documenting decisions, and raising blockers early."],
  ["How do you estimate work?", "Break requirements into tasks, consider dependencies and uncertainty, compare to past work, and present a range."],
  ["Describe a successful team outcome.", "Show your individual contribution, how the team collaborated, and the measurable or concrete result."],
  ["How do you stay organized?", "Explain your task tracker, calendar, notes, prioritization method, and routine for reviewing commitments."],
  ["How do you accept criticism?", "Thank the person, restate it, ask for examples, act on it, and follow up after improvement."],
  ["What are you currently improving?", "Name one relevant skill, explain the practice or course, and describe how you apply it in a project."],
  ["Do you prefer working alone or in a team?", "Say that you can work independently and are stronger with team collaboration, then give a brief example."],
  ["How do you handle repeated work?", "Identify the repetitive step, measure the cost, automate or standardize it when useful, and preserve controls."],
  ["How do you communicate project status?", "Give concise progress, next steps, risks, decisions needed, and evidence such as a demo or metric."],
  ["How do you protect confidential information?", "Mention least-privilege access, approved tools, secure storage, and following the company's policy."],
  ["What would your previous manager say about you?", "Use only attributes you can evidence, such as reliability, curiosity, ownership, and clear communication."],
  ["How do you handle a task outside your experience?", "Clarify ownership and scope, research quickly, ask a subject-matter expert, and test the result."],
  ["How do you measure success?", "Tie success to the user's need and the team's agreed result, then add quality, time, cost, or reliability measures."],
  ["Tell me about a time you disagreed with a decision.", "State the data behind your concern, present alternatives calmly, accept the final decision, and help execute it."],
  ["How do you onboard to a new team?", "Learn the goals, architecture or process, people, standards, and most important users before choosing priorities."],
  ["What is the value of documentation?", "Explain that documentation reduces repeated questions, preserves decisions, helps onboarding, and lowers operational risk."],
  ["Do you have any questions for us?", "Ask about success in the role, team priorities, current challenges, and how performance is evaluated."],
] as const;

const ML_ROLE_TOPICS = [
  "How do you frame a machine-learning problem?",
  "How do you prevent data leakage?",
  "How do you choose an evaluation metric?",
  "How do you handle an imbalanced dataset?",
  "How do you split training and test data?",
  "How do you deploy a model safely?",
  "How do you monitor model drift?",
  "How do you evaluate bias and fairness?",
  "How do you select and tune a model?",
  "How do you turn a notebook into a reliable pipeline?",
];

const ROLE_TOPICS: Record<string, readonly string[]> = {
  "Frontend Developer": [
    "Explain the rendering lifecycle in your primary frontend framework.",
    "How do you make a page responsive and accessible?",
    "How do you optimize frontend performance?",
    "How do you manage frontend state?",
    "How do you test UI components?",
    "How do you prevent layout shifts?",
    "Explain semantic HTML and why it matters.",
    "How do you handle API errors in a UI?",
    "How do you structure a reusable component?",
    "How do you debug a browser issue?"
  ],
  "Backend Developer": [
    "How do you design a REST API?",
    "How do you secure authentication and authorization?",
    "How do you prevent SQL or command injection?",
    "How do you handle database transactions?",
    "How do you improve API performance?",
    "How do you design for horizontal scaling?",
    "How do you use caching safely?",
    "How do you handle background jobs and retries?",
    "How do you log and monitor backend services?",
    "How would you diagnose a production incident?"
  ],
  "Full Stack Developer": [
    "How do you choose frontend and backend technologies?",
    "How do you design a feature across the full stack?",
    "How do you share types or contracts across a system?",
    "How do you handle authentication end to end?",
    "How do you validate data at every boundary?",
    "How do you troubleshoot across client and server?",
    "How do you decide what belongs in the frontend or backend?",
    "How do you deploy a full-stack application?",
    "How do you test integrations?",
    "How do you maintain a full-stack codebase?"
  ],
  "Data Analyst": [
    "How do you validate that data is accurate?",
    "Explain your process for analyzing a business problem.",
    "How do you handle missing data?",
    "How do you choose the right visualization?",
    "How do SQL joins affect a result?",
    "How do you identify outliers?",
    "How do you avoid a misleading dashboard?",
    "How do you measure a campaign or experiment?",
    "How do you explain analysis to stakeholders?",
    "How do you clean and document a dataset?"
  ],
  "ML Engineer": ML_ROLE_TOPICS,
  "AI/ML Engineer": ML_ROLE_TOPICS,
  "DSA & Core CS": [],
  "QA Tester": [
    "How do you create a test plan?",
    "How do you write a strong test case?",
    "How do you prioritize testing?",
    "What belongs in an automated test suite?",
    "How do you reproduce an intermittent defect?",
    "How do you test APIs?",
    "How do you handle a defect in production?",
    "How do you test security-sensitive flows?",
    "How do you measure test quality?",
    "How do you improve testing in an agile team?"
  ]
};

function roleAnswer(role: string, level: string, question: string): string {
  const roleAnswers: Record<string, Record<string, string>> = {
    "Frontend Developer": {
      "Explain the rendering lifecycle in your primary frontend framework.": "In React, rendering begins when state or props change. React creates a virtual representation of the UI, updates the component tree, runs appropriate effects after the DOM updates, and applies cleanup when dependencies or components change. I avoid unnecessary renders by keeping state close to where it is used and memoizing only when profiling shows a problem.",
      "How do you make a page responsive and accessible?": "I use semantic HTML, responsive layouts with flexible grids and media queries, and visible keyboard focus states. I add meaningful labels and alternative text, manage ARIA attributes only when native elements cannot express the behavior, and test with the keyboard and at different screen sizes.",
      "How do you optimize frontend performance?": "I first measure the page with browser profiling and Core Web Vitals. Then I reduce bundle size, defer nonessential JavaScript, resize and lazily load images, remove unnecessary renders, cache stable data, and avoid large layout shifts. I verify every optimization against real performance measurements.",
      "How do you manage frontend state?": "I keep server data in a query or cache library, local UI state inside the component, and share only genuinely global state through a small store or context. This reduces synchronization issues and makes component behavior easier to test.",
      "How do you test UI components?": "I test behavior rather than implementation: rendering user-visible states, using the keyboard, submitting forms, and mocking external services. I use unit tests for logic, component tests for interactions, and an end-to-end test for the critical flow.",
      "How do you prevent layout shifts?": "I reserve the final dimensions of images and dynamic components, preload important fonts, avoid inserting content above existing content, and use skeleton or fixed-size containers. I also measure Cumulative Layout Shift in the browser.",
      "Explain semantic HTML and why it matters.": "Semantic HTML uses elements that describe their purpose, such as main, article, nav, button, and table. It improves accessibility, keyboard behavior, SEO, maintainability, and browser defaults without requiring extra JavaScript or ARIA.",
      "How do you handle API errors in a UI?": "I preserve the existing page state, show a clear error that explains what failed, provide a retry or recovery action when appropriate, and avoid exposing technical details. I also log the request context without sensitive data and handle loading, empty, and error states separately.",
      "How do you structure a reusable component?": "I define a clear public API, keep it focused on one responsibility, and keep implementation details private. The component accepts the data and callbacks it needs, works in the states its caller supports, and includes accessible behavior and tests.",
      "How do you debug a browser issue?": "I reproduce it consistently, confirm the browser and viewport, and inspect the console, network requests, and rendered DOM. Then I isolate the smallest failing step, inspect state or source maps, apply one fix, and verify it across the affected browsers."
    },
    "Backend Developer": {
      "How do you design a REST API?": "I identify stable resources and operations, use consistent HTTP methods and status codes, validate input, version the contract when necessary, and return predictable JSON errors. I also document pagination, filtering, authentication, and rate limits.",
      "How do you secure authentication and authorization?": "I use an established authentication provider or library, enforce HTTPS, validate and rotate credentials, and separate authentication from permission checks. Authorization is enforced on every protected operation, preferably server-side with least-privilege roles.",
      "How do you prevent SQL or command injection?": "I use parameterized queries or ORM query APIs, never concatenate untrusted input into SQL or shell commands, and allow only validated values for structural choices. Database accounts also receive least-privilege permissions.",
      "How do you handle database transactions?": "I place all operations that must succeed together inside one transaction and keep it short. I apply explicit isolation and retry policies for safe transient failures, and I validate the transaction outcome before returning success.",
      "How do you improve API performance?": "I profile latency and database queries, add indexes only for confirmed access patterns, reduce payload sizes, batch or parallelize independent work, and use caching where freshness rules allow it. I also use pagination and load testing.",
      "How do you design for horizontal scaling?": "I keep application instances stateless, store shared state in a scalable service, use distributed locks only where necessary, and make jobs idempotent. I place load balancing, health checks, and safe rollouts in the deployment process.",
      "How do you use caching safely?": "I define a clear cache key and freshness policy, set reasonable expiration, and prevent sensitive data leakage. I also handle cache stampedes and invalidation explicitly and monitor cache hit and miss rates.",
      "How do you handle background jobs and retries?": "I place durable work on a queue, give jobs stable identifiers, make processing idempotent, and retry transient failures with exponential backoff. Permanent failures go to a dead-letter queue or alert for manual review.",
      "How do you log and monitor backend services?": "I emit structured logs with request and trace identifiers, avoid secrets and personal data, and add metrics for latency, errors, saturation, and queue depth. Alerts use symptoms and escalation thresholds rather than noisy raw logs.",
      "How would you diagnose a production incident?": "I establish impact and a timeline, preserve evidence, reduce user impact, and inspect traces, metrics, logs, and recent changes. After recovery, I document root cause, contributing factors, and corrective actions."
    },
    "Data Analyst": {
      "How do you validate that data is accurate?": "I check source definitions, record counts, duplicates, nulls, ranges, and totals against a trusted control or previous period. I document transformations and communicate assumptions before using the result for a decision.",
      "Explain your process for analyzing a business problem.": "I clarify the decision, identify the relevant metric and population, inspect data quality, explore patterns, test hypotheses, and validate the result. I finish with a concise recommendation and its limitations.",
      "How do you handle missing data?": "I determine whether values are absent, unknown, or structurally missing. I quantify the pattern, inspect its relationship to the outcome, choose an appropriate treatment, and document the effect on the final analysis.",
      "How do you choose the right visualization?": "I select by the question: trend lines for time, bars for comparison, scatter plots for relationships, and tables when exact values matter. I remove visual clutter and label units and time ranges clearly.",
      "How do SQL joins affect a result?": "An inner join keeps matches from both tables, a left join keeps all left rows, and outer joins preserve unmatched rows. I check join keys and cardinality because duplicate or missing keys can inflate or remove records.",
      "How do you identify outliers?": "I first verify that the value is valid and not a parsing or extraction error. Then I use a domain threshold or distribution method and compare the result against context before deciding whether to investigate or exclude it.",
      "How do you avoid a misleading dashboard?": "I use consistent definitions and periods, show denominators and confidence where relevant, avoid truncated axes, and separate correlation from causation. I also test the dashboard with actual stakeholders.",
      "How do you measure a campaign or experiment?": "I define the primary metric and population, split or randomize when valid, calculate the expected and observed impact, and account for seasonality or confounding variables. I report uncertainty rather than a single claim.",
      "How do you explain analysis to stakeholders?": "I lead with the decision or finding, show a small amount of supporting evidence, explain methodology briefly, and state the limitations. I also give a concrete next step.",
      "How do you clean and document a dataset?": "I preserve the raw data, record each transformation, standardize identifiers and formats, validate key rules, and provide a data dictionary. I also version the cleaning process so it can be rerun."
    },
    "ML Engineer": {
      "How do you frame a machine-learning problem?": "I identify the target, users, success metric, baseline, data available, and cost of an error. I then decide whether supervised or unsupervised learning is appropriate and define an offline and online evaluation plan.",
      "How do you prevent data leakage?": "I build each train and test split by the real usage boundary, such as time or user, and fit preprocessing only on training data. I exclude future, target-derived, or identifier fields from features.",
      "How do you choose an evaluation metric?": "I start with the business cost of false positives and false negatives, then choose a metric that represents that cost. Accuracy may be insufficient for imbalanced or asymmetric problems.",
      "How do you handle an imbalanced dataset?": "I inspect the class distribution and real-world cost, choose a suitable metric, and improve the data or evaluation before relying on resampling. If resampling is useful, I apply it only within training folds.",
      "How do you split training and test data?": "I use a representative test set that matches future usage. For time series I use chronological splits, and for grouped data I keep each user or entity in one partition.",
      "How do you deploy a model safely?": "I package the model and preprocessing together, validate schema and input ranges, stage the release, and use shadow, canary, or rollback plans. I monitor both technical and prediction-quality metrics.",
      "How do you monitor model drift?": "I monitor input distributions, prediction distributions, data quality, latency, and ground-truth performance where available. Alerts trigger investigation and, if justified, retraining or rollback.",
      "How do you evaluate bias and fairness?": "I define the protected groups relevant to the domain, measure performance and error rates across them, inspect representation and labels, and involve stakeholders. I document limitations and mitigation decisions.",
      "How do you select and tune a model?": "I establish a simple baseline, compare a few relevant models on the same validation protocol, and tune only a small set of parameters. Final performance is reported on a test set that was not used for tuning.",
      "How do you turn a notebook into a reliable pipeline?": "I move configuration and reusable logic into versioned modules, make data and training steps reproducible, add validation and tests, and package artifacts with their metadata and environment."
    },
    "QA Tester": {
      "How do you create a test plan?": "I identify the requirements, users, environments, dependencies, risks, entry and exit criteria, responsible roles, and test types. I prioritize scenarios by likelihood and impact and keep the plan easy to update.",
      "How do you write a strong test case?": "I give the test a clear objective and data, describe one controlled setup and user action, and define an observable expected result. I include relevant negative and boundary scenarios.",
      "How do you prioritize testing?": "I prioritize core user flows, high-risk areas, recently changed code, integrations, and defects with severe impact. I use time and coverage constraints to choose the remaining coverage.",
      "What belongs in an automated test suite?": "I automate stable, repeatable checks that provide fast feedback, especially critical user journeys, API contracts, and calculation or validation logic. Exploratory, visual, usability, and highly unstable checks may remain manual.",
      "How do you reproduce an intermittent defect?": "I collect exact steps, environment, timing, logs, and variability, then reduce it to the smallest reproducible case. I instrument or isolate the likely dependency and run repeated tests with controlled data.",
      "How do you test APIs?": "I test valid and invalid inputs, authentication and authorization, status codes, response contracts, pagination, idempotency, timeouts, and service dependencies. I also verify database effects when necessary.",
      "How do you handle a defect in production?": "I confirm severity and user impact, collect evidence, coordinate with engineering and operations, and verify the fix in the affected environment. I add a regression test and document the root cause and prevention action.",
      "How do you test security-sensitive flows?": "I test authentication, session handling, authorization by role, data isolation, input encoding, rate limits, and sensitive-data exposure. I use approved security tools and follow the application's threat model.",
      "How do you measure test quality?": "I track escaped defects, defect detection time, regression coverage, test stability, build feedback time, and change-related failures. Coverage is a supporting signal, not the sole measure.",
      "How do you improve testing in an agile team?": "I work with the team during requirement refinement, identify acceptance tests early, keep automation close to the code, review failures quickly, and use retrospectives to remove flaky or low-value checks."
    }
  };

  const answerRole = role === "AI/ML Engineer" ? "ML Engineer" : role;
  const answer = roleAnswers[answerRole]?.[question];
  if (answer) return answer;

  const levelContext =
    level === "Fresher"
      ? "I am building a strong foundation through focused study and practical projects."
      : level === "Junior (1-3 yrs)"
        ? "My experience is focused on practical implementation, verification, and learning from senior teammates."
        : "I approach this area with ownership, business context, measurable outcomes, and guidance for the broader team.";
  return `As a ${role}, I work through this by defining the requirement, choosing a reliable implementation based on evidence, testing the result, communicating tradeoffs, and measuring the outcome. ${levelContext}`;
}

const LEVEL_QUESTIONS: Record<string, readonly string[]> = {
  "Fresher": [
    "What is the difference between theory and practical experience in this role?",
    "Explain one project or assignment you completed and what you learned.",
    "How would you start a task when you do not know the full process?",
    "What basic concepts are most important for this role?",
    "How do you verify that your work is correct?",
    "How do you handle a difficult bug or unexpected result?",
    "What tools have you used for this role?",
    "How do you ask for help effectively?",
    "What is your approach to learning a codebase or process?",
    "How would you explain your strongest skill to an interviewer?"
  ],
  "Junior (1-3 yrs)": [
    "Which project have you owned from requirements to delivery?",
    "How do you balance speed and quality in delivery?",
    "What is a technical or process tradeoff you have chosen?",
    "How do you review or improve another person's work?",
    "How do you estimate a task with some unknowns?",
    "When should you refactor working code?",
    "How do you handle an urgent production request?",
    "How do you identify the root cause of a recurring issue?",
    "How do you communicate implementation risks to a team?",
    "What technical decision are you prepared to defend?"
  ],
  "Mid (3-5 yrs)": [
    "How do you lead a feature from discovery through release?",
    "How do you decide when an architecture needs to change?",
    "How do you balance stakeholder priorities with technical sustainability?",
    "How do you mentor or unblock junior teammates?",
    "How do you reduce operational risk in a major change?",
    "How do you align a technical plan with business outcomes?",
    "How do you conduct a useful design review?",
    "How do you identify and retire unnecessary complexity?",
    "How do you define ownership across a team or system?",
    "How do you measure whether a system or process is successful?"
  ]
};

const LEVEL_ANSWERS: Record<string, readonly string[]> = {
  Fresher: [
    "I connect the role's fundamentals to a small project, explain the choices I made, and describe what I would improve after testing it.",
    "I would describe the goal, my specific contribution, one challenge I solved, and the result, then explain the skill I gained.",
    "I clarify the expected outcome, review examples or documentation, break the work into small steps, and ask a focused question if a blocker remains.",
    "The most important concepts are the role's core tools, problem-solving basics, and how to verify the result; I am strengthening each through regular practice.",
    "I compare the result with the requirements, test normal and edge cases, and ask someone to review it when the consequences of an error are significant.",
    "I reproduce the problem, check the inputs and recent changes, isolate one cause at a time, and document the fix so I can explain what I learned.",
    "I have used tools such as version control, an editor, documentation, and role-specific testing or analysis tools; I choose each to make my work repeatable.",
    "I first explain what I tried, share the exact error or evidence, and ask a specific question so a teammate can guide me without repeating my investigation.",
    "I start by understanding the project structure and conventions, run the existing workflow, trace one small feature end-to-end, and record unfamiliar terms.",
    "My strongest skill is structured problem-solving: I clarify the goal, practice with real examples, and verify the outcome before calling work complete.",
  ],
  "Junior (1-3 yrs)": [
    "I owned a feature from clarification through release: I agreed on acceptance criteria, implemented and tested it, shared progress, and checked the result against the original need.",
    "I protect quality on high-risk behavior first, deliver a small working slice, and communicate tradeoffs early if the schedule changes.",
    "I compare options against user impact, complexity, and maintenance cost, explain the tradeoff to the team, and review whether the decision worked.",
    "I review against agreed standards, explain specific risks with examples, and suggest a practical improvement while respecting the author's context.",
    "I split the task into known work and unknowns, estimate each part using similar tasks, and make the uncertainty and dependencies explicit.",
    "I refactor when repeated changes or defects show that the current structure is slowing delivery, and I keep the change covered by focused tests.",
    "I confirm impact and urgency, stabilize the affected flow, share an honest estimate, and coordinate a safe fix rather than skipping validation.",
    "I compare a failing example with a successful one, inspect logs and recent changes, and use a regression test to verify the underlying cause is addressed.",
    "I describe the risk, its likelihood and impact, and one or two options with their costs so the team can make a timely decision.",
    "I defend the decision with the requirement, evidence from a prototype or test, and the alternatives considered; I also explain what new evidence would change my view.",
  ],
  "Mid (3-5 yrs)": [
    "I align stakeholders on the outcome and constraints, shape milestones with clear owners, and monitor delivery, quality, and adoption through release.",
    "I change architecture when evidence shows that reliability, delivery speed, or operating cost is persistently affected; I propose incremental options and measurable success criteria.",
    "I make priorities visible, quantify the cost of delay and technical risk, and agree on a phased plan that protects the most important business outcomes.",
    "I identify the teammate's blocker, clarify the smallest useful next step, share context rather than taking ownership away, and follow up on their progress.",
    "I map the change's failure modes and dependencies, use staged rollout and rollback criteria, and monitor leading indicators before expanding exposure.",
    "I translate the business goal into technical measures, present viable options and their costs, and confirm the plan with affected teams before committing.",
    "I frame the decision and constraints, invite focused feedback from relevant disciplines, record unresolved risks, and assign owners to the next actions.",
    "I identify complexity that no longer supports a user or operational need, validate its removal with usage and incident evidence, and migrate incrementally.",
    "I assign ownership around clear interfaces and decision rights, document escalation paths, and revisit boundaries when handoffs or incidents reveal gaps.",
    "I agree on outcome metrics before delivery, establish a baseline, review operational and user feedback, and adjust the system when evidence misses the target.",
  ],
};

function directLevelAnswer(level: string, question: string): string {
  const questions = LEVEL_QUESTIONS[level] ?? LEVEL_QUESTIONS.Fresher;
  const answers = LEVEL_ANSWERS[level] ?? LEVEL_ANSWERS.Fresher;
  const index = questions.indexOf(question);
  const answer = answers[index];
  if (!answer) {
    throw new Error(`Missing sample answer for experience question: ${question}`);
  }
  return answer;
}

function importedRoleQuestions(role: string, level: string): PrepQuestion[] {
  const roleIds: Record<string, string> = {
    "Frontend Developer": "frontend",
    "Backend Developer": "backend",
    "Full Stack Developer": "fullstack",
    "DSA & Core CS": "dsa_core",
  };
  const roleId = roleIds[role];
  const sourceRole = interviewQuestionBank.roles.find((item) => item.id === roleId);
  if (!sourceRole) return [];

  const sourceLevel = level === "Fresher"
    ? "fresher"
    : level === "Junior (1-3 yrs)"
      ? "1_year"
      : "2_year";

  return sourceRole.levels[sourceLevel].map((item) => {
    const code = "code" in item && typeof item.code === "string" ? item.code : undefined;
    const codeLanguage = "language" in item && typeof item.language === "string"
      ? item.language
      : undefined;
    return {
      question: item.question,
      answer: item.answer,
      category: roleId === "dsa_core" ? "DSA & Core CS" : "Role specific",
      explanation: code
        ? "Explain why this example fits the question, then describe its trade-offs and how you would verify it."
        : "Connect the key concepts to a practical example and explain the trade-offs behind your approach.",
      code,
      codeLanguage,
    };
  });
}

function importedAiMlQuestions(role: string, level: string): PrepQuestion[] {
  if (role !== "ML Engineer" && role !== "AI/ML Engineer") return [];

  const sourceLevel = level === "Fresher"
    ? "beginner"
    : level === "Junior (1-3 yrs)"
      ? "intermediate"
      : "advanced";

  return aiMlQuestionBank.questions
    .filter((item) => item.level === sourceLevel)
    .map((item) => {
      const code = "code" in item && typeof item.code === "string" ? item.code : undefined;
      return {
        question: item.question,
        answer: item.answer,
        category: "AI/ML",
        explanation: `Topic: ${item.topic}. Explain the assumptions, evaluation approach, and trade-offs.`,
        code,
        codeLanguage: code ? "Python" : undefined,
      };
    });
}

export function buildPrepQuestions(role: string, level: string, company = ""): PrepQuestion[] {
  const activeRole = ROLE_TOPICS[role] ? role : "Full Stack Developer";
  const roleQuestions = ROLE_TOPICS[activeRole];
  const levelQuestions = LEVEL_QUESTIONS[level] ?? LEVEL_QUESTIONS["Fresher"];

  const combined: PrepQuestion[] = [
    ...levelQuestions.map((question) => ({
      question,
      answer: directLevelAnswer(level, question),
      category: "Experience level" as const
    })),
    ...roleQuestions.map((question) => ({
      question,
      answer: roleAnswer(activeRole, level, question),
      category: "Role specific" as const
    })),
    ...COMMON_QUESTIONS.map(([question]) => ({
      question,
      answer: directCommonAnswer(question, activeRole, level),
      category: "Behavioral" as const
    }))
  ];

  const withExplanation = combined.map((item) => ({
    ...item,
    explanation: item.explanation ?? explanationForCategory(item.category),
  }));
  const codingQuestions = CODING_QUESTIONS.map((item) => ({
    ...item,
    codeLanguage: item.code ? "JavaScript" : undefined,
  }));
  const sqlQuestions = SQL_QUESTIONS.map((item) => ({
    ...item,
    codeLanguage: item.code ? "SQL" : undefined,
  }));
  const aptitudeQuestions: PrepQuestion[] = [
    {
      question: "A product costs 800 after a 20% discount. What was its original price?",
      answer: "The discounted price is 80% of the original, so the original price is 800 divided by 0.8, which is 1000.",
      category: "Aptitude",
    },
    {
      question: "A team completes 3/5 of a task in 6 days at a constant rate. How many days will the full task take?",
      answer: "The rate is one tenth of the task per day, so the full task takes 10 days.",
      category: "Aptitude",
    },
    {
      question: "A bag contains 3 red and 2 blue tokens. What is the probability of drawing a red token?",
      answer: "There are 5 equally likely tokens and 3 are red, so the probability is 3/5.",
      category: "Aptitude",
    },
    {
      question: "The ratio of engineers to designers is 2:3. If the team has 40 people, how many are designers?",
      answer: "The ratio has 5 total parts, so each part represents 8 people. The designers make up 3 parts, or 24 people.",
      category: "Aptitude",
    },
    {
      question: "What is the average of 12, 15, 18, and 25?",
      answer: "Add the values to get 70, then divide by 4. The average is 17.5.",
      category: "Aptitude",
    },
    {
      question: "A train 120 metres long passes a platform 180 metres long at 54 km/h. How many seconds does it take?",
      answer: "The train covers 120 + 180 = 300 metres. At 54 km/h, its speed is 15 metres per second, so it takes 300 / 15 = 20 seconds.",
      category: "Aptitude",
    },
    {
      question: "Five workers finish a job in 12 days. At the same rate, how long would 8 workers take?",
      answer: "The job requires 5 x 12 = 60 worker-days. With 8 workers, it takes 60 / 8 = 7.5 days.",
      category: "Aptitude",
    },
    {
      question: "A product is bought for 600 and sold for 750. What is the profit percentage?",
      answer: "The profit is 750 - 600 = 150. Divide by the cost price and multiply by 100: 150 / 600 x 100 = 25%.",
      category: "Aptitude",
    },
    {
      question: "A car travels 150 km in 2.5 hours. What is its average speed?",
      answer: "Average speed is distance divided by time: 150 / 2.5 = 60 km/h.",
      category: "Aptitude",
    },
  ];
  const verbalQuestions: PrepQuestion[] = [
    {
      question: "Rewrite this sentence clearly: 'Due to the fact that the service was down, users were unable to login.'",
      answer: "Because the service was down, users could not log in.",
      category: "Verbal",
    },
    {
      question: "How would you explain a technical delay to a non-technical stakeholder in two sentences?",
      answer: "State the impact in plain language, give the next action and an honest time estimate, and avoid unexplained technical terms.",
      category: "Verbal",
    },
    {
      question: "Choose the grammatically correct sentence: 'Each of the applicants have submitted a resume' or 'Each of the applicants has submitted a resume.'",
      answer: "'Each of the applicants has submitted a resume.' The subject 'each' is singular, so it takes 'has.'",
      category: "Verbal",
    },
    {
      question: "Summarize this update in one sentence: 'The release is ready, but deployment is delayed while we investigate a database issue.'",
      answer: "The release is ready, and deployment will proceed after the database issue is resolved.",
      category: "Verbal",
    },
    {
      question: "What is a concise, professional way to ask a teammate for an overdue status update?",
      answer: "Could you share the current status and any blockers when you have a moment? Please let me know if the timeline has changed.",
      category: "Verbal",
    },
    {
      question: "Replace the vague phrase 'the system is acting weird' with a clear incident report.",
      answer: "Since 10:15 AM, the dashboard has intermittently returned a 500 error for users in the EU region. The team is investigating the API logs.",
      category: "Verbal",
    },
  ];
  const groupDiscussionQuestions: PrepQuestion[] = [
    {
      question: "Group discussion: Should organizations prioritize rapid feature delivery or software reliability?",
      answer: "Present both user value and reliability risks, support your view with an example, acknowledge a counterpoint, and propose a balanced decision based on impact.",
      category: "Group Discussion",
    },
    {
      question: "Group discussion: How can AI be adopted responsibly in education?",
      answer: "Discuss learning benefits, accuracy and privacy risks, accessibility, and human oversight; recommend a measured pilot with clear evaluation criteria.",
      category: "Group Discussion",
    },
    {
      question: "Group discussion: Is remote work as effective as working from an office?",
      answer: "Compare productivity, collaboration, access, and employee well-being. A balanced position can note that effectiveness depends on the work, team practices, and clear outcome measures.",
      category: "Group Discussion",
    },
    {
      question: "Group discussion: Should college internships be mandatory?",
      answer: "Consider practical learning, fairness of access, academic workload, and internship quality. Suggest alternatives such as supervised projects for students who cannot access suitable placements.",
      category: "Group Discussion",
    },
    {
      question: "Group discussion: How should companies balance data privacy with personalization?",
      answer: "Discuss user value, informed consent, data minimization, security, and user control. Recommend collecting only necessary data and making personalization transparent and optional.",
      category: "Group Discussion",
    },
    {
      question: "Group discussion: Can economic growth and environmental sustainability support each other?",
      answer: "Consider short-term costs and long-term resilience, then discuss clean technology, efficient resource use, and credible impact measures as ways to align the goals.",
      category: "Group Discussion",
    },
  ];
  const suppliedQuestions = [
    ...importedRoleQuestions(role, level),
    ...importedAiMlQuestions(role, level),
    ...getCompanyPackQuestions(company, role),
  ];
  const allQuestions = [
    ...withExplanation,
    ...codingQuestions,
    ...SYSTEM_DESIGN_QUESTIONS,
    ...sqlQuestions,
    ...aptitudeQuestions,
    ...verbalQuestions,
    ...groupDiscussionQuestions,
    ...suppliedQuestions,
  ];
  const uniqueQuestions = new Map<string, PrepQuestion>();
  for (const item of allQuestions) {
    uniqueQuestions.set(item.question.trim().toLowerCase(), item);
  }
  return Array.from(uniqueQuestions.values());
}

function explanationForCategory(category: PrepCategory): string {
  if (category === "Aptitude") {
    return "Show the formula or reasoning in steps, then check that the answer is plausible.";
  }
  if (category === "Verbal") {
    return "Use precise, concise language and adapt the explanation to the listener.";
  }
  if (category === "Group Discussion") {
    return "State a clear position, support it with evidence, acknowledge another view, and invite constructive discussion.";
  }
  if (category === "Experience level") {
    return "Explain your own contribution in sequence, then mention one example and how you checked the result.";
  }
  if (category === "Role specific") {
    return "Connect the approach to a real requirement, explain one important trade-off, and describe how you would verify the outcome.";
  }
  return "Use a real example and make your individual actions and the result clear. A concise Situation, Task, Action, Result structure helps keep the answer specific.";
}

function directCommonAnswer(question: string, role: string, level: string): string {
  const answers: Record<string, string> = {
    "Tell me about yourself.": `I am a ${level} ${role} with a strong interest in building useful, reliable solutions. I have been developing practical skills through projects and focused learning, and I am looking for a team where I can contribute, receive feedback, and grow with real responsibility.`,
    "Why do you want this role?": `This role matches my strongest skills and the kind of work I want to develop in. It allows me to solve practical problems, improve my technical depth, and see my contribution deliver value to users and the organization.`,
    "Why should we hire you?": `I bring relevant technical foundations, a careful approach to quality, and a willingness to learn quickly. I communicate clearly, take ownership of assigned work, and use feedback to improve. I would bring steady delivery and a positive attitude to the team.`,
    "What are your greatest strengths?": `My greatest strengths are curiosity, reliability, and clear communication. I take time to understand the requirement, verify my work, and raise concerns early rather than allowing avoidable surprises.`,
    "What is one weakness you are working on?": `I have sometimes focused too much on completing a solution before checking every possible assumption. I now start with a short plan, ask clarifying questions, and review my work against the requirement and stakeholder needs.`,
    "Where do you see yourself in five years?": `I see myself becoming a trusted ${role} who owns larger features or analyses independently. I also expect to mentor newer colleagues, improve team standards, and continue developing depth in the technologies and processes used by the organization.`,
    "Tell me about a challenging project.": `On a recent project, the requirement was unclear and the available time was limited. I clarified the main outcome, divided the work into small deliverables, kept stakeholders informed, and tested each completed part. The project was delivered with the agreed scope and gave the team a repeatable approach for future work.`,
    "How do you handle deadlines?": `I break the deadline into required deliverables and milestones, identify the work that carries the greatest risk, and complete it early. I communicate progress and any changing estimate clearly so the team can decide before a deadline is at risk.`,
    "How do you handle feedback?": `I listen without becoming defensive, restate the feedback to confirm my understanding, and ask for a concrete example when needed. I then turn it into an action, practice the change, and follow up to confirm improvement.`,
    "How do you resolve conflict?": `I focus on the shared objective and the facts behind each position. I listen to the other person, explain my concern calmly, and propose an option that is measurable and reversible. If disagreement remains, I involve the appropriate decision-maker and support the final decision.`,
    "Describe a mistake you made.": `I once made an assumption instead of confirming an important requirement. The result needed rework. I corrected the deliverable, informed the affected person directly, and introduced a short requirement checklist before implementation.`,
    "How do you prioritize tasks?": `I prioritize by impact, deadline, dependency, and risk. I make the priority visible to stakeholders and check for urgent work that changes the plan, then communicate the revised sequence rather than trying to do everything silently.`,
    "How do you learn new technology?": `I begin with the official documentation and the core concepts, then build a small project that demonstrates a real use case. I test important behavior, review source or community conventions, and use the technology in a supervised team task when possible.`,
    "Describe your teamwork style.": `I communicate progress early, document decisions, ask for context when needed, and respect specialist knowledge. I also help teammates finish shared goals and make sure every contribution is visible and coordinated.`,
    "How do you manage pressure?": `I stay focused on facts and priorities. I create a short checklist, complete the highest-risk work first, maintain clear communication, and use short breaks to protect judgment. I avoid making unrealistic promises under pressure.`,
    "What motivates you?": `I am motivated by solving a real problem, seeing a clear result, and improving with each iteration. Useful feedback and visible progress also help me stay engaged.`,
    "How do you approach new requirements?": `I clarify the desired outcome, users, constraints, acceptance criteria, and dependencies. I identify unknown risks, estimate the smallest useful scope, agree on the plan, and validate progress against the original outcome.`,
    "How do you keep your work quality high?": `I follow written standards, review requirements before implementation, test both normal and edge cases, and use peer review. I also learn from defects and add checks that prevent the same issue from recurring.`,
    "Describe a time you showed initiative.": `I noticed that a repeated task was consuming team time and creating avoidable mistakes. I documented it, proposed a small improvement, tested it with real cases, and shared the result. The team could complete the task faster and with fewer errors.`,
    "How do you explain technical work to non-technical people?": `I describe the user or business outcome first, use one familiar example, and explain only the minimum technical detail needed to understand the decision. I then confirm the audience understands and invite questions.`,
    "How do you handle uncertainty?": `I separate known facts from assumptions, identify the decision or result at risk, and create a small reversible experiment or prototype. I communicate the remaining uncertainty and choose a path with clear stop conditions.`,
    "How do you make decisions?": `I define success criteria, gather reliable evidence, compare practical alternatives, and consider cost, risk, reversibility, and affected people. I document the decision and review it if the evidence changes.`,
    "What does good customer or user service mean to you?": `Good service means understanding the real need, setting accurate expectations, responding respectfully, and following through. It also means verifying that the solution helped instead of assuming it did.`,
    "How do you work without direct supervision?": `I agree on goals and checkpoints, break work into visible deliverables, document decisions, and raise blockers early. I remain accountable for the final result while asking for direction when a decision exceeds my authority.`,
    "How do you estimate work?": `I break the requirement into tasks, identify dependencies and unknowns, compare similar work, and include testing and integration time. I present a range with assumptions instead of giving false precision.`,
    "Describe a successful team outcome.": `The team combined our individual contributions into a result that met the user's need and the agreed deadline. I clarified my dependencies, delivered my part reliably, supported teammates, and helped review the final result.`,
    "How do you stay organized?": `I maintain one task list, connect work to deadlines or priorities, keep relevant notes beside each task, and review commitments regularly. This lets me protect focused work and communicate changes early.`,
    "How do you accept criticism?": `I listen carefully, thank the person for the observation, and confirm specific examples. I choose one behavior to improve, practice it, and ask for feedback again after enough time to demonstrate progress.`,
    "What are you currently improving?": `I am improving the skills that are most relevant to this role, especially practical problem solving and communication. I practice with projects or exercises and ask for feedback from experienced colleagues.`,
    "Do you prefer working alone or in a team?": `I work independently when a task requires focus, but I prefer a team for important decisions and complex delivery. Clear ownership, open communication, and regular collaboration help me combine both styles effectively.`,
    "How do you handle repeated work?": `I measure the repetition and failure risk, then standardize or automate the work only when the improvement is justified. I keep a simple manual fallback and add checks so automation remains reliable.`,
    "How do you communicate project status?": `I report the completed outcome, next milestone, remaining risks, decisions needed, and expected date or range. I use concise written or visual updates and provide evidence when available.`,
    "How do you protect confidential information?": `I follow the organization's access, storage, and communication policies. I use approved tools, share only with authorized people, avoid sensitive data in logs or examples, and report accidental exposure immediately.`,
    "What would your previous manager say about you?": `A previous manager would describe me as reliable, curious, and willing to improve. I complete commitments, ask useful questions, communicate concerns early, and help the team finish shared work.`,
    "How do you handle a task outside your experience?": `I confirm the goal and my level of ownership, learn from official documentation or a subject-matter expert, and build a small verified result before scaling it. I raise uncertain assumptions early and document what I learn.`,
    "How do you measure success?": `I measure success against the user need and agreed business outcome. I also track quality, reliability, delivery time, and rework where they are relevant.`,
    "Tell me about a time you disagreed with a decision.": `I gathered the evidence behind my concern and presented a specific alternative to the team. When the final decision was made, I confirmed the reasoning, supported the execution, and reviewed the result so future decisions could improve.`,
    "How do you onboard to a new team?": `I learn the team's goals, core systems, terminology, users, standards, and release process. I complete a small useful task early, identify who owns key decisions, and build relationships while documenting what I learn.`,
    "What is the value of documentation?": `Documentation preserves decisions, reduces repeated questions, helps new team members, supports consistent operations, and makes ownership and assumptions visible. It is most valuable when it is concise and kept current.`,
    "Do you have any questions for us?": `What would success in this role look like after six months, what are the team's current priorities, and what challenges should I expect in the first project? I would also like to understand how the team measures and supports professional growth.`
  };
  return answers[question] ?? `As a ${level} ${role}, I apply a clear goal, a practical and measurable approach, careful verification, and open communication. I adapt the final result based on feedback and evidence rather than relying only on assumptions.`;
}
