# E131 工作包甲 · 共享推理核心第一轮整合（未验收）

输入 afe1f822fe23c9d1e1ef7eb996312b8a3804e0c7；组长1704管理记录，CHAT1.5，STRUCTURE1.1。保留原E120–124不改。目标：在同一个核心中从原始行、范围完整性、查询返回到路径及停止；旧输出只进入回归评分，另跑不带历史动作的8组自主固定选查。四个公开原例、每例两读法，非独立监督。来源页沿用E120–124和组长1704核对，本次未重新目读原页。

## 产物及运行
[s9/core.mjs](core.mjs) 负责行标准化、四正、三值/冲突、路径合取、主张及预算；[adapters](adapters.mjs) 只负责主题谓词及查询返回，[regression](regression.mjs) 单独读取旧历史评分；[run](run.mjs) 入口 `node s9/run.mjs --check`。本轮实际在JS运行时调用同一组函数，模块文本由实际函数序列化生成，尚未在Node CLI运行导入入口。旧查询动作只在回放驱动中使用。旧原局负项的闭合范围作为历史回归显式合同，不声称局部转录天然完备；开放输入必须撤去相应闭合。部分配对全八星落点可另作完备见证，不按中心猜闭合。

回归统计：{"stage120":{"snapshots":16,"match":112,"total":112,"diffs":0},"replay121":{"snapshots":163,"match":846,"total":846,"diffs":0},"replay122":{"snapshots":179,"match":1286,"total":1286,"diffs":0}}。反例/约束 17/18；原E124同层关系 14/14。修前错误为直接执行旧函数相关表达式（不是完整旧脚本重跑）：E121 center==0 代替闭合，E122 无行即F，E124 错期按查询名特殊处理。修后实际从扰动原始行求值。重复实际进入 normalize，逆序及反证保留。所有逐项差异、完整轨迹在 [工作结果](E131_working.json)。

## 裁决及断点
本轮尚有 0 项旧轨迹未解释差异、1 项反例失败、0 项时间关系失败。首错 {"id":"raw_conflict_career","before":"T","after":"T","evidence":[{"name":"三台","site":1,"source":"career","layer":"N","period":"N","value":"T"},{"name":"八座","site":1,"source":"career","layer":"N","period":"N","value":"T"},{"name":"台辅","site":2,"source":"career","layer":"N","period":"N","value":"T"},{"name":"天官","site":9,"source":"career","layer":"N","period":"N","value":"T"},{"name":"天福","site":2,"source":"career","layer":"N","period":"N","value":"T"},{"name":"天贵","site":6,"source":"career","layer":"N","period":"N","value":"T"},{"name":"封诰","site":10,"source":"career","layer":"N","period":"N","value":"T"},{"name":"恩光","site":8,"source":"career","layer":"N","period":"N","value":"T"},{"name":"三台","site":1,"source":"contradictory-reading","layer":"N","period":"N","value":"F"}],"pass":false}。先修该项再整组复跑。 不登记E131完成；不转乙、不改旧答案。策略暂用固定合法相关检查，不宣称优于自适应。保留CORR-001、E114、#981、E128疑义、独立S6/S7/S8与全部Human Gate。
