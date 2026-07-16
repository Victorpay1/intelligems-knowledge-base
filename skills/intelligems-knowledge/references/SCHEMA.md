# Public knowledge snapshot schema

`sources.jsonl` contains one JSON object per public source. The search script
loads it line by line.

Fields:

- `id`: stable source identifier from Bob's KB.
- `source_type`: `blog`, `newsletter`, or `youtube`.
- `content_type`: finer source label such as `blog`, `newsletter`, `podcast`,
  `video`, `short`, or `stream`.
- `title`, `url`, `published_at`, `author`: public source metadata.
- `description`: public page description when available.
- `headings`: bounded article/newsletter headings; empty for most transcripts.
- `snippet`: bounded opening source excerpt, never the complete source body.
- `keywords`: derived high-frequency search terms.
- `word_count`, `has_transcript`: coverage metadata from Bob's public KB.

`snapshot.json` records the schema version, source counts, latest publication
date, snapshot date, record count, snippet limit, and SHA-256 of the exact
`sources.jsonl` bytes.

The snapshot intentionally excludes Bob's local KB paths, full documents,
embeddings, Slack/runtime state, personalization, drafts, internal company
context, environment configuration, and credentials.
