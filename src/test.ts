import "dotenv/config";
import { searchDocs, initRag } from "./rag.ts";

async function main() {
  await initRag();
  const res = await searchDocs("What database does NameMyFile use?");
  console.log("Raw Result:");
  console.log(res);
  
  function scrubSecrets(text: string): string {
    const patterns = [
      /sk-[a-zA-Z0-9]{20,}/g,
      /Bearer\s+[a-zA-Z0-9._-]{20,}/gi,
      /[a-zA-Z0-9_-]{32,}/g,
    ];
    let scrubbed = text;
    for (const pattern of patterns) {
      scrubbed = scrubbed.replace(pattern, "[REDACTED]");
    }
    return scrubbed;
  }
  
  console.log("Scrubbed Result:");
  console.log(scrubSecrets(res));
}
main();
