# Contributing to SecureFlow AI

Thank you for your interest in contributing to SecureFlow AI. Contributions are welcome from developers, security engineers, compliance professionals, technical writers, and product builders.

## Maintainer

- Builder and maintainer: Cholaraja R P
- Email: ccholarajarp@gmail.com

## Ways to Contribute

- Fix bugs in ingestion, RAG, Excel mapping, review workflows, or exports.
- Improve security, RLS policies, validation, or audit logging.
- Add tests for edge cases and enterprise questionnaire formats.
- Improve documentation, setup instructions, and deployment guides.
- Propose UX improvements for compliance reviewers.

## Development Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Apply the Supabase migration before testing authenticated workflows:

```text
supabase/migrations/0001_secureflow_core.sql
```

## Required Checks

Run these before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run test
npm audit --omit=dev --audit-level=moderate
npm run build
```

Run Playwright when UI behavior changes:

```bash
npm run e2e
```

Install browsers first if needed:

```bash
npx playwright install chromium
```

## Pull Request Guidelines

- Keep changes focused and explain the user or developer impact.
- Include tests for behavior changes.
- Do not commit `.env`, secrets, customer data, generated exports, or local logs.
- Preserve tenant isolation and RLS assumptions.
- Avoid dependencies with unresolved high or critical advisories.
- For AI changes, explain how hallucination, prompt injection, and unsupported-answer risk are handled.

## Commit Style

Use clear, short commit messages:

```text
add questionnaire export audit report
fix review queue approval state
improve excel question mapping
```

## Security-Sensitive Changes

Changes that affect authentication, authorization, RLS, storage policies, prompt safety, file parsing, or export access should include:

- Threat model notes
- Test coverage
- Migration impact, if any
- Rollback considerations

## Code of Conduct

By participating, you agree to follow the project Code of Conduct.
