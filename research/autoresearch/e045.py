"""E045: finite chart geometry only. No birth data, interpretation or training."""
from collections import Counter, defaultdict
import argparse
import csv
from hashlib import sha256
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CSV = ROOT.parents[1] / "knowledge/sixty_system_modes_canonical_v0.1.csv"
CSV_SHA = "bb70072113aa05227343a9e46883472c00f80f1d80a89b5be6d0d7ce39d8d1db"
INPUT = "1ea0cbfd0354cffc486cc090abcbc0da3ee38037"
BRANCH = "子丑寅卯辰巳午未申酉戌亥"
ZI = ("紫微", "天机", "太阳", "武曲", "天同", "廉贞")
FU = ("天府", "太阴", "贪狼", "巨门", "天相", "天梁", "七杀", "破军")
GROUP_SIZES = (10, 10, 12, 10, 10, 8)
TRIO = frozenset(("七杀", "破军", "贪狼"))


def require(test, message):
    if not test:
        raise ValueError(message)


def layout(z):
    if not 0 <= z < 12:
        raise ValueError("紫微锚点不在 0..11")
    cells = [[] for _ in BRANCH]
    for names, base, offsets in ((ZI, z, (0, -1, -3, -4, -5, -8)),
                                 (FU, 4 - z, (0, 1, 2, 3, 4, 5, 6, 10))):
        for name, delta in zip(names, offsets, strict=True):
            cells[(base + delta) % 12].append(name)
    return tuple(tuple(sorted(cell)) for cell in cells)


def view(cells, p):
    return tuple(cells[(p + offset) % 12] for offset in (0, 4, 8, 6))


def pool(cells):
    return tuple(sorted(star for cell in cells for star in cell))


def read_keys(path):
    data = path.read_bytes().replace(b"\r\n", b"\n")
    require(sha256(data).hexdigest() == CSV_SHA, "需要 E045 固定版本的星系 CSV")
    rows = {}
    for item in csv.DictReader(io.StringIO(data.decode("utf-8"))):
        n = int(item["system_no"])
        name = item["system_name"].removesuffix("独坐")
        stars = tuple(sorted(name[i:i+2] for i in range(0, len(name), 2)))
        pair = item["palace_pair"]
        require(n not in rows and len(stars) in (1, 2) and set(stars) <= set(ZI+FU),
                f"星名或序号异常 {n}")
        require(len(pair) == 2 and (BRANCH.index(pair[0])+6) % 12 == BRANCH.index(pair[1]),
                f"地支对异常 {n}")
        rows[n] = (BRANCH.index(pair[0]) % 6, stars)
    require(set(rows) == set(range(1, 61)), "六十星系编号有缺漏")
    return rows


def compare(charts, keys):
    # Match each preassigned source group and branch pair in both orientations.
    remaining = {(z, p) for z, chart in enumerate(charts) for p in range(12) if chart[p]}
    groups, rejected, slots = [], [], {}
    n = 0
    for g, size in enumerate(GROUP_SIZES):
        accepted = 0
        for _ in range(size):
            n += 1
            p, stars = keys[n]
            hits = [(z, b) for z in (g, g + 6) for b in (p, p + 6)
                    if charts[z][b] == stars and (z, b) in remaining]
            if len(hits) != 2 or (hits[1][0]-hits[0][0], (hits[1][1]-hits[0][1]) % 12) != (6, 6):
                rejected.append(n)
                continue
            accepted += 1
            remaining.difference_update(hits)
            slots[str(n)] = [BRANCH[z]+BRANCH[b] for z, b in hits]
        groups.append(accepted)
    return {"matched": sum(groups), "by_group": groups, "rejected": rejected,
            "unmatched_slots": sorted(BRANCH[z]+BRANCH[p] for z, p in remaining),
            "zi_and_site": slots}


def capacity(rows, encode):
    # Uniform over the 144 (anchor, query) pairs. One exact four-cell answer per key.
    buckets = defaultdict(Counter)
    for z, p, target in rows:
        buckets[encode(p, target)][target] += 1
    return {"keys": len(buckets), "ambiguous_keys": sum(len(v) > 1 for v in buckets.values()),
            "max_exact": sum(max(v.values()) for v in buckets.values())}


def run(path=CSV):
    charts = [layout(z) for z in range(12)]
    require(len(set(charts)) == 12 and all(pool(t) == tuple(sorted(ZI + FU)) for t in charts),
            "基本盘重复或缺星")
    require(all(charts[z][p] == charts[z+6][(p+6) % 12] for z in range(6) for p in range(12)),
            "半周配对失败")
    rows = [(z, p, view(t, p)) for z, t in enumerate(charts) for p in range(12)]
    sizes = Counter(len(c) for t in charts for c in t)
    require(set(sizes) <= {0, 1, 2}, "宫内正曜数异常")
    encoders = {"center": lambda p, t: t[0], "pooled": lambda p, t: pool(t),
                "branch_and_pooled": lambda p, t: (p, pool(t)), "four": lambda p, t: t,
                "branch_and_four": lambda p, t: (p, t)}
    scores = {key: capacity(rows, fn) for key, fn in encoders.items()}
    witnesses = defaultdict(list)
    for z, p, t in rows:
        witnesses[(p, pool(t))].append({"zi": BRANCH[z], "center": BRANCH[p], "four": t})
    collisions = [v for v in witnesses.values() if len(v) > 1 and
                  any(w["four"] != v[0]["four"] for w in v[1:])]
    trio = Counter(len(TRIO.intersection(pool(t[:3]))) for _, _, t in rows)
    keys = read_keys(path)
    matched = compare(charts, keys)
    swapped = keys.copy()
    require(keys[17][0] == keys[42][0], "负对照必须同地支对")
    swapped[17], swapped[42] = keys[42], keys[17]
    control = compare(charts, swapped)
    del control["zi_and_site"]
    return {"experiment": "E045", "input_commit": INPUT, "csv_sha256": CSV_SHA,
            "order": ["本宫", "+4", "+8", "对宫"], "n": len(rows), "chart_count": len(set(charts)),
            "half_turn_pairs": 6, "occupancy_0_1_2": [sizes[i] for i in range(3)],
            "nonempty_star_sets": len({c for t in charts for c in t if c}),
            "indexed": matched, "swap_17_42": control, "encoding": scores,
            "branch_and_pooled_collisions": collisions,
            "trine_trio_0_to_3": [trio[i] for i in range(4)]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, default=CSV, help="固定版本的六十星系 CSV")
    parser.add_argument("--check", action="store_true", help="与已提交的 E045.json 逐项比较")
    args = parser.parse_args()
    out = json.dumps(run(args.csv), indent=2, ensure_ascii=False) + "\n"
    if args.check:
        require(json.loads(out) == json.loads((ROOT / "E045.json").read_text(encoding="utf-8")),
                "E045 复算结果不同，请逐项审查")
        print("E045 OK")
    else:
        print(out, end="")
