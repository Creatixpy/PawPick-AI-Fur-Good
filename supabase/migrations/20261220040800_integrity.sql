-- Prevent reusing a previously tested pair for the same profile. A pair's
-- canonical order does not depend on how it is shown in the browser.
create table paw.pair_history(
  space uuid not null, animal text not null,
  first_photo text not null, second_photo text not null,
  primary key(space,animal,first_photo,second_photo),
  foreign key(space,animal) references public.animals(space,id) on delete cascade
);
alter table paw.pair_history enable row level security;
revoke all on paw.pair_history from public, anon, authenticated;
grant select,insert on paw.pair_history to service_role;
insert into paw.pair_history
 select space,id,least(photos[1],photos[2]),greatest(photos[1],photos[2]) from public.animals;

create function paw.remember_pair() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if tg_op='UPDATE' and new.photos=old.photos then return new; end if;
  insert into paw.pair_history values(new.space,new.id,
    least(new.photos[1],new.photos[2]),greatest(new.photos[1],new.photos[2]))
    on conflict do nothing;
  if not found then raise exception using errcode='P0101', message='Pair already tested'; end if;
  return new;
end $$;
revoke all on function paw.remember_pair from public,anon,authenticated;
grant execute on function paw.remember_pair to service_role;
create trigger remember_pair after insert or update of photos on public.animals
  for each row execute function paw.remember_pair();

-- A related shelter or sponsor may not credit itself. A rejected ledger
-- insert rolls back the budget update in the same transaction. Sandboxes
-- intentionally have one actor play every role and never pay out.
create function paw.independent_pick() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if exists (
    select 1 from public.animals a
      join public.campaigns c on c.space=a.space and c.animal=a.id
      join public.organizations o on o.space=a.space and o.id in (a.shelter,c.sponsor)
      where a.space=new.space and a.id=new.animal and c.id=new.campaign
       and o.owner_id=new.actor
  ) then raise exception using errcode='P0102', message='Related organization'; end if;
  return new;
end $$;
revoke all on function paw.independent_pick from public,anon,authenticated;
grant execute on function paw.independent_pick to service_role;
create trigger independent_pick before insert on public.ledger
  for each row when (new.kind='pick' and new.space='00000000-0000-0000-0000-000000000000')
  execute function paw.independent_pick();

-- A case report includes only aggregate sponsor decisions for a flagged
-- account. Personal gifts, credentials and IP addresses are not returned.
create function public.paw_case(w uuid,u uuid,ip text,p jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  target uuid := (p->>'id')::uuid;
  summary jsonb;
begin
  if u is null or ip is null or w is null or target is null
    or (w<>'00000000-0000-0000-0000-000000000000' and u<>w) then
    return '{"error":"forbidden"}'; end if;
  if not paw.hit('ip/'||ip,120,60) then return '{"error":"rate"}'; end if;
  if not paw.hit('user/'||w||'/'||u,36,60) then return paw.flag(w,u,'rate'); end if;
  if not exists(select 1 from public.members where space=w and actor=u and role='admin' and not blocked)
    or not exists(select 1 from paw.reviews where space=w and actor=target) then
    return '{"error":"forbidden"}'; end if;
  select jsonb_build_object('accepted',count(*),'animals',count(distinct animal),
    'sponsored',coalesce(sum(amount),0),'last',max(at),'self',target=u) into summary
    from public.ledger where space=w and actor=target and kind='pick'
      and at>=now()-interval '24 hours';
  return jsonb_build_object('summary',summary);
end $$;
revoke all on function public.paw_case from public,anon,authenticated;
grant execute on function public.paw_case to service_role;
