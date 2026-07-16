# Intelligems Knowledge Base

A community-maintained agent skill that grounds ecommerce experimentation,
pricing, shipping, offers, checkout, CRO, personalization, analytics, and
profit-optimization work in Intelligems' public research.

The repository contains one portable skill: `intelligems-knowledge`. It bundles
a sanitized, source-linked snapshot of Intelligems' public blog, Founder
Newsletter, and YouTube catalog. Its search tool uses only Node.js built-ins,
resolves data relative to the installed skill, and verifies the record count
and SHA-256 before every search.

It contains no API keys, credentials, customer data, Slack data, private company
context, complete articles, complete transcripts, machine paths, or private
maintenance tooling. Public users need no Python environment, database, server,
or Intelligems account.

## Install

List the available skill:

```bash
npx skills add Victorpay1/intelligems-knowledge-base --list
```

Install it into the current project:

```bash
npx skills add Victorpay1/intelligems-knowledge-base \
  --skill intelligems-knowledge
```

Installed copies do not update silently. Apply upstream releases with:

```bash
npx skills update intelligems-knowledge
```

## Maintenance boundary

The source refresh and sanitizer run in a separate private maintenance system.
Only the validated public snapshot and portable consumer skill are released
here. A failed refresh or sanitizer check cannot replace the last valid public
snapshot.

This repository is community-maintained by Victor Paytuvi and is not an
official Intelligems product or support channel. Intelligems names and
trademarks remain the property of their respective owner.

## Licenses

The skill instructions and search code are available under the [MIT License](LICENSE).
The generated public-source snapshot is available under
[Creative Commons Attribution 4.0 International](CONTENT-LICENSE.md).
