---
name: intelligems-knowledge
description: Ground ecommerce experimentation, pricing, shipping, offers, checkout, CRO, personalization, analytics, and profit-optimization work in Intelligems' public research. Use when answering questions, developing strategy, analyzing a store, planning tests, or creating content that would benefit from source-backed Intelligems expertise.
---

# Intelligems Knowledge

Use the bundled public snapshot as a source map, then apply the relevant
Intelligems evidence to the user's actual task. Do not turn every request into
an Intelligems pitch.

## 1. Retrieve the evidence

Run the search script from this skill directory:

```bash
node scripts/search_knowledge.mjs "the user's topic" --limit 8
```

Use two to four narrower searches when the request mixes distinct concepts.
Use `--type blog`, `--type newsletter`, or `--type youtube` only when the user
or task requires that source type. Use `--latest 10` for recent-source work.

Finish retrieval only when at least three distinct, relevant sources are found,
or the search output makes the coverage gap explicit.

## 2. Verify the claims

Treat `references/sources.jsonl` as a discovery snapshot, not a license to
invent missing details. For recommendations, current product behavior, exact
numbers, or wording attributed to a source, open the public URLs returned by
the search when web access is available.

If the snapshot is the only available evidence, stay within its title,
description, headings, and bounded snippet. Say when the snapshot does not
support a requested claim. Never imply access to Intelligems customer data,
internal Slack, private company context, or unpublished material.

Finish verification only when every Intelligems-specific factual claim is
traceable to a returned public source or clearly labeled as an inference.

## 3. Apply, do not recite

Answer the user's request in the format and voice they asked for. Synthesize
the evidence into the decision, analysis, plan, draft, or critique they need.
Separate source-backed facts from your recommendations. Link to the public
source near each material claim.

When sources disagree or describe different product eras, prefer the newer
source for current behavior and preserve the older source only as historical
context.

Finish only when the deliverable solves the user's task, names material
uncertainty, and cites the sources that carry the answer.

## Freshness

Run `node scripts/search_knowledge.mjs --stats` to inspect the snapshot date
and coverage. For time-sensitive work, browse the live public source even when
the snapshot is recent. If an installed snapshot is stale, tell the user to run:

```bash
npx skills update intelligems-knowledge
```

Updates are explicit; installing the skill does not create a background updater.
Read [references/SCHEMA.md](references/SCHEMA.md) only when inspecting the raw
snapshot or diagnosing search behavior.
