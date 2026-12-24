# S9 共享开发入口（E131 冻结版本）

从 research/autoresearch/ 运行：
```sh
node s9/run.mjs --check
node s9/run.mjs --emit
```
使用冻结 E120–122/124 fixtures 及旧结果；完整轨迹为 E131_working.json（文件名源于检查点，现冻结），摘要为 ../E131.json。检查器读取旧结果仅用于回放评分。核心与适配器不读取文件，不依赖旧结果，使用 node 内置模块即可运行入口。E131 的源模块 blob、Node复跑记录见摘要。

调用示例：
```js
import { solve } from './s9/core.mjs';
import { openTopic } from './s9/adapters.mjs';
import fs from 'node:fs';
const f = JSON.parse(fs.readFileSync('E122_fixture.json','utf8'));
const o = openTopic('finance', f.cases[0], 'single_auspicious', f, 'finance', {legacyClosure:false});
const result = solve({...o.config, targets:f.targets.all, budget:8}, o.ask);
console.log(result.history.at(-1).claims, result.stop, result.unresolvedPaths);
```
openTopic 为历史匿名局部例的适配器，config 只含可见初态、规则、可查动作、派生规则；ask 持有尚未公开的原始行，按调用返回对应证据。不要将 raw、完整 fixture、旧评分或计划传入选查函数。plan 仅用于冻结历史动作回放。inspect 支持显式闭合、位置关系及原始矛盾的保留；未有闭合且无明确反证不能视为假。C 与独立T可并存，主张支持时仍输出冲突来源；not_applicable表示当前目录没有对应规则。unsupported只意谓当前目录路径未支持。默认 legacyClosure=true 仅为复现历史，开放应用显式 false；不能将历史闭合当作实际盘面完备性。这里的程序不作真实预测，不是正式产品接口。E132 乙新增证据撤销/恢复时保留冻结结果，必要改动另存版本与回归。

## E132 证据生命周期（乙）

统一入口保留甲的 `node s9/run.mjs --check`，新增 `node s9/run.mjs --lifecycle --check`（等价 `node s9/run_lifecycle.mjs --check`）；完整结果 `../E132.json`，人工合同 `../E132_fixture.json`，实际运行与哈希 `../E132_validation.json`。旧甲模块未改。应用时从 `lifecycle.mjs` 导入 `rowEntry`、`closureEntry`、`createLedger`、`applyEvent`、`evaluateLedger`、`buildConfig`，以可见位置、规则和读法建配置，逐条传入已观察证据事件。`add` 接 records，`invalidate` 与 `restore` 接 ids；失效记录重发不复活。查询和评分用例的名称、未揭示证据及人工预期不进入核心。闭合为显式范围合同，须提供真实依赖，不得因单个星位推知完备。冲突保留，未知不当否，根是相关证据集合而非最小充分证明。乙验收只表示局部工程修订通过，未有独立命理验证。

## E133 观察策略（丙）

`node s9/run.mjs --strategy --check`（等价 `node s9/run_strategy.mjs --check`）运行同开局分叉、全部固定排列和事后分层上界；结果 `../E133.json`、验证 `../E133_validation.json`。E128复合性质给定，不用此入口自动分类星位。官禄财帛16个单例起点排除；唯一合格组为9探针。候选确实改道但两查仍15/19，事后上界同为15/19，丙裁决停止排序。丁使用固定相关检查。甲、乙冻结模块与旧结果未改。三条统一入口均实际运行通过。
