-- Lets a user delete their own account and everything tied to it (also used by the database tests to clean up).
-- Shared demo accounts are protected.
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'sign in first'; end if;
  if exists (select 1 from public.profiles where id = v and is_demo) then raise exception 'Shared demo accounts cannot be deleted'; end if;
  -- a seller's signals, the copies of them and their tape rows go with the seller
  delete from public.trade_events where trader_id in (select id from public.traders where user_id = v);
  delete from public.positions where trader_id in (select id from public.traders where user_id = v);
  delete from public.traders where user_id = v;
  delete from auth.users where id = v;
end $$;
revoke execute on function public.delete_own_account from public, anon;
grant execute on function public.delete_own_account to authenticated;
