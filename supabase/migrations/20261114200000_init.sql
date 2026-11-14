create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'New user',
  email text,
  role text not null default 'follower' check (role in ('follower','trader')),
  kyc text not null default 'none' check (kyc in ('none','verified')),
  onboarded boolean not null default false,
  plan text check (plan in ('base','auto','pro')),
  billing text not null default 'monthly' check (billing in ('monthly','yearly')),
  creator_plan boolean not null default false,
  trader_verified boolean not null default false,
  balance numeric not null default 10000,
  alerts jsonb not null default '{"telegram":false,"email":false,"telegramHandle":""}',
  risk_guard jsonb not null default '{"dailyCap":500,"pauseOnDrawdown":0.12,"trailing":true,"volSizing":true}',
  xp int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.traders (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete set null,
  slug text unique not null,
  name text not null,
  bio text not null default '',
  style text not null default 'Swing',
  markets text[] not null default '{crypto}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  platform text not null,
  mode text not null default 'api',
  address text,
  can_trade boolean not null default false,
  simulated boolean not null default true,
  balance numeric not null default 0,
  meta jsonb not null default '{}',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, platform)
);

create table public.follows (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  trader_id text not null references public.traders(id) on delete cascade,
  autopilot boolean not null default false,
  allocation numeric not null default 1000,
  created_at timestamptz not null default now(),
  primary key (user_id, trader_id)
);

create table public.signals (
  id uuid primary key default gen_random_uuid(),
  trader_id text not null references public.traders(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('long','short')),
  entry numeric not null check (entry > 0),
  tp1 numeric not null, tp2 numeric not null, sl numeric not null,
  timeframe text not null default '4H',
  note text not null default '',
  copilot text not null default '',
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  check ((side = 'long' and tp1 > entry and sl < entry) or (side = 'short' and tp1 < entry and sl > entry))
);
create index signals_recent on public.signals (created_at desc);

create table public.positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  signal_id uuid references public.signals(id) on delete set null,
  trader_id text not null references public.traders(id),
  symbol text not null,
  side text not null check (side in ('long','short')),
  entry numeric not null check (entry > 0),
  size numeric not null check (size > 0 and size <= 100000),
  tp numeric, sl numeric, platform text,
  auto boolean not null default false,
  status text not null default 'open' check (status in ('open','closed')),
  exit numeric, pnl numeric,
  exit_reason text check (exit_reason in ('target','stop','manual','expired')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);
create index positions_mine on public.positions (user_id, opened_at desc);
create unique index positions_one_per_signal on public.positions (user_id, signal_id) where signal_id is not null;

create table public.activity (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  level text not null default 'info' check (level in ('info','success','warn','loss')),
  text text not null,
  trader_id text, symbol text, signal_id uuid,
  created_at timestamptz not null default now()
);
create index activity_mine on public.activity (user_id, id desc);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('deposit','withdrawal','subscription','payout')),
  amount numeric not null,
  method text not null default '',
  created_at timestamptz not null default now()
);

create table public.trade_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('copy','profit','loss')),
  masked_user text not null,
  trader_id text not null, symbol text not null, side text not null,
  amount numeric not null,
  auto boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null,
  trader_id text references public.traders(id) on delete set null,
  kind text not null default 'text',
  body text not null default '',
  signal_id uuid references public.signals(id) on delete set null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.reactions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  post_id text not null,
  kind text not null check (kind in ('like','save','vote')),
  value int not null default 1,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id, kind)
);

create table public.course_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course text not null,
  lessons int[] not null default '{}',
  owned boolean not null default false,
  primary key (user_id, course)
);

-- helpers
create or replace function public.fmt_price(p numeric) returns text language sql immutable as $$
  select '$' || case when p >= 1000 then to_char(p, 'FM999,999,990.00') when p >= 1 then to_char(p, 'FM9990.00') else to_char(p, 'FM0.0000') end
$$;
create or replace function public.fmt_money(p numeric) returns text language sql immutable as $$
  select case when p >= 0 then '+$' else '-$' end || to_char(abs(p), 'FM999,999,990.00')
$$;

-- new auth user -> profile + demo funds
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email, role)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
          new.email,
          case when new.raw_user_meta_data->>'role' = 'trader' then 'trader' else 'follower' end)
  on conflict (id) do nothing;
  insert into public.transactions (user_id, type, amount, method) values (new.id, 'deposit', 10000, 'Demo funds (paper trading)');
  return new;
exception when others then
  raise warning 'handle_new_user: %', sqlerrm;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- copy engine: a new signal fans out to followers
create or replace function public.copy_signal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  f record; v_trader text; v_size numeric; v_cap numeric; v_side text := upper(new.side);
begin
  select name into v_trader from public.traders where id = new.trader_id;
  for f in
    select fo.user_id, fo.autopilot, fo.allocation, p.plan, p.risk_guard,
           (select c.platform from public.connections c where c.user_id = fo.user_id and c.can_trade order by c.created_at limit 1) as platform
    from public.follows fo join public.profiles p on p.id = fo.user_id
    where fo.trader_id = new.trader_id
  loop
    insert into public.activity (user_id, level, text, trader_id, symbol, signal_id)
    values (f.user_id, 'info', format('Signal received from %s: %s %s at %s', v_trader, v_side, new.symbol, public.fmt_price(new.entry)), new.trader_id, new.symbol, new.id);
    if f.autopilot and f.plan in ('auto','pro') then
      if f.platform is null then
        insert into public.activity (user_id, level, text, trader_id, symbol, signal_id)
        values (f.user_id, 'warn', format('No connected account with trading enabled for %s. Alert sent instead.', new.symbol), new.trader_id, new.symbol, new.id);
      else
        v_cap := coalesce((f.risk_guard->>'dailyCap')::numeric, 500);
        v_size := round(f.allocation * 0.25);
        if f.plan = 'pro' and coalesce((f.risk_guard->>'volSizing')::boolean, false) then v_size := round(v_size * 0.85); end if;
        v_size := greatest(least(v_size, v_cap), 1);
        insert into public.activity (user_id, level, text, trader_id, symbol, signal_id) values
          (f.user_id, 'info', case when f.plan = 'pro'
             then format('Risk Guard: volatility normal, size set to $%s (cap $%s/day)', v_size, v_cap)
             else format('Risk check passed: $%s within your $%s daily cap', v_size, v_cap) end, new.trader_id, new.symbol, new.id),
          (f.user_id, 'info', format('Paper order sent to %s: %s $%s of %s', initcap(f.platform), v_side, v_size, new.symbol), new.trader_id, new.symbol, new.id);
        insert into public.positions (user_id, signal_id, trader_id, symbol, side, entry, size, tp, sl, platform, auto)
        values (f.user_id, new.id, new.trader_id, new.symbol, new.side, new.entry, v_size, new.tp1, new.sl, f.platform, true)
        on conflict do nothing;
        insert into public.activity (user_id, level, text, trader_id, symbol, signal_id)
        values (f.user_id, 'success', format('Filled %s %s at %s. Stop and target attached.', v_side, new.symbol, public.fmt_price(new.entry)), new.trader_id, new.symbol, new.id);
      end if;
    end if;
  end loop;
  return new;
exception when others then
  raise warning 'copy_signal: %', sqlerrm;
  return new;
end $$;
create trigger signals_copy after insert on public.signals for each row execute function public.copy_signal();

-- positions: P&L computed here, closed rows frozen, tape and log written here
create or replace function public.position_before() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if old.status = 'closed' then return old; end if;
    new.user_id := old.user_id; new.signal_id := old.signal_id; new.symbol := old.symbol; new.side := old.side;
    new.entry := old.entry; new.size := old.size; new.opened_at := old.opened_at;
  end if;
  if new.status = 'closed' then
    if new.exit is null or new.exit <= 0 then raise exception 'exit price required'; end if;
    new.pnl := round(new.size * (case when new.side = 'long' then new.exit / new.entry - 1 else new.entry / new.exit - 1 end), 2);
    new.closed_at := coalesce(new.closed_at, now());
    new.exit_reason := coalesce(new.exit_reason, 'manual');
  else
    new.pnl := null; new.exit := null; new.closed_at := null; new.exit_reason := null;
  end if;
  return new;
end $$;
create trigger positions_before before insert or update on public.positions for each row execute function public.position_before();

create or replace function public.position_after() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_mask text := 'User ••••' || right(regexp_replace(new.user_id::text, '\D', '', 'g'), 4);
begin
  if tg_op = 'INSERT' then
    insert into public.trade_events (kind, masked_user, trader_id, symbol, side, amount, auto)
    values ('copy', v_mask, new.trader_id, new.symbol, new.side, new.size, new.auto);
  elsif old.status = 'open' and new.status = 'closed' then
    insert into public.trade_events (kind, masked_user, trader_id, symbol, side, amount, auto)
    values (case when new.pnl >= 0 then 'profit' else 'loss' end, v_mask, new.trader_id, new.symbol, new.side, new.pnl, new.auto);
    insert into public.activity (user_id, level, text, trader_id, symbol, signal_id)
    values (new.user_id, case when new.pnl >= 0 then 'success' else 'loss' end,
      case new.exit_reason
        when 'target' then format('Target hit on %s: closed %s', new.symbol, public.fmt_money(new.pnl))
        when 'stop' then format('Stop hit on %s: closed %s, loss capped as planned', new.symbol, public.fmt_money(new.pnl))
        when 'expired' then format('Signal expired on %s: closed at market %s', new.symbol, public.fmt_money(new.pnl))
        else format('Closed %s at market: %s', new.symbol, public.fmt_money(new.pnl)) end,
      new.trader_id, new.symbol, new.signal_id);
  end if;
  return new;
end $$;
create trigger positions_after after insert or update on public.positions for each row execute function public.position_after();

-- public aggregates
create or replace function public.trader_stats() returns table (trader_id text, followers bigint, autopilot bigint, copied bigint, realized numeric)
language sql stable security definer set search_path = '' as $$
  select t.id,
    (select count(*) from public.follows f where f.trader_id = t.id),
    (select count(*) from public.follows f where f.trader_id = t.id and f.autopilot),
    (select count(*) from public.positions p where p.trader_id = t.id),
    (select coalesce(sum(p.pnl), 0) from public.positions p where p.trader_id = t.id and p.status = 'closed')
  from public.traders t
$$;
create or replace function public.signal_delivery(p_signal uuid) returns table (delivered bigint, copied bigint)
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.follows f join public.signals s on s.trader_id = f.trader_id where s.id = p_signal),
         (select count(*) from public.positions p where p.signal_id = p_signal and p.auto)
$$;
create or replace function public.reaction_counts() returns table (post_id text, kind text, value int, n bigint)
language sql stable security definer set search_path = '' as $$
  select r.post_id, r.kind, r.value, count(*) from public.reactions r where r.kind in ('like','vote') group by 1, 2, 3
$$;

-- demo trigger: any signed-in user can ask a demo trader to publish
create or replace function public.demo_publish_signal(p_trader text, p_symbol text, p_side text, p_entry numeric, p_tp1 numeric,
  p_tp2 numeric, p_sl numeric, p_timeframe text, p_note text, p_copilot text, p_source text default 'demo-trigger')
returns public.signals language plpgsql security definer set search_path = '' as $$
declare s public.signals;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if not exists (select 1 from public.traders where id = p_trader and is_demo and user_id is not null) then raise exception 'not a demo seller'; end if;
  if abs(p_tp1 / p_entry - 1) > 0.2 or abs(p_sl / p_entry - 1) > 0.2 then raise exception 'levels out of range'; end if;
  if (select count(*) from public.signals where source <> 'manual' and created_at > now() - interval '1 hour') > 120 then raise exception 'demo rate limit'; end if;
  insert into public.signals (trader_id, symbol, side, entry, tp1, tp2, sl, timeframe, note, copilot, source)
  values (p_trader, p_symbol, p_side, p_entry, p_tp1, p_tp2, p_sl, p_timeframe, p_note, p_copilot,
          case when p_source in ('market-seed','demo-trigger') then p_source else 'demo-trigger' end)
  returning * into s;
  return s;
end $$;
revoke execute on function public.demo_publish_signal from public, anon;
grant execute on function public.demo_publish_signal to authenticated;

-- row-level security
alter table public.profiles enable row level security;
alter table public.traders enable row level security;
alter table public.connections enable row level security;
alter table public.follows enable row level security;
alter table public.signals enable row level security;
alter table public.positions enable row level security;
alter table public.activity enable row level security;
alter table public.transactions enable row level security;
alter table public.trade_events enable row level security;
alter table public.posts enable row level security;
alter table public.reactions enable row level security;
alter table public.course_progress enable row level security;

create policy profiles_read on public.profiles for select using (id = auth.uid());
create policy profiles_insert on public.profiles for insert with check (id = auth.uid());
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy traders_read on public.traders for select using (true);
create policy traders_insert on public.traders for insert with check (user_id = auth.uid() and is_demo = false);
create policy traders_update on public.traders for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy connections_own on public.connections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy follows_own on public.follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy signals_read on public.signals for select using (true);
create policy signals_publish on public.signals for insert
  with check (source = 'manual' and exists (select 1 from public.traders t where t.id = trader_id and t.user_id = auth.uid()));
create policy positions_read on public.positions for select using (user_id = auth.uid());
create policy positions_insert on public.positions for insert with check (user_id = auth.uid() and status = 'open');
create policy positions_update on public.positions for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy positions_delete on public.positions for delete using (user_id = auth.uid());
create policy activity_own on public.activity for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy transactions_own on public.transactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tape_read on public.trade_events for select using (true);
create policy posts_read on public.posts for select using (true);
create policy posts_insert on public.posts for insert with check (user_id = auth.uid());
create policy posts_delete on public.posts for delete using (user_id = auth.uid());
create policy reactions_own on public.reactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy courses_own on public.course_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.traders, public.signals, public.trade_events, public.posts to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.trader_stats, public.reaction_counts to anon, authenticated;
grant execute on function public.signal_delivery to authenticated;

alter publication supabase_realtime add table public.signals, public.positions, public.activity, public.trade_events, public.posts;
