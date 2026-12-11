// 英语大冒险 数据层断言：结构一致性 + 生成器 100 轮模糊 + 英语专属抽查
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "yy_data.js"), "utf8");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（无 DOM 依赖） ---
const sandbox = {};
(new Function("globalThis", src + "\n;globalThis.__export = { BOOKS, LEVELS, GEN, ALL_W, ALL_PIC, NUMS, POS, POS_CN, CN, SENT_PIC, SENT_FILL, DIALOG, CATS, W_SCHOOL, W_FACE, W_ANIMAL, W_COLOUR, W_FRUIT, W_CLASS, W_TOY, W_FOOD, W_DRINK, W_CLOTH };"))(sandbox);
const { BOOKS, LEVELS, GEN, ALL_W, ALL_PIC, NUMS, POS, POS_CN, CN, SENT_PIC, SENT_FILL, DIALOG, CATS } = sandbox.__export;

// --- 注册 boss（拷贝组装层逻辑） ---
const buildQuiz = L => L.quiz.map(item => item.gen ? item.gen() : shuffleStatic(item));
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  return { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
}
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
const pick = a => a[Math.floor(Math.random() * a.length)];
function pickFromBook(bk) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
  return buildQuiz(L)[Math.floor(Math.random() * buildQuiz(L).length)];
}
Object.assign(LEVELS, { "yy1.boss": {
  icon: "🏆", name: "综合大阅兵", trail: "yytb", boss: true,
  lesson: { tag: "毕业时刻", title: "一年级英语大检阅", say: "x", care: "y" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook("yy1") })),
}});

console.log("== 结构断言 ==");
{
  const trailKeys = new Set(BOOKS.yy1.trails.map(t => t.key));
  const lvKeys = Object.keys(LEVELS);
  let refOk = true;
  for (const t of BOOKS.yy1.trails)
    for (const k of t.levels) if (!LEVELS[k]) { fail(`trail ${t.key} 引用不存在的关卡 ${k}`); refOk = false; }
  for (const k of lvKeys) {
    const L = LEVELS[k];
    if (!trailKeys.has(L.trail)) { fail(`关卡 ${k} 的 trail ${L.trail} 不存在`); refOk = false; }
    if (!L.lesson || !L.lesson.say || !L.lesson.care) fail(`关卡 ${k} 缺讲解卡`);
  }
  const bossTrails = BOOKS.yy1.trails.filter(t => t.boss);
  if (bossTrails.length === 1 && bossTrails[0].levels.length === 1) ok(`trails↔LEVELS 互引一致（${lvKeys.length} 关 / ${BOOKS.yy1.trails.length} 线 / 1 boss）`);
  else fail("boss 线结构异常");
}

// 带 pool 参数的生成器喂各线词池（含 W_CLASS 图池 3 词的卫门验证）
const poolsByGen = {
  w2cn: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  cn2w: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  pic2w: ["W_SCHOOL", "W_FRUIT", "W_CLASS", "W_DRINK", "W_CLOTH"],
  hear2w: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  missSeq: ["W_SCHOOL", "W_FRUIT", "W_CLASS", "W_DRINK", "W_CLOTH"],
};
const pools = {};
for (const [g, names] of Object.entries(poolsByGen)) pools[g] = names.map(n => sandbox.__export[n]);

console.log("== 生成器 100 轮模糊 ==");
{
  const genNames = Object.keys(GEN);
  let totalRuns = 0, bad = 0;
  const badDetail = {};
  const prob = (name, p) => { bad++; badDetail[name] = badDetail[name] || []; if (badDetail[name].length < 3) badDetail[name].push(p); };
  const checkQ = (name, q) => {
    totalRuns++;
    if (!q.q || String(q.q).includes("undefined") || String(q.q).includes("NaN")) prob(name, "题面 undefined/NaN: " + q.q);
    if (q.hint === undefined || String(q.hint).includes("undefined")) prob(name, "hint undefined");
    if (q.type === "choice") {
      if (!Array.isArray(q.opts) || q.opts.length < 2) prob(name, "opts <2");
      const texts = q.opts.map(String);
      if (new Set(texts).size !== texts.length) prob(name, "选项重复: " + texts.join("|"));
      if (texts.some(t => t.includes("undefined") || t === "")) prob(name, "选项空/undefined");
      if (!(q.ans >= 0 && q.ans < texts.length)) prob(name, "ans 越界 " + q.ans);
    } else if (q.type === "nums") {
      if (typeof q.ans !== "number" || !isFinite(q.ans)) prob(name, "nums 答案非数");
    } else prob(name, "未知题型 " + q.type);
  };
  for (const name of genNames) {
    const ps = pools[name];
    if (ps) { for (let i = 0; i < 100; i++) checkQ(name, GEN[name](pick(ps))); }
    else { for (let i = 0; i < 100; i++) checkQ(name, GEN[name]()); }
  }
  if (bad === 0) ok(`${genNames.length} 生成器 × 100 轮 = ${totalRuns} 次全部通过`);
  else for (const [n, ds] of Object.entries(badDetail)) fail(`${n}: ${ds.join(" / ")}`);
}

console.log("== 英语专属抽查 ==");
{
  // 词汇库唯一性 + CN 映射完整
  const enSet = new Set(ALL_W.map(w => w[0]));
  if (enSet.size === ALL_W.length) ok(`词汇库 ${ALL_W.length} 词无重复`);
  else fail("词汇库有重复词: " + ALL_W.filter(w => ALL_W.filter(x => x[0] === w[0]).length > 1).slice(0, 5).map(w => w[0]).join(","));
  const cnBad = ALL_W.filter(w => CN[w[0]] !== w[1]);
  if (cnBad.length === 0) ok("CN 映射完整");
  else fail("CN 映射缺失: " + cnBad.slice(0, 5).map(w => w[0]).join(","));

  // hear2w/num2w/cntPic/hearPic 必带 en 纯英文字段（听音题）；其他生成器不得带（防误读）
  const EN_RX = /^[A-Za-z][A-Za-z\s'?.-]*$/;
  let enBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.hear2w(pick(pools.hear2w));
    if (!q.en || !EN_RX.test(q.en)) enBad++;
    const n2 = GEN.num2w();
    if (/是数字几/.test(n2.q) && (!n2.en || !EN_RX.test(n2.en))) enBad++;   // 听英文选数字才带 en
    if (/的英文是/.test(n2.q) && n2.en !== undefined) enBad++;               // 中文题面不发音
    const cp = GEN.cntPic(); if (!cp.en || !EN_RX.test(cp.en)) enBad++;
    const hp = GEN.hearPic(); if (!hp.en || !EN_RX.test(hp.en)) enBad++;
  }
  enBad === 0 ? ok("听音题 en 字段 200 轮全部为纯英文") : fail(`en 字段 ${enBad} 处异常`);
  let enLeak = 0;
  for (let i = 0; i < 30; i++) {
    for (const p of pools.w2cn) if (GEN.w2cn(p).en !== undefined) enLeak++;
    for (const p of pools.cn2w) if (GEN.cn2w(p).en !== undefined) enLeak++;
    for (const p of pools.pic2w) if (GEN.pic2w(p).en !== undefined) enLeak++;
    for (const p of pools.missSeq) if (GEN.missSeq(p).en !== undefined) enLeak++;
    for (const g of ["prep", "reply", "catPick", "sentFill"]) if (GEN[g]().en !== undefined) enLeak++;
  }
  enLeak === 0 ? ok("非听音生成器无 en 字段（不会被读出发音）") : fail(`${enLeak} 处误带 en 字段`);

  // num2w 正确性：word→数字答案必须等于词表映射
  let numBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.num2w();
    const m = q.q.match(/“([a-z]+)” 是数字几？/);
    if (m) {
      const rec = NUMS.find(x => x[0] === m[1]);
      if (!rec || q.opts[q.ans] !== rec[1]) numBad++;
    } else {
      const m2 = q.q.match(/数字 (\d+) 的英文是？/);
      const rec = NUMS.find(x => x[1] === m2[1]);
      if (!rec || q.opts[q.ans] !== rec[0]) numBad++;
    }
  }
  numBad === 0 ? ok("num2w 200 轮：答案与词表映射一致") : fail(`num2w ${numBad} 处错位`);

  // prep 正确项 = 题面提示的方位词
  let prepBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.prep();
    const hit = POS.some(p => q.q.includes(POS_CN[p]) && q.opts[q.ans] === p);
    if (!hit) prepBad++;
  }
  prepBad === 0 ? ok("prep 200 轮：答案与中文提示方位一致") : fail(`prep ${prepBad} 处错位`);

  // reply 正确项必在其 DIALOG 条目中
  let rpBad = 0;
  const ansSet = new Set(DIALOG.flatMap(d => [d[1]]));
  for (let i = 0; i < 200; i++) {
    const q = GEN.reply();
    if (!ansSet.has(q.opts[q.ans])) rpBad++;
  }
  rpBad === 0 ? ok("reply 200 轮：正确项均为题库应答句") : fail(`reply ${rpBad} 处漂移`);

  // catPick 正确项 ∈ 对应类别池
  let catBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.catPick();
    const catName = q.q.match(/下面哪个是「(.+?)」/)[1];
    const good = CATS.find(c => c[0] === catName)[1].map(w => w[0]);
    if (!good.includes(q.opts[q.ans])) catBad++;
  }
  catBad === 0 ? ok("catPick 200 轮：正确项均在对应类别池") : fail(`catPick ${catBad} 处漂移`);

  // sentFill/hearPic 正确项在句型库域内
  const fillAns = new Set(SENT_FILL.map(s => s[1]));
  let sfBad = 0;
  for (let i = 0; i < 100; i++) { const q = GEN.sentFill(); if (!fillAns.has(q.opts[q.ans])) sfBad++; }
  for (let i = 0; i < 100; i++) { const q = GEN.hearPic(); const pic = SENT_PIC.find(s => s[0] === q.en); if (!pic || q.opts[q.ans] !== pic[1][pic[2]]) sfBad++; }
  sfBad === 0 ? ok("sentFill/hearPic 100 轮：正确项与句型库一致") : fail(`句型题 ${sfBad} 处漂移`);

  // boss 混抽 30 轮
  let bossBad = 0;
  for (let i = 0; i < 30; i++) {
    const q = pickFromBook("yy1");
    if (!q.q || (q.type === "choice" && (!q.opts || q.opts.length < 2))) bossBad++;
  }
  bossBad === 0 ? ok("boss 混抽 30 轮正常") : fail(`boss 混抽 ${bossBad} 次异常`);
}

console.log(errors.length ? `\nFAILED: ${errors.length} 处` : "\nALL_PASS");
process.exit(errors.length ? 1 : 0);
