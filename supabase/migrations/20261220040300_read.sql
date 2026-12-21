create function public.paw_snapshot(w uuid,u uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare
  r text; moderator boolean; hidden boolean;
begin
  select role,blocked into r,hidden from public.members where space=w and actor=u;
  r := coalesce(r,'supporter');
  moderator := r='admin' and not coalesce(hidden,false);
  if not exists(select 1 from paw.spaces where id=w) then return jsonb_build_object('error','expired'); end if;
  return (
    with org as (
      select id,kind,name,city,verified,owner_id=u as mine from public.organizations
        where space=w and (verified or owner_id=u or moderator)
    ), pets as (
      select a.id,a.name,a.shelter,a.months,a.species,a.need,a.goal,a.photos,a.revision,a.tags,a.story,a.status,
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
       count(*) filter(where kind='pick' and (at at time zone 'Asia/Kuala_Lumpur')::date = (now() at time zone 'Asia/Kuala_Lumpur')::date) as today
      from public.ledger where actor=u and space=w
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

create function public.paw_shared(token uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select data || jsonb_build_object('at',created_at) from paw.shares where id=token;
$$;
revoke all on function public.paw_shared from public,anon,authenticated;
grant execute on function public.paw_shared to service_role;

create function paw.hit(bucket text, ceiling int, seconds int) returns boolean
language sql volatile set search_path='' as $$
  insert into paw.limits as l (key,hits) values (bucket,1)
  on conflict (key) do update set
    hits = case when l.started <= now()-make_interval(secs=>seconds) then 1 else l.hits+1 end,
    started = case when l.started <= now()-make_interval(secs=>seconds) then now() else l.started end
  returning hits <= ceiling;
$$;
create function paw.flag(w uuid,u uuid,why text) returns jsonb
language sql volatile set search_path='' as $$
  insert into paw.reviews as x (space,actor,reason) values(w,u,why)
    on conflict(space,actor,reason) do update set hits=x.hits+1,reviewed=false,at=now()
    returning jsonb_build_object('error',why);
$$;
revoke all on function paw.hit,paw.flag from public,anon,authenticated;
grant execute on function paw.hit,paw.flag to service_role;

create function paw.confirmed(u uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=u and email_confirmed_at is not null);
$$;
revoke all on function paw.confirmed from public,anon,authenticated;
grant execute on function paw.confirmed to service_role;
