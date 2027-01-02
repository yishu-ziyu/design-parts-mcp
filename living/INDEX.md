# Design parts · Studio 组件库索引

本目录是 Studio 全部可复用上墙组件（223 件 / 210 个目录）的唯一真源。
命令 `design-parts search / get / source / build / open` 与 MCP 工具默认直接读取这里，无需同步副本。

货架页：[index.html](index.html)（由 `design-parts build` 生成，不手改）

## 发明

| 打开 | 看见什么 | 什么时候用 | 成熟度 |
|------|----------|------------|------|
| [drag-panel/index.html](drag-panel/index.html) | 从阅读标本提炼的原生拖动面板：独立源码、两段停靠、键盘操作与销毁接口 | 需要可安装、可改用的嵌入式面板时。HTTP 运行；本地分发预览，不是完整模态弹层 | 已验收 |
| [context-meter/index.html](context-meter/index.html) | AI 上下文用量仪：堆叠色条与 160 格彩色点阵实时切换，悬停局部高亮，点击压缩对话滚动数字并配纵缩回弹与音效 | AI 对话应用、Agent 工作台与上下文压缩入口 | 可参考 |
| [wake-slider/index.html](wake-slider/index.html) | 无柄尾波刻度滑块：36 根精密细条，悬停轻涟漪、拖动按实时速度在光标身后拉出指数衰减波浪尾迹 | 音量、强度、AI 参数与创意工具高频连续调节 | 可参考 |
| [huddle-room/index.html](huddle-room/index.html) | 即时连麦卡：点击加入连麦后原地弹簧滑入头像、亮起实时音波条，按钮切换为静音、回应气泡与离开，可切底栏胶囊形态 | 协作文档随时开麦讨论、AI 语音迷你悬浮卡片 | 可参考 |
| [tool-approval/index.html](tool-approval/index.html) | 工具审批确认卡：展示工具名、只读/修改/高危分级与折叠参数，支持拒绝、仅本次允许与允许三态决策及回执 | Agent 调用外部工具、改文件或执行命令前的权限确认 | 可参考 |
| [diff-preview/index.html](diff-preview/index.html) | 改动对比预览：解析 unified diff 补丁，展示文件名与增删行数，支持统一/并排切换与逐块接受或拒绝 | AI 编程助手修改代码前的逐块补丁预览与取舍 | 可参考 |
| [checkpoint-rollback/index.html](checkpoint-rollback/index.html) | 会话检查点回退：对话时间线中的节点分割条，亮明受影响文件与消息数，原地二次确认并支持撤销回退 | 多轮 AI 对话与代码改写中的存档点回退 | 可参考 |
| [plan-checklist/index.html](plan-checklist/index.html) | 执行计划卡：任务开工前的可折叠多步计划卡，显示总进度与四态步骤，支持点击看说明和执行前跳过单项 | 多步 Agent 任务开工前的规划预览与步骤取舍 | 可参考 |
| [reasoning-effort/index.html](reasoning-effort/index.html) | 推理强度与模型切换：紧凑入口按钮与锚定浮层，支持模型切换、快速/标准/深度三档强度及耗时提示与键盘焦点返还 | AI 对话输入框底部或工具栏切换模型与推理深度 | 可参考 |
| [prompt-suggestions/index.html](prompt-suggestions/index.html) | 追问建议与消息反馈条：回答底部可点追问胶囊加复制/重试/赞踩，点踩原地展开原因标签无弹窗打断 | 对话式 AI 回答收尾的追问引导与轻反馈栏 | 可参考 |
| [agent-tree/index.html](agent-tree/index.html) | 多 Agent 任务树：主协调器与多层子代理的可折叠层级树，带 1px 导轨线、四态小点、等宽耗时与方向键导航 | 多 Agent 编排面板与并行子代理监控树 | 可参考 |
| [voice-listening/index.html](voice-listening/index.html) | 语音在听态：单人语音输入与关键词转写确认条，含四态流转、12 根声波律动及可选真实麦克风流接入 | 单人 AI 语音指令与实时转写确认入口 | 可参考 |
| [ambient-summon/index.html](ambient-summon/index.html) | 待命与贴边唤起：低打扰贴边呼吸胶囊、单条可忽略轻建议与原地弹簧快捷动作面板，按 Esc 收回归位 | 浏览器扩展、文档或桌面常驻 AI 助手的随身唤起入口 | 可参考 |
| [interrupt-handoff/index.html](interrupt-handoff/index.html) | 运行中打断与接管：任务进行中可随时插话纠偏或手动接管，保留上下文并在交回后显示续跑回执 | 长程自动化 Agent 的人机纠偏与接管控制带 | 可参考 |
| [press-feedback/index.html](press-feedback/index.html) | 从技能样本提炼的原生按钮按压反馈：缩放 0.97、100ms，纯 CSS | 需要保留原生按钮行为的轻微按压反馈时。键盘和减少动态效果模式不缩放；本地分发预览 | 已验收 |
| [essentials/index.html](essentials/index.html) | 八个通用控件同屏可操作：分段、弹出菜单、命令面板、勾选项、日程轴、方案对比、列表详情、撤销提示 | 产品界面缺一块常用控件时直接取用。每个都是单文件零依赖的原生组件，深浅双主题、键盘可用 | 可参考 |
| [switch/index.html](switch/index.html) | 按压拉伸开关：按住时滑块向移动方向物理拉伸 5px，支持左置与设置行右置、标准与紧凑双尺寸及原生 role=switch 语义 | 设置页与面板中点击立即生效的二元偏好开关 | 可参考 |
| [otp-input/index.html](otp-input/index.html) | 验证码输入框：单输入承载 SMS 自动填充与粘贴，焦点环顺滑跟格、粘贴错峰弹入、错码轻抖清空与已验证变形胶囊 | 登录、支付与双因素认证的 4～8 位一次性验证码输入 | 可参考 |
| [tag-input/index.html](tag-input/index.html) | 多标签输入框：支持粘贴批量拆标签、重复项原地闪烁提示、两步 Backspace 防误删及左右方向键胶囊导航 | 收件人、协作者与主题关键词等多值短词输入 | 可参考 |
| [select/index.html](select/index.html) | 带副文案单选框：状态色点与双行说明选项、悬停与键盘顺滑跟随高亮条、支持首字母直达与禁用跳过 | 配置项在 6～15 条以内、需附带说明文案的单选字段 | 可参考 |
| [date-picker/index.html](date-picker/index.html) | 单日选择器：固定 6 周等高防跳动月历，带今日圆点、超范围禁选划灰、切月方向滑入与完整键盘按天/周/月/年导航 | 截止日、日程预约与排期表等单日选择字段 | 可参考 |
| [time-picker/index.html](time-picker/index.html) | 智能时刻选择器：直接键入 930、9:30 pm、下午3:30 自动解析，配步进列表顺滑高亮与 12/24 小时制切换 | 定时触发、会议提醒与免打扰时段的时刻输入 | 可参考 |
| [filter-menu/index.html](filter-menu/index.html) | 分组筛选与胶囊条：已选条件置顶成可单删胶囊与一键清空，下方可折叠分组复选并带树状方向键快捷键 | 列表、看板与日志查询的多维度组合筛选器 | 可参考 |
| [hover-card/index.html](hover-card/index.html) | 延时预览悬浮卡：指针停留后才展开摘要防扫过误闪，移入卡片期间保持打开，支持键盘聚焦与 Esc 收起 | 正文或表格中实体名、项目代号与链接的就地摘要预览 | 可参考 |
| [context-menu/index.html](context-menu/index.html) | 定位右键菜单：在指针坐标原地弹出并自动避边翻转，含滑动高亮条、嵌套子菜单、keepOpen 复选、快捷键与高危红项 | 文件行、画布元素与桌面感工作区的右键及 Shift+F10 菜单 | 可参考 |
| [combobox/index.html](combobox/index.html) | 可搜索多选下拉框：分组搜索与匹配高亮、带首字头像胶囊、超上限自动折叠为 +N 与无匹配时即时新建选项 | 长列表选人、指派审阅人与支持新建的多值标签字段 | 可参考 |
| [date-range-picker/index.html](date-range-picker/index.html) | 日期范围选择器：左侧快捷预设 + 右侧双月历悬停实时预览，支持上一周期/去年同期淡蓝对比带与窄屏自动切单月 | 数据看板、账单与监控报表的周期切换与环比/同比筛选 | 可参考 |
| [data-table/index.html](data-table/index.html) | 类表格数据网格：单元格与矩形区域框选、双击原地编辑与彩色标签选择、列排序、TSV 复制及百步撤销重做 | 团队工具台账、预算明细与轻数据库的就地表格编辑 | 可参考 |
| [number-input/index.html](number-input/index.html) | 带单位步进数值框：长按 −/+ 连发步进、方向键微调与 PageUp/Down 大步进、单位后缀与千分位边界钳制 | Token 上限、并发配额、比例阈值等带边界单个数值参数 | 可参考 |
| [tooltip/index.html](tooltip/index.html) | 联动轻提示：首个图标悬停延时显现防扫过误闪，相邻图标共享跳过窗口零延时切换，内嵌等宽快捷键胶囊 | 编辑器顶栏、画布工具条与纯图标按钮的名称和快捷键提示 | 可参考 |
| [resizable/index.html](resizable/index.html) | 可拖拽分栏面板：水平/竖直双方向拖拽分栏、实时百分比读数、拖过半自动贴边折叠、双击复原与方向键微调 | 侧栏与正文、编辑器与预览、画布与底栏等双窗格工作台 | 可参考 |
| [pagination/index.html](pagination/index.html) | 防抖动分页器：固定 7 槽位与等宽数字防止翻页按钮跳位，含区间读数、省略号折叠及锚定首行的每页条数切换 | 数据表格、日志列表与检索结果底部的翻页导航条 | 可参考 |
| [rating/index.html](rating/index.html) | 星级与赞踩评分：交互星级悬停预览与再点清零、半星只读展示及 AI 回答赞踩三形态，单一 Tab 停靠配方向键 | AI 回答满意度反馈、星级打分与只读综合评分展示 | 可参考 |
| [stepper-form/index.html](stepper-form/index.html) | 多步骤引导表单：顶部四段进度条逐段填满打钩、按方向滑入、行内校验轻抖、终步逐行修改直达与完成成功态 | 新手创建工作区、多阶段依赖配置与核对提交向导 | 可参考 |
| [code-block/index.html](code-block/index.html) | 轻着色代码块：文件名与语言顶栏、左侧吸顶行号、区间行高亮、内置零依赖多语言语法着色与一键复制变勾 | 文档、配置示例与 AI 编程助手中的代码片段展示 | 可参考 |
| [notification-stack/index.html](notification-stack/index.html) | 叠层通知卡堆：最多三层纵深叠放、一次只读最前一条，忽略后滑出离场由后卡顺滑补位并支持清空复位 | 工作台公告队列、安全提醒与多条待处理系统通知 | 可参考 |
| [progress-tracker/index.html](progress-tracker/index.html) | 自绘勾选进度清单：顶部平滑进度条配 SVG 路径自绘对勾与删除线，全部完成自动转绿并支持自动轮播演示 | 新手快速开始清单、发布前自检表与账号完善引导 | 可参考 |
| [reaction-bar/index.html](reaction-bar/index.html) | 互动数字滚动胶囊：点赞、评论、转发与分享收进单枚胶囊，点击图标弹跳上色，计数按增减方向逐位滚动 | 内容卡片、更新日志与动态底部的轻互动工具条 | 可参考 |
| [skeleton/index.html](skeleton/index.html) | 防闪烁骨架屏：全卡灰块共享同一束相干扫光、行盒锁死 20px 真实行高，数据落位高度零跳动 | 卡片列表、资料面板的异步加载占位与防布局抖动 | 可参考 |
| [stat-card/index.html](stat-card/index.html) | 数字滚动指标卡：大字核心读数、支持越低越好极性翻转的涨跌徽章、内嵌面积或柱状微图与 7D/30D 周期切换 | 仪表盘顶部核心 KPI 概览与反向监控指标卡组 | 可参考 |
| [trend-chart/index.html](trend-chart/index.html) | 多形态趋势图：同源数据一键切换折线、渐变面积与双柱对比，叠加虚线上期基线及随指针准星底栏读数 | 按日或按周费用、请求量与延迟等时序指标环比分析 | 可参考 |
| [breakdown-chart/index.html](breakdown-chart/index.html) | 交互堆叠拆解图：指标与高亮分项选择器、多色堆叠柱图与下方明细表双向悬停联动，窄屏表内横滚零溢出 | 迭代任务、工单与订单按主分组×分层维度的自助分析 | 可参考 |
| [compact-breakdown/index.html](compact-breakdown/index.html) | 紧凑占比排行卡：总额与涨幅、分段比例横条与自动降序排行行，切周期实时重排且条段与行双向高亮 | 渠道营收、流量构成与功能占比的多卡并排小面板 | 可参考 |
| [metering-chart/index.html](metering-chart/index.html) | 实时计量渐变柱图：按日蓝紫渐变柱配最右端持续递增的今日高亮脉冲柱，悬停底栏即时展示单日来源占比 | 按量计费页的每日 API 调用、事件吞吐与费用监控 | 可参考 |
| [model-usage/index.html](model-usage/index.html) | 分厂商模型用量图：按供应商聚合的同色阶分层堆叠柱，一键切 Token/费用/请求数并点击筛选下方任务用途 | 多模型 AI 产品的供应商消耗统计与财务对账面板 | 可参考 |
| [experiment-card/index.html](experiment-card/index.html) | A/B 实验对比卡：多变体同指标对比、切指标自动翻转极性并联动左上微柱图，点击任一变体直接选定胜出带撤销 | 文案、提示词与定价 A/B 测试结果展示与推全拍板 | 可参考 |
| [decision-inbox/index.html](decision-inbox/index.html) | 待决事项收件箱：轻托盘聚合多条 Agent 待拍板请求，拍板后绿勾回执退场并自动顶开下一条折叠项 | 多步后台 Agent 同时抛出 2～5 个需人工二选一的待确认事项 | 可参考 |
| [chat-composer/index.html](chat-composer/index.html) | 多能力对话输入框：上层写作白卡配权限模式、模型下拉与语音发送，下层托盘常驻绑定目录与外部工具连接开关 | 桌面与网页端 Agent 的复合对话输入与边界上下文控制条 | 可参考 |
| [autonomy-dial/index.html](autonomy-dial/index.html) | 自主权限分档器：三档权限开关实时重分自动执行与先问再做清单，不可逆高危操作带锁始终留在先问区 | Agent 设置页与工作区权限面板中的自主执行范围控制 | 可参考 |
| [agent-steering/index.html](agent-steering/index.html) | 运行中纠偏队列：不强停重来即可写入纠偏指令，支持回车排入下一步或 ⌘+回车立即插队接管当前步骤 | 长程多步 Agent 运行期间的实时方向修正与步骤插队 | 可参考 |
| [prompt-history/index.html](prompt-history/index.html) | 提示词版本分叉轨：纵轨串联历次提示词、产出物与费用，点任意一条原地改写即分出新分支且旧分支随时切回 | 多轮探索式写作、设计与代码生成中的无损回溯分叉 | 可参考 |
| [decision-card/index.html](decision-card/index.html) | 单题决策选项卡：带编号与推荐标签的结构化分支提问卡，支持数字键 1–4 直选、自定义输入与稍后处理 | Agent 停在关键分支等待用户拍板时的内联选项卡 | 可参考 |
| [agent-inbox/index.html](agent-inbox/index.html) | 后台任务收件箱：按待确认/运行中/已完成/失败筛选多条异步任务，点开行原地看步骤轨迹并批准、拒绝或重试 | 并行多后台 Agent 任务的集中审批与失败重试中心 | 可参考 |
| [agent-ledger/index.html](agent-ledger/index.html) | 可级联撤销账本：记录 Agent 副作用及前后依赖，悬停撤销即时高亮连带回滚范围，已外发不可逆项标红跳过 | 自动化执行后按依赖选择性回滚副作用的透明审计账本 | 可参考 |
| [memory-panel/index.html](memory-panel/index.html) | 长期记忆管理面板：总开关一键暂停读写不删库，按分类筛选并支持逐条原地改写、单条暂停与可撤销遗忘 | AI 助手跨会话用户偏好与长期事实的透明管理面板 | 可参考 |
| [extraction-review/index.html](extraction-review/index.html) | 原文溯源抽取核对：左栏原文与右栏结构化字段点选双向高亮对齐，一键判准确或标错并自动写入底部失败样例 | 合同、票据与工单结构化信息抽取的人工复核与反例记录 | 可参考 |
| [review-center/index.html](review-center/index.html) | 键盘快审风险工作台：左队列右检视并波浪标出存疑片段，支持 A 批准、E 原地修改、R 拒绝、S 跳过流式清理 | 高吞吐 AI 产出外发前的集中人工抽审与单键快审工作台 | 可参考 |
| [prompt-library/index.html](prompt-library/index.html) | 行内变量提示词库：左栏搜模板、右栏在自然句子里直接填空变量，底栏实时拼装预览、估 Token 并防漏填发送 | 团队高频提示词模板的零门槛参数填空与一键带入 | 可参考 |
| [comment-thread/index.html](comment-thread/index.html) | AI 协同评论串：灰托盘承托人机讨论流，支持 /edit 命令标色、绿勾折叠树状执行明细与异步思考回复 | 文档批注与代码评审页边由人类与助手交替协作的评论串 | 可参考 |
| [email-draft/index.html](email-draft/index.html) | 邮件草稿审校卡：托盘标清业务单号与金额，白卡支持换收件人、删改附件、切三种语气与原地改写，发送折为可撤销回执 | AI 代拟外发客户邮件前的轻量审校与微调卡片 | 可参考 |
| [smart-recommendation/index.html](smart-recommendation/index.html) | 带置信度建议卡：折叠理由白卡配底栏三格信号把握度（弱/中/强），支持备选弹层切换并一键采纳带撤销 | 配置策略与自动化参数推荐中诚实标明把握程度的建议卡 | 可参考 |
| [away-summary/index.html](away-summary/index.html) | 离线期间动态摘要：交代离开时长并按待拍板→失败→完成排序配单行操作，阅毕点「知道了」收成一行分割线 | 离开一段时间后重返后台持续运转对话线程时的开场摘要 | 可参考 |
| [running-now/index.html](running-now/index.html) | 后台运行状态胶囊：嵌在顶栏汇报运行与待处理数，展开固定行序浮层展示进度环、暂停继续与待确认直达 | 应用顶栏或侧栏常驻的全局后台 Agent 轻状态入口 | 可参考 |
| [agent-cursors/index.html](agent-cursors/index.html) | 文档多 Agent 光标：同屏展示多位助手具名光标、彩色行内建议（可逐条或全部采纳）与页边代码格式批注 | 简报与规格书多人协作式的多 Agent 协同润色与审校 | 可参考 |
| [agent-branches/index.html](agent-branches/index.html) | 多分支并行合流图：Git 分支式彩色贝塞尔分叉与汇合轨、主控虚线等待，底部对比各分支 200k 上下文占用 | 主控拆出多路子代理并行作业再汇合的进度与上下文可观测图 | 可参考 |
| [agent-lanes/index.html](agent-lanes/index.html) | 实时并行泳道轴：每角色独占横向时间泳道对齐「现在」，标注任务状态与交接流向并在待确认块上就地批准 | 多角色 Agent 团队协同运转的实时总控泳道与阻塞放行 | 可参考 |
| [conflict-radar/index.html](conflict-radar/index.html) | 多分支冲突解决对照表：按文件×分支标出多路编程代理重叠处，点开并排看一句话方案裁决保留并解锁合并 | 多编程 Agent 并行改同一代码库后的合并前重叠冲突裁决 | 可参考 |
| [delegate-board/index.html](delegate-board/index.html) | 拖拽派单负载看板：待派任务拖拽或点选给右侧代理，悬停预览新忙碌截止时刻与队列成本，支持自动均衡分派 | 多模型 Agent 团队在速率、单价与空闲时长间的任务派单 | 可参考 |
| [deep-research-progress/index.html](deep-research-progress/index.html) | 深度研究双栏联动：左栏外部检索来源与右栏生长中的报告章节双向点亮引用关联，底栏实时更新来源与字数 | 耗时数分钟的 Deep Research 报告生成过程透明追踪 | 可参考 |
| [flow-builder/index.html](flow-builder/index.html) | 原地流程编排器：纵轴串联触发器、Agent 与 If/Else 双分支，点连线 + 原地插节点并支持选分支试运行回放 | 嵌在设置页或侧栏的轻量业务自动化流配置与路径试运行 | 可参考 |
| [rate-limit-planner/index.html](rate-limit-planner/index.html) | 速率限制排期器：日负载曲线标出红虚线限额与斜线超限区，拖动或按小时挪动任务条并一键自动打散降峰 | 定时 Agent 批处理任务避开 API 429 限流报错的日排期 | 可参考 |
| [agent-finder/index.html](agent-finder/index.html) | Finder 式调用浏览器：目录代表子代理、文档代表调用记录，支持图标/列表双视图、搜索筛选与右侧入参返回快速预览 | 多代理运行完后的逐层复盘与单次调用入参出参抽查 | 可参考 |
| [agent-flame-graph/index.html](agent-flame-graph/index.html) | 调用栈火焰图：主控与子代理按耗时、Token 或费用编码色块宽度，点击任意块放大钻入并支持关键字跨层高亮 | 定位多 Agent 调用栈性能瓶颈、Token 消耗与费用大头 | 可参考 |
| [context-map/index.html](context-map/index.html) | 上下文动态矩形树图：按面积比例展示上下文构成与斜线空闲区，一键模拟压缩对比容量释放并点击核对子项 | 排查长会话上下文逼近上限根因与压缩前后释放对比 | 可参考 |
| [cost-waterfall/index.html](cost-waterfall/index.html) | 成本与 Token 瀑布：阶梯累计瀑布条拆解每步开销并高亮最贵步骤，一键在费用与 Token 口径间切换 | 单次 Agent 运行账单复盘与最烧钱步骤定位调优 | 可参考 |
| [fallback-chain/index.html](fallback-chain/index.html) | 模型降级回退链：按主备顺位展示多供应商尝试路径，失败节点标红写明原因、成功接管亮绿并支持逐步重放 | 多云模型网关容灾切换、429 限流降级排障与演练 | 可参考 |
| [model-router/index.html](model-router/index.html) | 模型网关流量路由：切省成本/均衡/高质量策略实时改变分流曲线粗细与综合单价，确认后发布新版本策略 | 生产环境 AI 网关流量权重调整与上线前成本测算 | 可参考 |
| [repo-map/index.html](repo-map/index.html) | 代码库热力矩形图：按行数映射目录文件面积并按编程代理着标，多人同改一文件亮出双色点预警且支持按代理筛选 | 多编程 Agent 并行改动同一代码库时的足迹与碰撞监控 | 可参考 |
| [guardrail-funnel/index.html](guardrail-funnel/index.html) | 安全护栏拦截漏斗：逐层统计输入检查、隐私脱敏、动作白名单与输出复检留存率，点层查拦截样本并支持单次放行 | 对外客服与自动化代理的安全合规漏斗与应急单次放行 | 可参考 |
| [judge-bracket/index.html](judge-bracket/index.html) | 评测两两淘汰赛：半决赛→决赛对阵图呈现多模型方案盲评，点任一场并排对比代码与评委理由并逐场推进晋级 | LLM 评委两两对比评测与编程 Agent Best-of-N 择优 | 可参考 |
| [rerank-list/index.html](rerank-list/index.html) | 检索重排与截断线：一键对比向量初筛与交叉编码重排的名次升降，并用可调 Top-K 蓝虚线标明送入提示词边界 | RAG 知识库召回重排调试与 Top-K 截断阈值调优 | 可参考 |
| [root-cause-tree/index.html](root-cause-tree/index.html) | 故障根因假设树：顶层故障配 OR/AND 逻辑门与候选假设，逐步排查排除非根因，命中真凶后点亮因果链并看证据 | 测试失败、线上告警定位与 AI 自动排障事故复盘 | 可参考 |
| [token-flow/index.html](token-flow/index.html) | Token 桑基流向图：三列梳理输入构成→路由模型→交付/重试/取消的 Token 与费用流向，点选卡片联动追溯损耗 | 量化运行中重试与取消损耗并追溯关联来源与模型 | 可参考 |
| [tool-calls-network/index.html](tool-calls-network/index.html) | DevTools 调用请求详情表：按全部/模型/动作/异常筛选与耗时排序，带迷你瀑布条且点行切换检视请求/返回 JSON | 工程师排查慢调用、报错重试与原始接口载荷的调试表 | 可参考 |
| [trace-waterfall/index.html](trace-waterfall/index.html) | 调用链瀑布图：按起止毫秒绘出全链路层级瀑布条，自动标出最慢叶节点瓶颈并支持一键折叠深层子调用 | 端到端 Agent 串并行时序剖析与长尾延迟瓶颈定位 | 可参考 |
| [blur-crossfade/index.html](blur-crossfade/index.html) | 模糊过渡自适应盒：内容切换时旧内容柔焦淡出、新内容锐化落位，同时外框高度按曲线平滑过渡零硬跳 | 状态按钮原地切换与不同长度提示/公告面板的无跳动转场 | 可参考 |
| [sandtable-town/index.html](sandtable-town/index.html) | 高处斜俯视的原创红瓦小城：金色午后光影、弯街水渠、钟楼与行人，可打开扫描范围圈 | 首屏空间底景、俯视分布示意、范围类功能演示。需要 WebGL2 | 可参考 |
| [grid-background/index.html](grid-background/index.html) | 漂移柔边网格背景：精细网格外扩一格实现零接缝循环慢漂，四周径向柔边淡出并配中心圆扩张显影 | 落地页首屏、空状态卡与技术封面需要克制空间底纹时 | 可参考 |
| [number-ticker/index.html](number-ticker/index.html) | 逐位滚动数字：里程表式独立 0-9-0 纵列数字滚轮，增大向上滚、减小向下滚，符号逗号稳立不动防整行抖动 | 运营看板总额、调用总量与余额等离散更新的核心数字读数 | 可参考 |
| [text-reveal/index.html](text-reveal/index.html) | 柔焦文字入场：基于 Intl.Segmenter 按词或逐字切分中英文，从模糊低位错峰上浮清晰落位且读屏一次读全句 | 品牌宣言、首屏大标题与引导欢迎语的轻量文字入场强调 | 可参考 |
| [tilt-card/index.html](tilt-card/index.html) | 3D 倾斜反光卡：rAF 批写 CSS 变量驱动卡片随指针立体倾斜与高光跟随，移开轻过冲回正且触屏自动停用 | 会员通行证、订阅权益卡与落地页单一重点展示物件 | 可参考 |
| [minifolio/index.html](minifolio/index.html) | 三步说明对应三张正在工作的产品卡 | 功能说明、how-it-works。不要另画图标 | 复刻 |
| [liquid-glass/index.html](liquid-glass/index.html) | 可拖动的折射玻璃。文字弯曲，球体穿过时仍弯曲 | 液态玻璃、折射透镜。不要用 `backdrop-filter` 代替 | 可参考 |
| [paper-echo/index.html](paper-echo/index.html) | 六格纸面动效：弹出、吞入、折角、撕开、同槽交接、弹弓 | 手势不换物件、过阈值才提交。拆字横滑走 gsap。文件夹翻开走 mosby | 可参考 |
| [triage/index.html](triage/index.html) | 黑舞台上 540 方框。勾选行后批量操作条浮现。行含三态复选、来源头像、命题与读数。支持 j/k/x/esc | 批量列表、先选后操作、核查队列。Geist Mono + 18px 双层图标。内容为 user-project 待核查命题 | 复刻 |
| [spine/index.html](spine/index.html) | 深色侧栏。父项弹簧展开，子项悬停时脊柱条分档升高，选中项光点滑动，并伴随短合成音 | 树状子导航、当前项指示、需要声音反馈的微交互。内容为奕枢。复刻 lab01.dev UI Experiment #09 | 复刻 |
| [cogito/index.html](cogito/index.html) | 浅色落地页。标题与正文同为 16px。Source / Preview 切换同一份 Markdown 的源码视图与渲染视图 | 产品落地页需要用编辑器界面作为第一屏时使用。源码与预览叠在同一窗口，不要并排两张产品图；标题不必另开字号 | 可参考 |
| [bencho/index.html](bencho/index.html) | 白底。标题最后一个词按 6 秒换色。三列圆角卡片里是 29 个可点组件 | 组件库首页、需要立刻上手的活样本。Bench 无限画布是另一发明 | 可参考 |
| [flood/index.html](flood/index.html) | 淡紫色从左边灌进文件卡。暂停时灌色退去，细条变深。完成后绿勾，底下长出 Change / Download | 文件上传要让进度占满这一行时。投放区走 minifolio | 复刻 |
| [compress-images/index.html](compress-images/index.html) | 轻图台三刀片本地图片工具箱：粒子解构压缩与暗房 2× 分屏对比、256 色透明 PNG-8 量化、白/黑底去底自动裁白边、小红书 3:4 流体光场与 iPhone 16 Pro 真机框装裱及多图批量配方 | 日常本地压图、透明 PNG 瘦身、白底版画/线稿去底裁边、发社媒前统一装裱或按配方批量处理图片时 | 可参考 |
| [someday/index.html](someday/index.html) | 暖米色纸底（`#F1EADD`）、32pt 圆角白卡、58pt 白圆底座承托 Fluent Emoji 3D 图标、底部悬浮三态胶囊栏 | 个人清单、轻量原生工具界面。含 4 枚 3D 图标、iPad 真机截图与 SwiftUI 源码 | 可参考 |
| [rag-flow/index.html](rag-flow/index.html) | 一张竖向流程卡，五步依次点亮，答案流出来时引用和来源同色互亮。 | 想让人看懂多步 AI 任务走到哪一步、答案引用了什么时用。 | 复刻 |
| [food-diary-timeline/index.html](food-diary-timeline/index.html) | 拍一桌菜，抽屉里逐个确认，确认后抠图飞进时间线，还能把这桌菜丢进场景里翻滚。 | 记录类应用想让枯燥的录入变成有趣时。 | 复刻 |
| [ai-trace-view/index.html](ai-trace-view/index.html) | AI 边查来源边展开结果卡片，结束后整段过程收进一行总结，下面只留答案。 | AI 要跨多个工具取数据，用户既想看过程又主要要结论时。 | 复刻 |
| [list-peek/index.html](list-peek/index.html) | 命令面板最底下只露出半行，方向键走到边时下一项已经提前露出来。 | 做命令面板、下拉菜单等定高且能用方向键选择的列表。 | 复刻 |
| [icon-toggles/index.html](icon-toggles/index.html) | 一列设置项，每个选项是一枚自定义图标，选中时粉色短线滑过去。 | 设置项选项少、差别能画出来，想让面板比文字下拉更好扫时。 | 复刻 |
| [highlight-ask-landing/index.html](highlight-ask-landing/index.html) | 深色阅读页，选中一个词，工具条浮起，回答落在同高的页边，引线连回原文。 | 做读长文、论文时要边读边问，并且回答要和原文对照的产品。 | 复刻 |
| [thought-preview/index.html](thought-preview/index.html) | 输入框边打字边给含糊词和数值标色，再从框里长出抽屉，问你说的是不是这一块，并用斜线标出会改到的区域。 | 用户要描述界面改动但说不准名字，发送前想先确认智能体理解对了时。 | 复刻 |
| [transcript-reader/index.html](transcript-reader/index.html) | 视频转录稿变成可拖动的文档，按住正文上下拖就能跳进度。 | 做长视频、播客或会议记录的阅读器时用。 | 复刻 |
| [trace/index.html](trace/index.html) | Agent 依次查五个来源：每步长出一行在扫光，结果卡开两张收一张，答案逐词流出，最后整串收成「Ran 2 searches and read 3 sources」 | Agent / AI 助手展示工具调用过程、思考轨迹、引用来源。`?t=` 能和原视频逐秒对帧 | 复刻 |
| [evil-charts/index.html](evil-charts/index.html) | 两条渐变线带着柔光从左向右画出来，指到哪条哪条亮，数值跟着指针走；另有分层面积版 | 首页或仪表盘里最重要的那张走势图，想要比朴素图表更有质感时 | 可参考 |
| [voice-orb-states/index.html](voice-orb-states/index.html) | 输入框底部一层彩色像素光丘随声音起伏，想回复时收成一团左右扫动 | 聊天框或语音助手需要让人分清“在听”和“在想”时 | 可参考 |
| [snapcn-motion/index.html](snapcn-motion/index.html) | 一句话里的小图长成全屏并打出标题和名字；一圈竖版画面在黑场里缓缓转动 | 做产品发布页开场或作品、短视频陈列区时 | 可参考 |
| [shader-surfaces/index.html](shader-surfaces/index.html) | 暖色玻璃拱、暮色地平光晕、起伏的点阵和网点印刷纹样缓慢流动，带细颗粒质感 | 首屏、空状态、登录页或封面需要有温度、有材质感的动态背景时 | 可参考 |
| [line-mask-reveal/index.html](line-mask-reveal/index.html) | 标题和引言按行、词或字从遮罩里依次升起，换行位置和静止时一模一样 | 要做文字揭示动效，又不能因为拆字而改变断行时 | 可参考 |
| [stream-text-styles/index.html](stream-text-styles/index.html) | 对话卡片里同一段回答用柔边、解码、像素拖尾、模糊入场、上浮五种方式长出来，可调参数、可并排对比 | 给 AI 回答挑流式效果，或需要现场调节奏参数时 | 可参考 |
| [editorial-diagrams/index.html](editorial-diagrams/index.html) | 浅灰纸面上的细线图示：衬线标题、等宽小标注、底部图例，只有一两处暖橙标重点 | 文章、方案或复盘里要配流程、架构、时间线、优先级象限图，又不想要千篇一律的彩色方框时 | 可参考 |
| [drawably-controls/index.html](drawably-controls/index.html) | 按钮、勾选框、输入框外面是现画的钢笔线，轻轻抖动，鼠标一碰换一笔 | 想让原生控件带纸和笔的手作感，又不想用图片冒充按钮时 | 可参考 |
| [carry-along/index.html](carry-along/index.html) | 点一下把图或摘句拿在手上，一叠小卡片带着弹性跟着指针走，在收集板上双击落下，左右晃两下散掉 | 跨区域收集、搬运内容，又不想全程按住鼠标拖的时候 | 可参考 |
| [type-landscape-stamp/index.html](type-landscape-stamp/index.html) | 一版深色齿边邮票，远看是山、河谷、松林，凑近看全是一个个词，中间有一条橙色小径 | 要做有收藏感的纪念卡、里程碑或年度回顾，或想用文字本身当插图时 | 可参考 |
| [isometric-stickers/index.html](isometric-stickers/index.html) | 厚片状的彩色等距贴纸弹跳着转进画框，之后铃铛摇、硬币弹、星光闪 | 空状态、引导页、成就或签到奖励需要一张可爱又清晰的动态插画时 | 可参考 |
| [glass-folder-fan/index.html](glass-folder-fan/index.html) | 磨砂玻璃文件夹扇：文件夹朝指针倾斜，点开后文件像手牌一样扇形展开，可抽一张换到最前，可上锁 | 相册、交付物、素材夹等少量值得翻看的文件或作品集合 | 可参考 |
| [rubber-band-drawer/index.html](rubber-band-drawer/index.html) | 橡皮筋抽屉：往上硬拽越拉越沉，轻甩按手速停到收起、半开或全开，回弹途中能接住 | 地图详情、筛选、播放队列等需要手感的多档抽屉 | 可参考 |
| [grad-nav-hover/index.html](grad-nav-hover/index.html) | 悬停加粗不撑宽的导航：指到哪一项哪一项变黑变粗，旁边的链接纹丝不动 | 导航、标签、目录想在悬停时加粗又不想整排抖动时 | 可参考 |
| [middle-truncate/index.html](middle-truncate/index.html) | 文件名中间截断：列表变窄时长文件名省略中间，版本号和扩展名一直看得见 | 文件列表、附件、下载项里名字开头相同、区别在结尾时 | 可参考 |
| [lenticular-card/index.html](lenticular-card/index.html) | 光栅卡：卡片跟着指针倾斜，两幅画沿细竖条一点点换过去 | 一张卡想藏两面画面（前后对比、白天黑夜、收藏卡彩蛋）又不想整张翻面时 | 可参考 |
| [cube-motion-timing/index.html](cube-motion-timing/index.html) | 动效时序对照：常见默认写法和固定时序左右同播，下面时间条看得出进场、退场、换态、入视各差在哪 | 给界面定统一进出场时序，或解释为什么进场比退场慢 | 可参考 |
| [pause-plan-card/index.html](pause-plan-card/index.html) | 暂停订阅卡：选暂停几个月，月份价格依次划掉、恢复扣款日期和按钮文字连续变化，确认后在原地收成已暂停状态 | 订阅管理、会员暂停或降级挽留，需要在确认前看清扣费与日期变化时 | 可参考 |
| [glasswork-lens/index.html](glasswork-lens/index.html) | 厚边缘液态玻璃透镜（移植 kubai087/glasswork）：两块可拖动玻璃块在 4 种纯 Canvas 原创底图上实时做厚边缘折射与三通道色散，按背后 5×3 亮度采样自动切换浅玻深墨与深玻浅墨并守住 4.5:1 对比度，可调厚度/折射/模糊/色散并一键复制 CSS | 悬浮工具条、播放控件、设计系统玻璃材质调参台及明暗复杂背景上的自适应可读浮层 | 可参考 |
| [pro-threads/index.html](pro-threads/index.html) | 光丝字形着色器（移植 kubai087/pro-threads）：单文件 WebGL2 实时绘制 A–Z 数千根流动光丝字母，支持自定义短词与全字母表、9 套色板、7 套氛围、播放暂停与速度调节，无 WebGL 时退回矢量丝片 | 品牌发布页首屏、硬件/工具主视觉、版本代号横幅与深色/纸感海报抬头 | 可参考 |
| [agent-loaders/index.html](agent-loaders/index.html) | AI Agent 单曲线多态加载器：240 点等弧长闭合曲线在思考、检索、工具调用、写入、等待间 520ms 连续变形，终态逐笔绘勾或轻抖叉号，内置 10 套曲线族、单态/全态对比与语义时长读数 | AI 对话底栏、多步 Agent 进度条与为产品选定专属加载动效性格时 | 可参考 |
| [image-gen-loading/index.html](image-gen-loading/index.html) | AI 生图点阵等待与显影：9 种点阵呼吸等待与 9 种光学显影任意搭配，内置三幅程序化 Canvas 插画，落地 10% 缩放回落、mipmap 去噪对焦、玻璃边缘折射、位移色散与四色冲击波，支持暂停拖轨观察任意中间态与 ≤300ms 快通道 | AI 文生图、图生图与多图生成画廊的占位等待、去噪细化与成图落定过渡 | 可参考 |
| [cascade-menu/index.html](cascade-menu/index.html) | 级联菜单（安全三角区）：用上一帧指针到子菜单近边构建安全三角区与三段延时（220ms 开启、80ms/1200ms 安全窗、360ms 离场、420ms 拖拽），配 Top Layer 贴边左翻、文件夹翻盖与可视化安全区调试层 | 桌面感应用的多级导航菜单、嵌套动作菜单与需要拖拽投放进子目录的快捷菜单 | 可参考 |
| [card-delete-fx/index.html](card-delete-fx/index.html) | 卡片删除的四种消失效果：同步拍下 2x 快照交由顶层 WebGL2 画布演绎灼烧、羽焰、碎块与揭贴四种退场，配邻卡火光/冲击/拖拽反应、纯位移弹簧补位、键盘删除与撤销队列 | 卡片列表、阅读队列、待办归档与便签式条目需要按语义赋予明确删除触感时 | 可参考 |
| [scroll-cards/index.html](scroll-cards/index.html) | 滚动驱动的五种卡片交互：同一连续滚动进度驱动叠卡、飞牌堆、定格横廊、封面流与画幅展开，停在中途即定格、回拉原路可逆，自带可滚舞台、进度条、自动滚播与减弱动效退化 | 品牌长页、产品叙事章节、作品集横廊、封面浏览与全屏画幅转场的交互选型与手感验证 | 可参考 |
| [layered-wave-light/index.html](layered-wave-light/index.html) | 分层波形光 Bento 卡片组：四边平滑距离场消除对角折痕，叠加底晕、双撞色波段、双彗星、8×8 Bayer 有序像素与外溢微点场，配实时色板与五项调参栏 | Bento 能力矩阵、定价亮点卡与需要深浅双色材质感的仪表盘卡片组 | 可参考 |
| [skeuo-buttons/index.html](skeuo-buttons/index.html) | 拟物按压按钮体系：五层顶光渐变与双层外影构成的主/次/幽灵/危险与图标键帽，按住下沉 1px 并反转高光，附普通扁平对照开关与 md/lg 等比缩放 | 控制台、工具栏与确认栏需要扎实实体按压手感与主次重量级差时 | 可参考 |
| [message-bubbles/index.html](message-bubbles/index.html) | 消息气泡材质：支持浅色实面、深色高度映射渐变与玻璃霜雾三种风格，含同组 4px 间距与圆角合并、160ms 尾巴交接、5×5 物理点阵回复及中间删除错峰弹簧补位 | AI 对话流与即时消息列表需要分组圆角合并、尾巴过渡与弹簧落位动效时 | 可参考 |
| [ascii-dither/index.html](ascii-dither/index.html) | ASCII 与像素抖色滤镜：纯 Canvas 实时切换 ASCII 字符画、Bayer 4×4 有序抖色与 Floyd-Steinberg 蛇形误差扩散，内置球体光影/山峦波纹/几何海报三张程序化样本，支持六套色板、垂直面纱遮罩、独立参数保留与一键对照原图 | 创意视觉工具、媒体封面处理、海报质感预览与实时字符/抖色滤镜调参 | 可参考 |
| [shockwave-glow/index.html](shockwave-glow/index.html) | 冲击波光环与边界折射余辉：点击落点或按空格在内容区推出单通道 WebGL2 四环透镜光波，带可调波速/波宽/色散、1px 描边亮缘与 60px 玻璃倒角余辉，静止零消耗且支持减弱动效柔和闪光降级 | 命令唤起、AI 输入框展开与快捷动作触发时的全画布空间光学回响 | 可参考 |
| [drag-ripple-sort/index.html](drag-ripple-sort/index.html) | 波纹避让拖拽排序：拖拽项侧移微缩不挡落点、缝隙长出细线并让两侧邻居按 A × 0.7^n 错峰波纹避让，支持纵向列表/横向卡片栏、Escape/越界取消与完整键盘重排 | 图层顺序、处理链路、快捷卡片栏与多步清单的直接拖拽重排 | 可参考 |
| [book-flip-cards/index.html](book-flip-cards/index.html) | 3D 翻页书本卡片：静止与普通卡片一致，悬停或聚焦沿书脊 3D 翻开封面、内页错峰扇展并实时计算页间遮影，配静态防抖动命中盒、不动画 blur 的双投影延展与纸面/布面/文档三种封面 | 文档合集、章节手册、作品集入口与需要克制 3D 惊喜感的卡片网格 | 可参考 |
| [holo-flip-card/index.html](holo-flip-card/index.html) | 镭射翻转收藏卡：双弹簧 3D 倾斜与光源追踪、5 层星盘视差、点击或回车 180° 抬升翻面露实体厚边与背面防伪圆章，内置棱镜蓝、虹彩、珠光白、星尘、银镜与蚀刻六种光学质感 | 会员通行证、等级徽章、数字藏品等单屏需要正反双面与金属全息质感的主角卡 | 可参考 |
| [ring-depth-cards/index.html](ring-depth-cards/index.html) | 3D 景深环形卡片：单一曲率连续切换内环折射玻璃与外环景深虚化及波状翻面，流体渐变背景随焦点卡片混色流动，支持拖拽、滚轮、方向键与点击居前，366px 窄屏零溢出 | 色板画廊、主题集合、专辑或作品集封面的沉浸式 3D 环形陈列区 | 可参考 |
| [elastic-entrances/index.html](elastic-entrances/index.html) | 弹性入场动效对照台：卡片、按钮菜单、徽章提醒与列表错峰左右同播对比生硬默认，支持 1×/0.5×/0.25× 慢放、实时过冲曲线游标与三项参数微调 | 制定产品弹层、菜单、通知与列表的入场动效规范，或在评审时用慢放直观看清压扁、过冲与错峰差异 | 可参考 |
| [number-transitions/index.html](number-transitions/index.html) | 数字变化六种动效对照台：滚轮、插值递增、拆位滑入、弹跳缩放、模糊切换与翻牌六种模式接入同一数值源并排对比，全程 tabular-nums 防抖且可中途打断 | 为余额、报表、步进器、点赞计数、跨格式缩写与倒计时挑选手感匹配的数字变化动效 | 可参考 |
| [nested-folder-archive/index.html](nested-folder-archive/index.html) | 四层嵌套文件夹归档：拖起条目悬停停驻自动逐层钻入顶层→分类→子目录→归档槽，顶部同步面包屑与四段深度条，宽屏级联保留父栏并带安全三角防误切，松手缩小吸入并弹出可撤销回执，支持拖出取消与键盘回车逐层归档 | 创意素材分拣、工作台多级目录整理与弹簧加载文件夹拖放归档场景 | 可参考 |
| [plus-lighter-text/index.html](plus-lighter-text/index.html) | 彩底加色通透文字对照台：并排实时对比普通 rgba 半透明文字与 mix-blend-mode: plus-lighter 在高饱和渐变、照片色块与玻璃标签上的通透度差异，含色相/饱和度/透明度滑块、实时光学色度读数、isolation: isolate 穿透截断开关与可复制 CSS | 高饱和渐变卡片、封面叠字与彩色玻璃标签需要半透明白字不发灰时 | 可参考 |
| [vinyl-turntable/index.html](vinyl-turntable/index.html) | 物理黑胶唱片机：108 道离屏同心微沟槽与双排频闪测速点配静止蝴蝶高光、440×286 等比对位金属唱臂，支持真实角速度惯性启停、按住唱片制动与切向搓盘、33⅓/45 RPM 切换、三张原创几何封套及默认静音的可选 Web Audio 温暖底噪与合成和弦 | 音乐/播客专题页主角播放器、工作室主页声音彩蛋与需要实体物理触感的创意交互卡 | 可参考 |
| [moodboard-zoom-canvas/index.html](moodboard-zoom-canvas/index.html) | 逐项放大情绪板画布：可拖拽平移的温暖散落台面，内置色板、海报、亚麻材质、字样、构图与符号六张纯 SVG/Canvas 参考卡，点击或方向键平滑飞镜放大摆正，支持缩略导航、巡览播放与 Esc 回全景 | 品牌风格提案、设计评审灵感墙与多维参考素材的桌面式逐项检视 | 可参考 |
| [redline-walkthrough/index.html](redline-walkthrough/index.html) | 设计红线标注走查层：在真实界面样卡上方叠加实时测量的 SVG 工程走查层，分间距尺寸线、同心圆角弧标、字号行高引线、对齐基线与实时 WCAG 对比度五层逐笔绘出，支持单开/全开、自动巡演、红线与蓝图模式切换及底部设计决策说明卡 | 设计系统规范文档、组件设计评审、前端 PR 界面验收与解释排版取舍原因时 | 可参考 |
| [doc-data-extract/index.html](doc-data-extract/index.html) | 单据免复制取数：左栏拟真电子单据标注编号、日期、明细项、税率与总额高亮块，右栏对应结构化字段表；点击、拖入或框选数据块即沿贝塞尔弧线飞入单元格并自动规范格式，支持一键光学扫描全提、双向悬停 SVG 溯源连线与清空重演，366px 窄屏自动上下叠排零溢出 | 财务发票、采购结算单、报销凭证与能耗/检测报告的 AI 免复制结构化取数与溯源核对 | 可参考 |
| [iso-wireframe-anatomy/index.html](iso-wireframe-anatomy/index.html) | 等距线框解剖图：纯 CSS 3D + 精细 SVG 线框展示底板、状态引擎、表面材质与交互反馈四层结构，支持拖动旋转俯仰、Z 轴滑块拆层、点选或键盘聚焦单层说明及爆炸图/收合/极简线框/工程蓝图/半透实面切换 | 技术架构拆解、设计系统分层说明、工程文档与产品原理的可交互多层图解 | 可参考 |
| [step-cursor-demo/index.html](step-cursor-demo/index.html) | 演示光标节奏对照台：在同频迷你导出应用画布上并排对比普通匀速直线与电影感节奏光标，支持切换阶梯跳格（6 帧离散定格）、平滑缓动（二次贝塞尔微弧）与快速狙击（3.5% 微过冲），带落点停顿、双层压感波纹、实时位移曲线标尺、播放暂停、单步跳至下一动作点及停顿/速度滑块 | 产品演示视频、官网 Hero 自动操作回放与动效规范评审中选定指针移动与点击节奏时 | 可参考 |
| [swing-photo-pin/index.html](swing-photo-pin/index.html) | 地图图钉摇摆照片：浅纹矢量地图与暖感软木双底板上钉着 4 枚原创 SVG 风景/建筑挂牌，划过按速度与力臂轻晃、按住拉扯系绳拉伸且针脚不动、松手按二阶阻尼摆锤自然回弹，支持「柔和阻尼 / 轻快弹性」手感切换、键盘轻拨与点击展开大图详情 | 旅行足迹地图、创意作品集软木墙、地点打卡图集与需要实体物理触感的轻交互画布 | 可参考 |
| [type-polish-switches/index.html](type-polish-switches/index.html) | 排版润色 CSS 开关台：将标题均衡断行、段落防孤字、滚动数字等宽、中西文微距、行首标点挤压与防长串撑破 6 条渐进增强属性做成带参照标尺的实时对照实验室，支持一键全开/全关与实时生成 CSS 复制 | 前端排版基线配置、设计评审对照 6 项排版开关前后差异及快速导出标准 CSS 片段时 | 可参考 |
| [mobile-agent-split/index.html](mobile-agent-split/index.html) | 移动端 Agent 手势分屏：紧凑画框内上下/左右双向手势分屏，拖动药丸把手三档弹性吸附（任务聚焦/50-50 并排协同/对话展开），按手速过冲吸附且中途可打断，点击建议条实时更新工作区并附可撤销回执 | 移动端 AI 协作编辑器、随身改稿或排期调优，需要单屏兼顾实时预览与助手对话时 | 可参考 |
| [serendipity-shuffle/index.html](serendipity-shuffle/index.html) | 灵感偶遇翻卡堆：安静克制的 6 张原创摘录/色板/设计观察卡堆，支持左右轻滑保留与略过、底层卡片随拖距比例渐显上浮与微倾散落、「随机偶遇」扇展洗牌、「回忆上一张」原路撤回及方向键/空格控制 | 灵感收藏库每日随机重温、书签与摘录温和筛选、设计参考轻决策卡片堆 | 可参考 |
| [time-loupe-memory/index.html](time-loupe-memory/index.html) | 时间刻度回忆镜：上方 1.12× 光学圆镜视窗叠加 12 幅原创纯 SVG 风物插画与经纬年份水印，下方 49 根精密竖向刻度按高斯曲线随拖动、滚轮与方向键平滑拉长加亮并惯性吸附，支持时间轴与地点簇（海湾/古城/山谷/原野）双维过滤 | 相册与游记按年份地点翻阅、个人足迹档案、作品里程碑或暗房检片式精细时间轴浏览 | 可参考 |
| [sticky-todo-widget/index.html](sticky-todo-widget/index.html) | 桌面便签待办卡：支持暖黄/雾蓝/淡绿/暖纸 4 种纸色与小/中双尺寸切换，右上角带可点击微翘纯 SVG 白边贴纸，支持原地勾选左起划线、回车新增待办、单条删除与深浅双主题 | 桌面小组件、个人仪表盘轻量便签与工作台随手待办卡 | 可参考 |
| [sidebar-page-tabs/index.html](sidebar-page-tabs/index.html) | 侧边栏多页标签：现代工作区侧栏顶部三页独立切换器（项目/收藏/记录），每页独立记住折叠分组与选中态，底部胶囊滑块支持点击回弹与横向按住跟手拖动、下方列表按方向淡滑交接，并支持原地重命名、固定默认页与完整方向键导航 | 工作区侧栏需并存 2～4 套独立视角又不想无限拉长单页导航时 | 可参考 |
| [call-timeline-viz/index.html](call-timeline-viz/index.html) | 通话脉冲时间线：将一天或一周的语音/视频通话编码为精密脉冲节奏条（时长同步驱动柱高与柱宽，呼入强调色实心、呼出墨色顶帽、未接虚线镂空加警示点、视频顶标菱形），悬停或方向键遍历在定高顶栏平稳读出对象代号、时长与时段，支持按类型筛选（未命中退为幽灵刻度）与「日视图 / 周热力」点击钻取 | 通讯记录复盘、客服/支持通话负载巡检与团队协作语音/视频时长分布总览 | 可参考 |
| [swarm-mosaic-gather/index.html](swarm-mosaic-gather/index.html) | 星云徽章汇聚：纯 Canvas 驱动 120 枚柔和多彩几何徽章按入库时序沿微弧从散落星云汇聚成飞鸟、菱星或脉冲环，悬停触发局部轻微磁力避让并在底栏读出节点编号与入库时间，支持时间进度拖轨、一键散聚、跨剪影重组与减弱动效直达落定态 | 开源社区贡献者墙、里程碑年度回顾、版本历程回放与创意集合收敛可视化 | 可参考 |
| [polaroid-sticker-stack/index.html](polaroid-sticker-stack/index.html) | 拍立得贴纸堆：按快门或空格触发闪光微反馈，白边相纸从槽口匀速吐出并由暗灰模糊渐显为六幅原创彩色矢量画面，一键裁成白边贴纸抛物线飞进可拖动、可微旋、可点置顶的收集堆并支持清空重拍 | 作品集互动纪念墙、活动打卡收集板与需要「拍摄—显影—收集」实体手感的创意界面 | 可参考 |
| [variable-font-lab/index.html](variable-font-lab/index.html) | 零外链可变字体交互实验室：内置参数化矢量字形与真实段落双层同步，实时拖字重、圆度、字距与行高，支持编辑衬线/温暖圆体/精密等宽预设插值、试打字及一键复制 CSS | 字体发布页字样展示、设计系统排版规格调试，及离线直观演示字重与圆度几何变化 | 可参考 |
| [playful-wait-loader/index.html](playful-wait-loader/index.html) | 温暖趣味等待动画：书页轻翻、沙漏微粒、折纸呼吸、星轨跃点四种纯矢量微叙事等待，支持单态居中与四态并排选型、标准/紧凑胶囊双尺寸切换、等待→即将完成→落定打钩完整节奏与定高文案渐换，减弱动效下停帧轻脉冲 | 内容整理、导入同步与表单提交等 1–8 秒等待场景，用克制微叙事替代单调转圈并给出明确落定回执时 | 可参考 |
| [style-gacha-picker/index.html](style-gacha-picker/index.html) | 风格卡片抽卡选择器：8 套自带色板与微缩构图预览的视觉风格卡，支持按纸墨/栅格/光影筛选、点选或点「惊喜一下」非线性减速停格抽卡并弹出可复制色票回执 | AI 生成风格起手选型、主题配色探索与模板画廊的「帮我选一个」灵感入口 | 可参考 |
| [code-cadence-reader/index.html](code-cadence-reader/index.html) | 代码化韵律阅读器：把密集长文按逻辑从句实时拆成 0/1/2 级代码式缩进版式，配等宽行号、1px 纵向导轨、段落折叠与轻量语义色标，支持一键切换普通段落/韵律分层/专注单句、鼠标或方向键逐句推进、三档缩进密度与中英文技术样文对照 | 技术文档精读、长篇 AI 分析结构化阅读与面向注意力友好的单句聚焦阅读 | 可参考 |
| [thinking-orbs/index.html](thinking-orbs/index.html) | AI 思考光球：会呼吸、会旋转的液态光球：静息、倾听、推演、输出、提醒五种状态，切换时转速、波纹与色温平滑过渡。 | AI 助手的等待、听写、推理、回答、报错反馈；输入框里的迷你状态灯；需要在同一套视觉里区分多种 AI 状态的场景 | 可参考 |
| [web-search-pill/index.html](web-search-pill/index.html) | 联网搜索胶囊：拆解检索词、扫描站点、收拢成「已读 N 篇来源」，再点开看带高亮摘录的来源卡。 | AI 回答带联网检索时的过程提示与来源收纳：问答助手、研究助手、带引用的搜索答案、任何需要先交代「查了哪些站」再给结论的界面 | 可参考 |
| [animated-svg-avatar/index.html](animated-svg-avatar/index.html) | 动态 SVG 头像：一只由弹簧驱动的几何小精灵：眼睛和脸跟着指针转，会眨眼、会打招呼，并用五种表情说明自己在听、在想还是在答。 | AI 助手、语音或聊天产品的角色形象；个人主页、引导页、空状态里需要一点生命感的头像；需要用表情反映「在听、在想、在答」状态的界面 | 可参考 |
| [design-principle-cards/index.html](design-principle-cards/index.html) | 设计法则实验卡：费茨、邻近、席克、隔离四条设计法则，每条都是一个几十秒能测完的小实验。 | 设计评审前的团队对齐、新人培训、向非设计同事解释「为什么按钮要大、空白要留、菜单要分组、强调要克制」，或在产品文档里给一条规则配上可亲测的证据。 | 可参考 |
| [computer-use-stream/index.html](computer-use-stream/index.html) | 屏幕操作动作流：Agent 操作屏幕时，左边一行行动作令牌，右边迷你桌面同步准星、点击脉冲和键帽，随时回溯、接管、重播。 | 展示 Computer-Use、浏览器自动化、RPA 类 Agent 的实时操作；需要让用户看懂、回溯并随时接管 Agent 的屏幕操作的产品 | 可参考 |
| [scrollytelling-chart/index.html](scrollytelling-chart/index.html) | 滚动叙事图表：滚过四段文字，右侧同一批圆点从散云聚成四簇、落进坐标、再叠成直方并圈出离群点。 | 需要边读边看图的数据解释：研究发现、产品复盘、指标变化的来龙去脉，尤其是同一批数据要换几种视角讲的场景 | 可参考 |
| [ai-margin-handwriting/index.html](ai-margin-handwriting/index.html) | 页边手写批注：点一句高亮的话，波浪线、弯箭头和页边批注像真人写的一样一笔一笔出现。 | AI 在长文、论文、会议前资料、学习笔记里就某一句话给出提示、追问或反驳的阅读场景；需要让人看清「这条批注在指哪句」，又不想把答案写进正文时 | 可参考 |
| [networth-sankey-card/index.html](networth-sankey-card/index.html) | 月度收支流向卡：一个月的钱从哪来、去哪了：流带宽度按金额真实画出，悬停任一条看上下游占比和环比。 | 个人或家庭月度账单、预算复盘、理财应用首页、团队经费分配等「一笔总额分到几处去」的概览卡 | 可参考 |
| [rams-focal-keypad/index.html](rams-focal-keypad/index.html) | 一颗黄键键垫：能真算数的键垫：四类键压在克制色里，只有「=」一颗信号黄，一键可对照多主色失焦。 | 计算器、收银或结算键盘、数字面板、任何「一组键里只有一个是主提交动作」的硬件风控件 | 可参考 |
| [isotype-unit-wall/index.html](isotype-unit-wall/index.html) | Isotype 单位象形墙：一枚符号代表固定数量，靠个数读数；一键对比气泡半径翻倍造成的面积膨胀。 | 向读者讲清「谁比谁多多少」的统计墙：人次、产量、库存这类可数量化的少量类别；需要让人心算倍数、或要当面澄清「图形放大会骗眼睛」时。 | 可参考 |
| [playable-rule-sim/index.html](playable-rule-sim/index.html) | 可玩群体涌现沙盘：拖两根滑块，看每个人只要「周围有三成同类」的小要求，怎样长成整盘的隔离。 | 讲解「个体微小偏好如何涌现出群体层面的大结果」：社会分居、网络回音室、团队同质化、市场聚集；任何想让读者拖滑块自己发现规律的交互叙事、科普或产品培训页 | 可参考 |
| [mechanical-escapement/index.html](mechanical-escapement/index.html) | 机械擒纵原理台：亲手给发条上弦，从 1 层失控泄能逐步拼出完整的瑞士杠杆擒纵机构，0.2× 慢动作看清锁面与冲面交接。 | 交互式科普长文、物理与机械原理教学页、工程可视化演示、产品核心机制的渐进式拆解说明 | 可参考 |
| [interactive-skill-map/index.html](interactive-skill-map/index.html) | 技能路线图：指到哪个技能，整条先修路径就亮起来；点开看一句话定义、检查点，并标记学到哪了。 | 技能树、学习路线、课程先修图、新人上手清单、能力成长地图、工具链选型路径等「有先后依赖、需要自己勾选进度」的知识地图 | 可参考 |
| [icon-scale-honesty/index.html](icon-scale-honesty/index.html) | 图标小尺寸诚实度测试台：一枚图形同屏看 128、48、24、16、12px 的真实像素，细碎线稿糊成灰团，减笔加粗版依然认得出。 | 做标志、应用图标、Favicon、标签栏或工具栏图标时，在定稿前先看 16px 是否还认得出；设计系统里给同一个图标做多档光学尺寸时。 | 可参考 |
| [retro-wabi-dock/index.html](retro-wabi-dock/index.html) | 复古手作工具托盘：指针掠过，当前图标微倾上浮、内部零件动一下，邻居让位，顶上浮出铭牌；点一下像按键一样落锁。 | 创作类工具栏、桌面端小工具坞、带手作或复古气质的产品里的快捷入口；图标不超过 7 到 9 个的短工具条 | 可参考 |
| [warm-craft-trinkets/index.html](warm-craft-trinkets/index.html) | 温暖手绘书桌：五件纯 SVG 手绘桌面小物件各藏一个物理彩蛋，可拉灯绳、拧发条、盖徽章、碰咖啡、翻便签，也能自由拖拽摆桌。 | 品牌首屏英雄区、创作者个人主页、工作室关于页或轻工具欢迎画布，用可把玩的桌面小物传达温度与手作质感 | 可参考 |
| [magazine-spread-3d/index.html](magazine-spread-3d/index.html) | 3D 双页杂志跨页：按住页角跟手弯曲翻阅的 3D 双跨页画册，带中缝凹陷光影、纸叠厚度与单页放大网格检视。 | 品牌画册、设计年鉴、摄影与插画作品集、建筑/版式专题展陈、需要呈现跨页构成与翻阅手感的数字刊物 | 可参考 |
| [handdrawn-calendar-card/index.html](handdrawn-calendar-card/index.html) | 手绘笔迹月历卡：暖纸手绘数字月历，选一枚朱砂或靛蓝小印章按在日期上，带微倾干墨与纸面压痕，翻月像撕下旧日历纸。 | 手账打卡、习惯追踪、情绪日志、个人纪念日与轻日程标记等需要温暖纸感与情感留痕的月历场景 | 可参考 |
| [expressive-morph-bar/index.html](expressive-morph-bar/index.html) | 形变操作栏：相邻按钮圆角内聚，按下挤邻居，点亮后用弹簧变成饱满胶囊。 | 播放器控制、画布/白板工具条、富文本格式栏、筛选开关组等 3 到 5 个相邻、互相关联的按钮 | 可参考 |
| [five-nav-patterns/index.html](five-nav-patterns/index.html) | 五种导航栏：同一份导航数据，五种气质：磁吸胶囊、聚光导轨、折角标签、浮动岛、数字目录，可单看也可同屏对比。 | 官网顶栏、应用底栏、设置页分段入口、工作台一级导航；需要在几种导航气质之间选型、向团队演示对比时。 | 可参考 |
| [scroll-motion-lexicon/index.html](scroll-motion-lexicon/index.html) | 滚动动效术语五格对照：视差、钉住、Scrub、越线触发、松手吸附五个词，共用一根滑轨同步演出，回滚和停顿一看就分。 | 向设计师、前端或产品解释滚动动效术语；评审时确认需求说的是「视差」「吸顶」「绑定滚动」「进入时触发」还是「吸附」；写动效需求或验收说明前做一张对照表 | 可参考 |
| [live-formula-tutor/index.html](live-formula-tutor/index.html) | 公式伴学黑板：AI 边讲边写公式，每个参数一枚彩色胶囊，右图几何同色联动，拖图或悬停符号双向同步。 | 数学、物理、信号处理、图形学的讲解页；任何「公式里的每个量都对应图上某个东西」的 AI 辅导或教程，特别是需要让学习者自己拖动参数验证直觉的场景 | 可参考 |
| [malleable-ui-morph/index.html](malleable-ui-morph/index.html) | 可塑意图视图变形：同一组 6 条事项随意图胶囊在看板、时间轴、投入产出象限与高管三行摘要间保持身份原地 FLIP 变形。 | AI 生成式工作台、多视角项目/需求分析面板、允许用户按一句话意图实时切换同一组结构化数据呈现方式的产品界面 | 可参考 |
| [journalist-fact-board/index.html](journalist-fact-board/index.html) | 调查记者式多源核查台：中栏 AI 分析段落以绿实线、琥珀虚线、红波浪标出三态断言，点选即由 SVG 连线对齐多方信源摘录，支持一键采纳一手信源原地消除红波浪并记回执。 | 财经研报核验、新闻事实核查、AI 深度调研报告终审、法务与投研多源交叉对数场景 | 可参考 |
| [page-atlas-minimap/index.html](page-atlas-minimap/index.html) | 多屏全景微缩地图：可拖拽缩放的产品全流程全景地图，用 6 张矢量微缩真界面与有向贝塞尔弧线串起主路径和异常兜底分支，悬停流粒子、点击放大检视内部控件。 | 多屏产品设计评审与验收全景图、用户旅程与异常兜底分支梳理、复杂工作流交互说明书与交接总览地图 | 可参考 |
| [cosmos-dark-matrix/index.html](cosmos-dark-matrix/index.html) | 杉浦黑底尺度矩阵：以《全宇宙誌》黑底造本法则排布 18 枚对数尺度图符，显隐骨骼线看星散与秩序切换，十字准星贯穿双轴且右下角读数卡纹丝不动。 | 跨数量级科学图谱、知识宇宙索引、编年与空间双维知识库、编辑感数据看板及需要「隐藏严密秩序的有机排布」展示场景 | 可参考 |
| [emptiness-vessel-card/index.html](emptiness-vessel-card/index.html) | 空之容器留白推演卡：同一张海报在「填满 → 极简 → 空之容器」间连续推演，附实时留白占比、视线热区模拟层与字距呼吸调节。 | 设计规范与留白美学教学页、落地页首屏密度评审、品牌视觉克制度对比展示，以及向非设计角色直观演示「简」与「空」的差异 | 可参考 |
| [angled-device-stage/index.html](angled-device-stage/index.html) | 斜切真机装裱台：一键对比「平庸居中手机框」与「斜切近景五法则」，可调切角、焦距、底屏同色纸感色盘与黄金比例辅助线。 | App Store 宣传图、产品发布落地页首屏视觉、独立开发作品集海报构图校对、设计团队截图装裱规范演示 | 可参考 |
| [kanban-swimlane-card/index.html](kanban-swimlane-card/index.html) | 轻量看板泳道卡：三列紧凑看板支持落点占位拖拽、进行中超 WIP 琥珀脉冲提醒、单列折叠窄条与窄屏平滑切列。 | 轻量迭代排期、需求流转看板、个人或小团队工作台内嵌任务板、需要克制 WIP 并发上限提醒的卡片列视图 | 可参考 |
| [sunbeam-quick-launcher/index.html](sunbeam-quick-launcher/index.html) | Sunbeam 极速动作启动器：选中带参数的动作后搜索框原地变出高亮参数胶囊槽，Tab 飞跳联动下方候选收窄，回车即出结构化回执。 | 研发与运维命令面板、SaaS 快捷动作启动器、带 1～3 个高频参数的快捷筛选/发布/调配入口、键盘优先效率工具 | 可参考 |
| [tactile-rotary-knob/index.html](tactile-rotary-knob/index.html) | 触感旋钮与护桥拨杆：精密圆锥拉丝金属旋钮配 25 颗微发光 LED 刻度、无极阻尼/12 档齿感切换、等宽液晶屏与金属护桥防误触拨杆。 | 音频合成器、专业调色/硬件控制台、AI 生成参数精调面板及需要防误触二次确认的工业感主控开关舱 | 可参考 |
| [nordic-grid-editorial/index.html](nordic-grid-editorial/index.html) | 北欧发丝网格规格陈列板：零阴影、1px 贯穿发丝线与等宽两位序号构建的北欧建筑规格陈列板，支持一键对比阴影堆叠卡改造前后。 | 工业设计产品规格目录、建筑材料样本清单、技术文档参数表、定价与方案细则对比，以及任何需要克制高级编辑秩序而非厚重阴影卡片的陈列界面 | 可参考 |
| [bezier-glyph-inspector/index.html](bezier-glyph-inspector/index.html) | 字形贝塞尔解剖台：可亲手拖拽锚点与三次贝塞尔控制柄的字形几何解剖台，实时联动曲率梳刺毛、低分像素格命中、视觉过冲辅助线与小字号预览。 | 字体设计教学与互动长文插图、矢量曲线连续性（G1/G2）科普、低分辨率屏幕字体渲染与过冲原理讲解、设计系统排版说明页 | 可参考 |
| [agent-etiquette-cards/index.html](agent-etiquette-cards/index.html) | AI 交互礼仪对照卡：四幕可实时试按的「失礼 AI vs 得体 AI」对照剧场：打字不抢焦点、把握不足标区间、改错保留原稿、等待诚实报卡点。 | AI 产品设计规范文档、Agent 交互评审工作台、提示词与界面礼仪培训页，以及需要向团队直观演示「克制式 AI 介入」与「打扰式 AI」手感差异的场景 | 可参考 |
| [depth-scroll-story/index.html](depth-scroll-story/index.html) | 深潜滚动叙事窗：自带可滚动深潜视窗与右侧精密水深/年代标尺，随向下滚动连续穿越天青至深渊光谱、浮游粒子逆速飘升，层叠揭开 4 件几何文物图鉴并藏有 4000m 发光彩蛋。 | 品牌编年史、沉浸式产品发布页、海洋/地质/考古科普长文、年度回顾与需要强空间纵深感的章节叙事视窗 | 可参考 |
| [semantic-canvas-lasso/index.html](semantic-canvas-lasso/index.html) | 语义画布套索归拢：在散落反馈便签的白板上画一圈套索，圈中卡片弹簧聚成带标题胶囊的语义簇，并拉出虚线红桥标出矛盾观点。 | 用户访谈便签整理、头脑风暴白板聚类、竞品/版本反馈归因、AI 辅助空间画布中的语义分组与观点冲突发现 | 可参考 |
| [agent-draw-annotate/index.html](agent-draw-annotate/index.html) | AI 白板回画标注：在界面草图上随手圈选或点预设问题，AI 直接用动态手绘荧光框、挪移弯箭头与 ①②③ 徽章在原画面上逐笔回画，并与底栏诊断双向点亮。 | UI 评审白板、AI 设计副驾驶、前端布局诊断、架构草图批注以及任何「直接指在画面上改」比纯文字更清楚的人机协作界面 | 可参考 |
| [ambient-companion-dock/index.html](ambient-companion-dock/index.html) | 常驻协同伙伴坞站：角落 36px 呼吸环一眼区分四态，点开原地展开三角色接力脉冲与单行速批卡，阅毕自动收拢不挡主画布。 | 文档编辑、数据巡检、方案走查等需要 AI 多角色后台协作但不希望侧栏或弹窗抢占主画布的工作区 | 可参考 |
| [micro-sound-controls/index.html](micro-sound-controls/index.html) | 声画精工微控件：棘轮转盘、磁吸滑块与机械翻盖确认键同台呈现，配实时毫秒级声波包络示波器与默认静音的纯 Web Audio 零样本合成音。 | 音频/硬件控制台、创意设计工具参数调节区、需要防误触二次确认的高危开关、以及需要向团队直观演示声画对齐微交互的产品体验台 | 可参考 |
| [wireframe-cinema-reveal/index.html](wireframe-cinema-reveal/index.html) | 电影感线框揭示：从三维透视构造网格、SVG 逐笔线框到中心光影晕染，镜头平滑回正落定为真实可交互的产品工作台。 | 产品发布页首屏主视觉、设计工程化能力演示、组件从线框原型到成品界面演变的交互叙事模块 | 可参考 |
| [directory-constellation/index.html](directory-constellation/index.html) | 目录关系星丛画布：以目录为引力环、圆面积映射模块体积的力导向星丛画布；点击或搜索节点即平滑居中点亮一跳引用链，无关节点退暗为 18% 星尘，支持目录树双栏对照。 | 代码仓库结构总览、技术架构演进图谱、文档/知识目录的引用关系探索、发布说明中的模块变更地图 | 可参考 |
| [spring-curve-reanimator/index.html](spring-curve-reanimator/index.html) | 逆向弹簧手感台：直接拖动曲线上的峰值过冲点与收敛时长手柄，反解刚度/阻尼/质量，同步驱动弹窗、滑块与卡片预览并导出 CSS linear() 与 JS 代码。 | 动效规范制定、设计师与研发对齐弹簧手感、交互原型调参工作台，以及需要将物理弹簧无缝落到纯 CSS linear(...) 或 JS rAF 引擎的场景 | 可参考 |


## 零件：反馈 / 按压 / 控件

### 跟手面板 / 方案比较 / 排版 / 动效评审

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 按钮 / 按压反馈 / press feedback / CSS / 原生 button / tap feedback / active scale | [press-feedback#buttons](press-feedback/index.html#buttons) | 缩放 0.97、100ms；原生键盘和禁用行为；无需 JavaScript 控制器，分发文件以逐项清单为准 |

### 文件 / 上传

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 完成后 Change / Download | [flood#actions](flood/index.html#actions) | 浅灰托盘。绿勾、垃圾桶、两颗按钮 |

### 批量选择 / 队列 / 工具条

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 三态复选框驱动全选 / 部分横线 / 全清 | [triage#tri-state](triage/index.html#tri-state) | 18px、圆角 4、白底 + 1px ring；checked = 灰底 + 内侧高光 + 描边对勾；`indeterminate` = 一横。点主框：有勾全清，无勾全选（源 `syncMainFromItems / onMainChange`） |
| 键盘路径 / 焦点描边 | [triage#keys](triage/index.html#keys) | j/k 移焦点行（1px 深色描边，越界夹住不丢焦点）、x 切勾选、esc 清空；焦点与鼠标点行、复选框自身走同一套状态更新函数 |
| 行折叠归档 / 队列计数递减 | [triage#archive-collapse](triage/index.html#archive-collapse) | 先量高再收到 0、右移淡出后摘节点；侧栏计数同步减。reduced-motion 直达 |

### 侧栏 / 子导航 / 合成音

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| UI 合成音 / 正弦超短包络 | [spine#sfx](spine/index.html#sfx) | pop（400→200Hz）/ tap（1200Hz）/ swoosh（600→1400Hz），惰性 AudioContext，右下角可关。源音色包「Minimal」，作者 Raphael Salaja |

### 落地 / 产品窗 / 说明

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| Source / Preview 分段滑块 | [cogito#swap](cogito/index.html#swap) | 145×26，内边距 3px，12px Medium，白滑块 `200ms cubic-bezier(0, 0, .2, 1)`。过渡只作用在滑块 |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 按钮躲开指针后认输 | [bencho#escape](bencho/index.html#escape) | 从家位置计算。`flee=(1-d/r)^2`。键盘不移动 |
| 滑块提交是变形不是交接 | [bencho#slide-confirm](bencho/index.html#slide-confirm) | 偏移在第一次移动时取。手柄变宽，右缘不动 |
| 完成后 Change / Download | [flood#actions](flood/index.html#actions) | 浅灰托盘。绿勾、垃圾桶、两颗按钮 |

### 玻璃 / 透镜

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 液态玻璃 / 折射透镜 / feDisplacementMap | [liquid-glass#stage](liquid-glass/index.html#stage) | 拖动圆角玻璃，文字弯曲；球体穿过时仍弯曲。底部 × 收到底边后变成按钮 |
| 厚边缘液态玻璃 / glasswork / 折射液态玻璃 / 自适应墨色玻璃 / liquid glass refraction | [glasswork-lens#lens](glasswork-lens/index.html#lens) | 拖动双玻璃块跨过「暖纸网格」「深海流光」「几何海报」「高对比排版」观察棱边弯折色散与自动换墨，调参后一键复制 CSS |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 做一组图标开关 | [icon-toggles#c-motion](icon-toggles/index.html#c-motion) | Motion 一行，点三枚图标看短线滑动 |
| 做整条可拖的滑块 | [icon-toggles#c-size](icon-toggles/index.html#c-size) | Size 一行，拖过右端看拉长 |
| 做开花式取色器 | [icon-toggles#slot](icon-toggles/index.html#slot) | 点左侧粉色圆点 |
| 手绘控件 / 草稿风按钮 / 钢笔线框 / sketch ui / hand drawn controls / boiling lines | [drawably-controls#sketch](drawably-controls/index.html#sketch) | 原生控件不动，背后按实际尺寸现画两遍抖线，三帧轮换；勾选、开关、滑块、输入框同一套画法 |
| 暂停订阅卡 / 暂停会员 / 订阅挽留 / pause subscription / pause plan card | [pause-plan-card#pause](pause-plan-card/index.html#pause) | 点 1、2、3 个月或拖滑块看后果联动，再点黑色按钮看卡片变矮 |

### 通用控件（essentials）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 可勾选任务项 / 待办勾选 / 划掉 / 划线完成 / checkbox / todo / checklist / strikethrough | [essentials#check](essentials/index.html#check) | 点任务行：填框、画勾、划线三步错开；多行文字逐行划完；圆形和方形两种 |
| 撤销提示条 / 可撤销操作 / undo toast / snackbar / 保存状态 / 保存失败重试 | [essentials#toast](essentials/index.html#toast) | 点归档看底部提示和倒计时细线；悬停暂停；多条叠放；甩出关闭；同步按钮演示原地更新 |

### 基础输入控件（AffectUI 首批 12 件）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 开关 / 按压拉伸开关 / 拨动开关 / switch / toggle / 设置行开关 | [switch#toggle](switch/index.html#toggle) | 按住时滑块向行进方向拉长 5px 再落位；支持设置行右置、紧凑尺寸与原生 role=switch |
| 验证码输入框 / 动态码 / otp / 2FA / SMS 自动填充 | [otp-input#code](otp-input/index.html#code) | 单 input 承载粘贴与自动填充；焦点环平滑跟格、错码轻抖清空、通过后原地变为绿色已验证胶囊 |
| 多标签输入框 / tag input / chips / 批量粘贴拆标签 | [tag-input#tags](tag-input/index.html#tags) | 回车与逗号生成胶囊、粘贴一次拆多条、重复项高亮闪烁提醒、空框连按两次退格防误删 |
| 带副文案单选框 / select / 下拉选择 / 滑动高亮 | [select#field](select/index.html#field) | 状态色点 + 双行说明选项、独立高亮条随指针与方向键连续滑动、支持首字母直达 |
| 单日选择器 / date picker / 等高日历 / 键盘选日 | [date-picker#calendar](date-picker/index.html#calendar) | 固定 6 周 42 格零高度抖动、今日强调圆点、切月左右滑入与方向键/PageUp/Down 完整导航 |
| 智能时刻选择器 / time picker / 自然时间解析 | [time-picker#field](time-picker/index.html#field) | 直接输入 930、9:30 pm 或 下午3:30 自动解析格式化，展开步进列表带顺滑高亮与 12/24 小时制 |
| 分组筛选与胶囊条 / filter menu / 多维过滤 | [filter-menu#panel](filter-menu/index.html#panel) | 已选条件汇总置顶为可单删胶囊与一键清空，下方可折叠分组复选与树状方向键快捷键 |
| 延时预览悬浮卡 / hover card / 悬停名片预览 | [hover-card#preview](hover-card/index.html#preview) | 指针停留延时展开防扫过乱闪，移入卡片保持打开，触控隔离且支持键盘聚焦与 Esc 收起 |
| 定位右键菜单 / context menu / 上下文子菜单 | [context-menu#surface](context-menu/index.html#surface) | 右键坐标原地弹出并自动避边翻转，含滑动高亮条、悬停子菜单、keepOpen 复选、快捷键与高危红项 |
| 可搜索多选下拉框 / combobox / 选人框 / 即时新建 | [combobox#picker](combobox/index.html#picker) | 分组搜索与关键词高亮、头像胶囊超上限折为 +N、无匹配时底部即时新建行与两步退格移除 |
| 日期范围选择器 / date range picker / 双月历对比 | [date-range-picker#range](date-range-picker/index.html#range) | 左侧快捷预设 + 右侧双月历悬停实时预览，支持上一周期/去年同期淡蓝对比带与窄屏自动切单月 |
| 类表格数据网格 / data table / 原地编辑表格 | [data-table#grid](data-table/index.html#grid) | 单元格与矩形框选、双击原地编辑与彩色标签选择、列头排序、TSV 复制粘贴与 100 步撤销重做 |
| 带单位步进数值框 / number input / 步进器 / 计数器 | [number-input#field](number-input/index.html#field) | 按住 −/+ 连发步进、PageUp/Down 十倍步长、单位后缀与失焦千分位边界钳制 |
| 联动轻提示 / tooltip / 工具提示 / 快捷键提示 | [tooltip#hint](tooltip/index.html#hint) | 首个悬停延时出现防乱闪、320ms 内相邻图标零延时切换、内置等宽快捷键并支持 Esc 收起 |
| 可拖拽分栏面板 / resizable / split pane / 分隔条 | [resizable#panes](resizable/index.html#panes) | 水平/竖直双方向拖拽、实时百分比、拖过半自动折叠、双击复原与方向键回车无障碍控制 |
| 防抖动分页器 / pagination / 翻页条 / 每页条数 | [pagination#bar](pagination/index.html#bar) | 固定 7 槽位与等宽数字防按钮跳位、窄屏自动切紧凑态、切换每页条数保持当前首行不迷路 |
| 星级与赞踩评分 / rating / stars / thumbs / 半星只读 | [rating#score](rating/index.html#score) | 悬停预览星数、再点已选星清零、半星只读展示与赞踩切换，radiogroup 单一 Tab 焦点位 |
| 多步骤引导表单 / stepper form / wizard / 向导 | [stepper-form#wizard](stepper-form/index.html#wizard) | 顶部进度条打钩回跳、方向滑入切步、行内校验轻抖、终步核对单行修改直达与绿色成功态 |
| 叠层通知卡堆 / notification stack / 公告队列 | [notification-stack#cards](notification-stack/index.html#cards) | 三层纵深露边叠放、一次只聚焦前卡，忽略后滑出离场由后卡补位并支持清空重置 |
| 自绘勾选进度清单 / progress tracker / 新手清单 | [progress-tracker#checklist](progress-tracker/index.html#checklist) | 进度条联动 SVG 路径自绘对勾与删除线，全完转绿并支持自动轮播演示 |
| 互动数字滚动胶囊 / reaction bar / 点赞转发胶囊 | [reaction-bar#pill](reaction-bar/index.html#pill) | 赞/评/转/分享收进单枚胶囊，图标弹跳着色且计数按增减方向逐位滚动 |
| 防闪烁骨架屏 / skeleton / 加载占位 / 零跳动 | [skeleton#loader](skeleton/index.html#loader) | 全卡相干统一扫光、20px 真实行盒锁高，切回真实内容像素级零布局跳动 |


## 零件：面板 / 抽屉 / 弹层

### 跟手面板 / 方案比较 / 排版 / 动效评审

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 原生拖动面板 / 源码分发 / 多实例 / 销毁清理 | [drag-panel#panel](drag-panel/index.html#panel) | 正式源码在此目录。刚度 490、阻尼 42；嵌入式两段停靠；分发快照由 design-parts-mcp 构建，不手改快照 |

### 批量选择 / 队列 / 工具条

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 黑舞台 + 540 方框 + 框下 meta | [triage#frame-plate](triage/index.html#frame-plate) | 黑底一格 68px 极淡网格。框下 meta：`UI EXPERIMENT · 批量选择`、字体/图标标注、三色票 #F6F8FC / #868FA0 / #202124 点击复制（亮色 tooltip 出十六进制）、右下外链箭头 |
| 深色 tooltip / 缩放淡入 | [triage#tooltip](triage/index.html#tooltip) | 按钮的兄弟 span。`scale .95→1 + opacity`，origin bottom，180ms，非瞬跳 |

### 纸 / 手势 / 跟手

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 两档下拉：拆开，再吞进抽屉 | [paper-echo#return](paper-echo/index.html#return) | 过 28px 拆开。过 108px 缩小进抽屉 |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 药丸即面板 | [bencho#liq-create](bencho/index.html#liq-create) | 先缩再铺开。行延迟 70+i×38。点可见盒外关闭 |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 确认识别结果的抽屉 | [food-diary-timeline#sheet](food-diary-timeline/index.html#sheet) | 点相机按钮后 |
| 方向键提前露出下一项 / keyboard navigation / 方向键 | [list-peek#view](list-peek/index.html#view) | 面板里连按向下 |
| 滑出摘录面板、高亮写进摘录 | [transcript-reader#panel](transcript-reader/index.html#panel) | 右边，点右上角最右的按钮 |
| 橡皮筋抽屉 / 惯性多档抽屉 / rubber band drawer | [rubber-band-drawer#drawer](rubber-band-drawer/index.html#drawer) | 往上拽过头、下甩跨档、回弹中接住 |

### 通用控件（essentials）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 弹出菜单 / popover / 下拉菜单 / 更多操作 / dropdown menu / context menu | [essentials#popover](essentials/index.html#popover) | 点 ⋯：菜单从按钮的角以 0.95 进场，放不下自动翻转；方向键、首字母、Esc |
| 命令面板 / command palette / ⌘K / 快捷键 / 键帽 / 模糊搜索 / 命中高亮 | [essentials#palette](essentials/index.html#palette) | ⌘K 唤起；边打边筛并标出命中的字；回车执行；浮层和内嵌两种形态 |


## 零件：列表 / 选择 / 文件

### 文件 / 上传

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 拖文件 / 投放区 / drop zone / 选文件上传 | [minifolio#drop](minifolio/index.html#drop) | 虚线框。Choose file or drag & drop。上限 5MB。点选或拖入，文件留在这台电脑 |
| 上传失败 / Try Again / 文件错误态 | [minifolio#files](minifolio/index.html#files) | `designSystem.pdf` 3MB，红字 Upload failed + Try Again + 垃圾桶 |
| 上传成功 / 已传文件行 | [minifolio#files](minifolio/index.html#files) | `components.pdf` 1.2MB Uploaded。失败和成功必须同时在 |
| 客户端处理、文件不上网 | [minifolio](minifolio/index.html) | 整页。压缩和检查都在这台机器上 |
| 进度铺满整张卡 / 文件行灌色 / upload progress / 进度条 | [flood#card](flood/index.html#card) | 淡紫色从左变宽。细条同一百分比。0% 仍留 16px |
| 轻图台 / 图片压缩 / 去底 / 白底转透明 / 装裱 / 粒子解构 / PNG 量化 / compress images | [compress-images#compressor](compress-images/index.html#compressor) | 暖白浮窗三刀片（压缩/去底/装裱），支持 Cmd+V/Cmd+C、粒子旋散压图、暗房 2× 对比、通道去底裁边、流体光场与 iPhone 16 Pro 装裱及批量配方 |

### 文件夹 / 档案 / 容量

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 叠在一起的文件夹卡 / fan stack | [minifolio#stack](minifolio/index.html#stack) | Images 248。悬停时后方卡片让开。点击切换一叠 |
| 容量条 / storage bar / 已用空间 | [minifolio#storage](minifolio/index.html#storage) | 97 / 128 GB。Photos 48、Documents 13、Videos 26、Sounds 10。条子进场会长 |

### 批量选择 / 队列 / 工具条

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 勾选才浮现的批量操作条 | [triage#toolbar](triage/index.html#toolbar) | 有勾 `display:flex` + 子项 40ms 错峰上升（源同名 reveal，0.4s spring），全取消收回。条内含「已选 N 项」mono 读数 |
| 行结构 / hover 浅底 / 来源头像点 / bulk select / multi-select | [triage#row](triage/index.html#row) | 行 = 复选框 + 域名首字母圆点（颜色按域名稳定散列）+ 命题 + meta 读数；hover #E8EDF7 过渡，勾选反色 #202124 |

### 纸 / 手势 / 跟手

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 3D 折角 / 纸背 / 字被盖住 | [paper-echo#fold](paper-echo/index.html#fold) | 角 `rotate3d`。过 0.42 折住，不够弹回。闲时角呼吸。两折成飞机。文件夹翻页见本机研究笔记，挂接设计资料后可用 `design-parts get mosby` 查询 |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 按日期串起的时间线 | [food-diary-timeline#tl](food-diary-timeline/index.html#tl) | 主页列表 |
| 让定高列表露出半行 | [list-peek#pal](list-peek/index.html#pal) | ⌘K 打开的面板底边 |
| 给滚动列表加渐隐 | [icon-toggles#scroll](icon-toggles/index.html#scroll) | 滚动设置列表看顶底 |
| 磨砂玻璃收纳夹扇 / 手牌展开 / glass folder fan | [glass-folder-fan#fan](glass-folder-fan/index.html#fan) | 点开文件夹，抽一张换到最前 |
| 中间截断 / 长名称缩略 / middle truncation | [middle-truncate#list](middle-truncate/index.html#list) | 拖卡片变窄，对比末尾省略 |

### 通用控件（essentials）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 列表详情 / master-detail / 列表推入 / 侧滑返回 / 双栏 / split view | [essentials#detail](essentials/index.html#detail) | 点一行推入详情，按住往右拖返回；宽度够时变左右双栏 |


## 零件：引用 / 出处 / 阅读

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 让引用和来源对应起来 / 引用互亮 / 出处对应 / citation highlight | [rag-flow#docs](rag-flow/index.html#docs) | 悬停正文里的序号 2，看来源行光晕 |
| 逐步展开来源结果 | [ai-trace-view#list](ai-trace-view/index.html#list) | 缩进的步骤和卡片 |
| 选中文字后出现操作 | [highlight-ask-landing#tb](highlight-ask-landing/index.html#tb) | 阅读页选中任意文字 |
| 回答和原文对照阅读 | [highlight-ask-landing#margin](highlight-ask-landing/index.html#margin) | 点 Explain 看页边卡片 |
| 长文的位置和批注分布 | [highlight-ask-landing#ruler](highlight-ask-landing/index.html#ruler) | 阅读页左侧竖条 |
| 阅读主题和排版设置 | [highlight-ask-landing#aa](highlight-ask-landing/index.html#aa) | 点右上 Aa，切 Look 和 Text |
| 汇总问答和高亮 | [highlight-ask-landing#nb](highlight-ask-landing/index.html#nb) | 点右上 Notebook |
| 阅读设置列 | [transcript-reader#tools](transcript-reader/index.html#tools) | 右上角，鼠标移进页面后点 Aa |

### AI 轨迹与贴纸（trace / die-cut）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 来源标签 / 引用 chip / 正文里的出处 / citation chip / source tag | [trace](trace/index.html#chip) | 3.5% 黑底、圆角 6、图标 + 名字；正文里缩一号夹在句末 |


## 零件：AI 过程 / 流式 / 进度

### 批量选择 / 队列 / 工具条

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 状态片脉动 / 派发后呼吸 | [triage#toolbar](triage/index.html#toolbar) | 点「派发核查」状态片变「排查中」+ 1.8s 呼吸。reduced-motion 无脉动 |

### 落地 / 产品窗 / 说明

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| how-it-works / 三步不要三个图标 | [minifolio](minifolio/index.html) | 三张正在工作的产品卡对应三步 |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 进度铺满整张卡 / upload progress / 进度条 | [flood#card](flood/index.html#card) | 灌色从左变宽。细条同一百分比。0% 最小宽 16px |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 把多步任务拆成可见阶段 | [rag-flow#pipeline](rag-flow/index.html#pipeline) | 整张卡片按 Run pipeline 看走动 |
| 流式输出正文 | [rag-flow#answer](rag-flow/index.html#answer) | Generate 阶段的正文和光标 |
| 显示累计耗时 | [rag-flow#clock](rag-flow/index.html#clock) | 右上角胶囊 |
| 显示当前步骤 | [ai-trace-view#top](ai-trace-view/index.html#top) | 最上面一行 |
| 流式显示结构化答案 | [ai-trace-view#sum](ai-trace-view/index.html#sum) | 下方的小标题和列表 |
| 用输入框本身表达加载 | [highlight-ask-landing#go](highlight-ask-landing/index.html#go) | 粘贴链接后按 Read |
| 拖时间戳跳进度、进度线和当前句 | [transcript-reader#list](transcript-reader/index.html#list) | 中间的转录稿，鼠标放到左边时间戳上下拖 |

### AI 轨迹与贴纸（trace / die-cut）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 正在运行的一行 / 扫光 / shimmer text | [trace](trace/index.html#sweep) | 一道 28% 的淡带从右往左扫过正常字色，chip 里的图标一起变淡。用 mask，不用 background-clip |
| Agent 当前在做什么 / 实时状态行 / 进度一句话 | [trace](trace/index.html#live-head) | Working on it → 当前步骤文字 → Ran 2 searches and read 3 sources + 图标叠片 |
| 工具调用结果卡 / 搜索结果预览 / +N more | [trace](trace/index.html#card) | 比底亮一档的灰卡，白分隔线；前导位放未读点、字母头像、PR / 工单状态 |
| 答案逐词出现 / 流式输出 / 过程收成摘要 | [trace](trace/index.html#stream) | 按词淡入，chip / code / 链接整块出；写完后步骤列表收成一行，模糊淡入 |

### AI 交互安全与协作组件

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 工具审批 / 权限确认 / tool approval / confirmation | [tool-approval#card](tool-approval/index.html#card) | 风险分级徽章、参数折叠明细、三态决策与快捷键、结果回执带 |
| 改动对比 / 代码补丁 / diff 预览 / patch view | [diff-preview#view](diff-preview/index.html#view) | unified diff 解析、增删行统计、统一/并排自适应、逐块接受与拒绝 |
| 检查点 / 会话回退 / checkpoint / rollback | [checkpoint-rollback#bar](checkpoint-rollback/index.html#bar) | 时间线存档点条、受影响文件与消息数、原地确认与撤销回退 |
| 执行计划 / 计划卡 / plan card / pre-run plan | [plan-checklist#card](plan-checklist/index.html#card) | 可折叠多步计划卡、四态步骤、进度条、执行前单项跳过与恢复 |
| 推理强度 / 模型切换 / reasoning effort / model selector | [reasoning-effort#picker](reasoning-effort/index.html#picker) | 紧凑入口按钮 + 锚定浮层、快速/标准/深度三档与速度提示、方向键与 Esc 焦点返还 |
| 追问建议 / 消息反馈 / prompt suggestions / feedback bar | [prompt-suggestions#strip](prompt-suggestions/index.html#strip) | 追问胶囊行、复制/重试/赞踩操作栏、点踩原地展开轻量原因标签 |
| 多 Agent 树 / 子代理树 / agent tree / subagent tree | [agent-tree#tree](agent-tree/index.html#tree) | 层级导轨线、四态状态点、等宽耗时数字、WAI-ARIA 方向键树形导航 |
| 语音在听态 / 语音转写 / voice listening / speech bar | [voice-listening#bar](voice-listening/index.html#bar) | 12 根声波条（模拟振幅 + AnalyserNode 钩子）、关键词底色标注与确认发送 |
| 贴边唤起 / 待命胶囊 / ambient summon / edge pill | [ambient-summon#pill](ambient-summon/index.html#pill) | 贴边待命胶囊、单条可忽略轻建议、原地快捷动作面板与 Esc 归位 |
| 运行中打断 / 手动接管 / interrupt / handoff | [interrupt-handoff#bar](interrupt-handoff/index.html#bar) | 插话纠偏输入框、带上下文的手动接管带、交回助手续跑回执 |
| 待决收件箱 / 多条待拍板 / decision inbox | [decision-inbox#queue](decision-inbox/index.html#queue) | 轻托盘顶栏待决计数、绿勾回执停顿退场、下方折叠项自动顶开与清空复位 |
| 对话输入框 / 多能力发送框 / chat composer | [chat-composer#box](chat-composer/index.html#box) | 上层写作白卡（权限模式/模型/语音/发送）配下层目录与外部工具连接托盘 |
| 自主权限 / 信任档位 / autonomy dial | [autonomy-dial#control](autonomy-dial/index.html#control) | 三档分段实时重分自动执行与先问再做清单，不可逆操作挂锁保护 |
| 运行中纠偏 / 排下一步或插队 / agent steering | [agent-steering#steer](agent-steering/index.html#steer) | 步骤执行队列配双力度纠偏输入（Enter 排下一步 / ⌘+Enter 立即插队） |
| 提示词历史 / 对话分叉轨 / prompt history | [prompt-history#rail](prompt-history/index.html#rail) | 纵轨展示提示词、产物标签与费用，原地改写分出新分支且旧分支随时切回 |
| 单题决策卡 / 数字键选方案 / decision card | [decision-card#ask](decision-card/index.html#ask) | 编号选项卡配推荐标记、聚焦数字键 1–4 直选、自定义输入与稍后处理 |
| 后台任务箱 / 异步审批重试 / agent inbox | [agent-inbox#list](agent-inbox/index.html#list) | 五态计件筛选标签、手风琴展开步骤轨迹、就地批准拒绝与失败重试 |
| 变更账本 / 级联撤销 / agent ledger | [agent-ledger#undo](agent-ledger/index.html#undo) | 悬停撤销高亮传递依赖的下游变更，不可逆外发项标红警示且回滚时诚实跳过 |
| 长期记忆管理 / 撤销遗忘 / memory panel | [memory-panel#manage](memory-panel/index.html#manage) | 总开关暂停读写不删库、按类筛选、原地改写、单条暂停与底栏撤销遗忘 |
| 原文溯源核对 / 抽取校对 / extraction review | [extraction-review#verify](extraction-review/index.html#verify) | 左文右字段点选双向溯源高亮，一键判准确或标错并自动写入失败样例库 |
| 键盘快审台 / 风险审核队列 / review center | [review-center#queue](review-center/index.html#queue) | 左队列右检视标出存疑片段，A/E/R/S 单键快审并自动切至下一待审项 |
| 行内变量模板库 / 提示词库 / prompt library | [prompt-library#vars](prompt-library/index.html#vars) | 左搜模板右栏句中直接填空，底栏实时拼装预览、估 Token 与防漏填闸门 |
| 协同评论串 / 折叠执行明细 / comment thread | [comment-thread#reply](comment-thread/index.html#reply) | 灰托盘消息流、/edit 命令高亮、绿勾 L 形树状折叠明细与异步思考回复 |
| 邮件草稿审校 / 语气切换 / email draft | [email-draft#review](email-draft/index.html#review) | 业务单号托盘、收件人下拉、附件删恢复、三档语气改写与可撤销发送回执 |
| 置信度建议卡 / 备选方案 / smart recommendation | [smart-recommendation#card](smart-recommendation/index.html#card) | 折叠理由白卡、三格信号把握度（琥珀/蓝/绿）、备选弹层切换与采纳撤销 |
| 离线动态摘要 / 回归简报 / away summary | [away-summary#recap](away-summary/index.html#recap) | 离开时长、待拍板→失败→完成排序配单行动作，点「知道了」折成一行分割线 |
| 后台状态胶囊 / 进度环启停 / running now | [running-now#pill](running-now/index.html#pill) | 顶栏运行与待处理胶囊、固定行序任务进度环、就地暂停继续与待确认直达 |
| 文档多光标 / 协同建议 / agent cursors | [agent-cursors#collab](agent-cursors/index.html#collab) | 具名彩色光标标签、行内建议逐条或全部采纳与页边代码批注一键应用 |
| 分支合流图 / 并行上下文 / agent branches | [agent-branches#graph](agent-branches/index.html#graph) | Git 式彩色分叉与汇合曲线、主控虚线等待及底部 200k 上下文占用对比 |
| 并行泳道轴 / 泳道审批 / agent lanes | [agent-lanes#timeline](agent-lanes/index.html#timeline) | 每 Agent 独立时间泳道对齐「现在」、交接标记与待确认任务块就地批准 |
| 分支冲突对照 / 多分支合并 / conflict radar | [conflict-radar#grid](conflict-radar/index.html#grid) | 文件×分支重叠标注、点击并排选一句话改法保留，清零冲突后解锁合并 |
| 拖拽派单看板 / 负载均衡 / delegate board | [delegate-board#assign](delegate-board/index.html#assign) | 待派任务拖拽或点选指派、悬停预览新忙至时刻与队列成本及自动均衡分派 |
| 深度研究双栏 / 来源引用联动 / deep research | [deep-research-progress#split](deep-research-progress/index.html#split) | 左栏检索来源与右栏报告章节双向点亮引用关联，支持推进阶段看字数增长 |
| 原地流程编排 / If Else 分支 / flow builder | [flow-builder#editor](flow-builder/index.html#editor) | 纵轴串联与连线 + 原地插节点、命名条件双分支及选分支逐步亮光试运行 |
| 限流排期器 / 错峰打散 / rate limit planner | [rate-limit-planner#schedule](rate-limit-planner/index.html#schedule) | 日负载曲线配红虚线限额与斜线超限区、拖动或微调任务条及一键自动打散 |
| 调用浏览器 / 访达视图 / agent finder | [agent-finder#browser](agent-finder/index.html#browser) | 目录=代理、文档=调用，支持图标/列表双视图、筛选与右侧入参返回预览 |
| 火焰图 / 调用栈剖析 / agent flame graph | [agent-flame-graph#flame](agent-flame-graph/index.html#flame) | 按耗时/Token/费用编码色块宽，点块放大钻入配面包屑与跨层搜索高亮 |
| 上下文树图 / 压缩对比 / context map | [context-map#treemap](context-map/index.html#treemap) | 面积比例展示各类上下文块与斜线空闲区，一键对比压缩前后释放容量 |
| 成本瀑布 / 费用拆解 / cost waterfall | [cost-waterfall#breakdown](cost-waterfall/index.html#breakdown) | 阶梯累加瀑布条与最高开销步骤汇总，支持费用与 Token 口径一键切换 |
| 降级回退链 / 主备切换 / fallback chain | [fallback-chain#route](fallback-chain/index.html#route) | 按顺位展示多供应商尝试结果，失败标红断开、成功接管亮绿且支持重放 |
| 模型网关路由 / 综合单价 / model router | [model-router#gateway](model-router/index.html#gateway) | 切省成本/均衡/高质量策略改变 SVG 线宽与综合单价，确认后发布新版本 |
| 代码库热图 / 编辑碰撞 / repo map | [repo-map#treemap](repo-map/index.html#treemap) | 按行数映射目录文件面积，按编程代理着标筛选并预警双代理同改文件 |
| 安全护栏漏斗 / 单次放行 / guardrail funnel | [guardrail-funnel#stages](guardrail-funnel/index.html#stages) | 居中收窄漏斗统计各层拦截留存率，点层查真实样例并支持单次放行 |
| 评测淘汰赛 / 两两对决 / judge bracket | [judge-bracket#match](judge-bracket/index.html#match) | 半决赛→决赛对阵图配双答并排代码与评委理由，逐场裁决晋级至冠军 |
| 检索重排 / Top-K 截断线 / rerank list | [rerank-list#cutoff](rerank-list/index.html#cutoff) | 切换向量初筛与重排精排看名次升降（↑/↓），可调蓝虚线送入提示词边界 |
| 根因假设树 / 逻辑门排障 / root cause tree | [root-cause-tree#fault](root-cause-tree/index.html#fault) | OR/AND 逻辑门串联候选假设，逐步排查排除非根因并点亮真凶因果链 |
| Token 流向 / 损耗归因 / token flow | [token-flow#sankey](token-flow/index.html#sankey) | 三列梳理输入→模型→交付/重试/取消流向，点选卡片联动追溯并显损耗比 |
| DevTools 调用表 / JSON 检视 / tool calls network | [tool-calls-network#devtools](tool-calls-network/index.html#devtools) | 四态筛选、搜索、耗时排序、迷你瀑布条与底部请求/返回 JSON 双页签检视 |
| 调用链瀑布 / 瓶颈定位 / trace waterfall | [trace-waterfall#spans](trace-waterfall/index.html#spans) | 层级缩进时间轴瀑布条、自动标出最慢叶节点瓶颈并支持折叠深层调用 |
| 语音状态光效 / 语音输入框辉光 / voice glow | [voice-orb-states#glow](voice-orb-states/index.html#glow) | 输入框底部光丘随音量起伏，处理中收窄左右扫动，五种画法可换 |
| 流式回答效果对比 / streaming text | [stream-text-styles#play](stream-text-styles/index.html#play) | 五种流式效果切换与并排对比，下方滑块调节奏 |


## 零件：导航 / 切换 / 目录

### 跟手面板 / 方案比较 / 排版 / 动效评审

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 暖米色纸底 + 圆润白卡 + 3D 图标底座 | [someday#stage](someday/index.html#stage) | 纸底 `#F1EADD`、白卡 `#FFFEFA`（32pt 圆角）、58pt 纯白圆底托 46pt Fluent Emoji 3D 图标、底部三态胶囊 `#nav` |

### 侧栏 / 子导航 / 合成音

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 滑动光点 / 当前项指示 | [spine#dot](spine/index.html#dot) | 6px primary 圆 + 辉光，translate 三档 0/37/74px；初次落位 instant（`data-instant` + `offsetHeight` reflow），已显示才 0.2s 滑动；点叶子 `data-current` 迁移 |

### 落地 / 产品窗 / 说明

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 源码与预览叠在同一产品窗口 | [cogito#swap](cogito/index.html#swap) | Source / Preview 分段控件 200ms；两张 2212×1746 PNG 叠层，图片无淡入。显示框高度为宽度的 64.5% |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 组件库首页 / 目录即实机 | [bencho#grid](bencho/index.html#grid) | 三列，间距 12px。卡片 472×约 300–364，圆角 28px，底 `rgba(23,24,26,.06)`。29 张均可点 |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 选中段撑开的分段控件 | [food-diary-timeline#tabs](food-diary-timeline/index.html#tabs) | 顶部五个图标 |
| 目录跟随播放和屏幕 | [transcript-reader#toc](transcript-reader/index.html#toc) | 左边的章节 |
| 回到当前位置胶囊 / jump to live / scroll anchoring | [transcript-reader#now](transcript-reader/index.html#now) | 滚动正文后底部出现 |
| 悬停加粗不撑宽 / 可变字体 GRAD / bold on hover without layout shift | [grad-nav-hover#nav](grad-nav-hover/index.html#nav) | 左右对照悬停，看邻居挤动读数 |

### 通用控件（essentials）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 分段控件 / segmented control / 滑块切换 / 状态筛选页签 / pill tabs | [essentials#segmented](essentials/index.html#segmented) | 滑块平移 240ms；按住滑块可拖，越界阻尼；滑块和下划线两种样式 |
| 多方案对比 / 方案切换 / 备选版本 / compare / alternatives / 并排对比 | [essentials#compare](essentials/index.html#compare) | 页签或左右拖切换三版草稿；高度不跳；底部采用按钮；可切并排 |


## 零件：拖动 / 手势 / 物理

### 侧栏 / 子导航 / 合成音

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 脊柱条 / 悬停跟手三档高度 | [spine#spine](spine/index.html#spine) | 子导航左缘 10px 宽条，`--bar-height` 注册 `@property` 才能过渡；三档 10/47/84px，升高 0.3s spring、缩没 0.1s ease-in-out；`pointerleave` 先 `commitStyles()` 再 `cancel()` 防跳变 |

### 纸 / 手势 / 跟手

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 碎片拖到纸上，松手吞没，纸上长出标记 | [paper-echo#compose](paper-echo/index.html#compose) | 飞向纸心缩到 0.15，420ms 从中心长出来 |
| 圆角卡变成尖头，沿脊撕开 | [paper-echo#dive](paper-echo/index.html#dive) | 10 点多边形。0.4 折，再 0.6 成标枪。盖满后左右撕 |
| 弹弓 / 过线橡胶筋 / 体积守恒 squash | [paper-echo#sling](paper-echo/index.html#sling) | 皮筋 SVG 跟手。拉不够弹回 |
| 过阈值才提交 / 手势不换物件 | [paper-echo](paper-echo/index.html) | 整页语法。达到阈值才提交，未达到则 `snap` 回去。单击不算提交 |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 点选芯片、邻居被推开 | [bencho#magnet-select](bencho/index.html#magnet-select) | GROW / ROOM / AURA。衰减用 exp。远芯片每步晚 22ms |
| 填充有质量的滑条 | [bencho#slosh](bencho/index.html#slosh) | 手柄跟手。填充是第二根弹簧。弯月用 clip-path |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 餐盘物理玩法 | [food-diary-timeline#stage](food-diary-timeline/index.html#stage) | Keep 之后的翻滚页 |
| 调数值并同步回句子 | [thought-preview#row](thought-preview/index.html#row) | 横向拖 24，或点 space/xl 展开 |
| 帮手光标 / 跟随光标 / 点一下拿起双击放下 / 晃动丢弃 | [carry-along#carry](carry-along/index.html#carry) | 卡片用欠阻尼弹簧追指针、按横向速度倾斜；键盘 Enter 拿起放下、Backspace 丢弃 |

### 通用控件（essentials）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 日程时间轴 / 日历日视图 / 排程 / 拖动改时间 / schedule / calendar day view / time blocking | [essentials#timeline](essentials/index.html#timeline) | 上下拖日程块，虚线框按 15 分钟标落点；拖底边改时长；重叠并排 |


## 零件：转场 / 进场 / 滚动

### 侧栏 / 子导航 / 合成音

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 手风琴不对称时序 / aria-expanded + inert | [spine#accordion](spine/index.html#accordion) | 点「任务」展开 300ms `ease-spring`、收起 200ms `ease-in-out`；高度 `0→auto` 过渡靠 `interpolate-size:allow-keywords`；箭头 `-rotate-90` 转正，子容器 `inert` 联动 |

### 纸 / 手势 / 跟手

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 同槽交接 / 飞机缩封皮长 | [paper-echo#return](paper-echo/index.html#return) | 同一中心 slot-in / slot-out。底线 ink-draw |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 搜索盒从圆变成条 | [bencho#seek](bencho/index.html#seek) | 一个物体。关闭 44、打开 320，镜头 inset 13，先压 90ms |

### 玻璃 / 透镜

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 玻璃收成 FAB | [liquid-glass#fab](liquid-glass/index.html#fab) | 500ms 收起，600ms 展开。圆角随边长变化 |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 让选择器就地展开 | [icon-toggles#c-palette](icon-toggles/index.html#c-palette) | Palette 一行，点右侧箭头 |
| 用翻页显示更多色块 | [icon-toggles#c-color](icon-toggles/index.html#c-color) | Color 一行，点上下箭头 |
| 用一句话演示产品动作的落地页 | [highlight-ask-landing#hero](highlight-ask-landing/index.html#hero) | 落地页标语的划线入场 |
| 在输入框内展开确认区 | [thought-preview#drawer](thought-preview/index.html#drawer) | 打完整句后看输入卡向上长 |
| 预览改动影响到的区域 | [thought-preview#prev](thought-preview/index.html#prev) | 展开色阶点 8，看斜线带变窄 |

### AI 轨迹与贴纸（trace / die-cut）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 多步结果太长 / 只开最近几张 / 手风琴自动收 | [trace](trace/index.html#window) | 新卡展开的同一帧收起倒数第三张，`grid-template-rows 0fr→1fr` 340ms |


## 零件：图表 / 画布 / 图解

### 数据图表与代码工具（AffectUI 批次 1.2）

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 轻着色代码块 / code block / 语法高亮 / 行号吸顶 | [code-block#snippet](code-block/index.html#snippet) | 零依赖多语言着色、横向滚动时行号 sticky 吸顶、区间高亮行与一键复制变勾 |
| 数字滚动指标卡 / stat card / KPI 卡 / 反向极性 | [stat-card#kpi](stat-card/index.html#kpi) | 7D/30D 周期切换、支持越低越好极性翻转的涨跌徽章与内嵌面积/迷你柱微图 |
| 多形态趋势图 / trend chart / 折线面积双柱环比 | [trend-chart#chart](trend-chart/index.html#chart) | 同数据一键切折线/面积/双柱、叠加虚线上期基线与随指针垂直准星底栏读数 |
| 交互堆叠拆解图 / breakdown chart / 图表联动 | [breakdown-chart#stacked](breakdown-chart/index.html#stacked) | 指标与分项选择器、堆叠柱图与明细表双向悬停高亮，窄屏表内横滚零溢出 |
| 紧凑占比排行卡 / compact breakdown / 分段比例条 | [compact-breakdown#card](compact-breakdown/index.html#card) | 总额涨幅 + 7px 分段比例条 + 切周期自动降序重排，条段与排行行双向聚焦 |
| 实时计量渐变柱图 / metering chart / 按日 API 计费 | [metering-chart#daily](metering-chart/index.html#daily) | 蓝紫渐变日柱配右端持续递增的今日脉冲柱，悬停底栏展示单日来源占比 |
| 分厂商模型用量图 / model usage / AI 账单统计 | [model-usage#providers](model-usage/index.html#providers) | 按厂商聚合的同色阶模型堆叠柱，切 Token/费用/请求数并点击筛选任务用途 |
| A/B 实验对比卡 / experiment card / 变体选胜 | [experiment-card#ab](experiment-card/index.html#ab) | 切指标自动翻转极性并联动左上微柱，点击变体直接锁定胜出方案且支持撤销 |
| 发光折线图 / 渐变面积图 / glow chart | [evil-charts#glow](evil-charts/index.html#glow) | 渐变描边加多层柔光，左到右揭开，指针读数与单线高亮 |
| 编辑风图示 / 流程图 / 架构图 / 时间线图 / 象限图 / 优先级矩阵 / flowchart / quadrant | [editorial-diagrams#diagram](editorial-diagrams/index.html#diagram) | 一个组件按 type 出四种图；悬停或聚焦节点只亮相关连线，进场时连线画出 |


## 零件：表现型画面 / 质感 / 字

### 文件 / 上传

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 暂停拿掉灌色 | [flood#pause](flood/index.html#pause) | 灌色透明度收到 0，细条改炭灰。Uploading 换成 Paused |

### 批量选择 / 队列 / 工具条

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 真字体本地化 / 不联网也有字 | [triage#font-local](triage/index.html#font-local) | Geist Mono woff2 落在 `fonts/`，@font-face 相对路径 + 可变字重 100–900；中文回退系统字体。打开零请求 |

### 落地 / 产品窗 / 说明

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 标题与正文同号，用字重和灰色分层 | [cogito#copy](cogito/index.html#copy) | 16px / 28px，字重 700 / 400，`#0a0a0a` / `#5c5c5c`。一处强调色 `#d9621a` |

### 纸 / 手势 / 跟手

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 字母 squash 弹出 / 一次停 | [paper-echo#pop](paper-echo/index.html#pop) | `50% 80%` 原点，560ms，间隔 55ms。副标题 clip-up。不是循环 |
| 窗灯开花 / 方块先矮再胀过再收回 | [paper-echo#sling](paper-echo/index.html#sling) | 六盏按序开，220ms 一盏。灯开完才能拉 |

### 产品片 / 发布会镜头

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 标题轮换一个词并染色 | [bencho#copy](bencho/index.html#copy) | tune / bench / share / take。色 `#2231dd / #b8431c / #7c3aed / #17181a`。字母交错 18ms，约 6s 一轮 |
| 卡片下沉而不是抬起 | [bencho#tilt](bencho/index.html#tilt) | `rx = -ny * tilt`。阴影收紧。透视在框架上 |
| 一行一根弹簧的清单 | [bencho#checklist](bencho/index.html#checklist) | 填色、勾、删线读同一个数。全部完成后从下塌 |
| 播放器开合由一个数驱动 | [bencho#sound](bencho/index.html#sound) | 宽不变，高 78→189。封面是铰链 |
| 暂停拿掉灌色 | [flood#pause](flood/index.html#pause) | 灌色透明度 0，细条 #3a3a40，Uploading → Paused |

### 玻璃 / 透镜

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 玻璃预设 | [liquid-glass#panel](liquid-glass/index.html#panel) | Simple / Thick / Frosted / Cut / Orange plexiglass |

### X 收藏复刻

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 打字时标出关键词 | [thought-preview#input](thought-preview/index.html#input) | 输入 make the side panel have 24px padding |
| 让用户消除歧义 | [thought-preview#yn](thought-preview/index.html#yn) | 点 No，再按方向键，再点 Yes |
| 视频置顶边看边读 | [transcript-reader#player](transcript-reader/index.html#player) | 中间顶部的视频 |
| 文字构景邮票 / 字组成山水 / 齿边邮票卡 / typographic landscape / stamp card | [type-landscape-stamp#stamp](type-landscape-stamp/index.html#stamp) | 按明暗底稿逐格排字，指针或方向键移动放大镜看词，打齿孔加纸纹 |
| 等距动画贴纸 / 空状态插画 / 奖励徽章 / isometric sticker | [isometric-stickers#sticker](isometric-stickers/index.html#sticker) | canvas 现画厚片和描边，10 枚贴纸、多套配色、未解锁灰态，弹跳入场后轻轻循环 |
| 光栅卡 / 变画卡 / lenticular card | [lenticular-card#flip](lenticular-card/index.html#flip) | 指针左右移动，停在中间看条纹 |
| 动效时序对照 / 进退场时长 / motion timing | [cube-motion-timing#compare](cube-motion-timing/index.html#compare) | 先点进场，再开慢放点换态 |

### 精选动效与微转场组件

| 要做 | 打开 | 看哪一块 |
|------|------|----------|
| 模糊过渡 / 自适应高度盒 / blur crossfade | [blur-crossfade#morph](blur-crossfade/index.html#morph) | 旧内容 10px 柔焦淡出、新内容锐化落位，外框平滑过渡高度与发布按钮三态 |
| 沙盘小城 / 俯视城市 / 低多边形 / 扫描范围圈 / isometric town | [sandtable-town#town](sandtable-town/index.html#town) | 暖色斜光、暖灰阴影、远景薄雾；零依赖 WebGL2 |
| 漂移网格背景 / 柔边底纹 / grid background | [grid-background#drift](grid-background/index.html#drift) | 外扩一格无缝循环漂移、椭圆径向边缘淡出与中心圆扩张显影 |
| 逐位滚动数字 / 里程表计数 / number ticker | [number-ticker#odometer](number-ticker/index.html#odometer) | 独立 0-9-0 纵列滚轮按增减方向滚动，前后缀符号不动，sr-only 完整播报 |
| 柔焦文字入场 / 逐词逐字显现 / text reveal | [text-reveal#blur](text-reveal/index.html#blur) | Intl.Segmenter 切分中英文按词或逐字从模糊上浮清晰，读屏一次读全句 |
| 3D 倾斜反光卡 / 指针高光跟随 / tilt card | [tilt-card#glare](tilt-card/index.html#glare) | rAF 驱动 10° 内透视倾斜与高光游走，离场微过冲回正，触屏自动停用 |
| 句中开窗开场 / 弧形片墙 / portal intro / reel wall | [snapcn-motion#motion](snapcn-motion/index.html#motion) | 句中小图撑满全屏并打出标题；大半径 3D 圆环上的竖版片墙缓缓转动 |
| 暖色着色器背景 / 玻璃拱 / 点阵波 / shader background | [shader-surfaces#surfaces](shader-surfaces/index.html#surfaces) | 四种 WebGL2 材质可调配色、速度、强度、颗粒，不支持时退回静态渐变 |
| 逐行遮罩揭示 / line mask reveal / split text | [line-mask-reveal#reveal](line-mask-reveal/index.html#reveal) | 按行、词、字从遮罩里升起，换行位置与静止时一致 |
| 光丝字形 / PRO Threads / 光丝着色器 / thread typography | [pro-threads#threads](pro-threads/index.html#threads) | 单次 WebGL2 片元着色器实时织出 A–Z 光丝字母，内置 9 套色板、自定义短词与速度控制，无 WebGL 退回矢量静帧 |
| AI 状态加载器 / Agent 加载动画 / 单曲线变形指示器 / agent loaders | [agent-loaders#loaders](agent-loaders/index.html#loaders) | 切思考/检索/工具调用/写入/等待/完成/异常观察 520ms 连续变形与终态落笔，支持全态并排与 10 套曲线族切换 |
| AI 生图等待 / 点阵生图显影 / 扩散去噪过渡 / image loading / image gen loading | [image-gen-loading#reveal](image-gen-loading/index.html#reveal) | 切 9×9 点阵与显影组合、画幅和等待时长（0.2s 跳过点阵），点暂停后拖滑轨逐帧细看半调生长、边缘折射与冲击波 |
| 级联菜单 / 多级菜单 / 安全三角区 / cascade menu / safe triangle | [cascade-menu#menu](cascade-menu/index.html#menu) | 打开安全三角区调试层，展开子菜单后斜向移入看蓝色虚线区如何冻结兄弟行误切，切换右侧贴边看自动向左翻转 |
| 卡片删除动效 / 四种删除效果 / 灼烧羽焰碎块揭贴 / card delete fx / burn plume blocks peel | [card-delete-fx#delete](card-delete-fx/index.html#delete) | 切灼烧/羽焰/碎块/揭贴后删卡观察邻卡反应与弹簧补位，连删多张后点撤销或按 ⌘Z 即时打断恢复 |
| 滚动卡片 / 滚动驱动动效 / 叠卡飞牌封面流 / scroll cards / cover flow | [scroll-cards#scroll](scroll-cards/index.html#scroll) | 舞台内上下滚动或拖进度条，一键切叠卡、飞牌堆、定格横廊、封面流与画幅展开，随时停住并反向可逆 |
| 分层波形光 / Bento 发光卡片 / 撞色内发光 / 边缘流光点阵 / layered wave light | [layered-wave-light#wave](layered-wave-light/index.html#wave) | 悬停或聚焦从内缘分层点亮双撞色波段、绕边彗星、8×8 抖动像素与四种外场微点阵，深色加光浅色染色 |
| 拟物按钮 / 立体按键 / 按压按钮体系 / skeuomorphic buttons / tactile buttons | [skeuo-buttons#buttons](skeuo-buttons/index.html#buttons) | 主/次/幽灵/危险与图标键帽共用五层顶光材质并按字号等比缩放，长按看顶光反转与 1px 下沉，可切换扁平对照 |
| 消息气泡 / 聊天气泡材质 / 分组圆角合并 / message bubbles / chat bubble motion | [message-bubbles#bubbles](message-bubbles/index.html#bubbles) | 点「+ 连发一条」看圆角合并与尾巴 160ms 交接，点「+ AI 回复」看 5×5 点阵展开，点 × 删中间消息看弹簧补位，可切浅/深/玻璃风格 |
| ASCII 字符画 / 有序抖色 / Bayer / Floyd-Steinberg / 像素滤镜 / ascii dither | [ascii-dither#filter](ascii-dither/index.html#filter) | 切三张程序化底图与三种滤镜，拖面纱遮罩、采样强度与字号并一键对照原图 |
| 冲击波光环 / 边界折射余辉 / 棱镜色散 / shockwave glow / refraction halo | [shockwave-glow#glow](shockwave-glow/index.html#glow) | 点击画布落点或按空格释放折射光波，切换四套配色并调波速、波宽与色散 |
| 波纹避让拖拽排序 / 拖拽排序 / 邻居波纹 / drag ripple sort / drag to reorder | [drag-ripple-sort#sort](drag-ripple-sort/index.html#sort) | 拖起条目微缩抬开不挡落点线，两侧邻居按 A × 0.7^n 错峰 24ms 弹簧让位，支持 Esc/越界撤回与 Space+方向键重排 |
| 3D 翻页书本卡片 / 书本卡片 / 悬停翻页 / book flip cards / book cards | [book-flip-cards#books](book-flip-cards/index.html#books) | 静止外盒防边缘抖动、封面与内页按 A × 0.7^n 错峰弹簧扇展、双组预模糊投影交叉淡化，内置纸面/布面/文档三风格 |
| 镭射收藏卡 / 全息翻转卡 / 3D 翻转卡片 / holo card / holographic flip card | [holo-flip-card#card](holo-flip-card/index.html#card) | 划过卡面看双弹簧倾斜与星盘视差，点击或回车 180° 翻转看实厚边与防伪圆章，切换六种光学质感 |
| 3D 环形卡片 / 景深轮播 / 流体渐变轮播 / ring cards / depth carousel | [ring-depth-cards#ring](ring-depth-cards/index.html#ring) | 拖拽、滚轮、方向键或点击侧卡将卡片拉到正中，切顶部「内环折射 / 外环景深」看曲率变形与波状翻面 |
| 弹性入场 / 微过冲 / 错峰柔焦 / 入场动效对照 / elastic entrances | [elastic-entrances#enter](elastic-entrances/index.html#enter) | 切 0.25× 慢放点重播，切换卡片/按钮/徽章/列表并拖动滑块看曲线过冲与层间错峰 |
| 数字变化动效 / 滚轮 / 翻牌 / 模糊切换 / 弹跳计数 / number transitions | [number-transitions#modes](number-transitions/index.html#modes) | 点 ±1/±100/跨格式/随机数值同屏对比六种数字手感，点单卡可局部再播 |
| 四层文件夹归档 / 嵌套文件夹拖放 / 悬停钻入归档 / nested folder archive / spring-loaded folders | [nested-folder-archive#archive](nested-folder-archive/index.html#archive) | 拖动待归档卡片停驻文件夹自动逐层钻入四级目录并看顶部面包屑，在归档槽松手看缩小吸入与回执撤销，支持拖出取消与键盘回车逐层归档 |
| 彩底加色混合文字 / 加色通透文字 / plus-lighter text / mix-blend-mode plus-lighter | [plus-lighter-text#blend](plus-lighter-text/index.html#blend) | 拖透明度到 45%–65% 对比左右不发灰差异，切「玻璃标签」开关 isolation: isolate 看右侧胶囊内文字穿透与截断成灰 |
| 物理黑胶唱片机 / 黑胶唱盘 / 黑胶播放器 / 搓盘唱机 / vinyl turntable / record player | [vinyl-turntable#player](vinyl-turntable/index.html#player) | 按住旋转唱片感受刹停与搓盘、松手看马达拉回转速，点唱臂或按钮体验先抬针再惯性滑行停转，切换 33⅓/45 RPM、三张封套与默认静音的合成黑胶暖音 |
| 情绪板画布 / 逐项放大画布 / 灵感板缩放 / moodboard zoom canvas | [moodboard-zoom-canvas#canvas](moodboard-zoom-canvas/index.html#canvas) | 拖拽平移台面，点击卡片、缩略条或按方向键由弹簧相机平滑推进并反向旋角摆正，支持巡览播放、三套排布与 Esc 回全景 |
| 设计红线走查 / 红线标注动画 / 蓝图模式走查 / 同心圆角标注 / redline walkthrough / ui spec overlay | [redline-walkthrough#inspect](redline-walkthrough/index.html#inspect) | 点顶部五枚图层胶囊单看间距、同心圆角、字阶、基线与实时对比度，点「自动巡演」逐笔播放，切「蓝图」剥离表皮看几何骨架并在底部读懂每条设计原因 |
| 单据免复制取数 / PDF 转数据 / 文档取数 / 单据结构化提取 / doc data extract / pdf to data | [doc-data-extract#extract](doc-data-extract/index.html#extract) | 点击左栏高亮数据块看芯片沿贝塞尔弧线飞入右表并自动规范格式，按住拖入右侧或在空白处拉框批量取数，点「一键智能全提」看光学扫描与错峰飞入，悬停任意字段实时亮起双向 SVG 溯源曲线 |
| 等距线框解剖图 / 3D 拆层图解 / 爆炸图组件 / isometric wireframe / exploded layers | [iso-wireframe-anatomy#layers](iso-wireframe-anatomy/index.html#layers) | 拖动 3D 画布旋转俯仰角、拉「拆层间距」滑块在 Z 轴展开四层并观察四角导轨，点选线框板或按 1–4 键聚焦查看解剖规格，切换爆炸图/收合与三套线框风格 |
| 跳格光标 / 演示光标对照 / 电影感光标 / 路径节奏光标 / step cursor demo / cinematic cursor | [step-cursor-demo#cursor](step-cursor-demo/index.html#cursor) | 左右同屏对比匀速直线与阶梯跳格/平滑缓动/快速狙击微弧光标，含点击停顿、压感波纹、实时位移小曲线与单步下一步拆解 |
| 地图图钉摇摆照片 / 图钉照片墙 / 摇摆挂牌卡片 / swing photo pin / map photo pin | [swing-photo-pin#pins](swing-photo-pin/index.html#pins) | 鼠标拂过卡片看按速度与力臂轻晃，按住往下或侧拉看系绳拉伸且针脚不动，松手切换「柔和阻尼 / 轻快弹性」体验摆锤回弹，点击展开大图或用方向键轻拨 |
| 排版润色开关 / CSS 排版开关 / 中英文排版润色 / type polish switches / tabular-nums / text-autospace | [type-polish-switches#switches](type-polish-switches/index.html#switches) | 一键全开/全关或逐项拨动 6 枚开关，沿行宽、左轴与边界参照线看清差异并复制实时生成的 CSS |
| 移动端 Agent 分屏 / 手势分屏 / 药丸把手分屏 / mobile agent split | [mobile-agent-split#split](mobile-agent-split/index.html#split) | 拖动中间药丸切三档（76/24、50/50、24/76）与越界橡皮筋阻尼，支持上下/左右切换、键盘快捷键、点建议条实时改预览并可撤销 |
| 灵感偶遇翻卡堆 / 随机偶遇牌堆 / 滑动翻卡 / serendipity shuffle / swipe card stack | [serendipity-shuffle#deck](serendipity-shuffle/index.html#deck) | 按住顶卡左右轻滑看底层卡片按拖距比例渐显上浮与意向显影，点「随机偶遇」或按空格扇展洗牌，点「回忆上一张」原路召回，可切换三档牌堆散落度 |
| 时间刻度回忆镜 / Time Loupe / 光学放大镜时间轴 / 高斯刻度滑尺 / memory loupe timeline | [time-loupe-memory#loupe](time-loupe-memory/index.html#loupe) | 拖动、滚轮或方向键拨动底部高斯刻度放大镜看近处刻度平滑拉长并联动切换圆镜风物，点击「地点簇」按海湾/古城/山谷/原野双维过滤 |
| 桌面便签待办卡 / 便签小组件 / 贴纸便签 / sticky note widget / sticky todo card | [sticky-todo-widget#widget](sticky-todo-widget/index.html#widget) | 勾选待办看绘勾与左起划线、底部回车新增、点单条 × 删除，点右上微翘纯 SVG 贴纸换款并用底栏切 4 种纸色与小/中尺寸 |
| 侧边栏多页标签 / 侧栏分页导航 / 多页独立侧边栏 / sidebar page tabs / multi-page sidebar | [sidebar-page-tabs#tabs](sidebar-page-tabs/index.html#tabs) | 点击或在顶部胶囊上横向按住拖动切换「项目/收藏/记录」看方向淡滑与独立记忆，双击标签或点右上角定制图标重命名并固定默认页 |
| 通话脉冲时间线 / 通话记录可视化 / 通话热力图 / 语音通话时间轴 / call timeline / call log viz | [call-timeline-viz#timeline](call-timeline-viz/index.html#timeline) | 滑过脉冲条或按方向键在定高顶栏平稳看对象代号、时长与时段，点击锁定节点，点「未接」看其余通话退为 6px 幽灵刻度，切「周热力」点击热力格钻回当日 |
| 星云徽章汇聚 / 粒子剪影聚合 / 贡献者马赛克 / 历程汇聚画布 / swarm mosaic gather | [swarm-mosaic-gather#gather](swarm-mosaic-gather/index.html#gather) | 划过画布感受局部轻微磁力避让并在底栏查看节点编号与入库时间，点击「散开星云 / 一键聚拢」或拖动历程进度轨，切换「飞鸟 / 菱星 / 脉冲环」看跨剪影平滑重组 |
| 拍立得贴纸堆 / 拍立得相机 / 相纸显影贴纸 / polaroid sticker stack / instant camera stickers | [polaroid-sticker-stack#camera](polaroid-sticker-stack/index.html#camera) | 按快门或空格看闪光与相纸匀速出片显影，点「裁成白边贴纸」看抛物线入堆，在画板内拖动、微旋、置顶或清空重拍 |
| 可变字体实验室 / 字重圆度滑块 / 字体参数调试台 / variable font lab / wght rond axes | [variable-font-lab#lab](variable-font-lab/index.html#lab) | 拖圆度从 86% 到 0% 看端帽与字肚从圆润变为建筑直角，切编辑衬线/精密等宽并试打字，一键复制 CSS 字体声明 |
| 温暖趣味等待动画 / 趣味加载动画 / 微叙事加载器 / 书页沙漏折纸星轨加载 / playful wait loader | [playful-wait-loader#wait](playful-wait-loader/index.html#wait) | 点「演练完整节奏」体验等待→即将完成→落定打钩与文案渐换，切换「紧凑」看行内胶囊形态，或切「四态选型」同屏比较四种微叙事 |
| 风格抽卡选择器 / 惊喜一下选卡 / 视觉风格卡片 / style gacha picker / surprise me picker | [style-gacha-picker#picker](style-gacha-picker/index.html#picker) | 直接点选 8 套微缩构图风格卡、切纸墨/栅格/光影筛选，或点「惊喜一下」/按 R 体验快速轮跳减速停格并复制底栏 HEX 色票 |
| 代码化韵律阅读器 / 逻辑缩进阅读 / 注意力友好排版 / code cadence reader / codeshape reading | [code-cadence-reader#reader](code-cadence-reader/index.html#reader) | 一键对照普通段落、韵律分层与专注单句高亮，按 ↑↓ 逐句推进、点行号左侧箭头折叠整段并可切中英文技术样文与三档缩进密度 |
| AI 思考光球 / 思考光球 / AI 状态球 / thinking orb / AI 呼吸灯 / 等待动效 | [thinking-orbs#orbs](thinking-orbs/index.html#orbs) | 先在「AI 状态」里从静息依次点到深度推演，看转速与读数条一起爬升；再切到「输入框迷你球」，点进输入框、打字、回车发送；发送空内容会触发阻塞提醒；最后切「五态同屏」横向对比。 |
| 联网搜索胶囊 / 联网检索 / web search pill / 来源抽屉 / AI 搜索进度 / 已读来源 | [web-search-pill#search](web-search-pill/index.html#search) | 等胶囊读完后点它，或按 ↓ 展开来源；切到「多轮深搜」看第二轮追加检索词，切到「检索无结果」看空态；点回答里的 1、2、3 角标直接跳到对应来源卡；用「速度」选慢放逐帧看徽标轮转。 |
| 动态 SVG 头像 / 动态头像 / SVG 头像 / 小精灵头像 / 眼神跟随 / 有机头像 | [animated-svg-avatar#avatar](animated-svg-avatar/index.html#avatar) | 晃动指针，看眼睛先动、脸再转、身体最后跟上；点头像打招呼；依次点下面五个情绪，再切换水滴、云团、方糖，观察轮廓怎样连续变形。 |
| 设计法则实验卡 / 设计法则 / 费茨定律 / 席克定律 / 邻近性法则 / Fitts law | [design-principle-cards#principles](design-principle-cards/index.html#principles) | 先在总览挑一张卡。费茨：点起点再点方块，各换几种距离和尺寸；邻近：拖滑块看 9 行什么时候自己成 3 组，再勾上分割线；席克：两种布局各出几题；隔离：强调 1 块和 12 块各测一次。 |
| 屏幕操作动作流 / 电脑操作流 / 屏幕动作流 / computer use stream / action stream / 接管回放 | [computer-use-stream#stream](computer-use-stream/index.html#stream) | 先看它自己跑一遍；再点左边任意一行令牌，屏幕会定格在那一步；拖底部回放条前后搜索；点「接管」后在迷你屏幕上点一点、敲几个键，看你的动作以虚线令牌记进动作流，点「交还 Agent」继续；最后点「重播」。 |
| 滚动叙事图表 / scrollytelling / 数据叙事 / scroll-driven chart / 吸顶图表 / 图表变形叙事 | [scrollytelling-chart#story](scrollytelling-chart/index.html#story) | 在框里向下滚动，看右侧圆点一章一变；点顶部 1 到 4 的步骤圆点直达；鼠标移到圆点上看样本读数；把浏览器窗口收窄，图表会吸在顶部，文字在下面滚过。 |
| 页边手写批注 / 页边批注 / 手写批注 / AI 批注 / margin note / handwritten annotation | [ai-margin-handwriting#margin](ai-margin-handwriting/index.html#margin) | 点正文里有底色的句子，或用鼠标选中它；点右上角的墨水换颜色；点「让助手追问一句」看新批注现场写；点「收起批注」只读原文，再点一次看笔迹重画。把窗口拖窄到 600px 以下，批注折成段落下的贴纸。 |
| 月度收支流向卡 / 收支流向图 / 桑基图卡片 / 现金流流向 / sankey card / cashflow sankey | [networth-sankey-card#cashflow](networth-sankey-card/index.html#cashflow) | 悬停右侧「储蓄结余」的流带，看左侧三个来源里各亮起多粗的一条；再悬停「副业」看它被分到了哪几处。切到「大额支出月」和「高储蓄月」，观察流带宽度的变化，也可以用 Tab 加方向键在流带间移动。 |
| 一颗黄键键垫 / 一颗黄键 / Braun ET66 / Rams 计算器 / 功能色分层 / 单焦点键垫 | [rams-focal-keypad#keypad](rams-focal-keypad/index.html#keypad) | 点 1 2 . 5 × 8 再按黄色「=」看结果；用键盘直接输入 3 + 4 回车；点上方「多主色 · 失焦」对照，再切回来看计量条变化；按 ÷ 再按 0 触发除零错误，AC 清除。 |
| Isotype 单位象形墙 / Isotype 象形图 / 单位象形墙 / pictogram chart / unit chart / 象形统计图 | [isotype-unit-wall#isotype](isotype-unit-wall/index.html#isotype) | 先在「每枚代表」里切 10 / 50 / 100，看符号怎样重排；把「画法」切到并排对比，比较上排符号与下排气泡；悬停或用方向键选一行，读右侧的折算。 |
| 可玩群体涌现沙盘 / 群体涌现沙盘 / 分居模型 / 多边形寓言 / Schelling segregation / parable of the polygons | [playable-rule-sim#sim](playable-rule-sim/index.html#sim) | 先点「自动演化」，看开局混居的棋盘几轮后长成一块一块；把偏好阈值拖到 33%、50%、75% 各试一遍；再把「追求适度多元」拖到 20% 以上重新演化；悬停任一居民看它的邻居账本；发现卡会随着你试出来逐张点亮。 |
| 机械擒纵原理台 / 机械表擒纵机构 / 游丝摆轮演示 / 渐进式原理解说 / mechanical escapement / swiss lever watch | [mechanical-escapement#watch](mechanical-escapement/index.html#watch) | 先切到「① 仅发条盒」，按住左侧发条盒拖动上弦再松手看能量瞬间泄空；再依次切到「② + 擒纵轮」和「③ + 叉与摆轮」，点「慢动作 0.2×」观察红宝石瓦的锁止与传冲。 |
| 技能路线图 / 技能地图 / 技能树 / 学习路线图 / roadmap / skill map | [interactive-skill-map#roadmap](interactive-skill-map/index.html#roadmap) | 指到「组件框架」看它依赖的整条链亮起；点「页面交互」展开详情，把状态切到「已掌握」，再看顶部进度条和「下一步」；用 Tab 加方向键在节点间移动；右侧切换路线或布局再试一次。 |
| 图标小尺寸诚实度测试台 / 图标缩小测试 / favicon 测试 / 16px 测试 / 光学尺寸 / optical sizing | [icon-scale-honesty#scale](icon-scale-honesty/index.html#scale) | 先看并排对照里 16px 与 12px 那一格，再打开像素放大镜看每个像素，拨「眯眼测试」，最后切深底与反白底，换灯塔、相机、咖啡杯各试一遍。 |
| 复古手作工具托盘 / 复古工具栏 / 手作工具托盘 / dock 放大 / macOS dock magnification / 悬停铭牌 | [retro-wabi-dock#dock](retro-wabi-dock/index.html#dock) | 把指针从左到右缓缓扫过七个图标，看剪刀开合、磁带转轮、画笔轻点和邻居让位；点一个图标看落锁，再点一次松开；用 Tab 进入后按方向键也能逛一遍。点右上角重播自动演一遍。 |
| 温暖手绘书桌 / 桌面小物件 / 书桌彩蛋 / 手绘桌台 / warm craft trinkets / interactive desk toys | [warm-craft-trinkets#desk](warm-craft-trinkets/index.html#desk) | 试着下拉台灯拉绳开关局部暖光，拖动或点击发条钥匙倒数，按印章在纸面盖出彩色徽记（点印泥盒换色），轻碰咖啡杯看热气升起，翻开便签右下角读寄语，再拖动物件重新摆桌。 |
| 3D 双页杂志跨页 / 3D 杂志跨页 / 3D 画册翻页 / 双页跨页阅读器 / magazine spread 3d / page flip book | [magazine-spread-3d#spread](magazine-spread-3d/index.html#spread) | 把指针移到外缘页角看纸页微微掀起，按住拖向对侧翻页；也可点左右页或用方向键翻阅，点「放大细看」与「网格」检视单页版式。 |
| 手绘笔迹月历卡 / 手绘月历卡 / 印章日历 / 手写笔迹月历 / handdrawn calendar / stamp calendar card | [handdrawn-calendar-card#calendar](handdrawn-calendar-card/index.html#calendar) | 在底部挑一枚印章（或按键盘 1–4），点任意日期盖章、再点同一天揭掉；切一下「手写体 / 印刷体」对比数字与格线气质；点右上角箭头看撕页翻月。 |
| 形变操作栏 / 连接按钮组 / expressive button group / morph toolbar / Material 3 Expressive / 弹性分段组 | [expressive-morph-bar#morph](expressive-morph-bar/index.html#morph) | 按住任意一颗不松手看邻居被挤开，松手看它弹成胶囊；切换场景看按钮重建；把刚度调到「柔」再连点；打开对照看普通分段组。 |
| 五种导航栏 / 导航栏 / 导航菜单 / 磁吸导航 / 胶囊导航 / navbar | [five-nav-patterns#navs](five-nav-patterns/index.html#navs) | 先在「全部」里把指针在第一块胶囊上来回划，看它被拉长；再划过第二块的导轨看光晕；点第四块浮岛里亮着的那一项，看快捷区展开收起；最后用 Tab 进任意一个导航，左右方向键切页。上方可切到单个风格放大看。 |
| 滚动动效术语五格对照 / 滚动动效术语 / 视差 吸顶 吸附 / scroll animation glossary / parallax pin scrub snap / 滚动术语对照 | [scroll-motion-lexicon#lexicon](scroll-motion-lexicon/index.html#lexicon) | 点「演示」看前进、停顿、回滚各一遍，盯住 Reveal 的读数（越线次数会涨，播放次数不涨）和 Snap 格（停手后才吸附）；再拖滑轨到 0 对照 Scrub 倒放。 |
| 公式伴学黑板 / 公式伴学 / AI 辅导黑板 / live formula tutor / 公式图形联动 / 参数色标公式 | [live-formula-tutor#tutor](live-formula-tutor/index.html#tutor) | 先看左栏一行行写出公式。把鼠标放到公式里的彩色符号上，看右图哪一段脉冲。再拖右图的彩色圆点，看左栏公式里的数字和下方提示怎么变。切换上方「抛物线」「贝塞尔」换课题，或点「试试」按钮看示范。 |
| 可塑意图视图变形 / 可塑界面 / 生成式UI视图变形 / 同源数据多视图 FLIP / malleable ui morph / generative ui morph | [malleable-ui-morph#morph](malleable-ui-morph/index.html#morph) | 先观察已锁定的 UX-14 卡片，依次点击顶部四枚意图胶囊（或按数字键 1–4），看同一张卡片如何从看板滑进时间轴、飞入象限，再原地缩成高管摘要里的胶囊；可把变形节奏调成「慢放」细看轨迹。 |
| 调查记者式多源核查台 / 调查记者核查台 / 多源交叉核查 / AI 事实核验 / 信源冲突对照 / journalist fact board | [journalist-fact-board#factcheck](journalist-fact-board/index.html#factcheck) | 点击中栏带红波浪线的断言（或按 ← / → 键盘遍历），观察两侧原始摘录与顶部 SVG 偏差桥弧；点「采用一手财报修正」看红波浪原地转绿实线并写入底部回执，也可随时点「撤销」回退。 |
| 多屏全景微缩地图 / 多屏全景地图 / 页面鸟瞰微缩图 / page atlas minimap / 流程全景图 / 交互全景地图 | [page-atlas-minimap#atlas](page-atlas-minimap/index.html#atlas) | 拖动画布平移、用滚轮或右上按钮缩放；把鼠标移到任意连线或触发胶囊上看发光粒子沿线流动；切顶栏「正常主路径 / 异常兜底路径」观察分支高亮；点击任意微缩屏平滑放大，在底栏切换该屏 3 种内部控件状态或按 Esc 回全景。 |
| 杉浦黑底尺度矩阵 / 全宇宙誌矩阵 / 对数尺度图谱 / 跨页黑底星图 / cosmos dark matrix / logarithmic scale atlas | [cosmos-dark-matrix#matrix](cosmos-dark-matrix/index.html#matrix) | 点顶部「骨骼线：显 / 隐」看 18 枚图符在星云散落与精密矩阵间切换；划过图符或按方向键拉动双轴十字准星，点击锁定某枚图符；再切「校样白底」对比反转黑底的编辑气质。 |
| 空之容器留白推演卡 / 空之容器留白卡 / 留白哲学对照 / 原研哉留白推演 / 负空间容器 / emptiness vessel card | [emptiness-vessel-card#vessel](emptiness-vessel-card/index.html#vessel) | 先打开右上角「视线热区」，再把滑块从 100 拖到 50 再拖回 0，对比 7 处散乱跳视、单点居中停滞与单锚纵深牵引的差异；最后微调「字距呼吸」感受文字松紧。 |
| 斜切真机装裱台 / 产品宣传图构图 / 真机斜切样机 / 燕麦底手机装裱 / angled device stage / promo mockup composer | [angled-device-stage#mockup](angled-device-stage/index.html#mockup) | 先点右上角在「斜切近景」与「平庸居中」间来回切换感受冲击力；再打开「黄金辅助线」，拖动切角与焦距滑块观察图标占比实时变化，切换燕麦/象牙/雾青等底屏同色色盘，或点底部五条法则胶囊逐项点亮画布对应部位。 |
| 轻量看板泳道卡 / 三列看板组件 / WIP 限流看板 / kanban board card / swimlane kanban / 可折叠泳道看板 | [kanban-swimlane-card#board](kanban-swimlane-card/index.html#board) | 把「待办」里的卡片拖进「进行中」观察 3/2 琥珀色脉冲阻塞提示，点列头按钮把「已完成」折叠成竖向窄条，或聚焦任意卡片按 Space 抓取再用方向键跨列移动。 |
| Sunbeam 极速动作启动器 / 极速动作启动器 / 行内参数命令面板 / 胶囊填空启动器 / sunbeam launcher / quick launcher | [sunbeam-quick-launcher#launcher](sunbeam-quick-launcher/index.html#launcher) | 直接打字收窄区域候选或按 Tab 跳回「生产集群」槽位换环境（观察下方延迟提示联动变化），回车看底栏弹出结构化执行回执；再按 Esc 或点「全部动作」切回完整命令列表，试试 ⌘2 进入「筛选 [状态] 任务」。 |
| 触感旋钮与护桥拨杆 / 触感旋钮 / 金属拉丝旋钮 / 卡位旋钮 / 防误触拨杆开关 / tactile rotary knob | [tactile-rotary-knob#knob](tactile-rotary-knob/index.html#knob) | 按住金属旋钮上下拖动或沿外圈 LED 环圆周滑动（按住 Shift 微调、双击复位）；切顶栏「12 档卡位 / 无极阻尼」感受差别；直接点右侧拨杆看护桥拦截，再抬起金属护桥切换 LIVE / STBY。 |
| 北欧发丝网格规格陈列板 / 北欧发丝网格 / 北欧极简规格板 / 无影发丝版式 / 建筑编辑风清单 / nordic grid editorial | [nordic-grid-editorial#editorial](nordic-grid-editorial/index.html#editorial) | 依次点击 01–04 或用 ↑↓ / 1–4 键切换查看 4 张技术剖面与参数表；再点右上角「阴影堆叠卡」与「北欧发丝网格」来回切换，感受去影留线前后的秩序反差，也可打开「网格标尺」检查 12 列基准。 |
| 字形贝塞尔解剖台 / 贝塞尔曲率梳 / 字体光栅化图解 / bezier glyph inspector / curvature comb / font geometry anatomy | [bezier-glyph-inspector#glyph](bezier-glyph-inspector/index.html#glyph) | 拖一拖 a 顶部圆弧的蓝色控制柄，看曲率梳刺毛怎样起峰；切到 S 观察中段脊柱的蓝/橙曲率换向；打开「像素格」把分辨率切到 16px，微调几 UPM 观察像素点翻格与右侧点阵变化。 |
| AI 交互礼仪对照卡 / AI 礼仪指南 / 失礼与得体 AI 对照 / agent etiquette cards / agentiquette / AI 微交互规范 | [agent-etiquette-cards#etiquette](agent-etiquette-cards/index.html#etiquette) | 先在第一幕输入框随手打字或点「同步试按」，对比左侧弹窗打断与右侧页边小圆点；再依次切到「把握不足」「改错撤销」「耗时等待」，点选分支、逐条开关行内补丁或试试慢任务的缓存出口。 |
| 深潜滚动叙事窗 / 下潜式视觉叙事 / 水深标尺滚动 / depth scroll story / abyssal scroll narrative / 海洋深度时间轴 | [depth-scroll-story#dive](depth-scroll-story/index.html#dive) | 在深潜视窗内向下滚动滚轮（或点右上「自动下潜」），观察背景从表层天青连续沉入幽墨、微光粒子随滚速逆速飘升以及 4 张几何文物卡逐层揭开；也可直接按住右侧水深标尺上下拖扫，滑到 4000m 底部点击沉睡的发光水母将其点亮。 |
| 语义画布套索归拢 / 语义画布套索 / 白板套索聚类 / AI 便签归拢 / 观点冲突连线 / semantic canvas lasso | [semantic-canvas-lasso#lasso](semantic-canvas-lasso/index.html#lasso) | 在白板空白处按住鼠标画一圈套住几张便签后松手；或点右上角「全盘语义归拢」看 10 张便签自动分簇；点虚线红桥上的「观点冲突」看分歧双方高亮；切换「按主题聚 / 按情绪聚 / 按紧急度排」或点「拆散还原」。 |
| AI 白板回画标注 / 白板批注 / 手绘标注 / AI 界面评审 / agent draw annotate / whiteboard critique | [agent-draw-annotate#draw](agent-draw-annotate/index.html#draw) | 先点上方「主次哪不对？」「移动端怎么折？」看 AI 逐笔落笔；再直接在点阵画布上按住鼠标随手圈出任意区块，看 AI 针对你圈的区域即时回画；悬停或点击 ① ② ③ 徽章与底栏卡片感受双向高亮。 |
| 常驻协同伙伴坞站 / 角落呼吸状态环 / 多角色接力坞站 / 免打断速批卡 / ambient companion dock / agent handoff dock | [ambient-companion-dock#companion](ambient-companion-dock/index.html#companion) | 点击「批准」看主画布数值就地更新并在 1.6s 后自动收拢回 36px 呼吸环；点呼吸环重新展开，再点「演练接力」观察检索员 → 核查员 → 起草员的交接脉冲，或切换顶栏四态胶囊对比 36px 呼吸环差异。 |
| 声画精工微控件 / 微交互音效控件 / 棘轮转盘 / 磁吸滑块 / 翻盖确认键 / micro sound controls | [micro-sound-controls#controls](micro-sound-controls/index.html#controls) | 先点右上角「点击开声」启用纯合成音色（可切黄铜/硬木/陶瓷）：顺逆时针拨动左侧棘轮转盘感受跨齿清响，拖动中间滑块靠近 0 体验磁阱吸附，再点击右侧掀开透明保护盖并按下确认键，同时观察上方示波器里的毫秒级波形变化。 |
| 电影感线框揭示 / 线框到实面揭示 / 产品首屏运镜揭示 / wireframe cinema reveal / ui wireframe reveal / 3D 线框转场 | [wireframe-cinema-reveal#cinema](wireframe-cinema-reveal/index.html#cinema) | 点左下角播放或「重播」看完整四幕运镜；把时间轴拖到 60%–72% 停住细看悬浮线框与实面晕染叠合；切换右上角「推轨 / 环绕 / 俯冲」比较镜头运动；落定到 100% 后直接点工作台里的页签、节点与开关。 |
| 目录关系星丛画布 / 目录星丛画布 / 目录关系星丛 / 代码目录可视化 / directory constellation / dependency constellation | [directory-constellation#constellation](directory-constellation/index.html#constellation) | 点击任意彩色圆点（或底部「核心枢纽」芯片、顶部搜索框）看镜头平滑推进并点亮一跳引用与被引用连线；拖动画布平移、滚轮或右下角按钮缩放，点右上「树图对照」联动折叠目录树。 |
| 逆向弹簧手感台 / 弹簧曲线拟合器 / 动效手感反推 / spring curve reanimator / css linear spring / spring physics tuner | [spring-curve-reanimator#spring](spring-curve-reanimator/index.html#spring) | 拖动画布上的蓝色「峰值过冲点」上下改弹跳幅度，拖动右侧「落定手柄」改收敛快慢；切 0.35× 慢放观察左侧游标如何与右侧弹窗、滑块、卡片同频运行，最后切换并复制 CSS linear() 或 JS 弹簧代码。 |
