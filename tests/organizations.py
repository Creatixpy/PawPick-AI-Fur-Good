"""Shared roles with separate, synthetic identities in the disposable ledger test."""

import json
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4


def verify_organizations(query, result, staff, space):
    shelter, sponsor, supporter = (str(uuid4()) for _ in range(3))

    def act(actor, **payload):
        return result(json.dumps(payload), actor)

    def read(actor, sql):
        return query(
            f"set role authenticated; set request.jwt.claim.sub='{actor}'; {sql}"
        )

    def business_state(actor):
        return json.loads(
            query(
                f"set role service_role; select public.paw_snapshot('{space}','{actor}')"
            )
        )

    def register(actor, kind, name):
        query(f"insert into auth.users(id) values('{actor}')")
        details = dict(type="apply", name=name, kind=kind, city="Ipoh")
        assert act(actor, **details) == "login"
        query(f"update auth.users set email_confirmed_at=now() where id='{actor}'")
        assert act(actor, **details) == "ok"
        assert act(actor, **details) == "duplicate"
        org = read(actor, "select id from public.organizations")
        assert org and read(actor, "select count(*) from public.organizations") == "1"
        assert read(actor, "select role from public.members") == "supporter"
        assert not any(
            o["id"] == org for o in business_state(supporter)["organizations"]
        )
        assert act(actor, type="verify", id=org, expected=False) == "forbidden"
        assert act(staff, type="verify", id=org, expected=False) == "ok"
        assert read(actor, "select role from public.members") == kind
        return org

    home = register(shelter, "shelter", "Test Rescue")
    brand = register(sponsor, "sponsor", "Test Sponsor")
    assert read(supporter, "select count(*) from public.organizations") == "0"
    assert act(sponsor, type="upload") == "forbidden"
    assert act(shelter, type="upload") == "ok"
    key = "x" * 24 + "_" + "a" * 64 + ".webp"
    other = key.replace("a", "b")

    def media(actor, filename=key, workspace=space):
        return (
            query(
                f"set role service_role; select public.paw_can_view_media('{workspace}','{actor}','{filename}')"
            )
            == "t"
        )

    assert (
        act(
            shelter,
            type="animal",
            name="Fern",
            species="cat",
            months=36,
            story="Synthetic profile for test.",
            need="Meals for Fern",
            goal=20000,
            photos=["/api/media/" + key, "/api/media/" + other],
            tags=[[0] * 12, [0] * 12],
        )
        == "ok"
    )
    pet = read(shelter, "select id from public.animals")
    assert pet and read(sponsor, "select count(*) from public.animals") == "0"
    assert not any(p["id"] == pet for p in business_state(supporter)["animals"])
    for client in ("anon", "authenticated"):
        query(
            f"set role {client};select public.paw_can_view_media('{space}','{supporter}','{key}')",
            False,
        )
    assert media(shelter) and media(staff) and media(staff, other)
    assert not media(sponsor) and not media(supporter)
    assert not media(staff, key.replace("a", "f")) and not media(staff, workspace=staff)
    query(f"update public.members set blocked=true where actor='{staff}'")
    assert not media(staff)
    query(f"update public.members set blocked=false where actor='{staff}'")
    settings = dict(
        type="campaign", animal=pet, title="Food for Fern", budget=35, rate=10
    )
    assert act(sponsor, **settings) == "stale"
    assert (
        act(shelter, type="moderate", id=pet, status="live", version=1) == "forbidden"
    )
    assert act(staff, type="moderate", id=pet, status="live", version=1) == "ok"
    assert media(supporter) and media(sponsor)
    assert not media(supporter, filename="../" + key)
    print(
        "PASS: exact private media visibility across approval, moderator block, roles and spaces"
    )
    assert act(shelter, **settings) == "forbidden"
    assert act(sponsor, **settings) == "ok"
    assert act(sponsor, **dict(settings, title="Second sponsor allocation")) == "ok"
    budgets = read(sponsor, "select id from public.campaigns order by id").splitlines()
    assert (
        len(budgets) == 2
        and read(shelter, "select count(*) from public.campaigns") == "0"
    )
    print(
        "PASS: two confirmed applicants, manual verification, moderation and owner-scoped reads/writes"
    )

    def choose(actor, budget):
        return act(
            actor, type="pick", animal=pet, id=budget, quote=10, revision=1, side=1
        )

    for org, owner in [(home, shelter), (brand, sponsor)]:
        assert act(staff, type="verify", id=org, expected=True) == "ok"
        assert read(owner, "select role from public.members") == "supporter"
        assert choose(supporter, budgets[0]) == "stale"
        assert media(supporter) == (org != home)
        assert (
            act(owner, **(settings if owner == sponsor else dict(type="upload")))
            == "forbidden"
        )
        assert read(sponsor, "select sum(spent) from public.campaigns") == "0"
        assert act(staff, type="verify", id=org, expected=False) == "ok"
    print(
        "PASS: suspending either party removes privileges, stops credits and permits verified reinstatement"
    )

    with ThreadPoolExecutor(max_workers=2) as pool:
        votes = list(pool.map(lambda budget: choose(supporter, budget), budgets))
    assert sorted(votes) == ["duplicate", "ok"]
    paid = budgets[votes.index("ok")]
    assert read(sponsor, "select sum(spent) from public.campaigns") == "10"
    assert read(supporter, "select count(*) from public.ledger") == "1"
    assert read(sponsor, "select count(*) from public.ledger") == "0"
    assert choose(str(uuid4()), paid) == "ok"
    assert choose(str(uuid4()), paid) == "ok"
    assert choose(str(uuid4()), paid) == "exhausted"
    assert act(sponsor, **dict(settings, id=paid, budget=25, version=1)) == "budget"
    assert (
        read(sponsor, f"select budget,spent from public.campaigns where id='{paid}'")
        == "35|30"
    )
    # A different sponsor allocation cannot give the same actor a second vote.
    assert choose(supporter, budgets[votes.index("duplicate")]) == "duplicate"
    stats = business_state(supporter)["stats"]
    assert stats["picks"] == 1 and stats["unlocked"] == 10
    print(
        "PASS: competing allocations deduplicate one pick, protect residual sen and refuse a budget below spending"
    )
