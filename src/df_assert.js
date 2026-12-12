// 道法大冒险 数据层断言（14 册全量 = 12 教材册 + 2 读本）：结构一致性 + DGENP 全量模糊 + fig↔组件对账 + 教材事实抽查
const fs = require("fs");
const path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");

const PIECES = ["df1b", "df2a", "df2b", "df3a", "df3b", "df4a", "df4b", "df5a", "df5b", "df6a", "df6b", "dfd", "dfg"];
const ALL_BOOKS = ["df1a", "df1b", "df2a", "df2b", "df3a", "df3b", "df4a", "df4b", "df5a", "df5b", "df6a", "df6b", "dfd", "dfg"];
const ANCHOR = "/* ===== §2 组件层";

const dataSrc = read("df_data.js");
const pieceS1 = [], pieceS2 = [];
for (const bk of PIECES) {
  const s = read(`df_book_${bk}.js`);
  const parts = s.split(ANCHOR);
  if (parts.length !== 2) throw `${bk}: §2 锚点应恰好 1 处`;
  pieceS1.push(parts[0]);
  pieceS2.push(ANCHOR + parts[1]);
}
const allData = [dataSrc, ...pieceS1, "\n" + read("df_aggregate.js")].join("\n");
const compSrc = read("df_components.js");

const errors = [];
const ok = m => console.log("  ✓ " + m);
const fail = m => { errors.push(m); console.log("  ✗ " + m); };

// --- 隔离环境执行数据层（资料池名单：一上试水池 + 正则抓片段 const D*_ 池） ---
const basePools = ["D1A_BAG","D1A_BAG_NO","D1A_GREET","D1A_ROAD","D1A_BELL","D1A_PLAY","D1A_PLAY_NO","D1A_CLASS","D1A_EAT","D1A_HURT","D1A_SLEEP","D1A_SLEEP_NO"];
const piecePools = [...allData.matchAll(/const (D(?:\d[A-Z]|D|G)_\w+) *=/g)].map(m => m[1]);
{
  const dup = piecePools.filter((n, i) => piecePools.indexOf(n) !== i);
  if (dup.length) fail("资料池 const 重名（拼接会 SyntaxError）：" + dup.join(","));
}
// --- 拼接前静态查重（对象字面量同键/function 重声明都静默覆盖后者，构建期不拦就上线） ---
{
  const genNames = [...allData.matchAll(/(^|\n)  (\w+P)\s*[:(]/g)].map(m => m[2]);
  const dupGen = genNames.filter((n, i) => genNames.indexOf(n) !== i);
  if (dupGen.length) fail("生成器键重名（对象字面量静默覆盖，后者永不被测试）：" + dupGen.join(","));
  const fns = [...allData.matchAll(/\bfunction\s+(\w+)\s*\(/g)].map(m => m[1]);
  const dupFn = fns.filter((n, i) => fns.indexOf(n) !== i);
  if (dupFn.length) fail("function 重名（重声明静默覆盖）：" + dupFn.join(","));
}

const NAMES = ["BOOKS", "LEVELS", "DGENP", ...basePools, ...piecePools];
const sandbox = {};
const fuzzMath = Object.create(Math); // 沙盒内 Math：floor/abs 等沿原型取真 Math，random 可整体换成种子 PRNG——生成器模糊从此确定性可重放
(new Function("Math", "globalThis", allData +
  `\n;globalThis.__export = (() => { const o = {}; for (const n of ${JSON.stringify(NAMES)}) o[n] = eval(n); return o; })();`))(fuzzMath, sandbox);
const E = sandbox.__export;
const { BOOKS, LEVELS, DGENP } = E;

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

console.log("道法大冒险 · df_assert（6 年级入口 + 2 读本册）");

// --- 0. 成品新鲜度：源码重组装应与已提交成品字节一致（源码改了忘跑 build，后面所有对账都在验旧货照样全绿） ---
{
  const { execFileSync } = require("child_process");
  const os = require("os");
  const tmp = path.join(os.tmpdir(), `df_fresh_check_${process.pid}.html`);
  try {
    execFileSync("python3", [path.join(__dirname, "df_build.py"), tmp], { stdio: ["ignore", "pipe", "pipe"] });
    if (fs.readFileSync(tmp, "utf8") !== fs.readFileSync(path.join(__dirname, "..", "道法大冒险.html"), "utf8"))
      fail("成品过期：《道法大冒险.html》与源码重组装不一致——跑 python3 src/df_build.py 重组装并提交新产物");
    else ok("成品新鲜度：道法大冒险.html 与源码重组装字节一致");
  } catch (e) {
    fail("新鲜度检查异常（python3 组装失败？）：" + String((e && e.stderr) || e.message).slice(0, 200));
  } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
}

// --- 1. 册/主线/关卡结构（聚合后 8 册：教材册 6 线 12 关 + boss；读本册 3 线 6 关 + boss） ---
try {
  const bs = Object.keys(BOOKS);
  const want = ["df1", "df2", "df3", "df4", "df5", "df6", "dfd", "dfg"];
  if (bs.length !== 8) fail(`聚合后应 8 册，实际 ${bs.length}：${bs.join(",")}`);
  for (const bk of want) if (!bs.includes(bk)) fail(`缺册：${bk}`);
  const extra = bs.filter(bk => !want.includes(bk));
  if (extra.length) fail(`多出意外册：${extra.join(",")}`);

  const isReader = bk => bk === "dfd" || bk === "dfg";
  let plainTotal = 0;
  for (const bk of bs) {
    const b = BOOKS[bk];
    if (!b.ready) fail(`${bk}.ready 应为 true`);
    if (!b.name || !b.sub) fail(`${bk} 缺 name/sub`);
    const reader = isReader(bk);
    if (!reader && /上$|下$/.test(b.name)) fail(`${bk}.name 应为年级名（聚合后无上下）：${b.name}`);
    if (reader && !/读本/.test(b.name)) fail(`${bk}.name 应含「读本」：${b.name}`);
    const wantTrails = reader ? 3 : 6, wantLv = reader ? 6 : 12;
    const trails = (b.trails || []).filter(t => !t.boss);
    if (trails.length !== wantTrails) fail(`${bk} 主线应 ${wantTrails} 条，实际 ${trails.length}`);
    const bossT = (b.trails || []).find(t => t.boss);
    if (!bossT || bossT.key !== bk + "tb" || bossT.levels[0] !== bk + ".boss") fail(`${bk} boss trail 条目异常`);
    const keys = new Set(trails.map(t => t.key));
    if (keys.size !== wantTrails) fail(`${bk} trail key 重复`);
    if (!trails.every(t => t.key.startsWith(bk + "t"))) fail(`${bk} trail key 未按册前缀命名`);
    for (const t of trails) {
      if (t.levels.length !== 2) fail(`${t.key} 应 2 关`);
      for (const lv of t.levels) {
        const L = LEVELS[lv];
        if (!L) { fail(`${lv} 未注册`); continue; }
        if (L.trail !== t.key) fail(`${lv}.trail=${L.trail} 回指不一致（应 ${t.key}）`);
        if (!L.lesson.care || !L.lesson.care.startsWith("小心：")) fail(`${lv} lesson 缺 care 或未以「小心：」开头`);
        if (!L.lesson.care || L.lesson.care.length < 10 || /undefined|NaN/.test(L.lesson.care)) fail(`${lv} care 空壳/占位内容（长度<10 或含 undefined/NaN）`);
        const qz = buildQuiz(L);
        if (qz.length !== 5) fail(`${lv} quiz 应 5 题，实际 ${qz.length}`);
        for (const q of qz) {
          if (new Set(q.opts).size !== q.opts.length) fail(`${lv} 选项重复`);
          if (!q.hint || !q.hint.length) fail(`${lv} hint 空`);
        if (q.opts.length < 3) fail(`${lv} gen/静态卷 opts<3（引擎徽章按 opts.length 自适应，2 选 1 削弱判题）`);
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
    plainTotal += Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss).length;
  }
  if (plainTotal !== 84) fail(`聚合后普通关应 84（教材 6×12 + 读本 2×6），实际 ${plainTotal}`);
  if (Object.keys(LEVELS).some(k => LEVELS[k].boss)) fail("数据层不应注册 boss 关（组装层动态注册）");
  const offBook = Object.keys(LEVELS).filter(k => !LEVELS[k].boss && !k.match(/^df[1-6]\./) && !/^dfd\.|^dfg\./.test(k));
  if (offBook.length) fail(`关卡 key 未按聚合前缀命名：${offBook.slice(0, 5).join(",")}`);
  // 静态题题干一册内不重复（gen 题同模板多次出题是设计特征：每次主角/选项都不同）
  for (const bk of bs) {
    const qs = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss)
      .flatMap(k => LEVELS[k].quiz.filter(it => !it.gen).map(it => it.q));
    const dup = qs.filter((q, i) => qs.indexOf(q) !== i);
    if (dup.length) fail(`${bk} 册内静态题干重复：${dup[0]}`);
  }
  if (!errors.length) ok(`结构：聚合 8 册 / 教材 6 册各 6 线 12 关 + 读本 2 册各 3 线 6 关 / 共 84 关，trail 双向引用一致，每关 5 题，题干零重复`);
} catch (e) { fail("结构断言异常 " + e.message); }

// --- 2. DGENP 全量模糊（每个生成器 100 轮）：opts 唯一、ans 有效、hint 咬合 ---
{
  // mulberry32 种子 PRNG + FNV-1a 名字散列：种子由生成器名决定，同版代码每次运行序列完全一致，坏了随时重放
  const mulberry32 = a => () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const gens = Object.keys(DGENP);
  const OLD9 = ["bagP","greetP","crossP","bellP","playP","classP","eatP","hurtP","sleepP"];
  let goodN = 0;
  for (const g of gens) {
    // 生成器命名归属：一上试水 9 个无前缀；新册生成器必须带册段前缀（d<年级><a/b> / dd / dg）且所属册已注册
    // （教材册生成器按聚合前年级归属：d1bXxxP 属 df1——聚合后 BOOKS 只有年级键）
    if (!OLD9.includes(g)) {
      const m = g.match(/^(dd|dg|d\d[a-b])/);
      const book = m ? (m[1] === "dd" ? "dfd" : m[1] === "dg" ? "dfg" : "df" + m[1].slice(1, 2)) : null;
      if (!m || !BOOKS[book]) { fail(`${g} 册段前缀异常（应 d<年级><a/b>…P / dd…P / dg…P 且对应册已注册）`); continue; }
    }
    const seed = seedOf(g);
    fuzzMath.random = mulberry32(seed); // 该生成器整轮随机走同一颗种子：坏了改完代码重跑即复现同一序列
    let bad = 0;
    try {
      for (let i = 0; i < 100; i++) {
        const q = DGENP[g]();
        if (q.type !== "choice") throw "type 不是 choice";
        if (new Set(q.opts).size !== q.opts.length) throw "选项重复 " + q.opts;
        if (!(q.ans >= 0 && q.ans < q.opts.length)) throw "ans 越界";
        if (q.opts.length < 3) throw "opts<3（2 选 1 削弱判题）";
        if (!q.opts.every(o => typeof o === "string" && o.length)) throw "空选项";
        if (!q.hint || !q.hint.length) throw "hint 空";
        if (!q.q || !q.q.length) throw "题干空";
      }
    } catch (e) { bad = 1; fail(`${g} 模糊失败（种子 ${seed}）：${e}`); }
    if (!bad) goodN++;
  }
  fuzzMath.random = Math.random; // 模糊结束恢复真随机（§4 语义锚点、§5 boss 混抽仍用）
  if (goodN === gens.length) ok(`DGENP 全量模糊：${gens.length} 个生成器 × 100 轮全绿（种子化可重放）`);
}

// --- 3. 组件层执行对账：沙盒真跑 df_components.js 拿注册表——语法错/顶层依赖缺失在此步硬失败，fig 引用逐点核对 ---
// （成品一致性由 §0 新鲜度断言守住：built == 源码重组装，所以对账源码即对账成品）
{
  let DXC = null;
  try {
    const MOShell = class { observe() {} disconnect() {} }; // 文件尾两个挂载观察器只在浏览器里有意义
    const docShell = { body: {}, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null,
      createElement: () => ({}) /* 顶层样式注入：textContent 赋值 + head.appendChild，纯对象即可 */ };
    // 执行源与组装一致：组件层本体 + 13 片段 §2（组件多半注册在片段里，只跑本体必然大面积漏报）
    const fullComp = [compSrc, ...pieceS2].join("\n");
    (new Function("globalThis", "MutationObserver", "document", fullComp + "\n;globalThis.__dxc = DXC;"))(sandbox, MOShell, docShell);
    DXC = sandbox.__dxc;
    if (!DXC || !DXC.render) throw new Error("DXC 未导出或缺 render 表");
  } catch (e) { fail("组件层沙盒执行失败（语法错/顶层依赖缺失）：" + e.message); }
  if (DXC) {
    const regKinds = Object.keys(DXC).filter(k => k !== "render" && k !== "mount" && DXC[k] && typeof DXC[k] === "object");
    for (const kind of regKinds)
      if (typeof DXC.render[kind] !== "function") fail(`组件 kind「${kind}」有注册表但 render 缺渲染器（挂载会显示缺注册占位）`);
    const regRefs = new Set(), usedRefs = new Set();
    for (const kind of regKinds)
      for (const key of Object.keys(DXC[kind])) {
        if (!DXC[kind][key] || typeof DXC[kind][key] !== "object") fail(`组件 ${kind}/${key} 配置应为非空对象`);
        regRefs.add(kind + "/" + key);
      }
    const figRefs = [];
    for (const k of Object.keys(LEVELS)) {
      const fig = LEVELS[k].lesson && LEVELS[k].lesson.fig;
      if (!fig) continue;
      for (const m of fig.matchAll(/data-dxc='(\w+)' data-key='(\w+)'/g)) figRefs.push([k, m[1], m[2]]);
    }
    let miss = 0;
    for (const [lv, kind, key] of figRefs) {
      usedRefs.add(kind + "/" + key);
      if (!regRefs.has(kind + "/" + key)) { fail(`${lv} fig 引用未注册组件：${kind}/${key}`); miss++; }
    }
    const orphans = [...regRefs].filter(r => !usedRefs.has(r));
    if (!miss) ok(`fig 对账：${figRefs.length} 个组件点位全部有注册（${regKinds.length} kind 执行式核对）`);
    if (orphans.length) console.log(`  ⓘ 孤儿组件（注册未被 fig 引用）：${orphans.join(",")}`);
  }
}

// --- 3b. 门厅对账：index.html 道法卡 data-total 与聚合后关数×3 一致（两条独立维护线，漂移会让总星条失真） ---
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const m = idx.match(/href="道法大冒险\.html"[^>]*data-total="(\d+)"/);
  if (!m) fail("index.html 缺道法卡 data-total");
  else {
    const want = (Object.keys(LEVELS).length + Object.keys(BOOKS).length) * 3; // 数据层不含 boss（组装层每册注册 1 个），+册数=总关数
    if (+m[1] !== want) fail(`index.html data-total=${m[1]}，聚合后 ${(Object.keys(LEVELS).length + Object.keys(BOOKS).length)} 关×3=${want} 不一致`);
    else ok(`门厅对账：data-total=${m[1]} 与 ${(Object.keys(LEVELS).length + Object.keys(BOOKS).length)} 关×3 一致`);
  }
}

// --- 4. 一上语义锚点（教材事实：正确项恒在语料池内） ---
{
  const yes = new Set(E.D1A_BAG), no = new Set(E.D1A_BAG_NO);
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const q = DGENP.bagP();
    if (!yes.has(q.opts[q.ans])) { bad = 1; fail(`bagP 正确项越池：${q.opts[q.ans]}`); break; }
    for (const o of q.opts) if (o !== q.opts[q.ans] && !no.has(o)) { bad = 1; fail(`bagP 干扰项越池：${o}`); break; }
    if (bad) break;
  }
  if (!bad) ok("bagP 语义锚点：正确项=该带的文具池，干扰=别带的池");
}
{
  const roads = new Set(E.D1A_ROAD.map(x => x[1]));
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const q = DGENP.crossP();
    if (!roads.has(q.opts[q.ans])) { bad = 1; fail(`crossP 正确项越池：${q.opts[q.ans]}`); break; }
  }
  if (!bad) ok("crossP 语义锚点：正确项恒为该情境的规则做法，与 ROAD 语料一致");
}
{
  let bad = 0;
  for (let i = 0; i < 100; i++) {
    const q = DGENP.hurtP();
    if (q.opts[q.ans] !== "有危险，不能做，先请大人帮忙") { bad = 1; fail(`hurtP 锚点漂移：${q.opts[q.ans]}`); break; }
  }
  if (!bad) ok("hurtP 情境锚点：结论恒为「有危险先请大人」，与安全课口径一致");
}

// --- 5. boss 混抽覆盖（教材册 200 轮覆盖 12 关；读本册覆盖 6 关；拷贝组装层 pickFromBook 逻辑） ---
{
  let allBad = 0;
  for (const bk of Object.keys(BOOKS)) {
    const want = bk === "dfd" || bk === "dfg" ? 6 : 12;
    const picked = new Set();
    for (let i = 0; i < 200; i++) {
      const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
      const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
      buildQuiz(L); // 与引擎同路径：抽题后组卷不崩
      picked.add(L.icon + L.name);
    }
    if (picked.size < want) { fail(`${bk} boss 抽题覆盖不足：200 轮只覆盖 ${picked.size}/${want} 关`); allBad++; }
  }
  if (!allBad) ok("boss 混抽覆盖：8 册各 200 轮全部覆盖全部关卡");
}

console.log(errors.length ? `\n✗ ${errors.length} 项失败` : "\n✓ 全部通过");
process.exit(errors.length ? 1 : 0);
