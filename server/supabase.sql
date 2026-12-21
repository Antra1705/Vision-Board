-- Bloom accounts. Paste all of this into Supabase > SQL Editor and press Run. It is safe to run again.

create table if not exists public.plans (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (octet_length(data::text) < 4000000),
  rev bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  data text not null check (length(data) < 2000000 and data ~ '^data:image/(jpeg|png|webp);base64,'),
  primary key (user_id, id)
);

-- Each person can reach only their own rows. Visitors who are not logged in can reach nothing.
alter table public.plans enable row level security;
alter table public.photos enable row level security;

drop policy if exists "own plan" on public.plans;
create policy "own plan" on public.plans for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own photos" on public.photos;
create policy "own photos" on public.photos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.plans, public.photos from anon;
grant select, insert, update, delete on public.plans, public.photos to authenticated;

-- Lets a logged-in person delete their own account, which also deletes their plan and photos.
create or replace function public.delete_account() returns void
  language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid(); $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
