"use strict";
/* ============================================================
   英语大冒险 · 一年级（人教新起点 Starting Line 上下册）
   ai-tutor 三步法（知识地图→底层逻辑→反向测验）网页化
   教材底座：上册 Starter + 6 单元（School/Face/Animals/Numbers/Colours/Fruit）
            下册 6 单元（Classroom/Room/Toys/Food/Drink/Clothes）
   题型：词汇认读 + 听音辨词（speechSynthesis en-US 读单词，Q.en 字段）
        + 句型情景（教材常用语表）；emoji 图题池只收贴切词条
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

/* ---------- 词汇资料库（人教新起点一年级上下册，词条 = [英文, 中文, emoji]） ---------- */
// emoji = null 表示无贴切图（不进图题池），一年级把错误联想记住比没图更糟
const W_SCHOOL = [["pencil", "铅笔", "✏️"], ["ruler", "尺子", "📏"], ["schoolbag", "书包", "🎒"], ["book", "书本", "📖"], ["teacher", "老师", "🧑‍🏫"]];
const W_FACE = [["face", "脸", "🙂"], ["ear", "耳朵", "👂"], ["eye", "眼睛", "👁️"], ["nose", "鼻子", "👃"], ["mouth", "嘴巴", "👄"]];
const W_ANIMAL = [["cat", "猫", "🐱"], ["dog", "狗", "🐶"], ["bird", "鸟", "🐦"], ["monkey", "猴子", "🐵"], ["tiger", "老虎", "🐯"]];
const W_COLOUR = [["red", "红色", "🔴"], ["yellow", "黄色", "🟡"], ["blue", "蓝色", "🔵"], ["green", "绿色", "🟢"], ["black", "黑色", "⚫"]];
const W_FRUIT = [["apple", "苹果", "🍎"], ["pear", "梨", "🍐"], ["banana", "香蕉", "🍌"], ["orange", "橙子", "🍊"]];
const W_CLASS = [["blackboard", "黑板", null], ["chair", "椅子", "🪑"], ["desk", "书桌", null], ["door", "门", "🚪"], ["light", "灯", "💡"]];
const W_TOY = [["ball", "球", "⚽"], ["bear", "玩具熊", "🧸"], ["car", "小汽车", "🚗"], ["doll", "娃娃", null], ["plane", "飞机", "✈️"], ["train", "火车", "🚂"]];
const W_FOOD = [["egg", "鸡蛋", "🥚"], ["chicken", "鸡", "🐔"], ["fish", "鱼", "🐟"], ["noodles", "面条", "🍜"], ["rice", "米饭", "🍚"], ["vegetable", "蔬菜", null]];
const W_DRINK = [["water", "水", "💧"], ["juice", "果汁", "🧃"], ["milk", "牛奶", "🥛"], ["tea", "茶", "🍵"]];
const W_CLOTH = [["shirt", "衬衫", null], ["T-shirt", "T恤", "👕"], ["skirt", "裙子", null], ["dress", "连衣裙", "👗"], ["socks", "袜子", "🧦"], ["shorts", "短裤", "🩳"]];
const ALL_W = [...W_SCHOOL, ...W_FACE, ...W_ANIMAL, ...W_COLOUR, ...W_FRUIT, ...W_CLASS, ...W_TOY, ...W_FOOD, ...W_DRINK, ...W_CLOTH];
const CN = Object.fromEntries(ALL_W.map(w => [w[0], w[1]]));           // 英文 → 中文
const ALL_PIC = ALL_W.filter(w => w[2]);                                // 有图词条全集
const ALL_PIC_EN = ALL_PIC.map(w => w[0]);

/* ---------- 数字与方位 ---------- */
const NUMS = [["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"], ["five", "5"], ["six", "6"], ["seven", "7"], ["eight", "8"], ["nine", "9"], ["ten", "10"]];
const POS = ["on", "in", "under", "behind", "near"];
const POS_CN = { on: "在……上面", in: "在……里面", under: "在……下面", behind: "在……后面", near: "在……旁边" };
const PREP_SCEN = [
  ["The cat", "the chair"], ["The ball", "the box"], ["The bird", "the tree"],
  ["The dog", "the door"], ["The apple", "the bag"], ["The light", "the desk"],
];

/* ---------- 句型图库（教材原版句型，选项干扰同主题） ---------- */
const SENT_PIC = [
  ["I have a pencil.", ["✏️", "📏", "🎒", "📖"], 0],
  ["I have a book.", ["📖", "✏️", "🎒", "🧑‍🏫"], 0],
  ["I have a schoolbag.", ["🎒", "📏", "📖", "✏️"], 0],
  ["Touch your ear.", ["👁️", "👂", "👃", "👄"], 1],
  ["Touch your nose.", ["👂", "👃", "👄", "👁️"], 1],
  ["Touch your mouth.", ["👄", "👁️", "👂", "👃"], 0],
  ["Act like a monkey.", ["🐱", "🐶", "🐵", "🐯"], 2],
  ["Act like a bird.", ["🐵", "🐦", "🐶", "🐯"], 1],
  ["Act like a tiger.", ["🐱", "🐵", "🐶", "🐯"], 3],
];
const SENT_FILL = [
  ["Touch your ___.", "ear", "👂", W_FACE],
  ["Touch your ___.", "nose", "👃", W_FACE],
  ["Touch your ___.", "mouth", "👄", W_FACE],
  ["I have a ___.", "pencil", "✏️", W_SCHOOL],
  ["I have a ___.", "ruler", "📏", W_SCHOOL],
  ["I have a ___.", "schoolbag", "🎒", W_SCHOOL],
  ["Act like a ___.", "cat", "🐱", W_ANIMAL],
  ["Act like a ___.", "bird", "🐦", W_ANIMAL],
  ["I want a ___.", "ball", "⚽", W_TOY],
  ["I want a ___.", "plane", "✈️", W_TOY],
  ["I want a ___.", "egg", "🥚", W_FOOD],
  ["I want some ___.", "noodles", "🍜", W_FOOD],
  ["I want some ___.", "water", "💧", W_DRINK],
  ["Put on your ___.", "T-shirt", "👕", W_CLOTH],
  ["Put on your ___.", "socks", "🧦", W_CLOTH],
];

/* ---------- 情景应答库（教材 Starter + 常用语表） ---------- */
const DIALOG = [
  ["早上见到老师，要说：", "Good morning!", ["Goodbye!", "Thank you!", "My name is Bill."]],
  ["别人问 “What's your name?”，你要回答：", "My name is Lily.", ["Good morning!", "Thank you!", "Yes, I do."]],
  ["同学递给你铅笔说 “Here you are.”，你要说：", "Thank you!", ["Goodbye!", "Here you are.", "Good morning!"]],
  ["放学了，和老师同学告别，要说：", "Goodbye!", ["Good morning!", "Thank you!", "My name is Joy."]],
  ["别人问 “Do you like apples?” 你喜欢苹果，回答：", "Yes! I like apples.", ["No!", "Thank you!", "Goodbye!"]],
  ["别人问 “Do you like bananas?” 你不喜欢香蕉，回答：", "No!", ["Yes! I like bananas.", "Thank you!", "My name is Andy."]],
  ["别人说 “Touch your ear.”，你应该：", "摸摸自己的耳朵", ["摸摸自己的鼻子", "说 “Thank you!”", "说 “Goodbye!”"]],
  ["老师说 “Act like a cat.”，你应该：", "学猫的样子演一演", ["学狗叫", "说 “Thank you!”", "摸摸耳朵"]],
];

/* ---------- 类别归类库 ---------- */
const CATS = [
  ["文具", W_SCHOOL, [...W_ANIMAL, ...W_FOOD]],
  ["动物", W_ANIMAL, [...W_SCHOOL, ...W_FRUIT]],
  ["水果", W_FRUIT, [...W_ANIMAL, ...W_TOY]],
  ["颜色", W_COLOUR, [...W_ANIMAL, ...W_SCHOOL]],
  ["玩具", W_TOY, [...W_FOOD, ...W_FACE]],
  ["食物", W_FOOD, [...W_TOY, ...W_CLOTH]],
  ["饮料", W_DRINK, [...W_ANIMAL, ...W_CLOTH]],
  ["衣服", W_CLOTH, [...W_ANIMAL, ...W_FRUIT]],
];

/* ============================================================
   生成器 GEN（12 个）
   Q.en 字段：英语听音题的发音文本（组装层 speakQ 优先读它，
   只读不拼选项——选项朗读会泄漏答案）
   ============================================================ */
const GEN = {
  // 1. 看词选义：英文词 → 中文（干扰同主题线，近义易混正是考点）
  w2cn(pool) {
    const t = pick(pool);
    const opts = [t[1], ...pickWrong(pool.map(w => w[1]), new Set([t[1]]), 3)];
    return cQ(`“${t[0]}” 是什么意思？`, opts, 0, `“${t[0]}” 就是「${t[1]}」——想一想它天天陪你做什么。`);
  },
  // 2. 看义选词：中文 → 英文词（干扰同主题线）
  cn2w(pool) {
    const t = pick(pool);
    const opts = [t[0], ...pickWrong(pool.map(w => w[0]), new Set([t[0]]), 3)];
    return cQ(`「${t[1]}」的英文是？`, opts, 0, `「${t[1]}」——${t[0]}，再念一遍就记住了。`);
  },
  // 3. 看图选词：emoji → 英文词（干扰优先同线，图池不足补全库图词）
  pic2w(pool) {
    let cand = pool.filter(w => w[2]);
    if (cand.length < 4) cand = cand.concat(ALL_PIC.filter(w => !cand.includes(w)));
    const t = pick(cand);
    const wrongs = pickWrong(cand.filter(w => w !== t).map(w => w[0]), new Set([t[0]]), 3);
    if (wrongs.length < 3) wrongs.push(...pickWrong(ALL_PIC_EN, new Set([t[0], ...wrongs]), 3 - wrongs.length));
    const q = cQ("看图选词：图中是什么？", [t[0], ...wrongs], 0, `图上是「${t[1]}」——${t[0]}。`);
    q.fig = `<div style='font-size:54px;text-align:center'>${t[2]}</div><div class='figcap'>它是什么？说出它的英文名</div>`;
    return q;
  },
  // 4. 听音选词：en-US 读单词 → 选拼写（英语版招牌题型；不读选项防泄漏）
  hear2w(pool) {
    const t = pick(pool);
    const opts = [t[0], ...pickWrong(pool.map(w => w[0]), new Set([t[0]]), 3)];
    const q = cQ("🔊 听发音，选出你听到的词（点喇叭可重听）", opts, 0, `这个词开头的音是 “${t[0][0]}…”——再听一次，数一数字母。`);
    q.en = t[0];
    return q;
  },
  // 5. What's missing?（教材原版游戏）：4 个图排队伍，一个被 ❓ 遮住（图池不足补全库）
  missSeq(pool) {
    let cand = pool.filter(w => w[2]);
    if (cand.length < 4) cand = cand.concat(ALL_PIC.filter(w => !cand.includes(w)));
    const four = shuffleArr(cand).slice(0, 4);
    const hi = rint(0, 3);
    const t = four[hi];
    const shown = four.map((w, i) => i === hi ? "❓" : w[2]).join(" ");
    const opts = four.map(w => w[0]);
    const q = cQ(`小伙伴排队，❓ 处是谁？队伍：${shown}`, opts, hi, "把每个词都想成一张图——缺的那张图对应哪个词？");
    q.fig = `<div style='font-size:38px;text-align:center;letter-spacing:8px'>${shown}</div><div class='figcap'>What's missing? 谁藏起来了？</div>`;
    return q;
  },
  // 6. 数量听读：How many? + 重复 emoji → 英文数字词
  cntPic() {
    const e = pick(["🍎", "🍐", "🐱", "🐶", "⚽", "🥚", "🐟", "🍌", "🧃"]);
    const n = rint(2, 6);
    const t = NUMS[n - 1];
    const wrongs = pickWrong(NUMS.map(x => x[0]), new Set([t[0]]), 3);
    const q = cQ(`How many? 数一数图里的数量：`, [t[0], ...wrongs], 0, `图里一共 ${n} 个——英文 ${t[0]}。`);
    q.fig = `<div style='font-size:40px;text-align:center;letter-spacing:8px'>${e.repeat(n)}</div><div class='figcap'>How many?</div>`;
    q.en = "How many?";
    return q;
  },
  // 7. 数字词 ↔ 数字（双向各半；干扰优先相邻数字）
  num2w() {
    const i = rint(0, 9);
    const t = NUMS[i];
    if (Math.random() < 0.5) {
      // 听/看英文 → 选阿拉伯数字
      const near = shuffleArr([NUMS[(i + 9) % 10], NUMS[(i + 1) % 10], NUMS[(i + 5) % 10]]).slice(0, 3);
      const q = cQ(`“${t[0]}” 是数字几？`, [t[1], ...near.map(x => x[1])], 0, `${t[0]} 就是「${t[1]}」——数一数手指头。`);
      q.en = t[0];
      return q;
    }
    // 数字 → 选英文词
    const near = shuffleArr([NUMS[(i + 9) % 10], NUMS[(i + 1) % 10], NUMS[(i + 5) % 10]]).slice(0, 3);
    return cQ(`数字 ${t[1]} 的英文是？`, [t[0], ...near.map(x => x[0])], 0, `${t[1]} 是 “${t[0]}”——念三遍记住它。`);
  },
  // 8. 方位介词：中文场景提示 → on/in/under/behind/near
  prep() {
    const p = pick(POS);
    const [s, o] = pick(PREP_SCEN);
    const opts = [p, ...pickWrong(POS, new Set([p]), 3)];
    return cQ(`选词填空：${s} is ___ ${o}.（提示：${s === "The cat" ? "小猫" : s === "The ball" ? "球" : s === "The bird" ? "小鸟" : s === "The dog" ? "小狗" : s === "The apple" ? "苹果" : "灯"}${POS_CN[p]}）`,
      opts, 0, `${POS_CN[p]}——英文说 ${p}。`);
  },
  // 9. 情景应答：中文情景 → 正确的英文表达（干扰跨场景）
  reply() {
    const [ask, ans, wrongs] = pick(DIALOG);
    return cQ(ask, [ans, ...wrongs], 0, `想想课本里的对话——正确的话是「${ans}」。`);
  },
  // 10. 类别归类：跨线挑同类（集合抽取）
  catPick() {
    const [cat, good, bad] = pick(CATS);
    const t = pick(good);
    const bads = pickWrong(bad.map(w => w[0]), new Set([t[0]]), 3);
    return cQ(`火眼金睛：下面哪个是「${cat}」？`, [t[0], ...bads], 0, `${t[0]} 是「${CN[t[0]]}」——它属于${cat}。`);
  },
  // 11. 听句选图：en-US 读教材句型 → 选 emoji（句型 + 听力双练）
  hearPic() {
    const [sent, pics, ai] = pick(SENT_PIC);
    const q = cQ("🔊 听句子，选出对应的图（点喇叭可重听）", pics, ai, "听清句子里最后那个词——它就是图上的东西。");
    q.en = sent;
    return q;
  },
  // 12. 句型填空：教材句型骨架 + 图 → 选词（干扰同主题线）
  sentFill() {
    const [tpl, w, e, pool] = pick(SENT_FILL);
    const opts = [w, ...pickWrong(pool.map(x => x[0]), new Set([w]), 3)];
    const q = cQ(`把句子补完整：${tpl.replace("___", "＿＿")}`, opts, 0, `句子里说的是「${CN[w]}」——${tpl.replace("___", w)}。`);
    q.fig = `<div style='font-size:54px;text-align:center'>${e}</div><div class='figcap'>看图，把句子说完整</div>`;
    return q;
  },
};

/* ============================================================
   年级数据 BOOKS（trails 引用 LEVELS 的 key）
   ============================================================ */
const BOOKS = {
  yy1: { name: "一年级", ready: true, sub: "词汇 · 听说 · 句型 · 情景", trails: [] },
};
/* ---------- 一年级英语主线（上册 + 下册 合一册） ---------- */
BOOKS.yy1.trails = [
  { key: "yyt1", name: "👋 问候车站", color: "var(--blue)", note: "开口第一句——打招呼、问名字、说谢谢", levels: ["yy1.hello1", "yy1.hello2"] },
  { key: "yyt2", name: "✏️ 文具小铺", color: "var(--green)", note: "pencil、ruler……上课天天见的五件宝贝", levels: ["yy1.sch1", "yy1.sch2"] },
  { key: "yyt3", name: "👂 五官小屋", color: "var(--pink)", note: "Touch your nose!——认识脸上五兄弟", levels: ["yy1.face1", "yy1.face2"] },
  { key: "yyt4", name: "🐵 动物森林", color: "var(--orange)", note: "Act like a monkey!——五只动物朋友", levels: ["yy1.ani1", "yy1.ani2"] },
  { key: "yyt5", name: "🔢 数字电梯", color: "var(--blue)", note: "one 到 ten，电梯一层层往上数", levels: ["yy1.num1", "yy1.num2"] },
  { key: "yyt6", name: "🌈 彩虹水果", color: "var(--gold)", note: "五种颜色 + 四样水果，世界亮起来", levels: ["yy1.col1", "yy1.col2"] },
  { key: "yyt7", name: "🏫 教室方位", color: "var(--green)", note: "chair、door……还有 in、under 这些方位词", levels: ["yy1.room1", "yy1.room2"] },
  { key: "yyt8", name: "🧸 玩具盒子", color: "var(--pink)", note: "ball、train……打开盒子一起玩", levels: ["yy1.toy1", "yy1.toy2"] },
  { key: "yyt9", name: "🍜 食物餐厅", color: "var(--orange)", note: "I'm hungry!——点餐先学会说食物", levels: ["yy1.food1", "yy1.food2"] },
  { key: "yyt10", name: "🧃 饮料吧台", color: "var(--blue)", note: "water、juice、milk、tea——四杯饮料", levels: ["yy1.drk1", "yy1.drk2"] },
  { key: "yyt11", name: "👕 衣柜秀场", color: "var(--gold)", note: "Put on your T-shirt!——穿衣服学单词", levels: ["yy1.clt1", "yy1.clt2"] },
  { key: "yytb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全年级混排 10 题——都拿下才算真正毕业这一册", levels: ["yy1.boss"] },
];
const LEVELS = {};

/* ---------- 问候车站（上册 Starter） ---------- */
Object.assign(LEVELS, {
  "yy1.hello1": { icon: "🌞", name: "打个招呼", trail: "yyt1",
    lesson: { tag: "底层逻辑 1", title: "英语的第一句话是问好",
      say: "英语打招呼有魔法三句：<b>Good morning!（早上好）</b>、<b>Hello! / Hi!（你好）</b>、<b>Goodbye! / Bye-bye!（再见）</b>。<br>别人问 <b>What's your name?</b>（你叫什么名字？），回答 <b>My name is …（我的名字是……）</b>。<br>英语和中文的语序不一样：中文说「我的名字是丽丽」，英语把名字放在最后——My name is <b>Lily</b>.",
      care: "小心：<b>Good morning 只在中午前用</b>——太阳下山后要说 Goodbye！早上问好，别人也会回 Good morning!，礼貌是相互的。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🌞 Good morning!　👋 Hello! / Hi!<br>🙋 My name is…　👀 What's your name?<br>👋 Goodbye! / Bye-bye!</div><div class='figcap'>魔法三句 + 名字问答——开口说英语的第一步</div>" },
    quiz: [
      { gen: () => GEN.reply() }, { gen: () => GEN.reply() },
      { q: "Good morning! 的意思是？", type: "choice", opts: ["早上好！", "再见！", "谢谢你！"], ans: 0, hint: "Good 是「好」，morning 是「早上」——合起来就是早上见面的问好。" },
      { q: "别人问 “What's your name?”，下面哪个回答是对的？", type: "choice",
        opts: ["My name is Lily.", "Good morning!", "Thank you!"], ans: 0,
        hint: "What's your name 是问名字，回答要用 My name is… 报出自己的名字。" },
    ] },
  "yy1.hello2": { icon: "💌", name: "礼貌小达人", trail: "yyt1",
    lesson: { tag: "底层逻辑 2", title: "Thank you 是万能钥匙",
      say: "别人递给你东西说 <b>Here you are.（给你）</b>，你要回 <b>Thank you!（谢谢）</b>——这是英语里最常用的礼貌问答。<br>问答像打乒乓球：一句来，一句去。<b>问什么，答什么</b>——问名字答名字，问好回问好，道谢回「不客气」。",
      care: "小心：<b>别答非所问</b>！别人问 Do you like apples?（你喜欢苹果吗？），回答 Yes! 或 No!，不能说 Good morning——听清第一个词，才知道该怎么接。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🤝 Here you are. → Thank you!<br>🙋 What's your name? → My name is…<br>🍎 Do you like…? → Yes! / No!</div><div class='figcap'>对话是打乒乓球——听清来球，才能接得漂亮</div>" },
    quiz: [
      { gen: () => GEN.reply() }, { gen: () => GEN.reply() }, { gen: () => GEN.reply() },
      { q: "Here you are. 的意思是？", type: "choice", opts: ["给你。", "谢谢。", "再见。"], ans: 0, hint: "Here 是「这里」，are 是「在」——东西递到你这里，就是「给你」。" },
      { q: "别人向你道谢时，礼貌的回答是？", type: "choice",
        opts: ["You're welcome.（不客气）", "Good morning!", "My name is Bill."], ans: 0,
        hint: "Thank you 要接「不客气」——You're welcome。就像打乒乓球，一问一答才完整。" },
    ] },
});

/* ---------- 文具小铺（上册 Unit 1 School） ---------- */
Object.assign(LEVELS, {
  "yy1.sch1": { icon: "🎒", name: "认识文具", trail: "yyt2",
    lesson: { tag: "底层逻辑 1", title: "书包里的五件宝贝",
      say: "上学五件宝：<b>pencil（铅笔）</b>写字、<b>ruler（尺子）</b>画线、<b>schoolbag（书包）</b>装书、<b>book（书本）</b>阅读、还有 <b>teacher（老师）</b>教我们本领。<br>说「我有一支铅笔」是 <b>I have a pencil.</b>——英语把「有」放在句子最前面，先说 I（我），再说 have（有）。",
      care: "小心：<b>schoolbag 是 school + bag</b>——school（学校）+ bag（包），两个词拼一起就是「书包」！英语很多长词都是这样拼出来的。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>✏️ 📏 🎒</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>📖 🧑‍🏫</div><div style='text-align:center;margin-top:6px;font-size:17px'>pencil · ruler · schoolbag · book · teacher</div><div class='figcap'>上学五件宝——每天见面，见一次念一次名字</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SCHOOL) }, { gen: () => GEN.cn2w(W_SCHOOL) }, { gen: () => GEN.pic2w(W_SCHOOL) },
      { gen: () => GEN.missSeq(W_SCHOOL) },
      { q: "schoolbag 这个词里藏着哪两个词？", type: "choice", opts: ["school（学校）+ bag（包）", "school（学校）+ big（大）", "book（书）+ bag（包）"], ans: 0, hint: "school 是学校，bag 是包——把书和文具装进包里背去学校，就是书包。" },
    ] },
  "yy1.sch2": { icon: "👂", name: "听说文具", trail: "yyt2",
    lesson: { tag: "底层逻辑 2", title: "用耳朵认识单词",
      say: "英语是<b>先听再说</b>的语言——同一句话，听十遍比看十遍记得牢。<br>句型 <b>I have a pencil.（我有一支铅笔）</b>可以换词：<b>I have a ruler / book…</b>——一个句型 + 换词 = 会说一百句话。<br>听到 <b>What's missing?</b>（什么不见了？）就是玩「谁藏起来了」的游戏！",
      care: "小心：<b>听的时候抓住开头的音</b>——pencil 以 p 开头，ruler 以 r 开头，book 以 b 开头。抓错开头音，词就认错了。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🔊 pencil → ✏️　🔊 ruler → 📏<br>🔊 book → 📖　🔊 schoolbag → 🎒<br>🗣️ I have a ___.（换词小火车）</div><div class='figcap'>一个句型 + 换词 = 会说一百句话</div>" },
    quiz: [
      { gen: () => GEN.hear2w(W_SCHOOL) }, { gen: () => GEN.hear2w(W_SCHOOL) }, { gen: () => GEN.hearPic() },
      { gen: () => GEN.sentFill() },
      { q: "“I have a book.” 的意思是？", type: "choice", opts: ["我有一本书。", "我是一本书。", "我喜欢书本。"], ans: 0, hint: "I 是我，have 是有——I have a… 就是「我有一……」。" },
    ] },
});

/* ---------- 五官小屋（上册 Unit 2 Face） ---------- */
Object.assign(LEVELS, {
  "yy1.face1": { icon: "😀", name: "认识五官", trail: "yyt3",
    lesson: { tag: "底层逻辑 1", title: "脸上五兄弟",
      say: "脸上五兄弟：<b>eye（眼睛）</b>看世界、<b>ear（耳朵）</b>听声音、<b>nose（鼻子）</b>闻味道、<b>mouth（嘴巴）</b>吃饭说话，还有整张 <b>face（脸）</b>。<br>英语的 eye 常用复数 <b>eyes</b>——因为我们有两只眼睛！眼睛有两个，耳朵也有两个，所以 ear 说成 ears。",
      care: "小心：<b>eye 和 ear 开头都是 e</b>，最容易混！记住：eye 中间有两个 e 像两只眼睛；ear 多一个 r，听声音的耳朵要竖起来。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>👁️ 👂 👃</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>👄 🙂</div><div style='text-align:center;margin-top:6px;font-size:17px'>eye · ear · nose · mouth · face</div><div class='figcap'>脸上五兄弟——照镜子指一指，念一个摸一个</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_FACE) }, { gen: () => GEN.cn2w(W_FACE) }, { gen: () => GEN.pic2w(W_FACE) },
      { q: "一个人有几只 ear（耳朵）？", type: "nums", ans: 2, hint: "照照镜子——耳朵一边一只，一共 2 只，所以英语常说 ears。" },
      { q: "eye 和 ear 最容易混，下面哪种记法是对的？", type: "choice",
        opts: ["eye 里有两个 e，像两只眼睛；ear 带 r，是耳朵", "都一样", "ear 是眼睛"], ans: 0,
        hint: "eye 的两个 e 就像两只眼睛并排站；ear 多一个 r——听声音的耳朵。" },
    ] },
  "yy1.face2": { icon: "🙌", name: "Touch 游戏", trail: "yyt3",
    lesson: { tag: "底层逻辑 2", title: "Touch your ear! 听指令做动作",
      say: "<b>Touch your ear.（摸摸你的耳朵）</b>是英语课堂最常玩的指令游戏！<br>句型替换：<b>Touch your nose / mouth / eyes…</b>——听到 Touch（摸）就知道要动手了。<br>英语课堂老师说指令、小朋友做动作——<b>听懂了身体马上动</b>，这叫 TPR 学习法，比抄十遍单词还管用。",
      care: "小心：<b>your 是「你的」</b>——Touch your nose 是摸自己的鼻子，不是去摸别人的！英语里说身体部位前都带 your。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🖐️ Touch your ear. → 👂<br>🖐️ Touch your nose. → 👃<br>🖐️ Touch your mouth. → 👄</div><div class='figcap'>听指令、做动作——身体帮忙记单词</div>" },
    quiz: [
      { gen: () => GEN.hearPic() }, { gen: () => GEN.hearPic() }, { gen: () => GEN.sentFill() },
      { gen: () => GEN.hear2w(W_FACE) },
      { q: "老师喊 “Touch your nose!”，你应该：", type: "choice", opts: ["摸摸鼻子", "闭上眼睛", "说 Goodbye!"], ans: 0, hint: "Touch 是摸，nose 是鼻子——Touch your nose 就是摸摸你的鼻子。" },
    ] },
});

/* ---------- 动物森林（上册 Unit 3 Animals） ---------- */
Object.assign(LEVELS, {
  "yy1.ani1": { icon: "🐾", name: "认识动物", trail: "yyt4",
    lesson: { tag: "底层逻辑 1", title: "五位动物朋友",
      say: "动物森林五朋友：<b>cat（猫）</b>喵喵、<b>dog（狗）</b>汪汪、<b>bird（鸟）</b>叽叽、<b>monkey（猴子）</b>爬树、<b>tiger（老虎）</b>森林之王。<br>说「我喜欢猫」是 <b>I like cats.</b>——I like 后面的动物用复数（加 s），因为喜欢的是一类猫，不是一只。",
      care: "小心：<b>cat 和 tiger 都是猫科</b>，但个头差得多——cat 是家里的小猫，tiger 是山大王。别把 tiger 认成大花猫！",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>🐱 🐶 🐦</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>🐵 🐯</div><div style='text-align:center;margin-top:6px;font-size:17px'>cat · dog · bird · monkey · tiger</div><div class='figcap'>五位动物朋友——叫一声它们的名字试试</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_ANIMAL) }, { gen: () => GEN.cn2w(W_ANIMAL) }, { gen: () => GEN.pic2w(W_ANIMAL) },
      { gen: () => GEN.missSeq(W_ANIMAL) },
      { q: "“I like cats.” 的意思是？", type: "choice", opts: ["我喜欢猫。", "我是一只猫。", "猫喜欢我。"], ans: 0, hint: "I 是我，like 是喜欢——I like cats 就是「我喜欢猫」。" },
    ] },
  "yy1.ani2": { icon: "🎭", name: "模仿小剧场", trail: "yyt4",
    lesson: { tag: "底层逻辑 2", title: "Act like a monkey! 演一演",
      say: "<b>Act like a monkey.（学猴子演一演）</b>——act 是「表演」，like 在这里是「像……一样」。<br>老师说 Act like a cat / dog / bird…，你就变成那个动物：小猫走路轻悄悄，小鸟张开手臂飞一飞。<br>动作记单词：<b>演过的动物忘不掉</b>——身体记的比眼睛记的牢。",
      care: "小心：<b>like 有两个意思</b>！I like cats. 里是「喜欢」；Act like a cat. 里是「像」——看整句话的意思，别只看 like 一个词。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🎭 Act like a cat. → 🐱 蹑手蹑脚<br>🎭 Act like a bird. → 🐦 展翅高飞<br>🎭 Act like a monkey. → 🐵 抓耳挠腮</div><div class='figcap'>演过的动物忘不掉——身体是最好的记忆卡</div>" },
    quiz: [
      { gen: () => GEN.hearPic() }, { gen: () => GEN.hearPic() }, { gen: () => GEN.sentFill() },
      { gen: () => GEN.hear2w(W_ANIMAL) },
      { q: "“Act like a tiger.” 要你做什么？", type: "choice", opts: ["学老虎演一演", "喂老虎吃东西", "画一只老虎"], ans: 0, hint: "Act 是表演，like a tiger 是「像老虎一样」——合起来就是学老虎的样子演一演。" },
    ] },
});

/* ---------- 数字电梯（上册 Unit 4 Numbers） ---------- */
Object.assign(LEVELS, {
  "yy1.num1": { icon: "🔢", name: "数字一到五", trail: "yyt5",
    lesson: { tag: "底层逻辑 1", title: "one two three four five",
      say: "数字电梯一层层往上开：<b>one（1）、two（2）、three（3）、four（4）、five（5）</b>。<br>英语数数要<b>掰手指</b>：伸一根手指念 one，伸两根念 two——数字词和数量<b>一一对应</b>，手指就是随身计算器。<br>问数量用 <b>How many?（有多少？）</b>——How many apples? 有几个苹果？",
      care: "小心：<b>three 的 th 音</b>要咬着舌尖发（中文没有这个音）；<b>two 的 w 不发音</b>——看着像「特呜」，读出来是「图」。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>☝️ one　✌️ two　🤟 three<br>🖖 four　🖐️ five</div><div class='figcap'>手指电梯 1–5 层——伸几根手指，念哪个词</div>" },
    quiz: [
      { gen: () => GEN.num2w() }, { gen: () => GEN.num2w() }, { gen: () => GEN.cntPic() },
      { gen: () => GEN.cntPic() },
      { q: "three 是数字几？", type: "nums", ans: 3, hint: "掰手指：one、two、three——数到第三根手指就是 3。" },
    ] },
  "yy1.num2": { icon: "🛗", name: "数字六到十", trail: "yyt5",
    lesson: { tag: "底层逻辑 2", title: "six seven eight nine ten",
      say: "电梯继续升：<b>six（6）、seven（7）、eight（8）、nine（9）、ten（10）</b>。<br>回答 How many? 直接说数字：<b>How many books? — Ten!</b><br>一到十这十个词是英语数字的地基——以后的大数字都从它们变出来。",
      care: "小心：<b>six 和 eight 别混</b>——six 像「 six 六」有 x；eight 开头是 ei 读「A」音。<b>nine 和 five</b>都以 e 结尾，中间抓 i（nine 一根手指头 i 站得直，five 有 f 像手指弯）。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>六：six　七：seven　八：eight<br>九：nine　十：ten　🛗 一路升到顶</div><div class='figcap'>数字电梯 6–10 层——数到十就是电梯到顶啦</div>" },
    quiz: [
      { gen: () => GEN.num2w() }, { gen: () => GEN.cntPic() }, { gen: () => GEN.cntPic() },
      { gen: () => GEN.hear2w(NUMS.map(x => [x[0], x[0], x[0]])) },
      { q: "How many eyes do you have?（你有几只眼睛？）", type: "nums", ans: 2, hint: "照照镜子——两只眼睛，英文答 two。" },
    ] },
});

/* ---------- 彩虹水果（上册 Unit 5 Colours + Unit 6 Fruit） ---------- */
Object.assign(LEVELS, {
  "yy1.col1": { icon: "🌈", name: "认识颜色", trail: "yyt6",
    lesson: { tag: "底层逻辑 1", title: "五种基本色",
      say: "彩虹五色卡：<b>red（红色）、yellow（黄色）、blue（蓝色）、green（绿色）、black（黑色）</b>。<br>问颜色用 <b>What colour is it?（它是什么颜色？）</b>，回答直接说颜色词：<b>It's red.（它是红色）</b>。<br>颜色词是形容词，站在名词前面：a red apple = 一个红苹果。",
      care: "小心：<b>green 和 red 都能说「绿灯红灯」</b>——过马路看灯：green light 走，red light 停。<b>blue 还能表示「难过」</b>，但一年级先记住它就是蓝色。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>🔴 🟡 🔵 🟢 ⚫</div><div style='text-align:center;margin-top:6px;font-size:18px'>red · yellow · blue · green · black</div><div class='figcap'>五色卡——说说你书包是什么颜色</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_COLOUR) }, { gen: () => GEN.pic2w(W_COLOUR) }, { gen: () => GEN.hear2w(W_COLOUR) },
      { gen: () => GEN.missSeq(W_COLOUR) },
      { q: "What colour is it? 是在问什么？", type: "choice", opts: ["它是什么颜色？", "它是什么？", "它在哪里？"], ans: 0, hint: "colour 就是「颜色」——What colour 问的是颜色。" },
    ] },
  "yy1.col2": { icon: "🧺", name: "水果篮子", trail: "yyt6",
    lesson: { tag: "底层逻辑 2", title: "Do you like apples? 你喜欢……吗",
      say: "水果四兄弟：<b>apple（苹果）、pear（梨）、banana（香蕉）、orange（橙子）</b>。<br>问别人喜欢什么水果：<b>Do you like apples?（你喜欢苹果吗？）</b>喜欢就答 <b>Yes!</b>，不喜欢答 <b>No!</b><br>orange 有两个意思：<b>橙子</b>（水果）和<b>橙色</b>——它既是水果名又是颜色名，是词库里的一词二用小明星。",
      care: "小心：<b>orange 别和 red 混</b>——橙子切开是 orange（橙色），不是红色！回答 Do you like…? 只有 Yes / No 两个方向，别答 Thank you。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>🍎 🍐 🍌 🍊</div><div style='text-align:center;margin-top:6px;font-size:18px'>apple · pear · banana · orange</div><div class='figcap'>水果四兄弟——Do you like…? 挨个问一遍</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_FRUIT) }, { gen: () => GEN.pic2w(W_FRUIT) }, { gen: () => GEN.cntPic() },
      { gen: () => GEN.hear2w(W_FRUIT) },
      { q: "What colour is a banana?（香蕉是什么颜色？）", type: "choice", opts: ["yellow", "red", "blue"], ans: 0, hint: "剥开香蕉皮看看——黄澄澄的，yellow！" },
    ] },
});

/* ---------- 教室方位（下册 Unit 1 Classroom + Unit 2 Room） ---------- */
Object.assign(LEVELS, {
  "yy1.room1": { icon: "🏫", name: "教室里的词", trail: "yyt7",
    lesson: { tag: "底层逻辑 1", title: "教室五样宝贝",
      say: "教室五样宝：<b>blackboard（黑板）、chair（椅子）、desk（书桌）、door（门）、light（灯）</b>。<br>blackboard 又是复合词：<b>black（黑色）+ board（板）= 黑板</b>——和 schoolbag 一个造词法！<br>方位词小队：<b>on（上面）、in（里面）、under（下面）、behind（后面）、near（旁边）</b>——它们是句子里的小路标，告诉你东西在哪。",
      care: "小心：<b>desk 和 chair 别混</b>——desk 是写字放书的书桌，chair 是坐的椅子。<b>door 和 light</b>：door 一推就开，light 一按开关就亮。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>🪑 🚪 💡</div><div style='text-align:center;margin-top:6px;font-size:18px'>chair · door · light · blackboard · desk</div><div class='figcap'>教室五样宝 + 方位词小队——环顾教室全找得到</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_CLASS) }, { gen: () => GEN.cn2w(W_CLASS) }, { gen: () => GEN.pic2w(W_CLASS) },
      { gen: () => GEN.hear2w(W_CLASS) },
      { q: "blackboard 是 black + board 合成的，意思是？", type: "choice", opts: ["黑板", "黑色的包", "黑板擦"], ans: 0, hint: "black 是黑色，board 是板子——黑色的板子挂在教室前面，就是黑板。" },
    ] },
  "yy1.room2": { icon: "📦", name: "在哪里", trail: "yyt7",
    lesson: { tag: "底层逻辑 2", title: "on in under behind near",
      say: "东西在哪里，方位词说了算：<b>on</b> 在上面（贴着顶）、<b>in</b> 在里面（装进去）、<b>under</b> 在下面（钻底下）、<b>behind</b> 在后面（藏背后）、<b>near</b> 在旁边（挨着近）。<br>完整句子：<b>The ball is in the box.（球在盒子里）</b>——The 东西 + is + 方位词 + the 地方。<br>课本原句：<b>Put your schoolbag under the chair.</b>（把书包放到椅子下面）",
      care: "小心：<b>on 和 in 最容易混</b>——on 是「贴在表面上」（书在桌子上），in 是「包在空间里」（铅笔在铅笔盒里）。想想东西和它待的地方是「贴着」还是「装着」。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>⬆️ on　📦 in　⬇️ under<br>🔄 behind　🤝 near</div><div class='figcap'>五个方位词 = 五个路标——东西藏哪儿都能说清楚</div>" },
    quiz: [
      { gen: () => GEN.prep() }, { gen: () => GEN.prep() }, { gen: () => GEN.prep() },
      { q: "Put your schoolbag under the chair. 的意思是？", type: "choice", opts: ["把书包放到椅子下面", "把书包放到椅子上", "从书包里拿出椅子"], ans: 0, hint: "Put 是放，under 是在下面——放 under 椅子，就是放到椅子底下。" },
      { q: "铅笔装在铅笔盒里，用哪个方位词？", type: "choice", opts: ["in", "on", "behind"], ans: 0, hint: "装进里面是 in——铅笔被盒子「包」着呢。" },
    ] },
});

/* ---------- 玩具盒子（下册 Unit 3 Toys） ---------- */
Object.assign(LEVELS, {
  "yy1.toy1": { icon: "🧸", name: "认识玩具", trail: "yyt8",
    lesson: { tag: "底层逻辑 1", title: "盒子里的六件玩具",
      say: "玩具六伙伴：<b>ball（球）、bear（玩具熊）、car（小汽车）、doll（娃娃）、plane（飞机）、train（火车）</b>。<br>想要玩具礼貌说：<b>I want a ball.</b>（我想要一个球）——want 是「想要」。<br>train 是一节连一节的火车；plane 会飞——car 在地上跑，plane 在天上飞。",
      care: "小心：<b>bear（玩具熊）和发 bean（豆子）差一个音</b>——bear 像小熊「贝儿」。car 和 cat 差一个字母：car 是车（四轮跑），cat 是猫（喵喵叫）。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>⚽ 🧸 🚗</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>🎎 ✈️ 🚂</div><div style='text-align:center;margin-top:6px;font-size:17px'>ball · bear · car · doll · plane · train</div><div class='figcap'>玩具六伙伴——I want a… 说出你最想要的</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_TOY) }, { gen: () => GEN.cn2w(W_TOY) }, { gen: () => GEN.pic2w(W_TOY) },
      { gen: () => GEN.missSeq(W_TOY) },
      { q: "car 和 cat 只差一个字母，哪个是小汽车？", type: "choice", opts: ["car", "cat", "都是"], ans: 0, hint: "car 结尾是 r——轮子滚起来咕噜噜（r 像滚动的轮子）；cat 结尾是 t，猫爪踩地轻轻的。" },
    ] },
  "yy1.toy2": { icon: "🤹", name: "玩具对话", trail: "yyt8",
    lesson: { tag: "底层逻辑 2", title: "分享玩具的礼貌话",
      say: "一起玩要说礼貌话：<b>Here you are.（给你）→ Thank you!（谢谢）</b>——递玩具、收玩具都用得上。<br>句型升级：<b>I want a plane. → I want the red plane.</b>——加上颜色词，说得更准：红色的飞机！<br>玩完玩具说 <b>Let's share!（一起分享吧）</b>——好孩子玩具轮流玩。",
      care: "小心：<b>I want a… 后面加 a</b>（一个）——I want a ball 不是 I want ball。中文说「我想要球」，英语要说「我想要<b>一个</b>球」。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>🤝 Here you are. → Thank you!<br>🗣️ I want a <b>red</b> plane.（加颜色更准）<br>🎉 Let's share!</div><div class='figcap'>一起玩、说礼貌——玩具越玩越有意思</div>" },
    quiz: [
      { gen: () => GEN.reply() }, { gen: () => GEN.sentFill() }, { gen: () => GEN.hearPic() },
      { gen: () => GEN.hear2w(W_TOY) },
      { q: "同学想借你的小汽车，你应该说：", type: "choice", opts: ["Here you are.", "Good morning!", "My name is Joy."], ans: 0, hint: "递东西给别人时说 Here you are（给你）——分享是玩具最好玩的方式。" },
    ] },
});

/* ---------- 食物餐厅（下册 Unit 4 Food） ---------- */
Object.assign(LEVELS, {
  "yy1.food1": { icon: "🍽️", name: "认识食物", trail: "yyt9",
    lesson: { tag: "底层逻辑 1", title: "餐桌六样菜",
      say: "餐桌六样菜：<b>egg（鸡蛋）、chicken（鸡）、fish（鱼）、noodles（面条）、rice（米饭）、vegetable（蔬菜）</b>。<br>noodles 天生复数——面条是一根一根的，英语说成 many 根，所以永远带 s！<br>饿了说 <b>I'm hungry.（我饿了）</b>，想吃什么就 <b>I want rice.</b>",
      care: "小心：<b>fish 既是鱼（动物）又是鱼肉（食物）</b>——水里的叫鱼，盘子里的也叫 fish，一个词两用。<b>chicken 也一样</b>：活的鸡和盘子里的鸡肉都叫 chicken。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>🥚 🐔 🐟</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>🍜 🍚 🥦</div><div style='text-align:center;margin-top:6px;font-size:17px'>egg · chicken · fish · noodles · rice · vegetable</div><div class='figcap'>餐桌六样菜——I'm hungry! 想吃哪个说哪个</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_FOOD) }, { gen: () => GEN.cn2w(W_FOOD) }, { gen: () => GEN.pic2w(W_FOOD) },
      { gen: () => GEN.missSeq(W_FOOD) },
      { q: "noodles 为什么永远带 s？", type: "choice", opts: ["面条很多根，天生复数", "写错了", "s 是好吃的意思"], ans: 0, hint: "noodles 是「很多根面条」——一根一根数不清，英语就用复数说。" },
    ] },
  "yy1.food2": { icon: "😋", name: "我饿了", trail: "yyt9",
    lesson: { tag: "底层逻辑 2", title: "I'm hungry. I want…",
      say: "点餐魔法句：<b>I'm hungry.（我饿了）→ I want noodles.（我想吃面条）</b>——先说感觉，再说想要什么。<br>请客礼貌话：<b>Do you like rice?（你喜欢米饭吗？）</b>——Yes! 就盛给他。<br>吃饱了说 <b>I'm full.（我饱了）</b>——hungry（饿）和 full（饱）是一对反义词。",
      care: "小心：<b>I want some noodles</b> 里的 some 是「一些」——面条、米饭这些吃不完的东西用 some；一个鸡蛋（egg）就用 a。<b>可数的用 a，成堆的用 some</b>。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>😣 I'm hungry. → 🍜 I want noodles.<br>🤗 Do you like rice? → Yes!<br>😊 I'm full.（饱了）</div><div class='figcap'>点餐三句话——点遍全班都够用</div>" },
    quiz: [
      { gen: () => GEN.sentFill() }, { gen: () => GEN.hear2w(W_FOOD) }, { gen: () => GEN.reply() },
      { q: "“I'm hungry.” 的意思是？", type: "choice", opts: ["我饿了。", "我饱了。", "我渴了。"], ans: 0, hint: "hungry 是「饿」——肚子咕咕叫的时候说的就是这句话。" },
      { q: "想说「我想要一个鸡蛋」，下面哪句对？", type: "choice", opts: ["I want an egg.", "I want egg.", "I want a rice."], ans: 0, hint: "一个鸡蛋用 an egg（egg 是元音开头用 an）；rice 是成堆的，不能加 a。" },
    ] },
});

/* ---------- 饮料吧台（下册 Unit 5 Drink） ---------- */
Object.assign(LEVELS, {
  "yy1.drk1": { icon: "🥤", name: "认识饮料", trail: "yyt10",
    lesson: { tag: "底层逻辑 1", title: "吧台四杯饮",
      say: "吧台四杯饮：<b>water（水）、juice（果汁）、milk（牛奶）、tea（茶）</b>。<br>water 是最健康的饮料——口渴先喝水；juice 是水果榨的汁（orange juice 橙汁）；milk 是白色的是牛奶；tea 是热的茶水。<br>渴了说 <b>I'm thirsty.（我渴了）</b>——thirsty（渴）和 hungry（饿）是一对好朋友，一个管喝一个管吃。",
      care: "小心：<b>drink 是动词「喝」</b>：Drink some water.（喝点水）。饮料名都是名词——water、juice 本身就是「水」「果汁」，不用再加 drink。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>💧 🧃 🥛 🍵</div><div style='text-align:center;margin-top:6px;font-size:18px'>water · juice · milk · tea</div><div class='figcap'>吧台四杯饮——I'm thirsty! 你想喝哪杯</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_DRINK) }, { gen: () => GEN.cn2w(W_DRINK) }, { gen: () => GEN.pic2w(W_DRINK) },
      { gen: () => GEN.hear2w(W_DRINK) },
      { q: "口渴了，最健康的选择是？", type: "choice", opts: ["water", "juice", "tea"], ans: 0, hint: "water 是白开水——不甜、不加东西，身体最需要它。" },
    ] },
  "yy1.drk2": { icon: "🧃", name: "渴了喝什么", trail: "yyt10",
    lesson: { tag: "底层逻辑 2", title: "I'm thirsty. I want…",
      say: "点饮料和点食物一个套路：<b>I'm thirsty.（我渴了）→ I want some water.（我想喝点水）</b>。<br>饮料倒进杯子是「装进去」——I want some juice 里的 some 表示「一些（饮料）」，饮料是倒不完的一杯，用 some 正合适。<br>喝完说 <b>Thank you!</b>——礼貌话在哪儿都通用。",
      care: "小心：<b>milk 和 white（白色）</b>——牛奶是白色的，但教材颜色词没教 white，先记住 milk 就是牛奶。<b>tea 是热的</b>，小朋友喝温水更好——water 随时都能喝。",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>😣 I'm thirsty. → 💧 I want some water.<br>🧃 I want some juice.　🥛 I want some milk.</div><div class='figcap'>渴了不慌——四杯饮点一杯</div>" },
    quiz: [
      { gen: () => GEN.sentFill() }, { gen: () => GEN.w2cn(W_DRINK) }, { gen: () => GEN.reply() },
      { q: "“I'm thirsty.” 的意思是？", type: "choice", opts: ["我渴了。", "我饿了。", "我饱了。"], ans: 0, hint: "thirsty 是「渴」——渴了想喝水，饿了想吃面，别搞混哦。" },
      { q: "「我想喝点果汁」怎么说？", type: "choice", opts: ["I want some juice.", "I want juice some.", "I like juice."], ans: 0, hint: "I want some + 饮料名——some 表示「一些」，语序是 want some juice。" },
    ] },
});

/* ---------- 衣柜秀场（下册 Unit 6 Clothes） ---------- */
Object.assign(LEVELS, {
  "yy1.clt1": { icon: "👕", name: "认识衣服", trail: "yyt11",
    lesson: { tag: "底层逻辑 1", title: "衣柜六件套",
      say: "衣柜六件套：<b>shirt（衬衫）、T-shirt（T恤）、skirt（裙子）、dress（连衣裙）、socks（袜子）、shorts（短裤）</b>。<br><b>T-shirt</b> 的名字来自它的形状——摊平了像字母 <b>T</b>！<br>socks 和 shorts 都带 s——袜子两只、短裤两条腿，天生复数（和 noodles 一个道理）。",
      care: "小心：<b>shirt 和 T-shirt 长得像</b>——shirt 有领子有扣子（正式），T-shirt 套头短袖（运动）。<b>skirt 和 dress</b>：skirt 是半身裙，dress 是连身体的连衣裙。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:16px'>👔 👕 👗</div><div style='font-size:44px;text-align:center;letter-spacing:16px;margin-top:6px'>🧦 🩳</div><div style='text-align:center;margin-top:6px;font-size:17px'>shirt · T-shirt · dress · socks · shorts</div><div class='figcap'>衣柜六件套——今天穿的是哪件？用英语说说</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_CLOTH) }, { gen: () => GEN.cn2w(W_CLOTH) }, { gen: () => GEN.pic2w(W_CLOTH) },
      { gen: () => GEN.missSeq(W_CLOTH) },
      { q: "T-shirt 为什么叫 T 恤？", type: "choice", opts: ["摊平了像字母 T", "发明它的人叫 T", "T 是 sweet 的缩写"], ans: 0, hint: "把 T恤平铺在桌上——身体横着、袖子竖着，正好像一个大写字母 T！" },
    ] },
  "yy1.clt2": { icon: "✨", name: "穿衣秀", trail: "yyt11",
    lesson: { tag: "底层逻辑 2", title: "Put on your shirt! 穿上它",
      say: "穿衣指令：<b>Put on your shirt.（穿上你的衬衫）</b>——Put on 是「穿上」，your 是「你的」。<br>炫耀新衣服：<b>Look at my dress!（看我的连衣裙！）</b>——Look at 是「看……」，my 是「我的」。<br>出门自己穿衣服：<b>Put on your socks, put on your shoes…</b>——一边穿一边说，单词全记住。",
      care: "小心：<b>Put on 和 take off 是反义词</b>——Put on 穿上，take off 脱下。妈妈喊 Put on your coat 是让你穿外套，别脱下来哦！",
      fig: "<div style='font-size:22px;text-align:center;line-height:2'>👕 Put on your T-shirt!<br>🧦 Put on your socks!<br>✨ Look at my dress!（看我的新裙子）</div><div class='figcap'>边穿边说——每天的穿衣时间都是英语课</div>" },
    quiz: [
      { gen: () => GEN.sentFill() }, { gen: () => GEN.hear2w(W_CLOTH) }, { gen: () => GEN.w2cn(W_CLOTH) },
      { q: "“Put on your shirt.” 的意思是？", type: "choice", opts: ["穿上你的衬衫", "脱下你的衬衫", "洗你的衬衫"], ans: 0, hint: "Put on 是穿上——妈妈早上喊你穿衣裳就是这句。" },
      { q: "幼儿园小朋友指着新裙子说 “Look at my dress!”，她在：", type: "choice", opts: ["请大家看她的连衣裙", "把连衣裙收起来", "把连衣裙脱下来"], ans: 0, hint: "Look at 是「看……」——Look at my dress 就是「看看我的裙子」。" },
    ] },
});

/* boss 关（yy1.boss）由组装层注册：全年级混抽 10 题 */
