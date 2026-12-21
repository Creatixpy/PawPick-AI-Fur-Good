"""Disposable PostgreSQL integration test. No network or host credentials."""

import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import PIPE, check_output, run
from uuid import uuid4

from organizations import verify_organizations

ZERO = "00000000-0000-0000-0000-000000000000"
a, b = str(uuid4()), str(uuid4())
image = os.getenv("PAWPICK_PG_IMAGE", "public.ecr.aws/supabase/postgres:17.12.0.006")
db = check_output(
    [
        "docker",
        "run",
        "--rm",
        "-d",
        "--network",
        "none",
        "--user",
        "postgres",
        "--tmpfs",
        "/tmp:rw,nosuid,size=256m,mode=1777",
        "--entrypoint",
        "sh",
        image,
        "-ec",
        "initdb -D /tmp/pp --auth=trust --no-locale -E UTF8 >/dev/null && exec postgres -D /tmp/pp -k /tmp -c listen_addresses= -c shared_buffers=24MB",
    ],
    text=True,
).strip()


def query(sql, ok=True, timeout=25):
    result = run(
        [
            "docker",
            "exec",
            "-i",
            db,
            "psql",
            "--no-psqlrc",
            "-h",
            "/tmp",
            "-Atq",
            "-v",
            "ON_ERROR_STOP=1",
            "postgres",
        ],
        input=sql,
        text=True,
        capture_output=True,
        timeout=timeout,
    )
    if ok and result.returncode:
        raise AssertionError(result.stderr[:1000])
    if not ok:
        assert result.returncode, "Expected DB permission rejection"
        assert "permission denied" in result.stderr
    return result.stdout.strip()


def act(actor, body, space=ZERO):
    return f"public.paw_act('{space}','{actor}','network-{actor}','{body}'::jsonb)"


pick = (
    '{"type":"pick","animal":"milo","id":"fund-milo","revision":1,"quote":10,"side":0}'
)


def vote(actor):
    return query(
        "set role service_role;select coalesce(r->>'credited',r->>'error') from (select "
        + act(actor, pick)
        + " r) t;"
    )


try:
    for i in range(60):
        if (
            run(
                ["docker", "exec", db, "pg_isready", "-h", "/tmp"], stdout=PIPE
            ).returncode
            == 0
        ):
            break
        time.sleep(0.2)
    query("""
    create role anon;create role authenticated; create role service_role bypassrls;
    create schema auth;create schema storage;
    create table storage.objects (bucket_id text);grant usage on schema storage to service_role;grant select on storage.objects to service_role;
    create table storage.buckets (id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table auth.users (id uuid primary key,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
    grant usage on schema auth to authenticated;
    """)
    for migration in sorted(Path("supabase/migrations").glob("*.sql")):
        query(migration.read_text())
    print(
        "PASS: all migrations from empty PostgreSQL with Auth/Storage schemas stubbed"
    )
    if "--planning-case" in sys.argv:
        sql = Path(__file__).with_name("planning.sql").read_text()
        report = json.loads(query(sql, timeout=270))
        expected = dict(
            actors=1000,
            picks=5000,
            sponsor_sen=50000,
            direct_gifts=20,
            direct_sen=40000,
            total_sen=90000,
            exhausted=5,
            spent_sen=50000,
        )
        assert all(report[k] == v for k, v in expected.items()), report
        assert query("select count(*) from public.ledger where kind<>'opening'") == "0"
        print(
            "PASS: synthetic monthly planning case (rolled back)",
            json.dumps(report, sort_keys=True),
        )
    for role in ["anon", "authenticated"]:
        query(f"set role {role}; select {act(a, pick)};", False)
        query(f"set role {role}; update public.campaigns set spent=0;", False)
    query(
        "set role service_role;update public.campaigns set budget=30 where id='fund-milo'"
    )
    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(vote, [str(uuid4()) for _ in range(16)]))
    assert results.count("10") == 3 and results.count("exhausted") == 13, results
    assert (
        query(
            f"select spent from public.campaigns where id='fund-milo' and space='{ZERO}'"
        )
        == "30"
    )
    assert (
        query("select sum(amount) from public.ledger where campaign='fund-milo'")
        == "30"
    )
    print("PASS: 16 concurrent participants, 3 funded, 13 exhausted, exactly 30 sen")
    query("update public.campaigns set budget=10000 where id='fund-milo'")
    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(vote, [a] * 10))
    assert results.count("10") == 1 and results.count("duplicate") == 9, results
    assert (
        query(
            f"select spent from public.campaigns where id='fund-milo' and space='{ZERO}'"
        )
        == "40"
    )
    assert query("select hits from paw.reviews where reason='duplicate'") == "9"
    print(
        "PASS: 10 simultaneous retries, one ledger row, one sponsor debit, nine flags"
    )
    for actor, count in [(a, 1), (b, 0)]:
        assert query(
            f"set role authenticated; set request.jwt.claim.sub='{actor}'; select count(*) from public.ledger;"
        ) == str(count)

    def result(body, actor=a, space=ZERO):
        return query(
            "set role service_role;select coalesce(("
            + act(actor, body, space)
            + ")->>'error','ok')"
        )

    assert result('{"type":"demo","role":"admin"}') == "forbidden"
    assert result('{"type":"verify","id":"haven"}') == "forbidden"
    assert result('{"type":"moderate","id":"milo","status":"hidden"}') == "forbidden"
    assert result('{"type":"toggle","id":"fund-milo"}') == "forbidden"
    assert (
        result('{"type":"apply","name":"Foster","kind":"shelter","city":"Ipoh"}')
        == "login"
    )
    assert result('{"type":"demo","role":"sponsor"}', b, b) == "ok"
    assert result('{"type":"toggle","id":"fund-pepper"}', b, b) == "forbidden"
    assert result('{"type":"toggle","id":"fund-milo","version":1}', b, b) == "ok"
    assert result('{"type":"toggle","id":"fund-milo","version":1}', b, b) == "stale"
    assert (
        query(
            "select active from public.campaigns where id='fund-milo' and space='"
            + ZERO
            + "'"
        )
        == "t"
    )
    assert result('{"type":"demo","role":"admin"}', a, b) == "forbidden"
    assert result('{"type":"demo","role":"shelter"}', b, b) == "ok"
    assert result('{"type":"visibility","id":"nori"}', b, b) == "forbidden"
    print(
        "PASS: RLS isolation, ownership, public escalation denied and demo separation"
    )

    def cover(actor, space, pet="milo", side=1, revision=1):
        body = (
            '{"type":"cover","id":"'
            + pet
            + '","side":'
            + str(side)
            + ',"revision":'
            + str(revision)
            + "}"
        )
        rpc = f"public.paw_cover('{space}','{actor}','network-{actor}','{body}'::jsonb)"
        return query(
            "set role service_role;select coalesce((" + rpc + ")->>'error','ok')"
        )

    assert cover(a, ZERO) == "forbidden"
    assert cover(a, b) == "forbidden"
    assert cover(b, b, "nori") == "forbidden"
    assert cover(b, b, revision=2) == "stale"
    assert cover(b, b, side=2) == "invalid"
    assert result('{"type":"demo","role":"sponsor"}', b, b) == "ok"
    assert cover(b, b) == "forbidden"
    assert result('{"type":"toggle","id":"fund-milo","version":2}', b, b) == "ok"
    budget = '{"type":"campaign","id":"fund-milo","animal":"milo","title":"Care for Milo","rate":10,"budget":50000,"version":2}'
    assert result(budget, b, b) == "stale"
    assert result(budget.replace('"version":2', '"version":3'), b, b) == "ok"
    assert (
        query(
            f"select edit_version from public.campaigns where space='{b}' and id='fund-milo'"
        )
        == "4"
    )
    assert result('{"type":"demo","role":"shelter"}', b, b) == "ok"
    assert result(pick, b, b) == "ok"
    for i in range(2):
        assert cover(b, b) == "ok"
    assert result(pick, b, b) == "duplicate"
    assert (
        query(
            f"select cover,revision from public.animals where id='milo' and space='{b}'"
        )
        == "1|1"
    )
    assert (
        query(f"select cover from public.animals where id='milo' and space='{ZERO}'")
        == "0"
    )
    assert (
        query(f"select count(*) from paw.audit where space='{b}' and action='cover_b'")
        == "1"
    )
    assert (
        query(
            f"select spent from public.campaigns where id='fund-milo' and space='{b}'"
        )
        == "10"
    )
    assert (
        query(f"select paw_snapshot('{b}','{b}')#>>'{{stats,shelters_today}}'") == "1"
    )
    assert result('{"type":"visibility","id":"milo","version":1}', b, b) == "ok"
    assert cover(b, b, side=0) == "stale"
    query(
        f"update public.animals set photos=array['one','two'],revision=revision+1 where id='milo' and space='{b}'"
    )
    assert (
        query(f"select cover from public.animals where id='milo' and space='{b}'")
        == "0"
    )
    print(
        "PASS: shelter-only cover publishing, idempotence, pair checks, mission and budget preserved"
    )
    gift = (
        '{"type":"donate","id":"milo","amount":1234,"monthly":true,"request":"'
        + str(uuid4())
        + '"}'
    )
    assert result(gift) == "ok"
    assert result(gift) == "duplicate"
    plan = query("select id from public.plans where active")
    query("update public.plans set next_run=now()-interval '1 hour';")

    def renew(i):
        return query(
            f"set role service_role;select paw_open('{ZERO}','{a}')->>'error';"
        )

    with ThreadPoolExecutor(5) as pool:
        list(pool.map(renew, range(5)))
    assert query("select sum(amount) from public.ledger where kind='monthly'") == "2468"
    cancel = '{"type":"cancel","id":"' + plan + '"}'
    assert result(cancel, b) == "forbidden"
    assert result(cancel) == "ok"
    print("PASS: idempotent gift, one concurrent renewal and owner-only cancellation")
    actor = str(uuid4())
    assert result(pick.replace('"quote":10', '"quote":20'), actor) == "stale"
    assert result(pick.replace('"revision":1', '"revision":2'), actor) == "stale"
    for _ in range(17):
        value = vote(actor)
    assert value == "rate"
    assert (
        query(
            f"select spent from public.campaigns where id='fund-milo' and space='{ZERO}'"
        )
        == "50"
    )
    print("PASS: stale amount, revision and rate limit")
    # Changing photos and then rotating back cannot re-open a spent pair.
    original = "array['/pets/milo-b.webp','/pets/milo-a.webp']"
    query(f"""do $$ begin
      update public.animals set photos={original} where id='milo' and space='{b}';
      raise exception 'Reused pair was accepted';
    exception when sqlstate 'P0101' then null; end $$;""")
    assert (
        query(f"select photos[1] from public.animals where id='milo' and space='{b}'")
        == "one"
    )
    for org in ["haven", "goodbowl"]:
        owner = query(
            f"select owner_id from public.organizations where id='{org}' and space='{ZERO}'"
        )
        query(f"""set role service_role;do $$ begin
          perform {act(owner, pick)};
          raise exception 'Owner credited own pick';
        exception when sqlstate 'P0102' then null; end $$;""")
    assert (
        query(
            f"select spent from public.campaigns where id='fund-milo' and space='{ZERO}'"
        )
        == "50"
    )
    assert (
        query(
            f"select sum(amount) from public.ledger where campaign='fund-milo' and space='{ZERO}'"
        )
        == "50"
    )
    print(
        "PASS: no payment on restored pairs or owner votes, including rollback of the budget"
    )
    moderator = str(uuid4())

    def case(who, target, workspace=ZERO):
        rpc = f"public.paw_case('{workspace}','{who}','test',jsonb_build_object('id','{target}'))"
        return query("set role service_role; select " + rpc)

    assert json.loads(case(b, a))["error"] == "forbidden"
    query(
        f"insert into public.members(space,actor,role) values('{ZERO}','{moderator}','admin')"
    )
    assert json.loads(case(moderator, str(uuid4())))["error"] == "forbidden"
    case_data = json.loads(case(moderator, a))["summary"]
    assert (
        case_data["sponsored"] == 10
        and case_data["animals"] == 1
        and case_data["accepted"] == 1
    )
    assert set(case_data) == {"sponsored", "animals", "accepted", "last", "self"}
    assert json.loads(case(moderator, a, b))["error"] == "forbidden"
    query(f"update public.members set blocked=true where actor='{moderator}'")
    assert json.loads(case(moderator, a))["error"] == "forbidden"
    print("PASS: flagged actors only, review scope and private gifts excluded")
    # Editing the story must expire an outstanding review without reopening voting.
    staff = str(uuid4())
    query(
        f"insert into public.members(space,actor,role) values('{ZERO}','{staff}','admin')"
    )
    version = query(
        f"select edit_version from public.animals where space='{ZERO}' and id='milo'"
    )
    assert version == "1"
    query(
        f"update public.animals set story='Updated verified story',status='pending' where space='{ZERO}' and id='milo'"
    )
    check_review = {"type": "moderate", "id": "milo", "status": "live", "version": 1}
    assert result(json.dumps(check_review), staff) == "stale"
    assert (
        query(
            f"select status,revision,edit_version from public.animals where space='{ZERO}' and id='milo'"
        )
        == "pending|1|2"
    )
    check_review["version"] = 2
    assert result(json.dumps(check_review), staff) == "ok"
    assert result(json.dumps(check_review), staff) == "stale"
    assert result(pick, a) == "duplicate"
    assert result('{"type":"verify","id":"haven","expected":false}', staff) == "stale"
    print(
        "PASS: reviews expire after text edits, stale configuration changes rejected without duplicate credits"
    )
    # Sharing must not even hint at a recipient of a private direct gift.
    gift_only = str(uuid4())
    one_off = json.dumps(
        dict(type="donate", id="luna", amount=275, request=str(uuid4()), monthly=False)
    )
    assert result(one_off, gift_only) == "ok"
    assert result(one_off, gift_only) == "duplicate"
    assert result('{"type":"share"}', gift_only) == "ok"
    exposed = json.loads(
        query(f"select data from paw.shares where actor='{gift_only}'")
    )
    assert exposed == dict(picks=0, helped=0, unlocked=0, demo=False)
    assert result('{"type":"unshare"}', gift_only) == "ok"
    assert query(f"select count(*) from paw.shares where actor='{gift_only}'") == "0"
    print(
        "PASS: one-off gifts are idempotent and excluded from every field of the revocable public snapshot"
    )
    verify_organizations(query, result, staff, ZERO)
finally:
    run(["docker", "stop", "-t", "1", db], check=True, stdout=PIPE)
