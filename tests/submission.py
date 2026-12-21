"""Offline checks for the claims and upload files, separate from model training."""

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def data(path):
    return json.loads(read(path))


def contains(text, *values):
    for value in values:
        assert value in text, f"Missing or stale submission value: {value}"


def row(path, field, cells):
    lines = [line for line in read(path).splitlines() if line.startswith("| " + field + " |")]
    assert len(lines) == 1, field
    assert [c.strip() for c in lines[0].strip("|").split("|")][1:] == cells, lines[0]


def verify():
    study = data("docs/decision-study.json")
    report = data("public/models/report.json")
    plans = data("public/models/plans.json")
    decision = report["decision"]
    article = "docs/writeup.md"
    writeup = read(article)
    modeling = read("docs/modeling.md")
    chapters = data("src/app/walkthrough/chapters.json")
    screens = read("public/tour/en.vtt")
    transcript = read("docs/demo-script.md")
    youtube = read("docs/video/youtube.md")
    assert 0 < len(writeup.split()) <= 1500
    duration = re.search(r"tourDuration = '(\d+):(\d+)'", read("src/lib/tour.ts"))
    assert duration and int(duration[1]) * 60 + int(duration[2]) == 172 <= 180
    starts = [int(m) * 60 + int(s) for m, s in re.findall(r"^(\d\d):(\d\d) ", youtube, re.M)]
    assert starts == [chapter[0] for chapter in chapters]
    assert len(starts) == 13 and starts[0] == 0
    assert all(b - a >= 10 for a, b in zip(starts, starts[1:] + [172]))
    cues = screens.strip().split("\n\n")[1:]
    assert len(cues) == 43
    for cue in cues:
        _, timing, *lines = cue.splitlines()
        contains(transcript, "**" + timing[3:8] + "** " + " ".join(lines))
    contains(screens, "30%", "40%", "Errors also rose", "only tied the average", "US$0")
    assert len(youtube.splitlines()[2]) <= 100
    assert len(youtube.split("## Description\n")[1].encode()) <= 5000
    book = data("notebooks/pawpick.ipynb")
    code = [c for c in book["cells"] if c["cell_type"] == "code"]
    assert [c["execution_count"] for c in code] == list(range(1, len(code) + 1))
    assert all(o["output_type"] != "error" for c in code for o in c["outputs"])
    for doc in (writeup, youtube, json.dumps(book)):
        contains(doc, "https://pawpick.qzz.io", "https://github.com/Creatixpy/PawPick-AI-Fur-Good")
        assert not re.search(r"Creatixpy/PawPick(?!-AI-Fur-Good)|\.vercel\.app", doc)
    for doc in (writeup, youtube, modeling):
        contains(doc, "https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover")
    for baseline in ("mean", "ridge"):
        error = report["metrics"][baseline]["rmse"]
        for doc in (writeup, modeling):
            contains(doc, f"{error:.5f}")
        assert f"{error:.2f}" == "20.81"
    print(f"PASS: {len(writeup.split())} words, {len(code)} executed cells, video copy and links")

    budget = str(decision["budget"])
    for key, label in [
        ("legacy", "Previous uncertainty queue"),
        ("legacy-neutral", "Same queue, neutral prior"),
        ("round", "Equal turns, neutral prior"),
    ]:
        result = study["confirmation"][key][budget]
        calls, wrong = result["recommendations"], result["wrong"]
        assert math.isclose(calls / result["pairs"], result["coverage"])
        assert math.isclose(wrong / calls, result["error"])
        exposure = [f"{result[k]:.2f}".rstrip("0").rstrip(".") for k in ("mean_min", "mean_max")]
        coverage = f"{result['coverage']:.2%}"
        row(article, label, [coverage, f"{wrong:,} / {calls:,} ({result['error']:.2%})", "–".join(exposure)])
        contains(modeling, coverage, f"{wrong:,} / {calls:,}", f"{result['error']:.2%}")
        if key in ("legacy", "round"):
            assert result == decision["before" if key == "legacy" else "after"]
            contains(youtube, coverage, f"{result['error']:.2%}")
            contains(writeup, f"{100 * result['mean_sd']:.2f} percentage points")
    assert decision["stress"] == study["stress"]["round"][budget]
    after = decision["after"]
    contains(writeup, f"{after['switches']:,}", f"{after['switch_error']:.2%}", f"{decision['null_at_ten']:.2%}")
    for doc in (writeup, modeling):
        contains(doc, f"{after['error']:.2%}", f"{decision['stress']['error']:.2%}")
    print("PASS: claim tables match exposure, coverage, conditional error, uncertainty and stress results")

    def rm(sen):
        assert sen % 100 == 0
        return f"RM {sen // 100:,}"

    for key, label in {
        "none": "No sponsor",
        "low": "300 people × 2 picks",
        "limited": "Five each, matching capped",
        "plan": "Five each, full matching",
        "stress": "800 people × 7 picks",
    }.items():
        plan = plans[key]
        accepted = min(plan["cap"] // plan["rate"], plan["voters"] * plan["per_voter"])
        funded = accepted * plan["rate"]
        support = funded + plan["gift"] * plan["donors"]
        assert support == plan["support"]
        row(article, label, [rm(funded), f"{plan['donors']} × {rm(plan['gift'])}", rm(support)])
        contains(read("docs/impact-and-costs.md"), f"**{rm(support)}**")
        if key in ("plan", "stress"):
            assert plan["film_mb"] == 74
            for field in ("traffic_gb", "origin_gb", "supabase_gb"):
                contains(writeup, f"{plan[field]:.2f} GB")
                contains(read("docs/impact-and-costs.md"), f"{plan[field]:.2f}")
    for doc in (screens, youtube):
        contains(doc, rm(plans["plan"]["support"]))
    print("PASS: all five plans, gift and sponsor arithmetic, delivery and backend egress")

    screenshots = set((ROOT / "docs/screenshots").glob("*"))
    gallery = read("docs/gallery.md")
    for path in screenshots:
        contains(gallery, f"(screenshots/{path.name})")
    # Includes route groups like src/app/(paw)/layout.tsx.
    docs = [ROOT / "README.md", ROOT / "supabase/README.md", ROOT / "notebooks/protocol.md", *ROOT.glob("docs/**/*.md")]
    for path in docs:
        assert not re.search(r"2:42|2 min 42|Kokoro|25 fps|Creatixpy/PawPick(?!-AI-Fur-Good)", path.read_text()), path.name
        for dest in re.findall(r"\]\(((?:[^()\n]|\([^()\n]*\))+)\)", path.read_text()):
            if not dest.startswith("https://"):
                assert (path.parent / dest.split("#")[0]).exists(), (path.name, dest)
    print(f"PASS: {len(screenshots)} gallery files and local references in {len(docs)} documents")


if __name__ == "__main__":
    verify()
