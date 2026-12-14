#!/usr/bin/env python3
"""组装 道法大冒险.html：数学版骨架(head+引擎) + 数据层(一上试水 + 12 教材册片段 + 2 读本册片段) + 组件层

片段协议（src/df_book_spec.md）：每个 df_book_<册>.js 单文件两节，
  §1 数据层（资料池/BOOKS/DGENP/LEVELS）拼进 data 段，
  §2 组件层（DXC 配置）拼进 comp 段。
§2 只允许 per-kind 形态（DXC.flip = {...}）：spec 明文禁止整包 Object.assign(DXC, {...})
（kind 级 assign 会整包替换注册表冲掉其他册组件，2026-12-12 科学版一下册实锤），
组装层不再转换，直接断言不残留（违规在构建期硬失败）。
读本册 dfd/dfg 不参与年级聚合，df_aggregate.js 的排序块把它们保序垫底。
"""
import os
import re
import sys


def replace1(s, old, new, ctx):
    """head 段专用替换：恰好 1 处才动，防上游改文案后静默落空（adversarial 实证：改 title 后 build 仍打 OK，产物携带数学品牌）。"""
    assert s.count(old) == 1, f"{ctx}: 待替换文本应恰好 1 处，实际 {s.count(old)}（上游文案变了？同步本脚本）"
    return s.replace(old, new)

_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
SRC = os.path.join(_ROOT, "小学数学大冒险.html")
DATA = os.path.join(_HERE, "df_data.js")
OUT = os.path.join(_ROOT, "道法大冒险.html")
if len(sys.argv) > 1:  # df_assert 新鲜度检查入口：组装到指定临时路径比对，不动已提交成品
    OUT = sys.argv[1]
PIECES = ["df1b", "df2a", "df2b", "df3a", "df3b", "df4a", "df4b", "df5a", "df5b", "df6a", "df6b", "dfd", "dfg"]
S2_ANCHOR = "/* ===== §2 组件层"


def split_piece(bk):
    src = open(os.path.join(_HERE, f"df_book_{bk}.js")).read()
    assert src.count(S2_ANCHOR) == 1, f"{bk}: §2 锚点应恰好 1 处，实际 {src.count(S2_ANCHOR)}"
    s1, s2 = src.split(S2_ANCHOR)
    return s1, S2_ANCHOR + s2


html = open(SRC).read()
data = open(DATA).read()
comp = open(os.path.join(_HERE, "df_components.js")).read()

pieces = [split_piece(bk) for bk in PIECES]
data += "\n" + "\n".join(s1 for s1, _ in pieces)
# 年级聚合：12 教材册片段 → 6 个年级入口（df1~df6，每册 6 线 + boss）——与数学/语文/英语/科学 6 tab 对齐；
# 读本册 dfd/dfg 由聚合尾部的排序块保序垫底
data += "\n" + open(os.path.join(_HERE, "df_aggregate.js")).read()
comp += "\n" + "\n".join(s2 for _, s2 in pieces)
# spec 禁令构建期把关：整包 assign（任意空格变体）不得出现在组件层——残留即静默冲掉其他册组件
for marker in ("Object.assign(DXC, {", "Object.assign(DXC,{"):
    assert marker not in comp, f"组件层残留整包 assign（spec 禁止，会冲掉其他册组件）：{marker}"

lines = html.split("\n")

# --- 1. head（首条 <script> 行之前，标记切位——上游加行不错位）：改文案（replace1 断言恰好 1 处，防静默落空） ---
head = "\n".join(lines[:next(i for i, l in enumerate(lines) if l.strip() == "<script>")])
head = replace1(head, "<title>数学大冒险 · 小学</title>", "<title>道法大冒险 · 一到六年级</title>", "title")
head = replace1(head, '<h1>数学<span class="hh">大冒险</span></h1>', '<h1>道法<span class="hh">大冒险</span></h1>', "h1")
head = replace1(head,
    "题目每次不同：</b>计算题由随机生成器现场出题（每次玩数字都不一样），概念题选项顺序打乱——孩子背不住答案，只能真会。",
    "题目每次不同：</b>情境判断题由随机生成器现场出题（每次玩的情境和例子都不一样），道理题选项顺序打乱——孩子背不住答案，只能真会。", "长句1")
head = replace1(head,
    "说理题（为什么……）是掌握分水岭",
    "「为什么不能这样做/该怎么做」类说理题是掌握分水岭", "长句2")
# 道法聚合后 8 册 tab（df1~df6 + 两读本）→ 骨架 .booktabs 固定 3 列会 3+3+2 孤行，覆盖为 4 列 2×4（组装层改样式是该管道既有手法）
assert head.count("</style>") == 1
head = head.replace("</style>",
    "/* 道法 8 册 tab：覆盖骨架 3 列（3+3+2 孤行）为 2×4 */\n  .booktabs { grid-template-columns:repeat(4,1fr); max-width:640px; }\n</style>")

# --- 2. 引擎（「状态」注释头 → renderTabs 尾行，标记切位）：改学科耦合 ---
i0 = next(i for i, l in enumerate(lines) if l.strip() == "/* ================= 状态 ================= */")
_tail = "renderTabs(); renderTrailsBox();"
_tail_hits = [i for i, l in enumerate(lines) if l.rstrip().endswith(_tail)]
assert len(_tail_hits) == 3, f"引擎切片尾标应恰 3 处（goHome/reset/init），实际 {len(_tail_hits)}——上游结构变了，人工核对切片位"
i1 = max(_tail_hits)
assert i0 < i1
engine = "\n" + "\n".join(lines[i0:i1 + 1])
assert engine.endswith("renderTabs(); renderTrailsBox();"), engine[-80:]
assert 'const LS_KEY = "aitutor_v2";' in engine
engine = engine.replace('const LS_KEY = "aitutor_v2";', 'const LS_KEY = "df_v1";')
# 学科导师：道法 = 小熊猫（道法课堂伴学形象；与科学 🐸 同为新增宠物，讲解卡/答题反馈先行）
mentor_old = 'const MENTOR = { icon: "🦊", name: "小狐狸" };'
assert engine.count(mentor_old) == 1, "MENTOR 定义行应恰好 1 处"
engine = engine.replace(mentor_old, 'const MENTOR = { icon: "🐼", name: "小熊猫" };')
# 旧版存档：道法首版无历史存档要迁（无 kx 式 MK 表）——补册并整体归一化防 totalStars 踩空
# （Arc file:// 首开白屏同族：adversarial 实证缺 stars/字符串条目/books 非对象三种畸形档均 TypeError 白屏，
#  只挡缺键不够——条目形状与字段类型一并归一；有进度册只补缺字段不重置）
# 学习者模型 v1（2026-12-14）：引擎 load 的归一化块随骨架下发，组装层在归一后追加 LM.norm
# （锚点 = 数学引擎现 v2 块全文；typeof 守卫防畸形条目在 load 期炸——非对象条目由 startReview alive 过滤顺手清）
old_v2ret = '''  if (v2 && v2.books) {
    const d = LM.today(); // 旧条目归一化（v2ret 模式：老档一键补 due 字段，进度不丢）
    for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [], skipped: {} }; // 缺册补全防 totalStars 踩空（旧版单册档遇多册版实锤）
    for (const b of Object.keys(v2.books)) (v2.books[b].weak || []).forEach(w => LM.norm(w, d));
    return v2;
  }'''
assert engine.count(old_v2ret) == 1
engine = engine.replace(old_v2ret, '''  if (v2 && v2.books) {
    if (typeof v2.books !== "object" || Array.isArray(v2.books)) v2.books = {};
    for (const b of Object.keys(BOOKS)) {
      let st = v2.books[b];
      if (!st || typeof st !== "object" || !st.stars || typeof st.stars !== "object" || Array.isArray(st.stars))
        st = v2.books[b] = { stars: {}, weak: [], skipped: {} };
      if (!Array.isArray(st.weak)) st.weak = [];
      if (!st.skipped || typeof st.skipped !== "object" || Array.isArray(st.skipped)) st.skipped = {};
    }
    const d = LM.today(); // 旧条目归一化（学习者模型 v1：老档一键补 due 字段，进度不丢）
    for (const b of Object.keys(v2.books)) (v2.books[b].weak || []).forEach(w => { if (w && typeof w === "object") LM.norm(w, d); });
    return v2;
  }''')
assert 'const s = { lastBook: "g2", books: {} };' in engine
engine = engine.replace('const s = { lastBook: "g2", books: {} };', 'const s = { lastBook: "df1", books: {} };')
assert 'state.lastBook : "g2";' in engine
engine = engine.replace('state.lastBook : "g2";', 'state.lastBook : "df1";')
# 低年级册（一年级上下）识字量有限 → 自动朗读讲解与题目（原 g1 分支语义；聚合后一年级 = df1）
assert engine.count('curBook === "g1"') == 2
engine = engine.replace('curBook === "g1"', '(curBook === "df1")')
# 学科版 BOOKS 无 g2：数学旧进度迁移行会把 undefined.stars 写崩（2026-12-12 Arc file:// 首开白屏实锤）
mig = "if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = (old.weak || []).map(w => LM.norm(JSON.parse(JSON.stringify(w)), LM.today())); }"
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# （徽章字母引擎已按 opts.length 自适应 ABCD，无需组装层替换）

# --- 3. boss 注册（14 册全量：每册全关卡混抽 10 题；读本册 Boss 口径与教材册一致） ---
boss_block = '''
/* ---------- 综合大阅兵（boss 关）：本册全关卡混排 10 题 ---------- */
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
  icon: "🏆", name: "综合大阅兵", trail: bk + "tb", boss: true,
  lesson: { tag: "毕业时刻", title: BOOKS[bk].name + "道法大检阅",
    say: `${BOOKS[bk].sub}——<b>${BOOKS[bk].trails.filter(t => !t.boss).length} 条主线全通关</b>，才能进这道大门。<br>10 道题从本册全部关卡随机抽，每次都不同。全对拿 3 星，你就是<b>${BOOKS[bk].name}道法小标兵</b>！`,
    care: "别紧张——每道题都是你学过的。想不起就想想那关的讲解卡说了什么。" },
  quiz: Array.from({ length: 10 }, () => ({ gen: () => pickFromBook(bk) })),
}});

/* ================= 状态 ================= */'''

assert engine.startswith("\n/* ================= 状态 ================= */"), engine[:100]
engine = boss_block + engine[len("\n/* ================= 状态 ================= */"):]
# 引擎开头补一行（boss_block 已含状态头，替换后 engine 顶部即 boss 注释）
engine = "\n" + engine

# --- 4. 组装（data + engine + components 同一 script 作用域，组件可直接调引擎 beep/playSfx） ---
out = head + "\n<script>\n" + data + "\n" + engine + "\n" + comp + "\n</script>\n</body>\n</html>\n"
open(OUT, "w").write(out)
print(f"OK {len(out)} bytes -> {OUT}")
