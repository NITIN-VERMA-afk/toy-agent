const PRICING = {
  "gpt-4o-mini": { input: 0.15, output: 0.60 }, // $ per 1M tokens
};

type CostEntry = {
  timestamp: string;
  sessionId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
};

const costLog: CostEntry[] = [];

export function trackCost(sessionId: string, model: keyof typeof PRICING, promptTokens: number, completionTokens: number) {
  const rates = PRICING[model];
  const costUsd =
    (promptTokens / 1_000_000) * rates.input +
    (completionTokens / 1_000_000) * rates.output;

  costLog.push({ timestamp: new Date().toISOString(), sessionId, model, promptTokens, completionTokens, costUsd });
}

export function getTotalCost(): number {
  return costLog.reduce((sum, e) => sum + e.costUsd, 0);
}

export function getSessionCost(sessionId: string): number {
  return costLog.filter((e) => e.sessionId === sessionId).reduce((sum, e) => sum + e.costUsd, 0);
}

export function getCostLog() {
  return costLog;
}