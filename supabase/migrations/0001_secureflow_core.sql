create extension if not exists "pgcrypto";
create extension if not exists "vector";
create extension if not exists "citext";

create type public.organization_plan as enum ('free', 'pro', 'enterprise');
create type public.user_role as enum ('admin', 'reviewer', 'viewer');
create type public.document_type as enum ('policy', 'questionnaire', 'evidence');
create type public.processing_status as enum ('uploaded', 'processing', 'ready', 'failed');
create type public.questionnaire_status as enum ('uploaded', 'mapped', 'generated', 'in_review', 'approved', 'exported', 'failed');
create type public.answer_category as enum ('security', 'privacy', 'infra', 'legal', 'ai_governance', 'other');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  plan public.organization_plan not null default 'free',
  stripe_customer_id text unique,
  created_at timestamptz not null default now()
);

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  email citext not null unique,
  role public.user_role not null default 'viewer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  type public.document_type not null,
  filename text not null,
  storage_path text not null,
  status public.processing_status not null default 'uploaded',
  checksum text not null,
  metadata jsonb not null default '{}'::jsonb,
  error_message text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, checksum)
);

create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  content text not null,
  embedding vector(3072) not null,
  metadata jsonb not null default '{}'::jsonb,
  framework text,
  risk_level text check (risk_level in ('low', 'medium', 'high', 'critical') or risk_level is null),
  approval_status text not null default 'approved' check (approval_status in ('approved', 'draft', 'expired')),
  source_created_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.questionnaires (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  file_path text not null,
  filename text not null,
  status public.questionnaire_status not null default 'uploaded',
  workbook_metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  questionnaire_id uuid not null references public.questionnaires(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  text text not null,
  sheet_name text not null,
  cell_reference text not null,
  answer_cell_reference text not null,
  confidence numeric(5,2) not null default 0,
  category public.answer_category not null default 'other',
  mapping_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (questionnaire_id, sheet_name, cell_reference)
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null unique references public.questions(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  generated_answer text not null,
  approved_answer text,
  confidence numeric(5,2) not null default 0,
  citations jsonb not null default '[]'::jsonb,
  reason text not null default '',
  requires_review boolean not null default true,
  reviewer_id uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.approved_answers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  question_text text not null,
  answer_text text not null,
  category public.answer_category not null default 'other',
  source_answer_id uuid references public.answers(id) on delete set null,
  embedding vector(3072) not null,
  approval_count integer not null default 1,
  last_approved_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  user_id uuid references public.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  timestamp timestamptz not null default now()
);

create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  provider text not null,
  model text not null,
  operation text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_usd numeric(12,6) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.billing_subscriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  stripe_subscription_id text not null unique,
  stripe_customer_id text not null,
  status text not null,
  price_id text not null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create index documents_org_status_idx on public.documents(org_id, status);
create index chunks_document_idx on public.chunks(document_id);
create index chunks_org_idx on public.chunks(org_id);
create index chunks_embedding_hnsw_idx on public.chunks using hnsw (embedding vector_cosine_ops);
create index approved_answers_embedding_hnsw_idx on public.approved_answers using hnsw (embedding vector_cosine_ops);
create index questionnaires_org_status_idx on public.questionnaires(org_id, status);
create index questions_questionnaire_idx on public.questions(questionnaire_id);
create index answers_org_review_idx on public.answers(org_id, requires_review, confidence);
create index audit_logs_org_time_idx on public.audit_logs(org_id, timestamp desc);
create index billing_subscriptions_org_idx on public.billing_subscriptions(org_id, status);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_touch_updated_at
before update on public.users
for each row execute function public.touch_updated_at();

create trigger documents_touch_updated_at
before update on public.documents
for each row execute function public.touch_updated_at();

create trigger questionnaires_touch_updated_at
before update on public.questionnaires
for each row execute function public.touch_updated_at();

create trigger answers_touch_updated_at
before update on public.answers
for each row execute function public.touch_updated_at();

create trigger billing_subscriptions_touch_updated_at
before update on public.billing_subscriptions
for each row execute function public.touch_updated_at();

create or replace function public.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id from public.users where id = auth.uid()
$$;

create or replace function public.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_org_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_role() = 'admin'::public.user_role
$$;

create or replace function public.match_chunks(
  query_embedding vector(3072),
  match_org_id uuid,
  match_count integer default 8,
  min_similarity double precision default 0.68
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  metadata jsonb,
  framework text,
  risk_level text,
  approval_status text,
  similarity double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.document_id,
    c.content,
    c.metadata,
    c.framework,
    c.risk_level,
    c.approval_status,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  where c.org_id = match_org_id
    and c.approval_status = 'approved'
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit match_count
$$;

create or replace function public.match_approved_answers(
  query_embedding vector(3072),
  match_org_id uuid,
  match_count integer default 4,
  min_similarity double precision default 0.74
)
returns table (
  id uuid,
  question_text text,
  answer_text text,
  category public.answer_category,
  approval_count integer,
  similarity double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    aa.id,
    aa.question_text,
    aa.answer_text,
    aa.category,
    aa.approval_count,
    1 - (aa.embedding <=> query_embedding) as similarity
  from public.approved_answers aa
  where aa.org_id = match_org_id
    and 1 - (aa.embedding <=> query_embedding) >= min_similarity
  order by aa.embedding <=> query_embedding
  limit match_count
$$;

alter table public.organizations enable row level security;
alter table public.users enable row level security;
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
alter table public.questionnaires enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.approved_answers enable row level security;
alter table public.audit_logs enable row level security;
alter table public.ai_usage_events enable row level security;
alter table public.billing_subscriptions enable row level security;

create policy "org members read their organization"
on public.organizations for select
to authenticated
using (id = public.current_org_id());

create policy "admins update their organization"
on public.organizations for update
to authenticated
using (id = public.current_org_id() and public.is_org_admin())
with check (id = public.current_org_id() and public.is_org_admin());

create policy "members read org users"
on public.users for select
to authenticated
using (org_id = public.current_org_id());

create policy "admins manage org users"
on public.users for update
to authenticated
using (org_id = public.current_org_id() and public.is_org_admin())
with check (org_id = public.current_org_id() and public.is_org_admin());

create policy "members read org documents"
on public.documents for select
to authenticated
using (org_id = public.current_org_id());

create policy "admins and reviewers manage documents"
on public.documents for all
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read org chunks"
on public.chunks for select
to authenticated
using (org_id = public.current_org_id());

create policy "admins and reviewers manage chunks"
on public.chunks for all
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read org questionnaires"
on public.questionnaires for select
to authenticated
using (org_id = public.current_org_id());

create policy "admins and reviewers manage questionnaires"
on public.questionnaires for all
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read org questions"
on public.questions for select
to authenticated
using (org_id = public.current_org_id());

create policy "admins and reviewers manage questions"
on public.questions for all
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read org answers"
on public.answers for select
to authenticated
using (org_id = public.current_org_id());

create policy "reviewers update org answers"
on public.answers for update
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "system inserts org answers"
on public.answers for insert
to authenticated
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read approved answer memory"
on public.approved_answers for select
to authenticated
using (org_id = public.current_org_id());

create policy "reviewers manage approved answer memory"
on public.approved_answers for all
to authenticated
using (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'))
with check (org_id = public.current_org_id() and public.current_role() in ('admin', 'reviewer'));

create policy "members read audit logs"
on public.audit_logs for select
to authenticated
using (org_id = public.current_org_id());

create policy "members read usage events"
on public.ai_usage_events for select
to authenticated
using (org_id = public.current_org_id());

create policy "members read billing subscriptions"
on public.billing_subscriptions for select
to authenticated
using (org_id = public.current_org_id());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'secureflow-documents',
  'secureflow-documents',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ]
)
on conflict (id) do nothing;

create policy "org scoped storage reads"
on storage.objects for select
to authenticated
using (
  bucket_id = 'secureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_org_id()
);

create policy "org scoped storage writes"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'secureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_org_id()
  and public.current_role() in ('admin', 'reviewer')
);

create policy "org scoped storage updates"
on storage.objects for update
to authenticated
using (
  bucket_id = 'secureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_org_id()
  and public.current_role() in ('admin', 'reviewer')
)
with check (
  bucket_id = 'secureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_org_id()
  and public.current_role() in ('admin', 'reviewer')
);
