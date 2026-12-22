-- For a disposable local PostgreSQL database only.
create role authenticated;
create role anon;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid',true)::uuid $$;
grant usage on schema auth to authenticated;
\ir ../../server/supabase.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000001';
insert into public.plans(data) values(jsonb_build_object('journal','secret','health',jsonb_build_object(current_date::text,jsonb_build_object('water',1.25)),'tasks',jsonb_build_array(jsonb_build_object('scope','day','date',current_date,'done',current_date)),'habits','[]'::jsonb,'due','[{"title":"Quiz","date":"2099-01-01","kind":"quiz"}]'::jsonb));
select widget_access('UTC') as token \gset
select couple('create')->>'invite' as invite \gset
select couple('add',null,'Trip');
set role anon;
select 1 / ((widget_today(:'token')->>'done'='1' and widget_today(:'token')->>'water'='1.25' and not widget_today(:'token') ? 'journal' and widget_today('bad') is null)::int);
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000002';
select 1 / ((couple('join',:'invite')->'items'->0->>'title'='Trip')::int);
select 1 / ((count(*)=0)::int) from plans;
set test.uid='00000000-0000-0000-0000-000000000003';
select 1 / ((couple('read')='{}')::int);
set test.uid='00000000-0000-0000-0000-000000000001';
select widget_access();
select 1 / ((widget_today(:'token') is null)::int);
select couple('leave');
