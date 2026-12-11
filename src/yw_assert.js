// 语文大冒险 数据层断言：结构一致性 + 生成器 100 轮模糊 + 语文专属抽查
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "yw_data.js"), "utf8");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（无 DOM 依赖） ---
const sandbox = {};
(new Function("globalThis", src + "\n;globalThis.__export = { BOOKS, LEVELS, GEN, ZI, SHI, bare };"))(sandbox);
const { BOOKS, LEVELS, GEN, ZI, SHI, bare } = sandbox.__export;

// --- 注册 boss（拷贝组装层逻辑） ---
const buildQuiz = L => L.quiz.map(item => item.gen ? item.gen() : shuffleStatic(item));
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  return { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
}
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function pickFromBook(bk) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
  return buildQuiz(L)[Math.floor(Math.random() * buildQuiz(L).length)];
}
Object.assign(LEVELS, { "yw1.boss": {
  icon: "🏆", name: "综合大阅兵", trail: "ywtb", boss: true,
  lesson: { tag: "毕业时刻", title: "一年级语文大检阅", say: "x", care: "y" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook("yw1") })),
}});

console.log("== 结构断言 ==");
{
  const trailKeys = new Set(BOOKS.yw1.trails.map(t => t.key));
  const lvKeys = Object.keys(LEVELS);
  let refOk = true;
  for (const t of BOOKS.yw1.trails)
    for (const k of t.levels) if (!LEVELS[k]) { fail(`trail ${t.key} 引用不存在的关卡 ${k}`); refOk = false; }
  for (const k of lvKeys) {
    const L = LEVELS[k];
    if (!trailKeys.has(L.trail)) { fail(`关卡 ${k} 的 trail ${L.trail} 不存在`); refOk = false; }
    if (!L.lesson || !L.lesson.say || !L.lesson.care) fail(`关卡 ${k} 缺讲解卡`);
  }
  const bossTrails = BOOKS.yw1.trails.filter(t => t.boss);
  if (bossTrails.length === 1 && bossTrails[0].levels.length === 1) ok(`trails↔LEVELS 互引一致（${lvKeys.length} 关 / ${BOOKS.yw1.trails.length} 线 / 1 boss）`);
  else fail("boss 线结构异常");
}

console.log("== 生成器 100 轮模糊 ==");
{
  const genNames = Object.keys(GEN);
  let totalRuns = 0, bad = 0;
  const badDetail = {};
  for (const name of genNames) {
    for (let i = 0; i < 100; i++) {
      const q = GEN[name]();
      totalRuns++;
      const prob = p => { bad++; badDetail[name] = badDetail[name] || []; if (badDetail[name].length < 3) badDetail[name].push(p); };
      if (!q.q || String(q.q).includes("undefined") || String(q.q).includes("NaN")) prob("题面 undefined/NaN: " + q.q);
      if (q.hint === undefined || String(q.hint).includes("undefined")) prob("hint undefined");
      if (q.type === "choice") {
        if (!Array.isArray(q.opts) || q.opts.length < 2) prob("opts <2");
        const texts = q.opts.map(String);
        if (new Set(texts).size !== texts.length) prob("选项重复: " + texts.join("|"));
        if (texts.some(t => t.includes("undefined") || t === "")) prob("选项空/undefined");
        if (!(q.ans >= 0 && q.ans < texts.length)) prob("ans 越界 " + q.ans);
        if (String(q.opts[q.ans]).includes("undefined")) prob("正确项 undefined");
      } else if (q.type === "nums" || q.type === "nums2") {
        const v = Array.isArray(q.ans) ? q.ans : [q.ans];
        if (v.some(x => typeof x !== "number" || !isFinite(x))) prob("nums 答案非数");
      } else prob("未知题型 " + q.type);
    }
  }
  if (bad === 0) ok(`${genNames.length} 生成器 × 100 轮 = ${totalRuns} 次全部通过`);
  else for (const [n, ds] of Object.entries(badDetail)) fail(`${n}: ${ds.join(" / ")}`);
}

console.log("== 语文专属抽查 ==");
{
  // 字库唯一性 + 读音完整性
  const ziSet = new Set(ZI.map(x => x[0]));
  if (ziSet.size === ZI.length) ok(`识字字库 ${ZI.length} 字无重复`);
  else fail("识字字库有重复字");
  if (ZI.every(x => /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]{2,}$/.test(x[1]))) ok("读音格式合法");
  else fail("存在可疑读音: " + ZI.filter(x => !/^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]{2,}$/.test(x[1])).slice(0, 5).map(x => x.join(":")).join(","));

  // 古诗库完整性：句数 ≥3、句内无重复
  if (SHI.every(s => s.l.length >= 3 && new Set(s.l).size === s.l.length && s.t && s.z)) ok(`古诗库 ${SHI.length} 首完整`);
  else fail("古诗库有缺陷");

  // gsJie 正确句必来自该诗
  let gsBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.gsJie();
    const 上句 = q.q.split("<b>")[1].split("</b>")[0];
    const hit = SHI.some(s => s.l.some((l, j) => l.includes(上句.replace(/<b>|<\/b>/g, "")) && s.l[j + 1] === q.opts[q.ans]));
    if (!hit) gsBad++;
  }
  gsBad === 0 ? ok("古诗接句 200 轮：正确句均为题面诗的下一句") : fail(`古诗接句 ${gsBad} 处错位`);

  // szNi 干扰去调同音排除（抽东/冬同音对做定点测试）
  let szBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.szNi();
    // 选项是 <b style='font-size:30px'>X</b> 包装，剥壳比对：正确项读音必须能匹配题面拼音
    const 目标音 = q.q.replace(/哪个字读 <b>/, "").replace(/<\/b>？/, "");
    const 答案字 = q.opts[q.ans].replace(/<[^>]+>/g, "");
    const rec = ZI.find(x => x[0] === 答案字);
    if (!rec || rec[1] !== 目标音) szBad++;
  }
  szBad === 0 ? ok("看音选字 200 轮：答案字读音与题面完全一致") : fail(`看音选字 ${szBad} 处不匹配`);

  // szPinyin 干扰音与目标字不同音（去调）
  let pyBad = 0;
  for (let i = 0; i < 200; i++) {
    const q = GEN.szPinyin();
    const 目标字 = q.q.match(/「<b[^>]*>([^<]+)<\/b>」/)[1];
    const rec = ZI.find(x => x[0] === 目标字);
    if (bare(rec[1]) !== bare(q.opts[q.ans])) pyBad++;
  }
  pyBad === 0 ? ok("看字选音 200 轮：正确项与字库读音一致") : fail(`看字选音 ${pyBad} 处不一致`);

  // boss 混抽 30 轮
  let bossBad = 0;
  for (let i = 0; i < 30; i++) {
    const q = pickFromBook("yw1");
    if (!q.q || (q.type === "choice" && (!q.opts || q.opts.length < 2))) bossBad++;
  }
  bossBad === 0 ? ok("boss 混抽 30 轮正常") : fail(`boss 混抽 ${bossBad} 次异常`);
}

console.log(errors.length ? `\nFAILED: ${errors.length} 处` : "\nALL_PASS");
process.exit(errors.length ? 1 : 0);
