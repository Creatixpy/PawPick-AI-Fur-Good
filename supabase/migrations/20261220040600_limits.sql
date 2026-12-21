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
    if (select count(*) from public.organizations where space=w and id in (fund.sponsor,pet.shelter) and verified)<>2 then return '{"error":"stale"}'; end if;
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
      where a.space=w and a.id=k and a.status='live' and o.verified for share of a;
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
      'picks',count(*) filter(where kind='pick'),'helped',count(distinct animal),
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
      if pet.revision is distinct from (p->>'revision')::int then return '{"error":"stale"}'; end if;
      if pet.photos=array[p->'photos'->>1,p->'photos'->>0] then return '{"error":"reversed"}'; end if;
      update public.animals set name=p->>'name',months=(p->>'months')::int,species=p->>'species',
        story=p->>'story',need=p->>'need',goal=(p->>'goal')::int,tags=p->'tags',status='pending',
        photos=array[p->'photos'->>0,p->'photos'->>1],
        revision=case when photos=array[p->'photos'->>0,p->'photos'->>1] then revision else revision+1 end
        where space=w and id=k;
    end if;
    result := jsonb_build_object('saved',k);
  elsif op='visibility' and r='shelter' and orgid is not null then
    update public.animals set status=case when status='paused' then 'live' else 'paused' end
      where space=w and id=k and shelter=orgid and status in ('live','paused');
    if not found then return '{"error":"forbidden"}'; end if;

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
      if fund.spent>(p->>'budget')::int then return '{"error":"budget"}'; end if;
      update public.campaigns set title=p->>'title',budget=(p->>'budget')::int,rate=(p->>'rate')::int
        where space=w and id=k;
    end if;
    result := jsonb_build_object('saved',k);
  elsif op='toggle' and r='sponsor' and orgid is not null then
    update public.campaigns set active=not active where space=w and id=k and sponsor=orgid;
    if not found then return '{"error":"forbidden"}'; end if;

  elsif op='verify' and r='admin' then
    select * into who from public.organizations where space=w and id=k for update;
    if not found then return '{"error":"invalid"}'; end if;
    update public.organizations set verified=not verified where space=w and id=k;
    if not demo then
      update public.members set role=case when who.verified then 'supporter' else who.kind end
        where space=w and actor=who.owner_id and role<>'admin';
    end if;
    insert into paw.audit(space,actor,action,subject) values(w,u,case when who.verified then 'suspended' else 'verified' end,who.name);
  elsif op='moderate' and r='admin' then
    update public.animals set status=p->>'status' where space=w and id=k returning * into pet;
    if not found then return '{"error":"invalid"}'; end if;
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
