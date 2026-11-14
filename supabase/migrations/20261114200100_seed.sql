-- seeded traders (ids/slugs match src/lib/mock/traders.ts)
insert into public.traders (id, slug, name, bio, style, markets, is_demo) values
  ('t1', 'alex-trades', 'Alex Trades', 'Six years swing-trading majors. Patient entries, tight stops, no leverage above 3x.', 'Swing', array['crypto']::text[], true),
  ('t2', 'mira-vale', 'Mira Vale', 'Ex-prop desk. I trade US tech momentum around earnings and macro events.', 'Momentum', array['stocks']::text[], true),
  ('t3', 'quantfox', 'QuantFox', 'Rules-based trend models on BTC, ETH and SOL. Every signal comes from the system.', 'Systematic', array['crypto']::text[], true),
  ('t4', 'daniel-okafor', 'Daniel Okafor', 'Large-cap swing trades with clear risk. I explain every setup in plain English.', 'Swing', array['stocks']::text[], true),
  ('t5', 'luna-satori', 'Luna Satori', 'Riding the big moves, cutting the small ones. Weekly market notes on the feed.', 'Trend', array['crypto']::text[], true),
  ('t6', 'viktor-hale', 'Viktor Hale', 'Macro first, charts second. Rates, liquidity and where money is flowing.', 'Macro', array['crypto','stocks']::text[], true),
  ('t7', 'sofia-reyes', 'Sofia Reyes', 'Mid-term positions in quality growth names. Low turnover, high conviction.', 'Growth', array['stocks']::text[], true),
  ('t8', 'blocksage', 'BlockSage', 'On-chain data meets price action. Mostly large-cap alts with defined exits.', 'Altcoins', array['crypto']::text[], true),
  ('t9', 'ethan-park', 'Ethan Park', 'Earnings-season specialist. Pre- and post-report setups on US equities.', 'Earnings', array['stocks']::text[], true),
  ('t10', 'nadia-rahimova', 'Nadia Rahimova', 'Breakouts and retests on 4H charts. Clear invalidation on every call.', 'Breakout', array['crypto']::text[], true),
  ('t11', 'theo-brandt', 'Theo Brandt', 'Value with a catalyst. Slow, steady and documented.', 'Value', array['stocks']::text[], true),
  ('t12', 'aria-kaplan', 'Aria Kaplan', 'Short-term intraday setups during peak liquidity hours.', 'Scalping', array['crypto']::text[], true),
  ('t13', 'orion-desk', 'Orion Desk', 'A two-person desk running trend strategies across crypto and US indices.', 'Trend', array['crypto','stocks']::text[], true),
  ('t14', 'kenji-mori', 'Kenji Mori', 'Momentum rotations across top-20 coins. Always with a stop.', 'Momentum', array['crypto']::text[], true),
  ('t15', 'grace-whitfield', 'Grace Whitfield', 'Dividend growth and covered setups for calmer portfolios.', 'Dividend', array['stocks']::text[], true),
  ('t16', 'rashid-aliyev', 'Rashid Aliyev', 'Swing trades on majors with strict 1–2% risk per idea.', 'Swing', array['crypto']::text[], true),
  ('t17', 'chloe-martin', 'Chloe Martin', 'Semis and software. I share my watchlist every Monday.', 'Tech', array['stocks']::text[], true),
  ('t18', 'marco-bellini', 'Marco Bellini', 'Cross-asset views, fewer trades, bigger picture.', 'Macro', array['crypto','stocks']::text[], true),
  ('t19', 'ivy-zhang', 'Ivy Zhang', 'Wallet flows and funding data to time entries on ETH and SOL.', 'On-chain', array['crypto']::text[], true),
  ('t20', 'samuel-brooks', 'Samuel Brooks', 'Two to ten day swings on liquid US names.', 'Swing', array['stocks']::text[], true),
  ('t21', 'elena-petrova', 'Elena Petrova', 'Fast intraday ideas with small targets and smaller stops.', 'Scalping', array['crypto']::text[], true),
  ('t22', 'jonah-reed', 'Jonah Reed', 'Relative-strength leaders, cut losers early.', 'Momentum', array['stocks']::text[], true),
  ('t23', 'zara-malik', 'Zara Malik', 'Weekly trend following. Few signals, long holds.', 'Trend', array['crypto']::text[], true),
  ('t24', 'lucas-ferreira', 'Lucas Ferreira', 'Balanced swing book across BTC, ETH and mega-cap tech.', 'Swing', array['crypto','stocks']::text[], true)
on conflict (id) do nothing;

-- demo accounts, password: copyra-demo-2026
do $$
declare u record;
begin
  for u in select * from (values
    ('00000000-0000-4000-a000-000000000001'::uuid, 'sam@copyra.demo', 'Sam Rivera', 'follower'),
    ('00000000-0000-4000-a000-000000000002'::uuid, 'mia@copyra.demo', 'Mia Chen', 'follower'),
    ('00000000-0000-4000-a000-000000000003'::uuid, 'omar@copyra.demo', 'Omar Haddad', 'follower'),
    ('00000000-0000-4000-a000-000000000004'::uuid, 'lena@copyra.demo', 'Lena Novak', 'follower'),
    ('00000000-0000-4000-a000-000000000011'::uuid, 'alex@copyra.demo', 'Alex Trades', 'trader'),
    ('00000000-0000-4000-a000-000000000013'::uuid, 'quantfox@copyra.demo', 'QuantFox', 'trader'),
    ('00000000-0000-4000-a000-000000000015'::uuid, 'luna@copyra.demo', 'Luna Satori', 'trader'),
    ('00000000-0000-4000-a000-000000000018'::uuid, 'blocksage@copyra.demo', 'BlockSage', 'trader'),
    ('00000000-0000-4000-a000-000000000020'::uuid, 'nadia@copyra.demo', 'Nadia Rahimova', 'trader')
  ) as v(id, email, name, role)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('copyra-demo-2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', u.name, 'role', u.role),
      now(), now(), '', '', '', '')
    on conflict (id) do nothing;
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now())
    on conflict do nothing;
  end loop;
end $$;

update public.profiles set is_demo = true, kyc = 'verified', onboarded = true, plan = 'auto', xp = 650,
  alerts = '{"telegram":true,"email":true,"telegramHandle":"@copyra_demo"}'
where id in ('00000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-a000-000000000004');
update public.profiles set is_demo = true, kyc = 'verified', onboarded = true, role = 'trader', creator_plan = true, trader_verified = true, xp = 900
where id in ('00000000-0000-4000-a000-000000000011', '00000000-0000-4000-a000-000000000013', '00000000-0000-4000-a000-000000000015', '00000000-0000-4000-a000-000000000018', '00000000-0000-4000-a000-000000000020');
update public.traders set user_id = '00000000-0000-4000-a000-000000000011' where id = 't1';
update public.traders set user_id = '00000000-0000-4000-a000-000000000013' where id = 't3';
update public.traders set user_id = '00000000-0000-4000-a000-000000000015' where id = 't5';
update public.traders set user_id = '00000000-0000-4000-a000-000000000018' where id = 't8';
update public.traders set user_id = '00000000-0000-4000-a000-000000000020' where id = 't10';

insert into public.follows (user_id, trader_id, autopilot, allocation) values
  ('00000000-0000-4000-a000-000000000001', 't1', true, 1500),
  ('00000000-0000-4000-a000-000000000001', 't3', true, 1000),
  ('00000000-0000-4000-a000-000000000001', 't5', true, 800),
  ('00000000-0000-4000-a000-000000000001', 't8', false, 800),
  ('00000000-0000-4000-a000-000000000002', 't1', true, 2000),
  ('00000000-0000-4000-a000-000000000002', 't8', true, 1200),
  ('00000000-0000-4000-a000-000000000002', 't10', true, 600),
  ('00000000-0000-4000-a000-000000000003', 't3', true, 900),
  ('00000000-0000-4000-a000-000000000003', 't5', true, 1500),
  ('00000000-0000-4000-a000-000000000003', 't10', true, 1000),
  ('00000000-0000-4000-a000-000000000004', 't1', true, 700),
  ('00000000-0000-4000-a000-000000000004', 't5', true, 500),
  ('00000000-0000-4000-a000-000000000004', 't8', true, 2500)
on conflict (user_id, trader_id) do update set autopilot = excluded.autopilot, allocation = excluded.allocation;

insert into public.connections (user_id, platform, mode, can_trade, simulated, balance) values
  ('00000000-0000-4000-a000-000000000001', 'binance', 'api', true, true, 8420),
  ('00000000-0000-4000-a000-000000000002', 'binance', 'api', true, true, 5100),
  ('00000000-0000-4000-a000-000000000003', 'binance', 'api', true, true, 12900),
  ('00000000-0000-4000-a000-000000000004', 'binance', 'api', true, true, 3300)
on conflict (user_id, platform) do nothing;
