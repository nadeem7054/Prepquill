"use client";

import { useEffect, useRef, useState } from "react";
import { CODING_QUESTIONS } from "../../lib/codingQuestions";

type TestCase = {
  args: unknown[];
  expected: unknown;
};

type PracticeQuestion = {
  functionName: string;
  tests: TestCase[];
};

type RunResult = {
  args: unknown[];
  expected: unknown;
  actual?: unknown;
  passed: boolean;
};

type FrameMessage = {
  channel: "coding-practice-runner";
  id: number;
  type: "result" | "error";
  results?: RunResult[];
  error?: string;
};

const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    functionName: "twoSum",
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
    ],
  },
  {
    functionName: "isAnagram",
    tests: [
      { args: ["Listen", "Silent"], expected: true },
      { args: ["hello", "world"], expected: false },
    ],
  },
  {
    functionName: "containsDuplicate",
    tests: [
      { args: [[1, 2, 3, 1]], expected: true },
      { args: [[1, 2, 3, 4]], expected: false },
    ],
  },
  {
    functionName: "maxProfit",
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
    ],
  },
  {
    functionName: "productExceptSelf",
    tests: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
    ],
  },
  {
    functionName: "maxSubArray",
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[-4, -2, -7]], expected: -2 },
    ],
  },
];

const STARTERS = PRACTICE_QUESTIONS.map(
  ({ functionName }) => `function ${functionName}() {
  // Write your solution here
}`
);

function createRunnerDocument(parentOrigin: string) {
  const expectedOrigin = JSON.stringify(parentOrigin).replace(/</g, "\\u003c");
  return `<!doctype html>
<html>
<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; connect-src 'none'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">
</head>
<body>
<script>
  const expectedOrigin = ${expectedOrigin};
  const channel = "coding-practice-runner";
  let runnerWorker = null;
  window.addEventListener("message", function (event) {
    if (event.source !== parent || event.origin !== expectedOrigin) return;
    const message = event.data;
    if (!message || message.channel !== channel || message.type !== "run" ||
        typeof message.id !== "number" || typeof message.code !== "string" ||
        typeof message.functionName !== "string" || !Array.isArray(message.tests)) return;

    window.activeRunId = message.id;
    if (runnerWorker) runnerWorker.terminate();
    const config = JSON.stringify({
      functionName: message.functionName,
      tests: message.tests,
    });
    const driver = "\\nself.onmessage = function () {\\n" +
      "  try {\\n" +
      "    const config = " + config + ";\\n" +
      "    const candidate = self[config.functionName];\\n" +
      "    if (typeof candidate !== 'function') throw new Error('Define the requested function to run these tests.');\\n" +
      "    const results = config.tests.map(test => {\\n" +
      "      const actual = candidate(...test.args);\\n" +
      "      return { args: test.args, expected: test.expected, actual, passed: JSON.stringify(actual) === JSON.stringify(test.expected) };\\n" +
      "    });\\n" +
      "    self.postMessage({ type: 'result', results });\\n" +
      "  } catch (error) { self.postMessage({ type: 'error', error: String(error && error.message || error) }); }\\n" +
      "};";
    const workerUrl = URL.createObjectURL(new Blob([message.code, driver], { type: "text/javascript" }));
    try {
      runnerWorker = new Worker(workerUrl);
    } catch (error) {
      URL.revokeObjectURL(workerUrl);
      parent.postMessage({
        channel,
        id: message.id,
        type: "error",
        error: error instanceof Error ? error.message : String(error),
      }, "*");
      return;
    }
    runnerWorker.onmessage = function (workerEvent) {
      if (message.id !== window.activeRunId) return;
      const result = workerEvent.data;
      parent.postMessage({
        channel,
        id: message.id,
        type: result && result.type === "result" ? "result" : "error",
        results: result && result.results,
        error: result && result.error,
      }, "*");
      runnerWorker.terminate();
      URL.revokeObjectURL(workerUrl);
      runnerWorker = null;
    };
    runnerWorker.onerror = function (workerEvent) {
      parent.postMessage({ channel, id: message.id, type: "error", error: workerEvent.message }, "*");
      runnerWorker.terminate();
      URL.revokeObjectURL(workerUrl);
      runnerWorker = null;
    };
    runnerWorker.postMessage({ id: message.id });
  });
</script>
</body>
</html>`;
}

function formatValue(value: unknown) {
  const formatted = JSON.stringify(value);
  return formatted === undefined ? String(value) : formatted;
}

export default function CodingPracticePage() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const runIdRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [code, setCode] = useState(STARTERS[0]);
  const [frameDocument, setFrameDocument] = useState("");
  const [frameReady, setFrameReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<RunResult[] | null>(null);
  const [message, setMessage] = useState("");

  const question = CODING_QUESTIONS[selectedIndex];
  const exercise = PRACTICE_QUESTIONS[selectedIndex];

  useEffect(() => {
    setFrameDocument(createRunnerDocument(window.location.origin));
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<FrameMessage>) => {
      if (
        event.source !== iframeRef.current?.contentWindow ||
        event.origin !== "null"
      ) {
        return;
      }

      const data = event.data;
      if (
        !data ||
        data.channel !== "coding-practice-runner" ||
        data.id !== runIdRef.current ||
        !runningRef.current
      ) {
        return;
      }

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      runningRef.current = false;
      setRunning(false);
      setFrameReady(false);
      if (iframeRef.current && frameDocument) {
        iframeRef.current.srcdoc = frameDocument;
      }
      if (data.type === "result" && Array.isArray(data.results)) {
        setResults(data.results);
        setMessage("");
      } else {
        setResults(null);
        setMessage(data.error || "The code could not be run.");
      }
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, [frameDocument]);

  function runCode() {
    const frame = iframeRef.current;
    if (!frame || !frameReady || running) return;
    if (!code.trim()) {
      setMessage("Enter a JavaScript solution before running the tests.");
      setResults(null);
      return;
    }

    const id = ++runIdRef.current;
    setResults(null);
    setMessage("");
    runningRef.current = true;
    setRunning(true);
    frame.contentWindow?.postMessage(
      {
        channel: "coding-practice-runner",
        type: "run",
        id,
        code,
        functionName: exercise.functionName,
        tests: exercise.tests,
      },
      "*"
    );
    timeoutRef.current = window.setTimeout(() => {
      if (runIdRef.current !== id) return;
      runningRef.current = false;
      setRunning(false);
      setFrameReady(false);
      setResults(null);
      setMessage("Time limit exceeded. The run was stopped.");
      timeoutRef.current = null;
      if (iframeRef.current && frameDocument) {
        iframeRef.current.srcdoc = frameDocument;
      }
    }, 1800);
  }

  function selectQuestion(index: number) {
    setSelectedIndex(index);
    setCode(STARTERS[index]);
    setResults(null);
    setMessage("");
  }

  return (
    <section style={styles.page}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>PRACTICE · JAVASCRIPT</p>
        <h1 style={styles.title}>Coding practice</h1>
        <p style={styles.subtitle}>
          Work through a problem, run the sample tests, and refine your solution.
        </p>
      </header>

      <label style={styles.label} htmlFor="coding-question">
        Choose a problem
      </label>
      <select
        id="coding-question"
        value={selectedIndex}
        disabled={running}
        onChange={(event) => selectQuestion(Number(event.target.value))}
        style={styles.select}
      >
        {CODING_QUESTIONS.slice(0, PRACTICE_QUESTIONS.length).map((item, index) => (
          <option key={item.question} value={index}>
            {item.question}
          </option>
        ))}
      </select>

      <div style={styles.workspace}>
        <section style={styles.problem}>
          <div style={styles.problemTop}>
            <span style={styles.badge}>Problem {selectedIndex + 1}</span>
            <span style={styles.category}>{question.category}</span>
          </div>
          <h2 style={styles.problemTitle}>{question.question}</h2>
          <p style={styles.hint}>
            Implement <code>{exercise.functionName}</code> and return the result.
            Each sample test calls your function with the arguments shown.
          </p>

          <h3 style={styles.sectionTitle}>Sample test cases</h3>
          <div style={styles.tests}>
            {exercise.tests.map((test, index) => (
              <article key={index} style={styles.test}>
                <strong style={styles.testTitle}>Example {index + 1}</strong>
                <div style={styles.testLine}>
                  <span>Input</span>
                  <code>{formatValue(test.args)}</code>
                </div>
                <div style={styles.testLine}>
                  <span>Expected</span>
                  <code>{formatValue(test.expected)}</code>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section style={styles.editorPanel} aria-label="JavaScript editor">
          <div style={styles.editorTop}>
            <label style={styles.editorLabel} htmlFor="javascript-editor">
              Your solution
            </label>
            <span style={styles.language}>JavaScript</span>
          </div>
          <textarea
            id="javascript-editor"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            style={styles.editor}
            aria-describedby="sandbox-note"
          />
          <div style={styles.editorBottom}>
            <span id="sandbox-note" style={styles.sandboxNote}>
              Runs locally in a restricted sandbox. Network access is disabled.
            </span>
            <button
              type="button"
              onClick={runCode}
              disabled={!frameReady || running}
              style={{
                ...styles.runButton,
                opacity: !frameReady || running ? 0.6 : 1,
              }}
            >
              {running ? "Running…" : "▶ Run"}
            </button>
          </div>
          <div aria-live="polite" style={styles.output}>
            {message && <p style={styles.error}>{message}</p>}
            {results && (
              <>
                <p style={styles.summary}>
                  {results.every((result) => result.passed)
                    ? `All ${results.length} sample tests passed.`
                    : `${results.filter((result) => result.passed).length} of ${results.length} sample tests passed.`}
                </p>
                {results.map((result, index) => (
                  <div key={index} style={styles.resultRow}>
                    <strong style={{ color: result.passed ? "#15803d" : "#b91c1c" }}>
                      {result.passed ? "✓" : "✗"} Test {index + 1}
                    </strong>
                    {!result.passed && (
                      <span>
                        Got <code>{formatValue(result.actual)}</code>; expected{" "}
                        <code>{formatValue(result.expected)}</code>
                      </span>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </section>
      </div>

      <iframe
        ref={iframeRef}
        title="Isolated JavaScript runner"
        sandbox="allow-scripts"
        srcDoc={frameDocument || undefined}
        onLoad={() => {
          if (frameDocument) setFrameReady(true);
        }}
        aria-hidden="true"
        tabIndex={-1}
        style={styles.hiddenFrame}
      />
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    maxWidth: 1180,
    margin: "0 auto",
    padding: "48px 28px 64px",
    color: "#172033",
  },
  header: { marginBottom: 28 },
  eyebrow: {
    margin: "0 0 8px",
    color: "#594be8",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.12em",
  },
  title: { margin: 0, fontSize: 38, letterSpacing: "-1px", lineHeight: 1.15 },
  subtitle: { margin: "10px 0 0", color: "#526174", fontSize: 16 },
  label: { display: "block", marginBottom: 8, fontWeight: 650 },
  select: {
    display: "block",
    width: "100%",
    maxWidth: 850,
    minHeight: 46,
    marginBottom: 24,
    padding: "9px 12px",
    border: "1px solid #d5dbe5",
    borderRadius: 10,
    background: "#fff",
    color: "#172033",
  },
  workspace: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
    alignItems: "start",
    gap: 20,
  },
  problem: {
    padding: 24,
    border: "1px solid #e0e5ec",
    borderRadius: 16,
    background: "#fff",
    boxShadow: "0 8px 26px rgba(15, 23, 42, 0.05)",
  },
  problemTop: { display: "flex", alignItems: "center", gap: 10, marginBottom: 18 },
  badge: {
    padding: "4px 9px",
    borderRadius: 99,
    background: "#efedff",
    color: "#5144d6",
    fontSize: 12,
    fontWeight: 700,
  },
  category: { color: "#667085", fontSize: 13 },
  problemTitle: { margin: "0 0 12px", fontSize: 21, lineHeight: 1.4 },
  hint: { margin: "0 0 26px", color: "#526174", lineHeight: 1.65 },
  sectionTitle: { margin: "0 0 12px", fontSize: 16 },
  tests: { display: "grid", gap: 10 },
  test: {
    padding: 13,
    border: "1px solid #e6e9ef",
    borderRadius: 10,
    background: "#f8f9fc",
  },
  testTitle: { display: "block", marginBottom: 8, fontSize: 13 },
  testLine: {
    display: "grid",
    gridTemplateColumns: "72px minmax(0, 1fr)",
    gap: 8,
    marginTop: 4,
    color: "#596579",
    fontSize: 13,
  },
  editorPanel: {
    minWidth: 0,
    overflow: "hidden",
    border: "1px solid #273449",
    borderRadius: 16,
    background: "#111827",
    boxShadow: "0 12px 30px rgba(15, 23, 42, 0.14)",
  },
  editorTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 18px",
    borderBottom: "1px solid #293548",
  },
  editorLabel: { color: "#f8fafc", fontWeight: 650 },
  language: {
    color: "#a9b5c6",
    fontSize: 12,
    padding: "3px 8px",
    border: "1px solid #3b485b",
    borderRadius: 6,
  },
  editor: {
    display: "block",
    width: "100%",
    minHeight: 340,
    resize: "vertical",
    padding: 18,
    border: 0,
    outline: "none",
    background: "#111827",
    color: "#e5e7eb",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 14,
    lineHeight: 1.65,
    tabSize: 2,
  },
  editorBottom: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "12px 16px",
    borderTop: "1px solid #293548",
  },
  sandboxNote: { color: "#a9b5c6", fontSize: 12 },
  runButton: {
    flex: "0 0 auto",
    border: 0,
    borderRadius: 9,
    padding: "9px 17px",
    background: "#6557ee",
    color: "#fff",
    fontWeight: 700,
  },
  output: { minHeight: 28, padding: "0 16px 14px", color: "#e5e7eb" },
  summary: { margin: "0 0 8px", fontWeight: 650 },
  resultRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
    color: "#cbd5e1",
    fontSize: 13,
  },
  error: { margin: "0 0 8px", color: "#fca5a5" },
  hiddenFrame: { position: "absolute", width: 0, height: 0, border: 0 },
};
