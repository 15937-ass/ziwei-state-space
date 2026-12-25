"""Read-only consistency check for a local copy of the chat handoff. No network."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BRANCH = "research/ziwei-autoresearch-pilot"
# Refresh only when deliberately revising CHAT.md or STRUCTURE.md. Ignore line endings at checkout.
PROMPT_SHA256 = "9200cc5d7897e855cb26b891c8e91cf9b70354e2db535f607a1b7922b08b0175"
STRUCTURE_SHA256 = "c57b084bdb032a9f56992d246c3f7bf427a8b949836bf01238152ca7856f712e"
EXPERIMENT = re.compile(r"E[0-9]{3,}(?![0-9])")


def check_lead(root, ids):
    lead = (root / "LEAD.md").read_text(encoding="utf-8")
    baseline = r"^审查基线 · (E[0-9]{3,}) · ([0-9a-f]{40})$"
    keys = re.findall(baseline, lead, re.M)
    links = re.findall(r"\[本次决策记录\]\((management/\d{4}-\d{2}-\d{2}_\d{4}\.md)\)", lead)
    if len(keys) != 1 or keys[0][0] not in ids or not lead.rstrip().endswith("**科研组长指南完。**"):
        raise ValueError("组长指南不完整或审查基线未指向已完成实验")
    if len(links) != 1:
        raise ValueError("组长指南须链接一份按北京时间命名的本次决策记录")
    record = (root / links[0]).read_text(encoding="utf-8")
    if re.findall(baseline, record, re.M) != keys or not record.rstrip().endswith("**管理记录完。**"):
        raise ValueError("管理记录缺段或审查基线与组长指南不同")
    if not (root / "CORRECTIONS.md").read_text(encoding="utf-8").strip():
        raise ValueError("更正索引缺失")


def check(root=ROOT, seen_last=None):
    plan = (root / "CHAT.md").read_text(encoding="utf-8")
    sections = re.findall(r"^## ([0-9]+)\s", plan, re.M)
    if sections != list("12345678") or not plan.rstrip().endswith(
        "**聊天版 1.7 完｜第 1 至 8 节齐全。**"
    ):
        raise ValueError("提示词缺段、末行不全或版本变化，请重新核对全文")
    if hashlib.sha256(plan.rstrip().encode("utf-8")).hexdigest() != PROMPT_SHA256:
        raise ValueError("提示词正文与本版记录不一致，请对照远端版本")
    structure = (root / "STRUCTURE.md").read_text(encoding="utf-8")
    if not structure.rstrip().endswith("**结构版 1.1 完｜四节齐全。**") or (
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
    # A review may precede the latest completed experiment.
    check_lead(root, ids)
    todo = state["next"].strip()
    proposed = EXPERIMENT.match(todo)
    if not todo or (proposed and proposed.group() in ids):
        raise ValueError("下一步为空或开头编号已经完成，请核对是否为回放")
    if not re.match(r"^E[0-9]{3,}\s+S(?:10|[1-9])\s+\S", todo):
        raise ValueError("下一题用空格分隔新编号、单一主步骤 S1 至 S10、任务正文。跨阶段依赖写在正文")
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


def handoff_draft(last, report, todo, root=ROOT, number=None):
    """Use the checked prompt itself so the two startup texts cannot diverge."""
    plan = (root / "CHAT.md").read_text(encoding="utf-8")
    blocks = re.findall(r"^```text\n(继续紫微斗数研究 #983。[^\n]+)\n", plan, re.M)
    if len(blocks) != 2 or blocks[0] != blocks[1]:
        raise ValueError("启动语与交接词不一致，请核对第 1、8 节")
    return "\n".join((
        "建议新开对话｜本地草稿，补齐上窗实情后整块发送，块外另附接续行。",
        "```text",
        blocks[0],
        f"本窗第 {number or '未知'} 轮。上窗本地线索为 {last} · {report}。待核对的工作包为 {todo}",
        "待补核：交接原因、远端提交及证据链接、分母、假设和权限、命令与结果、未验项、旧窗任务及管理互斥、未提交内容和恢复方法。",
        "先核实旧窗已停、可独占，核对最新远端和新增提交。已完成的题不重做，未完成的包从首个未过项继续。"
        "若记录矛盾先核实，无法还原方案则暂停相关写入并提醒我。",
        "```",
    ))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seen-last", help="可选。上次核实的末项，用于识别版本差异")
    parser.add_argument("--round", type=int, help="本普通实验窗的实质研究轮次，第 3 轮及已超限时附交接草稿")
    parser.add_argument("--pressure", action="store_true", help="本窗出现长轮、上下文或工具压力、超时风险，第 2 轮即交接")
    parser.add_argument("--handoff", action="store_true", help="提前交接或轮次不明时附交接草稿")
    args = parser.parse_args()
    if args.round is not None and args.round < 1:
        parser.error("--round 从 1 开始")
    try:
        last, report, todo = check(seen_last=args.seen_last)
        if args.pressure and args.round is None and not args.handoff:
            parser.error("压力交接请给出实际 --round，轮数未知用 --handoff")
        show = args.handoff or (args.round is not None and (
            args.round >= 3 or (args.round == 2 and args.pressure)
        ))
        # Check both startup blocks even when no handoff is due.
        draft = handoff_draft(last, report, todo, number=args.round)
    except (OSError, KeyError, TypeError, ValueError, AttributeError) as exc:
        raise SystemExit(f"需要复核｜{exc}") from None
    print(f"本地文件结构一致｜聊天版 1.7 · 结构版 1.1｜{last}｜{report}\n下一步｜{todo}")
    print("还须人工或通过仓库工具核实远端提交、具体结果和结论边界。")
    if show:
        print(draft)
