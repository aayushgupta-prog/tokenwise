-- Saved reports and the leads that ask for them.
--
-- Reports hold only the workload and the engine's result. Email, company and
-- role live in leads, which reference a report but are never joined into the
-- public page. Row-level security is on for both tables with no policies, so
-- the anon and authenticated keys can read or write nothing. Only the server's
-- secret key, which bypasses RLS, touches them.

create table public.reports (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{12}$'),
  created_at timestamptz not null default now(),
  prices_checked_on date not null,
  lines jsonb not null,
  report jsonb not null,
  current_cost numeric not null,
  optimised_cost numeric not null,
  monthly_saving numeric not null
);

create table public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  report_id text not null references public.reports (id) on delete cascade,
  intent text not null check (intent in ('report', 'call', 'price-alert')),
  email text not null check (char_length(email) <= 254),
  company text check (char_length(company) <= 100),
  role text check (char_length(role) <= 60),
  spend_band text check (spend_band in ('under-1k', '1k-10k', '10k-50k', 'over-50k'))
);

create index leads_report_id on public.leads (report_id);

alter table public.reports enable row level security;
alter table public.leads enable row level security;

revoke all on public.reports, public.leads from anon, authenticated;
