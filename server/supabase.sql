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

-- Each device opts into push separately. Account deletion also drops subscriptions.
create table if not exists public.reminder_devices (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subscription jsonb not null check (octet_length(subscription::text)<4096),
  zone text not null check(length(zone)<80),
  prefs jsonb not null check(octet_length(prefs::text)<512),
  sent jsonb not null default '[]',
  version bigint not null default 0
);
alter table public.reminder_devices enable row level security;
drop policy if exists "own reminder devices" on public.reminder_devices;
create policy "own reminder devices" on public.reminder_devices for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
revoke all on public.reminder_devices from anon,authenticated;
grant select,delete on public.reminder_devices to authenticated;
grant insert (id,subscription,zone,prefs), update (id,subscription,zone,prefs) on public.reminder_devices to authenticated;
grant select,update,delete on public.reminder_devices to service_role;
grant select on public.plans to service_role;

-- A single private pair per account. Only the functions can access these tables.
create table if not exists public.bloom_pairs (
 owner_id uuid primary key references auth.users on delete cascade,
 guest_id uuid unique references auth.users on delete cascade,
 invite uuid unique default gen_random_uuid(), expires timestamptz default now()+interval '1 day',
 check(owner_id<>guest_id)
);
create table if not exists public.shared_dreams (
 id uuid primary key default gen_random_uuid(),
 pair_id uuid not null references public.bloom_pairs on delete cascade,
 title text not null check(length(trim(title)) between 1 and 240),
 done boolean not null default false, created timestamptz not null default now()
);
alter table public.bloom_pairs enable row level security;
alter table public.shared_dreams enable row level security;
revoke all on public.bloom_pairs,public.shared_dreams from public,anon,authenticated;
create or replace function public.couple(op text, item uuid default null, dream text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pair public.bloom_pairs; result jsonb;
begin
 if me is null then raise exception 'Sign in first'; end if;
 if op in ('create','join','leave') then lock table public.bloom_pairs in share row exclusive mode; end if;
 select * into pair from public.bloom_pairs where me in(owner_id,guest_id) for update;
 if pair.owner_id is null then
  if op='create' then insert into public.bloom_pairs(owner_id) values(me) returning * into pair;
  elsif op='join' then
   update public.bloom_pairs set guest_id=me,invite=null where invite=item and guest_id is null and expires>now() returning * into pair;
   if not found then raise exception 'Invite unavailable'; end if;
  else return '{}'::jsonb; end if;
 elsif op='leave' then
  delete from public.bloom_pairs where owner_id=pair.owner_id;
  return '{}'::jsonb;
 elsif op='renew' and pair.owner_id=me and pair.guest_id is null then
  update public.bloom_pairs set invite=gen_random_uuid(),expires=now()+interval '1 day' where owner_id=me returning * into pair;
 elsif op='add' then insert into public.shared_dreams(pair_id,title) values(pair.owner_id,trim(dream));
 elsif op='toggle' then update public.shared_dreams set done=not done where id=item and pair_id=pair.owner_id;
 elsif op='remove' then delete from public.shared_dreams where id=item and pair_id=pair.owner_id;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'done',done) order by created),'[]') into result from public.shared_dreams where pair_id=pair.owner_id;
 return jsonb_build_object('items',result,'invite',case when pair.expires>now() then pair.invite end,'joined',pair.guest_id is not null);
end $$;
revoke all on function public.couple(text,uuid,text) from public,anon;
grant execute on function public.couple(text,uuid,text) to authenticated;

-- Revocable, read-only iPhone feed. Only a digest of the random key is stored.
create table if not exists public.widget_keys(
 user_id uuid primary key references auth.users on delete cascade,
 digest bytea unique not null, zone text not null
);
alter table public.widget_keys enable row level security;
revoke all on public.widget_keys from public,anon,authenticated;
create or replace function public.widget_access(zone_name text default null)
returns text language plpgsql security definer set search_path='' as $$
declare token text:=gen_random_uuid()::text||gen_random_uuid()::text;
begin
 delete from public.widget_keys where user_id=auth.uid();
 if zone_name is null then return null; end if;
 perform now() at time zone zone_name;
 insert into public.widget_keys values(auth.uid(),sha256(convert_to(token,'UTF8')),zone_name);
 return token;
end $$;
revoke all on function public.widget_access(text) from public,anon;
grant execute on function public.widget_access(text) to authenticated;
create or replace function public.widget_today(token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p jsonb; d text; tasks int; finished int; upcoming jsonb;
begin
 select data, to_char(now() at time zone zone,'YYYY-MM-DD') into p,d
 from public.widget_keys join public.plans using(user_id) where digest=sha256(convert_to(token,'UTF8'));
 if p is null then return null; end if;
 select count(*),count(*) filter(where complete) into tasks,finished from (
 select coalesce(x->>'done','') not in ('','false') complete from jsonb_array_elements(p->'tasks') x where x->>'scope'='day' and x->>'date'=d
 union all
 select coalesce(p->'log'->d->>(h->>'id'),'0') not in ('0','false') from jsonb_array_elements(p->'habits') h
 where coalesce(h->>'paused','false')='false' and coalesce(nullif(h->>'start',''),p->'profile'->>'start')<=d
 and coalesce(nullif(h->>'end',''),'9999')>=d and h->'days' @> to_jsonb(extract(isodow from d::date)::int-1)
 ) daily;
 select coalesce(jsonb_agg(label),'[]') into upcoming from (
 select substring(x->>'date',6)||'  '||left(x->>'title',60) label from jsonb_array_elements(p->'due') x
 where x->>'kind' in ('quiz','exam','assignment','project') and x->>'date'>=d and coalesce(x->>'done','') in ('','false')
 order by x->>'date',x->>'time' limit 2) next_dates;
 return jsonb_build_object('date',d,'water',coalesce((p->'health'->d->>'water')::numeric,0),'goal',coalesce((p->'settings'->>'waterGoal')::numeric,2),'done',finished,'total',tasks,'upcoming',upcoming);
end $$;
revoke all on function public.widget_today(text) from public;
grant execute on function public.widget_today(text) to anon,authenticated;
