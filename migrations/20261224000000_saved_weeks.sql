-- Weeks a signed-in person has saved. Each person sees only their own rows.
create table public.saved_weeks (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  settings   text not null check (length(settings) <= 1000),
  total      numeric(10, 2) not null check (total >= 0 and total < 1000000),
  created_at timestamptz not null default now()
);

create index saved_weeks_owner_idx on public.saved_weeks (owner_id, created_at desc);

alter table public.saved_weeks enable row level security;

create policy "saved_weeks_select_own" on public.saved_weeks for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "saved_weeks_insert_own" on public.saved_weeks for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "saved_weeks_delete_own" on public.saved_weeks for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Column grant: callers cannot set the owner, id or timestamp themselves.
grant select, delete on public.saved_weeks to authenticated;
grant insert (settings, total) on public.saved_weeks to authenticated;
