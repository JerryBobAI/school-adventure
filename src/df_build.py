#!/usr/bin/env python3
"""组装 道法大冒险.html：数学版骨架(head+引擎) + 数据层(一上试水 + 12 教材册片段 + 2 读本册片段) + 组件层

片段协议（src/df_book_spec.md）：每个 df_book_<册>.js 单文件两节，
  §1 数据层（资料池/BOOKS/DGENP/LEVELS）拼进 data 段，
  §2 组件层（DXC 配置）拼进 comp 段。
§2 的整包 Object.assign(DXC, { flip: {...} }) 会被 transform_comp 转成按 kind 分发的
IIFE（for kk of keys → Object.assign(DXC[kk], ...)）——kind 级 assign 会整包替换
注册表冲掉其他册组件（2026-12-12 科学版一下册实锤），转换后原对象文本零改动。
读本册 dfd/dfg 不参与年级聚合，df_aggregate.js 的排序块把它们保序垫底。
"""
import os
import re

_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
SRC = os.path.join(_ROOT, "小学数学大冒险.html")
DATA = os.path.join(_HERE, "df_data.js")
OUT = os.path.join(_ROOT, "道法大冒险.html")
PIECES = ["df1b", "df2a", "df2b", "df3a", "df3b", "df4a", "df4b", "df5a", "df5b", "df6a", "df6b", "dfd", "dfg"]
S2_ANCHOR = "/* ===== §2 组件层"


def split_piece(bk):
    src = open(os.path.join(_HERE, f"df_book_{bk}.js")).read()
    assert src.count(S2_ANCHOR) == 1, f"{bk}: §2 锚点应恰好 1 处，实际 {src.count(S2_ANCHOR)}"
    s1, s2 = src.split(S2_ANCHOR)
    return s1, S2_ANCHOR + s2


def transform_comp(text):
    """把整包 Object.assign(DXC, {...}) 转成按 kind 分发；per-kind 形态原样保留。"""
    marker = "Object.assign(DXC, {"
    out, i = [], 0
    while True:
        j = text.find(marker, i)
        if j < 0:
            out.append(text[i:])
            break
        out.append(text[i:j])
        # 括号配平扫描（跳过字符串字面量），找配平的 "}" 与紧随的 ");"
        k, depth, in_str = j + len(marker) - 1, 0, None
        close_at = None
        while k < len(text):
            c = text[k]
            if in_str:
                if c == "\\":
                    k += 1
                elif c == in_str:
                    in_str = None
            elif c in "'\"`":
                in_str = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    m = re.match(r"\}\s*\)\s*;", text[k:])
                    assert m, "整包 assign 结尾不是 });"
                    close_at = k
                    break
            k += 1
        assert close_at is not None, "整包 assign 括号不配平"
        inner = text[j + len(marker):close_at]
        out.append(";(function(){ const __add = {" + inner +
                   "}; for (const kk of Object.keys(__add)) Object.assign(DXC[kk], __add[kk]); })();")
        i = close_at + re.match(r"\}\s*\)\s*;", text[close_at:]).end()
    return "".join(out)


html = open(SRC).read()
data = open(DATA).read()
comp = open(os.path.join(_HERE, "df_components.js")).read()

pieces = [split_piece(bk) for bk in PIECES]
data += "\n" + "\n".join(s1 for s1, _ in pieces)
# 年级聚合：12 教材册片段 → 6 个年级入口（df1~df6，每册 6 线 + boss）——与数学/语文/英语/科学 6 tab 对齐；
# 读本册 dfd/dfg 由聚合尾部的排序块保序垫底
data += "\n" + open(os.path.join(_HERE, "df_aggregate.js")).read()
comp += "\n" + "\n".join(transform_comp(s2) for _, s2 in pieces)

lines = html.split("\n")

# --- 1. head（首条 <script> 行之前，标记切位——上游加行不错位）：改文案 ---
head = "\n".join(lines[:next(i for i, l in enumerate(lines) if l.strip() == "<script>")])
head = head.replace("<title>数学大冒险 · 小学</title>", "<title>道法大冒险 · 一到六年级</title>")
head = head.replace('<h1>数学<span class="hh">大冒险</span></h1>', '<h1>道法<span class="hh">大冒险</span></h1>')
head = head.replace(
    "题目每次不同：</b>计算题由随机生成器现场出题（每次玩数字都不一样），概念题选项顺序打乱——孩子背不住答案，只能真会。",
    "题目每次不同：</b>情境判断题由随机生成器现场出题（每次玩的情境和例子都不一样），道理题选项顺序打乱——孩子背不住答案，只能真会。")
head = head.replace(
    "说理题（为什么……）是掌握分水岭",
    "「为什么不能这样做/该怎么做」类说理题是掌握分水岭")

# --- 2. 引擎（「状态」注释头 → renderTabs 尾行，标记切位）：改学科耦合 ---
i0 = next(i for i, l in enumerate(lines) if l.strip() == "/* ================= 状态 ================= */")
i1 = max(i for i, l in enumerate(lines) if l.rstrip().endswith("renderTabs(); renderTrailsBox();"))
assert i0 < i1
engine = "\n" + "\n".join(lines[i0:i1 + 1])
assert engine.endswith("renderTabs(); renderTrailsBox();"), engine[-80:]
assert 'const LS_KEY = "aitutor_v2";' in engine
engine = engine.replace('const LS_KEY = "aitutor_v2";', 'const LS_KEY = "df_v1";')
# 学科导师：道法 = 小熊猫（道法课堂伴学形象；与科学 🐸 同为新增宠物，讲解卡/答题反馈先行）
mentor_old = 'const MENTOR = { icon: "🦊", name: "小狐狸" };'
assert engine.count(mentor_old) == 1, "MENTOR 定义行应恰好 1 处"
engine = engine.replace(mentor_old, 'const MENTOR = { icon: "🐼", name: "小熊猫" };')
# 旧版存档：道法首版无历史存档要迁（无 kx 式 MK 表）——只保留缺册补全防 totalStars 踩空
# （Arc file:// 首开白屏同族：旧档 books 键少于 BOOKS 时必须补齐）
old_v2ret = '  if (v2 && v2.books) return v2;'
assert engine.count(old_v2ret) == 1
engine = engine.replace(old_v2ret, '''  if (v2 && v2.books) {
    for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [] };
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
mig = 'if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = old.weak || []; }'
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# （徽章字母引擎已按 opts.length 自适应 ABCD，无需组装层替换）

# --- 3. boss 注册（14 册全量：每册全关卡混抽 10 题；读本册 Boss 口径与教材册一致） ---
boss_block = '''
/* ---------- 综合大阅兵（boss 关）：本册全关卡混排 10 题 ---------- */
// 本册全部普通主线的最后一关都拿到星才开（见 unlocked）
function pickFromBook(bk) {
  const keys = Object.keys(LEVELS).filter(k => k.startsWith(bk + ".") && !LEVELS[k].boss);
  const L = LEVELS[keys[Math.floor(Math.random() * keys.length)]];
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
