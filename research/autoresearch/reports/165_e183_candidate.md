# E183 原号补正｜隔离候选实现与适配实测

状态：**ISOLATED_CANDIDATE_PASS · NATIVE_ACCEPTANCE_PENDING**

基线提交：`173610676fde2595677bd2e52a729930ad58f432`  
分支：`research/ziwei-autoresearch-pilot`  
候选：`s9/candidates/e183/same_time_replay_e183_candidate.mjs`  
实测入口：`s9/candidates/e183/run_controls.mjs`  
适配结果：`s9/candidates/e183/adapter_result.json`  
本报告不新建实验编号，不改现用入口，不放行 E184。

## 1. 输入冻结

候选以 18:20 管理提交 H 为输入。四份甲包起始文件及用于冻结回归的两份评分文件，均按 H 的 Git blob 读取：

| 文件 | Blob |
|---|---|
| `s9/same_time_replay_e183.mjs` | `21150c1f2d6f8912df0a3d259d6beea0765b4d9d` |
| `E175_fixture.json` | `3a7d5ad68d3d4b2ca8b69341203c2125769f873d` |
| `E180_runs_0.json` | `23f1fb924d685d235f73f62a19c046ff64f17ae6` |
| `E182_fixture.json` | `32316a730f348d83fc6f86af3086eb28aa5619aa` |
| `E175_runs.json` | `ee8526b0c4ab1932f5cf5872b140faad32cd0c8e` |
| `E175_controls.json` | `84f2c93ce2b855484225ed668c0d47cc17e0fb2e` |

候选复制原模块到独立目录，未覆盖原模块、原实验输出、E175/E180/E182 冻结文件或 CLI 路由。候选 runner 只导入独立候选、原始 E175 evaluator（用于修前对照）和上述冻结 JSON。

## 2. 候选实现

### 2.1 同一物理锚保留全部来源回执

- 物理签名只包含 chart/layer/period/root/stem/cycle/branch；来源不参与物理身份分组。
- 每组保留全部合格来源回执，完全相同回执去重；不同来源不互相覆盖。
- 输出组及回执按规范键排序，仅用于稳定表示，不选唯一来源、不改变真实释放先后。
- 目标绑定独立检查目标的物理身份与 source 是否同时出现在合格回执集合。只剩他源时，物理锚仍可为 T，但原目标绑定为 false。
- `afterD` 判断只依赖 N、D 及自身事实；不因年度 target 回执缺失而丢掉独立限句。流年判断仍必须绑定对应年度目标回执。

### 2.2 图八原局资格

图八专例固定身份为 `N8 / root 11 / stem 戊`，仅作用于 `figure8`：
- 缺失或来源空白：U。
- 形式完整但根或干与图八冻结身份冲突：C。
- 正确身份可由多个不同来源回执共同支持；恢复后回到 T。
- 不将图八常数推广为其他命例的通用安星规则。

### 2.3 单问与六句统一观察权限

- 图八语义 claim 显式要求 N8 锚及该 claim 自己依赖的 D/Y 锚，不再先验强制要求当前流年锚。
- 仅几何结构项可独立保留为 `STRUCTURE_ONLY`，不升格为语义判断。
- 五项原观察（原局天马、甲寅限禄、庚申流禄、庚申流马、原局禄存）在单问、六句和 E175 入口均要求观察级证据。改成 derived 后统一为 U。
- 辛酉年流禄仍允许按已核表推为 derived，不因统一权限而被误删。

来源资格在本候选中沿用现有数据契约：字段完整且 source 非空即作为来源回执身份。此处没有新增来源权威白名单，也不声称来源字符串本身证明了外部真实性。

## 3. V8 适配实测

运行环境为本次工具提供的 V8 JavaScript isolate（`functions.exec`），不是 Node 原生运行。候选模块和 runner 主体均在该环境实际编译、调用并执行。没有伪造 Node 命令通过。

<badge color="success">38 / 38 项控制通过</badge>

| 控制组 | 实测结果 |
|---|---:|
| 不同非空来源排列 | 54 / 54，零顺序差异 |
| 完全相同副本排列 | 54 / 54，零顺序差异 |
| 空白来源副本排列 | 54 / 54，零顺序差异 |
| 三组合计 | 162 / 162 |
| 修前原 evaluator 失败复现 | 27 / 54 |
| 候选独立扫描器差异 | 0 |
| 目标来源冒认 | 0 |
| 原局资格场景 | 7 / 7 |
| 五项观察权限干预 | 5 / 5，均由 T 降为 U |
| 缺证与恢复 | 5 / 5，U 后恢复 T |
| 辛酉年禄合法表推保留 | T |
| E175 冻结字段 | 77 / 77 |
| E175 键序 | 22 / 22 |
| E180 六句冻结回归 | 126 / 126 |
| E180 行序控制 | 21 / 21 |
| E180 未释放行控制 | 21 / 21 |
| E182 历史／当前两视图 | 2 / 2 |

补充控制还核验：只留同值他源时 targetOK=false，而独立限句仍可 T、年句为 U；缺少年度锚不抹掉 N+D 限句；错年锚被拒；N 错根、错干均为 C；N 缺失或失源时语义项 U，而结构项仍保持结构身份。

修前 27/54 是在相同 E175 三段 prefix、固定 target 与事实、仅改变锚列表排列的对照。162 个排列只用于集合顺序不变性测试，不扰乱真实释放时间。

## 4. 未完成的最终门禁

本轮没有本地完整 Git checkout。可见 Node 为 v22.16.0；本轮实测是 V8 适配，不是 Node v24.24.0 原生验收。以下均**未运行**：

```sh
node research/autoresearch/s9/candidates/e183/run_controls.mjs
node s9/run.mjs --same-time-replay-e183 --check
node s9/run.mjs --scope-luma-e178 --check
node s9/run.mjs --stop-luma-e179 --check
node s9/run.mjs --dependency-update-e180 --check
```

因此候选尚未替换现用模块，E183 甲未结题，E184 继续禁止启动。下一执行窗从已提交候选开始，先在原生 Node 环境运行新控制，再执行四条冻结 CLI 回归；失败沿 E183 原号修复，不重做本轮适配控制，不重查已定位的静态原因或重复 DNS 排障。

## 5. 状态纪律

`state.last` 仍为 E183，`completed` 仍连续 183 项，`latest_report` 不变，`next` 不变。仅在 continuation 追加候选提交与原生待验收状态。本提交是隔离候选与可复跑测试的中间成果，不是正式结题或知识晋升。
