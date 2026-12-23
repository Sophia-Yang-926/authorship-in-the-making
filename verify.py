"""Rebuild archived graphs and check observed results. No generation or network access."""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "technical/workbench"))
sys.dont_write_bytecode = True

from measure import alignment, lab, rgb, sha, weight
from stability import measure_distance
from generation_engine import generation_graph
from palette import graph_for as color_graph
from structure import graph_for as shape_graph
import numpy as np

if not __debug__:
    raise SystemExit("Run with assertions enabled (omit -O).")


def read(filename):
    return json.loads((ROOT / filename).read_text(encoding="utf-8"))


def table(filename):
    with (ROOT / filename).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


RUNS = read("evidence/runs.json")
EARLY = read("evidence/comparisons.json")
BASELINES = read("evidence/baselines.json")
ALL = {**RUNS, **EARLY, **BASELINES}
RECIPES = read("evidence/recipes.json")
RECORD = read("technical/study-record.json")


def named(name, slot=None):
    row = ALL[name]
    if slot is None:
        return ROOT / row["output"]
    return ROOT / row["inputs"][RECIPES[name]["files"][slot]]


def pixels(name, slot=None):
    return rgb(named(name, slot))


def check_gemini_instructions(snapshot):
    """Compare the portfolio's original instructions with the archived source files."""
    folder = ROOT / "technical" / "skills"
    local = {p.name: p for p in folder.iterdir() if p.suffix in {".md", ".txt"} and p.is_file()}
    published = json.loads(snapshot.read_text(encoding="utf-8"))
    originals = {}
    for entry in published:
        name = entry["file"]
        if name in originals:
            raise ValueError(f"Duplicate Gemini instruction file: {name}")
        originals[name] = "\n".join(entry["original"])
    if local.keys() != originals.keys():
        raise ValueError(f"Gemini file list differs: {sorted(local.keys() ^ originals.keys())}")
    for name, path in local.items():
        if originals[name] != path.read_text(encoding="utf-8"):
            raise ValueError(f"Gemini instructions differ: {name}")
    print(f"Gemini instructions  {len(local)} originals match the portfolio snapshot")


def inventories():
    listing = (ROOT / "SHA256SUMS").read_text().splitlines()
    hashes = {}
    for line in listing:
        digest, item = line.split("  ", 1)
        assert item not in hashes and sha(ROOT / item) == digest, item
        hashes[item] = digest
    for entry in read("technical/source-manifest.json")["files"]:
        path = "technical/" + entry["file"]
        assert hashes[path] == entry["sha256"], path
    needed = table("evidence/portfolio-files.tsv")
    owned = [r for r in needed if r["role"] != "context"]
    assert len(needed) == 146 and len(owned) == 122
    assert sum(r["chapters"] == "Support" for r in needed) == 3
    assert {r["portfolio"] for r in owned if r["portfolio"].startswith("assets/authorship/workbench/")} == {
        f"assets/authorship/workbench/{name}.jpg" for name in ("observe", "compare", "respond")
    }
    for r in owned:
        assert hashes[r["resource"]] == r["sha256"], r["portfolio"]
    assert len({item["portfolio"] for item in needed}) == len(needed)
    assert sum(r["role"] == "illustrative reconstruction" for r in needed) == 1
    assert all(r["resource"] == "https://jimengyang.com/" + r["portfolio"]
               for r in needed if r["role"] == "context")
    series = read("evidence/study-plates.json")
    assert len(series) == 29
    local = {r["resource"]: r for r in owned}
    for layout, plate in ((35, "fish-a.png"), (33, "fish-b.png")):
        row = local[RUNS[f"r{layout}-layout-112916"]["output"]]
        assert row["portfolio"] == f"assets/authorship/studio/{plate}"
        assert row["display_rotation"] == "ccw" and "06" in row["chapters"].split()
    for entry in series.values():
        assert local[entry["resource"]]["sha256"] == entry["display_sha256"]
    # Distinguish compressed public previews from the digests of the actual references.
    root_hash = series["painting"]["source_sha256"]
    seen = set()
    for order in ("hvhv", "vhvh"):
        first = series[order[0] + "1-shared"]
        assert first["round"] == 1 and first["references"] == [root_hash]
        assert first["requested"] == order[0].upper() and first["prompt"].strip()
        seen.add(first["source_sha256"])
        for branch in ("last", "both"):
            parent = first
            for step in (2, 3, 4):
                record = series[f"{order}-{branch}-{step}"]
                expected = [parent["source_sha256"]] + ([root_hash] if branch == "both" else [])
                assert record["references"] == expected, record["resource"]
                assert record["round"] == step and record["requested"] == order[step-1].upper()
                assert record["prompt"].strip()
                seen.add(record["source_sha256"])
                parent = record
    assert len(seen) == 14
    studies = [series[f"review-{i}"] for i in range(1, 9)]
    assert [s["reading"] for s in studies] == ["H", "V", "flat", "V", "V", "H", "V", "H"]
    assert [s["round"] for s in studies if s["requested"] != s["reading"]] == [2, 3, 4]
    for number, stage in enumerate(read("technical/training/history.json")["runs"], start=1):
        example = series[f"training-{number}"]
        assert (example["updates"], example["cumulative"]) == (stage["updates"], stage["total"])
        assert any(row["id"] == example["artwork"] and row["input_sha256"] == example["source_sha256"]
                   and (row["crop"] or [0, 0, 1, 1]) == example["window"] for row in stage["examples"])
    print("Displayed studies    14 web outputs, seven reviews plus a translation, five training windows")
    early = table("evidence/translation/trials.tsv")
    assert len(early) == 13 and sum(r["cohort"] == "eight paintings" for r in early) == 8
    for r in early:
        if r["output"] != "text only":
            assert hashes[r["output"]] == r["sha256"]
    adopted = table("evidence/translation/adopted.tsv")
    assert len(adopted) == 10
    for r in adopted:
        assert hashes[r["adopted"]] == r["adopted_sha256"]
        assert hashes[r["photo_preview"]] == r["preview_sha256"]
    print(f"Archive integrity    {len(hashes)} file digests, {len(owned)} portfolio images, {len(adopted)} adopted flat studies")


def rebuild(name):
    row, recipe = ALL[name], RECIPES[name]
    graph = read(row["graph"])
    request = dict(recipe, inputs=recipe["files"], prompt=graph["2"]["inputs"]["text"],
                   negativePrompt=graph["3"]["inputs"]["text"])
    build = color_graph if "localColor" in recipe else shape_graph if "localStructure" in recipe else generation_graph
    proposed = build(request, recipe["files"], "0" * 32)
    proposed["16"]["inputs"]["filename_prefix"] = "authorship/" + name
    return proposed


def graphs():
    assert len(ALL) == 117 and len(EARLY) == 47 and (set(BASELINES) | set(RUNS)) == set(RECIPES)
    for name, row in ALL.items():
        g = read(row["graph"])
        bound = {v["inputs"]["image"] for v in g.values() if v["class_type"] == "LoadImage"}
        assert bound == set(row["inputs"]), name
        assert all((ROOT / p).is_file() for p in row["inputs"].values())
        assert sha(named(name)) == row["public_png_sha256"], name
        sampler = next(v["inputs"] for v in g.values() if v["class_type"] == "KSampler")
        assert [sampler["seed"], sampler["denoise"]] == [row["seed"], row["denoise"]]
        if "proposal" in row:
            assert read(row["proposal"])["prompt"] == g["2"]["inputs"]["text"], name
        if name in RECIPES:
            rebuilt = rebuild(name)
            assert rebuilt == g, (name, [k for k in set(g) | set(rebuilt) if g.get(k) != rebuilt.get(k)])
    summaries = table("evidence/decisions.tsv")
    assert len(summaries) == len({s["run"] for s in summaries}) == 22
    for summary in summaries:
        recorded = ALL[summary["run"]]
        assert summary["image"] == recorded["output"]
        assert summary["graph"] == recorded["graph"]
        assert summary["work"] == recorded.get("work", summary["work"])
    print("Graph audit          117 archived graphs, 70 rebuilt exactly, 22 decision records matched")


def training():
    track = read("technical/training/history.json")
    expected = 0
    ids, views = set(), set()
    for stage in track["runs"]:
        expected += stage["updates"]
        assert expected == stage["total"]
        assert sha(ROOT / stage["trainer"]) == stage["trainer_sha256"]
        assert sum(stage["used"].values()) == stage["updates"]
        for item in stage["examples"]:
            ids.add(item["id"])
            views.add((item["id"], str(item["crop"])))
    assert (expected, len(ids), len(views)) == (1300, 17, 44)
    pairs = read("technical/training/pairs.json")
    assert len(pairs) == 4
    for entry in pairs:
        c, r = entry["settings"], entry["result"]
        assert sha(ROOT / entry["trainer"]) == c["trainer_sha256"]
        assert r["base_parameters_sha256_before"] == r["base_parameters_sha256_after"]
        assert r["changed_parameter_tensors"] == 256 and r["trainable_parameter_count"] == 797184
        assert len(read(entry["examples"])) == c["training_images"]
        assert c["steps"] == r["optimizer_updates"]
    for a, b in [pairs[:2], pairs[2:]]:
        assert a["initialization"] == b["initialization"]
        assert {k: v for k, v in a["settings"].items() if k != "arm"} == {k: v for k, v in b["settings"].items() if k != "arm"}
    assert pairs[0]["initialization"]["sha256"] == track["runs"][-1]["sha256"]
    assert pairs[2]["initialization"]["completed_before"] == 0
    print("Training records     1,300 updates across five stages, 17 works, 44 views, two paired comparisons")


def pct(a, digits=4):
    return round(100 * float(np.mean(a)), digits)


def readings():
    observed = read("evidence/readings.json")
    for r in observed["swan"]["native_boxes"].values():
        x0, y0, x1, y1 = r["box"]
        a = np.load(ROOT / r["sample"], allow_pickle=False)
        assert a.shape == (y1 - y0, x1 - x0, 3)
        assert pct(lab(a)[:, :, 0] < 25, 2) == r["dark_percent"]
    fish, lotus = observed["fish"], observed["lotus"]
    for work in (fish, lotus):
        counts = np.array([int(r["pixels"]) for r in table(work["histogram"])])
        assert np.prod(work["size"]) == counts.sum()
        if work == fish:
            assert round(100 * counts[:35].sum() / counts.sum(), 4) == fish["darkWholeOriginal"]
        else:
            assert round(100 * counts[35:75].sum() / counts.sum(), 4) == lotus["midtones"]["LO"]
    for n, v in zip(fish["tests"], ["V3", "V4"]):
        a = lab(pixels(n))
        sample = np.vstack([a[t:b, l:r].reshape(-1, 3) for l, t, r, b in fish["rectangles"]])
        L, alpha, beta = sample.T
        hue = np.degrees(np.arctan2(beta, alpha)) % 360
        warm = (alpha > 12) & (np.hypot(alpha, beta) >= 18) & (L >= 42) & ((hue < 70) | (hue >= 350))
        values = dict(darkWhole=pct(a[:, :, 0] < 35), darkSample=pct(L < 35), pinkOrangeSample=pct(warm))
        assert values == fish[v], (n, values)
    for key, file in lotus["files"].items():
        raster = rgb(ROOT / file)
        if key in lotus["teal"]:
            # Historic hue counts use the center of each cell in a 512 by 512 grid.
            h, w = raster.shape[:2]
            x = ((np.arange(512) + .5) * w / 512).astype(int)
            y = ((np.arange(512) + .5) * h / 512).astype(int)
            raster = raster[y[:, None], x[None, :]]
        L, alpha, beta = np.moveaxis(lab(raster), -1, 0)
        if key in lotus["midtones"]:
            assert pct((L >= 35) & (L < 75)) == lotus["midtones"][key]
        else:
            h = np.degrees(np.arctan2(beta, alpha)) % 360
            assert pct((h >= 155) & (h < 230) & (np.hypot(alpha, beta) >= 12)) == lotus["teal"][key]
    print("Painting analysis    two native Swan samples, Fish regions, Lotus midtones and teal coverage")


def layouts():
    result = []
    for trial, row in enumerate(RECORD["composition"]["cases"], 32):
        on = f"r{trial}-layout-{row['seed']}"
        off = on.replace("-layout-", "-plain-")
        assert named(on, "source") == named(off, "source")
        assert RUNS[on]["seed"] == RUNS[off]["seed"]
        a, b = (read(RUNS[n]["graph"]) for n in (on, off))
        for k in ("1", "2", "3", "4", "9"):
            assert a[k] == b[k], (on, k)
        guide = pixels(on, "guide")
        for key, label in ((on, "onF1"), (off, "offF1")):
            score = alignment(pixels(key), guide)
            assert [score[t]["f1"] for t in ("2", "4", "8")] == row[label], key
        result.append((row["offF1"][1], row["onF1"][1]))
    for name, recorded in read("evidence/contrast.json").items():
        assert weight(pixels(name)) == recorded, name
    print("Layout F1 at 4 px   ", result)


def lotus_comparison():
    rows = read("evidence/lotus-comparison.json")
    assert [row["id"] for row in rows] == [
        "original", "04V1layout", "r17-layout-461204", "r31-layout-461204"]
    for row in rows:
        image = rgb(ROOT / row["file"])
        assert image.shape[:2] == (row["height"], row["width"])
        if row["id"] != "original":
            assert np.array_equal(image, pixels(row["id"]))
        result = weight(image)
        cells = np.rot90(np.array(result["gridPct"]).reshape(3, 3), -1)
        assert cells.ravel().tolist() == row["grid_pct_display_order"]
        assert result["centerByScale"] == row["center_by_scale"]
        _, a, b = np.moveaxis(lab(image), 2, 0)
        hue = np.degrees(np.arctan2(b, a)) % 360
        mask = (hue >= 155) & (hue < 230) & (np.hypot(a, b) >= 12)
        assert int(mask.sum()) == row["teal_pixels"]
        assert round(100 * int(mask.sum()) / mask.size, 5) == row["teal_pct"]
    print("Lotus comparison    Four paintings, 36 cells, three scales and full-file teal counts")


def revisions():
    leaves = RECORD["lotusLeaves"]
    reference = pixels("04V2layout")
    for index, name in zip(("A", "B"), ("r22-feather-461204", "r23-feather-461204")):
        assert np.array_equal(pixels(name, "parent"), pixels(RUNS[name]["reviewed_draft"]))
        changed = np.any(pixels(name) != reference, axis=2)
        thirds = [int(part.sum()) for part in np.array_split(changed, 3)]
        assert thirds == leaves["topMiddleBottom"][index]
    assert np.array_equal(pixels("r23-feather-461204", "restore"), reference)
    assert np.array_equal(pixels("r31-layout-461204", "guide"), pixels("r16-layout-461205", "guide"))
    for n, key in [(32, "A"), (34, "B"), (39, "testRevisionOfB")]:
        l = lab(pixels(f"r{n}-layout-806423"))[:, :, 0]
        diff = np.concatenate([np.abs(np.diff(l, axis=i)).ravel() for i in (0, 1)])
        assert pct(diff >= 12, 2) == RECORD["coloredStones"][key]

    def dispersion(samples):
        v = samples.astype(np.float64).reshape(-1, 2)
        return round(float(np.sqrt(v.var(axis=0).sum())), 4)

    for row in RECORD["littleFish"]["seeds"]:
        for col, trial in enumerate((35, 33)):
            ab = lab(pixels(f"r{trial}-layout-{row['seed']}"))[:, :, 1:]
            h, w = ab.shape[:2]
            x, y = round(.15 * w), round(.15 * h)
            center = np.zeros((h, w), dtype=bool)
            center[y:h-y, x:w-x] = True
            for part, samples in [("inner", ab[center]), ("outer", ab[~center]), ("whole", ab)]:
                assert abs(dispersion(samples) - row[part][col]) <= .00011, (trial, row["seed"], part)
    print("Comparison checks    Lotus parentage and spatial changes, Stones contrast, Fish dispersion at three seeds")


def local_edits():
    checked_controls = set()
    for row in RECORD["colorTests"]["rows"]:
        n = 36 if row["study"] == "Colored Stones" else 38
        name = f"r{n}-anchor-{row['seed']}"
        targets = RUNS[name]["mask_targets"]
        with tempfile.TemporaryDirectory() as tmp:
            paths = [Path(tmp) / f"control-{i}.png" for i in range(len(targets))]
            for i, path in enumerate(paths):
                shutil.copyfile(named(name, f"mask{i}"), path)
            settings = dict(files=[sha(p) for p in paths], swatches=targets)
            _, m = measure_distance(pixels(name, "parent"), pixels(name), Path(tmp), settings)
            if n == 38:
                control = f"r38-text-{row['seed']}"
                assert RUNS[control]["seed"] == RUNS[name]["seed"] == row["seed"]
                assert RUNS[control]["mask_targets"] == targets
                assert RECIPES[control]["files"] == RECIPES[name]["files"]
                assert RUNS[control]["inputs"] == RUNS[name]["inputs"]
                _, text = measure_distance(pixels(control, "parent"), pixels(control), Path(tmp), settings)
                assert all(text[k] == row[k] for k in ("edited", "outside")), control
                assert all(text[k] == row["textOnly"][k] for k in ("outsideChanged", "closer", "close12")), control
                checked_controls.add(row["seed"])
        assert all(m[k] == row[k] for k in ("edited", "outside", "outsideChanged", "closer", "close12")), (name, m)
    assert checked_controls == {112916, 112917}

    original = pixels("r35-layout-112916")
    mask = pixels("r42-bounded-112916", "mask0")[:, :, 0]
    assert mask.min() == 0 and mask.max() == 255 and np.any((mask > 0) & (mask < 255))
    shape_tests = RECORD["littleFish"]["shapeTests"]
    seen = set()
    for name, item in RUNS.items():
        if item["collection"] != "shape":
            continue
        bounded = "localStructure" in RECIPES[name]
        if bounded:
            assert np.array_equal(pixels(name, "parent"), original)
            assert np.array_equal(pixels(name, "mask0")[:, :, 0], mask)
        outside = mask == 0
        record = dict(proposal=int(name[1:3]), seed=item["seed"], masked=bounded, denoise=item["denoise"],
                      testedOutsidePixels=int(outside.sum()),
                      changedOutsidePixels=int(np.any(original[outside] != pixels(name)[outside], axis=1).sum()))
        assert record in shape_tests, (name, record)
        seen.add(shape_tests.index(record))
    assert len(seen) == len(shape_tests) == 9
    print("Regional checks      four swatch renders, two matched text controls, seven masked Fish renders and two unmasked controls")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gemini-instructions", type=Path, metavar="FILE",
                        help="compare a local copy of gemini-instructions.json with technical/skills")
    args = parser.parse_args()
    inventories()
    if args.gemini_instructions is not None:
        check_gemini_instructions(args.gemini_instructions)
    graphs()
    training()
    readings()
    layouts()
    lotus_comparison()
    revisions()
    local_edits()
