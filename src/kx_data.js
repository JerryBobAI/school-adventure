"use strict";
/* ============================================================
   科学大冒险 · 二年级上册（第一单元试水）
   教材底座：人教版科学二年级上册第一单元「植物的生活」3 课
   （养植物 / 谁的植物长得好 / 我们离不开植物 + 单元回顾）
   题目：情境类生成器随机出题（换主角换天数换植物），
   知识点表述类精写静态、选项乱序——孩子背不住答案，只能真会。
   ============================================================ */

/* ---------- 工具 ---------- */
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
// 生成乱序 choice 题（gen 用）：opts 全集数组，ansIdx 为正确项下标
function cQ(q, opts, ansIdx, hint) {
  const idx = shuffleArr(opts.map((_, i) => i));
  return { q, type: "choice", opts: idx.map(i => opts[i]), ans: idx.indexOf(ansIdx), hint };
}
// 静态 choice 题运行时乱序
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  const out = { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
  if (q.fig) out.fig = q.fig;
  return out;
}
// 干扰挑选：从候选池按「文本不重复」挑 n 个（防退化参数撞车）
function pickWrong(pool, seen, n) {
  const out = [];
  for (const w of shuffleArr(pool)) {
    if (seen.has(w)) continue;
    seen.add(w); out.push(w);
    if (out.length === n) break;
  }
  return out;
}

/* ---------- 资料库（人教版科学二上 · 第一单元） ---------- */
// 有生命 / 无生命（第 1 课：找一片绿地观察）
const LIFE = {
  yes: ["小草", "大树", "蚂蚁", "麻雀", "池塘里的小鱼", "蜗牛"],
  no: ["石头", "栏杆", "长椅", "白云", "玩具机器人", "小汽车", "教学楼"],
};
// 栽种准备（第 1 课：栽一盆植物）
const PREP = ["花盆", "营养土", "小铲子", "洒水壶", "种子或小苗"];
const PREP_NO = ["积木", "蜡笔", "遥控器", "薯片", "玩具车"];
// 水培拓展（第 1 课拓展：没有土壤可以养植物吗）
const WATERP = [
  ["芹菜", "泡在水杯里，长出了白白的新根"],
  ["大蒜", "放在水盘里，抽出了绿绿的蒜苗"],
  ["风眼莲", "整个漂在池塘水面上，根垂在水里"],
];
// 养护情境（第 2 课：植物生长需要什么）——主角/天数/症状/病因 参数化
const NEEDCASE = [
  ["乐乐", 5, "叶子耷拉下来，垂头丧气", "好多天没浇水，植物缺水了"],
  ["小雨", 7, "叶子发黄发蔫，都倒了", "土壤干了，太久没有浇水"],
  ["安安", 3, "新芽没精神，叶子软软的", "已经缺水好几天了"],
];
// 不同环境中的植物（第 2 课拓展）——植物/住处/本领
const ENVS = [
  ["胡杨", "干旱的沙漠里", "把根扎得很深很深，到地下找水"],
  ["瓦松", "屋顶的瓦缝间", "耐旱，靠一点点雨水就能活"],
  ["睡莲", "池塘的水里", "叶子浮在水面上，根泡在水里"],
];
// 食物来源（第 3 课：哪些食物来自植物）——食物/植物/加工过程
const FOOD = [
  ["米饭", "水稻", "水稻脱掉稻壳、蒸熟"],
  ["馒头", "小麦", "小麦磨成面粉再蒸"],
  ["爆米花", "玉米", "玉米粒加热爆开"],
  ["豆腐", "大豆", "大豆磨浆、点卤"],
];
// 植物用途（第 3 课：植物还有哪些用途）——物品/来源植物/加工过程
const USES = [
  ["衣服", "棉花", "棉花纺成线、织成布"],
  ["汽车轮胎", "橡胶树", "橡胶树割出的胶汁做成橡胶"],
  ["桌椅", "树木", "木头锯成板材、钉成家具"],
  ["山楂片（中药）", "山楂树", "植物的果实可以入药"],
];

/* ---------- 册与主线（试水：第一单元 3 条主线 × 2 关） ---------- */
const BOOKS = {};
BOOKS.kx2 = { name: "二年级上", ready: true, sub: "人教版科学二上 · 第一单元「植物的生活」", trails: [] };
BOOKS.kx2.trails = [
  { key: "kx2t1", name: "🌱 栽一盆植物", color: "var(--green)", note: "会分辨有生命的，会亲手栽下一盆植物", levels: ["kx2.zai1", "kx2.zai2"] },
  { key: "kx2t2", name: "☀️ 长得好的秘密", color: "var(--blue)", note: "水和阳光两样宝贝，一个都不能少", levels: ["kx2.grow1", "kx2.grow2"] },
  { key: "kx2t3", name: "🍚 植物的礼物", color: "var(--amber)", note: "衣食住行药，处处都有植物的身影", levels: ["kx2.gift1", "kx2.gift2"] },
  { key: "kx2tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["kx2.boss"] },
];

/* ---------- 参数化生成器 ---------- */
const KGENP = {
  // 有生命辨析：正确项从「有生命池」抽，干扰从「无生命池」抽
  lifeP() {
    const t = pick(LIFE.yes);
    const w = pickWrong(LIFE.no, new Set(), 2);
    return cQ(`下面哪个是<b>有生命</b>的？`, [t, ...w], 0,
      `<b>${t}</b>会长大、需要喝水晒太阳——有生命；${w.join("、")}不会长大、也不需要吃饭喝水——没有生命。`);
  },
  // 栽种准备：正确项从工具池抽，干扰从玩具池抽
  prepP() {
    const t = pick(PREP);
    const w = pickWrong(PREP_NO, new Set(), 2);
    return cQ(`栽一盆植物，<b>需要</b>准备哪样？`, [t, ...w], 0,
      `栽种要用 <b>${t}</b>——花盆、营养土、小铲子、洒水壶这些是种植物的家伙什；${w.join("、")}是玩的，帮不上忙。`);
  },
  // 水培拓展：换植物参数化
  waterP() {
    const [plant, feat] = pick(WATERP);
    return cQ(`没有土壤，<b>${plant}</b>泡在水里能活着吗？`,
      ["能——有些植物没有土壤也能生长", "不能——离开土一定枯死", "不能——植物只喝土里的水"], 0,
      `${plant}${feat}——<b>有些植物没有土壤也能生长</b>。不过大多数植物还是在土里长得最好。`);
  },
  // 养护情境说理（核心生成器）：换主角换天数，症状与病因成对出现
  needP() {
    const [who, days, sign, why] = pick(NEEDCASE);
    return cQ(`${who}出门 ${days} 天，回家发现植物${sign}。最可能是因为——`,
      ["缺水了，该浇适量的水", "水浇得太多，淹坏了", "肥料不够，要猛加肥"], 0,
      `${why}——植物生长需要<b>水</b>，好多天不浇就会打蔫倒下。浇上适量的水，慢慢就精神了。`);
  },
  // 不同环境植物：换植物参数化
  envP() {
    const [plant, place, feat] = pick(ENVS);
    const w = pickWrong(ENVS.filter(x => x[0] !== plant).map(x => x[1]), new Set([place]), 2);
    return cQ(`「<b>${plant}</b>」住在什么样的环境里？`, [place, ...w], 0,
      `${plant}住在${place}——它${feat}。家千差万别，但<b>水和阳光</b>一样都不能少。`);
  },
  // 食物来源：换食物参数化
  foodP() {
    const [food, plant, how] = pick(FOOD);
    const w = pickWrong(FOOD.filter(x => x[1] !== plant).map(x => x[1]), new Set([plant]), 2);
    return cQ(`我们吃的「<b>${food}</b>」，来自哪种植物？`, [plant, ...w], 0,
      `${food}是${how}——它来自<b>${plant}</b>。想一想这种植物在地里长什么样！`);
  },
  // 植物用途：换物品参数化
  useP() {
    const [thing, plant, how] = pick(USES);
    const w = pickWrong(USES.filter(x => x[1] !== plant).map(x => x[1]), new Set([plant]), 2);
    return cQ(`做「<b>${thing}</b>」要用到哪种植物？`, [plant, ...w], 0,
      `${how}——${thing}背后藏着<b>${plant}</b>。衣、食、住、行、药，处处有植物。`);
  },
};

/* ---------- 关卡（第一单元试水：3 线 6 关） ---------- */
const LEVELS = {};
Object.assign(LEVELS, {
  "kx2.zai1": { icon: "🔍", name: "谁是有生命的", trail: "kx2t1",
    lesson: { tag: "底层逻辑 1", title: "会「长大」的才是活的",
      say: "找一片绿地观察：小草、大树、蚂蚁、麻雀是<b>有生命</b>的；石头、栏杆、长椅<b>没有生命</b>。<br>怎么分辨？看三条——会<b>长大</b>、要<b>吃喝</b>（喝水晒太阳）、是<b>活的</b>。",
      care: "小心：<b>会动 ≠ 有生命</b>！风吹树叶摇摇晃晃，那是风在动，不是树叶活着。看它会不会长大、需不需要水。",
      fig: "<div class='kxc' data-kxc='pick' data-key='alive'></div>" },
    quiz: [
      { gen: () => KGENP.lifeP() }, { gen: () => KGENP.lifeP() },
      { q: "风吹得树叶摇摇晃晃，树叶会「动」，它算有生命吗？", type: "choice", opts: ["算——它会长大、需要水和阳光", "不算——会动的才有生命", "不算——只有动物有生命"], ans: 0, hint: "树叶<b>算有生命</b>：它自己会长大、需要喝水晒太阳。「动」是风带的，判断要看会不会长大、要不要营养。" },
      { gen: () => KGENP.lifeP() },
      { q: "观察完绿地，为什么要认真洗手？", type: "choice", opts: ["泥土里可能有脏东西和细菌", "手上有植物的味道", "老师要求的规矩"], ans: 0, hint: "像<b>小科学家</b>一样观察后要洗手——泥土和植物上可能有细菌，讲卫生才能健健康康做研究。" },
    ] },
  "kx2.zai2": { icon: "🪴", name: "栽种三步法", trail: "kx2t1",
    lesson: { tag: "底层逻辑 2", title: "铺土 → 栽苗 → 浇水",
      say: "亲手栽一盆：①盆里<b>铺土</b> ②栽苗、<b>压实</b>泥土 ③<b>浇透</b>水。<br>最后贴上<b>标签</b>，写清植物名称和种植人——这就是你的第一份科学记录！",
      care: "小心：<b>顺序别乱</b>——先栽苗再铺土会压伤苗；不压实土，根站不稳、喝不上水。",
      fig: "<div class='kxc' data-kxc='sort' data-key='plant'></div>" },
    quiz: [
      { q: "栽植物的<b>第一步</b>做什么？", type: "choice", opts: ["往盆里铺营养土", "先浇一大盆水", "把苗的叶子摘掉几片"], ans: 0, hint: "第一步<b>铺土</b>——给根安家。顺序是：铺土 → 栽苗压实 → 浇透水。" },
      { gen: () => KGENP.prepP() },
      { q: "为什么要给花盆贴标签？", type: "choice", opts: ["记录植物名称和种植人，方便持续观察", "贴了标签植物长得更快", "不贴标签花盆会丢"], ans: 0, hint: "标签是<b>科学记录</b>的开始——写清「这是什么、谁种的」，以后每次观察才能对上号。" },
      { gen: () => KGENP.waterP() },
      { q: "栽好苗后，土要压实还是松松的就行？", type: "choice", opts: ["压实——根才站得稳、贴得上土", "越松越好——根透气", "用脚踩实最省力"], ans: 0, hint: "<b>压实</b>泥土，根才能和土贴紧——站得稳，才喝得到土里的水。太松根会悬空，苗站不稳。" },
    ] },
  "kx2.grow1": { icon: "💧", name: "两样宝贝", trail: "kx2t2",
    lesson: { tag: "底层逻辑 1", title: "水 + 阳光，缺一打蔫",
      say: "两份养护记录摆在一起：<b>阳台 + 适量浇水</b> → 长得精神；<b>好多天不浇水</b> → 叶子耷拉、倒下。<br>植物生长需要<b>水</b>和<b>阳光</b>——这是它吃饭晒太阳的方式。",
      care: "小心：<b>浇太多水也长不好</b>——根泡在水里会烂。「适量」和「天天有」一样重要，不是越多越好。",
      fig: "<div class='kxc' data-kxc='grow' data-key='flower'></div>" },
    quiz: [
      { gen: () => KGENP.needP() }, { gen: () => KGENP.needP() },
      { q: "浇水的正确做法是？", type: "choice", opts: ["适量浇，土干了就补", "想起来就猛浇一大盆", "从不浇水，靠下雨"], ans: 0, hint: "<b>适量</b>浇——土干了补一点。猛浇会把根泡烂，不浇叶子会倒：浇水的学问在「适量」。" },
      { q: "想让盆栽晒够阳光，应该放在哪？", type: "choice", opts: ["阳光充足的阳台", "床底下", "拉上窗帘的柜子边"], ans: 0, hint: "植物生长需要<b>阳光</b>——阳台光照足。长期放暗处，叶子会又黄又弱。" },
      { gen: () => KGENP.needP() },
    ] },
  "kx2.grow2": { icon: "🏜️", name: "家不同，需求同", trail: "kx2t2",
    lesson: { tag: "底层逻辑 2", title: "沙漠、屋顶、池塘",
      say: "胡杨住在<b>沙漠</b>，瓦松长在<b>屋顶瓦缝</b>，睡莲泡在<b>池塘</b>——家千差万别。<br>但维持生存都需要<b>相同的东西</b>：水、阳光。环境不同，需求相同。",
      care: "小心：别以为「沙漠植物不需要水」——胡杨把根扎到很深的地下<b>找水</b>，不是不需要。",
      fig: "<div class='kxc' data-kxc='flip' data-key='env'></div>" },
    quiz: [
      { gen: () => KGENP.envP() }, { gen: () => KGENP.envP() },
      { q: "沙漠里的胡杨，根为什么扎得特别深？", type: "choice", opts: ["往地下深处找水喝", "抓牢沙子不被风吹走就行", "沙漠的土太好吃"], ans: 0, hint: "沙漠雨水少，胡杨把根扎到<b>深处找水</b>——不是不需要水，是想尽办法弄到水。" },
      { q: "不同环境里的植物，维持生存共同需要的是？", type: "choice", opts: ["水和阳光", "只有土壤", "只有肥料"], ans: 0, hint: "沙漠、屋顶、池塘环境不同，但都要<b>水</b>和<b>阳光</b>——这是植物生存的共同条件。" },
      { q: "小白菜的叶子倒了，哪个改进方案最靠谱？", type: "choice", opts: ["挪到阳台，定时浇适量的水", "挪进柜子避避光", "一次浇半个月的量"], ans: 0, hint: "对症下药：叶子倒多是<b>缺水或缺阳光</b>——挪到阳台 + 定时适量浇水。柜子里更暗，猛浇会烂根。" },
    ] },
  "kx2.gift1": { icon: "🍚", name: "饭碗里的植物", trail: "kx2t3",
    lesson: { tag: "底层逻辑 1", title: "追着食物找植物",
      say: "我们的许多<b>食物来自植物</b>：白米饭 ← <b>水稻</b>脱壳蒸熟；馒头 ← <b>小麦</b>磨粉；爆米花 ← <b>玉米</b>；豆腐 ← <b>大豆</b>。<br>吃一口饭，等于吃了好几种植物！",
      care: "小心：馒头不是地里长出来就白白软软——麦粒要<b>磨成面粉</b>再蒸。追食物要倒着想：<b>饭桌 → 加工 → 地里</b>。",
      fig: "<div class='kxc' data-kxc='flip' data-key='food'></div>" },
    quiz: [
      { gen: () => KGENP.foodP() }, { gen: () => KGENP.foodP() },
      { gen: () => KGENP.foodP() },
      { q: "豆腐来自大豆，那豆浆来自什么？", type: "choice", opts: ["也是大豆——泡软磨浆煮开", "水稻", "一种叫「豆浆树」的植物"], ans: 0, hint: "豆浆和豆腐是<b>一对兄弟</b>：都是大豆做的——泡软、磨浆，一个点卤成豆腐，一个煮开成豆浆。" },
      { q: "下面哪种食物<b>不是</b>来自植物？", type: "choice", opts: ["鸡蛋", "米饭", "馒头"], ans: 0, hint: "鸡蛋来自<b>母鸡</b>——动物。米饭来自水稻、馒头来自小麦，都是植物。分清「动物给的」和「植物给的」。" },
    ] },
  "kx2.gift2": { icon: "🧥", name: "衣食住行都有它", trail: "kx2t3",
    lesson: { tag: "底层逻辑 2", title: "不止吃饭——还能穿、住、行、入药",
      say: "棉花 → <b>衣服</b>（衣）；树木 → <b>桌椅房子</b>（住）；橡胶树 → <b>轮胎</b>（行）；植物还能做<b>药</b>——黄花蒿里的<b>青蒿素</b>救了无数疟疾病人，屠呦呦奶奶因此获得 2015 年诺贝尔奖。",
      care: "小心：轮胎黑乎乎的，跟植物八竿子打不着？<b>橡胶来自橡胶树的胶汁</b>——别被颜色骗了。",
      fig: "<div class='kxc' data-kxc='pick' data-key='use'></div>" },
    quiz: [
      { gen: () => KGENP.useP() }, { gen: () => KGENP.useP() },
      { gen: () => KGENP.useP() },
      { q: "青蒿素来自哪种植物？", type: "choice", opts: ["黄花蒿", "水稻", "棉花"], ans: 0, hint: "黄花蒿 → <b>青蒿素</b> → 治疟疾的药。我国科学家<b>屠呦呦</b>因此获 2015 年诺贝尔奖——一株小草，改变世界。" },
      { q: "怎样珍惜和保护植物？", type: "choice", opts: ["不摘花、不踩草坪，节约用纸", "摘一朵研究完再放回去", "折根枝条做标本没关系"], ans: 0, hint: "<b>不摘花、不踩草坪</b>；纸来自树木——节约用纸也是保护植物。植物对我们很重要，轮到我们保护它们。" },
    ] },
});
