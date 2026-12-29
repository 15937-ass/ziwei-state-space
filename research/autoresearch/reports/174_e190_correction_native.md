# E190 庚原号补正 · 原生冻结回放及只读门（未过门）

输入 e10f2df018821abf70ccfa776a5cacfdab372ff0；管理基线 695689b27e3ac9c54b15f3ca3ffa262a55f53461。普通新窗第1实质轮。互斥依据为PI转述Dot北京时间12:36确认旧窗与管理结束，本窗不独立查看客户端；写前复核头，非强制租约。原典判断沿用阶段1–4与组长，不重新校勘。未启动E187/E191，不增加实验号。

**实验卡。** 只区分“旧归档内容不能原生重放”与“原运行时可重放但检查有写入缺陷”，固定旧夹具11行、管理第三节55例、原旧归档三份；不使用旧错误坐标作语义正例。阶段4独立云端结果按来源分列。首个工程门为可验证的真正只读执行；不重复V8检查，不引入缓存。独立语义组0，图格事实0。

## 本窗真实原生证据

容器 Node v22.16.0、Linux x64、Git 2.47.3；git ls-remote DNS失败128。经授权连接器固定H，转移旧module、runner、fixture至隔离临时目录，逐件 git hash-object 与远端匹配；夹具末尾无换行。两条 node --check exit0。直接 node s9/run_e190.mjs exit0，45/45机械回归，三份生成档的 Git blob 与H归档完全一致（3/3），表明原运行时可逐字复现。该进程PID未采集，不补造。两次独立直接旧入口 --check PID620/631，exit0，stdout SHA256 42d25be1f537bb3905bee9d0c4c9d89628c634b93d819d40abf0233779c01cb4，stderr空。注意不是共同入口，旧runner自报命令数组不是实际执行记录。

旧入口反控：在隔离副本三档mtime置1秒，--check exit0，三档内容哈希完全不变但mtime全部改变；移除first再跑exit0且补写，损坏runs则exit1且未覆盖。原生 node --permission --allow-fs-read='*' s9/run_e190.mjs --check exit1，ERR_ACCESS_DENIED/FileSystemWrite，run_e190.mjs:22:38。此为真实同字节写入负控，保留旧源码和旧归档不修写。禁止把文件哈希不变直接等同于未写入。

按管理记录第三节在隔离复制的旧module末尾追加导出updater,cold,position，不改函数体。独立活动ID判据固定旧11行；实际node --check old55.mjs及node old55.mjs exit0。55例增量27错（来源期9/11、恢复9/11、ID9/11、删除0/11、反序0/11），冷建0错；前三类首错均P-LIANZHEN-SI且dirty为空。冲突位置反序9/10。只证明旧机械活动ID与缓存缺陷，不证明旧内容正确。实际进程摘要、输出SHA、每组11行错误掩码与dirty轨迹见 [E190_correction_native_evidence.json](../E190_correction_native_evidence.json)。

复跑旧55：在可丢弃的隔离副本保存上述三输入，生成并核对三冻结档blob；将 [E190_replay_old55_native.mjs](../E190_replay_old55_native.mjs) 复制为根目录old55.mjs；cp s9/e190_temporal.mjs s9/e190_temporal_exports.mjs；向复制件追加 LF + export {updater,cold,position}; + LF；node --check old55.mjs；node old55.mjs。旧入口 --check 会写，只在隔离副本运行。脚本原生stdout SHA256 2144ffb4944bab5779ed38bef148e9b63238f19b5cbcb7bf68cc16586975b0d8。

## Dot 独立云端执行（非本窗执行）

PI交接提供固定H逐blob的15个依赖文件；Node v24.24.0、13/13语法检查、直接阶段4及共同入口两个独立进程exit0，91/91与649/649，三次stdout与归档同SHA256 471df4013bf054bd38693aa267efb7a500ca592738cdf2ce7ce60a20f74f52f3。缺档exit1且无补写、损坏exit1且未覆盖，15文件前后哈希无变化。另8个checker依赖逐blob验，未修改check_chat.py --seen-last E190 exit0；旧55原生27/55与0/55。未取得Dot原始进程日志、PID或stderr摘要，不冒充本窗执行。

本窗在连接器读取阶段4完整归档，独立计算UTF-8 SHA256（614891字节）与Dot所报完全一致，blob 0889008a649552c395222d9aed960dea6f6d9097；JSON核91/91、649/649、17合成场景、六类规则、活动/支持7/6和6/5。共同入口正确优先分派stage4；直接runner只读E047/归档、stdout输出，缺档/不等会抛错；13个实际mjs依赖的导入及写入标识文本检查未见阶段4写文件路径。此为文本和归档核验，不冒称本窗原生运行stage4或checker。旧同字节写入反例说明Dot哈希比较不能单独证明未写入。

## 唯一剩余门

在固定逐blob阶段4副本运行 node --permission --allow-fs-read='*' s9/run.mjs --year-reason-transition-e190-stage4 --check（不授予文件写权限）；exit0且stdout SHA256须等于归档，记录实际stderr摘要、环境、退出及SHA；如果拒绝写入或其它差异，沿E190修复并保留首错。使用Node权限机制是本窗对组长“意外写入必失败”的最小实现选择，不改正式权限、不改旧runner、不另起题。Dot原生正常/缺档/损坏与本窗旧55不重跑。最终终态用未修改check_chat.py检查，写后回读。此次只保存实际旧原生证据、外部证据及剩余断点；未证明阶段4无意外写入，未结题。completed/last/latest_report及其他字段保持，next仍E190原号。S6/S7/S8、CORR-001、Human Gate不动。无独立专家或现实效度。
