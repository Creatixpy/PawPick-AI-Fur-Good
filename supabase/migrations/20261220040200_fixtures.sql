-- All organizations, biographies, photos and opening amounts are fictional.
-- Opening balances are an explicit ledger kind, never counted as votes.
create function paw.fixtures(w uuid) returns void language plpgsql set search_path='' as $$
declare
  demo boolean := w <> '00000000-0000-0000-0000-000000000000';
  lead uuid := case when demo then w else gen_random_uuid() end;
  brand uuid := case when demo then w else gen_random_uuid() end;
  r record;
begin
  insert into public.organizations(space,id,owner_id,kind,name,city,verified) values
    (w,'haven',lead,'shelter','Happy Tails Haven','Kuala Lumpur',true),
    (w,'whiskers',gen_random_uuid(),'shelter','Whisker House','Petaling Jaya',true),
    (w,'garden',gen_random_uuid(),'shelter','Garden Paws','George Town',true),
    (w,'goodbowl',brand,'sponsor','GoodBowl','Kuala Lumpur',true),
    (w,'bloom',gen_random_uuid(),'sponsor','Bloom Pet Co.','Ipoh',true);
  if demo then
    insert into public.organizations values(w,'refuge',gen_random_uuid(),'shelter','Riverbank Rescue','Ipoh',false);
    insert into paw.reviews(space,actor,reason,hits) values(w,gen_random_uuid(),'duplicate',12);
  end if;
  for r in select * from (values
    ('milo','Milo','dog',24,'haven','goodbowl','Milo brings a tennis ball to every new friend. His foster family is helping him walk comfortably again.','Physiotherapy for Milo',120000,72400,50000,10,
      '[[1,1,1,1,0,1,0,0,0,0,0,0],[1,1,1,1,0,0,0,0,0,0,0,0]]'),
    ('luna','Luna','cat',10,'haven','goodbowl','Luna loves warm windowsills and follows the sound of a teaspoon. She needs her first full round of vaccines.','Luna’s first vaccines',45000,17300,20000,10,
      '[[1,1,1,0,0,0,0,0,0,0,0,0],[1,1,1,1,1,0,0,0,0,0,0,0]]'),
    ('pepper','Pepper','dog',24,'garden','bloom','Pepper is a quick learner who has never met a puzzle toy she could resist. Training will help her settle into a new home.','Training for Pepper',85000,55300,25000,15,
      '[[1,1,1,0,0,1,0,0,0,0,0,0],[1,1,1,1,0,1,0,0,0,0,0,0]]'),
    ('kopi','Kopi','cat',36,'whiskers','goodbowl','Kopi likes to supervise breakfast from his wicker chair. His foster carers are arranging a dental check.','Kopi’s dental care',65000,22300,30000,10,
      '[[1,1,1,1,0,0,0,0,0,0,0,0],[1,0,1,1,0,0,0,0,0,0,0,0]]'),
    ('biscuit','Biscuit','dog',48,'haven','bloom','Biscuit is a gentle terrier who carries his blanket everywhere. His carers are treating a persistent skin allergy.','Sensitive food for Biscuit',56000,31700,20000,20,
      '[[1,1,1,1,0,0,0,0,0,0,0,0],[1,1,1,1,0,1,0,0,0,0,0,0]]'),
    ('nori','Nori','cat',14,'whiskers','bloom','Nori will chase a ribbon for hours, then curl up on a soft cushion. Her foster home is preparing a quiet recovery space.','Spay care for Nori',39000,25100,12000,10,
      '[[1,0,1,1,0,0,0,0,0,0,0,0],[1,1,1,0,0,0,0,0,0,0,0,0]]'),
    ('toby','Toby','dog',96,'garden','goodbowl','Toby takes his time on walks and always waits for the rest of the pack. A supportive bed will help this senior rest.','Joint care for Toby',150000,87200,50000,15,
      '[[1,1,1,1,0,1,0,0,0,0,0,0],[1,1,1,0,0,1,0,0,0,0,0,0]]'),
    ('suki','Suki','cat',4,'haven','goodbowl','Suki has just discovered how to climb. Her carers need kitten formula and supplies for the next stage of foster care.','Kitten supplies for Suki',32000,12500,18000,10,
      '[[1,1,1,0,0,0,0,0,0,0,0,0],[1,1,1,1,0,0,0,0,0,0,0,0]]')
  ) x(id,name,species,months,shelter,sponsor,story,need,goal,opening,budget,rate,tags)
  loop
    insert into public.animals(space,id,shelter,name,species,months,story,need,goal,photos,tags,status)
    values(w,r.id,r.shelter,r.name,r.species,r.months,r.story,r.need,r.goal,
        array['/pets/'||r.id||'-a.webp','/pets/'||r.id||'-b.webp'],r.tags::jsonb,'live');
    insert into public.campaigns(space,id,animal,sponsor,title,budget,rate)
    values(w,'fund-'||r.id,r.id,r.sponsor,r.need,r.budget,r.rate);
    insert into public.ledger(space,animal,kind,amount) values (w,r.id,'opening',r.opening);
  end loop;
end $$;
revoke execute on function paw.fixtures from public,anon,authenticated;
grant execute on function paw.fixtures to service_role;
insert into paw.spaces values('00000000-0000-0000-0000-000000000000');
select paw.fixtures('00000000-0000-0000-0000-000000000000');
