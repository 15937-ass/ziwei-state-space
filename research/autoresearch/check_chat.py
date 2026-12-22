"""Read-only consistency check for a local copy of the chat handoff. No network."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BRANCH = "research/ziwei-autoresearch-pilot"
# Refresh only when deliberately revising CHAT.md or STRUCTURE.md. Ignore line endings at checkout.
PROMPT_SHA256 = "986cf4b9b011fbbe6d5c23abb2742182132e3d4903a81e340eb3ad38ca79146a"
STRUCTURE_SHA256 = "3f75b9a64030665222f84d56fd209ee93f8018d17baf4cd419edd05045525788"
EXPERIMENT = re.compile(r"E[0-9]{3,}(?![0-9])")


def check(root=ROOT, seen_last=None):
    plan = (root / "CHAT.md").read_text(encoding="utf-8")
    sections = re.findall(r"^## ([0-9]+)\s", plan, re.M)
    if sections != list("12345678") or not plan.rstrip().endswith(
        "**聊天版 1.2 完｜第 1 至 8 节齐全。**"
    ):
        raise ValueError("提示词缺段、末行不全或版本变化，请重新核对全文")
    if hashlib.sha256(plan.rstrip().encode("utf-8")).hexdigest() != PROMPT_SHA256:
        raise ValueError("提示词正文与本版记录不一致，请对照远端版本")
    structure = (root / "STRUCTURE.md").read_text(encoding="utf-8")
    if not structure.rstrip().endswith("**结构版 1.0 完｜四节齐全。**") or (
        hashlib.sha256(structure.rstrip().encode("utf-8")).hexdigest() != STRUCTURE_SHA256
    ):
        raise ValueError("结构研究方案缺段或版本变化，请核对 STRUCTURE.md 全文")
    state = json.loads((root / "state.json").read_text(encoding="utf-8"))
    if state["branch"] != BRANCH or state["issue"] != 983:
        raise ValueError("分支或课题与 #983 不符")
    ids = state["completed"]
    if not isinstance(ids, list) or not ids or not all(EXPERIMENT.fullmatch(i) for i in ids):
        raise ValueError("已完成实验清单格式异常")
    last = state["last"]
    if len(set(ids)) != len(ids) or last != ids[-1]:
        raise ValueError("实验编号重复或 last 与清单末项不符")
    todo = state["next"].strip()
    proposed = EXPERIMENT.match(todo)
    if not todo or (proposed and proposed.group() in ids):
        raise ValueError("下一步为空或开头编号已经完成，请核对是否为回放")
    if not re.match(r"^E[0-9]{3,}\s+S(?:10|[1-9])\s+\S", todo):
        raise ValueError("下一题需写明未使用的实验号、S1 至 S10 步骤与任务")
    report_path = (root / state["latest_report"]).resolve()
    folder = root.resolve() / "reports"
    if not report_path.is_relative_to(folder) or report_path.suffix != ".md":
        raise ValueError("最新报告路径异常")
    report = report_path.read_text(encoding="utf-8")
    # Accept headers like E027, E021—026, E028–E030 and individual subheadings.
    headings = re.findall(r"^#{1,6}\s+(.+)$", report, re.M)
    titles = "\n".join(headings)
    expanded = re.sub(r"(E[0-9]+)\s*[-–—~至]\s*([0-9]{3,})", r"\1 E\2", titles)
    if last not in EXPERIMENT.findall(expanded):
        raise ValueError(f"标题未指明末项 {last}，请核对报告范围或标题格式")
    if not any(line.strip() and not line.startswith("#") for line in report.splitlines()):
        raise ValueError("最新报告缺少正文")
    if seen_last and seen_last != last:
        raise ValueError(f"上窗记录 {seen_last} 与本地 {last} 不同，请查远端有无新提交")
    return last, state["latest_report"], todo


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seen-last", help="可选。上次核实的末项，用于识别版本差异")
    args = parser.parse_args()
    try:
        last, report, todo = check(seen_last=args.seen_last)
    except (OSError, KeyError, TypeError, ValueError, AttributeError) as exc:
        raise SystemExit(f"需要复核｜{exc}") from None
    print(f"本地文件结构一致｜聊天版 1.2 · 结构版 1.0｜{last}｜{report}\n下一步｜{todo}")
    print("还须人工或通过仓库工具核实远端提交、具体结果和结论边界。")
