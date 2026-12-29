-- TROÇKİ VİTANEX — Kullanıcıya özel bulut senkronizasyon kurulumu (Supabase Postgres)
-- Proje: trocki-vitanex (eu-central-1)
-- Bu dosya uygulanan migration'ların birebir kopyasıdır.

create table if not exists public.vitanex_sync (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 5242880),
  rev bigint not null default 1 check (rev >= 1),
  device_id text not null default '' check (char_length(device_id) <= 80),
  updated_at timestamptz not null default now()
);

create or replace function public.vitanex_sync_before_write()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
    new.updated_at := pg_catalog.now();
  else
    new.rev := old.rev + 1;
    new.updated_at := pg_catalog.now();
  end if;
  return new;
end;
$$;

revoke execute on function public.vitanex_sync_before_write() from public, anon, authenticated;

drop trigger if exists trg_vitanex_sync_before_write on public.vitanex_sync;
create trigger trg_vitanex_sync_before_write
  before insert or update on public.vitanex_sync
  for each row
  execute function public.vitanex_sync_before_write();

alter table public.vitanex_sync enable row level security;
revoke all on table public.vitanex_sync from public, anon, authenticated;
grant select, insert, update, delete on table public.vitanex_sync to authenticated;

drop policy if exists vitanex_sync_select_own on public.vitanex_sync;
create policy vitanex_sync_select_own
  on public.vitanex_sync
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  );

drop policy if exists vitanex_sync_insert_own on public.vitanex_sync;
create policy vitanex_sync_insert_own
  on public.vitanex_sync
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  );

drop policy if exists vitanex_sync_update_own on public.vitanex_sync;
create policy vitanex_sync_update_own
  on public.vitanex_sync
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  )
  with check (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  );

drop policy if exists vitanex_sync_delete_own on public.vitanex_sync;
create policy vitanex_sync_delete_own
  on public.vitanex_sync
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'vitanex_sync'
     ) then
    alter publication supabase_realtime add table public.vitanex_sync;
  end if;
end;
$$;
