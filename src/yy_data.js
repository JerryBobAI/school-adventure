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

/* ============================================================
   二到六年级词库（人教新起点 SL，按年级知识结构组织）
   ============================================================ */
const W_FAM = [["father","爸爸","👨"],["mother","妈妈","👩"],["brother","哥哥/弟弟","👦"],["sister","姐姐/妹妹","👧"],["grandpa","爷爷/外公","👴"],["grandma","奶奶/外婆","👵"],["uncle","叔叔/舅舅","🧔"],["aunt","阿姨/姑姑","👩‍🦰"],["family","家庭","👨‍👩‍👧‍👦"]];
const W_PET = [["rabbit","兔子","🐇"],["hamster","仓鼠","🐹"],["turtle","乌龟","🐢"],["parrot","鹦鹉","🦜"],["goldfish","金鱼","🐠"],["puppy","小狗","🐕"],["kitten","小猫","🐈"]];
const W_WEATH = [["sunny","晴天","☀️"],["rainy","雨天","🌧️"],["cloudy","多云","⛅"],["windy","刮风","🌬️"],["snowy","下雪","❄️"],["hot","炎热","🥵"],["cold","寒冷","🥶"],["warm","温暖","😊"],["cool","凉爽","😌"]];
const W_SPORT = [["football","足球","⚽"],["basketball","篮球","🏀"],["ping-pong","乒乓球","🏓"],["swimming","游泳","🏊"],["running","跑步","🏃"],["skating","滑冰","⛸️"],["bike riding","骑自行车","🚴"]];
const W_LIVING = [["sofa","沙发","🛋️"],["table","桌子","🪑"],["TV","电视","📺"],["phone","电话","📞"],["window","窗户","🪟"],["lamp","台灯","💡"],["clock","时钟","🕰️"],["picture","图画","🖼️"]];
const NUMS2 = [["eleven","11"],["twelve","12"],["thirteen","13"],["fourteen","14"],["fifteen","15"],["sixteen","16"],["seventeen","17"],["eighteen","18"],["nineteen","19"],["twenty","20"]];
const W_SUBJ = [["Chinese","语文","🀄"],["maths","数学","➗"],["English","英语","🔤"],["art","美术","🎨"],["music","音乐","🎵"],["PE","体育","🏃‍♀️"],["science","科学","🔬"]];
const W_WEEK = [["Monday","星期一","1️⃣"],["Tuesday","星期二","2️⃣"],["Wednesday","星期三","3️⃣"],["Thursday","星期四","4️⃣"],["Friday","星期五","5️⃣"],["Saturday","星期六","6️⃣"],["Sunday","星期日","7️⃣"]];
const W_JOB = [["doctor","医生","🩺"],["nurse","护士","💉"],["driver","司机","🚗"],["farmer","农民","🧑‍🌾"],["cook","厨师","🧑‍🍳"],["police officer","警察","👮"],["worker","工人","👷"],["pilot","飞行员","👨‍✈️"]];
const W_MEAL = [["breakfast","早餐","🌅"],["lunch","午餐","🍱"],["dinner","晚餐","🌙"],["bread","面包","🍞"],["cake","蛋糕","🍰"],["hamburger","汉堡包","🍔"],["sandwich","三明治","🥪"],["ice cream","冰淇淋","🍦"]];
const W_PLACE = [["park","公园","🏞️"],["hospital","医院","🏥"],["cinema","电影院","🎬"],["restaurant","餐馆","🍽️"],["supermarket","超市","🛒"],["zoo","动物园","🦁"],["bookstore","书店","📚"],["museum","博物馆","🏛️"]];
const W_WAY = [["by bus","坐公交","🚌"],["by bike","骑自行车","🚲"],["on foot","步行","🚶"],["by car","坐汽车","🚗"],["by subway","坐地铁","🚇"],["by train","坐火车","🚄"],["by plane","坐飞机","✈️"]];
const W_HOBBY = [["reading","阅读","📖"],["singing","唱歌","🎤"],["dancing","跳舞","💃"],["drawing","画画","🖍️"],["flying kites","放风筝","🪁"],["playing chess","下棋","♟️"]];
const W_ANIMAL2 = [["elephant","大象","🐘"],["panda","熊猫","🐼"],["lion","狮子","🦁"],["bear","熊","🐻"],["penguin","企鹅","🐧"],["giraffe","长颈鹿","🦒"],["snake","蛇","🐍"]];
const W_FOOD2 = [["beef","牛肉","🥩"],["potato","土豆","🥔"],["tomato","西红柿","🍅"],["carrot","胡萝卜","🥕"],["soup","汤","🍲"],["corn","玉米","🌽"]];
const W_MONTH = [["January","一月","1️⃣"],["April","四月","4️⃣"],["June","六月","6️⃣"],["September","九月","9️⃣"],["December","十二月","🔶"]];
const W_SEASON = [["spring","春天","🌸"],["summer","夏天","🌞"],["autumn","秋天","🍁"],["winter","冬天","⛄"]];
const W_ACT = [["get up","起床","⏰"],["have breakfast","吃早餐","🥣"],["go to school","去上学","🎒"],["do homework","做作业","✏️"],["go to bed","上床睡觉","🛏️"],["wash clothes","洗衣服","🧺"]];
const ORD = [["first","第1"],["second","第2"],["third","第3"],["fourth","第4"],["fifth","第5"],["tenth","第10"],["twelfth","第12"],["twentieth","第20"]];
const W_TRAVEL = [["trip","旅行","🧳"],["ticket","票","🎫"],["airport","机场","🛫"],["hotel","旅馆","🏨"],["camera","相机","📷"],["map","地图","🗺️"],["beach","沙滩","🏖️"]];
const W_CAREER = [["scientist","科学家","🔬"],["artist","画家","🎨"],["engineer","工程师","🛠️"],["writer","作家","✍️"],["astronaut","宇航员","👨‍🚀"],["firefighter","消防员","🚒"]];
const W_SCHOOL2 = [["term","学期","📅"],["club","社团","🎪"],["grade","年级","🔢"],["holiday","假期","🌴"],["exam","考试","📝"],["subject","科目","📚"]];
const ALL_W2 = [...W_FAM, ...W_PET, ...W_WEATH, ...W_SPORT, ...W_LIVING, ...W_SUBJ, ...W_WEEK, ...W_JOB, ...W_MEAL, ...W_PLACE, ...W_WAY, ...W_HOBBY, ...W_ANIMAL2, ...W_FOOD2, ...W_MONTH, ...W_SEASON, ...W_ACT, ...W_TRAVEL, ...W_CAREER, ...W_SCHOOL2];
const CN2 = Object.fromEntries(ALL_W2.map(w => [w[0], w[1]]));
const CNALL = Object.assign({}, CN, CN2);

/* ---------- 语法规则表（正确形态 + 错变体在生成器里构造） ---------- */
const PLUR_S = [["cat","cats","🐱"],["dog","dogs","🐶"],["book","books","📖"],["pen","pens","🖊️"],["apple","apples","🍎"],["egg","eggs","🥚"],["bird","birds","🐦"]];
const PLUR_ES = [["box","boxes","📦"],["bus","buses","🚌"],["watch","watches","⌚"],["dish","dishes","🍽️"],["class","classes","🏫"]];
const S3 = [["like","likes","❤️"],["play","plays","🎮"],["want","wants","🙋"],["go","goes","🚶"],["do","does","💪"],["have","has","🖐️"],["watch","watches","👀"],["study","studies","📖"],["fly","flies","🪁"],["wash","washes","🧼"]];
const TB = [["a cat","一只猫","is"],["two dogs","两只狗","are"],["some water","一些水","is"],["three books","三本书","are"],["an apple","一个苹果","is"],["many birds","许多鸟","are"],["a big cake","一个大蛋糕","is"],["five stars","五颗星","are"],["some milk","一些牛奶","is"]];
const ING = [["play","playing","直接 +ing","🎮"],["make","making","去 e +ing","✍️"],["run","running","双写 n +ing","🏃"],["read","reading","直接 +ing","📖"],["write","writing","去 e +ing","🖊️"],["swim","swimming","双写 m +ing","🏊"],["sit","sitting","双写 t +ing","🪑"],["draw","drawing","直接 +ing","🖍️"],["sing","singing","直接 +ing","🎤"]];
const ED_R = [["play","played","直接 +ed","🎮"],["like","liked","去 e +ed","❤️"],["stop","stopped","双写 p +ed","🛑"],["study","studied","y 变 i +ed","📖"],["watch","watched","直接 +ed","👀"],["live","lived","去 e +ed","🏠"],["plan","planned","双写 n +ed","📋"],["carry","carried","y 变 i +ed","📦"]];
const ED_IRR = [["go","went","🚶"],["do","did","💪"],["see","saw","👀"],["eat","ate","🍚"],["take","took","✋"],["have","had","🖐️"],["buy","bought","🛒"],["get","got","🎁"],["come","came","🚪"],["run","ran","🏃"],["sing","sang","🎤"],["make","made","🔨"]];
const COMP = [["tall","taller","直接 +er","高"],["big","bigger","双写 g +er","大"],["old","older","直接 +er","老/旧"],["happy","happier","y 变 i +er","开心"],["strong","stronger","直接 +er","强壮"],["thin","thinner","双写 n +er","瘦"],["long","longer","直接 +er","长"],["early","earlier","y 变 i +er","早"]];

/* ============================================================
   高年级生成器（一年级 GEN 零改动；新题型 = 规则表驱动）
   ============================================================ */
const GENP = {
  // 情景应答参数版：[ask, ans, wrongs] 三元组池
  replyP(pool) {
    const [ask, ans, wrongs] = pick(pool);
    return cQ(ask, [ans, ...wrongs], 0, `想想课本里的对话——正确的话是「${ans}」。`);
  },
  // 类别归类参数版：[cat, good词条池, bad词条池]
  catPickP(pool) {
    const [cat, good, bad] = pick(pool);
    const t = pick(good);
    const bads = pickWrong(bad.map(w => w[0]), new Set([t[0]]), 3);
    return cQ(`火眼金睛：下面哪个是「${cat}」？`, [t[0], ...bads], 0, `${t[0]} 是「${CNALL[t[0]]}」——它属于${cat}。`);
  },
  // 听句选图参数版：[sent, pics, ansIdx]
  hearPicP(pool) {
    const [sent, pics, ai] = pick(pool);
    const q = cQ("🔊 听句子，选出对应的图（点喇叭可重听）", pics, ai, "听清句子里最后那个词——它就是图上的东西。");
    q.en = sent;
    return q;
  },
  // 句型填空参数版：[tpl, w, e, pool词条池, hint句]
  sentFillP(pool) {
    const [tpl, w, e, p, say] = pick(pool);
    const opts = [w, ...pickWrong(p, new Set([w]), 3)];
    const q = cQ(`把句子补完整：${tpl.replace("___", "＿＿")}`, opts, 0, say);
    q.fig = `<div style='font-size:54px;text-align:center'>${e}</div><div class='figcap'>看图，把句子说完整</div>`;
    return q;
  },
  // 11-20 数字词（同构 num2w 双向各半）
  num2w2() {
    const i = rint(0, 9), t = NUMS2[i];
    const near = shuffleArr([NUMS2[(i + 9) % 10], NUMS2[(i + 1) % 10], NUMS2[(i + 5) % 10]]).slice(0, 3);
    if (Math.random() < 0.5) {
      const q = cQ(`“${t[0]}” 是数字几？`, [t[1], ...near.map(x => x[1])], 0, `${t[0]} 就是「${t[1]}」——十几的词大多以 -teen 结尾（eleven、twelve 例外要单记）。`);
      q.en = t[0];
      return q;
    }
    return cQ(`数字 ${t[1]} 的英文是？`, [t[0], ...near.map(x => x[0])], 0, `${t[1]} 是 “${t[0]}”——念三遍记住它。`);
  },
  // 整点时间：钟面 emoji（U+1F550 起为 1-12 点）双向往返
  timeO() {
    const W12 = ["one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
    const h = rint(1, 12), dial = String.fromCodePoint(0x1F54F + h), w = W12[h - 1];
    const near = shuffleArr([W12[h % 12], W12[(h + 10) % 12]]);
    if (Math.random() < 0.5) {
      // 用 emoji 钟面做选项本体
      const dials = [dial, String.fromCodePoint(0x1F54F + (h % 12) + 1), String.fromCodePoint(0x1F54F + ((h + 10) % 12) + 1)];
      return Object.assign(cQ("🔊 听时间，选出对应的钟面（点喇叭可重听）", dials, 0, `${dial} 是 ${w} 点——o'clock 就是「整点」。`), { en: "What time is it?" });
    }
    const q = cQ(`看钟面：现在是几点？`, [`It's ${w} o'clock.`, ...near.map(x => `It's ${x} o'clock.`)], 0, `钟面指着 ${w}——It's ${w} o'clock.`);
    q.fig = `<div style='font-size:64px;text-align:center'>${dial}</div><div class='figcap'>What time is it?</div>`;
    return q;
  },
  // 复数初识：+s / +es（干扰 = 原形 / 拼错变体）
  plur() {
    const es = Math.random() < 0.4;
    const [a, b, e] = pick(es ? PLUR_ES : PLUR_S);
    const wrong = es ? a + "s" : pick([a + "es", a + "ies"]);
    const q = cQ(`一只${e.replace(/[^一-龥]/g, "") || "它"}是 ${a}，两只怎么说？`, [b, wrong, a], 0,
      es ? `词尾是 x / s / ch / sh 的词加 <b>-es</b>：${a} → ${b}（读起来多一个音节才顺口）。`
         : `大多数名词直接 <b>+s</b> 就变复数：${a} → ${b}。`);
    q.fig = `<div style='font-size:44px;text-align:center;letter-spacing:10px'>${e} ${e} ${e}</div><div class='figcap'>三只是复数——英文怎么说？</div>`;
    return q;
  },
  // 三单：主语 he/she/人名 → 动词三单形式（干扰 = 原形 / s 拼错）
  threeS() {
    const [a, b, e] = pick(S3);
    const who = pick(["He", "She", "Tom", "Lily"]);
    const wrong = pick([a, a + "es", a.slice(0, -1)]);
    return cQ(`${who} ___ ${a} 每天都做——括号里动词用哪个形式？（${e}）`.replace(/（.*?）/, ""),
      [b, wrong, a].filter((x, i, arr) => arr.indexOf(x) === i), 0,
      `主语是第三人称单数（he / she / 人名），动词要穿上 <b>-s 小外套</b>：${a} → ${b}。${who === "He" || who === "She" ? "他/她" : "名字"}是单个人，动词加 s。`);
  },
  // there be：is / are（干扰 am / be）
  thereBe() {
    const [t, cn, be] = pick(TB);
    const opts = [be, ...pickWrong(["is", "are", "am", "be"].filter(x => x !== be), new Set(), 2)].slice(0, 3);
    return cQ(`There ___ ${t}．（${cn}）`, opts, 0,
      be === "is" ? `「${cn}」是单数或不可数——there be 用 <b>is</b>。` : `「${cn}」是复数——there be 用 <b>are</b>。口诀：就近原则，单 is 复 are。`);
  },
  // 现在进行时：动词 → -ing 形态（三规则：直接加 / 去 e / 双写）
  presProg() {
    const [a, b, rule, e] = pick(ING);
    const wrong = pick([a + "ing", a + "eing", a]);
    return cQ(`看！他正在做这个动作（${e}）——「正在 ${a}」英文怎么说？`,
      [b, ...new Set([wrong, a].filter(x => x !== b))].slice(0, 3), 0,
      `「正在做」用 <b>be + 动词ing</b>：${a} 的 ing 形态是 ${b}（${rule}）。`);
  },
  // 规则过去式：-ed / -d / 双写 / y→ied
  pastEd() {
    const [a, b, rule, e] = pick(ED_R);
    const wrong = pick([a + "ed", a + "d", a]);
    return cQ(`昨天做过的事（${e}）——${a} 的过去式是？`,
      [b, ...new Set([wrong, a].filter(x => x !== b))].slice(0, 3), 0,
      `说昨天的事动词要变过去式：${a} → ${b}（${rule}）。`);
  },
  // 不规则过去式：映射表整块记
  pastIrr() {
    const [a, b, e] = pick(ED_IRR);
    const wrongs = pickWrong(ED_IRR.filter(x => x[0] !== a).map(x => x[1]), new Set([b]), 2);
    return cQ(`不规则动词变过去式：${a} → ？（图：${e}）`,
      [b, ...wrongs], 0, `${a} 是不规则动词：过去式是 <b>${b}</b>，要整块记住——${a} · ${b} 一起背。`);
  },
  // 比较级：-er / 双写 / y→ier
  compEr() {
    const [a, b, rule, cn] = pick(COMP);
    const wrong = pick([a + "er", a + "ier", a + "erer"]);
    return cQ(`谁更${cn}？「更${cn}」英文是 ${a} 的比较级：`,
      [b, ...new Set([wrong, a].filter(x => x !== b))].slice(0, 3), 0,
      `两者比较用比较级 <b>-er</b>：${a} → ${b}（${rule}）。句型：A is ${b} than B。`);
  },
  // 最高级：-est（in/of 范围提示）
  compEst() {
    const [a, b, rule, cn] = pick(COMP);
    const est = b.replace(/er$/, "est");
    const wrong = [a + "est", a + "er", est.replace(/est$/, "eest")].filter(x => x !== est);
    return cQ(`三者以上比，用最高级：「最${cn}」是？`,
      [`the ${est}`, ...wrong], 0,
      `最高级 <b>-est</b>，前面加 the：${a} → the ${est}（${rule.replace("er", "est")}）。句型：the ${est} in/of …。`);
  },
  // 疑问词：答语反推疑问词
  qWord() {
    const [w, cn] = pick([["What","东西/事情"],["Where","地点"],["When","时间"],["Who","人"],["Whose","谁的"],["Why","原因"],["How","方式"],["Which","哪一个"]]);
    const ans = { What: "It's a book.", Where: "In the park.", When: "At seven o'clock.", Who: "It's my sister.", Whose: "It's Lily's.", Why: "Because I'm happy.", How: "By bus.", Which: "The red one." }[w];
    const opts = [w, ...pickWrong(["What","Where","When","Who","Whose","Why","How","Which"], new Set([w]), 2)];
    return cQ(`答句是「${ans}」，问句该用哪个疑问词开头？`, opts, 0,
      `${ans} 回答的是<b>${cn}</b>——问${cn}就用 <b>${w}</b> 开头。`);
  },
  // 一般将来时：will（干扰过去时 did / was）
  futureT() {
    const [who, act, when] = pick([["I","visit Beijing","tomorrow"],["We","play football","this Sunday"],["She","see a film","tonight"],["Tom","go swimming","next week"],["Lily","read a book","tomorrow morning"]]);
    return cQ(`${who} ___ ${act} ${when}．（${when} 是将来的时间）`,
      ["will", "did", "was"], 0,
      `${when} 是<b>将来</b>的时间标志——将来要做的事用 <b>will + 动词原形</b>。did/was 都是过去式，别混。`);
  },
  // 情态动词：must / should / can 情境选择
  modal() {
    const [q, a, tip] = pick([
      ["You ___ look left and right before crossing the road.", "must", "过马路前「必须」左右看——安全规则用 must"],
      ["___ you swim? — Yes, I can.", "Can", "问「会不会」用 Can 提问，回答 Yes, I can"],
      ["You ___ eat more vegetables. It's good for you.", "should", "提「建议」用 should——多吃蔬菜是好建议"],
      ["I ___ sing, but I can't dance.", "can", "「会」做某事用 can"],
      ["It's late. You ___ go to bed now.", "must", "太晚了「必须」睡觉——must 语气最强"],
      ["You ___ drink more water when you are sick.", "should", "生病时「应该」多喝水——建议用 should"],
    ]);
    const wrongs = ["must", "should", "can"].filter(x => x.toLowerCase() !== a.toLowerCase());
    return cQ(q, [a, ...wrongs], 0, tip + `。`);
  },
  // 序数词：基数→序数（含变形户 five→fifth / nine→ninth / twelve→twelfth）
  ordN() {
    const ORD = [["1","first"],["2","second"],["3","third"],["4","fourth"],["5","fifth"],["6","sixth"],["7","seventh"],["8","eighth"],["9","ninth"],["10","tenth"],["11","eleventh"],["12","twelfth"]];
    const [n, o] = pick(ORD);
    const tricky = { "5": "fiveth", "9": "nineth", "12": "twelvth" }[n];
    const others = ORD.filter(x => x[1] !== o).map(x => x[1]);
    return cQ(`「第 ${n}」的英文是？`,
      [o, tricky || others[0], others[1]], 0,
      `「第 ${n}」= <b>${o}</b>。${tricky ? `变形户警告：不是 ${tricky}——` : `多数序数词 = 基数词 + th，`}前十二个见一个记一个。`);
  },
};

/* ---------- 高年级句型/情景/类别扩展池 ---------- */
const SENT_PIC2 = [
  ["It's sunny today.", ["☀️","🌧️","⛄"], 0],
  ["I can swim.", ["🏊","⚽","📖"], 0],
  ["Let's play football.", ["⚽","🏀","🏓"], 0],
  ["The cat is sleeping.", ["😴","🐟","🦴"], 0],
  ["She is reading a book.", ["📖","🎤","✏️"], 0],
  ["We go to school by bus.", ["🚌","🚲","🚇"], 0],
  ["I visited the zoo yesterday.", ["🦁","🏥","🎬"], 0],
  ["Tomorrow I will fly a kite.", ["🪁","♟️","🏖️"], 0],
];
const DIALOG2 = [
  ["What's the weather like today?", "It's sunny.", ["I'm fine, thank you.", "It's Monday."]],
  ["What time is it?", "It's seven o'clock.", ["It's Monday.", "I'm seven."]],
  ["What day is it today?", "It's Tuesday.", ["It's sunny.", "It's seven o'clock."]],
  ["How do you go to school?", "By bus.", ["At seven.", "You're welcome."]],
  ["What are you doing?", "I'm reading a book.", ["I read books every day.", "I did my homework."]],
  ["What did you do yesterday?", "I went to the park.", ["I will go to the park.", "I am going now."]],
  ["What will you do tomorrow?", "I will visit my grandma.", ["I visited her yesterday.", "I am eating now."]],
  ["Where is the hospital?", "Go straight and turn left.", ["It's eight o'clock.", "By subway."]],
  ["What's your favourite subject?", "English.", ["Red.", "Pizza."]],
];
const CATS2 = [
  ["天气", W_WEATH, W_SPORT], ["运动", W_SPORT, W_WEATH], ["科目", W_SUBJ, W_JOB],
  ["职业", W_JOB, W_SUBJ], ["场所", W_PLACE, W_FOOD2], ["交通方式", W_WAY, W_ANIMAL2],
  ["爱好", W_HOBBY, W_MONTH], ["季节", W_SEASON, W_MEAL], ["日常活动", W_ACT, W_CAREER],
];
const FILL2 = [
  ["I like ___ after school.", "swimming", "🏊", ["swimming","singing","dancing"], "like 后接动名词：喜欢游泳就是 like swimming。"],
  ["What's the weather like? It's ___.", "sunny", "☀️", ["sunny","rainy","snowy"], "图上是太阳——晴天 sunny。"],
  ["We go to school ___.", "by bus", "🚌", ["by bus","by bike","on foot"], "图上是公交车——坐公交 by bus。"],
  ["Look! He is ___ now.", "running", "🏃", ["running","swimming","singing"], "正在跑 = is running（进行时）。"],
  ["I had ___ this morning.", "bread", "🍞", ["bread","cake","soup"], "图是面包——早上吃面包 had bread。"],
  ["She is a ___.", "nurse", "💉", ["nurse","doctor","cook"], "图是针筒——护士 nurse。"],
];
const YEAR_NOTE = "全册关卡混排 10 题——都拿下才算真正毕业这一册";

/* ============================================================
   二年级：家庭/宠物/数字拓展/天气/运动/客厅 + 复数 + 喜好
   ============================================================ */
BOOKS.yy2 = { name: "二年级", ready: true, sub: "家庭天气 · 11-20 · 复数 · 喜好表达", trails: [] };
BOOKS.yy2.trails = [
  { key: "yy2t1", name: "🏠 家庭相册", color: "var(--blue)", note: "father、grandma……先把自己家人会说", levels: ["yy2.fam1", "yy2.fam2"] },
  { key: "yy2t2", name: "🐇 宠物乐园", color: "var(--green)", note: "rabbit、parrot——你家养了哪只", levels: ["yy2.pet1", "yy2.pet2"] },
  { key: "yy2t3", name: "🔢 数字进阶", color: "var(--blue)", note: "eleven 到 twenty——十几的词大多带 -teen", levels: ["yy2.num1", "yy2.num2"] },
  { key: "yy2t4", name: "⛅ 天气预报员", color: "var(--gold)", note: "sunny、rainy——出门前先看天", levels: ["yy2.wt1", "yy2.wt2"] },
  { key: "yy2t5", name: "⚽ 运动时间", color: "var(--orange)", note: "play football——运动起来学得快", levels: ["yy2.sp1", "yy2.sp2"] },
  { key: "yy2t6", name: "🛋️ 客厅寻宝", color: "var(--green)", note: "sofa、TV——家里处处是单词", levels: ["yy2.lv1", "yy2.lv2"] },
  { key: "yy2t7", name: "➕ 复数小课堂", color: "var(--pink)", note: "一个 cat，两只 cats——加个小尾巴", levels: ["yy2.pl1", "yy2.pl2"] },
  { key: "yy2t8", name: "💬 喜好表达", color: "var(--pink)", note: "I like… / Do you like…?——说出你的爱", levels: ["yy2.lk1"] },
  { key: "yy2t9", name: "👂 听说训练营", color: "var(--gold)", note: "闭着眼也要听得懂——听力综合练", levels: ["yy2.ls1"] },
  { key: "yy2tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: YEAR_NOTE, levels: ["yy2.boss"] },
];
Object.assign(LEVELS, {
  "yy2.fam1": { icon: "👨‍👩‍👧", name: "家庭成员", trail: "yy2t1",
    lesson: { tag: "底层逻辑 1", title: "一家人，一串词",
      say: "家庭词是<b>一对一对</b>记的：father/dad（爸爸）、mother/mom（妈妈）、brother（哥哥/弟弟）、sister（姐姐/妹妹）。<br>再往上一辈：<b>grandpa</b>（爷爷/外公）= grand（大的）+ pa（爸）——「大爸」就是爷爷！<br>全家合起来：<b>family</b>——有人说它藏着「Father And Mother I Love You」的首字母！",
      care: "小心：<b>brother / sister 不分大小</b>——哥哥弟弟都叫 brother。要说明用 big brother（哥哥）、little brother（弟弟）。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:14px'>👨 👩 👦 👧</div><div style='font-size:44px;text-align:center;letter-spacing:14px;margin-top:6px'>👴 👵</div><div class='figcap'>father · mother · brother · sister · grandpa · grandma</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_FAM) }, { gen: () => GEN.cn2w(W_FAM) }, { gen: () => GEN.pic2w(W_FAM) },
      { gen: () => GEN.hear2w(W_FAM) },
      { q: "grandpa 是由哪两部分组成的？", type: "choice", opts: ["grand（大）+ pa（爸）", "gran + dpa", "g + randpa"], ans: 0, hint: "grand 是「大」，pa 是「爸」——比爸爸大一辈的「大爸」就是爷爷！" },
    ] },
  "yy2.fam2": { icon: "📸", name: "全家福秀场", trail: "yy2t1",
    lesson: { tag: "底层逻辑 2", title: "这是我的家人",
      say: "介绍家人三句话：<br><b>This is my father.（这是我爸爸）</b>——This is 是「这位是」。<br><b>Who's he? He's my grandpa.（他是谁？他是我爷爷）</b>——Who's = Who is，问「是谁」。<br><b>I love my family.（我爱我家）</b>——指着自己的全家福，一句一句说。",
      care: "小心：<b>Who's he? 回答要用 He's…</b>——问他是谁答 He's my…，别答 She's（她是）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🖼️ This is my father.<br>❓ Who's he? → He's my grandpa.<br>❤️ I love my family.</div><div class='figcap'>指着照片练这三句——全家福就是英语课本</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["___ is my mother.", "This", "👩", ["This","That","These"], "指着身边人介绍用 This is——这位是……"]]) },
      { gen: () => GEN.w2cn(W_FAM) }, { gen: () => GEN.hear2w(W_FAM) },
      { q: "“Who's she?” 的意思是？", type: "choice", opts: ["她是谁？", "她好吗？", "她在哪？"], ans: 0, hint: "Who's = Who is，问「是谁」；she 是「她」——Who's she？她是谁。" },
      { q: "哥哥的英文（要说明是哥哥）", type: "choice", opts: ["big brother", "little brother", "grandpa"], ans: 0, hint: "big 是大——big brother 哥哥；little brother 是弟弟。" },
    ] },
  "yy2.pet1": { icon: "🐇", name: "宠物名字", trail: "yy2t2",
    lesson: { tag: "底层逻辑 1", title: "宠物园里词最多",
      say: "宠物词最好记，因为它们<b>又可爱又具体</b>：rabbit（兔子）、hamster（仓鼠）、turtle（乌龟）、parrot（鹦鹉）、goldfish（金鱼）。<br>小宝客单独有名字：<b>puppy</b>（小狗）、<b>kitten</b>（小猫）——就像「狗宝宝」「猫宝宝」。<br>问别人：<b>Do you have a pet?（你养宠物吗？）</b>",
      care: "小心：<b>puppy 和 dog</b>——dog 是狗，puppy 是小狗/幼犬；kitten 和 cat 同理。小词都是「宝宝版」。",
      fig: "<div style='font-size:44px;text-align:center;letter-spacing:14px'>🐇 🐹 🐢 🦜</div><div style='font-size:44px;text-align:center;letter-spacing:14px;margin-top:6px'>🐠 🐕 🐈</div><div class='figcap'>rabbit · hamster · turtle · parrot · goldfish · puppy · kitten</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_PET) }, { gen: () => GEN.pic2w(W_PET) }, { gen: () => GEN.hear2w(W_PET) },
      { q: "kitten 是什么？", type: "choice", opts: ["小猫", "小狗", "小兔"], ans: 0, hint: "kitten 是小猫（cat 的宝宝版）；小狗是 puppy。" },
    ] },
  "yy2.pet2": { icon: "🏕️", name: "宠物小档案", trail: "yy2t2",
    lesson: { tag: "底层逻辑 2", title: "说说你的宠物",
      say: "介绍宠物两句话：<br><b>I have a rabbit.（我养了一只兔子）</b>——I have 是「我有」。<br><b>It's cute!（它很可爱）</b>——宠物用 It 指代，不能用 he/she。<br><b>Do you have a pet? — Yes, I do. / No, I don't.</b>——有/没有这样回答。",
      care: "小心：<b>回答 Do you… 问句用 do/don't</b>——Yes, I do（有）/ No, I don't（没有），不能答 Yes, I have a pet（那是自问自答）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🐹 I have a hamster.<br>✨ It's cute!<br>❓ Do you have a pet? → Yes, I do.</div><div class='figcap'>拿着宠物照片练两句——It 指宠物</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["I have a ___.", "rabbit", "🐇", ["rabbit","turtle","parrot"], "图是兔子——I have a rabbit。"]]) },
      { gen: () => GEN.w2cn(W_PET) }, { gen: () => GEN.cn2w(W_PET) },
      { q: "“Do you have a pet?” 回答“有”应该说：", type: "choice", opts: ["Yes, I do.", "Yes, it is.", "Yes, I am."], ans: 0, hint: "Do 开头的问句，回答用 do/doesn't——Yes, I do." },
    ] },
  "yy2.num1": { icon: "🔢", name: "十一到十五", trail: "yy2t3",
    lesson: { tag: "底层逻辑 1", title: "十几的词，大多带 -teen",
      say: "十一、十二要<b>单独记</b>：eleven（11）、twelve（12）。<br>十三开始有规律：<b>thirteen、fourteen、fifteen…</b>——大多是「数字 + teen」（thirteen = thir + teen）。<br>-teen 结尾的词一出口就是「十几」——所以叫「青 -teen 岁少年」teenager！",
      care: "小心：<b>fifteen 不是 fiveteen</b>——five 变形为 fif；twelve 也不是 twoteen。这两个是「调皮鬼」。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>11 eleven ⭐ 单记<br>12 twelve ⭐ 单记<br>13 thirteen · 14 fourteen · 15 fifteen（fiv→fif！）</div><div class='figcap'>-teen 家族从 13 开始排队——11、12 要单独记</div>" },
    quiz: [
      { gen: () => GENP.num2w2() }, { gen: () => GENP.num2w2() }, { gen: () => GENP.num2w2() },
      { q: "15 的英文怎么写？", type: "choice", opts: ["fifteen", "fiveteen", "fifty"], ans: 0, hint: "five 的变体 fif + teen = fifteen；fifty 是 50，别混！" },
    ] },
  "yy2.num2": { icon: "🎯", name: "十六到二十", trail: "yy2t3",
    lesson: { tag: "底层逻辑 2", title: "整二十的词，尾巴变 -ty",
      say: "16-19 继续 -teen：sixteen、seventeen、eighteen、nineteen。<br><b>twenty（20）尾巴变了</b>：不是 twenteen，是 twen<b>ty</b>——-ty 结尾是「整十」家族（以后还会见 thirty、forty…）。<br>分清：<b>thirteen（13）有 -teen，thirty（30）有 -ty</b>——重音不同，尾巴不同！",
      care: "小心：<b>-teen 和 -ty 听起来像</b>——-teen 重音长（thirTEEN），-ty 短促（THIRty）。听力考试最爱考这对！",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>16 sixteen · 17 seventeen · 18 eighteen<br>19 nineteen · 20 twenty（-ty！）<br>🎧 thirTEEN＝13　THIRty＝30</div><div class='figcap'>十几 -teen，整十 -ty——尾巴就是年龄</div>" },
    quiz: [
      { gen: () => GENP.num2w2() }, { gen: () => GENP.num2w2() }, { gen: () => GEN.cntPic() },
      { q: "twenty 是多少？", type: "nums", ans: 20, hint: "-ty 结尾是整十——twenty 是 20。" },
    ] },
  "yy2.wt1": { icon: "⛅", name: "天气词", trail: "yy2t4",
    lesson: { tag: "底层逻辑 1", title: "天气词都是「形容词」",
      say: "天气词大多<b>名词 + y</b> 变来：sun→<b>sunny</b>（晴）、rain→<b>rainy</b>（雨）、cloud→<b>cloudy</b>（多云）、wind→<b>windy</b>（风）、snow→<b>snowy</b>（雪）。<br>也有天生形容词：<b>hot</b>（热）、<b>cold</b>（冷）、<b>warm</b>（暖）、<b>cool</b>（凉）。<br>记住公式：<b>天上的东西 + y = 天气形容词</b>。",
      care: "小心：<b>sunny 要双写 n</b>——sun + ny，n 抱成团；其他词直接加 y。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>☀️ 🌧️ ⛅ 🌬️ ❄️</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🥵 🥶 😊 😌</div><div class='figcap'>sunny · rainy · cloudy · windy · snowy · hot · cold · warm · cool</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_WEATH) }, { gen: () => GEN.pic2w(W_WEATH) }, { gen: () => GEN.hear2w(W_WEATH) },
      { q: "rainy 是怎么变来的？", type: "choice", opts: ["rain + y", "rain + es", "rainy 本来就有"], ans: 0, hint: "名词 rain（雨）加 y 变形容词 rainy（下雨的）——天气形容词的公式。" },
    ] },
  "yy2.wt2": { icon: "📻", name: "播报天气", trail: "yy2t4",
    lesson: { tag: "底层逻辑 2", title: "What's the weather like?",
      say: "问天气固定句型：<b>What's the weather like today?（今天天气怎么样？）</b><br>回答：<b>It's sunny. / It's rainy.</b>——天气用 <b>It</b> 指代（天是「它」不是 he/she）。<br>加一句行动建议：<b>It's cold. Put on your coat!</b>（天冷，穿上外套）",
      care: "小心：<b>回答天气用 It's… 开头</b>——不是 Today is sunny（口语更常用 It's），更不是 The weather is like sunny。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❓ What's the weather like today?<br>☀️ It's sunny.<br>🥶 It's cold — put on your coat!</div><div class='figcap'>天气问它 It、回答 It's——天气预报员就这三句</div>" },
    quiz: [
      { gen: () => GENP.replyP(DIALOG2) }, { gen: () => GENP.hearPicP(SENT_PIC2) }, { gen: () => GEN.w2cn(W_WEATH) },
      { q: "回答天气的句子用什么开头？", type: "choice", opts: ["It's…", "He's…", "I'm…"], ans: 0, hint: "天气永远用 It 指代——It's sunny. It's rainy." },
    ] },
  "yy2.sp1": { icon: "⚽", name: "运动名字", trail: "yy2t5",
    lesson: { tag: "底层逻辑 1", title: "运动词配动作记",
      say: "运动词<b>边做边念</b>记得最牢：football（足球，foot 脚 + ball 球）、basketball（篮球，basket 篮 + ball）、ping-pong（乒乓球，像球声「乒-pong」！）、swimming（游泳）、running（跑步）、skating（滑冰）。<br>玩球类说 <b>play</b>：play football、play basketball；游泳跑步直接说 swimming、running。",
      care: "小心：<b>足球是 football</b>（英式），美式口语里 soccer 也是足球；但课本以 football 为准。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>⚽ 🏀 🏓 🏊</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🏃 ⛸️ 🚴</div><div class='figcap'>football · basketball · ping-pong · swimming · running · skating · bike riding</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SPORT) }, { gen: () => GEN.pic2w(W_SPORT) }, { gen: () => GEN.hear2w(W_SPORT) },
      { q: "ping-pong 这个词是怎么来的？", type: "choice", opts: ["模仿球落台的声音", "发明者的名字", "来自中文「北京」"], ans: 0, hint: "乒-pong！就是球打在台上的声音——拟声词最好记。" },
    ] },
  "yy2.sp2": { icon: "🙋", name: "我会运动", trail: "yy2t5",
    lesson: { tag: "底层逻辑 2", title: "Can you…? 你会吗",
      say: "问会不会运动：<b>Can you swim? — Yes, I can. / No, I can't.</b><br><b>can</b> 是「会、能」，后面跟动词原形：can swim、can skate——<b>can 不变装</b>，谁说都一样！<br>邀同伴：<b>Let's play ping-pong!（我们打乒乓球吧）</b>——Let's = Let us，一起做某事。",
      care: "小心：<b>can 后面的动词不加 s、不加 ing</b>——can swims ❌、can swimming ❌，can + 动词原形才是正解。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❓ Can you swim? → 🏊 Yes, I can!<br>🙅 No, I can't.<br>📣 Let's play ping-pong!</div><div class='figcap'>can 是万能小助手——后面动词永远原形</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["Can you ___?", "swim", "🏊", ["swim","swimming","swims"], "can 后面用动词原形——Can you swim?"]]) },
      { gen: () => GENP.hearPicP(SENT_PIC2) }, { gen: () => GEN.w2cn(W_SPORT) },
      { q: "“Can you skate?” 回答“会”：", type: "choice", opts: ["Yes, I can.", "Yes, I do.", "Yes, I am."], ans: 0, hint: "Can 开头的问句用 can 回答——Yes, I can." },
    ] },
  "yy2.lv1": { icon: "🛋️", name: "客厅物品", trail: "yy2t6",
    lesson: { tag: "底层逻辑 1", title: "客厅里的词",
      say: "客厅词天天见：sofa（沙发）、table（桌子）、TV（电视，television 缩写）、phone（电话）、window（窗户）、lamp（台灯）、clock（时钟）、picture（图画）。<br>指认句型：<b>What's this? — It's a sofa.</b><br>电视在那儿：<b>The TV is on the table.</b>——方位介词 on 又见面啦。",
      care: "小心：<b>TV 前面常不带 the 也能用</b>——watch TV（看电视）是固定搭配，不加 the；但「电视机」那台机器说 the TV。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🛋️ 🪑 📺 📞</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🪟 💡 🕰️ 🖼️</div><div class='figcap'>sofa · table · TV · phone · window · lamp · clock · picture</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_LIVING) }, { gen: () => GEN.pic2w(W_LIVING) }, { gen: () => GEN.hear2w(W_LIVING) },
      { gen: () => GEN.missSeq(W_LIVING) },
    ] },
  "yy2.lv2": { icon: "🔍", name: "客厅方位", trail: "yy2t6",
    lesson: { tag: "底层逻辑 2", title: "物品在哪里，用方位词说",
      say: "方位介词复习 + 客厅实战：<b>on</b>（在…上）· <b>in</b>（在…里）· <b>under</b>（在…下）· <b>behind</b>（在…后）· <b>near</b>（在…旁）。<br>句子：<b>The phone is on the table.</b>（电话在桌上）<b>The cat is under the sofa.</b>（猫在沙发下）<br>问：<b>Where is the cat? — It's under the sofa!</b>",
      care: "小心：<b>in 和 on 别混</b>——in 是「装进去」（in the box 在盒子里），on 是「贴着上面」（on the table 在桌上）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📦 on the box　⬆️ 贴上面<br>📦 in the box　↕️ 装里面<br>📦 under the box　⬇️ 底下面</div><div class='figcap'>方位五兄弟：on · in · under · behind · near</div>" },
    quiz: [
      { gen: () => GEN.prep() }, { gen: () => GEN.w2cn(W_LIVING) }, { gen: () => GEN.pic2w(W_LIVING) },
      { q: "“The clock is on the wall.” 的意思？", type: "choice", opts: ["钟在墙上", "钟在墙里", "钟在墙下"], ans: 0, hint: "on 是贴着表面——钟挂在墙面上，就是 on the wall." },
    ] },
  "yy2.pl1": { icon: "➕", name: "复数 +s", trail: "yy2t7",
    lesson: { tag: "底层逻辑 1", title: "多于一个，词尾 +s",
      say: "英文里<b>两个以上的东西，名词要变复数</b>：one cat → two <b>cats</b>；one book → three <b>books</b>。<br>规则最简单的一条：<b>大多数名词直接加 s</b>——cats、dogs、pens、apples。<br>为什么要变？英文听到词尾的 s 就知道「不止一个」，不用数也知道！",
      care: "小心：<b>加了 s 发音读 /s/ 或 /z/</b>——cats 读「咳-ts」，dogs 读「道-gz」；读错了耳朵听不出复数。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:8px'>🐱 → 🐱🐱🐱</div><div style='font-size:19px;text-align:center;margin-top:6px'>one cat → two cats　one book → three books</div><div class='figcap'>复数 = 数量超过一，词尾 +s</div>" },
    quiz: [
      { gen: () => GENP.plur() }, { gen: () => GENP.plur() }, { gen: () => GENP.plur() },
      { q: "“two dogs” 里为什么 dogs 有 s？", type: "choice", opts: ["表示两只以上（复数）", "所有格「的」", "读起来好听"], ans: 0, hint: "复数标记 s——听到 s 就知道不止一只。" },
    ] },
  "yy2.pl2": { icon: "🚌", name: "复数 +es", trail: "yy2t7",
    lesson: { tag: "底层逻辑 2", title: "咝咝响的词，加 -es",
      say: "词尾是 <b>x、s、ch、sh</b> 的词直接加 s 读不顺——要加 <b>-es</b>：box→<b>boxes</b>、bus→<b>buses</b>、watch→<b>watches</b>、dish→<b>dishes</b>、class→<b>classes</b>。<br>为什么？这些词尾巴本身咝咝响（嘶——），再加个小 s 粘不住，得加个「拼音节」-es 才读得出来。<br>口诀：<b>咝咝结尾 +es，其他 +s</b>。",
      care: "小心：<b>buses 不是 buss</b>——s 结尾要加 es 两个字母，别只添一个。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>📦 box → box<b>es</b>　🚌 bus → bus<b>es</b><br>⌚ watch → watch<b>es</b>　🍽️ dish → dish<b>es</b></div><div class='figcap'>x / s / ch / sh 结尾——加 -es 多个音节才顺口</div>" },
    quiz: [
      { gen: () => GENP.plur() }, { gen: () => GENP.plur() }, { gen: () => GEN.w2cn(W_MEAL) },
      { q: "三个盒子怎么说？", type: "choice", opts: ["three boxes", "three boxs", "three box"], ans: 0, hint: "box 以 x 结尾——咝咝音加 es：boxes。" },
    ] },
  "yy2.lk1": { icon: "💬", name: "说出你的喜欢", trail: "yy2t8",
    lesson: { tag: "底层逻辑 1", title: "I like… 我喜欢",
      say: "表达喜欢：<b>I like football.（我喜欢足球）</b>——like 后面直接接东西。<br>喜欢做某事：<b>I like swimming.</b>——like 后面接<b>动词 ing</b>（喜欢「游泳」这件事）。<br>问对方：<b>Do you like…? — Yes, I do. / No, I don't.</b><br>最爱：<b>My favourite… is…</b>——favourite 是「最喜欢的」。",
      care: "小心：<b>like 后接动词要加 ing</b>——like swim ❌，like swimming ✓（喜欢的是游泳这件事）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❤️ I like football.<br>🏊 I like swimming.<br>❓ Do you like…? → Yes, I do!</div><div class='figcap'>like + 东西 / like + doing——喜欢就说出来</div>" },
    quiz: [
      { gen: () => GENP.sentFillP(FILL2) }, { gen: () => GENP.replyP(DIALOG2) }, { gen: () => GEN.w2cn(W_SPORT) },
      { q: "“I like drawing.” 的意思？", type: "choice", opts: ["我喜欢画画", "我喜欢读书", "我喜欢唱歌"], ans: 0, hint: "drawing 是画画（draw 的 ing）——喜欢画画。" },
    ] },
  "yy2.ls1": { icon: "👂", name: "听力大闯关", trail: "yy2t9",
    lesson: { tag: "底层逻辑 1", title: "听清了，再选",
      say: "这一关全是听力题！诀窍有三：<br>① <b>先听整句再抓词</b>——别听到第一个词就抢答；<br>② <b>数词听尾巴</b>——-teen 是十几、-ty 是整十；<br>③ <b>没听清点喇叭重听</b>——重听不扣分，听准最重要。",
      care: "小心：<b>听音题别偷看选项猜</b>——先闭眼听一遍，心里默念听到的词，再睁眼找它。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:12px'>👂 👂 👂</div><div style='text-align:center;margin-top:6px;font-size:16px'>先听 → 再想 → 后选</div><div class='figcap'>听力三步：听整句 · 抓关键词 · 再确认</div>" },
    quiz: [
      { gen: () => GEN.hear2w(W_FAM) }, { gen: () => GEN.hear2w(W_WEATH) }, { gen: () => GENP.hearPicP(SENT_PIC2) },
      { gen: () => GENP.num2w2() }, { gen: () => GEN.hear2w(W_SPORT) },
    ] },
});

/* ============================================================
   三年级：科目/星期/时间/职业 + 三单/There be + 餐食
   ============================================================ */
BOOKS.yy3 = { name: "三年级", ready: true, sub: "时间表达 · 三单 · There be · 职业梦想", trails: [] };
BOOKS.yy3.trails = [
  { key: "yy3t1", name: "📚 科目课表", color: "var(--blue)", note: "math、music——哪节是你的最爱", levels: ["yy3.sub1", "yy3.sub2"] },
  { key: "yy3t2", name: "📅 一周七天", color: "var(--green)", note: "Monday 到 Sunday——每天都是大写开头", levels: ["yy3.wk1", "yy3.wk2"] },
  { key: "yy3t3", name: "🕐 钟表小达人", color: "var(--blue)", note: "整点说 o'clock——It's seven o'clock", levels: ["yy3.tm1", "yy3.tm2"] },
  { key: "yy3t4", name: "👷 职业变变变", color: "var(--gold)", note: "teacher、doctor——长大想做什么", levels: ["yy3.job1", "yy3.job2"] },
  { key: "yy3t5", name: "🏃 三单现形记", color: "var(--pink)", note: "他/她/它后动词加 s——三单不用我", levels: ["yy3.s31", "yy3.s32"] },
  { key: "yy3t6", name: "🏠 There be 句型", color: "var(--pink)", note: "某地有某物——There is / There are", levels: ["yy3.tb1", "yy3.tb2"] },
  { key: "yy3t7", name: "🍽️ 餐桌英语", color: "var(--orange)", note: "三餐词 + What would you like?", levels: ["yy3.ml1", "yy3.ml2"] },
  { key: "yy3t8", name: "❓ 问答连珠", color: "var(--orange)", note: "特殊疑问句连着问——练到脱口而出", levels: ["yy3.qa1"] },
  { key: "yy3t9", name: "👂 听力雷达站", color: "var(--gold)", note: "句子级听力——听完整句再下手", levels: ["yy3.ls1"] },
  { key: "yy3tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: YEAR_NOTE, levels: ["yy3.boss"] },
];
Object.assign(LEVELS, {
  "yy3.sub1": { icon: "📚", name: "科目名字", trail: "yy3t1",
    lesson: { tag: "底层逻辑 1", title: "课表上的词",
      say: "科目词有伙「小尾巴家族」：Chinese（语文）、<b>math</b>（数学）、English（英语）、<b>music</b>（音乐）、art（美术）、<b>science</b>（科学）、PE（体育 = Physical Education 的缩写）。<br>一句表达偏爱：<b>My favourite subject is music.</b>（我最喜欢的科目是音乐）<br>问人：<b>What's your favourite subject?</b>",
      care: "小心：<b>科目词永远大写开头</b>——Chinese、English 是专有名词，连 chinese 小写都不行；math/science 小写。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🀄 🔢 🇬🇧 🎵</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🎨 🔬 🏃</div><div class='figcap'>Chinese · math · English · music · art · science · PE</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SUBJ) }, { gen: () => GEN.pic2w(W_SUBJ) }, { gen: () => GEN.hear2w(W_SUBJ) },
      { q: "PE 是哪两个词的缩写？", type: "choice", opts: ["Physical Education", "Popular English", "Play Every day"], ans: 0, hint: "PE = Physical Education「身体教育」——体育课的全名。" },
    ] },
  "yy3.sub2": { icon: "🗓️", name: "我的课表", trail: "yy3t1",
    lesson: { tag: "底层逻辑 2", title: "今天有什么课",
      say: "说课表：<b>We have music on Monday.（我们周一有音乐课）</b>——科目 + on + 星期。<br>问课：<b>What do you have on Mondays?</b>——注意 Mondays 加 s 表示「每周一都」。<br>喜欢哪节：<b>I like science best.</b>（我最喜欢科学课）",
      care: "小心：<b>on Monday 是「这个周一」，on Mondays 是「每逢周一」</b>——说课表习惯用复数 Mondays。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📅 We have art on Tuesday.<br>❓ What do you have on Wednesdays?<br>⭐ I like science best.</div><div class='figcap'>科目 + on + 星期——课表开口就说</div>" },
    quiz: [
      { gen: () => GENP.catPickP(CATS2) }, { gen: () => GEN.w2cn(W_SUBJ) }, { gen: () => GEN.w2cn(W_WEEK) },
      { q: "“We have art on Fridays.” 意思是？", type: "choice", opts: ["我们每周五有美术课", "我们周五画画", "周五放假"], ans: 0, hint: "科目 + on + 星期 = 那天的课表——art 美术课在周五。" },
    ] },
  "yy3.wk1": { icon: "📅", name: "星期一到星期日", trail: "yy3t2",
    lesson: { tag: "底层逻辑 1", title: "七天的词全是「大写开头」",
      say: "一周七词，全部大写开头：<b>Monday、Tuesday、Wednesday、Thursday、Friday、Saturday、Sunday</b>。<br>为什么大写？英文里<b>专有名词</b>（独一无二的名字）首字母大写——星期、月份、语言、国家都是。<br>好记法：词尾都是 <b>-day</b>——Monday 就是「Moon 日」（月亮日）、Sunday「Sun 日」（太阳日）！",
      care: "小心：<b>Wednesday 的 d 不发音</b>——读「WENZ-day」；Thursday 的 th 咬舌。别被拼写吓住。",
      fig: "<div style='font-size:18px;text-align:center;line-height:1.9'>🌙 Monday · ⚔️ Tuesday · 🜚 Wednesday<br>⚡ Thursday · 🏛️ Friday · 🪐 Saturday · ☀️ Sunday</div><div class='figcap'>词尾 -day 排排站——源自北欧诸神与日月：Sun-day、Moon-day</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_WEEK) }, { gen: () => GEN.cn2w(W_WEEK) }, { gen: () => GEN.hear2w(W_WEEK) },
      { q: "为什么 Monday、Sunday 要大写？", type: "choice", opts: ["专有名词首字母大写", "星期比较重要", "日历印刷习惯"], ans: 0, hint: "英文规则：专有名词（星期/月份/语言）首字母大写。" },
    ] },
  "yy3.wk2": { icon: "🎉", name: "快乐周末", trail: "yy3t2",
    lesson: { tag: "底层逻辑 2", title: "on + 星期几",
      say: "星期前用 <b>on</b>：on Monday（在周一）、on Saturday（在周六）。<br>周末一大块：<b>at the weekend / on the weekend</b>（在周末）。<br>问计划：<b>What do you do on Saturdays? — I play football.</b>——加 s 的 Saturdays 表「每逢周六」。<br>快乐的一天：<b>I love Saturdays!</b>",
      care: "小心：<b>「在星期几」用 on 不是 in</b>——in Monday ❌；in 只给月份和年份（in May、in 2026）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📌 on Monday / on Friday<br>🗓️ in May / in 2026<br>🎪 at the weekend</div><div class='figcap'>时间介词三兄弟：on + 日 · in + 月年 · at + 时刻</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["We play football ___ Saturday.", "on", "📅", ["on", "in", "at"], "星期几前面用 on——on Saturday。"]]) },
      { gen: () => GEN.w2cn(W_WEEK) }, { gen: () => GENP.hearPicP(SENT_PIC2) },
      { q: "选对介词：「在五月」", type: "choice", opts: ["in May", "on May", "at May"], ans: 0, hint: "月份用 in——in May；星期几才用 on。" },
    ] },
  "yy3.tm1": { icon: "🕐", name: "整点表达", trail: "yy3t3",
    lesson: { tag: "底层逻辑 1", title: "o'clock 整点报时",
      say: "整点说：<b>It's seven o'clock.（七点整）</b>——o'clock 是 of the clock 的缩写，「钟表的（整点）」。<br>问时间：<b>What time is it? — It's eight o'clock.</b><br>半点特殊：<b>It's seven thirty.（七点半）</b>或 It's half past seven。<br>到点做某事：<b>It's time to go to school.（到上学时间了）</b>",
      care: "小心：<b>o'clock 只给整点用</b>——七点半说 seven thirty，不说 seven thirty o'clock ❌。",
      fig: "<div style='font-size:30px;text-align:center;letter-spacing:12px'>🕐 🕒 🕕 🕘</div><div style='font-size:20px;text-align:center;margin-top:6px'>It's one / three / six / nine o'clock.</div><div class='figcap'>What time is it? — It's … o'clock.</div>" },
    quiz: [
      { gen: () => GENP.timeO() }, { gen: () => GENP.timeO() }, { gen: () => GENP.timeO() },
      { q: "“It's nine o'clock.” 意思是？", type: "choice", opts: ["九点整", "九点半", "九小时"], ans: 0, hint: "o'clock = 整点——九点整。" },
    ] },
  "yy3.tm2": { icon: "⏰", name: "几点做什么", trail: "yy3t3",
    lesson: { tag: "底层逻辑 2", title: "at + 时刻 = 在几点",
      say: "时刻前用 <b>at</b>：<b>I get up at six o'clock.</b>（我六点起床）<br>一日作息链：<b>get up（起床）→ have breakfast（早饭）→ go to school → have lunch（午饭）→ go home → have dinner（晚饭）→ go to bed（睡觉）</b>。<br>连着说：<b>I have dinner at seven. Then I read books.</b>——then 是「然后」。",
      care: "小心：<b>三餐搭配 have</b>——have breakfast/lunch/dinner「吃早/午/晚餐」，不用 eat 更地道；前面有形容词才加冠词（have a big dinner）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🛏️ get up — at six<br>🥣 have breakfast — at seven<br>🎒 go to school — at eight<br>🛌 go to bed — at nine</div><div class='figcap'>at + 时刻 + 动作——作息表开口说</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_ACT) }, { gen: () => GENP.sentFillP([["I go to bed ___ nine o'clock.", "at", "🛌", ["at", "on", "in"], "时刻前面用 at——at nine o'clock。"]]) },
      { gen: () => GEN.hear2w(W_ACT) },
      { q: "“吃晚饭”怎么说？", type: "choice", opts: ["have dinner", "eat the dinner", "drink dinner"], ans: 0, hint: "三餐固定用 have——have breakfast / lunch / dinner。" },
    ] },
  "yy3.job1": { icon: "👷", name: "职业名词", trail: "yy3t4",
    lesson: { tag: "底层逻辑 1", title: "职业词的「小尾巴」",
      say: "职业词很多带 <b>-er / -or</b> 小尾巴，意思是「做…的人」：<b>teach</b>（教）→ <b>teacher</b>（教师）、<b>work</b>（工作）→ <b>worker</b>（工人）、<b>drive</b>（驾驶）→ <b>driver</b>（司机）、<b>sing</b> → <b>singer</b>（歌手）。<br>也有一批「自带名字」：doctor（医生）、nurse（护士）、cook（厨师）、police officer（警察）、farmer（农民）。<br>问理想：<b>What do you want to be? — I want to be a pilot!</b>",
      care: "小心：<b>cook 是「厨师」不是「锅」</b>——cook 做动词是「做饭」，做名词是厨师；做饭的锅是 pan/pot。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>👩‍🏫 👨‍⚕️ 👮 👨‍🌾</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>👨‍🍳 🎤 🚗 👩‍✈️</div><div class='figcap'>teacher · doctor · police officer · farmer · cook · singer · driver · pilot</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_JOB) }, { gen: () => GEN.pic2w(W_JOB) }, { gen: () => GEN.hear2w(W_JOB) },
      { q: "driver 是怎么构成的？", type: "choice", opts: ["drive（驾驶）+ er", "drive + or", "单独的词"], ans: 0, hint: "动词 + er = 「做这事的人」——drive → driver。" },
    ] },
  "yy3.job2": { icon: "🌟", name: "我的梦想", trail: "yy3t4",
    lesson: { tag: "底层逻辑 2", title: "I want to be…",
      say: "说梦想固定句：<b>I want to be a doctor.</b>（我想成为医生）——want to be + 职业。<br>注意冠词：<b>be a teacher、be an engineer</b>——元音开头的职业用 an（an engineer 工程师）。<br>加原因：<b>Because I like science.</b>（因为我喜欢科学）——because 是「因为」。<br>家庭职业问答：<b>What does your father do? — He's a worker.</b>",
      care: "小心：<b>问职业用 does 不是 do</b>——第三人称单数（your father = 他）助动词用 does：What does he do?",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>💭 I want to be a pilot.<br>✈️ an engineer（元音用 an）<br>❓ What does your mother do? → She's a nurse.</div><div class='figcap'>want to be + a/an + 职业——梦想脱口而出</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["I want to be an ___.", "engineer", "🚄", ["engineer", "nurse", "cook"], "engineer 元音开头用 an——an engineer。"]]) },
      { gen: () => GEN.w2cn(W_JOB) }, { gen: () => GENP.replyP(DIALOG2) },
      { q: "“What does she do?” 在问什么？", type: "choice", opts: ["她的职业", "她在做什么动作", "她怎么样"], ans: 0, hint: "What does sb. do? 是问职业的固定句型——「她是做什么工作的？」" },
    ] },
  "yy3.s31": { icon: "🏃", name: "三单初见", trail: "yy3t5",
    lesson: { tag: "底层逻辑 1", title: "他/她/它，动词加 s",
      say: "英文有个「三单规则」：主语是<b>第三人称单数</b>（he、she、it 或单个人名）时，一般现在时的动词<b>要加 s</b>：<br>我说 I like cats. / 你说 You like cats. / <b>他说 He likes cats.</b><br>Sarah works hard.（Sarah 努力工作）<br>口诀：「<b>我你复数不变形，他她它后 s 加身</b>」。",
      care: "小心：<b>三单跟主语走，不跟说话人走</b>——「我喜欢」是 I like（不加 s），「他喜欢」是 He likes（加 s），哪怕都是喜欢。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🙂 I like / You like / We like / They like<br>➕s He likes / She likes / It likes<br>🐱 The cat likes fish.</div><div class='figcap'>三单 = 第三人称 + 单数——动词长出 s 尾巴</div>" },
    quiz: [
      { gen: () => GENP.threeS() }, { gen: () => GENP.threeS() }, { gen: () => GENP.threeS() },
      { q: "“My mother ___ TV every day.” 填？", type: "choice", opts: ["watches", "watch", "watching"], ans: 0, hint: "my mother = she = 三单——动词加 s；watch 以 ch 结尾加 es 变 watches。" },
    ] },
  "yy3.s32": { icon: "🔍", name: "三单变体", trail: "yy3t5",
    lesson: { tag: "底层逻辑 2", title: "es 与 ies：三单的两条支线",
      say: "三单加 s 也讲究：<br>① 咝咝结尾（s/x/ch/sh/o）加 <b>-es</b>：watch→watch<b>es</b>、go→go<b>es</b>、do→do<b>es</b>；<br>② 辅音 + y 结尾，变 y 为 <b>-ies</b>：study→stud<b>ies</b>、fly→fl<b>ies</b>；<br>③ 特殊两位：have→<b>has</b>、be→<b>is</b>——完全变脸要单独记。",
      care: "小心：<b>has 不是 haves</b>——have 的三单直接变 has，一个字母都不多加；这是最高频考点。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>⌚ watch → watch<b>es</b>　🚶 go → go<b>es</b><br>📖 study → stud<b>ies</b>（y 变 i！）<br>🎁 have → <b>has</b> ⭐</div><div class='figcap'>三单三分支：+s · +es · y→ies，还有变脸 has/is</div>" },
    quiz: [
      { gen: () => GENP.threeS() }, { gen: () => GENP.threeS() }, { gen: () => GENP.threeS() },
      { q: "He ___ two brothers. 填？", type: "choice", opts: ["has", "haves", "have"], ans: 0, hint: "have 的三单是变脸版 has——He has two brothers." },
    ] },
  "yy3.tb1": { icon: "🏠", name: "There is 有一个", trail: "yy3t6",
    lesson: { tag: "底层逻辑 1", title: "There be = 某地有某物",
      say: "说「哪里有什么」用 There be：<br><b>There is a sofa in the room.</b>（房间里有一个沙发）——单数用 is；<br><b>There are two chairs.</b>（有两把椅子）——复数用 are。<br>秘诀：<b>看紧跟后面的名词</b>——a/an 后面接 is，两件以上接 are，中间隔多远都不管。",
      care: "小心：<b>There be 不等于 have</b>——There is a book on the desk（桌上「存在」一本书，位置）；I have a book（我「拥有」一本书，归属）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🏠 There is <b>a</b> lamp.（单数 → is）<br>🏠 There are <b>two</b> lamps.（复数 → are）<br>❓ What's in the room? → There is a sofa.</div><div class='figcap'>There be 看第一个名词：单 is 复 are</div>" },
    quiz: [
      { gen: () => GENP.thereBe() }, { gen: () => GENP.thereBe() }, { gen: () => GENP.thereBe() },
      { q: "There ___ a big tree in the park. 填？", type: "choice", opts: ["is", "are", "have"], ans: 0, hint: "a big tree 单数——There is；「某地有某物」用 There be 不用 have。" },
    ] },
  "yy3.tb2": { icon: "🔢", name: "There be 排队", trail: "yy3t6",
    lesson: { tag: "底层逻辑 2", title: "就近原则：be 动词跟最近的",
      say: "两个东西并列时：<b>There is a bed and two desks.</b>（一张床和两张桌子）<br>奇怪吗？two desks 是复数为什么用 is？——这叫<b>就近原则</b>：be 动词跟<b>紧挨着它的第一个名词</b>走，a bed 单数就 is。<br>反着来：<b>There are two desks and a bed.</b>——第一个是复数就用 are。<br>数数量说句型：<b>How many chairs are there? — There are four.</b>",
      care: "小心：<b>How many 后面的名词要复数</b>——How many books（不能 book）；How many + 复数 + are there。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🛏️ There is <b>a bed</b> and two desks.<br>🪑 There are <b>two desks</b> and a bed.<br>❓ How many chairs are there? → Four.</div><div class='figcap'>就近原则——be 动词只看第一个名词</div>" },
    quiz: [
      { gen: () => GENP.thereBe() }, { gen: () => GENP.thereBe() },
      { q: "There ___ two pens on the desk. 填？", type: "choice", opts: ["are", "is", "has"], ans: 0, hint: "two pens 复数（紧挨 be 的第一个名词）——There are." },
      { gen: () => GENP.plur() },
    ] },
  "yy3.ml1": { icon: "🍽️", name: "三餐与食物", trail: "yy3t7",
    lesson: { tag: "底层逻辑 1", title: "一日三餐的词",
      say: "三餐词：<b>breakfast</b>（早餐 = break「打断」+ fast「禁食」——打断一夜的禁食！）、<b>lunch</b>（午餐）、<b>dinner</b>（晚餐）。<br>常见食物：rice（米饭）、noodles（面条，永远复数！）、bread（面包）、milk（牛奶）、egg（鸡蛋）、fish（鱼）、chicken（鸡肉）、soup（汤）。<br>问想吃什么：<b>What would you like? — I'd like some noodles.</b>",
      care: "小心：<b>noodles 永远带 s</b>——面条是一根一根的，英文当复数；rice/soup 不可数，不加 s 也不加 a。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🌅 🌞 🌙</div><div style='font-size:20px;text-align:center;margin-top:4px'>breakfast · lunch · dinner</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🍚 🍜 🍞 🥛 🥚 🐟</div><div class='figcap'>breakfast＝「打断禁食」——三餐与常见食物词</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_MEAL) }, { gen: () => GEN.pic2w(W_MEAL) }, { gen: () => GEN.hear2w(W_MEAL) },
      { q: "breakfast 的字面意思是？", type: "choice", opts: ["打断禁食（开吃第一餐）", "早上快吃", "面包加快速"], ans: 0, hint: "break（打断）+ fast（禁食）——一夜没吃，早餐「破戒」。" },
    ] },
  "yy3.ml2": { icon: "🥢", name: "点餐对话", trail: "yy3t7",
    lesson: { tag: "底层逻辑 2", title: "What would you like?",
      say: "点餐礼貌句：<b>What would you like?（你想要点什么？）</b><br>回答：<b>I'd like some rice, please.</b>——I'd = I would，「我想要」；please 礼貌收尾。<br>想要的语气比 want 温和——would like = 想要（客气版）。<br>再来一句服务用语：<b>Anything else?（还要别的吗？）— No, thanks.</b>",
      care: "小心：<b>some 后可数名词要复数</b>——some eggs ✓、some egg ❌（egg 单数时不加 some）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❓ What would you like?<br>🍚 I'd like some rice, please.<br>➕ Anything else? → No, thanks!</div><div class='figcap'>would like = 客气的「想要」——点餐三句搞定</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["I'd like some ___, please.", "eggs", "🥚", ["eggs", "egg", "milks"], "some 后可数名词要复数——some eggs。"]]) },
      { gen: () => GEN.w2cn(W_MEAL) }, { gen: () => GENP.replyP(DIALOG2) },
      { q: "“I'd like….” 中 I'd 是什么的缩写？", type: "choice", opts: ["I would", "I had", "I do"], ans: 0, hint: "I'd like = I would like，客气的「我想要」。" },
    ] },
  "yy3.qa1": { icon: "❓", name: "问答连珠炮", trail: "yy3t8",
    lesson: { tag: "底层逻辑 1", title: "特殊疑问词家族",
      say: "特殊疑问词五虎将：<br><b>What</b>（什么）What's this? · <b>Who</b>（谁）Who's he? · <b>Where</b>（哪里）Where is the cat? · <b>When/What time</b>（何时）When do you get up? · <b>How</b>（怎样）How do you go to school?<br>回答都不能用 Yes/No——问什么答什么，句子才有来有回。",
      care: "小心：<b>What time 和 When 都问时间</b>——整点时刻用 What time（What time is it?），大概日期用 When（When is your birthday?）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❓What 什么 · Who 谁 · Where 哪里<br>⏰When/What time 何时 · How 怎样</div><div class='figcap'>五虎将开路——特殊疑问句不用 Yes/No 回答</div>" },
    quiz: [
      { gen: () => GENP.qWord() }, { gen: () => GENP.qWord() }, { gen: () => GENP.replyP(DIALOG2) }, { gen: () => GENP.replyP(DIALOG2) },
    ] },
  "yy3.ls1": { icon: "📡", name: "听力雷达站", trail: "yy3t9",
    lesson: { tag: "底层逻辑 1", title: "听句子，抓骨架",
      say: "句子听力进阶：抓「<b>疑问词 + 主语 + 动词</b>」骨架。<br>听到 What time → 准备听数字；听到 Where → 准备听地点；听到 What would you like → 准备听食物。<br>数字依旧小心 <b>-teen / -ty</b>：fifteen（15）重音在后，fifty（50）重音在前。<br>长句先听<b>最后一词</b>——选项差异常在句尾。",
      care: "小心：<b>别被相似音骗了</b>——thirty（30）和 thirteen（13）只差重音；听不清就重听，别赌。",
      fig: "<div style='font-size:30px;text-align:center;letter-spacing:12px'>📡 🎧 👂</div><div style='text-align:center;margin-top:6px;font-size:16px'>疑问词 → 预测方向 → 抓关键词</div><div class='figcap'>听骨架不逐词——方向对了答案就准</div>" },
    quiz: [
      { gen: () => GENP.hearPicP(SENT_PIC2) }, { gen: () => GENP.replyP(DIALOG2) }, { gen: () => GEN.hear2w(W_JOB) },
      { gen: () => GENP.timeO() }, { gen: () => GEN.hear2w(W_WEEK) },
    ] },
});

/* ============================================================
   四年级：场所/交通/进行时/爱好/问路 + 动物食物扩充
   ============================================================ */
const SENT_PIC3 = [
  ["I often go to the library.", ["📚","🏥","🎬"], 0],
  ["She is dancing now.", ["💃","🎤","🛌"], 0],
  ["We are playing chess.", ["♟️","⚽","📖"], 0],
  ["Turn left at the hospital.", ["⬅️","➡️","🚌"], 0],
  ["He goes to work by subway.", ["🚇","🚲","✈️"], 0],
  ["My hobby is reading.", ["📖","🏃","🎨"], 0],
  ["The penguin can't fly.", ["🐧","🦅","🐝"], 0],
  ["I'd like some beef noodles.", ["🍜","🍦","🥗"], 0],
];
const DIALOG3 = [
  ["Where is the museum?", "Go straight and turn right.", ["It's ten o'clock.", "By bike."]],
  ["How do you go to school?", "On foot.", ["At seven.", "It's sunny."]],
  ["What are they doing?", "They're playing football.", ["They played yesterday.", "They will play tomorrow."]],
  ["What's your hobby?", "I like drawing.", ["I drew a cat.", "Red, please."]],
  ["Excuse me, where's the bus stop?", "It's next to the park.", ["You're welcome.", "It's Monday."]],
  ["How often do you swim?", "Twice a week.", ["Two hours.", "At six."]],
];
const CATS3 = [
  ["场所", W_PLACE, W_JOB], ["交通方式", W_WAY, W_PLACE], ["爱好", W_HOBBY, W_ACT],
  ["动物", W_ANIMAL2, W_FOOD2], ["食物", W_FOOD2, W_ANIMAL2], ["日常活动", W_ACT, W_HOBBY],
];
BOOKS.yy4 = { name: "四年级", ready: true, sub: "进行时 · 问路指路 · 频度表达 · 动植物", trails: [] };
BOOKS.yy4.trails = [
  { key: "yy4t1", name: "🏛️ 城市地标", color: "var(--blue)", note: "museum、hospital——城市处处是单词", levels: ["yy4.pl1", "yy4.pl2"] },
  { key: "yy4t2", name: "🚌 出行方式", color: "var(--green)", note: "by bus / on foot——说清怎么去", levels: ["yy4.tr1", "yy4.tr2"] },
  { key: "yy4t3", name: "🎬 正在进行时", color: "var(--pink)", note: "be + 动词ing——正在做的动作", levels: ["yy4.pp1", "yy4.pp2"] },
  { key: "yy4t4", name: "🎨 我的爱好", color: "var(--blue)", note: "My hobby is…——爱好是坚持做的事", levels: ["yy4.hb1", "yy4.hb2"] },
  { key: "yy4t5", name: "🗺️ 问路小向导", color: "var(--gold)", note: "Go straight. Turn left.——出门不迷路", levels: ["yy4.rd1", "yy4.rd2"] },
  { key: "yy4t6", name: "🐧 动物探秘", color: "var(--green)", note: "penguin、giraffe——动物本领大不同", levels: ["yy4.an1", "yy4.an2"] },
  { key: "yy4t7", name: "🍜 美食地图", color: "var(--orange)", note: "beef、dumplings——中国美食说英语", levels: ["yy4.fd1", "yy4.fd2"] },
  { key: "yy4t8", name: "📊 频度副词", color: "var(--pink)", note: "always、often、never——做得多频繁", levels: ["yy4.fq1"] },
  { key: "yy4t9", name: "👂 听力进阶营", color: "var(--gold)", note: "长句听力——抓动作和地点", levels: ["yy4.ls1"] },
  { key: "yy4tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: YEAR_NOTE, levels: ["yy4.boss"] },
];
Object.assign(LEVELS, {
  "yy4.pl1": { icon: "🏛️", name: "公共场所", trail: "yy4t1",
    lesson: { tag: "底层逻辑 1", title: "城市里的词",
      say: "公共场所词：library（图书馆，liber「书」+ ary「收藏处」）、hospital（医院）、museum（博物馆）、cinema（电影院）、park（公园）、restaurant（餐厅）、supermarket（超市）、bank（银行）。<br>去某处说 <b>go to the + 场所</b>：go to the library。<br>在哪里：<b>Where's the museum? — It's next to the park.</b>",
      care: "小心：<b>go to school 不加 the</b>——school 在这里当「上学」这件事（功能），不是那栋楼；go to the school 才是「去那栋楼（办别的事）」。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>📚 🏥 🏛️ 🎬</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🌳 🍽️ 🛒 🏦</div><div class='figcap'>library · hospital · museum · cinema · park · restaurant · supermarket · bank</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_PLACE) }, { gen: () => GEN.pic2w(W_PLACE) }, { gen: () => GEN.hear2w(W_PLACE) },
      { q: "library 的构词？", type: "choice", opts: ["liber（书）+ ary（收藏处）", "liberty 的变形", "lime + brary"], ans: 0, hint: "library 收藏 liber（拉丁语「书」）——书之馆。" },
    ] },
  "yy4.pl2": { icon: "📍", name: "方位大搜索", trail: "yy4t1",
    lesson: { tag: "底层逻辑 2", title: "next to / between / across",
      say: "街区间方位三剑客：<br><b>next to</b>（紧挨着）The bank is next to the hospital.<br><b>between</b>（在…之间）The park is <b>between</b> the school <b>and</b> the bank——between A and B 成对用。<br><b>across from</b>（在…对面）The cinema is across from the park.<br>加上熟悉的 on/in/under，城市地图全靠它们。",
      care: "小心：<b>between 必须带 and</b>——between the school and the bank；between A or B ❌。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🏥⬜🏦 next to（紧挨）<br>🏫⬜🌳⬜🏦 between … and …<br>🌳⬆️🎬 across from（对面）</div><div class='figcap'>街区方位：next to · between…and · across from</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["The park is ___ the school and the bank.", "between", "🌳", ["between", "next to", "on"], "在两者之间 = between A and B。"]]) },
      { gen: () => GEN.w2cn(W_PLACE) }, { gen: () => GEN.hear2w(W_PLACE) },
      { q: "“The cinema is across from the park.” 意思是？", type: "choice", opts: ["电影院在公园对面", "电影院在公园里", "电影院挨着公园"], ans: 0, hint: "across from = 在…对面——隔着一条街正对着。" },
    ] },
  "yy4.tr1": { icon: "🚌", name: "交通方式", trail: "yy4t2",
    lesson: { tag: "底层逻辑 1", title: "by + 交通工具",
      say: "怎么去某地：<b>by + 交通工具</b>——by bus（公交）、by subway（地铁）、by bike（自行车）、by plane（飞机）、by train（火车）、by car（小汽车）。<br>唯一的例外：<b>走路不说 by foot</b>，说 <b>on foot</b>——脚是「工具」吗？英文觉得不是，是「用脚」！<br>问法：<b>How do you go to school? — By bus. / On foot.</b>",
      care: "小心：<b>by 后面的交通工具是「裸名词」</b>——by bus ✓，by a bus ❌ by the bus ❌；但单独说交通工具时才加冠词：take a bus。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🚌 🚇 🚲 ✈️</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🚄 🚗 🚶</div><div class='figcap'>by bus/subway/bike/plane/train/car——步行特殊记 on foot</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_WAY) }, { gen: () => GEN.pic2w(W_WAY) }, { gen: () => GEN.hear2w(W_WAY) },
      { q: "「步行」怎么说？", type: "choice", opts: ["on foot", "by foot", "with foot"], ans: 0, hint: "步行是唯一例外——on foot；其余交通方式都用 by。" },
    ] },
  "yy4.tr2": { icon: "🚦", name: "出行小规划", trail: "yy4t2",
    lesson: { tag: "底层逻辑 2", title: "take + a + 交通工具",
      say: "另一种说法：<b>take + a/the + 交通工具</b>——take a bus（坐公交）、take the subway（坐地铁）。<br>对比记忆：<b>by bus</b>（介词短语，放句尾）vs <b>take a bus</b>（动词短语，做谓语）：<br>I go to school <b>by bus</b>. = I <b>take a bus</b> to school.<br>远途说 fly：<b>We fly to Beijing.</b>（我们飞去北京）",
      care: "小心：<b>take 版要加冠词</b>——take a bus ✓、take bus ❌；正好跟 by 版相反（by 裸、take 带 a）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🚌 I go by bus.（介词版·句尾）<br>🚌 I take a bus.（动词版·谓语）<br>✈️ We fly to Beijing.</div><div class='figcap'>by 裸名词 · take 带冠词——同一件事两种说法</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["I ___ the subway to school.", "take", "🚇", ["take", "by", "on"], "take + 冠词 + 交通工具做谓语——take the subway。"]]) },
      { gen: () => GEN.w2cn(W_WAY) }, { gen: () => GENP.hearPicP(SENT_PIC3) },
      { q: "选对表达：「我坐公交去上班」", type: "choice", opts: ["I go to work by bus.", "I go to work by a bus.", "I take bus to work."], ans: 0, hint: "by + 裸名词放句尾——by bus；take 版才加 a。" },
    ] },
  "yy4.pp1": { icon: "🎬", name: "正在进行时", trail: "yy4t3",
    lesson: { tag: "底层逻辑 1", title: "be + 动词ing = 正在做",
      say: "说「此刻正在做」：<b>be + 动词ing</b>：<br><b>I am reading.</b>（我正在读书）· <b>She is dancing.</b>（她正在跳舞）· <b>They are playing football.</b>（他们正在踢球）<br>三件套：am / is / are 看主语（我 am、他她它 is、你我们复数 are）+ 动词变 ing。<br>标志词：<b>now、Look!、Listen!</b>——看到它们就上 ing！",
      care: "小心：<b>be 动词不能丢</b>——She dancing ❌；进行时的「进行」全靠 be 动词扛着，少了它句子就塌。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📖 I am reading.<br>💃 She is dancing.<br>⚽ They are playing.<br>👀 Look! / now / Listen! → 上 ing</div><div class='figcap'>进行时 = be + ing——「此刻」的照相机</div>" },
    quiz: [
      { gen: () => GENP.presProg() }, { gen: () => GENP.presProg() }, { gen: () => GENP.presProg() },
      { q: "Look! The birds ___ in the sky. 填？", type: "choice", opts: ["are flying", "fly", "flies"], ans: 0, hint: "Look! 是进行时信号灯——be + flying，主语 birds 复数用 are。" },
    ] },
  "yy4.pp2": { icon: "✂️", name: "ing 变形记", trail: "yy4t3",
    lesson: { tag: "底层逻辑 2", title: "双写与去 e",
      say: "动词变 ing 三条路：<br>① 直接加：read→reading、sing→singing；<br>② 去尾 e 再加：dance→<b>danc</b>ing、write→<b>writ</b>ing（e 和 ing 挤不下）；<br>③ 重读闭音节双写尾字母：<b>run→runn</b>ing、<b>swim→swimm</b>ing、<b>sit→sitt</b>ing。<br>判断口诀：「有 e 去 e，短促重读双写尾」。",
      care: "小心：<b>open 不双写</b>——open→opening（重音在前 o-pen）；只有「短元音 + 重读」才双写：run、swim、sit、begin（重音在后 gin → beginning）。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📖 read → reading（直接加）<br>💃 dance → danc<b>ing</b>（去 e）<br>🏃 run → runn<b>ing</b>（双写！）<br>🚪 open → open<b>ing</b>（重音前不双写）</div><div class='figcap'>ing 变形三分支——双写只给「重读短音」</div>" },
    quiz: [
      { gen: () => GENP.presProg() }, { gen: () => GENP.presProg() },
      { q: "swim 的 ing 形式是？", type: "choice", opts: ["swimming", "swiming", "swimying"], ans: 0, hint: "swim 是「短元音 i + 重读」——双写 m：swimming。" },
      { q: "write 的 ing 形式是？", type: "choice", opts: ["writing", "writting", "writeing"], ans: 0, hint: "不双写！write 尾部有 e——去 e 加 ing：writing。" },
    ] },
  "yy4.hb1": { icon: "🎨", name: "爱好词", trail: "yy4t4",
    lesson: { tag: "底层逻辑 1", title: "hobby 是「坚持做的事」",
      say: "hobby 词源是 hobbyhorse（木马）——孩子骑着玩的马，引申为「玩着开心的事」。<br>爱好词全是 <b>ing 名词</b>：drawing（画画）、singing（唱歌）、dancing（跳舞）、reading（读书）、fishing（钓鱼）、cooking（做饭）、chess（下棋，唯一不带 ing）。<br>句型：<b>My hobby is drawing.</b> / <b>I like drawing.</b>",
      care: "小心：<b>说爱好用 ing 不用动词原形</b>——My hobby is draw ❌；爱好是「这件事」，动词要变 ing 名词。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🎨 🎤 💃 📖</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🎣 🍳 ♟️</div><div class='figcap'>drawing · singing · dancing · reading · fishing · cooking · chess</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_HOBBY) }, { gen: () => GEN.pic2w(W_HOBBY) }, { gen: () => GEN.hear2w(W_HOBBY) },
      { q: "为什么爱好词都用 ing？", type: "choice", opts: ["ing 让动词变「这件事」", "ing 表示正在做", "习惯写法而已"], ans: 0, hint: "爱好是「做这件事」，ing 把动词变成名词——hobby is drawing（画画这件事）。" },
    ] },
  "yy4.hb2": { icon: "📅", name: "爱好坚持记", trail: "yy4t4",
    lesson: { tag: "底层逻辑 2", title: "How often do you…?",
      say: "问频率：<b>How often do you swim?（你多久游一次泳？）</b><br>回答三档：<b>every day</b>（每天）、<b>twice a week</b>（每周两次）、<b>once a month</b>（每月一次）——once = 一次、twice = 两次，三次以上用 times（three times）。<br>为什么坚持：<b>Because it's fun!</b>（因为好玩）<br>晒成果：<b>I can draw pandas now!</b>（我现在会画熊猫啦）",
      care: "小心：<b>once/twice 不说 one time/two times</b>——一两次有专属词，三次起才用 N times。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❓ How often do you read?<br>📅 Every day. / 🗓️ Twice a week.<br>🐼 I can draw pandas now!</div><div class='figcap'>once 一次 · twice 两次 · three times 三次起</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["I go swimming ___ a week.", "twice", "🏊", ["twice", "second", "two"], "每周两次 = twice a week——一两次有专属词。"]]) },
      { gen: () => GEN.w2cn(W_HOBBY) }, { gen: () => GENP.hearPicP(SENT_PIC3) },
      { q: "“three times a day” 意思是？", type: "choice", opts: ["每天三次", "每天第三天", "一天三小时"], ans: 0, hint: "三次及以上用 times——three times a day 每天三次。" },
    ] },
  "yy4.rd1": { icon: "🗺️", name: "问路金句", trail: "yy4t5",
    lesson: { tag: "底层逻辑 1", title: "问路的礼貌开场",
      say: "问路固定开场：<b>Excuse me, where's the hospital?</b>（打扰一下，医院在哪？）——Excuse me 是礼貌敲门砖。<br>指路金句：<b>Go straight.（直走）Turn left at the bank.（在银行左转）Turn right.（右转）</b><br>到达确认：<b>Is it far? — No, it's near.（远吗？不，很近）</b><br>礼貌收尾：<b>Thank you! — You're welcome.</b>",
      care: "小心：<b>问路先说 Excuse me</b>——直接问 Where is…? 在英文里显得粗鲁；礼貌用语是英语考试听力常客。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🙋 Excuse me, where's the park?<br>⬆️ Go straight.<br>⬅️ Turn left at the bank.<br>🙏 Thanks! → You're welcome.</div><div class='figcap'>问路四步：礼貌开场 → 直走 → 转弯 → 道谢</div>" },
    quiz: [
      { gen: () => GENP.replyP(DIALOG3) }, { gen: () => GENP.hearPicP(SENT_PIC3) },
      { q: "问路人第一句该说？", type: "choice", opts: ["Excuse me.", "I'm sorry.", "Hello, sir!"], ans: 0, hint: "Excuse me 打扰一下——问路礼貌开场；sorry 是道歉不是打扰。" },
      { q: "“Turn right at the museum.” 意思是？", type: "choice", opts: ["在博物馆右转", "博物馆在右边", "右边的博物馆"], ans: 0, hint: "turn right 转右 + at 地点 = 在那个地方右转。" },
    ] },
  "yy4.rd2": { icon: "🧭", name: "指路实战", trail: "yy4t5",
    lesson: { tag: "底层逻辑 2", title: "把两三步连成路线",
      say: "复杂路线连着说：<b>Go straight for two minutes. Then turn left at the cinema. The museum is next to it.</b><br>三个连接词让路线顺滑：<b>then</b>（然后）、<b>until</b>（直到）、<b>you'll see</b>（你就会看到）。<br>确认理解：<b>Got it!（明白了）</b><br>迷路补救：<b>Sorry, I'm lost.（我迷路了）</b>",
      care: "小心：<b>left 和 right 别答反</b>——给外国人指路 imagine 你自己在走：turn left = 你到路口后向左转，不是面对面镜像。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⬆️ Go straight for two minutes.<br>➡️ Then turn right at the bank.<br>🏛️ You'll see the museum next to it.</div><div class='figcap'>then · until · you'll see——路线连词三件套</div>" },
    quiz: [
      { gen: () => GENP.replyP(DIALOG3) }, { gen: () => GENP.sentFillP([["Go straight and then turn ___.", "left", "⬅️", ["left", "night", "write"], "左转 turn left——别把 left 写成同音的 write。"]]) },
      { gen: () => GEN.w2cn(W_PLACE) },
      { q: "“I'm lost.” 意思是？", type: "choice", opts: ["我迷路了", "我输了", "我迟到了"], ans: 0, hint: "lost = 迷路的——I'm lost 我迷路了（问路必备）。" },
    ] },
  "yy4.an1": { icon: "🐧", name: "动物新朋友", trail: "yy4t6",
    lesson: { tag: "底层逻辑 1", title: "动物的本领档案",
      say: "动物词配本领记：penguin（企鹅，会游泳不会飞）、giraffe（长颈鹿，脖子长）、kangaroo（袋鼠，会跳）、monkey（猴子，会爬树）、elephant（大象，鼻子长）、snake（蛇，没有腿）。<br>句型：<b>A penguin can swim, but it can't fly.</b>（企鹅会游泳但不会飞）——can/can't 说本领。<br>复数继续练：two giraffes、three kangaroos。",
      care: "小心：<b>it 指动物</b>——动物单数用 it 指代（It can swim），拟人化讲故事时才用 he/she。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🐧 🦒 🦘 🐒</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🐘 🐍</div><div class='figcap'>penguin · giraffe · kangaroo · monkey · elephant · snake——配本领记</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_ANIMAL2) }, { gen: () => GEN.pic2w(W_ANIMAL2) }, { gen: () => GEN.hear2w(W_ANIMAL2) },
      { q: "“A giraffe has a long neck.” 意思是？", type: "choice", opts: ["长颈鹿有长脖子", "长颈鹿很长", "长颈鹿像鹅"], ans: 0, hint: "neck 是脖子——has a long neck 有条长脖子。" },
    ] },
  "yy4.an2": { icon: "🦴", name: "动物吃什么", trail: "yy4t6",
    lesson: { tag: "底层逻辑 2", title: "eat / like / favourite 连用",
      say: "动物食性三句型：<br><b>Pandas eat bamboo.</b>（熊猫吃竹子）——三单 eats；<br><b>Monkeys like bananas.</b>（猴子喜欢香蕉）——复数主语 like 不加 s；<br><b>My favourite animal is the panda.</b>（我最喜欢的动物是熊猫）——favourite 又见面了。<br>食物词也上场：bamboo（竹子）、meat（肉）、grass（草）、fish（鱼）。",
      care: "小心：<b>主语复数动词就不加 s</b>——Pandas eat（熊猫们吃）vs A panda eats（一只熊猫吃）；s 跑到主语尾巴上，动词就清净了。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🐼 Pandas eat bamboo.（复数→eat）<br>🐨 A koala eats leaves.（三单→eats）<br>⭐ My favourite animal is the panda.</div><div class='figcap'>s 在谁尾巴上：主语带 s 动词不带，主语不带动词带</div>" },
    quiz: [
      { gen: () => GENP.threeS() }, { gen: () => GENP.threeS() }, { gen: () => GEN.w2cn(W_ANIMAL2) },
      { q: "“Elephants like ___.” 填？", type: "choice", opts: ["bananas", "banana", "bananas food"], ans: 0, hint: "泛指「喜欢香蕉这类东西」用复数 bananas——like + 复数名词。" },
    ] },
  "yy4.fd1": { icon: "🍜", name: "美食词", trail: "yy4t7",
    lesson: { tag: "底层逻辑 1", title: "中国美食英语说",
      say: "中国美食词：dumplings（饺子，永远复数！）、noodles（面条，复数）、rice（米饭，不可数）、beef（牛肉）、pork（猪肉）、tofu（豆腐——从中文借去的词！）、tea（茶——也是中文借的）。<br>点餐：<b>I'd like some beef noodles.</b>（我想吃牛肉面）<br>味道：<b>It's delicious!</b>（好吃！）",
      care: "小心：<b>不可数名词不加 s</b>——rice、beef、soup、milk、water 都「数不清」，没有复数；noodles/dumplings 却永远复数。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🥟 🍜 🍚 🥩</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🍲 🍵</div><div class='figcap'>dumplings · noodles · rice · beef · pork · tofu · tea（后两个是中文借词！）</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_FOOD2) }, { gen: () => GEN.pic2w(W_FOOD2) }, { gen: () => GEN.hear2w(W_FOOD2) },
      { q: "哪个词是从中文「借」进英文的？", type: "choice", opts: ["tofu", "bread", "cake"], ans: 0, hint: "tofu（豆腐）、tea（茶）都直接取自中文发音——文化出口的词。" },
    ] },
  "yy4.fd2": { icon: "🛒", name: "超市购物", trail: "yy4t7",
    lesson: { tag: "底层逻辑 2", title: "some 与可数不可数",
      say: "some 后接两条路：<br>可数复数：<b>some eggs</b>（一些鸡蛋）；<br>不可数名词：<b>some rice / some milk</b>（一些米饭/牛奶）——不加 s 也不加 a。<br>问数量分两家：<b>How many eggs?</b>（可数，数得出）vs <b>How much milk?</b>（不可数，论量）。<br>买单：<b>How much is it? — Twenty yuan.</b>",
      care: "小心：<b>How much 两用</b>——问不可数数量（How much water）和问价格（How much is it）；How many 只问可数。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🥚 How many eggs? → 数得出（复数）<br>🥛 How much milk? → 论量（不可数）<br>💰 How much is it? → 问价格</div><div class='figcap'>many 数个数 · much 论多少——两兄弟各管一摊</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["How much ___ do you want?", "rice", "🍚", ["rice", "rices", "eggs"], "rice 不可数——论量用 How much，不加 s。"]]) },
      { gen: () => GEN.w2cn(W_FOOD2) }, { gen: () => GENP.hearPicP(SENT_PIC3) },
      { q: "选对问句：「买多少个苹果？」", type: "choice", opts: ["How many apples?", "How much apples?", "How many apple?"], ans: 0, hint: "apples 可数——How many + 复数名词。" },
    ] },
  "yy4.fq1": { icon: "📊", name: "频度副词", trail: "yy4t8",
    lesson: { tag: "底层逻辑 1", title: "always 到 never 的光谱",
      say: "频度五级光谱（100% → 0%）：<br><b>always</b>（总是 100%）→ <b>usually</b>（通常 80%）→ <b>often</b>（经常 60%）→ <b>sometimes</b>（有时 30%）→ <b>never</b>（从不 0%）。<br>位置口诀：<b>放实义动词前</b>——I often read books.；<b>放 be 动词后</b>——He is always late.<br>问频率：<b>How often…?</b>（多久一次）",
      care: "小心：<b>never 本身是「否定」</b>——He never eats meat 他从不吃肉；再加 don't 就双重否定变肯定了，never 单独用即可。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>💯 always → 80% usually → 60% often<br>→ 30% sometimes → 0% never</div><div class='figcap'>频度光谱：动词前面站，be 后面藏</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["She ___ gets up at six.", "always", "🌅", ["always", "never", "sometimes"], "频度副词放实义动词前——She always gets up…"]]) },
      { gen: () => GENP.presProg() }, { gen: () => GEN.w2cn(W_ACT) },
      { q: "“I never eat candy.” 意思是？", type: "choice", opts: ["我从不吃糖", "我有时吃糖", "我总是吃糖"], ans: 0, hint: "never = 从不（频度 0%）——自带否定，不再加 don't。" },
    ] },
  "yy4.ls1": { icon: "🎯", name: "听力进阶营", trail: "yy4t9",
    lesson: { tag: "底层逻辑 1", title: "长句听两遍",
      say: "长句听力策略：<br>第一遍抓<b>主语和动作</b>（谁在干什么）；<br>第二遍抓<b>细节</b>（地点、方式、时间）。<br>预读选项找差异——三张图都是「人 + 动作」，差异就在动作词上：听到 dancing 选跳舞图，听到 sleeping 选睡觉图。<br>不慌：<b>每题都能重听一次。</b>",
      care: "小心：<b>别选「听到词」而不是「听到意思」</b>——听到 run 不一定是跑步图（可能是「去跑步的路上」）；整句听完再选。",
      fig: "<div style='font-size:30px;text-align:center;letter-spacing:12px'>🎧 1️⃣ 🎧 2️⃣ ✅</div><div style='text-align:center;margin-top:6px;font-size:16px'>一遍抓主干 · 二遍抓细节 · 对比选图</div><div class='figcap'>长句听两遍——主干先行，细节补刀</div>" },
    quiz: [
      { gen: () => GENP.hearPicP(SENT_PIC3) }, { gen: () => GENP.hearPicP(SENT_PIC3) }, { gen: () => GENP.replyP(DIALOG3) },
      { gen: () => GEN.hear2w(W_PLACE) }, { gen: () => GEN.hear2w(W_WAY) },
    ] },
});

/* ============================================================
   五年级：月份季节/过去时/比较级/假期/序数词
   ============================================================ */
const SENT_PIC4 = [
  ["I visited my grandparents last weekend.", ["👴","🏥","🏫"], 0],
  ["Summer is the hottest season.", ["🔥","❄️","🌸"], 0],
  ["The elephant is bigger than the horse.", ["🐘","🐎","🐕"], 0],
  ["We went to the beach in July.", ["🏖️","⛰️","🏛️"], 0],
  ["My birthday is on May fourth.", ["🎂","🎄","🎃"], 0],
  ["I was at home yesterday.", ["🏠","⚽","✈️"], 0],
];
const DIALOG4 = [
  ["When is your birthday?", "It's in June.", ["At seven o'clock.", "It's Monday."]],
  ["What did you do last weekend?", "I went hiking.", ["I will go hiking.", "I go every week."]],
  ["Which season do you like best?", "Winter. I like snow.", ["It's cold.", "In January."]],
  ["How was your holiday?", "It was great!", ["Yes, I did.", "Tomorrow."]],
  ["What's the date today?", "It's October first.", ["It's Monday.", "It's sunny."]],
];
BOOKS.yy5 = { name: "五年级", ready: true, sub: "过去时 · 比较级 · 序数词 · 季节假期", trails: [] };
BOOKS.yy5.trails = [
  { key: "yy5t1", name: "🗓️ 月份点名册", color: "var(--blue)", note: "January 到 December——专有名词大写", levels: ["yy5.mo1", "yy5.mo2"] },
  { key: "yy5t2", name: "🌸 四季轮回", color: "var(--green)", note: "spring、summer——说说你爱的季节", levels: ["yy5.se1", "yy5.se2"] },
  { key: "yy5t3", name: "🕰️ 规则过去时", color: "var(--pink)", note: "动词 + ed = 昨天的事", levels: ["yy5.ed1", "yy5.ed2"] },
  { key: "yy5t4", name: "🗝️ 不规则过去时", color: "var(--pink)", note: "went、saw、ate——变脸动词单独记", levels: ["yy5.irr1", "yy5.irr2"] },
  { key: "yy5t5", name: "⚖️ 比较一较高下", color: "var(--blue)", note: "taller、bigger——than 一出场就比", levels: ["yy5.er1", "yy5.er2"] },
  { key: "yy5t6", name: "🏕️ 假期日记", color: "var(--orange)", note: "last weekend、holiday——过去时实战", levels: ["yy5.ho1", "yy5.ho2"] },
  { key: "yy5t7", name: "🎂 序数词排位", color: "var(--gold)", note: "first、second——日期全靠它们", levels: ["yy5.od1", "yy5.od2"] },
  { key: "yy5t8", name: "💬 谈天说地", color: "var(--orange)", note: "过去时问答连练——聊天都有过去", levels: ["yy5.tl1"] },
  { key: "yy5t9", name: "👂 听力高峰期", color: "var(--gold)", note: "时态分辨听力——昨天还是明天", levels: ["yy5.ls1"] },
  { key: "yy5tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: YEAR_NOTE, levels: ["yy5.boss"] },
];
Object.assign(LEVELS, {
  "yy5.mo1": { icon: "🗓️", name: "十二个月", trail: "yy5t1",
    lesson: { tag: "底层逻辑 1", title: "月份词全大写、全 on 不上",
      say: "十二个月全是专有名词（大写开头）：January、February、March、April、May、June、July、August、September、October、November、December。<br>九月 September 特别长——很多日历缩写成 Sep.<br>月份前用 <b>in</b>：<b>in January</b>（在一月）。<br>词源彩蛋：August 是古罗马皇帝 Augustus 的名字， July 来自 Julius Caesar（凯撒）！",
      care: "小心：<b>月份大写、季节不大写</b>——June 大写，summer 春夏秋冬四个季节都小写（普通名词）。",
      fig: "<div style='font-size:17px;text-align:center;line-height:1.9'>Jan Feb Mar Apr May Jun<br>Jul Aug Sep Oct Nov Dec</div><div style='font-size:15px;text-align:center;margin-top:4px'>July ← Julius Caesar · August ← 皇帝 Augustus</div><div class='figcap'>十二个月大写排队——月份用 in，日期用 on</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_MONTH) }, { gen: () => GEN.cn2w(W_MONTH) }, { gen: () => GEN.hear2w(W_MONTH) },
      { q: "月份词为什么大写？", type: "choice", opts: ["专有名词首字母大写", "打印习惯", "只有罗马月份大写"], ans: 0, hint: "和星期一样——专有名词（月份/星期/语言）首字母大写。" },
    ] },
  "yy5.mo2": { icon: "📅", name: "日期表达", trail: "yy5t1",
    lesson: { tag: "底层逻辑 2", title: "in 月份 · on 日期",
      say: "时间表达三层楼：<br><b>in</b> + 月/年：in May、in 2026（大范围）；<br><b>on</b> + 具体某天：on May fourth、on Monday（精确到日）；<br><b>at</b> + 时刻：at seven o'clock（精确到点）。<br>问日期：<b>What's the date today? — It's October first.</b>（今天是十月一日）<br>问星期：<b>What day is it today? — It's Tuesday.</b>——date 问几号，day 问星期几！",
      care: "小心：<b>date 和 day 别混</b>——What's the date? 问「几号」（答 October first）；What day? 问「星期几」（答 Tuesday）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🗓️ in May / in 2026（月年用 in）<br>📌 on May fourth / on Monday（某日用 on）<br>⏰ at seven o'clock（时刻用 at）</div><div class='figcap'>in 大 · on 中 · at 小——时间三层楼</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["My birthday is ___ October.", "in", "🎂", ["in", "on", "at"], "只说月份（没到几号）用 in——in October。"]]) },
      { gen: () => GEN.w2cn(W_MONTH) }, { gen: () => GENP.replyP(DIALOG4) },
      { q: "“What's the date today?” 问什么？", type: "choice", opts: ["今天是几号", "今天星期几", "今天天气"], ans: 0, hint: "date = 日期（几号）；day 才是星期几。" },
    ] },
  "yy5.se1": { icon: "🌸", name: "四季名称", trail: "yy5t2",
    lesson: { tag: "底层逻辑 1", title: "春夏秋冬",
      say: "四季词：spring（春）、summer（夏）、autumn / fall（秋——英式说 autumn、美式说 fall，因为叶子 fall 落下）、winter（冬）。<br>季节前也用 in：<b>in summer</b>（在夏天）。<br>搭配活动：<b>go swimming in summer、make a snowman in winter</b>（冬天堆雪人）。<br>问最爱：<b>Which season do you like best? — Winter, I like snow.</b>",
      care: "小心：<b>季节词小写</b>——summer 不是 Summer；跟月份（专有名词大写）正好相反。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🌸 ☀️ 🍂 ❄️</div><div style='font-size:20px;text-align:center;margin-top:6px'>spring · summer · autumn/fall · winter</div><div class='figcap'>四季小写 · in + 季节 · fall 是叶子落下来</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SEASON) }, { gen: () => GEN.pic2w(W_SEASON) }, { gen: () => GEN.hear2w(W_SEASON) },
      { q: "秋天美式口语说？", type: "choice", opts: ["fall", "autumn", "windy"], ans: 0, hint: "fall = 叶子落（fall down）——美式口语最爱；autumn 是英式/书面。" },
    ] },
  "yy5.se2": { icon: "🌡️", name: "季节与天气", trail: "yy5t2",
    lesson: { tag: "底层逻辑 2", title: "季节天气句型",
      say: "说季节特点：<b>Summer is hot. Winter is cold.</b>——季节 + be + 形容词。<br>升级版（下册预告比较级）：<b>Summer is the hottest season.</b>（夏天是最热的季节）——the + 最热。<br>雨天带伞：<b>It often rains in autumn. Take an umbrella.</b><br> snow 的三形态：<b>snow</b>（动词下雪）→ <b>snowy</b>（形容词）→ <b>snowman</b>（雪人）。",
      care: "小心：<b>rains 在此是动词三单</b>——It often rains（天经常下雨，rain 当动词加 s）；作名词「一场雨」才说 a rain。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>☀️ Summer is hot.<br>❄️ Winter is cold.<br>☔ It often rains in autumn.</div><div class='figcap'>季节 + be + 形容词——天气跟着季节走</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SEASON) }, { gen: () => GENP.sentFillP([["___ is the hottest season.", "Summer", "☀️", ["Summer", "Winter", "Autumn"], "最热的季节——夏天 Summer。"]]) }, { gen: () => GEN.hear2w(W_WEATH) },
      { q: "“make a snowman” 意思是？", type: "choice", opts: ["堆雪人", "看雪景", "滑雪"], ans: 0, hint: "make + snowman = 堆一个雪人——冬天活动。" },
    ] },
  "yy5.ed1": { icon: "🕰️", name: "过去时入门", trail: "yy5t3",
    lesson: { tag: "底层逻辑 1", title: "动词 + ed = 之前的事",
      say: "说过去的事，动词加 <b>-ed</b>：<br><b>I played football yesterday.</b>（我昨天踢了球）<br><b>She watched TV last night.</b>（她昨晚看了电视）<br><b>We cleaned the room.</b>（我们打扫了房间）<br>标志词一帮人：yesterday（昨天）、last night/week/weekend（昨晚/上周）、ago（…之前）。<br>看到它们 = 动词加 ed！",
      care: "小心：<b>过去时一句话只能有一个时间锚</b>——yesterday 和 ago 不同时用；且动词必须变 ed，忘了变是最高频错误。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>⚽ played ← play<br>📺 watched ← watch<br>🧹 cleaned ← clean<br>📍 yesterday · last… · …ago</div><div class='figcap'>过去时 = 动词 + ed——昨天的事昨天说</div>" },
    quiz: [
      { gen: () => GENP.pastEd() }, { gen: () => GENP.pastEd() }, { gen: () => GENP.pastEd() },
      { q: "“I ___ to the park yesterday.” 填？", type: "choice", opts: ["went", "go", "goes"], ans: 0, hint: "yesterday 是过去标志——go 的过去式是变脸版 went。" },
    ] },
  "yy5.ed2": { icon: "✂️", name: "ed 变形记", trail: "yy5t3",
    lesson: { tag: "底层逻辑 2", title: "e 结尾只加 d",
      say: "加 ed 三条路：<br>① 直接加：watch→watch<b>ed</b>、play→play<b>ed</b>；<br>② e 结尾只加 d：like→lik<b>ed</b>、dance→danc<b>ed</b>、live→liv<b>ed</b>（e 不用挤两次）；<br>③ 辅音+y：变 y 为 i 加 ed：study→stud<b>ied</b>、carry→carr<b>ied</b>；<br>④ 重读短音双写：stop→sto<b>pp</b>ed。<br>读法小贴士：清音后读 /t/（watched）、浊音后读 /d/（played）、t/d 后读 /ɪd/（wanted）。",
      care: "小心：<b>study 不是 studyed</b>——辅音 + y 要变 i：studied；元音 + y 直接加（played）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📺 watched（直接加）<br>💃 danced（有 e 只加 d）<br>📖 studied（y 变 i）<br>🛑 stopped（双写 p）</div><div class='figcap'>ed 四分支——认准动词尾巴再下手</div>" },
    quiz: [
      { gen: () => GENP.pastEd() }, { gen: () => GENP.pastEd() },
      { q: "study 的过去式是？", type: "choice", opts: ["studied", "studyed", "studys"], ans: 0, hint: "辅音 y 结尾——变 y 为 i 加 ed：studied。" },
      { q: "“She liked the film.” 里为什么是 liked 不是 liked 加 ed？", type: "choice", opts: ["like 已有 e，只加 d", "过去式都要减字母", "liked 本来就是原形"], ans: 0, hint: "e 结尾动词变过去式只加 d——like → liked。" },
    ] },
  "yy5.irr1": { icon: "🗝️", name: "变脸动词 A 组", trail: "yy5t4",
    lesson: { tag: "底层逻辑 1", title: "不按规则出牌的动词",
      say: "高频不规则动词（过去式完全变脸）：<br><b>go → went</b>（去）· <b>eat → ate</b>（吃）· <b>see → saw</b>（看见）· <b>have → had</b>（有）· <b>do → did</b>（做）· <b>take → took</b>（拿）<br>没有 ed，没有规律——像汉字多音字一样<b>见一个记一个</b>。<br>例句：<b>I went to the zoo and saw pandas. I ate ice cream!</b>",
      care: "小心：<b>不规则动词也不加 ed</b>——went 不是 goed、ate 不是 eated；变了脸就不再加尾巴。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🚶 go → went · 🍜 eat → ate<br>👀 see → saw · 🎒 have → had<br>🛠️ do → did · ✋ take → took</div><div class='figcap'>变脸六人组——高频不规则动词先记这批</div>" },
    quiz: [
      { gen: () => GENP.pastIrr() }, { gen: () => GENP.pastIrr() }, { gen: () => GENP.pastIrr() },
      { q: "eat 的过去式是？", type: "choice", opts: ["ate", "eated", "eatedly"], ans: 0, hint: "eat 变脸 ate——不规则动词不接 ed。" },
    ] },
  "yy5.irr2": { icon: "🗝️", name: "变脸动词 B 组", trail: "yy5t4",
    lesson: { tag: "底层逻辑 2", title: "更多变脸与问句",
      say: "再来一批：<b>buy → bought</b>（买）· <b>come → came</b>（来）· <b>get → got</b>（得到）· <b>give → gave</b>（给）· <b>ride → rode</b>（骑）· <b>sing → sang</b>（唱）· <b>swim → swam</b>（游泳）<br>过去时问句也变形：<b>What did you do? — I swam in the sea.</b><br>注意：<b>did 出场后动词恢复原形</b>——What did you do（不 did do）？",
      care: "小心：<b>did 和过去式不能同时出现</b>——Did you went ❌；did 已经扛起「过去」的大旗，后面动词变回原形：Did you go ✓。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🛒 buy → bought · 🏇 ride → rode<br>🎤 sing → sang · 🏊 swim → swam<br>❓ What did you do? → I swam.（did 后动词原形）</div><div class='figcap'>did 扛旗，动词卸妆——did 后面接原形</div>" },
    quiz: [
      { gen: () => GENP.pastIrr() }, { gen: () => GENP.pastIrr() },
      { q: "“Did you ___ to the beach?” 填？", type: "choice", opts: ["go", "went", "goes"], ans: 0, hint: "did 出场，动词恢复原形——Did you go?" },
      { q: "buy 的过去式是？", type: "choice", opts: ["bought", "buyed", "brought"], ans: 0, hint: "buy 变脸 bought；brought 是 bring（带来）的过去式，别混！" },
    ] },
  "yy5.er1": { icon: "⚖️", name: "比较级入门", trail: "yy5t5",
    lesson: { tag: "底层逻辑 1", title: "er 比、than 断",
      say: "两样东西比较，形容词加 <b>-er</b> + <b>than</b>：<br><b>I am taller than you.</b>（我比你高）<br><b>This book is thicker than that one.</b>（这本书比那本厚）<br><b>A train is faster than a bus.</b>（火车比公交快）<br>than 是「比」，比较级句子必须带上它——就像天平中间的支点。",
      care: "小心：<b>别忘 than</b>——I am taller ❌（比谁？）；比较级一半在词尾 er，一半在 than。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>📏 tall → tall<b>er</b> <b>than</b><br>⚡ fast → fast<b>er</b> <b>than</b><br>🐘 An elephant is bigger than a horse.</div><div class='figcap'>比较级 = 形容词 + er + than——天平支点不能少</div>" },
    quiz: [
      { gen: () => GENP.compEr() }, { gen: () => GENP.compEr() }, { gen: () => GENP.compEr() },
      { q: "“Tom is ___ than Jim.” 填？", type: "choice", opts: ["older", "old", "oldest"], ans: 0, hint: "than 出场 = 比较级——old 变 older。" },
    ] },
  "yy5.er2": { icon: "📐", name: "比较级变形", trail: "yy5t5",
    lesson: { tag: "底层逻辑 2", title: "双写与变 y",
      say: "比较级变化规则（跟 ing/ed 一家人）：<br>① 直接加 er：taller、faster、stronger（更强）；<br>② e 结尾只加 r：larger（更大）、nicer（更好）、wider（更宽）；<br>③ 辅音+y 变 i 加 er：happy→happ<b>ier</b>、heavy→heav<b>ier</b>（更重）；<br>④ 重读短音双写：big→bi<b>gg</b>er、thin→thi<b>nn</b>er（更瘦）、hot→ho<b>tt</b>er。",
      care: "小心：<b>big 是双写大户</b>——bigger 不是 biger；big/thin/hot 都是「重读短音」家族，双写再接 er。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📏 tall → taller（直接加）<br>🐘 big → bi<b>gg</b>er（双写）<br>😊 happy → happ<b>ier</b>（y 变 i）<br>🌆 large → large<b>r</b>（只加 r）</div><div class='figcap'>er 四分支——和 ing/ed 一个门派</div>" },
    quiz: [
      { gen: () => GENP.compEr() }, { gen: () => GENP.compEr() },
      { q: "big 的比较级是？", type: "choice", opts: ["bigger", "biger", "more big"], ans: 0, hint: "big 重读短音——双写 g：bigger。" },
      { q: "heavy 的比较级是？", type: "choice", opts: ["heavier", "heavyer", "more heavy"], ans: 0, hint: "辅音 + y——变 y 为 i：heavier。" },
    ] },
  "yy5.ho1": { icon: "🏕️", name: "假期计划", trail: "yy5t6",
    lesson: { tag: "底层逻辑 1", title: "holiday 假期词",
      say: "假期词：holiday（假日）、summer holiday（暑假）、winter holiday（寒假）、weekend（周末）、trip（旅行）。<br>过去式聊假期：<b>How was your holiday? — It was great!</b>（假期怎么样？棒极了）<br><b>I went to Beijing with my family.</b>（我和家人去了北京）——with 是「和…一起」。<br>交通大复习：<b>We went there by train.</b>",
      care: "小心：<b>was/were 是 is/am/are 的过去式</b>——I/he/she/it → was；you/we/they → were；How was your holiday?（假期单数用 was）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🏖️ summer holiday<br>❓ How was your holiday? → It was great!<br>🚄 We went there by train.</div><div class='figcap'>was 扛过去时大旗——假期聊天第一句</div>" },
    quiz: [
      { gen: () => GENP.sentFillP([["How ___ your weekend?", "was", "📅", ["was", "is", "were"], "weekend 单数——过去时用 was：How was your weekend?"]]) },
      { gen: () => GENP.pastEd() }, { gen: () => GENP.hearPicP(SENT_PIC4) },
      { q: "“They were at the beach.” 里 were 是？", type: "choice", opts: ["are 的过去式", "was 的复数", "be 动词原形"], ans: 0, hint: "be 过去时分家：was（单）/ were（复）——they 复数用 were。" },
    ] },
  "yy5.ho2": { icon: "📔", name: "过去时日记", trail: "yy5t6",
    lesson: { tag: "底层逻辑 2", title: "写一篇过去时日记",
      say: "日记模板（全是过去时）：<br><b>Last Sunday, I went to the park with Dad. We flew a kite. Then we ate ice cream. I was very happy!</b><br>时间线词：<b>first（首先）→ then（然后）→ after that（之后）→ finally（最后）</b>。<br>感情收尾：<b>It was a great day!</b><br>练法：把昨天的事按这四步说出来——过去时立刻变熟练。",
      care: "小心：<b>fly 的过去式是 flew</b>（飞/放飞）；flew a kite 放风筝——fly 三变：fly→flew→flown（以后学）。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>📔 Last Sunday, I went to the park.<br>🪁 We flew a kite.<br>🍦 Then we ate ice cream.<br>😊 It was a great day!</div><div class='figcap'>first → then → after that → finally——日记四步走</div>" },
    quiz: [
      { gen: () => GENP.pastIrr() }, { gen: () => GENP.pastIrr() },
      { gen: () => GENP.sentFillP([["We ___ a kite last Sunday.", "flew", "🪁", ["flew", "flied", "fly"], "fly 的过去式是 flew——flew a kite 放风筝。"]]) },
      { q: "日记时间线「然后」用哪个词？", type: "choice", opts: ["then", "than", "when"], ans: 0, hint: "then 然后（时间）；than 比（比较）；when 当…时——三个词别混。" },
    ] },
  "yy5.od1": { icon: "🎂", name: "序数词", trail: "yy5t7",
    lesson: { tag: "底层逻辑 1", title: "first 到 fifth",
      say: "序数词 = 「第几」，前五个要单独记：<br><b>first（第一）</b>——源自「最先」；<br><b>second（第二）</b>——源自「跟随」（跟在第一后面）；<br><b>third（第三）</b>；<br><b>fourth（第四）= four + th</b>；<br><b>fifth（第五）</b>——five 变形 fif + th（跟 fifteen 一个门派）。",
      care: "小心：<b>first 不是 oneth</b>——英语没有 oneth 这个词；「第一」是独立词 first。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🥇 first · 🥈 second · 🥉 third<br>4️⃣ fourth = four + th<br>5️⃣ fifth = fif + th（five 变形）</div><div class='figcap'>前五单独记——first 源自「最先」</div>" },
    quiz: [
      { gen: () => GENP.ordN() }, { gen: () => GENP.ordN() }, { gen: () => GENP.ordN() },
      { q: "「第二名」的英文？", type: "choice", opts: ["second", "twoth", "secondly"], ans: 0, hint: "second 第二——源自「跟随第一」。" },
    ] },
  "yy5.od2": { icon: "📅", name: "生日日期", trail: "yy5t7",
    lesson: { tag: "底层逻辑 2", title: "序数词说日期",
      say: "日期 = 月份 + 序数词：<b>My birthday is on May fourth.</b>（五月四日）——几号用序数词！<br>6-12 的序数词只加 th：<b>sixth、seventh、eighth、ninth（nine 去e）、tenth、eleventh、twelfth（twelve 变 twel）</b>。<br>节日日期：<b>October first = 国庆节</b>、<b>June first = 儿童节</b>、<b>September tenth = 教师节</b>。<br>问生日：<b>When is your birthday? — It's on June second.</b>",
      care: "小心：<b>ninth 不是 nineth</b>——nine 去掉 e 再加 th；twelfth 也不是 twelvth。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>🎂 May fourth 五月四日<br>🇨🇳 October first 国庆<br>🎈 June second 六月二号</div><div class='figcap'>日期 = 月 + 序数词——生日节日都这么报</div>" },
    quiz: [
      { gen: () => GENP.ordN() }, { gen: () => GENP.ordN() },
      { gen: () => GENP.sentFillP([["My birthday is on May ___.", "fourth", "🎂", ["fourth", "four", "fourteen"], "日期用序数词——May fourth 五月四日。"]]) },
      { q: "9 的序数词是？", type: "choice", opts: ["ninth", "nineth", "nine"], ans: 0, hint: "nine 去 e 加 th——ninth（跟 fifth、twelfth 一样是变形户）。" },
    ] },
  "yy5.tl1": { icon: "💬", name: "谈天说地", trail: "yy5t8",
    lesson: { tag: "底层逻辑 1", title: "过去时问答链",
      say: "聊天都是过去时问答链：<br><b>Where did you go? — I went to Shanghai.</b>（去哪了？上海）<br><b>What did you see? — I saw the Bund.</b>（看到什么？外滩）<br><b>Did you have fun? — Yes, I did!</b>（玩得开心吗？）<br>规律：<b>did 开头的问句，答句动词用过去式、问句用原形</b>——问句 did 扛旗，答句动词自己变。",
      care: "小心：<b>答句不再用 did + 原形</b>——答 Yes, I did（简短）或完整句动词变过去式（I went…）；不能说 Yes, I did went。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>❓ Where did you go? → 🏙️ I went to Shanghai.<br>❓ What did you see? → 👀 I saw the Bund.<br>😄 Did you have fun? → Yes, I did!</div><div class='figcap'>问句 did 扛旗（动词原形）· 答句动词变脸（过去式）</div>" },
    quiz: [
      { gen: () => GENP.pastIrr() }, { gen: () => GENP.replyP(DIALOG4) }, { gen: () => GENP.replyP(DIALOG4) },
      { gen: () => GENP.hearPicP(SENT_PIC4) },
    ] },
  "yy5.ls1": { icon: "⛰️", name: "听力高峰期", trail: "yy5t9",
    lesson: { tag: "底层逻辑 1", title: "听出「昨天还是明天」",
      say: "时态分辨是五年级听力核心：<br>听到 <b>yesterday / last weekend / ago</b> → 过去时（选项找过去动作）；<br>听到 <b>tomorrow / next week</b> → 将来时；<br>听到 <b>now / Look!</b> → 进行时。<br>时间词就是「时态路标」——先抓路标，再听动作。<br>练法：听句子先默念「过去/现在/将来」，再选图。",
      care: "小心：<b>发音陷阱 went vs want</b>——went（去）和 want（想要）读音相近，但 want 后面要接 to do（want to go）；听到整句再判断。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>⏪ yesterday → 过去<br>▶️ now → 进行<br>⏩ tomorrow → 将来</div><div class='figcap'>时间词是时态路标——先抓路标再听动作</div>" },
    quiz: [
      { gen: () => GENP.hearPicP(SENT_PIC4) }, { gen: () => GENP.hearPicP(SENT_PIC4) }, { gen: () => GENP.replyP(DIALOG4) },
      { gen: () => GENP.pastEd() }, { gen: () => GENP.compEr() },
    ] },
});

/* ============================================================
   六年级：将来时/最高级/疑问词/情态动词/旅行梦想
   ============================================================ */
const SENT_PIC5 = [
  ["I will visit the Great Wall next month.", ["🧱","🏖️","🏫"], 0],
  ["Whale is the biggest animal.", ["🐋","🐕","🐱"], 0],
  ["She is going to be a scientist.", ["🔬","🎤","🍳"], 0],
  ["We traveled to Yunnan by plane.", ["✈️","🚲","🚌"], 0],
  ["You must do your homework first.", ["📝","🎮","📺"], 0],
  ["This is the tallest building in our city.", ["🏙️","🏠","⛺"], 0],
];
const DIALOG5 = [
  ["What will you do this weekend?", "I will visit my grandparents.", ["I visited them last week.", "I am visiting now."]],
  ["Which is the longest river in China?", "The Changjiang River.", ["It's in China.", "It's very long."]],
  ["What are you going to be?", "I'm going to be a scientist.", ["I was a student.", "I like science."]],
  ["Must I finish it today?", "Yes, you must.", ["Yes, I do.", "No, thanks."]],
  ["How long did you stay there?", "For three days.", ["At three o'clock.", "Three times."]],
];
BOOKS.yy6 = { name: "六年级", ready: true, sub: "将来时 · 最高级 · 情态动词 · 小学总复习", trails: [] };
BOOKS.yy6.trails = [
  { key: "yy6t1", name: "🔮 将来时", color: "var(--pink)", note: "will + 动词原形——明天的事明天说", levels: ["yy6.fu1", "yy6.fu2"] },
  { key: "yy6t2", name: "👑 最高级", color: "var(--blue)", note: "the + est——冠军词汇", levels: ["yy6.es1", "yy6.es2"] },
  { key: "yy6t3", name: "❓ 疑问词总动员", color: "var(--green)", note: "what/where/when/how——问句六剑客", levels: ["yy6.qw1", "yy6.qw2"] },
  { key: "yy6t4", name: "🚦 情态动词", color: "var(--gold)", note: "must/should/can——说话的语气", levels: ["yy6.md1", "yy6.md2"] },
  { key: "yy6t5", name: "🧳 旅行计划", color: "var(--orange)", note: "trip、travel——把将来时用起来", levels: ["yy6.tv1", "yy6.tv2"] },
  { key: "yy6t6", name: "🔭 梦想职业", color: "var(--orange)", note: "be going to be——长大你想做什么", levels: ["yy6.dr1", "yy6.dr2"] },
  { key: "yy6t7", name: "🏫 校园生活", color: "var(--blue)", note: "subject、activity——小学生活盘点", levels: ["yy6.sc1", "yy6.sc2"] },
  { key: "yy6t8", name: "🧩 词形大综合", color: "var(--pink)", note: "ing/ed/er/est 全家福——变形总复习", levels: ["yy6.mx1"] },
  { key: "yy6t9", name: "👂 听力毕业考", color: "var(--gold)", note: "全时态混合听力——毕业前的最后挑战", levels: ["yy6.ls1"] },
  { key: "yy6tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: YEAR_NOTE, levels: ["yy6.boss"] },
];
Object.assign(LEVELS, {
  "yy6.fu1": { icon: "🔮", name: "will 将来时", trail: "yy6t1",
    lesson: { tag: "底层逻辑 1", title: "will + 动词原形",
      say: "说将来的事：<b>will + 动词原形</b>：<br><b>I will visit Beijing tomorrow.</b>（我明天要去北京）<br><b>It will rain tonight.</b>（今晚要下雨）<br>否定：<b>will not = won't</b>——I won't go.（我不去）<br>标志词：<b>tomorrow、tonight、next week/month/year、soon</b>——看到它们上 will！",
      care: "小心：<b>will 后面永远是原形</b>——will visits ❌ will went ❌；will 自己扛时态，动词卸妆。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🔮 I will visit Beijing tomorrow.<br>🌧️ It will rain tonight.<br>🚫 won't = will not<br>📍 tomorrow · next week · soon</div><div class='figcap'>will 扛旗动词原形——将来的事将来办</div>" },
    quiz: [
      { gen: () => GENP.futureT() }, { gen: () => GENP.futureT() }, { gen: () => GENP.futureT() },
      { q: "“She will ___ to school tomorrow.” 填？", type: "choice", opts: ["go", "goes", "went"], ans: 0, hint: "will 后动词永远原形——will go，将来时的铁律。" },
    ] },
  "yy6.fu2": { icon: "🎯", name: "be going to", trail: "yy6t1",
    lesson: { tag: "底层逻辑 2", title: "be going to = 计划要做",
      say: "另一种将来：<b>be going to + 动词原形</b>——「打算、计划」：<br><b>I am going to visit my grandma this weekend.</b>（这周末我打算去看奶奶）<br><b>It is going to rain.</b>（眼看要下雨了）<br>will vs going to：will 临场决定（<b>I'll help you.</b> 我来帮你）；going to 事先计划好。<br>疑问：<b>What are you going to do?</b>",
      care: "小心：<b>be going to 里 be 随主语变</b>——I am / He is / They are going to…；丢 be 直接错：I going to ❌。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📅 I am going to visit Grandma.（计划）<br>🙋 I'll help you.（临场）<br>❓ What are you going to do?</div><div class='figcap'>going to 计划 · will 临场——两兄弟都是将来</div>" },
    quiz: [
      { gen: () => GENP.futureT() }, { gen: () => GENP.futureT() },
      { gen: () => GENP.sentFillP([["They ___ going to swim tomorrow.", "are", "🏊", ["are", "is", "am"], "They 复数——be going to 用 are。"]]) },
      { q: "“What are you going to be?” 在问？", type: "choice", opts: ["你打算成为什么（职业理想）", "你正在做什么", "你将来去哪"], ans: 0, hint: "be going to be + 职业 = 职业理想句——长大想做什么。" },
    ] },
  "yy6.es1": { icon: "👑", name: "最高级入门", trail: "yy6t2",
    lesson: { tag: "底层逻辑 1", title: "the + est = 最",
      say: "三个以上比较出冠军，形容词加 <b>-est</b>，前面必须带 <b>the</b>：<br><b>He is the tallest in our class.</b>（他是我们班最高的）<br><b>This is the biggest apple.</b>（这是最大的苹果）<br>范围介词：<b>in + 范围</b>（in our class）、<b>of + 全体</b>（of all）。<br>比较级 vs 最高级：两个比用 er than，三个以上选王用 the est。",
      care: "小心：<b>最高级必须带 the</b>——He is tallest ❌；the 就是那顶「皇冠」，摘了就不是冠军。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🥇 the tall<b>est</b> in our class<br>🍎 the bigg<b>est</b> of all<br>⚖️ 两个比 er than · 三以上 the est</div><div class='figcap'>the + est + in/of 范围——冠军句三件套</div>" },
    quiz: [
      { gen: () => GENP.compEst() }, { gen: () => GENP.compEst() }, { gen: () => GENP.compEst() },
      { q: "“She is ___ in the class.” 填？", type: "choice", opts: ["the youngest", "younger", "young"], ans: 0, hint: "in the class 是范围——选冠军句 the youngest。" },
    ] },
  "yy6.es2": { icon: "📐", name: "est 变形谱", trail: "yy6t2",
    lesson: { tag: "底层逻辑 2", title: "est 的四条路",
      say: "est 变化和 er 一模一样：<br>① 直接加：the tallest、the fastest；<br>② e 结尾只加 st：the largest、the nicest；<br>③ 辅音+y 变 i：the happiest、the heaviest；<br>④ 重读短音双写：the biggest、the thinnest、the hottest。<br>长单词不变形，前面加 the most：<b>the most beautiful</b>（最美的）——beautiful 这种「长词」est 挂不住。",
      care: "小心：<b>the most 后形容词不变</b>——the most beautiful（不是 the most beautifulest）；most 和 est 不叠用。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>📏 the tallest（直接加）<br>🐘 the biggest（双写）<br>😊 the happiest（y 变 i）<br>🌈 the most beautiful（长词用 most）</div><div class='figcap'>est 四分支 + most 长词通道——变形全家福</div>" },
    quiz: [
      { gen: () => GENP.compEst() }, { gen: () => GENP.compEst() },
      { q: "「最美」怎么说？", type: "choice", opts: ["the most beautiful", "the beautifulest", "the more beautiful"], ans: 0, hint: "beautiful 是长词——est 挂不住，用 the most + 原形。" },
      { gen: () => GENP.compEr() },
    ] },
  "yy6.qw1": { icon: "❓", name: "疑问词六剑客", trail: "yy6t3",
    lesson: { tag: "底层逻辑 1", title: "全家福升级",
      say: "疑问词六剑客总复习 + 新成员：<br><b>what</b>（什么）· <b>who</b>（谁）· <b>where</b>（哪里）· <b>when</b>（何时）· <b>how</b>（怎样）· <b>why</b>（为什么）<br>why 回答用 <b>Because…</b>——Why do you like pandas? Because they're cute.<br>how 家族三延伸：<b>how many</b>（多少·可数）、<b>how much</b>（多少·不可数/价格）、<b>how often</b>（多久一次）、<b>how long</b>（多长时间）。",
      care: "小心：<b>how long vs how often</b>——how long 问时长（For three days）；how often 问频率（Twice a week）。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>❓what · who · where · when · how · why<br>📏 how many/much · 🔁 how often · ⏳ how long</div><div class='figcap'>疑问词六剑客 + how 家族四小将</div>" },
    quiz: [
      { gen: () => GENP.qWord() }, { gen: () => GENP.qWord() }, { gen: () => GENP.qWord() },
      { q: "回答为什么用哪个词开头？", type: "choice", opts: ["Because…", "So…", "But…"], ans: 0, hint: "why 问因，because 答因——一问一答配成对。" },
    ] },
  "yy6.qw2": { icon: "💬", name: "问句大闯关", trail: "yy6t3",
    lesson: { tag: "底层逻辑 2", title: "特殊疑问句结构",
      say: "特殊疑问句公式：<b>疑问词 + 一般疑问句</b>：<br><b>Where did you go?</b> = Where + did you go（过去时助动词 did 照旧）<br><b>What will you do?</b> = What + will you do<br><b>How do you go to school?</b> = How + do you go…<br>时态全装在助动词里：现在 do/does、过去 did、将来 will——疑问词只是领头兵。",
      care: "小心：<b>助动词后面的动词必须原形</b>——Where did you went ❌；疑问句里 did/will 扛旗，动词恢复素颜。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>❓ Where + did you go?（过去）<br>❓ What + will you do?（将来）<br>❓ How + do you go?（现在）</div><div class='figcap'>疑问词领队 + 助动词扛时态 + 动词原形</div>" },
    quiz: [
      { gen: () => GENP.qWord() }, { gen: () => GENP.replyP(DIALOG5) }, { gen: () => GENP.replyP(DIALOG5) },
      { gen: () => GENP.hearPicP(SENT_PIC5) },
    ] },
  "yy6.md1": { icon: "🚦", name: "情态动词", trail: "yy6t4",
    lesson: { tag: "底层逻辑 1", title: "must / should / can",
      say: "情态动词表达「语气」：<br><b>must</b>（必须）——最强硬：You must stop at a red light.（红灯必须停）<br><b>should</b>（应该）——提建议：You should drink more water.<br><b>can</b>（能、会）——能力/许可：I can swim.<br>三兄弟共同点：<b>后面动词全部原形</b>（和 will 一样扛旗）；否定加 not：mustn't（禁止）、shouldn't（不该）、can't（不能）。",
      care: "小心：<b>mustn't 不是「不必」</b>——mustn't = 禁止（千万别）；「不必」是 needn't；must 提问的否定回答用 needn't（Must I…? No, you needn't.）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🛑 must 必须（最强）<br>💡 should 应该（建议）<br>💪 can 能/会（能力）<br>➡️ 后接动词原形</div><div class='figcap'>情态三兄弟——语气强弱 must > should > can</div>" },
    quiz: [
      { gen: () => GENP.modal() }, { gen: () => GENP.modal() }, { gen: () => GENP.modal() },
      { q: "“Must I go now?” 否定回答？", type: "choice", opts: ["No, you needn't.", "No, you mustn't.", "No, you can't."], ans: 0, hint: "must 提问的否定回答用 needn't（不必）——mustn't 是「禁止」，语气太重。" },
    ] },
  "yy6.md2": { icon: "🛡️", name: "情态辨析", trail: "yy6t4",
    lesson: { tag: "底层逻辑 2", title: "can 与 may：许可",
      say: "问「可以吗」用 <b>May I…? / Can I…?</b>：<br><b>May I come in?</b>（我可以进来吗）——礼貌正式；<br><b>Can I borrow your pen?</b>（能借用下笔吗）——口语随意。<br>回答许可：<b>Yes, you may/can. — Certainly!</b>（当然）<br>拒绝：<b>No, you can't / mustn't.</b><br>can 还能表「可能」——It can be true.（它可能是真的）。",
      care: "小心：<b>may 比 can 更客气</b>——对老师、长辈用 May I…?；同学之间 Can I…? 就行。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🚪 May I come in?（正式）<br>✏️ Can I borrow your pen?（口语）<br>✅ Certainly! / ❌ No, you can't.</div><div class='figcap'>may 客气 can 随意——问许可两把钥匙</div>" },
    quiz: [
      { gen: () => GENP.modal() }, { gen: () => GENP.modal() },
      { q: "向老师借笔，最礼貌的问法？", type: "choice", opts: ["May I borrow your pen?", "Can I get your pen?", "Give me your pen."], ans: 0, hint: "对老师用 May I…? 最客气；Give me 太直接，不礼貌。" },
      { q: "“Certainly!” 意思是？", type: "choice", opts: ["当然可以", "不可能", "小心点"], ans: 0, hint: "Certainly = 当然——答应请求的客气说法。" },
    ] },
  "yy6.tv1": { icon: "🧳", name: "旅行词", trail: "yy6t5",
    lesson: { tag: "底层逻辑 1", title: "打包你的行李词",
      say: "旅行词：trip（旅程）、travel（旅行·动词）、map（地图）、ticket（票）、camera（相机）、suitcase（行李箱）、hotel（旅馆）、beach（海滩）。<br>句型：<b>We are going on a trip to Xi'an.</b>（我们要去西安旅行）——go on a trip 固定搭配。<br>过去版：<b>We traveled by plane and stayed in a hotel.</b><br>问体验：<b>How was your trip? — It was wonderful!</b>",
      care: "小心：<b>go on a trip 不说 go to a trip</b>——trip 是「一次旅程」，on 表「正在进行」；travel 才是动词（travel to Xi'an）。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>🧳 🗺️ 🎫 📷</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🏨 🏖️</div><div class='figcap'>suitcase · map · ticket · camera · hotel · beach——出发六件套</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_TRAVEL) }, { gen: () => GEN.pic2w(W_TRAVEL) }, { gen: () => GEN.hear2w(W_TRAVEL) },
      { q: "「去旅行」固定搭配？", type: "choice", opts: ["go on a trip", "go to a trip", "take trip"], ans: 0, hint: "go on a trip——on 表示「踏上旅程」。" },
    ] },
  "yy6.tv2": { icon: "🚄", name: "旅行计划书", trail: "yy6t5",
    lesson: { tag: "底层逻辑 2", title: "用将来时做计划",
      say: "旅行计划全是将来时：<br><b>First, we will take a train. Then we will visit the museum. After that, we will eat local food.</b><br>时间线词又见面：first → then → after that → finally。<br>问计划：<b>What are you going to do on your trip?</b><br>期待表达：<b>I can't wait!</b>（我等不及了）",
      care: "小心：<b>计划句 will 和 going to 可互换</b>——We will visit / We are going to visit 都对；但「临场决定」只能 will。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>📅 First, we'll take a train.<br>🏛️ Then we'll visit the museum.<br>🍜 After that, we'll eat local food.<br>🤩 I can't wait!</div><div class='figcap'>将来时写计划——时间线四步走</div>" },
    quiz: [
      { gen: () => GENP.futureT() }, { gen: () => GENP.futureT() }, { gen: () => GEN.w2cn(W_TRAVEL) },
      { gen: () => GENP.replyP(DIALOG5) },
    ] },
  "yy6.dr1": { icon: "🔭", name: "职业理想", trail: "yy6t6",
    lesson: { tag: "底层逻辑 1", title: "be going to be 的终极用法",
      say: "理想句进化版：<b>I'm going to be a scientist.</b>（我打算当科学家）<br>高级职业词：scientist（科学家——science + ist「做…的人」）、engineer（工程师）、pilot（飞行员）、artist（艺术家——art + ist）、programmer（程序员）。<br>-er 和 -ist 两大门派：teacher/worker/driver 用 er；scientist/artist/tourist 用 ist。<br>加志向：<b>Because I love math!</b>",
      care: "小心：<b>an 用在元音前</b>——an engineer、an artist；但 a scientist（s 辅音）、a pilot。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🔬 scientist = science + ist<br>🎨 artist = art + ist<br>💭 I'm going to be a scientist. Because I love math!</div><div class='figcap'>-er 与 -ist 两门派——「做…的人」双后缀</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_CAREER) }, { gen: () => GEN.pic2w(W_CAREER) }, { gen: () => GEN.hear2w(W_CAREER) },
      { q: "scientist 的后缀 -ist 表示？", type: "choice", opts: ["做…研究的人", "…的领域", "…的工具"], ans: 0, hint: "-ist = 做某事的人——scientist 做科学研究的人。" },
    ] },
  "yy6.dr2": { icon: "🌟", name: "理想宣言", trail: "yy6t6",
    lesson: { tag: "底层逻辑 2", title: "为理想努力",
      say: "完整宣言三段式：<br>理想：<b>I'm going to be a doctor.</b><br>原因：<b>Because doctors help people.</b>（因为医生帮助别人）<br>行动：<b>So I will study hard from now on.</b>（所以我要从现在起努力学习）<br>连接词：<b>because</b>（因为·答 why）→ <b>so</b>（所以·引行动）——因果链一句话说完。",
      care: "小心：<b>because 和 so 不同时出现</b>——中文「因为…所以…」成对，英文只挑一个：Because I love it, I will study hard 或 I love it, so I will study hard；Because…, so… ❌。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>💭 I'm going to be a doctor.<br>❤️ Because doctors help people.<br>💪 So I will study hard from now on!</div><div class='figcap'>理想 → 原因 → 行动——because 和 so 只用一个</div>" },
    quiz: [
      { gen: () => GENP.futureT() }, { gen: () => GEN.w2cn(W_CAREER) },
      { gen: () => GENP.sentFillP([["___ I love reading, I read every day.", "Because", "📖", ["Because", "So", "But"], "答「为什么」用 Because 开头。"]]) },
      { q: "英文里 because 和 so 能同句连用吗？", type: "choice", opts: ["不能——只挑一个", "能——和中文一样成对", "只能用于疑问句"], ans: 0, hint: "中文「因为…所以…」成对，英文只挑一个：Because… 或 …, so…" },
    ] },
  "yy6.sc1": { icon: "🏫", name: "校园词盘点", trail: "yy6t7",
    lesson: { tag: "底层逻辑 1", title: "小学生活全记录",
      say: "校园词：subject（科目）、class（班级/课）、grade（年级）、activity（活动）、exam（考试）、homework（作业）、playground（操场）、library（图书馆）。<br>句型：<b>We have many interesting activities at school.</b>（学校有很多有趣的活动）<br>感叹回忆：<b>I will miss my school life!</b>（我会想念校园生活）<br>class 两义：<b>an English class</b>（一节英语课）/ <b>Class 3, Grade 6</b>（六年级三班）。",
      care: "小心：<b>class 作「课」可数、作「全班同学」常单数复数两用</b>——The class is big（这个班很大）；说「课」时 a class / two classes。",
      fig: "<div style='font-size:34px;text-align:center;letter-spacing:10px'>📖 🏫 📝 🏃</div><div style='font-size:34px;text-align:center;letter-spacing:10px;margin-top:6px'>🎓 📚</div><div class='figcap'>subject · class · grade · exam · homework · playground · activity</div>" },
    quiz: [
      { gen: () => GEN.w2cn(W_SCHOOL2) }, { gen: () => GEN.hear2w(W_SCHOOL2) }, { gen: () => GEN.w2cn(W_SUBJ) },
      { q: "「六年级三班」怎么说？", type: "choice", opts: ["Class 3, Grade 6", "Grade 6, Class 3", "6 Grade 3 Class"], ans: 0, hint: "英文先班后级——Class 3, Grade 6，跟中文顺序相反！" },
    ] },
  "yy6.sc2": { icon: "🎓", name: "毕业感言", trail: "yy6t7",
    lesson: { tag: "底层逻辑 2", title: "回忆与展望",
      say: "毕业感言 = 回忆（过去时）+ 展望（将来时）：<br><b>We made many good memories here.</b>（在这里留下了美好回忆——memory 复数 memories）<br><b>My teachers helped me a lot.</b>（老师们帮了我很多）<br><b>I will never forget my friends.</b>（我永远不会忘记朋友们）<br><b>We are going to new schools, but we will always be friends!</b>",
      care: "小心：<b>memory 的复数是 memories</b>——辅音+y 变 i 加 es；many good memories（回忆可数）。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>🎓 We made many good memories.<br>🙏 My teachers helped me a lot.<br>🤝 I will never forget my friends!</div><div class='figcap'>过去时回忆 + 将来时展望——毕业感言两段论</div>" },
    quiz: [
      { gen: () => GENP.pastIrr() }, { gen: () => GENP.futureT() },
      { gen: () => GENP.sentFillP([["We made many good ___ here.", "memories", "🎓", ["memories", "memorys", "memory"], "辅音+y 复数变 i 加 es——memories。"]]) },
      { q: "“I will never forget my friends.” 意思是？", type: "choice", opts: ["我永远不会忘记我的朋友", "我不会记得朋友", "我忘了带朋友"], ans: 0, hint: "never forget = 永不忘记——will + never + 原形。" },
    ] },
  "yy6.mx1": { icon: "🧩", name: "词形大综合", trail: "yy6t8",
    lesson: { tag: "底层逻辑 1", title: "ing / ed / er / est 全家福",
      say: "小学词形变化总复习（同一个门派四套招）：<br><b>ing</b>（正在/这件事）：running、dancing、studying；<br><b>ed</b>（过去）：stopped、studied、danced；<br><b>er</b>（更…·两个比）：bigger、happier；<br><b>est</b>（最…·冠军）：the biggest、the happiest。<br>统一口诀：<b>有 e 去 e，辅音 y 变 i，重读短音双写尾</b>——四套招共用一套心法！",
      care: "小心：<b>双写只给「重读短音」</b>——run→running 双写，open→opening 不双写（重音在前）；心法要配判断，别见短词就双写。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>🏃 run → running → ran<br>💃 dance → dancing → danced<br>😊 happy → happier → the happiest<br>🔑 有e去e · y变i · 短音双写</div><div class='figcap'>一套心法四套招——ing/ed/er/est 全家福</div>" },
    quiz: [
      { gen: () => GENP.presProg() }, { gen: () => GENP.pastEd() }, { gen: () => GENP.compEr() }, { gen: () => GENP.compEst() },
      { gen: () => GENP.pastIrr() },
    ] },
  "yy6.ls1": { icon: "🎧", name: "听力毕业考", trail: "yy6t9",
    lesson: { tag: "底层逻辑 1", title: "全时态混合听力",
      say: "毕业级听力：四种时态随机混出——<br>过去（yesterday → went/ate/saw）· 进行（now → is running）· 将来（tomorrow → will go）· 情态（must/should/can）。<br>听前预读选项——差异词就是考点：选项里 went/visits/will visit 三胞胎，就专听时间路标。<br>稳住：<b>你已听懂 1100 词，这关只是速度挑战。</b>",
      care: "小心：<b>最后听清助动词</b>——will / did / is doing 是时态心脏；漏听 will 就把将来听成现在。",
      fig: "<div style='font-size:30px;text-align:center;letter-spacing:12px'>⏪ ▶️ ⏩ 🚦</div><div style='text-align:center;margin-top:6px;font-size:16px'>过去 · 进行 · 将来 · 情态——四路标随机混出</div><div class='figcap'>听准助动词——时态的心脏</div>" },
    quiz: [
      { gen: () => GENP.hearPicP(SENT_PIC5) }, { gen: () => GENP.replyP(DIALOG5) }, { gen: () => GENP.futureT() },
      { gen: () => GENP.modal() }, { gen: () => GENP.compEst() },
    ] },
});
