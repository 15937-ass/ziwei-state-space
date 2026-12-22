# E062 结构题协议（开发基准，不是密封盲测）

运行 `node e062.mjs --questions development` 或 `node e062.mjs --questions holdout` 导出公开题。仅向被测模型提供单题对象；不可提供源码、结果、组号、答案、文件路径或生成器。答卷为以题ID为键的JSON对象，运行 `node e062.mjs --grade answers.json holdout` 得逐题分项成绩。直接/解释答卷示意（值仅示例，非题目答案）：{"Qxxxx":{"status":"ambiguous","values":["子","丑"],"candidate_count":24,"source_ids":["s1"]}}；选择题使用{"Qxxxx":{"action":"STOP"}}或允许的查询名。值集合忽略顺序，不容重复。source_ids必须恰为非null可见事实的去重声明来源（不是最小证明或独立性）。完整状态值格式为四支以/分隔。冲突values=[]、candidate_count=0；未知多值不得随意选一。角色编号与坐标约定见公开题rules。选择题为一次查询的最坏目标值数，已有确定值、无预算或无严格改善时STOP。

build()在评测端生成cases；oracle(c)仅供评测端以隐藏真值回答一个合法动作，重复/超预算/未授权拒绝；不能向模型暴露cases或oracle内部对象，只通过序列化消息传入question、返回单条query/value/source；选择题计分与直接/解释题分开。当前CLI只评分选择动作和静态回答，未执行真实模型多轮工具交互；生产级隔离、调用预算与盲测封存须另做。公开的E062.json含答案，任何使用本仓库作为上下文的模型测试只能叫开发或回归。按半周组统计，不将模板派生题视作独立样本。复现 `node e062.mjs --check`。本轮函数实际执行，Node包装器未独立验证。
