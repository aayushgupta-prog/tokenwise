-- Rate limits and the daily LLM spend cap, shared by every server instance.
--
-- Until now these were counted in each server process's memory, so a restart
-- reset them and every extra instance got its own allowance. Here they live in
-- the database, and each change is one atomic step, so requests arriving on
-- different instances at the same moment cannot pass a limit together.
--
-- Additive only: two new tables and three functions. Nothing existing changes.
-- As with reports and leads, row-level security is on with no policies, the
-- browser keys get no access, and only the server's secret key can call the
-- functions.

-- One row per counted request. The key is a scope and a hash of the visitor's
-- address (for example "lead:3vQ..."), so raw addresses are never stored.
create table public.rate_limit_hits (
  key text not null check (char_length(key) <= 100),
  at timestamptz not null default now()
);

create index rate_limit_hits_key_at on public.rate_limit_hits (key, at);
create index rate_limit_hits_at on public.rate_limit_hits (at);

-- What the LLM key has spent, or has reserved for calls in flight, per UTC day.
create table public.llm_spend (
  day date primary key,
  spent_usd numeric not null default 0 check (spent_usd >= 0)
);

alter table public.rate_limit_hits enable row level security;
alter table public.llm_spend enable row level security;

revoke all on public.rate_limit_hits, public.llm_spend from anon, authenticated;

-- Decides one request against a per-minute and a per-day limit, over sliding
-- windows, and records it when it counts. A transaction-scoped lock on the key
-- makes requests for the same key take turns, whichever instance sends them.
-- With p_count_refused, refused requests count too, so a client that keeps
-- retrying stays refused.
create function public.take_rate_limit(
  p_key text,
  p_per_minute integer,
  p_per_day integer,
  p_count_refused boolean default false
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  -- This request, when it is not yet in the table.
  v_self integer := case when p_count_refused then 0 else 1 end;
  v_minute integer;
  v_day integer;
  v_oldest_minute timestamptz;
  v_oldest_day timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_key, 0));

  -- Forget this key's old requests, and a few stale rows of any key, so the
  -- table holds about one day of requests.
  delete from public.rate_limit_hits
    where key = p_key and at <= v_now - interval '1 day';
  delete from public.rate_limit_hits
    where ctid in (
      select ctid from public.rate_limit_hits
        where at <= v_now - interval '1 day' limit 100
    );

  if p_count_refused then
    insert into public.rate_limit_hits (key, at) values (p_key, v_now);
  end if;

  select
    count(*) filter (where at > v_now - interval '1 minute'),
    min(at) filter (where at > v_now - interval '1 minute'),
    count(*),
    min(at)
  into v_minute, v_oldest_minute, v_day, v_oldest_day
  from public.rate_limit_hits
  where key = p_key and at > v_now - interval '1 day';

  if v_minute + v_self > p_per_minute then
    return query select false,
      greatest(1, ceil(extract(epoch from
        coalesce(v_oldest_minute, v_now) + interval '1 minute' - v_now))::integer);
    return;
  end if;

  if v_day + v_self > p_per_day then
    return query select false,
      greatest(1, ceil(extract(epoch from
        coalesce(v_oldest_day, v_now) + interval '1 day' - v_now))::integer);
    return;
  end if;

  if not p_count_refused then
    insert into public.rate_limit_hits (key, at) values (p_key, v_now);
  end if;
  return query select true, 0;
end;
$$;

-- Adds a call's worst-case cost to the day only if the total stays within the
-- cap. One statement: Postgres locks the day's row while it checks and adds,
-- so two instances cannot both take the last of the budget. The cap is never
-- above $5, whatever the server asks for.
create function public.reserve_llm_spend(
  p_day date,
  p_amount numeric,
  p_cap numeric
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with reserved as (
    insert into public.llm_spend as s (day, spent_usd)
    select p_day, p_amount
      where p_amount >= 0 and p_amount <= least(p_cap, 5)
    on conflict (day) do update
      set spent_usd = s.spent_usd + excluded.spent_usd
      where s.spent_usd + excluded.spent_usd <= least(p_cap, 5)
    returning true
  )
  select exists (select 1 from reserved);
$$;

-- Replaces a reservation with what the call really cost, once known.
create function public.settle_llm_spend(
  p_day date,
  p_reserved numeric,
  p_actual numeric
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.llm_spend
    set spent_usd = greatest(0, spent_usd - p_reserved + p_actual)
    where day = p_day and p_reserved >= 0 and p_actual >= 0;
$$;

-- New functions can be run by everyone unless revoked. Only the server may.
revoke execute on function public.take_rate_limit(text, integer, integer, boolean)
  from public, anon, authenticated;
revoke execute on function public.reserve_llm_spend(date, numeric, numeric)
  from public, anon, authenticated;
revoke execute on function public.settle_llm_spend(date, numeric, numeric)
  from public, anon, authenticated;

grant execute on function public.take_rate_limit(text, integer, integer, boolean)
  to service_role;
grant execute on function public.reserve_llm_spend(date, numeric, numeric)
  to service_role;
grant execute on function public.settle_llm_spend(date, numeric, numeric)
  to service_role;
