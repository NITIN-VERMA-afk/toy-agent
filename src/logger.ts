type AgentEvent = {
  timestamp: string;
  sessionId: string;
  event: "tool_call" | "tool_result" | "final_reply" | "security_block" | "error";
  detail: Record<string, any>;
};

const eventLog: AgentEvent[] = []; // in-memory for learning; real apps write to a file or DB

export function logEvent(sessionId: string, event: AgentEvent["event"], detail: Record<string, any>) {
  const entry: AgentEvent = {
    timestamp: new Date().toISOString(),
    sessionId,
    event,
    detail,
  };
  eventLog.push(entry);
  console.log(`[${entry.timestamp}] ${event} | session=${sessionId} |`, detail);
}

export function getEventLog() {
  return eventLog;
}