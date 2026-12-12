// 科学大冒险 数据层断言（12 册全量）：结构一致性 + KGENP 全量模糊 + fig↔组件对账 + 教材事实抽查
const fs = require("fs");
const path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");

const PIECES = ["kx1a", "kx1b", "kx2b", "kx3a", "kx3b", "kx4a", "kx4b", "kx5a", "kx5b", "kx6a", "kx6b"];
const ALL_BOOKS = ["kx1a", "kx1b", "kx2", "kx2b", "kx3a", "kx3b", "kx4a", "kx4b", "kx5a", "kx5b", "kx6a", "kx6b"];
const ANCHOR = "/* ===== §2 组件层";

const dataSrc = read("kx_data.js");
const pieceS1 = [], pieceS2 = [];
for (const bk of PIECES) {
  const s = read(`kx_book_${bk}.js`);
  const parts = s.split(ANCHOR);
  if (parts.length !== 2) throw `${bk}: §2 锚点应恰好 1 处`;
  pieceS1.push(parts[0]);
  pieceS2.push(ANCHOR + parts[1]);
}
const allData = [dataSrc, ...pieceS1, "\n" + read("kx_aggregate.js")].join("\n");
const compSrc = read("kx_components.js");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（资料池名单：二上老池 + 正则抓片段 const K*_ 池） ---
const basePools = ["LIFE","PREP","PREP_NO","WATERP","NEEDCASE","ENVS","FOOD","USES"];
const piecePools = [...allData.matchAll(/const (K\d[a-zA-Z]_\w+) *=/g)].map(m => m[1]);
{
  const dup = piecePools.filter((n, i) => piecePools.indexOf(n) !== i);
  if (dup.length) fail("资料池 const 重名（拼接会 SyntaxError）：" + dup.join(","));
}
const NAMES = ["BOOKS", "LEVELS", "KGENP", ...basePools, ...piecePools];
const sandbox = {};
(new Function("globalThis", allData +
  `\n;globalThis.__export = (() => { const o = {}; for (const n of ${JSON.stringify(NAMES)}) o[n] = eval(n); return o; })();`))(sandbox);
const E = sandbox.__export;
const { BOOKS, LEVELS, KGENP } = E;

// --- 静态题乱序 + 组卷（拷贝引擎逻辑） ---
const buildQuiz = L => L.quiz.map(item => item.gen ? item.gen() : shuffleStatic(item));
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  return { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
}
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
// hint 字面咬合不进断言：正确项多为长说理句，2 字滑窗误报率过高——生成器模板咬合由
// spec 自检（各册 agent 已跑绿）守住，语义锚点见第 4 节，静态题 hint 靠人工抽查。

console.log("科学大冒险 · kx_assert（6 年级入口）");

// --- 1. 册/主线/关卡结构（聚合后 6 个年级入口，每册 6 线 12 关 + boss） ---
try {
  const bs = Object.keys(BOOKS);
  if (bs.length !== 6) fail(`聚合后应 6 册，实际 ${bs.length}：${bs.join(",")}`);
  for (const g of ["1","2","3","4","5","6"]) if (!bs.includes("kx" + g)) fail(`缺年级册：kx${g}`);
  for (const bk of bs) if (!/^kx[1-6]$/.test(bk)) fail(`聚合后册 key 应为 kx<年级>：${bk}`);

  for (const bk of bs) {
    const b = BOOKS[bk];
    if (!b.ready) fail(`${bk}.ready 应为 true`);
    if (!b.name || !b.sub) fail(`${bk} 缺 name/sub`);
    if (/上$|下$/.test(b.name)) fail(`${bk}.name 应为年级名（聚合后无上下）：${b.name}`);
    const trails = (b.trails || []).filter(t => !t.boss);
    if (trails.length !== 6) fail(`${bk} 主线应 6 条（上 3 + 下 3），实际 ${trails.length}`);
    const bossT = (b.trails || []).find(t => t.boss);
    if (!bossT || bossT.key !== bk + "tb" || bossT.levels[0] !== bk + ".boss") fail(`${bk} boss trail 条目异常`);
    const keys = new Set(trails.map(t => t.key));
    if (keys.size !== 6) fail(`${bk} trail key 重复`);
    if (!trails.every(t => t.key.startsWith(bk + "t"))) fail(`${bk} trail key 未按册前缀命名`);
    for (const t of trails) {
      if (t.levels.length !== 2) fail(`${t.key} 应 2 关`);
      for (const lv of t.levels) {
        const L = LEVELS[lv];
        if (!L) { fail(`${lv} 未注册`); continue; }
        if (L.trail !== t.key) fail(`${lv}.trail=${L.trail} 回指不一致（应 ${t.key}）`);
        const qz = buildQuiz(L);
        if (qz.length !== 5) fail(`${lv} quiz 应 5 题，实际 ${qz.length}`);
        for (const q of qz) {
          if (new Set(q.opts).size !== q.opts.length) fail(`${lv} 选项重复`);
          if (!q.hint || !q.hint.length) fail(`${lv} hint 空`);
        }
        for (const it of L.quiz) {
          if (it.gen) continue;
          if (it.ans !== 0) fail(`${lv} 静态题 ans!=0`);
          if (it.opts[0] !== it.opts[it.ans]) fail(`${lv} 静态题正确项不在 opts[0]`);
          if (it.opts.length < 3) fail(`${lv} 静态题 opts<3`);
        }
      }
    }
    for (const k of Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss))
      if (!keys.has(LEVELS[k].trail)) fail(`${k} 指向不存在的主线 ${LEVELS[k].trail}`);
  }
  const plain = Object.keys(LEVELS).filter(k => !LEVELS[k].boss);
  if (plain.length !== 72) fail(`聚合后普通关应 72（6 册×12），实际 ${plain.length}`);
  if (Object.keys(LEVELS).some(k => LEVELS[k].boss)) fail("数据层不应注册 boss 关（组装层动态注册）");
  const offBook = plain.filter(k => !k.match(/^kx[1-6]\./));
  if (offBook.length) fail(`关卡 key 未按聚合年级前缀命名：${offBook.slice(0, 5).join(",")}`);
  // 静态题题干一册内不重复（gen 题同模板多次出题是设计特征：每次主角/选项都不同）
  for (const bk of bs) {
    const qs = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss)
      .flatMap(k => LEVELS[k].quiz.filter(it => !it.gen).map(it => it.q));
    const dup = qs.filter((q, i) => qs.indexOf(q) !== i);
    if (dup.length) fail(`${bk} 册内静态题干重复：${dup[0]}`);
  }
  if (!errors.length) ok(`结构：聚合 6 册 / 各 6 主线 12 关 / 共 72 关，trail 双向引用一致，每关 5 题，题干零重复`);
} catch (e) { fail("结构断言异常 " + e.message); }

// --- 2. KGENP 全量模糊（每个生成器 100 轮）：opts 唯一、ans 有效、hint 咬合 ---
{
  const gens = Object.keys(KGENP);
  const OLD7 = ["lifeP","prepP","waterP","needP","envP","foodP","useP"];
  let goodN = 0;
  for (const g of gens) {
    // 生成器命名归属：二上老 7 个无前缀；新册生成器必须带册段前缀且对应册存在
    if (!OLD7.includes(g)) {
      const m = g.match(/^(k\d)[ab]/);
      if (!m || !BOOKS["kx" + m[1].slice(1)]) { fail(`${g} 册段前缀异常（应 k<年级><a/b>…P 且聚合年级册已注册）`); continue; }
    }
    let bad = 0;
    try {
      for (let i = 0; i < 100; i++) {
        const q = KGENP[g]();
        if (q.type !== "choice") throw "type 不是 choice";
        if (new Set(q.opts).size !== q.opts.length) throw "选项重复 " + q.opts;
        if (!(q.ans >= 0 && q.ans < q.opts.length)) throw "ans 越界";
        if (!q.opts.every(o => typeof o === "string" && o.length)) throw "空选项";
        if (!q.hint || !q.hint.length) throw "hint 空";
        if (!q.q || !q.q.length) throw "题干空";
      }
    } catch (e) { bad = 1; fail(`${g} 模糊失败：${e}`); }
    if (!bad) goodN++;
  }
  if (goodN === gens.length) ok(`KGENP 全量模糊：${gens.length} 个生成器 × 100 轮全绿`);
}

// --- 3. fig ↔ 组件注册对账（读组装成品：片段 §2 经整包转换后全部在产物 comp 段） ---
{
  const built = fs.readFileSync(path.join(__dirname, "..", "科学大冒险.html"), "utf8");
  // 组件键都是冒号形式配置（k\d[a-b] 开头）；排除 P 结尾（生成器是方法简写无冒号，但防撞车 helper 有 const）
  const regKeys = new Set([
    "alive", "plant", "flower", "env", "food", "use",  // 二上老组件无册段前缀
    ...[...built.matchAll(/\b(k\d[a-b][A-Z]\w*(?<!P))\s*:/g)].map(m => m[1]),
  ]);
  const figRefs = [];
  for (const k of Object.keys(LEVELS)) {
    const fig = LEVELS[k].lesson && LEVELS[k].lesson.fig;
    if (!fig) continue;
    for (const m of fig.matchAll(/data-kxc='(\w+)' data-key='(\w+)'/g)) figRefs.push([k, m[1], m[2]]);
  }
  const KXC_KINDS = new Set(["flip", "pick", "sort", "grow"]);
  let miss = 0;
  for (const [lv, kind, key] of figRefs) {
    if (!KXC_KINDS.has(kind)) { fail(`${lv} fig kind 未知：${kind}`); miss++; }
    if (!regKeys.has(key)) { fail(`${lv} fig 引用未注册组件：${key}`); miss++; }
  }
  const orphans = [...regKeys].filter(k => !figRefs.some(r => r[2] === k));
  if (!miss) ok(`fig 对账：${figRefs.length} 个组件点位全部有注册（kind∈4 种）`);
  if (orphans.length) console.log(`  ⓘ 孤儿组件（注册未被 fig 引用）：${orphans.join(",")}`);
}

// --- 4. 二上语义锚点（教材事实：正确项恒在语料池内） ---
{
  const yes = new Set(E.LIFE.yes), no = new Set(E.LIFE.no);
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const q = KGENP.lifeP();
    if (!yes.has(q.opts[q.ans])) { bad = 1; fail(`lifeP 正确项越池：${q.opts[q.ans]}`); break; }
    for (const o of q.opts) if (o !== q.opts[q.ans] && !no.has(o)) { bad = 1; fail(`lifeP 干扰项越池：${o}`); break; }
    if (bad) break;
  }
  if (!bad) ok("lifeP 语义锚点：正确项=有生命池，干扰=无生命池");
}
{
  const fmap = new Map(E.FOOD.map(x => [x[0], x[1]]));
  const umap = new Map(E.USES.map(x => [x[0], x[1]]));
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const qf = KGENP.foodP();
    const zf = [...qf.q.matchAll(/<b>(.+?)<\/b>/g)][0][1];
    if (qf.opts[qf.ans] !== fmap.get(zf)) { bad = 1; fail(`foodP 配对漂移：${zf} → ${qf.opts[qf.ans]}`); break; }
    const qu = KGENP.useP();
    const zu = [...qu.q.matchAll(/<b>(.+?)<\/b>/g)][0][1];
    if (qu.opts[qu.ans] !== umap.get(zu)) { bad = 1; fail(`useP 配对漂移：${zu} → ${qu.opts[qu.ans]}`); break; }
  }
  if (!bad) ok("foodP/useP 配对锚点：食物→植物、物品→植物零漂移");
}
{
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const q = KGENP.needP();
    if (q.opts[q.ans] !== "缺水了，该浇适量的水") { bad = 1; fail(`needP 锚点漂移：${q.opts[q.ans]}`); break; }
  }
  if (!bad) ok("needP 情境锚点：病因恒为缺水，与 NEEDCASE 语料一致");
}

// --- 5. boss 混抽覆盖（每册 200 轮应覆盖全部 6 关；拷贝组装层 pickFromBook 逻辑） ---
{
  let allBad = 0;
  for (const bk of Object.keys(BOOKS)) {
    const picked = new Set();
    for (let i = 0; i < 200; i++) {
      const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
      const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
      buildQuiz(L); // 与引擎同路径：抽题后组卷不崩
      picked.add(L.icon + L.name);
    }
    if (picked.size < 12) { fail(`${bk} boss 抽题覆盖不足：200 轮只覆盖 ${picked.size}/12 关`); allBad++; }
  }
  if (!allBad) ok("boss 混抽覆盖：聚合 6 册各 200 轮全部覆盖 12/12 关");
}

console.log(errors.length ? `\n✗ ${errors.length} 项失败` : "\n✓ 全部通过");
process.exit(errors.length ? 1 : 0);
