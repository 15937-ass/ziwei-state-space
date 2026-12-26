# E183 验收补正｜原生门未过，不登记新实验

输入 H：`ebc30780307bdd710e2d5f7ad496be0c1edca10e`。管理基线 E182，18:20 决策甲。E183 原档保留；本补正不是 E184，也不提升 S6/S7/S8。

## 首错与处理
- 原 run_e183.mjs 静态导入 E182 未导出的 states；旧模块只有 buildFixture、experiment、pack 三个函数导出。保留旧模块原样，新审计适配器调用公开 experiment 的 current/historical 输出，限定图八冻结全池和 Y1980/Y1981 两时点。V8 内存中开放旧私有 states 作对照，两个时点各六个完整对象 12/12 相等。该适配器只供审计弱对照，不能用历史全池作为合法当期证据。
- 旧 E183 新入口实际接收 E175 冻结主组与控制组的原 77 个评分字段，76/77，首错 wrong Y role / Y1980：标签仍庚申而根、干、支、周期内部自洽为辛酉，误判 F，应 U。增加图八 Y1980=56 / Y1981=57 的显式约束，非通用历法算法；错误年份不撤掉已独立核准的原局+大限依据，年度判断不得放行。修后 77/77；逐字段见 E183_acceptance.json。
- 新入口原来在原局锚缺失或冲突时仍给限/年/双 T/T/T。新入口增加原局锚依赖，四组 base、missing、conflict、restore 分别修为 TTT/UUU/CCC/TTT。冲突与缺失不混淆，不使用旧评测输出作为求解输入。
- 新 runner 接入 77 字段与四组控制断言及冻结补充结果检查；原 E183 历史结果、旧评测、旧模块及共同入口不改。新增公开 eval175 仅用于相同评测输入的直接调用。

## 实际执行（均为 V8 源码适配）
实际读取固定 H 的源码与 JSON，import/export 适配后运行真实 core 函数，比较完整输出的规范化 JSON；不是原生 Node 模块链接或 CLI。
- E175 旧 312/312，原 77 字段基线 41/47/77，fixture、main/cost、controls、summary 全等。
- E183 核心 120/120，原 22 种键序、21 前缀六句 126/126、两时点 12/12 保持。旧 E182 私有参考仅为审计开放。核心 summary、first、前120断言、三份 runs 合计 6/6 原档一致（分离旧 E175 附加字段）；另独立核 7 个依赖文件 blob 与 import 关系。原报告的124项含4项旧入口对照，不能冒充新入口77项。
- E178 实际核心 6712/6712，冻结输出15/15（含12片）；E179 实际核心 23172/23172，冻结输出15/15（含12片）；E180 实际核心1023/1023，冻结输出4/4（含2片）。E178–180保持旧版本而非把新入口注入旧评测。
- V8 首次动态适配的注入变量名 deps 与模块内部同名冲突，改为 __loaded_imports 后复跑；一次批量读取超过调用上限，分批重算后逐片对照。两者均非仓库代码失败。

## 原生验收阻塞与恢复
当前独立容器 Node v22.16.0，git ls-remote 失败（GitHub 域名解析），未取得完整仓库副本；连接器可读写文本，不等于原生运行环境可取仓库。未运行原生 CLI、CI、Lean。故**E183 原生门仍未通过，暂停 E184**。用能够读完整仓库的原生环境，固定补正提交，在 research/autoresearch 下执行：
```sh
node s9/run.mjs --same-time-replay-e183 --check
node s9/run.mjs --scope-luma-e178 --check
node s9/run.mjs --stop-luma-e179 --check
node s9/run.mjs --dependency-update-e180 --check
```
记录 Node 版本、精确提交、各命令退出状态及真实 stdout；如失败沿 E183 原号修，不修改历史评测。四项全通过且复核管理互斥才接唯一预定 E184 乙。不凭静态接口或 V8 对照越门。

新资料独立语义样本0，事件及净效应U。仅工程修复，未引入新文本许可、现实预测、训练或正式知识。原 CORR-001、E114、E128、#981、E062、S6/S7/S8 及全部 Human Gate 保持。 


## 二次续查断点｜原生门仍未运行

固定核对提交：`0e67a304418462c85545cfc822ff9a4c5dfd8097`；分支头未变化，父提交和此前补正保持不变。管理互斥按本轮 PI / 调度端确认已解除；本轮未启动其他任务。

### 原生环境尝试
- 本地工具链：Node `v22.16.0`、Git `2.47.3`。
- 唯一一次 `git ls-remote https://github.com/15937-ass/ziwei-state-space.git refs/heads/research/ziwei-autoresearch-pilot` 失败：`Could not resolve host: github.com`（退出 128）。
- 随后改用授权 GitHub 连接器成功读取固定提交的 Git tree：tree `7fccad54868ebdbd8da87f63aaece96fba7a436a`，2971 个条目，非截断。按四条入口的静态 import 与文件读取依赖，识别出 66 个原生模块、真实输入及冻结对照文件，总计 4,676,212 bytes。
- 连接器 `fetch_file` 仅返回模型侧文本内容和 Git blob SHA；没有返回本地文件路径或可供容器挂载的文件引用。Files materialize 只接受当前对话/项目/Library 文件引用，不能接收 GitHub fetch 文本。当前容器无 GitHub DNS/网络，也没有可把连接器响应直接写入容器的工具。因此无法在本地临时目录原样落地 66 个文件并逐一核对 Git blob SHA。没有构造不完整副本，也没有把模型侧文本、V8 适配或摘要哈希冒充原生执行。
- 未运行以下任何一条命令；原生门仍为 BLOCKED：
```sh
node s9/run.mjs --same-time-replay-e183 --check
node s9/run.mjs --scope-luma-e178 --check
node s9/run.mjs --stop-luma-e179 --check
node s9/run.mjs --dependency-update-e180 --check
```

### 断点与恢复条件
当前没有新实验号、没有新科学结果、没有未提交草稿。E183 的 V8 补正结果仍仅是适配环境结果；E183 原生门未通过。保持 `state.last=E183`、`completed=E001…E183`、唯一 `next=E184 S9 乙`，但 E184 不得启动。恢复时须提供可实际写入临时目录的完整固定提交源码副本（或恢复 GitHub DNS/网络），先逐文件核 blob SHA，再运行上述四条命令并记录退出码和原始 stdout。任何失败均沿 E183 修复，不占新号；四条全过后再依 LEAD 乙接续。

本次仅为工程环境断点记录。S6、S7、S8、CORR-001、E114、E128、#981、E062 及全部 Human Gate 均不变。
