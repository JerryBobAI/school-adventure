#!/usr/bin/env python3
"""组装 英语大冒险.html：数学版骨架(head+引擎) + 英语数据层 + 双语语音层"""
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
head = head.replace("<h1>🏔️ 数学大冒险</h1>", "<h1>🌍 英语大冒险</h1>")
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
# 旧版 yy_v1 存档（只有 books.yy1）遇上 6 册版：totalStars 访问 state.books["yy2"].stars 崩——返回前补全新册
old_v2ret = '  if (v2 && v2.books) return v2;'
assert engine.count(old_v2ret) == 1
engine = engine.replace(old_v2ret,
    '  if (v2 && v2.books) { for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [] }; return v2; }')
assert 'const s = { lastBook: "g2", books: {} };' in engine
engine = engine.replace('const s = { lastBook: "g2", books: {} };', 'const s = { lastBook: "yy1", books: {} };')
assert 'state.lastBook : "g2";' in engine
engine = engine.replace('state.lastBook : "g2";', 'state.lastBook : "yy1";')
assert engine.count('curBook === "g1"') == 2
engine = engine.replace('curBook === "g1"', 'curBook === "yy1"')
# 学科版 BOOKS 无 g2：数学旧进度迁移行会把 undefined.stars 写崩（2026-12-12 Arc file:// 首开白屏实锤）
mig = 'if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = old.weak || []; }'
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# 英语题 4 选项常见，徽章字母扩到 ABCD
assert engine.count('const abc = "ABC";') == 1
engine = engine.replace('const abc = "ABC";', 'const abc = "ABCD";')

# --- 3. 语音双语化：听音题用 en-US，其余 zh-CN ---
# 3a. pickVoice 同时备好英文 voice
old_pickvoice = '    ZH_VOICE = vs.find(v => v.lang === "zh-CN") || vs.find(v => v.lang.startsWith("zh")) || null;'
assert old_pickvoice in engine
engine = engine.replace(old_pickvoice, old_pickvoice + '\n    EN_VOICE = vs.find(v => v.lang === "en-US") || vs.find(v => v.lang.startsWith("en")) || null;')
assert 'let ZH_VOICE = null;' in engine
engine = engine.replace('let ZH_VOICE = null;', 'let ZH_VOICE = null, EN_VOICE = null;')

# 3b. speak 按文本切换（纯英文 → en-US；含中文 → zh-CN）
old_speak = '''    if (ZH_VOICE) u.voice = ZH_VOICE;
    u.lang = "zh-CN"; u.rate = 0.85; u.pitch = 1.05;'''
assert old_speak in engine
new_speak = '''    const isEn = /[A-Za-z]/.test(text) && !/[\\u4e00-\\u9fa5]/.test(text);
    if (isEn && EN_VOICE) u.voice = EN_VOICE; else if (ZH_VOICE) u.voice = ZH_VOICE;
    u.lang = isEn ? "en-US" : "zh-CN"; u.rate = 0.85; u.pitch = 1.05;'''
engine = engine.replace(old_speak, new_speak)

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
function pickFromBook(bk) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
  const quiz = buildQuiz(L);
  return quiz[Math.floor(Math.random() * quiz.length)];
}
for (const bk of ["yy1", "yy2", "yy3", "yy4", "yy5", "yy6"]) Object.assign(LEVELS, { [bk + ".boss"]: {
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

# --- 5. 组装 ---
out = head + "\n<script>\n" + data + "\n" + engine + "\n</script>\n</body>\n</html>\n"
open(OUT, "w").write(out)
print(f"OK {len(out)} bytes -> {OUT}")
