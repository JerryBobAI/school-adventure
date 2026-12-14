#!/usr/bin/env python3
"""组装 小学语文大冒险.html：数学版骨架(head+引擎) + 语文数据层"""
import re

import os
_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
SRC = os.path.join(_ROOT, "小学数学大冒险.html")
DATA = os.path.join(_HERE, "yw_data.js")
OUT = os.path.join(_ROOT, "小学语文大冒险.html")

html = open(SRC).read()
data = open(DATA).read()
lines = html.split("\n")

# --- 1. head（首条 <script> 行之前，标记切位——上游加行不错位）：改文案 ---
head = "\n".join(lines[:next(i for i, l in enumerate(lines) if l.strip() == "<script>")])
head = head.replace("<title>数学大冒险 · 小学</title>", "<title>语文大冒险 · 1-6 年级</title>")
head = head.replace('<h1>数学<span class="hh">大冒险</span></h1>', '<h1>语文<span class="hh">大冒险</span></h1>')
head = head.replace(
    "题目每次不同：</b>计算题由随机生成器现场出题（每次玩数字都不一样），概念题选项顺序打乱——孩子背不住答案，只能真会。",
    "题目每次不同：</b>拼音、识字、量词、古诗等由随机生成器现场抽题（每次玩样例都不一样），知识点题选项顺序打乱——孩子背不住答案，只能真会。")
head = head.replace(
    "说理题（为什么……）是掌握分水岭",
    "「为什么/为什么这么配」类说理题是掌握分水岭")

# --- 2. 引擎（「状态」注释头 → renderTabs 尾行，标记切位）：改学科耦合 ---
i0 = next(i for i, l in enumerate(lines) if l.strip() == "/* ================= 状态 ================= */")
i1 = max(i for i, l in enumerate(lines) if l.rstrip().endswith("renderTabs(); renderTrailsBox();"))
assert i0 < i1
engine = "\n" + "\n".join(lines[i0:i1 + 1])
assert engine.endswith("renderTabs(); renderTrailsBox();"), engine[-80:]
assert 'const LS_KEY = "aitutor_v2";' in engine
engine = engine.replace('const LS_KEY = "aitutor_v2";', 'const LS_KEY = "yw_v1";')
# 学科导师：语文 = 小鹿（与门厅牧场 PET_META.yw 对齐；讲解卡头像 + 答对欢呼 + 答错弹层同一名角色）
mentor_old = 'const MENTOR = { icon: "🦊", name: "小狐狸" };'
assert engine.count(mentor_old) == 1, "MENTOR 定义行应恰好 1 处"
engine = engine.replace(mentor_old, 'const MENTOR = { icon: "🦌", name: "小鹿" };')
# 旧版 yw_v1 存档（只有 books.yw1）遇上 6 册版：缺册补全 + 旧错题条目归一化已提升进引擎 load()（2026-12-14 学习者模型 v1 随引擎下发），组装层只校验锚点在位
assert 'for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [], skipped: {} };' in engine
assert 'const s = { lastBook: "g2", books: {} };' in engine
engine = engine.replace('const s = { lastBook: "g2", books: {} };', 'const s = { lastBook: "yw1", books: {} };')
assert 'state.lastBook : "g2";' in engine
engine = engine.replace('state.lastBook : "g2";', 'state.lastBook : "yw1";')
assert engine.count('curBook === "g1"') == 2
engine = engine.replace('curBook === "g1"', 'curBook === "yw1"')
# 学科版 BOOKS 无 g2：数学旧进度迁移行会把 undefined.stars 写崩（2026-12-12 Arc file:// 首开白屏实锤）
mig = "if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = (old.weak || []).map(w => LM.norm(JSON.parse(JSON.stringify(w)), LM.today())); }"
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# （徽章字母引擎已按 opts.length 自适应 ABCD，无需组装层替换）

# --- 3. boss 注册（每册一个：本册全关卡混抽 10 题；JS 循环生成 6 册） ---
boss_block = '''
/* ---------- 综合大阅兵（boss 关）：每册全关卡混排 10 题 ---------- */
// 本册全部普通主线的最后一关都拿到星才开（见 unlocked）
// 抽题袋：到期错题所在关权重最高、普通薄弱关次之（学习者模型——综合验收也跟着薄弱点走）
function bossBag(bk, weak, d) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const hit = {};
  (weak || []).forEach(w => { if (w && typeof w.due === "number") hit[w.k] = (hit[w.k] || 0) + (w.due <= d ? 3 : 1); });
  const bag = [];
  keys.forEach(k => { const n = hit[k] | 0; const wt = n ? 1 + Math.min(n, 6) : 1; for (let i = 0; i < wt; i++) bag.push(k); });
  return bag;
}
function pickFromBook(bk) {
  const bag = bossBag(bk, (state.books[bk] || {}).weak, LM.today());
  const L = LEVELS[bag[Math.floor(Math.random() * bag.length)]];
  const quiz = buildQuiz(L);
  return quiz[Math.floor(Math.random() * quiz.length)];
}
for (const bk of Object.keys(BOOKS)) Object.assign(LEVELS, { [bk + ".boss"]: {
  icon: "🏆", name: "综合大阅兵", trail: bk === "yw1" ? "ywtb" : bk + "tb", boss: true,
  lesson: { tag: "毕业时刻", title: BOOKS[bk].name + "语文大检阅",
    say: bk === "yw1"
      ? "拼音、声调、拼读、识字、笔画、偏旁、词语、古诗、谚语——<b>十条主线全通关</b>，才能进这道大门。<br>10 道题从全年级随机抽，每次都不同。全对拿 3 星，你就是<b>一年级语文小状元</b>！"
      : `${BOOKS[bk].sub}——<b>${BOOKS[bk].trails.filter(t => !t.boss).length} 条主线全通关</b>，才能进这道大门。<br>10 道题从本册全部关卡随机抽，每次都不同。全对拿 3 星，你就是<b>${BOOKS[bk].name}语文小状元</b>！`,
    care: "别紧张——每道题都是你学过的。想不起就想想那关的讲解卡说了什么。" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook(bk) })),
}});

/* ================= 状态 ================= */'''

assert engine.startswith("\n/* ================= 状态 ================= */"), engine[:100]
engine = boss_block + engine[len("\n/* ================= 状态 ================= */"):]
# 引擎开头补一行（boss_block 已含状态头，替换后 engine 顶部即 boss 注释）
engine = "\n" + engine

# --- 4. 组件层（kx_components 核心 + 语文注册表） ---
comp = open(os.path.join(_HERE, "kx_components.js")).read()
comp_yw = open(os.path.join(_HERE, "yw_components.js")).read()

# --- 5. 组装 ---
out = head + "\n<script>\n" + data + "\n" + engine + "\n" + comp + "\n" + comp_yw + "\n</script>\n</body>\n</html>\n"
open(OUT, "w").write(out)
print(f"OK {len(out)} bytes -> {OUT}")
