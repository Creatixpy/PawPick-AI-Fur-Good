-- No payment network or background worker. The first visit after each due
-- date settles simulated installments, preserving the contractual dates.
create function public.paw_open(w uuid, u uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  x public.plans;
  due timestamptz;
begin
  if w<>'00000000-0000-0000-0000-000000000000' and w<>u then return '{"error":"forbidden"}'; end if;
  for x in select p.* from public.plans p
    join public.animals a on a.id=p.animal and a.space=p.space
    join public.organizations o on o.id=a.shelter and o.space=a.space
    join public.members m on m.actor=p.actor and m.space=p.space
    where p.space=w and p.next_run<=now() and p.active and not m.blocked and a.status='live' and o.verified
    order by p.next_run limit 100 for update of p skip locked
  loop
    due := x.next_run;
    while due<=now() loop
      insert into public.ledger(space,animal,amount,actor,kind,plan,at)
        values(w,x.animal,x.amount,x.actor,'monthly',x.id,due);
      due := due + interval '1 month';
    end loop;
    update public.plans set next_run=due where space=w and id=x.id;
  end loop;
  return public.paw_snapshot(w,u);
end $$;
revoke all on function public.paw_open from public,anon,authenticated;
grant execute on function public.paw_open to service_role;
