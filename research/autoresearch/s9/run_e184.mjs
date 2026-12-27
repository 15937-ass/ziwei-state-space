import fs from "node:fs";
import assert from "node:assert/strict";
import { retrieve } from "./e184_retrieval.mjs";
const read = name => JSON.parse(fs.readFileSync(new URL("../" + name, import.meta.url), "utf8"));
const fixture = read("E184_fixture.json");
const expectedRuns = read("E184_runs.json");
const runs = fixture.queries.map(q => ({
  query: q.key,
  sourceOnly: retrieve(q, "source_only", fixture.rules, fixture.groups),
  topicPeriod: retrieve(q, "topic_period", fixture.rules, fixture.groups),
  direct: retrieve(q, "direct", fixture.rules, fixture.groups)
}));
assert.deepEqual(runs, expectedRuns);
console.log(JSON.stringify({experiment:"E184",queries:runs.length,passed:true}));
