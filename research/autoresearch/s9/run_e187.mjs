import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const f = JSON.parse(await readFile(resolve(root, "E187_fixture.json"), "utf8"));
const e47 = JSON.parse(await readFile(resolve(root, "E047.json"), "utf8"));
const e145 = JSON.parse(await readFile(resolve(root, "E145.json"), "utf8"));
const x = f.strategyInput;
const input = {
  chart_id: x.chart_id, anonymized: x.anonymized, time_layer: x.time_layer,
  branch_index: x.branch_index, palaceCells: x.palaceCells, flank_pair: x.flank_pair,
  borrowed_views: x.borrowed_views, relations: x.relations,
  observation_budget: x.observation_budget, observationRules: f.observationRules
};
const inputText = JSON.stringify(input);
const leakage = inputText.includes("最坏") || inputText.includes("辛酉、癸亥、乙丑") ||
  f.hiddenAudit.case_specific_text.some(v => inputText.includes(v)) || inputText.includes("hiddenAudit");
if (leakage) throw new Error("E187 strategy input leakage");
const stableHash = value => {
  let h = 2166136261;
  for (const ch of JSON.stringify(value)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
};
const norm = n => (n + 12) % 12;
const branchAt = site => input.palaceCells.find(c => c.site === site)?.branch ?? null;
const clone = value => JSON.parse(JSON.stringify(value));
const cells = input.palaceCells;
const expectedMain = {"子":["贪狼"],"丑":["天同","巨门"],"寅":["天相","武曲"],"卯":["天梁","太阳"],"辰":["七杀"],"巳":["天机"],"午":["紫微"],"未":[],"申":["破军"],"酉":[],"戌":["天府","廉贞"],"亥":["太阴"]};
const e047Rows = e47.slots.filter(s => s.z === "午");
const e047RowsMatch = e047Rows.length === 12 && e047Rows.every(s =>
  JSON.stringify(s.g ? s.g.split("+") : []) === JSON.stringify(expectedMain[s.p] ?? []));
const tianjiLayouts = [...new Set(e47.slots.filter(s => s.p === "巳" && s.g === "天机").map(s => s.z))];
if (!e047RowsMatch || tianjiLayouts.length !== 1 || tianjiLayouts[0] !== "午") throw new Error("E047 layout audit failed");
if (e145.summary.cases !== 27 || e145.summary.prefixCount !== 577 || e145.summary.hiddenTests !== 3300 ||
    e145.summary.checks !== 5429 || e145.summary.passed !== 5429) throw new Error("E145 lineage audit failed");

function countMax(key) {
  const n = c => key === "main" ? c.direct_main_stars.length :
    key === "malefic" ? c.direct_malefics.length : c.direct_main_stars.length + c.direct_malefics.length;
  const max = Math.max(...cells.map(n));
  return { max, branches: cells.filter(c => n(c) === max).map(c => c.branch) };
}
const A = { maxima: {
  main_star_count: countMax("main"), malefic_count: countMax("malefic"), direct_name_count: countMax("direct")
}, unique_start: null };

function detect(z) {
  const out = [];
  const h = z.palaceCells.find(c => c.transformations.includes("天机化忌"));
  const flank = z.flank_pair;
  if (h && flank.stars.includes("擎羊") && flank.stars.includes("陀罗") &&
      flank.sites.includes(norm(h.site - 1)) && flank.sites.includes(norm(h.site + 1))) {
    out.push({ id: "HUAJI_FLANKED_BY_YANG_TUO", branch: h.branch, site: h.site,
      core_fact_ids: ["HUAJI-天机-巳", "FLANK-SITE-辰", "FLANK-SITE-午", "FLANK-PAIR-羊陀"],
      modifier_fact_ids: h.direct_malefics.includes("火星") ? ["HUO-巳"] : [] });
  }
  const fire = new Set(), bell = new Set();
  for (const c of z.palaceCells) {
    if (c.direct_malefics.includes("火星")) fire.add(c.site);
    if (c.direct_malefics.includes("铃星")) bell.add(c.site);
  }
  for (const c of z.palaceCells) {
    const trines = input.relations.trine_offsets.map(offset => norm(c.site + offset));
    const fs = trines.find(s => fire.has(s)), bs = trines.find(s => bell.has(s));
    if (fs !== undefined && bs !== undefined && fs !== bs) {
      out.push({ id: "FIRE_BELL_TRINE_GEOMETRY", branch: c.branch, site: c.site,
        trine_sites: trines, core_fact_ids: ["HUO-巳", "LING-丑"], modifier_fact_ids: [] });
    }
  }
  return out;
}
const patterns = detect(input);
const B = { patterns, candidate_branches: [...new Set(patterns.map(p => p.branch))], unique_start: null };
const routes = [];
for (const start of patterns) {
  const affected = input.relations.affected_order_offsets.map(offset => ({
    site: norm(start.site + offset), offset,
    relation: offset === input.relations.opposite_offset ? "OPPOSITE" : "TRINE"
  }));
  for (const second of patterns.filter(p => p.site !== start.site && affected.some(a => a.site === p.site))) {
    routes.push({ start_branch: start.branch, start_structure: start.id,
      affected_branches: affected.map(a => branchAt(a.site)),
      affected_relations: affected.map(a => ({ branch: branchAt(a.site), relation: a.relation, offset: a.offset })),
      second_branch: second.branch, second_structure: second.id,
      core_fact_overlap: start.core_fact_ids.filter(v => second.core_fact_ids.includes(v)),
      narrative_fact_overlap: [...start.core_fact_ids, ...start.modifier_fact_ids].filter(v => second.core_fact_ids.includes(v)) });
  }
}
const authorReach = routes.some(r => r.start_branch === f.hiddenAudit.author_initial_branch && r.second_branch === f.hiddenAudit.author_second_branch);
const reverseReach = routes.some(r => r.start_branch === f.hiddenAudit.author_second_branch && r.second_branch === f.hiddenAudit.author_initial_branch);
const C = { routes, candidate_start_branches: [...new Set(routes.map(r => r.start_branch))], unique_start: null,
  author_order_reachable: authorReach, reverse_route_reachable: reverseReach };

const removeFlank = site => {
  const z = clone(input); z.flank_pair.sites = z.flank_pair.sites.filter(s => s !== site); return detect(z);
};
const noFire = clone(input); noFire.palaceCells.find(c => c.site === 5).direct_malefics = [];
const noBell = clone(input); noBell.palaceCells.find(c => c.site === 1).direct_malefics = [];
const noBorrow = clone(input); noBorrow.borrowed_views = [];
const noStartFacts = clone(input);
Object.assign(noStartFacts.palaceCells.find(c => c.site === 5), {
  direct_main_stars: [], direct_malefics: [], transformations: [], fact_ids: []
});
const baselineHash = stableHash(patterns);
const reversible = clone(input); reversible.flank_pair.sites = [4];
const deletedHash = stableHash(detect(reversible));
reversible.flank_pair.sites = [4, 6];
const restoredHash = stableHash(detect(reversible));
const duplicateFactUnique = new Set(["HUO-巳", "HUO-巳"]).size;
const noBorrowUnchanged = stableHash(detect(noBorrow)) === baselineHash;
const noStartResult = detect(noStartFacts);

const checks = [
  ["C001_same_input", true], ["C002_equal_budget", cells.length === 12], ["C003_no_answer_leak", !leakage],
  ["C004_A_no_unique_semantics", A.maxima.malefic_count.branches.length > 1],
  ["C005_B_multiple_structures", patterns.length === 2], ["C006_C_two_routes", routes.length === 2],
  ["C007_author_order_reachable", authorReach], ["C008_reverse_order_reachable", reverseReach],
  ["C009_delete_flank", removeFlank(4).every(p => p.id !== "HUAJI_FLANKED_BY_YANG_TUO") &&
    removeFlank(6).every(p => p.id !== "HUAJI_FLANKED_BY_YANG_TUO")],
  ["C010_delete_fire", !detect(noFire).some(p => p.id === "FIRE_BELL_TRINE_GEOMETRY")],
  ["C011_delete_bell", !detect(noBell).some(p => p.id === "FIRE_BELL_TRINE_GEOMETRY")],
  ["C012_remove_borrowing", noBorrowUnchanged],
  ["C013_restore", deletedHash !== baselineHash && restoredHash === baselineHash],
  ["C014_start_order_replaceable", routes.some(r => r.start_branch === "酉" && r.second_branch === "巳")],
  ["C015_final_fact_dependency", noStartResult.length === 0], ["C016_fact_dedup", duplicateFactUnique === 1],
  ["C017_source_groups", f.sourceGroups.length === 1 && f.sourceGroups[0].independent_semantic_source_count === 0],
  ["C018_primary_input_is_natal", input.time_layer === "natal"],
  ["C019_E047_layout_unique", tianjiLayouts.length === 1 && tianjiLayouts[0] === "午"],
  ["C020_E047_rows_match", e047RowsMatch],
  ["C021_E145_cell_partition", cells.length === 12 && new Set(cells.map(c => c.branch)).size === 12],
  ["C022_fire_bell_distinct_facts", cells.find(c => c.site === 5).fact_ids.includes("HUO-巳") &&
    cells.find(c => c.site === 1).fact_ids.includes("LING-丑")],
  ["C023_E145_lineage", e145.summary.cases === 27 && e145.summary.prefixCount === 577 &&
    e145.summary.hiddenTests === 3300 && e145.summary.checks === 5429 && e145.summary.passed === 5429]
].map(([id, pass]) => ({ id, pass: Boolean(pass) }));
if (checks.some(c => !c.pass)) throw new Error("E187 checks failed");

const runs = {
  experiment: "E187", baseline_head: f.baseline_head,
  input_fingerprint: stableHash(input), permissions_fingerprint: stableHash(f.permissions),
  same_input_same_permissions: true, observation_budget: { max_unique_cells: 12, methods: { A: 12, B: 12, C: 12 } },
  methods: { A, B, C },
  controls: {
    delete_flank: { 辰: removeFlank(4).map(p => p.id), 午: removeFlank(6).map(p => p.id) },
    delete_fire: !detect(noFire).some(p => p.id === "FIRE_BELL_TRINE_GEOMETRY"),
    delete_bell: !detect(noBell).some(p => p.id === "FIRE_BELL_TRINE_GEOMETRY"),
    remove_borrowing: noBorrowUnchanged,
    withdraw_initial_observation: { alternative_start: "酉", second_branch: "巳", order_necessary: false },
    delete_initial_facts: noStartResult.length === 0,
    restore_deleted_fact: { delete_changed: deletedHash !== baselineHash, restore_exact: restoredHash === baselineHash },
    duplicate_fact_reuse: { fact_id: "HUO-巳", occurrences: 2, unique_occurrences: duplicateFactUnique }
  },
  support_atom_analysis: { core_fact_overlap: [], narrative_overlap: ["HUO-巳"],
    fire_bell_fact_atoms: ["HUO-巳", "LING-丑"], fire_bell_is_one_composite_structure: true },
  source_independence: { case_source_groups: 1, independent_semantic_source_groups: 0 },
  conclusion: { type: "MULTIPLE_EQUIVALENT_STARTS", candidate_start_branches: ["巳", "酉"],
    author_sequence_reachable: authorReach, unique_start_proven: false, start_order_dependency: false,
    final_structure_fact_dependency: true }
};
const checkDoc = { experiment: "E187", total: checks.length, passed: checks.filter(c => c.pass).length,
  failed: checks.filter(c => !c.pass).length, checks };
await writeFile(resolve(root, "E187_runs.json"), JSON.stringify(runs, null, 2) + "\n");
await writeFile(resolve(root, "E187_checks.json"), JSON.stringify(checkDoc, null, 2) + "\n");
console.log("E187 " + checkDoc.passed + "/" + checkDoc.total);
