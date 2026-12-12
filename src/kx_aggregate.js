/* ---------- 年级聚合：上下两册合并为 6 个年级入口 ---------- */
// 片段按教材 12 册写（kx1a~kx6b；二上试水为 kx2），与数学/语文/英语的「1-6 六个年级 tab」
// 结构对齐：这里把同年级两册聚合成一册（6 线 + boss，13 关 39 星/册）。
// 片段内容零改动——只重写键与引用：
//   关卡键  kx{g}a.* / kx{g}b.* → kx{g}.*（b 册与 a 册同词撞车时自动 +b 消歧：kx3b.air1 → kx3.air1b；
//           kx2.* 无 a/b 段不命中，天然幂等）
//   trail 键 a 册保号 kx{g}at{n} → kx{g}t{n}；b 册顺延 kx{g}bt{n} → kx{g}t{n+3}
//   boss 线  两册的 boss trail 条目丢弃，每级重建一条（boss 关卡由组装层统一注册）
// kx_build.py（data 段末尾）与 kx_assert.js 共读本文件，单一权威。
for (const g of ["1", "2", "3", "4", "5", "6"]) {
  const aKey = g === "2" ? "kx2" : "kx" + g + "a";
  const bKey = "kx" + g + "b";
  const a = BOOKS[aKey], b = BOOKS[bKey];
  if (!a || !b) continue;
  // 关卡键重命名（查表式）：a 册先入保原词，b 册撞车自动 +b
  const keyMap = {};   // 旧关卡键 → 新键
  for (const k of Object.keys(LEVELS)) {
    const m = k.match(new RegExp("^kx" + g + "a\\.(.+)$"));
    if (m) { const nk = "kx" + g + "." + m[1]; keyMap[k] = nk; LEVELS[nk] = LEVELS[k]; delete LEVELS[k]; }
  }
  for (const k of Object.keys(LEVELS)) {
    const m = k.match(new RegExp("^kx" + g + "b\\.(.+)$"));
    if (m) { let nk = "kx" + g + "." + m[1]; if (LEVELS[nk]) nk += "b"; keyMap[k] = nk; LEVELS[nk] = LEVELS[k]; delete LEVELS[k]; }
  }
  // trail 键映射：a 册保号、b 册顺延 +3、boss 统一 tb（kx2 老键 kx2t{n} 幂等）
  const mapTrail = tk => {
    const m = tk.match(new RegExp("^kx" + g + "[ab]?t(b|[123])$"));
    if (!m) return tk;
    return m[1] === "b" ? "kx" + g + "tb" : "kx" + g + "t" + (tk.includes("kx" + g + "bt") ? +m[1] + 3 : m[1]);
  };
  const newTrails = [];
  for (const t of [...a.trails, ...b.trails]) {
    if (t.boss) continue; // 两册 boss 条目丢弃，重建在下面
    newTrails.push({ ...t, key: mapTrail(t.key), levels: t.levels.map(lv => keyMap[lv] || lv) });
  }
  // LEVELS[].trail 回指重写（含 kx2 老关卡的 kx2t{n}——mapTrail 幂等）
  for (const k of Object.keys(LEVELS)) {
    if (k.startsWith("kx" + g + ".")) LEVELS[k].trail = mapTrail(LEVELS[k].trail);
  }
  BOOKS["kx" + g] = {
    name: a.name.replace(/上$/, ""), ready: true,
    sub: a.sub + "；下：" + b.sub,
    trails: [...newTrails, { key: "kx" + g + "tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true,
      note: "全年级混排 10 题——上下两册都拿下才算真正毕业", levels: ["kx" + g + ".boss"] }],
  };
  if (aKey !== "kx" + g) delete BOOKS[aKey]; // g=2 时 aKey 就是目标键，先建后删会自删
  delete BOOKS[bKey];
}
// tab 按年级 1→6 固定排序：kx2 是数据层最早声明的键（试水版），对已有键赋值不改变插入位，
// 聚合后顺序会乱（二、一、三…）——清空重插一遍
{
  const ordered = {};
  for (const g of ["1", "2", "3", "4", "5", "6"]) ordered["kx" + g] = BOOKS["kx" + g];
  for (const k of Object.keys(BOOKS)) delete BOOKS[k];
  Object.assign(BOOKS, ordered);
}
