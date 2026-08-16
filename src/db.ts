import Database from "better-sqlite3";

const db = new Database("agent.db");

// One table: every message ever sent/received, in order
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT,
    tool_calls TEXT,
    tool_call_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

export function saveMessage(sessionId: string, msg: {
  role: string;
  content: string | null;
  tool_calls?: any;
  tool_call_id?: string;
}) {
  db.prepare(`
    INSERT INTO messages (session_id, role, content, tool_calls, tool_call_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    sessionId,
    msg.role,
    msg.content,
    msg.tool_calls ? JSON.stringify(msg.tool_calls) : null,
    msg.tool_call_id ?? null
  );
}

export function getHistory(sessionId: string) {
  const rows = db.prepare(`
    SELECT role, content, tool_calls, tool_call_id
    FROM messages
    WHERE session_id = ?
    ORDER BY id ASC
  `).all(sessionId) as any[];

  return rows.map((row) => {
    const base: any = { role: row.role, content: row.content };
    if (row.tool_calls) base.tool_calls = JSON.parse(row.tool_calls);
    if (row.tool_call_id) base.tool_call_id = row.tool_call_id;
    return base;
  });
}

export function clearHistory(sessionId: string) {
  db.prepare(`DELETE FROM messages WHERE session_id = ?`).run(sessionId);
}