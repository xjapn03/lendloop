#!/usr/bin/env node
/**
 * Fails if an exported n8n workflow looks like it contains a secret value.
 * Placeholders such as REPLACE_WITH_... are allowed; actual values are not.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = new URL("../n8n/workflows/", import.meta.url).pathname;
const files = readdirSync(dir).filter((file) => file.endsWith(".json"));
const findings = [];

const patterns = [
  { name: "private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "OpenAI-style key", re: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { name: "Slack token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "long hex literal", re: /\b[a-f0-9]{48,}\b/i },
  { name: "long base64 literal", re: /\b[A-Za-z0-9+/]{60,}={0,2}\b/ },
];

for (const file of files) {
  const path = join(dir, file);
  const text = readFileSync(path, "utf8");
  for (const pattern of patterns) {
    if (pattern.re.test(text)) findings.push(`${file}: possible ${pattern.name}`);
  }
  if (/"(password|secret|token)"\s*:\s*"(?!REPLACE|change-me|your-)[^"]{8,}"/i.test(text)) {
    findings.push(`${file}: possible inline credential field`);
  }
}

if (findings.length > 0) {
  console.error("Workflow secret scan failed:");
  for (const finding of findings) console.error(`- ${finding}`);
  process.exit(1);
}

console.log(`Workflow secret scan passed (${files.length} files).`);
