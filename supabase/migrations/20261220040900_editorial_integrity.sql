-- Profile revisions control which pair may earn funds. A separate edit
-- version also changes for text-only edits and visibility changes, so a
-- moderator never approves a draft other than the one they inspected.
-- Sponsor spending and the currently displayed cover are deliberately
-- excluded. Neither should invalidate an in-progress edit.
alter table public.animals add column edit_version int not null default 1;
alter table public.campaigns add column edit_version int not null default 1;
create function paw.bump_edit_version() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  new.edit_version := old.edit_version+1;
  return new;
end $$;
revoke all on function paw.bump_edit_version from public,anon,authenticated;
grant execute on function paw.bump_edit_version to service_role;

create trigger bump_profile_version before update of name,species,months,story,need,goal,photos,tags,status
on public.animals for each row execute function paw.bump_edit_version();
create trigger bump_budget_version before update of title,budget,rate,active
on public.campaigns for each row execute function paw.bump_edit_version();

-- Expose edit versions and check them under the same row locks as writes.
-- Public shares count only sponsor-supported animals. A private gift to a
-- different animal must not increase even the shared count.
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
      select a.id,a.name,a.shelter,a.months,a.species,a.need,a.goal,a.photos,a.cover,a.revision,a.edit_version,a.tags,a.story,a.status,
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
      select c.id,c.sponsor,c.animal,c.title,c.budget,c.spent,c.rate,c.active,c.edit_version,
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


-- The authenticated actor, address hash and space are supplied by the server
-- and never taken from the JSON action. Errors returned as JSON commit
-- rate-limit counters. Constraint errors roll the whole transaction back.
create or replace function public.paw_act(w uuid,u uuid,ip text,p jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  op text := p->>'type';
  k text := p->>'id';
  demo boolean := w <> '00000000-0000-0000-0000-000000000000';
  r text;
  prohibited boolean;
  orgid text;
  pet public.animals;
  fund public.campaigns;
  who public.organizations;
  amount_sen int;
  plan_id uuid;
  picked int;
  result jsonb := '{}'::jsonb;
  is_new boolean;
begin
  if u is null or ip is null or w is null or (demo and w<>u) then
    return '{"error":"forbidden"}'; end if;
  -- One short row lock per address bucket also limits cookie rotation.
  if not paw.hit('ip/'||ip,120,60) then
    return '{"error":"rate"}'; end if;
  if op='demo' and demo then
    if not exists(select 1 from paw.spaces where id=w) and not paw.hit('demo/'||ip,18,3600) then return '{"error":"rate"}'; end if;
    insert into paw.spaces(id) values(w) on conflict do nothing;
    is_new := found;
    if is_new then
      perform paw.fixtures(w);
      -- Keep live demo and guest TTLs independent. Purge only expired demo rows.
      delete from paw.spaces where id in (
        select id from paw.spaces where id<>'00000000-0000-0000-0000-000000000000'
         and created_at < now() - interval '25 hours' order by created_at limit 20);
      delete from paw.limits where started<now()-interval '2 days';
    end if;
    insert into public.members(space,actor,role) values(w,u,p->>'role')
      on conflict(space,actor) do update set role=excluded.role;
    return public.paw_snapshot(w,u);
  end if;
  if not exists(select 1 from paw.spaces where id=w) then return '{"error":"expired"}'; end if;
  if not paw.hit('user/'||w||'/'||u,36,60) then return paw.flag(w,u,'rate'); end if;
  insert into public.members(space,actor) values(w,u) on conflict do nothing;
  select role,blocked into r,prohibited from public.members where space=w and actor=u for update;
  if prohibited then return '{"error":"blocked"}'; end if;
  select id into orgid from public.organizations where space=w and owner_id=u and kind=r and verified;

  if op='pick' then
    if not paw.hit('picks/'||w||'/'||u,18,60) then return paw.flag(w,u,'rate'); end if;
    picked := (p->>'side')::int;
    if picked is null or picked not in (0,1) then return '{"error":"invalid"}'; end if;
    -- Lock the pet revision and sponsor budget before validating the quote.
    -- This protects both the amount and the participant from stale tabs.
    select * into pet from public.animals where space=w and id=p->>'animal' and status='live' for share;
    if not found or pet.revision is distinct from (p->>'revision')::int then return '{"error":"stale"}'; end if;
    if exists(select 1 from public.ledger where space=w and actor=u and animal=pet.id and kind='pick' and revision=pet.revision)
      then return paw.flag(w,u,'duplicate'); end if;
    select * into fund from public.campaigns where space=w and id=k and animal=pet.id for update;
    if not found or not fund.active or fund.rate is distinct from (p->>'quote')::int then return '{"error":"stale"}'; end if;
    if (select count(*) from (
      select 1 from public.organizations where space=w and id in (fund.sponsor,pet.shelter)
        and verified order by id for share
    ) verified_orgs)<>2 then return '{"error":"stale"}'; end if;
    if not demo and not paw.hit('award/'||ip||'/'||pet.id||'/'||pet.revision,12,3600) then
      return paw.flag(w,u,'rate'); end if;
    update public.campaigns set spent=spent+rate where space=w and id=k and spent<=budget-rate
      returning rate into amount_sen;
    if not found then return '{"error":"exhausted"}'; end if;
    insert into public.ledger(space,actor,animal,campaign,kind,amount,side,revision)
      values(w,u,pet.id,k,'pick',amount_sen,picked,pet.revision);
    result := jsonb_build_object('credited',amount_sen);

  elsif op='donate' then
    amount_sen := (p->>'amount')::int;
    if amount_sen is null or amount_sen not between 100 and 1000000 then return '{"error":"invalid"}'; end if;
    if exists(select 1 from public.ledger where space=w and id=(p->>'request')::uuid) then return '{"error":"duplicate"}'; end if;
    select a.* into pet from public.animals a join public.organizations o on a.space=o.space and a.shelter=o.id
      where a.space=w and a.id=k and a.status='live' and o.verified for share of a,o;
    if not found then return '{"error":"stale"}'; end if;
    if (p->>'monthly')::boolean then
      plan_id := gen_random_uuid();
      insert into public.plans(space,id,actor,animal,amount) values(w,plan_id,u,k,amount_sen) on conflict do nothing;
      if not found then return '{"error":"plan"}'; end if;
    end if;
    insert into public.ledger(space,id,actor,animal,kind,amount,plan) values(w,(p->>'request')::uuid,u,k,
      case when plan_id is null then 'gift' else 'monthly' end,amount_sen,plan_id);
    result := jsonb_build_object('credited',amount_sen);
  elsif op='cancel' then
    update public.plans set active=false where space=w and actor=u and id=k::uuid and active;
    if not found then return '{"error":"forbidden"}'; end if;
  elsif op='share' then
    insert into paw.shares (space,actor,data) select w,u,jsonb_build_object(
      'picks',count(*) filter(where kind='pick'),'helped',count(distinct animal) filter(where kind='pick'),
      'unlocked',coalesce(sum(amount) filter(where kind='pick'),0),'demo',demo)
      from public.ledger where space=w and actor=u
    on conflict (space,actor) do update set data=excluded.data,created_at=now()
    returning jsonb_build_object('share',id) into result;
  elsif op='unshare' then
    delete from paw.shares where space=w and actor=u;

  elsif op='apply' and r='supporter' and not demo then
    if not paw.confirmed(u)
      then return '{"error":"login"}'; end if;
    if exists(select 1 from public.organizations where space=w and owner_id=u) then return '{"error":"duplicate"}'; end if;
    insert into public.organizations(space,id,owner_id,kind,name,city)
      values(w,gen_random_uuid()::text,u,p->>'kind',p->>'name',p->>'city');
  elsif op in ('upload','draft') and r='shelter' and orgid is not null then
    if not paw.hit(op||'/'||u,case when op='upload' then 12 else 6 end,3600)
       or not paw.hit(op||'/ip/'||ip,30,3600) then return paw.flag(w,u,'rate'); end if;
    if op='upload' and (select count(*) from storage.objects where bucket_id='rescue-photos') > 2400 then
      return '{"error":"limit"}'; end if;
    if op='draft' then
      select * into pet from public.animals where space=w and id=k and shelter=orgid and status='live';
      if not found then return '{"error":"forbidden"}'; end if;
      return jsonb_build_object('facts',jsonb_build_object('name',pet.name,'need',pet.need,'months',pet.months,'species',pet.species,'story',pet.story));
    end if;
    return '{"authorized":true}';

  elsif op='animal' and r='shelter' and orgid is not null then
    if k is null then
      k := gen_random_uuid()::text;
      if (select count(*) from public.animals where space=w and shelter=orgid)>=50 then return '{"error":"limit"}'; end if;
      insert into public.animals(space,id,shelter,name,months,species,story,need,goal,photos,tags)
        values(w,k,orgid,p->>'name',(p->>'months')::int,p->>'species',p->>'story',p->>'need',(p->>'goal')::int,
          array[p->'photos'->>0,p->'photos'->>1],p->'tags');
    else
      select * into pet from public.animals where space=w and id=k and shelter=orgid and status<>'hidden' for update;
      if not found then return '{"error":"forbidden"}'; end if;
      if pet.edit_version is distinct from (p->>'version')::int or
         pet.revision is distinct from (p->>'revision')::int then return '{"error":"stale"}'; end if;
      if pet.photos=array[p->'photos'->>1,p->'photos'->>0] then return '{"error":"reversed"}'; end if;
      update public.animals set name=p->>'name',months=(p->>'months')::int,species=p->>'species',
        story=p->>'story',need=p->>'need',goal=(p->>'goal')::int,tags=p->'tags',status='pending',
        photos=array[p->'photos'->>0,p->'photos'->>1],
        revision=case when photos=array[p->'photos'->>0,p->'photos'->>1] then revision else revision+1 end
        where space=w and id=k;
    end if;
    result := jsonb_build_object('saved',k);
  elsif op='visibility' and r='shelter' and orgid is not null then
    select * into pet from public.animals where space=w and id=k and shelter=orgid for update;
    if not found then return '{"error":"forbidden"}'; end if;
    if pet.status not in ('live','paused') or pet.edit_version is distinct from (p->>'version')::int
      then return '{"error":"stale"}'; end if;
    update public.animals set status=case when status='paused' then 'live' else 'paused' end
      where space=w and id=k and shelter=orgid;

  elsif op='campaign' and r='sponsor' and orgid is not null then
    if k is null then
      if not exists(select 1 from public.animals a join public.organizations o on o.space=w and o.id=a.shelter
        where a.space=w and a.id=p->>'animal' and a.status='live' and o.verified) then return '{"error":"stale"}'; end if;
      if (select count(*) from public.campaigns where space=w and sponsor=orgid)>=100 then return '{"error":"limit"}'; end if;
      k := gen_random_uuid()::text;
      insert into public.campaigns(space,id,animal,sponsor,title,budget,rate)
        values(w,k,p->>'animal',orgid,p->>'title',(p->>'budget')::int,(p->>'rate')::int);
    else
      select * into fund from public.campaigns where space=w and id=k and sponsor=orgid for update;
      if not found then return '{"error":"forbidden"}'; end if;
      if fund.edit_version is distinct from (p->>'version')::int or
         fund.animal is distinct from (p->>'animal') then return '{"error":"stale"}'; end if;
      if fund.spent>(p->>'budget')::int then return '{"error":"budget"}'; end if;
      update public.campaigns set title=p->>'title',budget=(p->>'budget')::int,rate=(p->>'rate')::int
        where space=w and id=k;
    end if;
    result := jsonb_build_object('saved',k);
  elsif op='toggle' and r='sponsor' and orgid is not null then
    select * into fund from public.campaigns where space=w and id=k and sponsor=orgid for update;
    if not found then return '{"error":"forbidden"}'; end if;
    if fund.edit_version is distinct from (p->>'version')::int then return '{"error":"stale"}'; end if;
    update public.campaigns set active=not active where space=w and id=k and sponsor=orgid;

  elsif op='verify' and r='admin' then
    select * into who from public.organizations where space=w and id=k for update;
    if not found then return '{"error":"invalid"}'; end if;
    if who.verified is distinct from (p->>'expected')::boolean then return '{"error":"stale"}'; end if;
    update public.organizations set verified=not verified where space=w and id=k;
    if not demo then
      update public.members set role=case when who.verified then 'supporter' else who.kind end
        where space=w and actor=who.owner_id and role<>'admin';
    end if;
    insert into paw.audit(space,actor,action,subject) values(w,u,case when who.verified then 'suspended' else 'verified' end,who.name);
  elsif op='moderate' and r='admin' then
    select * into pet from public.animals where space=w and id=k for update;
    if not found then return '{"error":"invalid"}'; end if;
    if pet.edit_version is distinct from (p->>'version')::int then return '{"error":"stale"}'; end if;
    if (p->>'status') is null or (p->>'status') not in ('live','hidden') then return '{"error":"invalid"}'; end if;
    update public.animals set status=p->>'status' where space=w and id=k;
    insert into paw.audit(space,actor,action,subject) values(w,u,p->>'status',pet.name);
  elsif op='review' and r='admin' and k::uuid<>u then
    update paw.reviews set reviewed=true where space=w and actor=k::uuid;
    if not found then return '{"error":"invalid"}'; end if;
    insert into public.members(space,actor,blocked) values(w,k::uuid,(p->>'block')::boolean)
      on conflict(space,actor) do update set blocked=excluded.blocked;
    insert into paw.audit(space,actor,action,subject) values(w,u,
      case when (p->>'block')::boolean then 'blocked' else 'cleared' end,left(md5(k),6));
  else return '{"error":"forbidden"}';
  end if;
  return public.paw_snapshot(w,u) || result;
end $$;
revoke all on function public.paw_act from public,anon,authenticated;
grant execute on function public.paw_act to service_role;
