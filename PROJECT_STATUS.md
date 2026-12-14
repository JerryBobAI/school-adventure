# PROJECT_STATUS — 学习大冒险（数学 + 语文 + 英语 + 科学）

更新：2026-12-14

## 学习者模型 v1（2026-12-14 新增；数学册引擎层，六册共用自动全覆盖）

- **错题条目升级**：`{k,q,w?}` → `{k,q,w,step,due}`（`小学数学大冒险.html` 状态区 LM 核心，纯函数）。w=跨天胜利数、due=UTC 天序（跨页跨时区一致）；毕业规则沿用「连赢 2 次」但升级为**隔天再赢**（新错题明天回来→赢一场隔 3 天→再赢毕业划掉，≈4 天间隔真掌握，防 30 秒连赢两次的假掌握）；输一场归零明天再来；同题重错归零重练不重复占位（weakAdd 去重），上限 12 挤最老不变
- **复习会话化**：`startReview` 一次带完当天到期题（≤8 道，最早到期优先；静态题按题面重现、生成题同关变式）；地图按钮三态——到期橙「🎯 今天该复习 N 道」/未到期灰「🌙 错题睡觉中（N 道）」（点击出温柔说明浮窗，永不指责）/无错题隐藏；结算页复习按钮只列到期题
- **复习输题精确化**：只 fail 当前题自己的条目（`quiz[i].__wk` 回指），不再按 cur.key 连坐——多题会话里 cur.key 是首题关卡，按关清会误伤别关进度（实锤 bug A：rem1 输题把刚赢一场的 mul1 进度清了）；finishReview 逐题按 qres 结算（首试对=赢，提示后再对不算）
- **薄弱知识点聚合**（家长面板）：错题按主题路线（trail）归并 top3，每条附该路线错得最多关的 lesson.care 陪练提示；头部加到期统计（今天该复习 N 道 + M 道间隔休息）
- **大阅兵加权**（bossBag）：到期错题所在关权重 4、普通薄弱关权重 2、其余 1，boss 混抽跟着薄弱点走
- **旧档迁移**：load() 对 v2 档全部条目 LM.norm 归一（老 w 是当场连赢计数语义不同，归零重练，进度条目本身保留）；v1 迁移路径同步归一；mergeBooks 错题改按 k+q 并集、进度取高（原 includes 引用判重在新形状下失效）
- **测试**：`src/lm_assert.js`（两段 script 拼接 eval，stub DOM/canvas/customElements；26 断言：settle 隔天毕业/输场归零/weakAdd 去重上限/mergeBooks 进度取高/load 归一/bossBag 精确权重/书本结构互引）+ `src/lm_shots.mjs`（Playwright 7 场景：到期按钮/睡觉按钮/复习会话进度头/毕业结算/讲解浮窗/家长面板/睡觉浮窗）；导出钩子挂 `module.exports`（浏览器无 module 自动跳过）
- **事故记录**：① 复习按 cur.key 清进度误伤别关（bug A）+ 即时 fail 后 finishReview 的 settle 把赢题误判 early（bug B 下游）——探针逐步 dump qres/weak 抓到，改 __wk 单条回指后全绿；② 断言 stub 需补 Image/canvas 2d/head/MutationObserver（注入组件脚本初始化触发）
- **批次 2 下发（同日；英语大冒险 + 小学语文大冒险）**：引擎整段（含 LM 核心/复习会话/家长面板/加权抽题/旧档归一）随 `yy_build.py`/`yw_build.py` 组装自动流过去，组装层只动了三处——① 旧 yy_v1/yw_v1 存档缺册补全从组装层补丁**上移进引擎 load()**（数学侧同时受益，构建脚本降级为锚点断言）；② 数学旧进度迁移行 mig 锚点更新为 LM.norm 归一版；③ boss_block 里重建的 pickFromBook 升级为 bossBag 加权版（bossBag 在数学数据段不在引擎切位，不补就静默退化成无权重均匀抽）。学科差异天然安全：自动朗读分支带 `!cur.isReview` 守卫（复习不自动读题），英语 speakQ 补丁只对 Q.en 听音题读英文防选项泄漏。验证：`src/lm_shots_multi.mjs`（Playwright 探针：due 按钮/复习进度头/毕业结算错题余量/家长面板，夹具注入学科 LS key）+ 数学 lm_assert 26/26 + lm_shots 6 场景 + yy/yw_assert ALL_PASS 全绿
- **批次 3 下发（同日；科学大冒险 + 道法大冒险）**：原判「fig 组件题重放需单独适配」实测**不成立**——fig 点位（flip/pick/sort/grow）全在讲解卡 `lesson.fig`，quiz 全是标准 choice/gen 题，复习重放只碰 quiz 题，五科完全同构。`kx_build.py`/`df_build.py` 各 3 处：① v2ret 锚点升级为**数学引擎现多行块全文**（LM.today 归一块），替换块保留各科既有迁移语义（kx 的 12 册 MK 表键改写 / df 的畸形档归一）并追加 LM.norm 循环——带 `typeof w === "object"` 守卫防畸形条目在 load 期炸（非对象条目由 startReview alive 过滤顺手清）；② mig 锚点同批 2；③ boss_block 升级 bossBag 加权版。探针扩到**四科 16 断言**全绿（科学/道法 weak 键用成品运行时聚合后键 kx1.fun1/df1.school1——聚合层运行时改写 LEVELS 键，源码字面量还是片段键，抓键要开页面拿不能 grep 源码）
- **试玩模式（2026-12-14 新增；引擎层五科自动下发）**：家长面板新增「🧪 试玩模式」入口——独立 `*_mock` 隔离档（`lsKey()` 包装，`aitutor_v2_mock`/`yy_v1_mock`/…），开关存 **sessionStorage**（关页面自动退回真实档，不留 flag）；开启后顶部紫条常驻提醒；试玩面板五动作：快进 1/3 天（错题 due 全量回拨）、塞 3 道错题（当前册随机普通关真实题面，复习重放所见即所得）、清空试玩档、退回真实进度；试玩档跳过 v1 历史迁移（从零开始）。验证 `src/mock_shots.mjs` 13 断言（含**真实档全程零写入**核心断言）+ 数学普通模式 lm_shots 回归全绿。坑两枚：① mock 分支 `return s` 插在 `const s` 声明前 → TDZ 页面白屏（探针 pageerror 抓到）；② 新代码 `save(); renderTabs(); renderTrailsBox();` 独立成行会炸 df_build 的 tail 计数断言（==3）——尾语句必须压进 mockSheet 调用行
- **后续批次**：星星牧场喂食提示接到期数（未做）

## 科学大冒险（2026-12-12 新增；二上试水同日铺满 1-6 年级）

- **`科学大冒险.html`**：**6 个年级入口（与其他学科门厅一致）**——每级一册 = 上册 3 线 + 下册 3 线 + boss 综合大阅兵（13 关 39 星，共 78 关 234 星）；门厅科学卡 `data-total=234`
- **双层结构**：片段按教材 **12 册**写（`src/kx_book_<册key>.js`，kx1a~kx6b，二上试水 kx2 先期验收），组装时 `src/kx_aggregate.js` 聚合成 6 册——关卡键 `kx{g}a.*`/`kx{g}b.*`→`kx{g}.*`（**b 册同词撞车自动 +b 消歧**：三上三下都有 air 线，kx3b.air1→kx3.air1b）、trail 键 a 册保号 b 册顺延 +3、boss 每级一条全年级 12 关混抽；**末尾按年级清空重插固定 1→6 排序**（kx2 是数据层最早声明的键，对已有键赋值不改变插入位，不重排会「二、一、三…」）；kx_build.py 与 kx_assert.js 共读该文件（单一权威）
- **教材底座**（人教版科学，每册精选 3 个最核心单元，制作类/操作性单元牺牲）：11 册片段由 11 个并行 agent 精读教材 PDF 产出（spec 见 `src/kx_book_spec.md`——双节结构 §1 数据层 / §2 组件层、命名纪律、quiz 编排、文案爬坡），二上骨架在 `src/kx_data.js`（工具函数 + 资料池 + KGENP 生成器 + LEVELS）
- **生成器**：KGENP 共 101 个（二上老 7 个 + 新册册段前缀 k1aSenseP 等 94 个）；防撞车模式轮换取样袋（k4aBag/k4bBag/k2bFresh）避开最近两题
- **组件层**：53 个 fig 点位（flip 翻卡 / pick 投桶 / sort 排序 / grow 浇水），新册配置由组装层**整包 `Object.assign(KXC,{...})` 括号配平自动转 per-kind 分发**（kind 级 assign 会整包替换注册表冲掉其他册组件，2026-12-12 一下册实锤）
- **存档迁移**（聚合改名不丢进度）：load 内 v2ret 处 12 册旧档一键迁年级册——kx1a/kx1b→kx1、kx2b→kx2……stars/weak 键前缀重写，试水档 kx2 星原样保留；缺册补全防 totalStars 踩空
- **组装**：`src/kx_build.py`——片段 §2 锚点切分拼接；聚合胶水拼 data 段末尾；`curBook==="g1"` 一年级朗读分支改 `kx1`；默认册 kx1；boss 6 册循环注册；探针 `src/kx_probe.html`（`?m=kx3a` 切册 / `?m=old` 注入旧二上试水档）
- **验证**：`src/kx_assert.js`（聚合 6 册结构互引 72 关 / KGENP 全量 101×100 轮 / fig↔组件对账读组装成品 / 二上语义锚点 / boss 6 册各 200 轮覆盖 12/12 关）全绿 + Playwright（12 册逐关组件回归 62 点位全 done 0 错误；6 tab 渲染、旧档迁移 kx1a→kx1/kx3b→kx3 键修正、试水档保留）全过
- **事故记录**：① 11 个 agent 并发 spawn 6 个陆续 429——纪律「并发 subagent ≤3 一批」已上全局 CLAUDE.md（用户指定）；② 片段 §2 整包 assign 形态（9 个文件）由组装层配平转换兜底，spec 示例已统一 per-kind；③ 聚合首版三上/三下 air 线同词撞键互覆盖（72→70 关、回指串线）——撞车消歧 + 查表式映射修复，断言抓住

## 星星牧场（2026-12-12 新增；门厅每日回访体系）

- **`index.html` 门厅新增「星星牧场」**：三学科宠物（数学🦊小狐狸 / 语文🦌小鹿 / 英语🦉猫头鹰）各自只吃对应学科的星，喂谁 = 今天学什么——每日钩子直接绑定学科均衡
- **零钱包派生账本**（学科页零改动）：`余额 = 三科实收星总和(index.html 已有求和) + 历史捡星(pickedCount) − 已花(spentTotal)`，两边只增不减余额天然非负；实收星是掌握度记录不被消费，家长面板热力图语义不动（前提验证：三科 `if (stars > prev)` 单调不减）
- **饱和度纯派生**（无定时器无库存）：`satBase − 20×漏喂天数` 现算，锚定 `lastFedDate`（喂了才算照顾）；**今天没喂过最高只能「蔫」**（happy 需 missed===0 且 ≥80，防「没喂却整天满状态」钩子失效）；漏 1 天蔫 80 / 3 天饿 40 / 5 天沉睡 0
- **沉睡不死**：唤醒价 10 + 每多睡一天 +5 封顶 20；唤醒后 3 天恢复期喂食上限 70（喂不满、彩蛋不触发 =「花更多时间弥补」落地）；漏喂又睡语义保持
- **防死锁 + 防挫败**：每日散落星（免费 1 颗，钱包永续）；首次沉睡免费唤醒；家长请假（🌙 1/3/7 天，假期冻结、假期后从假期末日续算）；文案纪律——「有点想你」「你回来啦」，永不指责不倒计时
- **彩蛋**：三只今天都喂过且 ≥80 →「牧场合奏」（一天一次，纯情感反馈不产星，经济只有过关一个进水口）
- **组装**：index.html 单文件内嵌（CSS/HTML/JS 三段追加）；`src/pet_assert.js` 提取门厅脚本 stub DOM 后测纯函数（29 断言全绿：衰减曲线/假期/唤醒恢复/钱包/迁移兜底）+ `src/pet_shots.mjs` Playwright 八态截图（happy/蔫/饿/沉睡/恢复/假期/喂食浮窗/请假浮窗）
- 会话拍板三决策：零钱包消耗（不动掌握度）/ 沉睡不死（慢恢复）/ 三学科牧场（方案 B，A 独宠是降级 fallback，C 图鉴是二期扩展）

## 英语大冒险（2026-12-12 新增；同日扩至 1-6 年级）

- **`英语大冒险.html`**：**1-6 年级 6 册 108 关**（人教新起点口径：一年级上下册合一 23 关 / 二~六年级各 18 关 + boss）；门厅第三张卡片（绿色 🌍）
- **教材底座**：一年级上册 Starter + 6 单元 + 下册 6 单元（51 词全覆盖）；二~六年级按课标通识扩词汇池 20 个（家庭/宠物/天气/运动/科目/职业/旅行等）、句型库 4 代、情景对话 4 代、语法生成器 13 个（复数/三单/there be/现在进行/过去式/比较级最高级/疑问词/将来时/情态动词/序数词等）
- **GENP 参数化生成器层**：高年级生成器全部「生成器(池)」形式，一年级 GEN 21 个闭包零改动零回归；boss 注册改 JS 循环 6 册（`for (const bk of [...]) Object.assign(LEVELS, {[bk+".boss"]: ...})`）
- **双语语音链**（组装层替换，数学版引擎零改动）：`pickVoice` 补 `EN_VOICE`；`speak` 按文本切换（纯英文→en-US，含中文→zh-CN）；`speakQ` 开头插 `Q.en` 分支——听音题只读英文发音（en-US），**不读题面与选项（防泄漏）**；`x→几` 的未知数替换已删（英语词面含 x 会读错）
- **emoji 配图纪律**：词条 `[en, cn, emoji]`，无贴切图配 null（不进图题池）——一年级把错误联想记住比没图更糟
- **组装**：`src/yy_data.js` + `src/yy_build.py`（LS_KEY=`yy_v1` / 默认册 yy1 / **v2ret 旧存档补全 6 册** / 徽章 ABCD / 语音双语化 / boss 6 册循环）；`yy_probe.html` 探针（?m=yy3 切册 / ?m=old 注入旧数学数据）
- **验证**：`src/yy_assert.js`（6 册结构互引 + GEN/GENP 各×100 轮 + 定点抽查 + boss 混抽 180 轮）+ `src/yy_shots.sh`（四态截图，HTTP 同源）全绿
- **五色卡 tint 化（2026-12-12）**：讲解卡图示可交互——kxc 组件层新增通用组件 `tint`（`src/kx_components.js`：一排可点色球/图标，点击弹跳 + en-US 朗读 + 中文冒泡 + 词行高亮，hover 放大亮起；音效走 KXC_STEP 音阶递进，科学/英语组装共用）；`src/yy_components.js` 注册 `tint.yy_colour`（数据源 `W_COLOUR`）；五色卡 fig 换 kxc 占位（`src/yy_data.js`）后重新组装，`yy_assert.js` 全绿 + Playwright 交互验证（渲染 5 球 / 弹跳 / 冒泡「蓝色」/ 高亮 / speechSynthesis 调用链）全过零报错

## 语文大冒险（2026-12-12；同日扩至 1-6 年级）

- **`小学语文大冒险.html`**：**1-6 年级 6 册 119 关**（一年级 24 关 / 11 线 + boss；二~六年级各 19 关 / 9 线 + boss）；`index.html` 门厅三学科入口
- **教材底座**（统编版口径，按年级知识结构组织、词库课标通识精选不逐单元对齐）：
  - 一年级：拼音 13 课、识字表精选 54 字、笔画 20 / 偏旁 30、古诗 10 首全文、日积月累 8 处
  - 二年级：多音字 / 形近字声旁家族（青清请晴情、暮幕墓）/ 部首表义 / 量词 / 近反义 / 古诗 / 词语仿写
  - 三年级：查字典（音序+部首双法）/ 的地得 / 比喻句（含「同类比较不是比喻」考点）/ 文言入门（司马光、守株待兔）/ 音序查字
  - 四年级：多音字大满贯 / 拟人 / 把被句 / 病句门诊（成分残缺、用词不当、搭配不当）/ 王戎、囊萤、铁杵文言
  - 五年级：修辞四法识别（比喻/拟人/排比/夸张）/ 自相矛盾、杨氏之子文言 / 病句进阶（重复啰嗦、词序颠倒）/ 易错字辨析
  - 六年级：文言综合（伯牙鼓琴、两小儿辩日、学弈）/ 修辞综合+表达效果 / 病句全类型收官（前后矛盾、分类不当、关联词）/ 石灰吟、竹石言志古诗
- **生成器**：一年级 GEN 22 个（零改动）+ **GENP 参数化 18 个**（duoP 多音字 / xjP 形近字 / bsP·bushuP 部首 / yfP 近反义双模式 / gsJieP·gsZuozheP 古诗 / ljJieP 积累 / cxP 音序 / ddP 的地得带分支讲解 / ciFang 仿写 / biyu·niren 句式识别 / xiuci 修辞 / wenyan 文言 / babei 把被句）
- **防撞纪律**：池条目自带硬编码干扰（生成器只做去调防撞与乱序）；双解句干扰只放安全项（比喻+夸张混合句不放「夸张」作干扰）；文言释义干扰避开近义；`ddP` 讲解按答案分支（不在错误句式上示范）
- **组装**：`src/yw_data.js`（2228 行）+ `src/yw_build.py`（head 文案 1-6 年级 / **v2ret 旧存档补全** / boss 6 册循环，yw1 特判 trail "ywtb"）；`yw_probe.html` 探针（?m=yw3 / ?m=old 注入旧一年级存档）
- **验证**：`src/yw_assert.js`（6 册结构互引 119 关/61 线/6 boss + GEN 22 / GENP 18 各×100 轮 + 池合法性定点：多音字两音带调不同、文言释义≠干扰、gsJieP 500 轮接句正确 + boss 混抽 180 轮）+ `src/yw_shots.sh`（四态截图：yw3 地图 / yw5 修辞卡 / 旧存档无白屏 / yw6 文言卡）全绿

## 视觉风格第一轮（2026-12-12；ui-hub 调研后立项，渐进强化不重构）

- **调研结论**：儿童学习站正确方向 = 角色驱动 + chunky 粗描边 + 地图即世界 + 微奖励动效（Duolingo/Khan Kids 公式）；ui-hub 两候选各有硬伤——rubber-hose（橡皮管卡通）气质复古做旧只取零件、looseleaf 是 React 生态只能抄技法；**决定渐进强化不整体重构**（四学科共引擎 + 53 fig 点位 + 验证管线，换皮回归面过大）
- **chunky 厚度推广**（数学版 CSS 单点改、三学科组装自动带）：`.choice`/`.numkey`/`.speakbtn`/`.skipbtn`/`.btab`/`.node .bubble` 全部加底部厚度边（`0 3px 0 #d9c9a8` 系，与已有 `.bigbtn` 同语言）+ `:active` 下沉位移（translateY 2px + 厚度 1px）—— Duolingo 按压手感核心
- **地图蜿蜒强化**：节点交错 34→44px、虚线角 ±16→±22°、连接点/旗子 margin 同步（`renderTrailsBox` 引擎层，四学科统一）
- **手绘点缀**：`.lesson-card` 与门厅 `a.card` 不规则圆角（四角半径微扰 `24px 20px 26px 22px / ...`）、门厅 body feTurbulence 淡纸纹（opacity .05，z-index 5 盖普通内容不盖浮窗）
- **`src/hose_rating.js`**：rubber-hose rating 的 3 星中文 fork（MIT，单文件 vanilla WC，`<hose-stars>`）——5→3 星、错峰帧距 3→4.3（24fps 下 ≈179ms/颗，对齐结算 star 音效 180ms 间隔）、画布收窄 `size() [200,210]`、LINES 中文化；注入位置=引擎段尾行 `renderTabs(); renderTrailsBox();` 之前（kx/yw/yy 组装以该尾行为 engine 段末锚，注入在内侧即四学科全带）
- **结算星队**：`.bigstars` 三颗 emoji ⭐ 换 `<hose-stars value="0" disabled>`，innerHTML 后 rAF 一帧调 `hs.set(stars)`（**value setter 是 quiet 直落终态没动画**，必须走非 quiet 的 `set`）；星星醒来/睡星打 Z/踢腿演出，reduced-motion 组件自带 calm 处理
- **验证**：四学科页 `node --check` 全过 + kx_assert 全绿 + headless 截图（门厅/科学地图/结算星队/讲解卡/语文地图）零 pageerror；结算星队截图确认橡皮管演出生效且与奶油色调协调

## 角色驱动第一波（2026-12-12；第二波 = 答题 mentor 反馈，克制范围）

- **学科导师 MENTOR**：引擎级常量 `const MENTOR = { icon, name }`（数学版原生 🦊 小狐狸），yw/yy/kx 组装层各 replace 一行（assert count==1）：语文 🦌 小鹿、英语 🦉 猫头鹰、科学 🐸 小青蛙（蝌蚪变青蛙的科学课意象；牧场暂无科学宠物，讲解卡/答题反馈先行）——与门厅牧场 PET_META 同一套角色
- **讲解卡头像变量化**：`.mface` 从写死 🦉 改 `${MENTOR.icon}`（四学科各自显示自己的导师）
- **答对反馈 mentor 化**：`onCorrect` 加 `cur.streak` 连对计数；correct-fx 浮层加 `.cf-m` 导师头像（绝对定位右下角，`cfjump` 跳跃动画 0.55s）——从「系统夸你」变「小狐狸陪你欢呼」
- **连对里程碑**：`streakWord(n)`——n≥3 且 3 的倍数时换连击词「N 连对！小狐狸都跳起来了！」，否则普通夸奖词池；答错清零
- **答错弹层陪伴感**：两个 sheet（提示/讲解）标题加 `.mface-sm` 小头像（30px 圆底描边，与讲解卡 mface 同语言），文案改导师口吻（「小狐狸不着急，提示完了下面再试一次」「小狐狸陪你再看一次」）——温和不指责
- **克制范围**：结算不动（星队已是主角）、地图不动（金星 pin 已有）、challenge 答错即止逻辑不动（failChallenge 在 streak 清零之前 return，语义不变）
- **验证**：数学/科学双学科 headless 探针（答对 fx 头像+连击词 DOM 断言+答错 sheet 标题）全绿零 pageerror；kx/pet/yw/yy 四套断言全绿

## 地图一条主路重构（2026-12-12；四学科共引擎，方案 A 用户拍板）

- **动机**：旧版 trail 横条两列平铺——每条 trail 实测仅 2-3 关，横条撑不起「路」的叙事；双列 grid 是收集册不是旅程，与线性解锁逻辑（上一关拿星才开下一关）拧着；宽屏 1160px 双列越宽越空；跳级挑战胶囊在 trail-head flex 里掉行成孤立浮元素。业界参照 Duolingo 2022 改版（并行格子→单一滚动主径，动机即选择瘫痪）
- **结构**（`renderTrailsBox` 重写 + CSS 竖向化）：trail → 段门牌 `.gate`（主题色描边驿站牌坊，跳级挑战挂门牌右侧，trail-note 跟门牌走）→ 竖向 `.nodes`（节点沿中线摆动 `--sx`，序列 `[-52,0,52,52,0,-52]` 往返避免大跳）→ 段尾旗与最后节点同列；boss = 金门牌+毕业旗收尾；`#app` 收回 720px（宽屏卷轴两侧留白即地图感，1160px 档删除）
- **链线绝对定位**（三轮迭代的关键）：线不进 flex 流——`drawLinks(sec)` 在 `root.appendChild(sec)` **之后**量气泡布局位（`offsetTop/offsetLeft` 不受入场动画 transform 影响；未挂载元素 offset 全 0 实锤），从节点底（星星下，不穿名字文字）画到下个气泡顶，角度 `atan2(dy,dx)`（CSS rotate 从 x 轴量起）、旗线 `rotate(90deg)`；虚线用 `repeating-linear-gradient`（dash 间隔可控，斜转不断档）
- **验证**：`/tmp/map_probe.mjs` 三视口（375/900/2000）断言（gate/node/link 计数、旧 trail-head 绝迹、摆动+转角、next 节点视口内）× 四学科全绿零 pageerror；mentor 探针四学科（🦊🦌🦉🐸）回归全绿；pet 门厅回归全绿

### 视觉动效打磨波（同日；用户点名「滚动条太粗 + 整体 style 变化不明显」后补）

- **滚动条**（用户第一吐槽点）：全局 `scrollbar-width:thin` + `scrollbar-color:#cbb389` 标准属性（新 Chrome Fluent thin）+ `::-webkit-scrollbar` 9px 纸棕伪元素双保险——headless Chrome 158 overlay 模式拍不到 thumb（已知限制），真机常显 classic 模式走伪元素
- **背景纵深**：body 纯色 → 上下微渐变（#fdf7ea→#f8eeda）+ `body::after` 固定底部远山带（三座 radial 淡山 z-index:-1 垫内容下）
- **门牌手作感**：交替微倾 ±0.4deg（nth-child even 反向）+ `gateIn` 从左弹入 stagger（`--gi` 按 trail 序 90ms）+ 双层阴影（0 4px 0 硬影 + 0 9px 20px 柔影 + 内高光）
- **虚线流动**：`.link` 加 `flow` 动画（background-position-x 0→13px/1.3s = 虚线向线尾爬行，语义「路在延伸」；rotate 后 bg 沿元素本地 x 轴方向一致）
- **气泡立体感**：内顶部 2px 白高光；hover 组（`@media(hover:hover)` 桌面限定免触屏粘连）：气泡上浮 3px / skipbtn 微亮提起 / btab 提起（skipbtn 补 transition）
- **验证**：map_probe/mentor_probe × 四学科重组装全绿；pet 门厅全绿

### kidscraftai.com 风格借鉴三件套（同日；REA 静态解剖后用户拍板「134 先来」= eyebrow/pill/有色投影）

- **来源**：/reverse-engineer-anything 逆向 kidscraftai.com（curl HTML/CSS + headless 截图 + CSS token 蒸馏，证据 /tmp/kidscraft-site/ + kc_top/kc_full.png）；其设计语言=米底藏蓝、圆胖标题、pill 全圆、**有色投影**（shadow-pop 橙 45% 透明大半径柔光）、eyebrow 橙色字距小标签、全站仅 float+marquee 两个 keyframes
- **① eyebrow 小标签**：`.eyebrow`（11px/800/字距 .28em/橙 #c98a2e）门牌上方「第 N 站」，boss 段「最终站」；与 gate 共用 gateIn stagger 动画；讲解卡 `.tag` 绿底→淡橙底+字距（统一橙色小标签语言）
- **③ pill 全圆语言**：skipbtn 圆角 10px→9999px（padding 微调 4/11）；年级 tab 星数 `.bs` 裸字→白底 pill（on 态透白 .18）
- **④ 有色投影**：gate 柔光层棕灰→`color-mix(var(--tc) 26%)` 主题色染色（与描边同源，shadow-pop 哲学）；bigbtn 硬边立体保留 + 叠 `0 14px 26px -12px var(--green) 60%` 柔光——纸艺硬边身份与 pop 柔光并存
- **未采纳**：跑马灯/波浪弧（纵向卷轴语义不符+纸艺易土）、星星行加 pill（进度指示非分类标签，克制）
- **验证**：map_probe 四学科全绿（swings:false 为英语/科学每段 2 节点存量形态，--sx 恰好两值，非回归）；mentor_probe 答题链全通；滚底截图确认 boss「最终站」+ 金门牌淡金柔光

### 第二波：mentor 开口 + boss 旗漂浮 + 全组件盘点（同日；用户指令「继续第二波，所有 UI 组件过一波」）

- **组件盘点法**：28 项 UI 组件列表化逐一裁决（starbar/btab/gate/node/say/fx 等已达标 17 项不动；**numkey 数字键刻意保持方形**——键盘可辨识性优先于 pill 统一；care 条红系语义色不动）
- **② mentor 地图开口**：`.msay` 白对话气泡（不对称圆角+尾巴三角，复用 `.say` 语言）挂 next 节点旁，`floatY` 5s 轻漂浮；boss 解锁换文案「去毕业大阅兵！」；`--sx` 右摆（52px）节点气泡翻左侧 `.msay-l`，375px 窄屏断言无溢出
- **⑤ boss 旗漂浮**：`.trail.boss .pathend` 叠 `floatY`（nodeIn 后 1.3s 接管），普通段旗不动——「旗帜风中飘」语义比「门牌浮」自然，且不动 gate 微倾
- **pill 补齐**：homebtn/parentbtn/backbtn（导航三钮）、speakbtn、resetbtn、choice `.abc` 字母块全圆化
- **验证**：map_probe 四学科 + wave2_probe（msay 存在/位置/溢出/bossFloat 动画名/导航 9999px）+ mentor_probe 答题链，全绿零 pageerrors

### 第三波：顶部钮浮起 + hero + 答题页微交互 + 门厅对话框（同日；用户贴图点名「左右 2 个按钮没优化」）

- **病根定性**：homebtn/parentbtn/backbtn/speakbtn 米色底（#f4ead7）贴米色背景（#fdf7ea）几乎零对比，投影单层浅色——「素坯感」来源；fix=白卡底（#fffdf7）+ 硬边 0 3px 0 + 柔光双层投影 + 桌面 hover 提起
- **hero 语言**：eyebrow「每天闯一关 · 星星装满袋」+ h1 26→30px + 「大冒险」金橙 #c98a2e 染色——kidscraft 强调词染色同构；**build 脚本连带**：h1 改 span 结构后 yw/yy/kx_build 的 h1 replace 同步更新（第一版改动方向弄反+内层双引号打断外层字符串，python 重写三行修复，ast.parse 验证语法）
- **答题页微交互**：quizhead 进度/计星 pill 化；choice（排除 ok/bad 判定态）与 numkey 桌面 hover 微浮；correct-fx 金光脉冲（`::before` radial 金盘 `fxPop` .65s 扩散渐隐一次）
- **门厅 index.html**：pdbtn pill+硬边+hover 三件套；disabled「吃饱啦」灰底 #eae0cd 柔和字 #9a8c74 去投影（原 #d8cdb8+白字又灰又怪）；vacbtn 裸 emoji → 白底圆钮
- **验证**：wave2_probe/mentor_probe 全绿；四学科 h1+eyebrow grep 断言各就各位；截图目检 hero/顶部钮/宠物对话框/金光脉冲

### 第四波：UI 图标去 emoji 化（同日；用户澄清「整体 icon 优化，不一定只能用 emoji」）

- **分层策略**：系统 chrome 图标自绘 SVG（纸艺语言：棕描边 #a5825a + 暖填充 + round linejoin，与段尾旗/pin 星同族）；**内容级 emoji 保留**（81 关隐喻 icon、mentor 角色、宠物、庆祝 emoji——它们是内容语义，换 SVG 反而丢信息）
- **学科版 6 icon**：homebtn=小房子（金墙白门）、parentbtn=双人剪影（替换蓝系 👨‍👩‍👧）、speakbtn=金喇叭+声波弧 ×2、skipbtn=金色闪电 ×2 分支、locked node=灰棕挂锁+锁孔、starbar/quizhead 计星=金星（复用 pin 星路径）；engine 段 `ICONS` 常量 + head 静态区 inline SVG；`.icon` em 缩放基类随字号
- **门厅 4 徽章**：数学=四色运算符田字格、语文=书卷、英语=Aa 对话气泡、科学=锥形烧瓶——`fill="var(--c)"` 联动卡色（inline SVG 继承 CSS custom property），统一棕描边
- **未换**：★☆ 文本符号（观感干净）、← 返回箭头（字符非 emoji）、boss trail name 里的 🏆（在数据字符串里，CSS 够不着，收益低）
- **验证**：探针全绿；截图目检顶部三 icon/锁定节点挂锁/门厅四徽章/讲解卡喇叭全过

### 第五波：内容级角色 SVG 化 + 地图布局手术（同日；用户指令「尽量不用 emoji 用 SVG 画图」+ 贴英语版截图批「排版不好看，参考 kidscraft 布局」）

- **四学科 mentor 动物头**（源头 MENTOR 加 `svg` 字段，狐=数学；三 build 脚本改两段式替换：icon/name 单行 replace + svg 行 `re.subn` 正则注入——旧 `mentor_old` 全行匹配串因 svg 字段失效，有 assert 兜底）：语文=小鹿（驼色+鹿角线+白鼻梁）、英语=猫头鹰（暖褐+奶油面盘+金喙）、科学=小青蛙（草绿+凸眼+腮红）；风格契约对齐狐头（viewBox 32、暖棕描边 1.8、极简几何、圆润安全区）；5 处模板 `MENTOR.icon`→`MENTOR.svg`（mface/cf-m/mface-sm×2/msay），容器选择器控尺寸（.mface 30/.cf-m 34/.mface-sm 18/msay em）；mface 保留 kxc 摇摆动画（头像活了）
- **care 警示 SVG**：`.care::before` content:"⚠️" → 模板插 `ICONS.warn`（橙三角+叹号），`.cwarn` 绝对定位 20px；`replace('class="icon"','class="cwarn"')` 复用常量换类名
- **地图布局手术**（借鉴 kidscraft 步骤流）：①`body::before` 四角氛围光斑（克莱因蓝/橙/绿/陶土 radial 柔斑，fixed 不随滚动，radial 自软不加 filter 省 GPU）②nodes 伪元素星星贴纸（clip-path 五角星淡金 #eecb78，奇偶段左右交替贴边避开 ±72 摆动带，纯 CSS 不进 DOM）③SX 振幅 ±52→±72（路线更蜿蜒；**msay-l 翻侧判断 52→72 同步**——振幅与翻侧阈值耦合，改一必须改二）④段间收紧（eyebrow margin 26→20、nodes gap 26→24/padding 48→44）
- **门厅牧场去 emoji**：宠物 3 只 emoji → `PET_SVG` 动物头（与学科 MENTOR 同款保证角色一致）；🐾标题→爪印、🌙vacbtn+假期对话框→金月牙、✨地上有星星→四芒星、⭐学科计星→`UI_STAR` 金星、👛钱包→钱袋 SVG；**UI_STAR/UI_WALLET 必须置 script 顶部**（学科卡渲染循环先于牧场区执行，定义在后 = TDZ ReferenceError，实测踩坑）；三阶段成长 font-size 缩放改容器 width/height（SVG 不吃 font-size）；消息文案流 emoji（💤🎶✨🌙 提示句）与 h1 🎒 保留（内容语义）
- **保留区定性**：81 关隐喻 icon（🥕🍎📦 题目内容，300+ 手工 SVG 不现实）与文案流 emoji 保留——UI 件/角色/庆祝全 SVG 化收口
- **验证**：数学/英语 map_probe 三视口全绿、mentor_probe 答题链全绿（streak 文案 `${MENTOR.name}` 变量化，四学科角色一致）、index 牧场对话框探针（svg:true）；截图目检四只动物头圆润无吓人感、光斑氛围/贴纸/大摆动蜿蜒感到位

### 第五波返工：动物头撤退 + 节点卡片化 + UI 骨架 emoji 清理（同日；用户三连反馈「画的还没 emoji 好看」「布局怎么还没改」「框中框奇怪」）

- **动物头 SVG 撤退**（用户裁决：自绘狐/鹿/鸮小尺寸细节糊、鹿角不可见，不如 emoji）：源头 MENTOR 删 svg 字段回单行 emoji、5 处模板回 `MENTOR.icon`、4 条 svg 尺寸 CSS 删；三脚本两段式替换回旧单行（`/tmp/mentor_revert.py` 正则批量反做）；index PET_META/PET_SVG/模板/CSS 同步回 emoji。**教训：复杂角色脸（有物种特征的动物头）手绘 SVG 小尺寸辨识度劣于系统 emoji，别硬画；简单几何件（喇叭/月亮/挂锁/旗）SVG 化照旧**
- **地图节点卡片化**（两次「布局没改」批评的根治——氛围级微调用户看不到，动了结构）：node 从 96px 竖直小气泡改 **340px 横排步骤卡**（icon 块左 48px + 名字/星右 + 当前站指引 pill），kidscraft 步骤流语言；**摆动重设计**：inline `--sxr`（方向 ±1/0）× CSS `--amp`（振幅，宽屏 72px/窄屏 ≤520px 30px）——JS 管方向 CSS 管振幅，窄屏卡片宽不再溢出；next 指引弃 msay 旁挂气泡（宽卡+摆动+气泡在 640 容器必溢出）改**卡内 `.gopill`** 金 pill（mentor emoji+文案）；drawLinks 改卡底中点→下卡顶中点；locked 卡弱化半透明、done 主题色边+淡染底、next 金边+icon 呼吸；**框中框修复**（用户截图批）：bubble 去边框/投影改 `color-mix(var(--tc) 9%, #fff)` 淡染底融进卡片；name nowrap+ellipsis 兜底
- **UI 骨架 emoji 清理**（用户划界：「隐喻 emoji 没问题，UI 的 emoji 尽量不用」）：h1 五处 hero emoji 删（🏔️🏯🌍🔬🎒，hero 双色染色已够精神，不引入新手绘风险）；lvTitle「🎯复习时刻/⚡跳级挑战」、复习按钮、index MOOD_TXT「💤」、petMsg 三条（🎶✨🌙）全去 emoji 纯文字化；三脚本 h1 replace 匹配串同步去 emoji
- **探针同步**：map_probe `--sx`→`--sxr`、swings 阈值 3→2 档（英语版 12 短段每段 SR 重置，全图只出 -1/0 两档）；验证全绿后目检 next 卡单层盒感/index 牧场 emoji 回归

## 数学大冒险现状

- **81 关 / 六册**：g1×11、g2×16、g3×15、g4×15、g5×13、g6×11；每册 3–5 条主线 + 1 条 boss「综合大阅兵」（10 题全年级混排）
- **题量**：249 生成槽位 + 126 静态题（2026-12-11 全量 gen 化后）；生成器共享库 `GEN`（`Object.assign` 分块扩展），静态槽 `shuffleStatic` 乱序
- **错题本**：上限 12 条按权重重复；复习连对 2 次整关划掉，答错清零连胜
- **配套**：speechSynthesis 读题（zh-CN，rate 0.85）、采样音效 6 枚 base64 内嵌（correct/clear/wrong/fanfare/star/knock）、家长面板（星星/薄弱关/机制说明；右上角 icon 浮窗）
- **ai-tutor 补完三件套**（2026-12-12 审查后立项，引擎层改、三学科同步生效）：① 讲解卡**费曼引导条**（「当小老师讲给爸爸妈妈听」，补「学员独立解释」维度）；② 结算**星星逐颗叮音**（star-pling 采样，频谱画像挑中 1.78kHz 铃铛簇候选，与 star-pop 错峰动画 0/.18/.36s 同拍）；③ **跳级挑战**（每条非 boss 线 head 处 ⚡ 入口：线首/中/尾各抽 1 题，短线 2 题；答错即止不提示；全对解锁全线——**只开门不发星**，boss 解锁与 3 星语义不受影响；存档新增 `skipped` 字段，`bookState()` 惰性兜底旧档兼容）
- **体验四补**（2026-12-12 同日第二批）：① 门厅三学科卡**动态星数**（index.html 读各学科 localStorage，`data-total` 硬编码关数×3、改关数记得同步）；② 地图页**孩子侧复习入口**（`goReviewMap` 按钮，有错题才显示，打倒清空自动隐藏——与结算页入口双保险）；③ **复习打倒专属音**（knock-out 采样：piñata 破裂+上行闪亮尾，finishReview knocked 时刻专用）；④ 徽章字母引擎自适应 `ABCD".slice(0, opts.length)`，yw/yy 组装层 ABCD 补丁已删
- **地图顶角布局 + 门厅总星条**（2026-12-12 同日第三批，三个独立提交）：① 门厅按钮 `.homebtn` 对齐 `#app` 内容区左上角（`max(12px, calc(50% - 360px))`，宽屏档 -580px 对齐 1160px，不贴视口死边）；② **家长面板浮窗化**——页底 `<details>` 展开块改右上角 👨‍👩‍👧 单 icon（与门厅左上角对称）+ 点开浮窗对话框（遮罩居中、✕/点遮罩关；`parentStatus` 仍由 `renderTrailsBox` 刷新，开窗即最新；进关随 `#home` 隐藏）；③ 门厅 hero **总星条**（金色胶囊 `⭐ n / 924 颗星星`，三学科实收星求和，上限由三卡 `data-total` 动态求和——改关数仍只同步 data-total 一处；零进度显示「快来开门」灰弱化）

## 验证管线（改完必跑）

```bash
# 1. 提取脚本 + 语法
python3 -c "import re;html=open('小学数学大冒险.html').read();open('/tmp/aitutor_script.js','w').write(re.search(r'<script>([\s\S]*?)</script>',html).group(1))"
node --check /tmp/aitutor_script.js
# 2. 数据断言（结构/生成器 100 轮模糊/数学抽查/boss 专项）
node /tmp/aitutor_assert2.js
# 3. 五态截图（首页宽窄/讲解卡/答题卡/一年级 done+pin 态），拍前注入动画归零
bash /tmp/aitutor_shots.sh
```

## 数学上一轮已完成（2026-12-11）

错题间隔重测、语音读题、情境随机化、采样音效、连对 2 次解除、boss 大阅兵、家长薄弱关、答对 780ms 定格、讲解卡游戏化、地图蜿蜒小路化（SVG 金星 + 主题旗）、全按钮动效音、年级条 2×3、通用演示播放器（10 个方法关逐帧 demo）、结构化竖式 `.vert`（进位小 1 按学校规范写右下角、算完变淡 `.cy.old`）、fig 图示**全量覆盖 81 关**（65 关 fig + 10 关 demo）、讲解卡语音朗读（喇叭 + 一年级自动读 + 口语化符号读法）、家长面板**掌握度热力图**（底色=星级、红点=错次）、采样音效扩充（wrong 答错温和双音 / fanfare boss 毕业号角，3 候选频谱画像挑选）、**g2.mul0 + g2.riddle1 gen 化**（mulIntro 三型轮换 / riddle 三人三物双射+唯一性校验）、**计算类静态题全量 gen 化**（一至六年级 52 道计算/参数化题换成 52 个生成器，静态 178→126，剩余全部为概念说理/图形观察/量感常识题）。

## 道法学科全量铺开（2026-12-13，第五学科）

- **14 本全搞定**：统编版《道德与法治》12 册（df1a~df6b）+ 习近平思想学生读本 2 册（dfd 低年级 6 讲 / dfg 高年级 14 讲）——第五学科《道法大冒险.html》，食材取自 `/tmp/df_txt/`（pdftotext -layout 提取的教材文本）
- **管道五件套**（`src/df_*`，科学版 kx 同构改造）：`df_book_spec.md`（铺册规范）→ `df_data.js`（一上试水+工具函数）→ 13 个片段 `df_book_*.js`（单文件两节 §1 数据/§2 组件，锚点切分）→ `df_aggregate.js`（12 教材册聚合 6 年级入口，**读本册不聚合、排序块保序垫底**——kx 版会删丢，这是道法版唯一结构差异）→ `df_components.js`（DXC 注册表+四 kind 渲染，df1a 五组件）+ `df_assert.js`（结构/118 生成器×100 轮/67 fig↔组件对账/语义锚点/boss 覆盖）+ `df_build.py`（LS_KEY=df_v1、MENTOR=🐼小熊猫、无旧档迁移只留缺册补全、boss=道法小标兵、朗读册 df1）
- **结构**：聚合后 8 册 / 84 普通关（教材 6×12 + 读本 2×6）/ 92 关×3=276 星；每册 5~9 个 DGENP 生成器（全部 agent 自检 300 轮+我复验 50 轮）；df4a 首用 grow 组件（坚持做家务）
- **subagent 铺册纪律**：13 片段 3 并发起步（批 1）→ 用户明示收紧「2 个就行」→ 完成即补位保持 2 并发（全局 CLAUDE.md 已收紧 ≤2）；每片段交付后我复验（spec 自检+拼接禁项 grep+命名纪律）再入库
- **门厅**：第五学科卡（--pink 天平徽章、data-total=276）+ PET_META 加 🐸小青蛙（gold，科学）/🐼小熊猫（pink，道法）+ 叫声 tones 两段（square 波蛙鸣/中频双音熊猫哼）+「三只小家伙」文案动态化
- **踩坑实录**：① dfg 片段组件 key 写成 `dfgXxx`（spec 要求 `dgXxx`）——sed 机械替换修正，fig data-key 同步；② df_assert 生成器归属检查按聚合前册键（df1b）查聚合后 BOOKS（只有 df1）——改 `m[1].slice(1,2)` 取年级字符

## 加载提速：SWR Service Worker（2026-12-14）

用户反馈站点加载慢，诊断出病根：one-mac worker 对 HTML 发 `no-store`（2026-12-08 防 304 死结的产物），但 `__wv` 302 换键机制上线后死结根源已消灭，`no-store` 退化为「每次访问全量重拉」——五科 280-770KB 每次全下载。两层修复：

- **全局根治（one-mac worker.js）**：HTML 缓存头 `no-store` → `public, max-age=86400, stale-while-revalidate=86400`——同版本内浏览器 0 网络秒开；部署换代 302 换 `__wv` 键立效；忘递增 ASSET_VER 最多延迟 24h 封顶。302 响应本身保持 no-store（防「无戳 URL→302 旧版」被缓存住换代失效）。全站 HTML 作品同受益（otherworld-ride 3.8MB 最大受害者；壳页类 4-6KB 本来无感）
- **作品级增强（本仓库 `sw.js`）**：SWR Service Worker——缓存命中立即回（0 网络秒开）+ 后台滚动更新；缓存键统一去掉 `__wv/v=` 参数（无戳/有戳/换代共享一键，内容自愈，SW 恒定无需版本戳）；install 预热门厅（`./` 与 `./index.html` 双键——目录 URL 解析为 `/` 与导航键 `/index.html` 不一致是实测踩坑）；activate 惰性预热五科（挂 waitUntil 不阻塞）。注册只放门厅（骨架 head 插 script 会重置组装切头锚点「first `<script>` 之前」——五科不注册，从门厅进过一次即 scope 全接管；直开五科由 worker 长缓存兜底）
- **验证**：`src/sw_shots.mjs` 8 断言（注册/预热 7 键/键归一/二次导航 transferSize=0B/离线开科学/离线开门厅）+ 既有 63 断言全绿（lm_assert 26/mock 13/四科 16/数学 6 场景）

## 教学页滚动穿透修复（2026-12-13 同日）

用户真机反馈「教学页面滚动后头部与内容叠一起」（iOS Safari）：`html,body` 只设 height:100% 无 overflow:hidden——iOS 触摸滚动穿透到 `overflow:hidden` 的 `#level`（hidden 容器仍可被拖动的 iOS 特性），把固定头部拖错位叠到内容上；`.stage` 作为 flex 子项缺 `min-height:0`，滚动域失守。**骨架源头修三处**（小学数学大冒险.html，五学科组装继承）：body 加 `overflow:hidden + overscroll-behavior:none`、`#level`/`.stage` 加 `min-height:0`（stage 另加 `overscroll-behavior:contain` 断滚动链）——五产物全部重组装，df/kx 双断言回归全绿。桌面 headless 无法完全模拟 iOS 触摸链，待真机复验。

## 下一步候选（2026-12-12 会话定性）

- **真机触屏验证**（先做）：iOS Safari 真机过一遍——禁双击缩放/长按框选/浮窗滚动穿透，只有真机能暴露；局域网 `http://<Mac IP>:8642/` 直连
- **真实孩子试玩一轮**：观察讲解卡跳过率、两次错后的提示链是否接得住、跳级挑战有没有人主动用——反馈回来再定下一轮打磨方向
- 搁置：音效解锁时刻（无干净挂点；若加「boss 解锁」独立事件再考虑）、竖式 demo 帧的 `.vpre` 结构化（收益低）、combo 连击反馈（收益递减）
