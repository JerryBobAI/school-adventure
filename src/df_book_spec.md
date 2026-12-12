# 道法大冒险 · 铺册数据片段规格（13 册通用）

为统编版小学《道德与法治》教材的闯关游戏（道法大冒险.html）写一册的数据层片段。
成品参照：`src/df_data.js`（一年级上册试水版）——**动笔前必读全文**，你的输出与它同构。
科学版同构参照（更完整的样例库）：`src/kx_data.js` 与 `src/kx_book_kx1a.js`。

## 一、输出文件与结构

输出到指定的 `src/df_book_<册key>.js`，**单文件两节**，中间用固定标记行切分（组装脚本按它切）：

```js
/* ============================================================
   道法大冒险 · <年级><上/下>册（<单元主题概括>）
   教材底座：统编版道德与法治<年级><上/下>册 · 精选三单元
   题目：情境判断类生成器随机出题，知识点表述类精写静态、选项乱序。
   ============================================================ */

/* ---------- <册段> 资料库 ---------- */
const D1B_XXX = [...];   // 你的资料池（命名见命名纪律）

/* ---------- <册key> 册与主线 ---------- */
BOOKS.<册key> = { name: "<年级>", ready: true, sub: "统编版道法<年级><上/下> · <三个单元主题用 / 分隔>", trails: [ ...4 条（3 普通 + 1 boss trail）... ] };

/* ---------- <册段> 参数化生成器 ---------- */
Object.assign(DGENP, { d1bXxxP() { ... }, ... });

/* ---------- <册key> 关卡 ---------- */
Object.assign(LEVELS, { "<册key>.xxx1": {...}, ... });

/* ===== §2 组件层（DXC 配置）===== */
Object.assign(DXC.flip, { d1bXxx: {...} });
Object.assign(DXC.pick, { d1bYyy: {...} });
```

- §1/§2 之间**必须**正好一行 `/* ===== §2 组件层（DXC 配置）===== */`（组装切分锚点）。
- **禁止**在片段里重复定义 `rint / pick / shuffleArr / cQ / shuffleStatic / pickWrong`——它们在 df_data.js 已 const 声明，13 个片段与它拼进同一作用域，重复声明直接 SyntaxError。
- **禁止** `"use strict";` 开头（同上）。
- BOOKS / LEVELS / DGENP / DXC 由宿主提供，直接用，不要 const 重建。
- §2 标记行后面直接写 Object.assign，**不要**在标记行下再空行或加小标题（组装脚本按行切分，标记行下一行起进组件段）。

## 二、结构模板（与 df_data.js 逐字段同构）

### trails（BOOKS.<册key>.trails，共 4 条）

```js
[
  { key: "<册key>t1", name: "🌱 <线名>", color: "var(--green)", note: "<一句话线目标>", levels: ["<册key>.<词>1", "<册key>.<词>2"] },
  { key: "<册key>t2", name: "<emoji> <线名>", color: "var(--blue)",  note: "...", levels: [...] },
  { key: "<册key>t3", name: "<emoji> <线名>", color: "var(--amber)", note: "...", levels: [...] },
  { key: "<册key>tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["<册key>.boss"] },
]
```

boss 关卡本身由组装层自动注册，**LEVELS 里不要写 boss 关**。线名带一个贴题 emoji；三线 color 依次 green/blue/amber。

### 关卡（每册恰好 6 个普通关，每关恰好 5 题）

```js
"<册key>.<词>1": { icon: "<emoji>", name: "<中文短名>", trail: "<册key>t1",
  lesson: { tag: "好习惯 1", title: "<一句话原理>",
    say: "<讲解，2~3 行，<br> 分行，<b> 包关键概念>",
    care: "小心：<破除一个常见误解>",
    fig: "<div class='dxc' data-dxc='<kind>' data-key='<册段Xxx>'></div>" },   // fig 可省略，见组件点位规则
  quiz: [ 5 题 ] },
```

- tag 统一「好习惯 1」/「好习惯 2」/「明道理 1」/「守规则 1」等（道法语境：习惯/道理/规则/安全/法治四类词轮换，同线两关 tag 同词递增序号）。
- 每线 2 关：第 1 关 lesson 讲「是什么/怎么做」，第 2 关讲「为什么/怎样做得更好」。

### quiz 编排规则

每关 5 题，gen 与静态交错（参考 df_data.js 节奏：2gen+1静+1gen+1静 / 1静+1gen+1静+1gen+1静 / 3gen+2静 均可，**首题建议 gen**）：

- gen 题：`{ gen: () => DGENP.d1bXxxP() }`——同一生成器一关内最多出现 3 次。
- 静态题：`{ q, type: "choice", opts: [3~4 项], ans: 0, hint }`——**正确项恒写 opts[0]、ans 恒 0**（运行时引擎乱序）。干扰项要有迷惑性但明确错误，绝不与正确项等价。
- hint 是说理卡：解释为什么选对、错在哪，`<b>` 包关键概念，至少一句话。

### 生成器（DGENP）规则

- 情境参数化：`const [a,b,c] = pick(<池>);` 换主角/换场景/换物品；干扰项用 `pickWrong(<池>, new Set([...]), n)` 防重复。
- 全部经 `cQ(题干, [正确项, ...干扰], 0, hint)` 产出（cQ 内部乱序，ansIdx 指正确项在**传入数组**中的下标，恒传 0）。
- **正确项与 hint 必须语义咬合**：断言会检查「正确项核心词出现在 hint 里」。
- 每个生成器 50~200 轮随机不崩：池子去重、pickWrong 池容量 ≥ 干扰数、模板字符串无未转义引号。
- 数量：每册 5~9 个，覆盖该册核心概念；至少 2 个是「换情境参数化」的深生成器（不只换名字，题干情境也变）。

## 三、组件层（§2）——四种 kind 配置结构

每册**至少 3 个组件点位**（每条线至少 1 关配 fig），低年级册（一二年级）建议 4~5 个。kind 四选一：

```js
// flip 翻卡：正面 icon+名字，翻面看讲解
Object.assign(DXC.flip, { d1bClass: {
  cards: [ { icon: "🎒", name: "整理书包", back: "晚上<b>按课表</b>装好书本文具，早上不慌张" }, ... 3~6 张 ],
  foot: "<底部一句话总结>",
  hint: "👆 点卡片翻面，看看……",
} } });

// pick 分类投桶：点卡再点桶
Object.assign(DXC.pick, { d1bSafe: {
  buckets: [ { icon: "✅", name: "可以做" }, { icon: "❌", name: "有危险" } ],
  cards: [ { id: 1, icon: "🚦", label: "绿灯亮了走斑马线", to: 0 }, ... 6~8 张 ],
  done: "<全对后一句话>",
} } });

// sort 步骤排序：按正确顺序点击
Object.assign(DXC.sort, { d1bSteps: {
  slotN: 4,
  items: [ { id: 1, icon: "🥣", label: "<第一步>" }, ... ],   // id 顺序 = 正确顺序
  done: "<完成鼓励>",
} } });

// grow 按住浇水（仅适合「持续坚持/习惯养成」类概念，慎用）
Object.assign(DXC.grow, { d1bHabit: { tip: "...", full: "...", again: "🔄 再来一次" } });
```

- 组件 key 一律册段前缀（如 `d1bClass`）。
- **Object.assign 必须按 kind 拆开**：写 `Object.assign(DXC.flip, { d1bX: {...} });`、`Object.assign(DXC.pick, { d1bY: {...} });`——**禁止** `Object.assign(DXC, { flip: {...} })` 整包形态（kind 级 assign 会整包替换注册表，冲掉其他册的同类组件；科学版 2026-12-12 实锤）。
- 组件一律**不用** `speak`（道法词汇是中文，say 必须纯英文的约束下没法用 TTS）。

## 四、命名纪律（跨册拼接零冲突的硬约束）

| 对象 | 模式 | 例 |
|---|---|---|
| 册 key | df<年级><a/b> | `df1a`（一上）`df1b`（一下）… `df6b`（六下）；读本：`dfd`（低年级读本）/ `dfg`（高年级读本） |
| trail key | `<册key>t<1/2/3>` / `<册key>tb` | `df1at1` |
| 关卡 key | `<册key>.<词><1/2>` | `df1a.fun1` |
| 资料池 const | `<册段>_<语义>` 全大写 | `D1A_RULES`（册段 = 册 key 去掉 f：d1a/d1b/…/d6b；读本 dd / dg） |
| 生成器 | `<册段><语义驼峰>P` | `d1aRuleP` |
| 组件 key | `<册段><语义驼峰>` | `d1aRule` |

## 五、文案风格（质量核心）

- **语言随年级爬坡**：一二年级短句、口语、生活比喻（「红灯停，绿灯行」式口诀）；三四年级完整说理+规则意识（「规则面前人人一样」）；五六年级可用法治/公民语言（「权利与义务」「宪法是根本大法」），生词括号白话解释。
- say：总分结构，先摆情境/事实，再提炼道理；`<b>` 只包概念词，不整句加粗。
- care：以「小心：」开头，**破除一个真实常见误解**（不是凑数的警告。例：「小心：<b>守规则不是胆小</b>——规则是保护每个人的安全线，不守规则的人才是把自己和别人放在危险里。」）。
- hint：说理为什么对 + 一句迁移（「想想……」）；与正确项咬合。
- 教材事实必须与教材一致——**写题前先精读该册 PDF 提取文本**（路径见任务说明），题目情境优先取教材里的例子（活动/儿歌/故事名）。
- 一册 30 题（6 关×5）内不得重复题干；跨册概念重叠时（如多个年级都讲安全）角度必须差异化（本册教材的侧重点）。
- 价值观题口径与教材一致，不拔高不掺入教材外的政治表述；读本册（dfd/dfg）以教材里的故事与榜样为素材（如「半条被子」），题面讲行为与品质，不考抽象概念背诵。

## 六、读本册特别条款（仅 dfd / dfg 适用）

- 读本不是教材，无「单元」概念：按「讲」组织。dfd（低年级读本 6 讲）精选三条主题线；dfg（高年级读本 14 讲）精选三条主题线（如：梦想与奋斗 / 法治与规则 / 精神与榜样）。
- 册名 `name` 写「读本·低年级」/「读本·高年级」，`sub` 写「习近平新时代中国特色社会主义思想学生读本 · <三条线主题>」。
- trail 名不带年级，直接用主题（如「🇨🇳 我爱你中国」「⚖️ 规则与法律」「⭐ 榜样的力量」）。
- 其余结构（6 关×5 题、生成器、组件、boss trail）与教材册完全一致。

## 七、自检（交付前必须全绿）

```bash
node -e '
const fs=require("fs");
const d=fs.readFileSync(process.argv[1],"utf8").split("/* ===== §2 组件层");
if(d.length!==2)throw"§2 锚点必须恰好一行";
const BK=process.argv[2];
// pre：宿主 stub——BOOKS/LEVELS/DGENP + df_data.js 的工具函数（片段禁重复定义，单文件自检必须补）
const pre=`const BOOKS={},LEVELS={},DGENP={};
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffleArr(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}
function cQ(q,opts,ansIdx,hint){const idx=shuffleArr(opts.map((_,i)=>i));return{q,type:"choice",opts:idx.map(i=>opts[i]),ans:idx.indexOf(ansIdx),hint};}
function pickWrong(pool,seen,n){const out=[];for(const w of shuffleArr(pool)){if(seen.has(w))continue;seen.add(w);out.push(w);if(out.length===n)break;}return out;}`;
new Function(pre+d[0]+`
if(BOOKS.${BK}.trails.filter(t=>!t.boss).length!==3)throw"trails!=3";
if(Object.keys(LEVELS).length!==6)throw"levels!=6";
for(const k of Object.keys(LEVELS)){const L=LEVELS[k];if(!L.trail.startsWith("${BK}t"))throw"trail回指";
 if(L.quiz.length!==5)throw k+" quiz!=5";
 for(const it of L.quiz){if(it.gen)continue;if(it.ans!==0)throw k+" 静态题 ans!=0";if(it.opts[0]!==it.opts[it.ans])throw k+" 正确项不在 opts[0]";}}
for(const g of Object.keys(DGENP))for(let i=0;i<50;i++){const q=DGENP[g]();
 if(new Set(q.opts).size!==q.opts.length)throw g+" 选项重复";
 if(!(q.ans>=0&&q.ans<q.opts.length))throw g+" ans 越界";
 if(!q.hint||!q.q)throw g+" hint/题干空";
 const core=q.opts[q.ans].replace(/[<b>|，。！？—\s-]/g,"").slice(0,4);
 if(core.length>=2&&!q.hint.includes(core.slice(0,2)))throw g+" hint 与正确项脱节";}
console.log("SELF_OK");`)();' src/df_book_<册key>.js <册key>
```

外加 `node --check src/df_book_<册key>.js`（§2 引用 DXC 会 ReferenceError 但 --check 只查语法）。
