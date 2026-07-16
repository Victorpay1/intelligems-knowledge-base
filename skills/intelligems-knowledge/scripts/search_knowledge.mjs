#!/usr/bin/env node
/** Search the sanitized Intelligems public knowledge snapshot. */

import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WORD_RE = /[a-z0-9][a-z0-9'+-]{1,}/gi;
const SYNONYMS = new Map([
  ["ab", ["testing", "experiment", "split"]],
  ["cro", ["conversion", "optimization", "testing"]],
  ["ltv", ["lifetime", "retention", "subscription"]],
  ["aov", ["average", "order", "value", "upsell"]],
  ["ppv", ["profit", "per", "visitor"]],
  ["pricing", ["price", "prices"]],
  ["subscriptions", ["subscription", "retention", "lifetime"]],
  ["shipping", ["delivery", "rate", "rates", "free"]],
  ["offers", ["offer", "discount", "gift", "promotion"]],
  ["checkout", ["cart", "conversion"]],
]);
const SOURCE_TYPES = new Set(["blog", "newsletter", "youtube"]);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REFERENCES_DIR = path.resolve(SCRIPT_DIR, "..", "references");

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 2;
}

function usage() {
  return [
    "Usage:",
    "  node scripts/search_knowledge.mjs \"topic\" [--limit N] [--type TYPE] [--json]",
    "  node scripts/search_knowledge.mjs --latest N [--type TYPE] [--json]",
    "  node scripts/search_knowledge.mjs --stats [--type TYPE] [--json]",
    "",
    "TYPE must be blog, newsletter, or youtube.",
  ].join("\n");
}

function optionValue(argv, index, name) {
  const argument = argv[index];
  const prefix = `${name}=`;
  if (argument.startsWith(prefix)) {
    const value = argument.slice(prefix.length);
    if (!value) throw new Error(`${name} requires a value`);
    return { value, consumed: 0 };
  }
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`${name} requires a value`);
  }
  return { value, consumed: 1 };
}

function integerOption(raw, name) {
  if (!/^\d+$/.test(raw)) throw new Error(`${name} must be an integer`);
  return Number.parseInt(raw, 10);
}

function parseArgs(argv) {
  const options = {
    queryParts: [],
    limit: 8,
    type: null,
    latest: 0,
    stats: false,
    json: false,
    help: false,
  };
  const valueOptions = new Set(["--limit", "--type", "--latest"]);

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const name = argument.includes("=") ? argument.slice(0, argument.indexOf("=")) : argument;
    if (argument === "--json") options.json = true;
    else if (argument === "--stats") options.stats = true;
    else if (argument === "--help" || argument === "-h") options.help = true;
    else if (valueOptions.has(name)) {
      const { value, consumed } = optionValue(argv, index, name);
      index += consumed;
      if (name === "--limit") options.limit = integerOption(value, name);
      else if (name === "--latest") options.latest = integerOption(value, name);
      else if (name === "--type") options.type = value;
    } else if (argument.startsWith("-")) {
      throw new Error(`unknown option: ${argument}`);
    } else {
      options.queryParts.push(argument);
    }
  }

  if (options.limit < 1 || options.limit > 50 || options.latest < 0 || options.latest > 100) {
    throw new Error("--limit must be 1-50 and --latest must be 0-100");
  }
  if (options.type && !SOURCE_TYPES.has(options.type)) {
    throw new Error("--type must be blog, newsletter, or youtube");
  }
  return { ...options, query: options.queryParts.join(" ").trim() };
}

async function loadRecords(filePath) {
  const payload = await readFile(filePath);
  const records = [];
  for (const [index, line] of payload.toString("utf8").split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const record = JSON.parse(line);
    if (record === null || Array.isArray(record) || typeof record !== "object") {
      throw new Error(`invalid record on line ${index + 1}`);
    }
    records.push(record);
  }
  return { payload, records };
}

function validateSnapshot(snapshot, manifest) {
  if (manifest === null || Array.isArray(manifest) || typeof manifest !== "object") {
    throw new Error("snapshot manifest has an invalid JSON shape");
  }
  if (manifest.schema_version !== 1) {
    throw new Error(`unexpected snapshot schema: ${String(manifest.schema_version)}`);
  }
  if (manifest.record_count !== snapshot.records.length) {
    throw new Error("snapshot manifest count does not match sources.jsonl");
  }
  const actualHash = createHash("sha256").update(snapshot.payload).digest("hex");
  if (manifest.sources_sha256 !== actualHash) {
    throw new Error("snapshot manifest hash does not match sources.jsonl");
  }
}

function tokens(value) {
  const matches = String(value ?? "").match(WORD_RE) ?? [];
  return matches
    .map((token) => token.toLowerCase().replace(/^['+-]+|['+-]+$/g, ""))
    .filter(Boolean);
}

function expandedQuery(query) {
  const terms = new Set(tokens(query));
  for (const term of [...terms]) {
    for (const synonym of SYNONYMS.get(term) ?? []) terms.add(synonym);
  }
  return terms;
}

function fieldText(record, field) {
  const value = record[field] ?? "";
  return Array.isArray(value) ? value.map(String).join(" ") : String(value);
}

function isSubset(subset, superset) {
  for (const item of subset) if (!superset.has(item)) return false;
  return true;
}

function score(record, query, terms) {
  const title = fieldText(record, "title").toLowerCase();
  const description = fieldText(record, "description").toLowerCase();
  const headings = fieldText(record, "headings").toLowerCase();
  const snippet = fieldText(record, "snippet").toLowerCase();
  const keywords = new Set(tokens(fieldText(record, "keywords")));
  const normalizedQuery = tokens(query).join(" ");
  let total = 0;
  if (normalizedQuery && tokens(title).join(" ").includes(normalizedQuery)) total += 45;

  const titleTokens = new Set(tokens(title));
  const descriptionTokens = new Set(tokens(description));
  const headingTokens = new Set(tokens(headings));
  const snippetTokens = new Set(tokens(snippet));
  for (const term of terms) {
    if (titleTokens.has(term)) total += 12;
    if (descriptionTokens.has(term)) total += 6;
    if (headingTokens.has(term)) total += 5;
    if (keywords.has(term)) total += 3;
    if (snippetTokens.has(term)) total += 2;
  }

  const directTerms = new Set(tokens(query));
  const allTerms = new Set([
    ...titleTokens,
    ...descriptionTokens,
    ...headingTokens,
    ...snippetTokens,
    ...keywords,
  ]);
  if (directTerms.size > 0 && isSubset(directTerms, allTerms)) total += 8;
  return total;
}

function sortDate(record) {
  const value = String(record.published_at ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "0000-00-00";
}

function compareDescending(left, right) {
  if (left === right) return 0;
  return left < right ? 1 : -1;
}

function selectLatest(records, limit) {
  return [...records]
    .sort((left, right) =>
      compareDescending(sortDate(left), sortDate(right)) ||
      compareDescending(String(left.title ?? ""), String(right.title ?? "")),
    )
    .slice(0, limit);
}

function textResult(record, number, relevance = null) {
  const source = `${record.source_type}/${record.content_type}`;
  const lines = [
    `${number}. ${record.title} (${source}, ${record.published_at || "date unknown"})`,
    `   ${record.url}`,
  ];
  const evidence = String(record.description || record.snippet || "").trim();
  if (evidence) lines.push(`   ${evidence}`);
  if (relevance !== null) lines.push(`   relevance=${relevance.toFixed(1)}`);
  return lines.join("\n");
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    fail(`${error.message}\n\n${usage()}`);
    return;
  }
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }

  let snapshot;
  let manifest;
  try {
    [snapshot, manifest] = await Promise.all([
      loadRecords(path.join(REFERENCES_DIR, "sources.jsonl")),
      readFile(path.join(REFERENCES_DIR, "snapshot.json"), "utf8").then(JSON.parse),
    ]);
    validateSnapshot(snapshot, manifest);
  } catch (error) {
    fail(`Snapshot unavailable or invalid: ${error.message}`);
    return;
  }

  let { records } = snapshot;
  if (options.type) records = records.filter((record) => record.source_type === options.type);

  if (options.stats) {
    const result = {
      snapshot_date: manifest.snapshot_date,
      record_count: records.length,
      source_counts: manifest.source_counts,
      content_type_counts: manifest.content_type_counts,
      latest_published_at: manifest.latest_published_at,
      sources_sha256: manifest.sources_sha256,
      checked_on: new Date().toISOString().slice(0, 10),
    };
    process.stdout.write(
      options.json
        ? `${JSON.stringify(result, null, 2)}\n`
        : `${Object.entries(result).map(([key, value]) => `${key}: ${String(value)}`).join("\n")}\n`,
    );
    return;
  }

  if (options.latest) {
    const selected = selectLatest(records, options.latest);
    process.stdout.write(
      options.json
        ? `${JSON.stringify(selected, null, 2)}\n`
        : `${selected.map((record, index) => textResult(record, index + 1)).join("\n\n")}\n`,
    );
    return;
  }

  if (!options.query) {
    fail(`provide a query, --latest N, or --stats\n\n${usage()}`);
    return;
  }
  const terms = expandedQuery(options.query);
  const selected = records
    .map((record) => ({ relevance: score(record, options.query, terms), record }))
    .filter(({ relevance }) => relevance > 0)
    .sort((left, right) =>
      right.relevance - left.relevance ||
      compareDescending(sortDate(left.record), sortDate(right.record)) ||
      compareDescending(String(left.record.title ?? ""), String(right.record.title ?? "")),
    )
    .slice(0, options.limit);

  if (options.json) {
    const result = selected.map(({ relevance, record }) => ({ relevance, ...record }));
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (selected.length) {
    process.stdout.write(
      `${selected.map(({ relevance, record }, index) => textResult(record, index + 1, relevance)).join("\n\n")}\n`,
    );
  } else {
    process.stdout.write("No relevant public Intelligems sources found in the snapshot.\n");
  }
}

await main();
