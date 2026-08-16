import OpenAI from "openai";
import { searchDocs } from "./rag.js";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function getCurrentTime() {
  return new Date().toString();
}

function calculate(expression: string) {
  try {
    return String(Function(`"use strict"; return (${expression})`)());
  } catch {
    return "Error: could not evaluate expression";
  }
}

const cityCoords: Record<string, { lat: number; lon: number }> = {
  ludhiana: { lat: 30.9, lon: 75.85 },
  delhi: { lat: 28.6, lon: 77.2 },
  mumbai: { lat: 19.07, lon: 72.87 },
};

async function getWeather(city: string): Promise<string> {
  const coords = cityCoords[city.toLowerCase()];
  if (!coords) return `No coordinates known for "${city}".`;
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m`
    );
    const data = await r.json();
    return `${data.current?.temperature_2m}°C in ${city}`;
  } catch {
    return "Could not fetch weather right now.";
  }
}

// ---- DocsAgent ----
const docsTools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "searchDocs",
      description: "Search internal project documentation",
      parameters: {
        type: "object",
        properties: { query: { type: "string" }, project: { type: "string" } },
        required: ["query"],
      },
    },
  },
];

export async function runDocsAgent(userMessage: string): Promise<string> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: "You are a documentation specialist. Only answer using searchDocs results." },
    { role: "user", content: userMessage },
  ];

  const first = await client.chat.completions.create({ model: "gpt-4o-mini", messages, tools: docsTools });
  const msg = first.choices[0]?.message;
  if (!msg) return "";

  if (!msg.tool_calls) return msg.content ?? "";

  messages.push(msg);
  for (const call of msg.tool_calls) {
    if (call.type !== "function") continue;
    const args = JSON.parse(call.function.arguments || "{}");
    const result = await searchDocs(args.query, args.project);
    messages.push({ role: "tool", tool_call_id: call.id, content: result });
  }

  const second = await client.chat.completions.create({ model: "gpt-4o-mini", messages });
  return second.choices[0]?.message?.content ?? "";
}

// ---- UtilityAgent ----
const utilityTools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  { type: "function", function: { name: "getCurrentTime", description: "Get current time", parameters: { type: "object", properties: {}, required: [] } } },
  { type: "function", function: { name: "calculate", description: "Evaluate math", parameters: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] } } },
  { type: "function", function: { name: "getWeather", description: "Get weather for a city", parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] } } },
];

export async function runUtilityAgent(userMessage: string): Promise<string> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: "You are a utility specialist for time, math, and weather." },
    { role: "user", content: userMessage },
  ];

  const first = await client.chat.completions.create({ model: "gpt-4o-mini", messages, tools: utilityTools });
  const msg = first.choices[0]?.message;
  if (!msg) return "";

  if (!msg.tool_calls) return msg.content ?? "";

  messages.push(msg);
  for (const call of msg.tool_calls) {
    if (call.type !== "function") continue;
    const args = JSON.parse(call.function.arguments || "{}");
    let result = "";
    if (call.function.name === "getCurrentTime") result = getCurrentTime();
    else if (call.function.name === "calculate") result = calculate(args.expression);
    else if (call.function.name === "getWeather") result = await getWeather(args.city);
    messages.push({ role: "tool", tool_call_id: call.id, content: result });
  }

  const second = await client.chat.completions.create({ model: "gpt-4o-mini", messages });
  return second.choices[0]?.message?.content ?? "";
}