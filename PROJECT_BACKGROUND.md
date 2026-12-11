# PROJECT_BACKGROUND — 小学数学大冒险

单文件离线网页游戏：小学 1–6 年级数学闯关（ai-tutor 三步法）。入口 `小学数学大冒险.html`，双击即玩，无依赖无构建。

## 决策记录（备选 → 选择 → 为什么）

1. **存放位置**：留 `~/Documents/教材/小学数学/`（教材内容属性）vs 挪 `~/Workspace/Idea/`（项目跟随会话目录 + git 版本保护）→ **选 Idea**。核心资产迭代十几轮 216KB，值得进版本管理；教材 PDF 是资料不是项目，留在原教材目录。
2. **目录名**：`小学数学大冒险` vs 英文名（用户指定英文）→ **math-adventure**。候选 `math-quest`、`primary-math-adventure`，取最直白的一个。
3. **页面形态**：多文件工程（分 js/css）vs 单文件离线 html → **单文件**。家长场景 = 给孩子双击就能玩，零部署零网络依赖；代价是单文件大，用分块读维护。
4. **教学法**：ai-tutor 技能三步法——知识地图 → 讲解卡（tag/title/say/care 四要素）→ 反向测验（答错先提示不公布答案、两次错才讲解+进错题本、无提示一次答对才 3 星）。方法论变更必须先在会话中验证，不写没验证的规则进技能（Iron Law）。
5. **题库策略**：纯静态题库（写死会重复）vs 纯生成器（失控风险）vs 混合 → **混合**。当前 81 关 / 247 个生成槽位 + 158 静态题，静态题乱序选项、生成题现场调用；生成器过 100 轮模糊测试断言。
6. **借鉴 drill-math**（对比后吸收三项）：错题**连对 2 次解除**（防刷分式划掉）、**年级大阅兵 boss 关**（全年级混排 10 题、全主线拿星才解锁）、**家长面板薄弱关清单**（按错次聚合 top3 + 易错点）。
7. **体验优化四件套**（2026-12-11 轮）：错题间隔重测、语音读题（speechSynthesis，一年级自动读）、情境随机化（乘除/平均数换生活情境）、audio-studio 采样音效 base64 内嵌（答对/通关，频谱画像验收）。
8. **反馈手感**：答对 780ms 定格反馈（用户反馈「莫名其妙就过去了」）；地图蜿蜒小路（高低交错 + 斜虚线 + 当前关金星弹跳 + 线尾主题旗，弃用 emoji 图钉/房子因风格不统一）；讲解卡游戏化（hero 图标 + 🦉 导师气泡 + ⚠️ 情报条）；全按钮 pointerdown 动效音。
9. **多学科架构**（2026-12-12）：`index.html` 门厅 + 各学科独立单文件（数学原样不动零回归风险）vs 合成一个大文件 vs iframe 拼装 → **门厅 + 独立文件**。localStorage 按学科分 key（数学 `aitutor_v2` / 语文 `yw_v1`），同源 file:// 共享存储区但互不干扰。
10. **学科版组装生产**：引擎与数学版共用（数据驱动、学科无关），`src/yw_build.py`/`yy_build.py` 从数学版切 head/engine + 数据层组装成学科单文件——改内容只动 data 层重跑组装；直接改组装产物会在下次组装时丢失。切位用**标记**不用行号（head 首条 `<script>` 行、引擎「状态」注释头 → 最后一个 `renderTabs(); renderTrailsBox();` 行——注意该串在函数内调用/事件处理器里也出现，必须取 max）——上游加行不再错位（2026-12-12 实锤：行号切片少一行导致首页空白）；切引擎必须 assert `endswith(...)`；**替换必须全量 grep 残留**（同日第二实锤：`lastBook` 的 g2 替换了但迁移行 `s.books.g2.stars` 漏网，学科版 BOOKS 无 g2 → 有旧数学数据的机器上首开 `undefined.stars` 写崩白屏，且 headless 全新 profile 复现不了、只在用户 Arc 里炸）；验证要补「localStorage 带旧数据」场景（外层先写再开 iframe）。
11. **语文生成器防撞**（数学版「退化参数撞车」的语文变体）：同音异调字互为干扰必排（`bare()` NFD 去调比较）；拼读干扰限定真音节表（KEPIN）；古诗接句干扰跨诗抽取；四声题 4 选项暴露了引擎 `abc="ABC"` 徽章硬编码 → 组装时替换为 `"ABCD"`。
12. **英语版双语语音**（2026-12-12）：`speechSynthesis` 是 per-window 对象（hook 探针必须打进 iframe 内部）；引擎 `speakQ` 的 `.replace(/x/g,"几")` 会把英语词（box/six）读成「几」→ 组装时删除；听音题加 `Q.en` 字段约定——组装层在 speakQ 开头插分支只读英文（读选项=泄漏答案）；`let` 顶层声明不挂 window（跨 iframe 探针读不到，用行为验证而非属性探测）。
13. **目录改名 math-adventure → school-adventure**（2026-12-12）：三学科门厅落地后 math 名不副实 → school 更贴「小学学科闯关」且容纳未来学科扩展；改名要趁早（引用面小）。`git mv` rename 历史无损；构建脚本 `__dirname` 相对定位不受影响；预览服务杀掉在新路径重启。
14. **学科扩册模式**（2026-12-12，英语先趟路、语文照搬）：一年级之外扩到六年级 → **GENP 参数化生成器层**（「生成器(池)」形式，池条目自带硬编码干扰，生成器只做去调防撞与乱序；一年级 GEN 闭包零改动零回归）+ **boss 注册改 JS 循环 6 册**（yw1 特判历史遗留 trail "ywtb"）+ **v2ret 旧存档补全**（玩过一年级版的用户升级后 `totalStars("yw2")` 崩——load 返回前把 BOOKS 缺的新册补 `{stars:{},weak:[]}`）。内容按教材年级知识结构组织、词库按课标通识精选不逐单元对齐；每册 9 普通线×2 关 + boss。执行口径先声明再动手，生成器层参数化复用是「新能力最小介入」的正面示范。
15. **语文扩册数据层三实锤**（2026-12-12）：① 池条目元组**缺位**（XC5/XC5 修辞池写成 4 元组，生成器按 5 元组解构 → 答案错位+hint undefined）——断言的「hint undefined」抽查兜住了，池条目格式变更必须对照生成器解构位数逐条核对；另 yw6 漏写 lj1/lj2 日积月累线被**结构互引检查**兜住（trail 引用了不存在的关卡键）——互引断言与生成器抽查两条腿缺一不可；② 双解句干扰只放安全项（「却似半天里起个霹雳」是比喻+夸张混合，干扰放拟人/排比）；③ 病句题面写完必须通读（本轮自查出 1 处题面残缺、2 处干扰项表述含混、1 处双解题，均入提交前修正）。
16. **截图 wrapper 必须与目标页同源**（2026-12-12 实锤）：file:// 打开的外层 wrapper 访问 http://localhost:8642 的 iframe 被跨域拦截（`Blocked a frame with origin "null"`），`openLevel` 调不到、截图只拍到地图假象 → wrapper 落服务根内（`src/.shots/`，gitignore 收口）HTTP 同源打开；wrapper 必须自带 `<title>` 供 dump-dom 探测 ERR（正常路径不写 title，探测不到东西）。
17. **flex 容器里 `margin:auto` 禁用 stretch**（2026-12-12 实锤）：用户要求答题卡与标题条同宽——`#level .top` 的 `max-width:720px; margin:auto` 看着该 720px，实际 flex column 容器里**左右 auto margin 使 align-self:stretch 失效**（规范行为），标题条收缩为内容宽 453px，`max-width` 形同虚设；答题区改 `margin:auto` 后反而由内容撑到 720px，比标题条还宽 → 两者都改**显式 `width:720px; max-width:calc(100% - 24px)`** 才真正同宽。教训：flex 子项要定宽就显式写 width，「max-width + margin:auto」在 flex 里不是居中定宽的等价写法；布局异常时用 computed style 探针（offsetWidth + margin 解析值）实测，别靠脑补盒模型。

## 已知约束

- headless Chrome 截图拍不到 CSS 动画终态（半透明假象），截图脚本注入动画归零样式拍终态；`--screenshot` 固定截布局视口，滚动无效；窄屏用 iframe 包 390px；注入 localStorage 必须「外层先写再 createElement iframe」防 reload 循环；学科版探针走 HTTP（`src/*_probe.html?m=` 写 localStorage 后 `location.replace` 跳转，file:// 写不了）。
- 题面运算符是全角 `×`(U+00D7) `÷`(U+00F7) `−`(U+2212)，断言正则不能写 ASCII。
- `color-mix` 有 `background:var(--card)` 兜底行，旧浏览器降级白底。
