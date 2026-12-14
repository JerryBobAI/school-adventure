#!/usr/bin/env python3
"""组装 英语大冒险.html：数学版骨架(head+引擎) + 英语数据层 + 双语语音层"""
import re
import os

_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
SRC = os.path.join(_ROOT, "小学数学大冒险.html")
DATA = os.path.join(_HERE, "yy_data.js")
OUT = os.path.join(_ROOT, "英语大冒险.html")

html = open(SRC).read()
data = open(DATA).read()
lines = html.split("\n")

# --- 1. head（首条 <script> 行之前，标记切位——上游加行不错位）：改文案 ---
head = "\n".join(lines[:next(i for i, l in enumerate(lines) if l.strip() == "<script>")])
head = head.replace("<title>数学大冒险 · 小学</title>", "<title>英语大冒险 · 1-6 年级</title>")
head = head.replace('<h1>数学<span class="hh">大冒险</span></h1>', '<h1>英语<span class="hh">大冒险</span></h1>')
head = head.replace(
    "题目每次不同：</b>计算题由随机生成器现场出题（每次玩数字都不一样），概念题选项顺序打乱——孩子背不住答案，只能真会。",
    "题目每次不同：</b>单词、句型、情景对话由随机生成器现场抽题（每次玩样例都不一样），知识点题选项顺序打乱——孩子背不住答案，只能真会。")

# --- 2. 引擎（「状态」注释头 → renderTabs 尾行，标记切位）：改学科耦合 ---
i0 = next(i for i, l in enumerate(lines) if l.strip() == "/* ================= 状态 ================= */")
i1 = max(i for i, l in enumerate(lines) if l.rstrip().endswith("renderTabs(); renderTrailsBox();"))
assert i0 < i1
engine = "\n" + "\n".join(lines[i0:i1 + 1])
assert engine.endswith("renderTabs(); renderTrailsBox();"), engine[-80:]
assert 'const LS_KEY = "aitutor_v2";' in engine
engine = engine.replace('const LS_KEY = "aitutor_v2";', 'const LS_KEY = "yy_v1";')
# 学科导师：英语 = 猫头鹰（与门厅牧场 PET_META.yy 对齐；讲解卡头像 + 答对欢呼 + 答错弹层同一名角色）
mentor_old = 'const MENTOR = { icon: "🦊", name: "小狐狸" };'
assert engine.count(mentor_old) == 1, "MENTOR 定义行应恰好 1 处"
engine = engine.replace(mentor_old, 'const MENTOR = { icon: "🦉", name: "猫头鹰" };')
# 旧版 yy_v1 存档（只有 books.yy1）遇上 6 册版：缺册补全 + 旧错题条目归一化已提升进引擎 load()（2026-12-14 学习者模型 v1 随引擎下发），组装层只校验锚点在位
assert 'for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [], skipped: {} };' in engine
assert 'const s = { lastBook: "g2", books: {} };' in engine
engine = engine.replace('const s = { lastBook: "g2", books: {} };', 'const s = { lastBook: "yy1", books: {} };')
assert 'state.lastBook : "g2";' in engine
engine = engine.replace('state.lastBook : "g2";', 'state.lastBook : "yy1";')
assert engine.count('curBook === "g1"') == 2
engine = engine.replace('curBook === "g1"', 'curBook === "yy1"')
# 学科版 BOOKS 无 g2：数学旧进度迁移行会把 undefined.stars 写崩（2026-12-12 Arc file:// 首开白屏实锤）
mig = "if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = (old.weak || []).map(w => LM.norm(JSON.parse(JSON.stringify(w)), LM.today())); }"
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# （徽章字母引擎已按 opts.length 自适应 ABCD，无需组装层替换）

# --- 3. 语音双语化 ---
# （3a/3b 补丁已毕业：真源 speak() 现原生按文本切中/英文 voice——2026-12-12 收编回引擎，组装层不再打补丁）

# 3c. speakQ：听音题（Q.en）只读英文发音——选项朗读会泄漏答案
old_speakq = '''function speakQ(Q) {
  // 题面转口语：符号读法、双空、未知数
  let t = Q.q.replace(/\\?……\\?/g, "是多少，余多少？")'''
assert old_speakq in engine
engine = engine.replace(old_speakq, '''function speakQ(Q) {
  // 听音题：只读英文发音（en-US），不读题面与选项
  if (Q.en) { speak(Q.en, document.getElementById("speakBtn")); return; }
  // 题面转口语：符号读法、双空、未知数
  let t = Q.q.replace(/\\?……\\?/g, "是多少，余多少？")''')
# 英语题面含字母 x（box/six），「x→几」的未知数替换必须去掉
assert '    .replace(/x/g, "几")\n' in engine
engine = engine.replace('    .replace(/x/g, "几")\n', '')

# --- 4. boss 注册（每册一个：本册全关卡混抽 10 题；JS 循环生成 6 册） ---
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
  icon: "🏆", name: "综合大阅兵", trail: bk === "yy1" ? "yytb" : bk + "tb", boss: true,
  lesson: { tag: "毕业时刻", title: BOOKS[bk].name + "英语大检阅",
    say: bk === "yy1"
      ? "问候、文具、五官、动物、数字、颜色水果、教室方位、玩具、食物、饮料、衣服——<b>十一条主线全通关</b>，才能进这道大门。<br>10 道题从全年级随机抽，每次都不同。全对拿 3 星，你就是<b>一年级英语小达人</b>！"
      : `${BOOKS[bk].sub}——<b>${BOOKS[bk].trails.filter(t => !t.boss).length} 条主线全通关</b>，才能进这道大门。<br>10 道题从本册全部关卡随机抽，每次都不同。全对拿 3 星，你就是<b>${BOOKS[bk].name}英语小达人</b>！`,
    care: "别紧张——每道题都是你学过的。听音题点喇叭重听，听清了再选。" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook(bk) })),
}});

/* ================= 状态 ================= */'''

assert engine.startswith("\n/* ================= 状态 ================= */"), engine[:100]
engine = boss_block + engine[len("\n/* ================= 状态 ================= */"):]
engine = "\n" + engine

# --- 5. 组件层（kx_components 核心 + 英语注册表） ---
comp = open(os.path.join(_HERE, "kx_components.js")).read()
comp_yy = open(os.path.join(_HERE, "yy_components.js")).read()

# --- 6. 组装 ---
out = head + "\n<script>\n" + data + "\n" + engine + "\n" + comp + "\n" + comp_yy + "\n</script>\n</body>\n</html>\n"
open(OUT, "w").write(out)
print(f"OK {len(out)} bytes -> {OUT}")
