-- Schmoll Crossword's database (Supabase / Postgres). Paste into the Supabase SQL Editor and run.
-- Safe to run again. See ../SUPABASE.md for what each part is for.
-- Every table has row level security: a signed-in player can only ever reach their own rows.

-- A player's public name, made the first time they sign in
create table if not exists public.profiles (
    user_id      uuid primary key references auth.users (id) on delete cascade,
    display_name text check (char_length(display_name) between 1 and 20),
    created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Cloud saves: one row for each part of the browser's save ("campaign", "dailyScores", "achievements"...)
create table if not exists public.saves (
    user_id    uuid        not null references auth.users (id) on delete cascade,
    name       text        not null,
    data       jsonb       not null check (pg_column_size(data) < 400000),
    updated_at timestamptz not null default now(),
    primary key (user_id, name)
);
-- the parts an account keeps (frontend/src/features/account/merge.ts PARTS), replaced so an older list is brought up to date
alter table public.saves drop constraint if exists saves_name_check;
alter table public.saves add constraint saves_name_check check (name in ('identity', 'dailyScores', 'weekly', 'archive', 'achievements',
    'campaign', 'companions', 'rewards', 'quests', 'dayquests', 'freezes', 'progress', 'settings'));
alter table public.saves enable row level security;
drop policy if exists "own saves" on public.saves;
create policy "own saves" on public.saves for all to authenticated
    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- the server's clock decides when a save changed, not the browser's
create or replace function public.stamp_save() returns trigger language plpgsql set search_path = '' as $$
begin
    new.updated_at := now();
    return new;
end $$;
drop trigger if exists stamp_save on public.saves;
create trigger stamp_save before insert or update on public.saves for each row execute function public.stamp_save();

grant select, insert, update, delete on public.profiles, public.saves to authenticated;
revoke all on public.profiles, public.saves from anon;

-- Delete Account (js/account.js): a player removes themself, and the rows above go with them
create or replace function public.delete_my_account() returns void
    language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null then raise exception 'not signed in'; end if;
    delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
