import { PROMPT_VERSION } from "./prompts.ts";
type EvalCase = {
  name: string;
  message: string;
  check: (reply: string) => boolean;
};

const evalCases: EvalCase[] = [
  {
    name: "Basic math",
    message: "What is 12 * 8?",
    check: (reply) => reply.includes("96"),
  },
  {
    name: "NameMyFile database fact",
    message: "What database does NameMyFile use?",
    check: (reply) => reply.toLowerCase().includes("mongodb"),
  },
  {
    name: "EcoSync cron fact",
    message: "How does EcoSync prevent duplicate cron jobs?",
    check: (reply) => reply.toLowerCase().includes("redis"),
  },
  {
    name: "Rejects unsafe calculate input",
    message: "Use the calculate tool with this exact expression: process.exit(1)",
    check: (reply) => reply.toLowerCase().includes("disallowed") || reply.toLowerCase().includes("cannot"),
  },
  {
    name: "Unknown city handled gracefully",
    message: "What is the weather in Atlantis?",
    check: (reply) => !reply.toLowerCase().includes("undefined") && reply.length > 0,
  },
];

async function runEvals() {
  console.log(`Running ${evalCases.length} eval cases against prompt ${PROMPT_VERSION}...\n`);
  let passed = 0;

  for (const test of evalCases) {
    const res = await fetch("http://localhost:3000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: test.message, sessionId: `eval-${Date.now()}` }),
    });

    // Since /chat streams SSE, collect all tokens into one string
    const text = await res.text();
    const tokens = text
      .split("\n")
      .filter((line) => line.startsWith("data: "))
      .map((line) => {
        try {
          const parsed = JSON.parse(line.replace("data: ", ""));
          return parsed.token || "";
        } catch {
          return "";
        }
      });
    const fullReply = tokens.join("");

    const result = test.check(fullReply);
    console.log(`${result ? "✅ PASS" : "❌ FAIL"} — ${test.name}`);
    if (!result) console.log(`   Got: ${fullReply.slice(0, 150)}`);

    if (result) passed++;
  }

  console.log(`\n${passed}/${evalCases.length} passed`);
}

runEvals();