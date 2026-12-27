import fs from "node:fs";
import assert from "node:assert/strict";
import {representationKey,evaluateSample} from "./e185_representation.mjs";
const read=name=>JSON.parse(fs.readFileSync(new URL("../"+name,import.meta.url),"utf8"));
const fixture=read("E185_fixture.json"),audit=read("E185_audit.json"),expected=read("E185_runs.json");
const modes=["star","role","star_role","full"];
const actual=fixture.samples.map(sample=>({id:sample.id,fold:sample.fold,variant:sample.variant,featureGroups:Object.fromEntries(modes.map(m=>[m,representationKey(sample.observation,m)])),directStates:evaluateSample(sample,audit.caseRules[sample.fold]),profile:audit.profiles[sample.id]}));
assert.deepEqual(actual,expected.samples);
console.log(JSON.stringify({experiment:"E185",samples:actual.length,passed:true}));
