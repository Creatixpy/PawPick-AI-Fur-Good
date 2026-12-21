-- A shelter may promote either already-moderated photo without rebuilding
-- the pair or erasing prior decisions. Only new content needs another review.
alter table public.animals add column cover smallint not null default 0 check (cover in (0,1));

create function paw.reset_cover() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.photos is distinct from old.photos then new.cover := 0; end if;
  return new;
end $$;
revoke all on function paw.reset_cover from public,anon,authenticated;
grant execute on function paw.reset_cover to service_role;
create trigger reset_cover before update of photos on public.animals
  for each row execute function paw.reset_cover();

-- Keep the server projection the sole source of totals, including the two
-- daily missions. 'cover' always refers to canonical photo order.
create or replace function public.paw_snapshot(w uuid,u uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare
  r text; moderator boolean; hidden boolean;
begin
  if w is null or u is null or (w<>'00000000-0000-0000-0000-000000000000' and u<>w) then
    return '{"error":"forbidden"}';
  end if;
  select role,blocked into r,hidden from public.members where space=w and actor=u;
  r := coalesce(r,'supporter');
  moderator := r='admin' and not coalesce(hidden,false);
  if not exists(select 1 from paw.spaces where id=w) then return jsonb_build_object('error','expired'); end if;
  return (
    with org as (
      select id,kind,name,city,verified,owner_id=u as mine from public.organizations
        where space=w and (verified or owner_id=u or moderator)
    ), pets as (
      select a.id,a.name,a.shelter,a.months,a.species,a.need,a.goal,a.photos,a.cover,a.revision,a.tags,a.story,a.status,
        coalesce(sum(l.amount),0) as raised,
        coalesce(sum(l.amount) filter(where l.kind='opening'),0) as opening,
        coalesce(sum(l.amount) filter(where l.kind='pick'),0) as sponsored,
        count(*) filter(where l.kind='pick' and l.revision=a.revision and l.side=0) as votes_a,
        count(*) filter(where l.kind='pick' and l.revision=a.revision and l.side=1) as votes_b,
        bool_or(l.actor=u and l.kind='pick' and l.revision=a.revision) is true as picked
      from public.animals a join org s on s.id=a.shelter
      left join public.ledger l on l.space=a.space and l.animal=a.id
      where a.space=w and ((a.status='live' and s.verified) or s.mine or moderator)
      group by a.space,a.id
    ), funds as (
      select c.id,c.sponsor,c.animal,c.title,c.budget,c.spent,c.rate,c.active,
        count(l.id) as picks, count(distinct l.actor) as reach
      from public.campaigns c join org s on s.id=c.sponsor
      left join public.ledger l on l.space=c.space and l.animal=c.animal and l.campaign=c.id
      where c.space=w and ((s.verified and c.animal in (select id from pets)) or s.mine or moderator)
      group by c.space,c.id
    ), recent as (
      select id,animal,kind,side,amount,at,campaign,revision from public.ledger
      where actor=u and space=w order by at desc limit 100
    ), personal as (
      select count(*) filter(where kind='pick') as picks,
       coalesce(sum(amount),0) as total,
       coalesce(sum(amount) filter(where kind='pick'),0) as unlocked,
       count(distinct animal) as helped,
       count(*) filter(where kind='pick' and (at at time zone 'Asia/Kuala_Lumpur')::date = (now() at time zone 'Asia/Kuala_Lumpur')::date) as today,
       count(distinct a.shelter) filter(where kind='pick' and (at at time zone 'Asia/Kuala_Lumpur')::date = (now() at time zone 'Asia/Kuala_Lumpur')::date) as shelters_today
      from public.ledger l join public.animals a on a.space=l.space and a.id=l.animal
      where l.actor=u and l.space=w
    ), leaders as (
      select left(md5(actor::text),6) as alias,actor=u as mine,count(*) as picks,sum(amount) as total
      from public.ledger where space=w and kind='pick'
      group by actor order by picks desc,total desc,alias limit 25
    )
    select jsonb_build_object(
      'role',r,'blocked',coalesce(hidden,false),
      'demo',w<>'00000000-0000-0000-0000-000000000000',
      'alias',left(md5(u::text),6),
      'organizations',coalesce((select jsonb_agg(org order by name) from org),'[]'),
      'animals',coalesce((select jsonb_agg(pets order by (id='milo') desc,id) from pets),'[]'),
      'campaigns',coalesce((select jsonb_agg(funds order by id) from funds),'[]'),
      'history',coalesce((select jsonb_agg(recent order by at desc) from recent),'[]'),
      'stats',(select to_jsonb(personal) from personal),
      'plans',coalesce((select jsonb_agg(jsonb_build_object('animal',animal,'id',id,'next',next_run,'amount',amount)) from public.plans where space=w and actor=u and active),'[]'),
      'leaders',coalesce((select jsonb_agg(leaders) from leaders),'[]'),
      'reviews',case when moderator then coalesce((select jsonb_agg(jsonb_build_object('actor',a.actor,'alias',left(md5(a.actor::text),6),'reason',a.reason,'hits',a.hits,'reviewed',a.reviewed,'blocked',coalesce(m.blocked,false),'at',a.at) order by a.at desc)
        from paw.reviews a left join public.members m on m.space=w and m.actor=a.actor where a.space=w),'[]') else '[]'::jsonb end,
      'audit',case when moderator then coalesce((select jsonb_agg(x) from (select action,subject,at from paw.audit where space=w order by at desc limit 30) x),'[]') else '[]'::jsonb end
    )
  );
end $$;
revoke all on function public.paw_snapshot from public,anon,authenticated;
grant execute on function public.paw_snapshot to service_role;


create function public.paw_cover(w uuid,u uuid,ip text,p jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  pet public.animals;
  choice int := (p->>'side')::int;
begin
  if u is null or ip is null or w is null
    or (w<>'00000000-0000-0000-0000-000000000000' and u<>w)
    then return '{"error":"forbidden"}'; end if;
  if p->>'type' is distinct from 'cover' or choice is null or choice not in (0,1)
    then return '{"error":"invalid"}'; end if;
  if not paw.hit('ip/'||ip,120,60) then return '{"error":"rate"}'; end if;
  if not paw.hit('user/'||w||'/'||u,36,60) then return paw.flag(w,u,'rate'); end if;
  perform 1 from public.members where space=w and actor=u and role='shelter' and not blocked for update;
  if not found then return '{"error":"forbidden"}'; end if;
  select a.* into pet from public.animals a
    join public.organizations o on a.space=o.space and o.id=a.shelter
    where a.space=w and a.id=p->>'id' and o.kind='shelter' and o.verified and o.owner_id=u
    for update of a;
  if not found then return '{"error":"forbidden"}'; end if;
  if pet.status<>'live' or pet.revision is distinct from (p->>'revision')::int
    then return '{"error":"stale"}'; end if;
  if pet.cover<>choice then
    update public.animals set cover=choice where space=w and id=pet.id;
    insert into paw.audit(space,actor,action,subject)
      values(w,u,case choice when 0 then 'cover_a' else 'cover_b' end,pet.name);
  end if;
  return public.paw_snapshot(w,u);
end $$;
revoke all on function public.paw_cover from public,anon,authenticated;
grant execute on function public.paw_cover to service_role;
