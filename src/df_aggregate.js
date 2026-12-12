/* ---------- 年级聚合：上下两册合并为 6 个年级入口 ---------- */
// 片段按教材 12 册写（df1a~df6b；df1a 试水在 df_data.js），与数学/语文/英语的
// 「1-6 六个年级 tab」结构对齐：这里把同年级两册聚合成一册（6 线 + boss，13 关 39 星/级）。
// 片段内容零改动——只重写键与引用：
//   关卡键  df{g}a.* / df{g}b.* → df{g}.*（b 册与 a 册同词撞车时自动 +b 消歧：df3b.air1 → df3.air1b）
//   trail 键 a 册保号 df{g}at{n} → df{g}t{n}；b 册顺延 df{g}bt{n} → df{g}t{n+3}
//   boss 线  两册的 boss trail 条目丢弃，每级重建一条（boss 关卡由组装层统一注册）
// 读本册 dfd / dfg 不参与聚合，原样保留进 tab。
// df_build.py（data 段末尾）与 df_assert.js 共读本文件，单一权威。
for (const g of ["1", "2", "3", "4", "5", "6"]) {
  const aKey = "df" + g + "a", bKey = "df" + g + "b";
  const a = BOOKS[aKey], b = BOOKS[bKey];
  if (!a || !b) continue;
  // 关卡键重命名（查表式）：a 册先入保原词，b 册撞车自动 +b
  const keyMap = {};   // 旧关卡键 → 新键
  for (const k of Object.keys(LEVELS)) {
    const m = k.match(new RegExp("^df" + g + "a\\.(.+)$"));
    if (m) { const nk = "df" + g + "." + m[1]; keyMap[k] = nk; LEVELS[nk] = LEVELS[k]; delete LEVELS[k]; }
  }
  for (const k of Object.keys(LEVELS)) {
    const m = k.match(new RegExp("^df" + g + "b\\.(.+)$"));
    if (m) { let nk = "df" + g + "." + m[1]; if (LEVELS[nk]) nk += "b"; keyMap[k] = nk; LEVELS[nk] = LEVELS[k]; delete LEVELS[k]; }
  }
  // trail 键映射：a 册保号、b 册顺延 +3、boss 统一 tb
  const mapTrail = tk => {
    const m = tk.match(new RegExp("^df" + g + "[ab]?t(b|[123])$"));
    if (!m) return tk;
    return m[1] === "b" ? "df" + g + "tb" : "df" + g + "t" + (tk.includes("df" + g + "bt") ? +m[1] + 3 : m[1]);
  };
  const newTrails = [];
  for (const t of [...a.trails, ...b.trails]) {
    if (t.boss) continue; // 两册 boss 条目丢弃，重建在下面
    newTrails.push({ ...t, key: mapTrail(t.key), levels: t.levels.map(lv => keyMap[lv] || lv) });
  }
  // LEVELS[].trail 回指重写
  for (const k of Object.keys(LEVELS)) {
    if (k.startsWith("df" + g + ".")) LEVELS[k].trail = mapTrail(LEVELS[k].trail);
  }
  BOOKS["df" + g] = {
    name: a.name.replace(/上$/, ""), ready: true,
    sub: a.sub + "；下：" + b.sub,
    trails: [...newTrails, { key: "df" + g + "tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true,
      note: "全年级混排 10 题——上下两册都拿下才算真正毕业", levels: ["df" + g + ".boss"] }],
  };
  delete BOOKS[aKey];
  delete BOOKS[bKey];
}
// tab 按年级 1→6 固定排序，读本册（dfd/dfg）垫底：聚合重插会打乱键序——清空重排一遍
{
  const ordered = {};
  for (const g of ["1", "2", "3", "4", "5", "6"]) ordered["df" + g] = BOOKS["df" + g];
  for (const k of Object.keys(BOOKS)) if (!ordered[k]) ordered[k] = BOOKS[k]; // 非年级键（dfd/dfg）保序垫底
  for (const k of Object.keys(BOOKS)) delete BOOKS[k];
  Object.assign(BOOKS, ordered);
}
