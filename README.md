# SecureFlow AI

SecureFlow AI is a production-grade AI SaaS platform for automating enterprise RFPs and security questionnaires. It ingests approved compliance knowledge, builds a tenant-isolated pgvector knowledge base, maps Excel and CSV questionnaires, generates evidence-bound answers with confidence scoring, routes risky responses through human review, and exports completed questionnaire packages with audit traceability.

The application is built for enterprise compliance teams that need speed without losing legal control, evidence discipline, or reviewer accountability.

## Production Readiness Status

The codebase has been verified locally with:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run e2e
npm audit --omit=dev --audit-level=moderate
```

Current result:

- TypeScript passes.
- ESLint passes.
- Unit tests pass.
- Playwright smoke tests pass.
- Production build passes.
- Production dependency audit reports zero vulnerabilities.
- Protected routes fail closed when Supabase is not configured.

Production deployment still requires real runtime credentials, a Supabase project, the SQL migration applied, and configured provider accounts for OpenAI, Stripe, and optional observability services.

## Project Maintainer

- Developer: Cholaraja R P
- Developer email: ccholarajarp@gmail.com
- Repository: https://github.com/Cholarajarp/SecureFlow-AI
- License: MIT

Contributors are welcome. See `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, and `SECURITY.md` before opening issues or pull requests.

## Core Capabilities

- Upload security policies, evidence documents, past questionnaires, PDFs, DOCX files, XLSX files, and CSV files.
- Parse, normalize, chunk, embed, and store approved organizational knowledge.
- Use pgvector similarity search for Retrieval-Augmented Generation.
- Map Excel and CSV questionnaire questions to answer cells.
- Preserve workbook formatting while writing generated answers.
- Generate formal enterprise answers using approved knowledge only.
- Return "Insufficient evidence. Human review required." when evidence is missing.
- Score confidence using semantic similarity, source count, recency, historical approvals, and LLM self-consistency.
- Flag legal, privacy, regulatory, certification, and low-confidence answers.
- Provide a human review queue with edit, approve, and reject workflows.
- Store approved answers as future retrieval memory.
- Export completed XLSX files, PDF answer summaries, and PDF audit reports.
- Maintain tenant-scoped audit logs and AI usage accounting.
- Support Stripe subscriptions and usage-cost tracking.

## Workflow Overview

```mermaid
flowchart LR
  Docs["Approved knowledge<br/>documents"] --> Ingest["Parse, normalize,<br/>chunk, embed"]
  Ingest --> Vault["Tenant-isolated<br/>knowledge vault"]
  Questionnaire["Excel or CSV<br/>questionnaire"] --> Map["Question and answer<br/>cell mapping"]
  Vault --> RAG["RAG answer<br/>generation"]
  Map --> RAG
  RAG --> Score["Confidence and<br/>risk scoring"]
  Score --> Review["Human review<br/>and approval"]
  Review --> Memory["Approved answer<br/>memory"]
  Memory --> RAG
  Review --> Export["Completed XLSX,<br/>summary PDF, audit PDF"]
```

## Technology Stack

### Frontend

- Next.js 15.5.18 App Router
- React 19
- TypeScript
- TailwindCSS
- shadcn-style UI primitives
- React Server Components
- Framer Motion
- Lucide icon system through a client boundary

### Backend

- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Supabase Row Level Security
- Supabase RPC functions
- pgvector with HNSW indexes
- Next.js Server Actions

### AI Layer

- OpenAI GPT-5 as the primary answer-generation model
- Claude Opus fallback through Anthropic
- OpenAI `text-embedding-3-large` embeddings
- Vercel AI SDK
- LangChain recursive text splitting
- LlamaParse optional document parsing
- Local fallback parsing for PDF, DOCX, XLSX, and CSV

### Parsing and Export

- ExcelJS for XLSX loading, question mapping, style-preserving workbook fill, and XLSX export
- PapaParse for CSV parsing
- jsPDF for answer summary and audit report exports

### Billing and Observability

- Stripe Checkout, subscriptions, billing portal, and webhook handling
- Sentry for error monitoring
- PostHog for product analytics
- OpenTelemetry through `@vercel/otel`
- AI token and estimated cost tracking in PostgreSQL

## Architecture

```mermaid
flowchart TD
  Browser["Browser / enterprise user"] --> App["Next.js 15 App Router<br/>React Server Components<br/>Server Actions"]
  App --> Auth["Supabase Auth<br/>magic link + RBAC"]
  App --> DB["Supabase PostgreSQL<br/>RLS + pgvector"]
  App --> Storage["Supabase Storage<br/>private tenant paths"]
  App --> Stripe["Stripe<br/>subscriptions + webhooks"]
  App --> Observability["Sentry + PostHog<br/>OpenTelemetry"]

  Storage --> Ingestion["Document ingestion<br/>parse + clean + chunk"]
  Ingestion --> Embeddings["OpenAI embeddings<br/>text-embedding-3-large"]
  Embeddings --> Chunks["chunks table<br/>vector(3072)"]
  Chunks --> DB

  DB --> Retrieval["RAG retrieval engine<br/>approved chunks + answer memory"]
  Retrieval --> Generation["AI answer generation<br/>OpenAI GPT-5 primary<br/>Claude Opus fallback"]
  Generation --> Confidence["Confidence scoring<br/>risk detection"]
  Confidence --> Review["Human review queue<br/>edit + approve + reject"]
  Review --> Memory["Approved answer memory"]
  Memory --> Retrieval
  Review --> Export["Export engine<br/>XLSX + PDF summary + audit PDF"]
  Export --> Storage
```

## Service Boundaries

The implementation is modular even though it deploys as a Next.js application:

- Auth Service: Supabase Auth, profile lookup, RBAC checks, protected route guards.
- Organization and Workspace Service: tenant boundary for users, data, storage, audit logs, usage, and billing.
- Document Ingestion Service: upload, parse, normalize, chunk, embed, and persist knowledge.
- Embedding and Vector Storage Service: OpenAI embeddings plus pgvector indexes.
- RAG Retrieval Engine: top-k chunk and approved-answer retrieval.
- AI Answer Generation Engine: structured answer generation with provider fallback.
- Confidence Scoring Engine: deterministic and model-assisted confidence calculation.
- Excel Mapping Engine: workbook loading, question detection, answer-cell mapping, and formatted output.
- Human Review Workflow Engine: flagged queue, approval, rejection, reviewer traceability.
- Export Engine: completed workbook, answer summary PDF, and audit PDF.
- Audit Log System: immutable-style event stream for legal traceability.

## Repository Structure

```text
app/
  (app)/                       Protected application routes
    dashboard/                 Metrics and questionnaire overview
    upload/                    Knowledge and questionnaire upload
    questionnaires/[id]/       Spreadsheet preview and generation/export actions
    review/                    Human-in-the-loop approval workflow
    vault/                     Ingested knowledge vault
    audit/                     Audit log viewer
    billing/                   Stripe subscription and usage view
    settings/                  Workspace and user context
  (auth)/                      Login and onboarding
  api/stripe/webhook/          Stripe webhook endpoint
  auth/callback/               Supabase magic-link callback
  setup/                       Runtime configuration status page

components/
  ui/                          shadcn-style primitives
  app-sidebar.tsx              Main app navigation
  icon.tsx                     Client-safe Lucide icon boundary
  metric-card.tsx              Dashboard metric card

lib/
  actions/                     Server actions and page queries
  ai/                          Prompting, providers, RAG, embeddings, scoring, usage
  billing/                     Stripe integration
  excel/                       Excel mapping and fill engine
  export/                      PDF generation
  ingestion/                   Parsing, chunking, metadata, ingestion pipeline
  observability/               Reserved observability extension point
  supabase/                    Server, browser, and admin clients
  auth.ts                      Profile and RBAC helpers
  audit.ts                     Audit log writer
  env.ts                       Runtime environment validation
  storage.ts                   Tenant-scoped storage helpers

supabase/
  migrations/
    0001_secureflow_core.sql   Schema, RLS, pgvector, RPC, storage policies

tests/
  unit/                        Vitest unit tests
  e2e/                         Playwright smoke tests

.github/workflows/
  ci.yml                       CI verification workflow
```

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- Supabase project with PostgreSQL and Storage
- Supabase SQL Editor access or Supabase CLI
- OpenAI API key
- Optional Anthropic API key for fallback generation
- Optional Stripe account for billing
- Optional Sentry, PostHog, and OpenTelemetry endpoints for production observability
- Docker if you want containerized deployment

## Local Setup

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Fill the minimum required variables:

```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

Start development:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:3000
```

If Supabase credentials are missing, the app opens `/setup` instead of crashing.

## Environment Variables

### Required for Core App

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Base application URL for redirects and Stripe return URLs. |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL used by browser and server clients. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anon key used with RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only service role key for storage, ingestion, and system writes. |
| `OPENAI_API_KEY` | Yes | Embeddings and primary answer generation. |

### AI Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAI_MODEL` | `gpt-5` | Primary answer-generation model. |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-large` | Embedding model, configured for 3072-dimension vectors. |
| `ANTHROPIC_API_KEY` | empty | Enables Claude fallback. |
| `ANTHROPIC_MODEL` | `claude-opus-4-1` | Fallback model name. |
| `LLAMA_CLOUD_API_KEY` | empty | Enables LlamaParse for PDF and DOCX parsing. |
| `AI_CONFIDENCE_THRESHOLD` | `78` | Confidence threshold below which answers require review. |

### Billing

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Creates checkout and billing portal sessions. |
| `STRIPE_WEBHOOK_SECRET` | Verifies Stripe webhook signatures. |
| `STRIPE_PRICE_PRO` | Stripe price ID for the Pro plan. |
| `STRIPE_PRICE_ENTERPRISE` | Stripe price ID for the Enterprise plan. |

### Observability

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Enables Sentry client and server error reporting. |
| `NEXT_PUBLIC_POSTHOG_KEY` | Enables product analytics. |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog ingestion host. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OpenTelemetry exporter endpoint. |

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run the migration:

```text
supabase/migrations/0001_secureflow_core.sql
```

The migration creates:

- `organizations`
- `users`
- `documents`
- `chunks`
- `questionnaires`
- `questions`
- `answers`
- `approved_answers`
- `audit_logs`
- `ai_usage_events`
- `billing_subscriptions`
- pgvector extension
- HNSW vector indexes
- Supabase Storage bucket `secureflow-documents`
- Tenant-scoped storage policies
- Row Level Security policies
- RPC functions for vector retrieval

4. Copy the Supabase project URL, anon key, and service role key into `.env`.
5. Restart the Next.js server.

## Authentication and Onboarding

SecureFlow AI uses Supabase magic-link authentication.

Flow:

1. User enters enterprise email on `/login`.
2. Supabase sends a magic link.
3. `/auth/callback` exchanges the code for a session.
4. If the user has no profile, they are sent to `/onboarding`.
5. Onboarding creates an organization and an admin user profile.
6. Protected routes use `requireProfile()` and RBAC checks.

Roles:

- `admin`: manage billing, documents, questionnaires, review, and workspace.
- `reviewer`: upload knowledge, process questionnaires, review and approve answers.
- `viewer`: read-only access to workspace data.

## Data Model

The database is normalized around tenant isolation:

```mermaid
erDiagram
  organizations ||--o{ users : contains
  organizations ||--o{ documents : owns
  organizations ||--o{ questionnaires : owns
  organizations ||--o{ approved_answers : learns_from
  organizations ||--o{ audit_logs : records
  organizations ||--o{ ai_usage_events : tracks
  organizations ||--o{ billing_subscriptions : bills
  documents ||--o{ chunks : splits_into
  questionnaires ||--o{ questions : contains
  questions ||--|| answers : produces
```

Every tenant-scoped table has `org_id`. RLS policies restrict reads and writes to the current user's organization.

## Knowledge Ingestion Pipeline

Supported knowledge uploads:

- PDF
- DOCX
- XLSX
- CSV

Pipeline:

1. File is uploaded to Supabase Storage under `{org_id}/documents/...`.
2. File checksum is calculated.
3. Parser extracts text.
4. Text is normalized.
5. Text is chunked with 3200-character chunks and overlap.
6. Metadata is inferred:
   - framework: SOC2, ISO27001, PCI-DSS, HIPAA, GDPR, CCPA
   - risk level: low, medium, high, critical
   - approval status: approved, draft, expired
   - category: security, privacy, infra, legal, AI governance, other
7. Embeddings are generated with OpenAI.
8. Chunks and embeddings are inserted into PostgreSQL with pgvector.
9. Audit log entry is written.

## Questionnaire Processing Workflow

Supported questionnaire uploads:

- XLSX
- CSV

Workflow:

```mermaid
sequenceDiagram
  actor Reviewer
  participant UI as SecureFlow UI
  participant Excel as Excel Mapping Engine
  participant RAG as RAG Engine
  participant AI as AI Provider
  participant DB as Supabase PostgreSQL
  participant Export as Export Engine

  Reviewer->>UI: Upload questionnaire
  UI->>Excel: Detect sheets, questions, and answer cells
  Excel->>DB: Save questionnaire and question mappings
  Reviewer->>UI: Start answer generation
  UI->>RAG: Embed each question and retrieve evidence
  RAG->>AI: Generate strict JSON answer from approved context
  AI-->>RAG: Answer, confidence, citations, and review reason
  RAG->>DB: Persist generated answer and usage event
  UI->>Reviewer: Show flagged responses
  Reviewer->>DB: Edit, approve, or reject
  DB->>DB: Store approved answer memory and audit log
  Reviewer->>Export: Request final package
  Export->>DB: Read approved answers and audit trail
  Export-->>Reviewer: Signed URLs for XLSX and PDFs
```

1. File is uploaded to Supabase Storage under `{org_id}/questionnaires/...`.
2. ExcelJS loads the workbook while preserving styles.
3. The mapper scans all worksheets.
4. Question cells are detected using headers and question-like text heuristics.
5. Answer cells are found through answer-column headers or nearest writable blank cells.
6. Mappings are saved in `questions`.
7. User starts answer generation.
8. Each question is embedded.
9. RAG retrieves approved chunks and approved answer memory.
10. The LLM returns strict JSON.
11. Confidence scoring runs.
12. Risky answers are flagged for review.
13. Reviewers approve or reject answers.
14. Approved answers are stored as answer memory.
15. Export creates a completed workbook, answer summary PDF, and audit report PDF.

## AI Behavior

The system prompt is intentionally strict:

```text
You are an enterprise security compliance assistant.

Your task is to answer security questionnaire questions using ONLY approved organizational knowledge.

RULES:
- Do NOT hallucinate certifications.
- Do NOT fabricate compliance statuses.
- Do NOT guess or infer missing data.
- If insufficient evidence exists, say: 'Insufficient evidence. Human review required.'
- Use formal enterprise tone.
- Reuse wording from existing validated answers where possible.
- Cite sources clearly.
- Flag legal, privacy, and regulatory questions.

OUTPUT JSON:
{
  "answer": "...",
  "confidence": 0-100,
  "citations": ["doc1", "doc2"],
  "requires_review": true/false,
  "reason": "..."
}
```

The RAG engine refuses unsupported responses by returning the insufficient-evidence answer when no approved knowledge or approved answer memory matches.

## Confidence Scoring

Confidence combines:

- Semantic similarity of retrieved evidence
- Number of distinct sources
- Document recency
- Historical approved answer memory
- LLM-reported confidence
- LLM self-consistency check

Answers require review when:

- Confidence is below `AI_CONFIDENCE_THRESHOLD`
- Legal, privacy, regulatory, or certification keywords are detected
- No evidence is found
- Conflicting source signals are detected
- The generated answer contains insufficient-evidence language

## Human Review

The review panel shows:

- Original question
- Generated answer
- Confidence score
- Category
- Citations
- Reason for review

Reviewers can:

- Edit the answer
- Approve the answer
- Reject the answer
- Preserve reviewer identity and timestamp
- Add approved answers to future answer memory

## Export Package

Export produces:

- Completed XLSX workbook with formatting preserved
- PDF answer summary
- PDF audit report

Exports are stored privately under:

```text
{org_id}/exports/...
```

Download links are signed URLs with short expiration windows.

## Security Architecture

Security controls included in the codebase:

- Supabase Row Level Security on all app tables.
- Tenant-scoped Storage paths.
- Tenant-scoped Storage RLS policies.
- Server-only service-role client.
- RBAC checks in server actions.
- Signed URLs for private downloads.
- Audit logging for important workflow events.
- Security headers in `next.config.ts`.
- Prompt-injection-resistant behavior by using approved context only.
- Fail-closed behavior when Supabase is missing.
- Strict file-size checks.
- Removed vulnerable npm `xlsx` dependency.

Important production tasks:

- Store secrets only in Vercel/Supabase environment managers.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.
- Configure Supabase email templates and allowed redirect URLs.
- Review all RLS policies after any schema change.
- Enable MFA/SSO in your identity layer if required by enterprise policy.
- Configure TLS through Vercel and Supabase default HTTPS endpoints.

## File Format Notes

Supported:

- `.xlsx`
- `.csv`
- `.pdf`
- `.docx`

Not supported:

- legacy binary `.xls`

Reason: the common npm SheetJS `xlsx` package has unresolved high-severity advisories. SecureFlow AI intentionally avoids shipping that dependency. Convert legacy `.xls` questionnaires to `.xlsx` before upload.

## Stripe Setup

1. Create Stripe products and prices for Pro and Enterprise.
2. Add price IDs to `.env`.
3. Create a webhook endpoint:

```text
https://your-domain.com/api/stripe/webhook
```

4. Subscribe to:

```text
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
```

5. Add the webhook signing secret to:

```bash
STRIPE_WEBHOOK_SECRET=
```

## Vercel Deployment

```mermaid
flowchart LR
  GitHub["GitHub repository"] --> CI["GitHub Actions<br/>lint + typecheck + tests + build"]
  GitHub --> Vercel["Vercel deployment"]
  Vercel --> Runtime["SecureFlow AI runtime"]
  Runtime --> Supabase["Supabase<br/>Auth + Postgres + Storage"]
  Runtime --> OpenAI["OpenAI<br/>GPT-5 + embeddings"]
  Runtime --> Anthropic["Anthropic<br/>Claude fallback"]
  Runtime --> Stripe["Stripe<br/>billing + webhooks"]
  Runtime --> Obs["Sentry / PostHog / OTel"]
```

1. Push the repository to GitHub.
2. Import the project into Vercel.
3. Set environment variables in Vercel.
4. Apply the Supabase migration.
5. Configure Supabase redirect URLs:

```text
https://your-domain.com/auth/callback
http://localhost:3000/auth/callback
```

6. Deploy.

Build command:

```bash
npm run build
```

Start command:

```bash
npm run start
```

## Docker Deployment

Build and run:

```bash
docker compose up --build
```

The Dockerfile uses Next.js standalone output.

## CI/CD

GitHub Actions workflow:

```text
.github/workflows/ci.yml
```

CI runs:

```bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
```

## Testing

Run unit tests:

```bash
npm run test
```

Run e2e tests:

```bash
npm run e2e
```

Install Playwright browsers if needed:

```bash
npx playwright install chromium
```

Run full local verification:

```bash
npm run typecheck
npm run lint
npm run test
npm audit --omit=dev --audit-level=moderate
npm run build
npm run e2e
```

## Observability

Implemented:

- Sentry client and server initialization
- PostHog client initialization
- OpenTelemetry registration
- AI usage and cost events in `ai_usage_events`

Known build warning:

Next.js may print a warning from Sentry's transitive OpenTelemetry/Prisma instrumentation:

```text
Critical dependency: the request of a dependency is an expression
```

The production build still succeeds. This warning comes from optional dynamic instrumentation code inside Sentry's dependency tree.

## Troubleshooting

### App opens `/setup`

Required Supabase env vars are missing. Fill `.env` and restart:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
```

### Login works but dashboard redirects to onboarding

The authenticated Supabase user does not have a row in `public.users`. Complete onboarding or insert a user profile linked to an organization.

### Upload fails with storage error

Confirm that the migration created the `secureflow-documents` bucket and storage policies. The first path segment must be the user's `org_id`.

### RAG returns insufficient evidence

Upload approved knowledge documents first. Documents marked draft or expired are not used for answer generation.

### Exports fail because answers require review

Approve all flagged answers before exporting. Export blocks unresolved review items by design.

### Stripe webhook fails

Check:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- webhook endpoint URL
- subscription metadata includes `org_id`

## Production Launch Checklist

- Supabase migration applied.
- Supabase redirect URLs configured.
- Supabase email auth enabled.
- `.env` configured locally.
- Vercel environment variables configured.
- OpenAI key configured.
- Anthropic fallback key configured if fallback is required.
- Stripe prices and webhook configured.
- Sentry/PostHog/OTel configured if observability is required.
- `npm run build` passes.
- `npm audit --omit=dev --audit-level=moderate` reports zero vulnerabilities.
- A test organization can onboard.
- A knowledge document can be ingested.
- A questionnaire can be mapped.
- Answers can be generated.
- Review approval writes answer memory.
- Export package downloads successfully.

## License

SecureFlow AI is released under the MIT License.

Copyright (c) 2026 Cholaraja R P.

See `LICENSE` for the full license text.
