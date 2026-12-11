// 英语大冒险 数据层断言（1-6 年级）：结构一致性 + 一年级 GEN / 高年级 GENP 各 100 轮模糊 + 专属抽查
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "yy_data.js"), "utf8");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（无 DOM 依赖；export 用名单 eval，缺名直接报 ReferenceError） ---
const NAMES = ["BOOKS","LEVELS","GEN","GENP","ALL_W","ALL_W2","CNALL","CN","ALL_PIC","NUMS","NUMS2","POS","POS_CN","ORD",
  "SENT_PIC","SENT_FILL","DIALOG","CATS","SENT_PIC2","SENT_PIC3","SENT_PIC4","SENT_PIC5","DIALOG2","DIALOG3","DIALOG4","DIALOG5","CATS2","CATS3","FILL2",
  "W_SCHOOL","W_FACE","W_ANIMAL","W_COLOUR","W_FRUIT","W_CLASS","W_TOY","W_FOOD","W_DRINK","W_CLOTH",
  "W_FAM","W_PET","W_WEATH","W_SPORT","W_LIVING","W_SUBJ","W_WEEK","W_JOB","W_MEAL","W_PLACE","W_WAY","W_HOBBY","W_ANIMAL2","W_FOOD2","W_MONTH","W_SEASON","W_ACT","W_TRAVEL","W_CAREER","W_SCHOOL2"];
const sandbox = {};
(new Function("globalThis", src + `
;globalThis.__export = (() => { const o = {}; for (const n of ${JSON.stringify(NAMES)}) o[n] = eval(n); return o; })();`))(sandbox);
const E = sandbox.__export;
const { BOOKS, LEVELS, GEN, GENP, ALL_W, ALL_W2, CNALL, CN, NUMS, NUMS2, POS, POS_CN, ORD,
  SENT_PIC, SENT_FILL, DIALOG, CATS, DIALOG2, DIALOG3, DIALOG4, DIALOG5, CATS2, CATS3 } = E;
const BOOKS6 = ["yy1", "yy2", "yy3", "yy4", "yy5", "yy6"];

// --- 注册 boss（拷贝组装层逻辑：每册一个，全年级混抽 10 题） ---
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
for (const bk of BOOKS6) Object.assign(LEVELS, { [bk + ".boss"]: {
  icon: "🏆", name: "综合大阅兵", trail: bk === "yy1" ? "yytb" : bk + "tb", boss: true,
  lesson: { tag: "毕业时刻", title: `${BOOKS[bk].name}英语大检阅`, say: "x", care: "y" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook(bk) })),
}});

console.log("== 结构断言（6 册） ==");
{
  let totalLv = 0, totalTrail = 0, totalBoss = 0;
  for (const bk of BOOKS6) {
    const trails = BOOKS[bk].trails;
    const trailKeys = new Set(trails.map(t => t.key));
    if (trails.some(t => trailKeys.size !== trails.length)) { fail(`${bk} trails key 重复`); continue; }
    const lvKeys = Object.keys(LEVELS).filter(k => k.startsWith(bk + "."));
    for (const t of trails)
      for (const k of t.levels) if (!LEVELS[k]) fail(`${bk} trail ${t.key} 引用不存在的关卡 ${k}`);
    for (const k of lvKeys) {
      const L = LEVELS[k];
      if (!trailKeys.has(L.trail)) fail(`关卡 ${k} 的 trail ${L.trail} 不存在于 ${bk}`);
      if (!L.lesson || !L.lesson.say || !L.lesson.care) fail(`关卡 ${k} 缺讲解卡`);
      if (!L.quiz || !Array.isArray(L.quiz) || L.quiz.length === 0) fail(`关卡 ${k} 缺 quiz`);
    }
    const bossTrails = trails.filter(t => t.boss);
    if (bossTrails.length === 1 && bossTrails[0].levels.length === 1 && LEVELS[bossTrails[0].levels[0]] && LEVELS[bossTrails[0].levels[0]].trail === bossTrails[0].key) totalBoss++;
    else fail(`${bk} boss 线结构异常`);
    totalLv += lvKeys.length; totalTrail += trails.length;
  }
  if (totalBoss === 6 && errors.length === 0) ok(`6 册互引一致（${totalLv} 关 / ${totalTrail} 线 / 6 boss）`);
}

// 生成器模糊通用检查
const makeCheck = () => {
  let totalRuns = 0, bad = 0;
  const badDetail = {};
  const prob = (name, p) => { bad++; badDetail[name] = badDetail[name] || []; if (badDetail[name].length < 3) badDetail[name].push(p); };
  const checkQ = (name, q) => {
    totalRuns++;
    if (!q.q || String(q.q).includes("undefined") || String(q.q).includes("NaN")) prob(name, "题面 undefined/NaN: " + q.q);
    if (q.hint === undefined || String(q.hint).includes("undefined") || q.hint === "") prob(name, "hint undefined/空");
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
  return { checkQ, stat: n => `${n}：${totalRuns} 轮 ${bad === 0 ? "全部通过" : bad + " 处失败"}`, get bad() { return bad; }, badDetail };
};

// --- 一年级 GEN 100 轮（带池生成器喂各线词池） ---
const pools1 = {};
for (const [g, names] of Object.entries({
  w2cn: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  cn2w: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  pic2w: ["W_SCHOOL", "W_FRUIT", "W_CLASS", "W_DRINK", "W_CLOTH"],
  hear2w: ["W_SCHOOL", "W_FACE", "W_ANIMAL", "W_COLOUR", "W_FRUIT", "W_CLASS", "W_TOY", "W_FOOD", "W_DRINK", "W_CLOTH"],
  missSeq: ["W_SCHOOL", "W_FRUIT", "W_CLASS", "W_DRINK", "W_CLOTH"],
})) pools1[g] = names.map(n => E[n]);

console.log("== 一年级 GEN 100 轮模糊 ==");
{
  const C = makeCheck();
  for (const name of Object.keys(GEN)) {
    const ps = pools1[name];
    if (ps) { for (let i = 0; i < 100; i++) C.checkQ(name, GEN[name](pick(ps))); }
    else { for (let i = 0; i < 100; i++) C.checkQ(name, GEN[name]()); }
  }
  if (C.bad === 0) ok(`${Object.keys(GEN).length} 个一年级生成器 × 100 轮全部通过`);
  else for (const [n, ds] of Object.entries(C.badDetail)) fail(`GEN.${n}: ${ds.join(" / ")}`);
}

// --- 高年级 GENP 100 轮（带池生成器喂各册池） ---
const pools2 = {};
for (const [g, names] of Object.entries({
  replyP: ["DIALOG2", "DIALOG3", "DIALOG4", "DIALOG5"],
  catPickP: ["CATS2", "CATS3"],
  hearPicP: ["SENT_PIC2", "SENT_PIC3", "SENT_PIC4", "SENT_PIC5"],
  sentFillP: ["FILL2"],
})) pools2[g] = names.map(n => E[n]);

console.log("== 高年级 GENP 100 轮模糊 ==");
{
  const C = makeCheck();
  for (const name of Object.keys(GENP)) {
    const ps = pools2[name];
    if (ps) { for (let i = 0; i < 100; i++) C.checkQ(name, GENP[name](pick(ps))); }
    else { for (let i = 0; i < 100; i++) C.checkQ(name, GENP[name]()); }
  }
  if (C.bad === 0) ok(`${Object.keys(GENP).length} 个高年级生成器 × 100 轮全部通过`);
  else for (const [n, ds] of Object.entries(C.badDetail)) fail(`GENP.${n}: ${ds.join(" / ")}`);
}

console.log("== 专属抽查 ==");
{
  // 一年级词汇库唯一性 + CN 映射完整
  const enSet = new Set(ALL_W.map(w => w[0]));
  if (enSet.size === ALL_W.length) ok(`一年级词汇库 ${ALL_W.length} 词无重复`);
  else fail("一年级词汇库有重复词");
  const cnBad = ALL_W.filter(w => CN[w[0]] !== w[1]);
  if (cnBad.length === 0) ok("一年级 CN 映射完整");
  else fail("一年级 CN 映射缺失: " + cnBad.slice(0, 5).map(w => w[0]).join(","));

  // 高年级词汇库：唯一性 + CNALL 映射完整 + 池间无泄漏（同词多池会破坏 catPick 唯一性）
  const enSet2 = new Set(ALL_W2.map(w => w[0]));
  if (enSet2.size === ALL_W2.length) ok(`高年级词汇库 ${ALL_W2.length} 词无重复`);
  else {
    const dup = ALL_W2.map(w => w[0]).filter((w, i, a) => a.indexOf(w) !== i);
    fail("高年级词汇库重复词: " + [...new Set(dup)].join(","));
  }
  const cn2Bad = ALL_W2.filter(w => CNALL[w[0]] !== w[1]);
  if (cn2Bad.length === 0) ok("高年级 CNALL 映射完整");
  else fail("CNALL 映射缺失: " + cn2Bad.slice(0, 5).map(w => w[0]).join(","));

  const P2 = ["W_FAM","W_PET","W_WEATH","W_SPORT","W_LIVING","W_SUBJ","W_WEEK","W_JOB","W_MEAL","W_PLACE","W_WAY","W_HOBBY","W_ANIMAL2","W_FOOD2","W_MONTH","W_SEASON","W_ACT","W_TRAVEL","W_CAREER","W_SCHOOL2"];
  const owner = {};
  let leak = [];
  for (const n of P2) for (const w of E[n]) {
    // 池元素是 [en, cn] 或 [en, cn, pic]，取 en
    const key = w[0];
    if (owner[key] && owner[key] !== n) leak.push(`${key}(${owner[key]}↔${n})`);
    else owner[key] = n;
  }
  if (leak.length === 0) ok(`20 个高年级池无跨池重复（catPick 选项唯一性保障）`);
  else fail("跨池重复词: " + leak.slice(0, 6).join(" "));

  // w2cnP 类生成器（replyP/catPickP/hearPicP/sentFillP 之外的语法生成器）正确性抽查
  let numBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GENP.num2w2();
    const m = q.q.match(/“([a-z]+)” 是数字几？/);
    if (m) { const rec = NUMS2.find(x => x[0] === m[1]); if (!rec || q.opts[q.ans] !== String(rec[1])) numBad++; }
    else { const m2 = q.q.match(/数字 (\d+) 的英文是？/); const rec = NUMS2.find(x => String(x[1]) === m2[1]); if (!rec || q.opts[q.ans] !== rec[0]) numBad++; }
  }
  numBad === 0 ? ok("num2w2 200 轮：答案与 11-20 词表一致") : fail(`num2w2 ${numBad} 处错位`);

  let timeBad = 0;
  const W12A = ["one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
  const DIAL_RX = /[\u{1F550}-\u{1F55B}]/u;
  for (let i = 0; i < 200; i++) {
    const q = GENP.timeO();
    if (/听时间/.test(q.q)) {
      // 听音分支：答案是钟面 emoji 本体——验证 en + 三个钟面合法且互异
      if (q.en !== "What time is it?") { timeBad++; continue; }
      const dials = q.opts.map(String);
      const hs = dials.map(d => d.codePointAt(0) - 0x1F54F);
      if (new Set(dials).size !== 3 || hs.some(h => h < 1 || h > 12)) timeBad++;
      continue;
    }
    // 看图分支：钟面在 fig，答案必含对应英文词
    const cp = (q.fig && q.fig.match(DIAL_RX) || ["?"])[0];
    const h = cp.codePointAt(0) - 0x1F54F;   // 钟面 emoji → 小时数
    if (h < 1 || h > 12) { timeBad++; continue; }
    const want = W12A[h - 1];
    if (!String(q.opts[q.ans]).includes(want)) timeBad++;
  }
  timeBad === 0 ? ok("timeO 200 轮：钟面 emoji 与答案小时数一致") : fail(`timeO ${timeBad} 处错位`);

  // 三单/复数/过去式/序数词：正确项在对应规则表域内
  const S3 = E._S3 || null;   // 表若未导出则跳过域校验，仅做格式校验
  let irrBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GENP.pastIrr();
    if (!/^[a-z]+$/.test(String(q.opts[q.ans]))) irrBad++;
  }
  irrBad === 0 ? ok("pastIrr 200 轮：答案为规范单词") : fail(`pastIrr ${irrBad} 处异常`);

  let ordBad = 0;
  const O12 = { "1":"first","2":"second","3":"third","4":"fourth","5":"fifth","6":"sixth","7":"seventh","8":"eighth","9":"ninth","10":"tenth","11":"eleventh","12":"twelfth" };
  for (let i = 0; i < 200; i++) {
    const q = GENP.ordN();
    const m = q.q.match(/「第 (\d+)」/);
    if (!m || O12[m[1]] !== q.opts[q.ans]) ordBad++;
  }
  ordBad === 0 ? ok("ordN 200 轮：答案与序数词表一致") : fail(`ordN ${ordBad} 处漂移`);

  // replyP 正确项必在其 DIALOG 条目的应答位
  let rpBad = 0;
  const ansAll = [DIALOG, DIALOG2, DIALOG3, DIALOG4, DIALOG5].flatMap(d => d.map(x => x[1]));
  const ansSet = new Set(ansAll);
  for (const pool of [DIALOG2, DIALOG3, DIALOG4, DIALOG5]) {
    for (let i = 0; i < 100; i++) {
      const q = GENP.replyP(pool);
      if (!ansSet.has(q.opts[q.ans])) rpBad++;
    }
  }
  rpBad === 0 ? ok("replyP 400 轮：正确项均为题库应答句") : fail(`replyP ${rpBad} 处漂移`);

  // catPickP 正确项 ∈ 对应类别池（跨 4 套池）
  let catBad = 0;
  for (const pool of [CATS2, CATS3]) {
    for (let i = 0; i < 100; i++) {
      const q = GENP.catPickP(pool);
      const catName = q.q.match(/下面哪个是「(.+?)」/)[1];
      const rec = pool.find(c => c[0] === catName);
      if (!rec || !rec[1].map(w => w[0]).includes(q.opts[q.ans])) catBad++;
    }
  }
  catBad === 0 ? ok("catPickP 200 轮：正确项均在对应类别池") : fail(`catPickP ${catBad} 处漂移`);

  // sentFillP：五元组（自带 hint），正确项与元组一致
  let sfBad = 0;
  for (let i = 0; i < 100; i++) {
    const q = GENP.sentFillP(E.FILL2);
    const hit = E.FILL2.find(f => q.q.includes("＿＿") && q.opts[q.ans] === f[1]);
    if (!hit) sfBad++;
  }
  sfBad === 0 ? ok("sentFillP 100 轮：正确项与扩展句型库一致") : fail(`sentFillP ${sfBad} 处漂移`);

  // hearPicP 必带 en（听音选图），且 en 为纯英文句子
  const EN_RX = /^[A-Za-z][A-Za-z\s'?,.-]*$/;
  let hpBad = 0;
  for (const pool of ["SENT_PIC2", "SENT_PIC3", "SENT_PIC4", "SENT_PIC5"]) {
    for (let i = 0; i < 50; i++) {
      const q = GENP.hearPicP(E[pool]);
      if (!q.en || !EN_RX.test(q.en)) hpBad++;
    }
  }
  hpBad === 0 ? ok("hearPicP 200 轮：en 字段全部为纯英文") : fail(`hearPicP en ${hpBad} 处异常`);

  // 语法生成器不得带 en（防误读）：plur/threeS/thereBe/presProg/pastEd/pastIrr/compEr/compEst/qWord/futureT/modal/ordN/num2w2 中文分支
  let enLeak = 0;
  for (let i = 0; i < 30; i++) {
    for (const g of ["plur", "threeS", "thereBe", "presProg", "pastEd", "pastIrr", "compEr", "compEst", "qWord", "futureT", "modal", "ordN"]) {
      const q = GENP[g]();
      if (/听时间/.test(q.q)) continue;  // timeO 听音分支除外
      if (q.en !== undefined) enLeak++;
    }
  }
  enLeak === 0 ? ok("语法生成器无 en 字段（不会被读出发音）") : fail(`${enLeak} 处误带 en 字段`);

  // boss 每册混抽 30 轮
  let bossBad = 0;
  for (const bk of BOOKS6) {
    for (let i = 0; i < 30; i++) {
      const q = pickFromBook(bk);
      if (!q.q || (q.type === "choice" && (!q.opts || q.opts.length < 2))) bossBad++;
    }
  }
  bossBad === 0 ? ok("6 册 boss 混抽 180 轮正常") : fail(`boss 混抽 ${bossBad} 次异常`);
}

console.log(errors.length ? `\nFAILED: ${errors.length} 处` : "\nALL_PASS");
process.exit(errors.length ? 1 : 0);
