-- ============================================================
-- GFSI × SSCI Unified Benchmarking Platform
-- Supabase Database Schema
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

create type initiative_type as enum ('GFSI', 'SSCI', 'BOTH');
create type benchmark_phase as enum ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'MCA');
create type benchmark_status as enum ('active', 'on_hold', 'completed', 'cancelled');
create type alignment_score as enum ('aligned', 'partial', 'not_aligned', 'pending');
create type finding_classification as enum ('major', 'minor', 'observation');
create type finding_status as enum ('open', 'capa_submitted', 'capa_accepted', 'closed');
create type capa_status as enum ('draft', 'submitted', 'under_review', 'accepted', 'rejected', 'closed');
create type user_role as enum ('cpo', 'stm_gfsi', 'stm_ssci', 'hoo', 'sc_member', 'admin');
create type recognition_status as enum ('not_recognized', 'conditional', 'recognized', 'suspended', 'withdrawn');
create type document_type as enum ('application', 'self_assessment', 'evidence', 'capa', 'findings_report', 'contract', 'sc_dossier', 'other');

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  email text not null,
  role user_role not null default 'cpo',
  organisation text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Admins and HoO can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- CPO ACCOUNTS
-- ============================================================

create table public.cpos (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  short_code text unique not null,
  initiative initiative_type not null,
  contact_name text,
  contact_email text,
  website text,
  country text,
  recognition_status_gfsi recognition_status default 'not_recognized',
  recognition_status_ssci recognition_status default 'not_recognized',
  salesforce_account_id text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.cpos enable row level security;

create policy "CPOs can view their own record"
  on public.cpos for select
  using (
    exists (
      select 1 from public.cpo_users cu
      where cu.cpo_id = id and cu.user_id = auth.uid()
    )
  );

create policy "STMs and above can view all CPOs"
  on public.cpos for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci', 'sc_member')
    )
  );

create policy "Admins can manage CPOs"
  on public.cpos for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- CPO <-> User mapping
create table public.cpo_users (
  id uuid default uuid_generate_v4() primary key,
  cpo_id uuid references public.cpos on delete cascade not null,
  user_id uuid references auth.users on delete cascade not null,
  is_primary boolean default false,
  created_at timestamptz default now(),
  unique(cpo_id, user_id)
);

alter table public.cpo_users enable row level security;

create policy "Users can see their own CPO associations"
  on public.cpo_users for select
  using (user_id = auth.uid());

create policy "STMs and above can see all CPO associations"
  on public.cpo_users for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- BmRs CRITERIA LIBRARY (versioned)
-- ============================================================

create table public.bmrs_versions (
  id uuid default uuid_generate_v4() primary key,
  initiative initiative_type not null,
  version_label text not null, -- e.g. "GFSI BmRs v2023.1"
  published_at timestamptz default now(),
  is_active boolean default true,
  notes text,
  created_by uuid references auth.users,
  created_at timestamptz default now()
);

alter table public.bmrs_versions enable row level security;
create policy "All authenticated users can view BmRs versions"
  on public.bmrs_versions for select to authenticated using (true);
create policy "Admins can manage BmRs versions"
  on public.bmrs_versions for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'stm_gfsi', 'stm_ssci')));

create table public.criteria (
  id uuid default uuid_generate_v4() primary key,
  bmrs_version_id uuid references public.bmrs_versions on delete cascade not null,
  chapter text not null,
  criterion_number text not null, -- e.g. "2.3.1"
  title text not null,
  description text not null,
  initiative initiative_type not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table public.criteria enable row level security;
create policy "All authenticated users can view criteria"
  on public.criteria for select to authenticated using (true);
create policy "STMs and admins can manage criteria"
  on public.criteria for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'stm_gfsi', 'stm_ssci')));

-- ============================================================
-- BENCHMARKS (one per CPO per initiative per cycle)
-- ============================================================

create table public.benchmarks (
  id uuid default uuid_generate_v4() primary key,
  cpo_id uuid references public.cpos on delete cascade not null,
  initiative initiative_type not null check (initiative in ('GFSI', 'SSCI')),
  bmrs_version_id uuid references public.bmrs_versions,
  current_phase benchmark_phase default 'A',
  status benchmark_status default 'active',
  stm_owner_id uuid references auth.users,
  start_date date default current_date,
  target_completion_date date,
  actual_completion_date date,
  recognition_outcome recognition_status,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.benchmarks enable row level security;

create policy "CPOs can view their own benchmarks"
  on public.benchmarks for select
  using (
    exists (
      select 1 from public.cpo_users cu
      where cu.cpo_id = benchmarks.cpo_id and cu.user_id = auth.uid()
    )
  );

create policy "STMs and above can view all benchmarks"
  on public.benchmarks for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci', 'sc_member')
    )
  );

create policy "STMs and admins can manage benchmarks"
  on public.benchmarks for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'stm_gfsi', 'stm_ssci', 'hoo')
    )
  );

-- Phase tracking per benchmark
create table public.benchmark_phases (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  phase benchmark_phase not null,
  started_at timestamptz,
  deadline date,
  completed_at timestamptz,
  extended_deadline date,
  extension_reason text,
  stm_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(benchmark_id, phase)
);

alter table public.benchmark_phases enable row level security;
create policy "CPOs can view phases for their benchmarks"
  on public.benchmark_phases for select
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = benchmark_phases.benchmark_id and cu.user_id = auth.uid()
    )
  );
create policy "STMs and above can manage phases"
  on public.benchmark_phases for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- SELF-ASSESSMENTS
-- ============================================================

create table public.self_assessments (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  criterion_id uuid references public.criteria not null,
  response_text text,
  alignment_score alignment_score default 'pending',
  ai_confidence_score numeric(3,2), -- 0.00 to 1.00
  ai_flags text[], -- array of AI-detected gaps
  stm_override_score alignment_score,
  stm_notes text,
  submitted_at timestamptz,
  last_updated_at timestamptz default now(),
  created_at timestamptz default now()
);

alter table public.self_assessments enable row level security;
create policy "CPOs can manage their own self-assessments"
  on public.self_assessments for all
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = self_assessments.benchmark_id and cu.user_id = auth.uid()
    )
  );
create policy "STMs and above can view and manage self-assessments"
  on public.self_assessments for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- FINDINGS & CAPAS
-- ============================================================

create table public.findings (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  criterion_id uuid references public.criteria,
  classification finding_classification not null,
  title text not null,
  description text not null,
  ai_drafted boolean default false,
  stm_author_id uuid references auth.users not null,
  status finding_status default 'open',
  raised_at timestamptz default now(),
  closed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.findings enable row level security;
create policy "CPOs can view findings for their benchmarks"
  on public.findings for select
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = findings.benchmark_id and cu.user_id = auth.uid()
    )
  );
create policy "STMs can manage findings"
  on public.findings for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

create table public.capas (
  id uuid default uuid_generate_v4() primary key,
  finding_id uuid references public.findings on delete cascade not null,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  description text not null,
  implementation_plan text,
  ai_suggestion text,
  status capa_status default 'draft',
  iteration_count integer default 0,
  due_date date,
  submitted_at timestamptz,
  stm_assessment text,
  accepted_at timestamptz,
  closed_at timestamptz,
  closure_evidence text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.capas enable row level security;
create policy "CPOs can manage their CAPAs"
  on public.capas for all
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = capas.benchmark_id and cu.user_id = auth.uid()
    )
  );
create policy "STMs can manage all CAPAs"
  on public.capas for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- DOCUMENTS
-- ============================================================

create table public.documents (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade,
  cpo_id uuid references public.cpos,
  doc_type document_type not null,
  title text not null,
  description text,
  file_path text not null, -- Supabase Storage path
  file_name text not null,
  file_size_bytes bigint,
  mime_type text,
  version integer default 1,
  is_final boolean default false,
  initiative initiative_type,
  bmrs_version_id uuid references public.bmrs_versions,
  uploaded_by uuid references auth.users not null,
  finding_id uuid references public.findings,
  capa_id uuid references public.capas,
  created_at timestamptz default now()
);

alter table public.documents enable row level security;
create policy "CPOs can view documents for their benchmarks"
  on public.documents for select
  using (
    exists (
      select 1 from public.cpo_users cu
      where cu.cpo_id = documents.cpo_id and cu.user_id = auth.uid()
    )
  );
create policy "CPOs can upload documents"
  on public.documents for insert
  with check (uploaded_by = auth.uid());
create policy "STMs and above can manage all documents"
  on public.documents for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- MESSAGES (centralised comms)
-- ============================================================

create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  sender_id uuid references auth.users not null,
  body text not null,
  is_read boolean default false,
  read_at timestamptz,
  created_at timestamptz default now()
);

alter table public.messages enable row level security;
create policy "Participants can view messages for their benchmarks"
  on public.messages for select
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = messages.benchmark_id and cu.user_id = auth.uid()
    )
    or
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );
create policy "Authenticated users can send messages"
  on public.messages for insert
  with check (sender_id = auth.uid());

-- ============================================================
-- DEADLINES & ALERTS
-- ============================================================

create table public.deadlines (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  phase benchmark_phase not null,
  title text not null,
  due_date date not null,
  alert_days_before integer[] default '{7,14,30}',
  is_resolved boolean default false,
  resolved_at timestamptz,
  created_at timestamptz default now()
);

alter table public.deadlines enable row level security;
create policy "CPOs can view deadlines for their benchmarks"
  on public.deadlines for select
  using (
    exists (
      select 1 from public.benchmarks b
      join public.cpo_users cu on cu.cpo_id = b.cpo_id
      where b.id = deadlines.benchmark_id and cu.user_id = auth.uid()
    )
  );
create policy "STMs and above can manage deadlines"
  on public.deadlines for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci')
    )
  );

-- ============================================================
-- SC DOSSIERS
-- ============================================================

create table public.sc_dossiers (
  id uuid default uuid_generate_v4() primary key,
  benchmark_id uuid references public.benchmarks on delete cascade not null,
  stm_recommendation text,
  findings_summary text,
  capa_summary text,
  ai_generated boolean default false,
  ai_draft text,
  final_text text,
  submitted_at timestamptz,
  sc_vote text, -- 'approved', 'rejected', 'deferred'
  sc_vote_date date,
  sc_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.sc_dossiers enable row level security;
create policy "STMs and SC members can manage dossiers"
  on public.sc_dossiers for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role in ('admin', 'hoo', 'stm_gfsi', 'stm_ssci', 'sc_member')
    )
  );

-- ============================================================
-- SEED DATA - Demo CPOs, Criteria Versions, Benchmarks
-- ============================================================

-- Insert a demo BmRs version for GFSI
insert into public.bmrs_versions (id, initiative, version_label, is_active, notes)
values
  ('a1000000-0000-0000-0000-000000000001', 'GFSI', 'GFSI BmRs v2023.1', true, 'Current active version'),
  ('a1000000-0000-0000-0000-000000000002', 'SSCI', 'SSCI BmRs v2022.2', true, 'Current active version');

-- Insert sample criteria
insert into public.criteria (bmrs_version_id, chapter, criterion_number, title, description, initiative)
values
  ('a1000000-0000-0000-0000-000000000001', 'Auditor Competence', '1.1', 'Auditor qualification requirements', 'CPO must define minimum qualification requirements for auditors including education, experience and training.', 'GFSI'),
  ('a1000000-0000-0000-0000-000000000001', 'Auditor Competence', '1.2', 'Auditor ongoing training', 'CPO must demonstrate a systematic approach to auditor continuing professional development.', 'GFSI'),
  ('a1000000-0000-0000-0000-000000000001', 'Audit Protocol', '2.1', 'Audit scope definition', 'The audit protocol must clearly define the scope of the food safety management system being assessed.', 'GFSI'),
  ('a1000000-0000-0000-0000-000000000001', 'Audit Protocol', '2.2', 'Audit duration requirements', 'Minimum audit duration must be specified and justified based on site complexity.', 'GFSI'),
  ('a1000000-0000-0000-0000-000000000001', 'Follow-up Action', '3.1', 'Non-conformity management', 'CPO must have a defined process for managing non-conformities identified during audits.', 'GFSI'),
  ('a1000000-0000-0000-0000-000000000002', 'Auditor Competence', '1.1', 'Social compliance auditor requirements', 'CPO must define minimum qualification for social compliance auditors including labour law knowledge.', 'SSCI'),
  ('a1000000-0000-0000-0000-000000000002', 'Audit Protocol', '2.1', 'Social audit scope', 'The social audit protocol must cover all relevant ILO conventions and local labour requirements.', 'SSCI'),
  ('a1000000-0000-0000-0000-000000000002', 'Follow-up Action', '3.1', 'CAPA management for social findings', 'CPO must have a defined CAPA process for social compliance non-conformities.', 'SSCI');

-- Insert demo CPOs
insert into public.cpos (id, name, short_code, initiative, contact_name, contact_email, country, recognition_status_gfsi, recognition_status_ssci)
values
  ('b1000000-0000-0000-0000-000000000001', 'GlobalGAP', 'GGAP', 'BOTH', 'Marie Dupont', 'marie.dupont@globalgap.org', 'Germany', 'recognized', 'recognized'),
  ('b1000000-0000-0000-0000-000000000002', 'SQF Institute', 'SQF', 'GFSI', 'John Smith', 'j.smith@sqfi.com', 'United States', 'recognized', 'not_recognized'),
  ('b1000000-0000-0000-0000-000000000003', 'BSCI / amfori', 'BSCI', 'SSCI', 'Anna Fischer', 'a.fischer@amfori.org', 'Belgium', 'not_recognized', 'conditional'),
  ('b1000000-0000-0000-0000-000000000004', 'IFS Food', 'IFS', 'GFSI', 'Pierre Martin', 'p.martin@ifs-certification.com', 'France', 'recognized', 'not_recognized'),
  ('b1000000-0000-0000-0000-000000000005', 'Fair Trade USA', 'FTUSA', 'SSCI', 'Sarah Chen', 's.chen@fairtradeusa.org', 'United States', 'not_recognized', 'recognized');

-- ============================================================
-- HELPFUL VIEWS
-- ============================================================

create or replace view public.benchmark_overview as
select
  b.id,
  b.initiative,
  b.current_phase,
  b.status,
  b.start_date,
  b.target_completion_date,
  c.name as cpo_name,
  c.short_code as cpo_code,
  c.initiative as cpo_initiative,
  p.full_name as stm_name,
  coalesce(
    (select count(*) from public.findings f where f.benchmark_id = b.id and f.status = 'open'),
    0
  ) as open_findings_count,
  coalesce(
    (select count(*) from public.capas ca join public.findings f on f.id = ca.finding_id where f.benchmark_id = b.id and ca.status not in ('accepted', 'closed')),
    0
  ) as pending_capas_count,
  coalesce(
    (select min(d.due_date) from public.deadlines d where d.benchmark_id = b.id and d.is_resolved = false and d.due_date >= current_date),
    null
  ) as next_deadline,
  coalesce(
    (select count(*) from public.messages m where m.benchmark_id = b.id and m.is_read = false),
    0
  ) as unread_messages
from public.benchmarks b
join public.cpos c on c.id = b.cpo_id
left join public.profiles p on p.id = b.stm_owner_id;

-- Grant access to the view
grant select on public.benchmark_overview to authenticated;

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Auto-update updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_cpos_updated before update on public.cpos
  for each row execute function public.handle_updated_at();
create trigger on_benchmarks_updated before update on public.benchmarks
  for each row execute function public.handle_updated_at();
create trigger on_findings_updated before update on public.findings
  for each row execute function public.handle_updated_at();
create trigger on_capas_updated before update on public.capas
  for each row execute function public.handle_updated_at();
create trigger on_sc_dossiers_updated before update on public.sc_dossiers
  for each row execute function public.handle_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'cpo')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

-- Run these in Supabase Dashboard > Storage or via API:
-- insert into storage.buckets (id, name, public) values ('documents', 'documents', false);
-- insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true);
