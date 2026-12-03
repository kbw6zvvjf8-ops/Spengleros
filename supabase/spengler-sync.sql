begin;

create table if not exists public.spengler_snapshots (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.spengler_snapshots enable row level security;
revoke all on table public.spengler_snapshots from public, anon, authenticated;
grant select on table public.spengler_snapshots to authenticated;

drop policy if exists spengler_read_own on public.spengler_snapshots;
create policy spengler_read_own on public.spengler_snapshots for select to authenticated
  using ((select auth.uid()) = owner);

-- The authenticated account is taken from the verified request, never from input.
create or replace function public.spengler_save_snapshot(p_expected integer, p_snapshot jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  who uuid := auth.uid();
  saved integer;
begin
  if who is null then
    raise exception 'sign-in required' using errcode = '42501';
  end if;
  if p_expected is null or p_expected < 0 or p_expected >= 2147483647 or
     p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' or
     octet_length(p_snapshot::text) > 4500000 or
     not (p_snapshot ?& array['customers','orders','reports','invoices','settings']) then
    raise exception 'invalid snapshot' using errcode = '22023';
  end if;

  if p_expected = 0 then
    insert into public.spengler_snapshots(owner,revision,snapshot)
      values (who,1,p_snapshot) on conflict (owner) do nothing
      returning revision into saved;
  else
    update public.spengler_snapshots
      set snapshot=p_snapshot, revision=revision+1, updated_at=now()
      where owner=who and revision=p_expected
      returning revision into saved;
  end if;

  if saved is null then
    return jsonb_build_object('conflict',true);
  end if;
  return jsonb_build_object('conflict',false,'revision',saved);
end;
$$;

revoke all on function public.spengler_save_snapshot(integer,jsonb) from public, anon, authenticated;
grant execute on function public.spengler_save_snapshot(integer,jsonb) to authenticated;
commit;
