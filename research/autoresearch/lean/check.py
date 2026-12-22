"""Verify frozen E030 labels and check the Lean files, including chart geometry. Standard library only."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
E030_SHA256 = "ca465370ac575ea1c7c278070baf8f4f0a93fbd3b69ed94d8345f4275b87822d"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def certificate(source):
    data = source.read_bytes().replace(b"\r\n", b"\n")
    require(hashlib.sha256(data).hexdigest() == E030_SHA256, "E030 输入版本已变，请按新版本另行验证")
    doc = json.loads(data)
    labels = {}
    for row in doc["rows"]:
        name, answer = row["id"], tuple(sorted(row["ranks"]))
        require(answer and labels.setdefault(name, answer) == answer, f"{name} 参考前件不一致")
    require(len(labels) == doc["n_queries"] == 65, "查询数有误")
    require(sum(map(len, labels.values())) == doc["n_edges"] == 66, "引用数有误")
    codes = {value: i for i, value in enumerate(sorted(set(labels.values())))}
    groups, seen, buckets, winners, cap_sum = set(), set(), [], [], 0
    for k, block in enumerate(doc["exact_input_classes"]):
        key, names = tuple(block["tokens"]), block["ids"]
        require(key not in groups and names and not seen.intersection(names), "查询或分组重复")
        require(len(set(names)) == len(names) == block["n"], "组内编号或计数有误")
        groups.add(key)
        seen.update(names)
        ys = [codes[labels[name]] for name in names]
        freq = Counter(ys)
        peak = max(freq.values())
        require(peak == block["best_constant_exact"] and len(freq) == block["distinct_parent_sets"],
                "组内上限或标签数量有误")
        cap_sum += peak
        buckets.append(f"  ⟨{k}, {ys}, {peak}⟩")
        winners.append(min(y for y, count in freq.items() if count == peak))
        if not key:
            require(set(names) == set(doc["empty_query"]) and (len(ys), len(freq), peak) == (34, 30, 2),
                    "空查询组不一致")
    require(seen == set(labels) and () in groups and len(groups) == 29, "分组未覆盖全部查询")
    require(cap_sum == doc["constant_lookup_ceiling"] == 30, "总上限有误")
    return ("def frozen : List Bucket := [\n" + ",\n".join(buckets) + "]\n\n"
            + f"def winners : List Nat := {winners}\n")


TARGETS = {
    "Proofs.lean": (
        "Ziwei.required_positive", "Ziwei.unknown_preserved", "Ziwei.time_separation",
        "Ziwei.lost_information", "Ziwei.latent_nonunique",
    ),
    "Structure.lean": tuple("Ziwei.Structure." + t for t in (
        "opposite_twice", "trio", "role_roundtrip", "shen_witness", "cannot_decode",
    )),
    "E030.lean": tuple("Ziwei.E030." + t for t in (
        "one_bound", "total_bound", "frozen_size", "frozen_valid", "frozen_cap",
        "exact_upper", "attainable",
    )),
}
ALLOWED = {"propext", "Classical.choice", "Quot.sound"}


def digest(path):
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def invoke(*command):
    run = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                         timeout=90)
    result = (run.stdout + "\n" + run.stderr).strip()
    require(run.returncode == 0, result or "Lean 未完成")
    return result


def audit(log, wanted):
    # A review aid for this repository's short, trusted Lean sources only.
    checked = {}
    for line in log.splitlines():
        match = re.fullmatch(r"'([^']+)' (?:does not depend on any axioms|depends on axioms: \[([^\]]*)\])",
                             line.strip())
        require(match is not None, f"请人工核对编译器输出 {line}")
        name, deps = match.groups()
        require(name in wanted and name not in checked, f"未预期或重复的定理 {name}")
        used = {x.strip() for x in (deps or "").split(",") if x.strip()}
        require(used <= ALLOWED, f"{name} 依赖需要审查的公理 {sorted(used - ALLOWED)}")
        checked[name] = sorted(used)
    require(set(checked) == set(wanted), f"公理报告缺项 {sorted(set(wanted) - set(checked))}")
    return checked


def verify(data_only):
    mapped = certificate(ROOT.parent / "E030.json")
    text = (ROOT / "E030.lean").read_text(encoding="utf-8")
    start, end = "-- BEGIN E030 DATA\n", "-- END E030 DATA\n"
    require(text.count(start) == text.count(end) == 1 and start + mapped + end in text,
            "E030.lean 与冻结数据重建结果不符")
    report = {"E030_sha256": E030_SHA256, "groups": 29, "queries": 65, "exact_max": 30,
              "lean_status": "not_run"}
    if data_only:
        return report
    lean = shutil.which("lean")
    require(lean is not None, "未找到 Lean。仅核对数据可运行 python check.py --data-only")
    pin = (ROOT / "lean-toolchain").read_text(encoding="utf-8").strip()
    version = invoke(lean, "--version")
    require(pin.startswith("leanprover/lean4:v") and
            f"version {pin.split(':v')[-1]}," in version, f"请核对工具链 {pin} 与 {version}")
    checked = {}
    for file, targets in TARGETS.items():
        log = invoke(lean, "-DwarningAsError=true", file)
        checked[file] = {"sha256": digest(ROOT / file), "axioms": audit(log, targets)}
    report.update(lean_status="checked", toolchain=pin, compiler=version,
                  checker_sha256=digest(ROOT / "check.py"), files=checked)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-only", action="store_true", help="仅重建 E030 分组，不运行 Lean")
    args = parser.parse_args()
    try:
        print(json.dumps(verify(args.data_only), indent=2, ensure_ascii=False))
    except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as exc:
        print(f"未通过核验｜{exc}", file=sys.stderr)
        sys.exit(1)
