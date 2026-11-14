-- Sign-up without an email round-trip (the project's built-in mailer is rate limited).
-- Creates a confirmed email/password user; the client then signs in with signInWithPassword.
create or replace function public.register_account(p_email text, p_password text, p_name text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := gen_random_uuid(); v_email text := lower(trim(p_email));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'An account with this email already exists. Log in instead.'; end if;
  if (select count(*) from auth.users where created_at > now() - interval '10 minutes') > 60 then raise exception 'Too many sign-ups, try again in a few minutes'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', left(coalesce(nullif(trim(p_name), ''), split_part(v_email, '@', 1)), 60),
                       'role', case when p_role = 'trader' then 'trader' else 'follower' end),
    now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now());
  return v_id;
end $$;
revoke execute on function public.register_account from public;
grant execute on function public.register_account to anon, authenticated;
