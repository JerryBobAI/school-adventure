#!/usr/bin/env python3
"""组装 科学大冒险.html：数学版骨架(head+引擎) + 数据层(二上试水 + 11 册片段) + 组件层

片段协议（src/kx_book_spec.md）：每个 kx_book_<册>.js 单文件两节，
  §1 数据层（资料池/BOOKS/KGENP/LEVELS）拼进 data 段，
  §2 组件层（KXC 配置）拼进 comp 段。
§2 的整包 Object.assign(KXC, { flip: {...} }) 会被 transform_comp 转成按 kind 分发的
IIFE（for kk of keys → Object.assign(KXC[kk], ...)）——kind 级 assign 会整包替换
注册表冲掉其他册组件（2026-12-12 一下册实锤），转换后原对象文本零改动。
"""
import os
import re

_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
SRC = os.path.join(_ROOT, "小学数学大冒险.html")
DATA = os.path.join(_HERE, "kx_data.js")
OUT = os.path.join(_ROOT, "科学大冒险.html")
PIECES = ["kx1a", "kx1b", "kx2b", "kx3a", "kx3b", "kx4a", "kx4b", "kx5a", "kx5b", "kx6a", "kx6b"]
S2_ANCHOR = "/* ===== §2 组件层"


def split_piece(bk):
    src = open(os.path.join(_HERE, f"kx_book_{bk}.js")).read()
    assert src.count(S2_ANCHOR) == 1, f"{bk}: §2 锚点应恰好 1 处，实际 {src.count(S2_ANCHOR)}"
    s1, s2 = src.split(S2_ANCHOR)
    return s1, S2_ANCHOR + s2


def transform_comp(text):
    """把整包 Object.assign(KXC, {...}) 转成按 kind 分发；per-kind 形态原样保留。"""
    marker = "Object.assign(KXC, {"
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
                   "}; for (const kk of Object.keys(__add)) Object.assign(KXC[kk], __add[kk]); })();")
        i = close_at + re.match(r"\}\s*\)\s*;", text[close_at:]).end()
    return "".join(out)


html = open(SRC).read()
data = open(DATA).read()
comp = open(os.path.join(_HERE, "kx_components.js")).read()

pieces = [split_piece(bk) for bk in PIECES]
data += "\n" + "\n".join(s1 for s1, _ in pieces)
# 年级聚合：12 册片段 → 6 个年级入口（kx1~kx6，每册 6 线 + boss）——与数学/语文/英语 6 tab 对齐
data += "\n" + open(os.path.join(_HERE, "kx_aggregate.js")).read()
comp += "\n" + "\n".join(transform_comp(s2) for _, s2 in pieces)

lines = html.split("\n")

# --- 1. head（首条 <script> 行之前，标记切位——上游加行不错位）：改文案 ---
head = "\n".join(lines[:next(i for i, l in enumerate(lines) if l.strip() == "<script>")])
head = head.replace("<title>数学大冒险 · 小学</title>", "<title>科学大冒险 · 一到六年级</title>")
head = head.replace('<h1>数学<span class="hh">大冒险</span></h1>', '<h1>科学<span class="hh">大冒险</span></h1>')
head = head.replace(
    "题目每次不同：</b>计算题由随机生成器现场出题（每次玩数字都不一样），概念题选项顺序打乱——孩子背不住答案，只能真会。",
    "题目每次不同：</b>情境题由随机生成器现场出题（每次玩主角和例子都不一样），知识点题选项顺序打乱——孩子背不住答案，只能真会。")
head = head.replace(
    "说理题（为什么……）是掌握分水岭",
    "「为什么叶子倒了/食物来自哪」类说理题是掌握分水岭")

# --- 2. 引擎（「状态」注释头 → renderTabs 尾行，标记切位）：改学科耦合 ---
i0 = next(i for i, l in enumerate(lines) if l.strip() == "/* ================= 状态 ================= */")
i1 = max(i for i, l in enumerate(lines) if l.rstrip().endswith("renderTabs(); renderTrailsBox();"))
assert i0 < i1
engine = "\n" + "\n".join(lines[i0:i1 + 1])
assert engine.endswith("renderTabs(); renderTrailsBox();"), engine[-80:]
assert 'const LS_KEY = "aitutor_v2";' in engine
engine = engine.replace('const LS_KEY = "aitutor_v2";', 'const LS_KEY = "kx_v1";')
# 学科导师：科学 = 小青蛙（蝌蚪变青蛙的科学课经典意象；牧场暂无科学宠物，讲解卡/答题反馈先行）
mentor_old = 'const MENTOR = { icon: "🦊", name: "小狐狸" };'
assert engine.count(mentor_old) == 1, "MENTOR 定义行应恰好 1 处"
engine = engine.replace(mentor_old, 'const MENTOR = { icon: "🐸", name: "小青蛙" };')
# 旧版存档迁移 + 补全：① 12 册旧档（kx1a/kx1b/…关卡键）迁到聚合年级 kx1~kx6（试水版 kx2 星保留）
# ② 缺册补全防 totalStars 踩空（Arc file:// 首开白屏同族）
# ③ 学习者模型 v1（2026-12-14）：引擎 load 的归一化块随骨架下发，组装层在迁移后追加 LM.norm 归一
#    （锚点 = 数学引擎现 v2 块全文；typeof 守卫防畸形条目在 load 期炸——非对象条目由 startReview alive 过滤顺手清）
old_v2ret = '''  if (v2 && v2.books) {
    const d = LM.today(); // 旧条目归一化（v2ret 模式：老档一键补 due 字段，进度不丢）
    for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [], skipped: {} }; // 缺册补全防 totalStars 踩空（旧版单册档遇多册版实锤）
    for (const b of Object.keys(v2.books)) (v2.books[b].weak || []).forEach(w => LM.norm(w, d));
    return v2;
  }'''
assert engine.count(old_v2ret) == 1
engine = engine.replace(old_v2ret, '''  if (v2 && v2.books) {
    const MK = { kx1a: "kx1", kx1b: "kx1", kx2b: "kx2", kx3a: "kx3", kx3b: "kx3", kx4a: "kx4", kx4b: "kx4", kx5a: "kx5", kx5b: "kx5", kx6a: "kx6", kx6b: "kx6" };
    if (MK[v2.lastBook]) v2.lastBook = MK[v2.lastBook];
    const fixK = k => { const m = String(k).match(/^kx(\\d)[ab]\\.(.+)$/); return m ? "kx" + m[1] + "." + m[2] : k; };
    for (const [ok, nk] of Object.entries(MK)) {
      const ob = v2.books[ok]; if (!ob) continue;
      const nb = v2.books[nk] || (v2.books[nk] = { stars: {}, weak: [], skipped: {} });
      for (const [sk, sv] of Object.entries(ob.stars || {})) nb.stars[fixK(sk)] = sv;
      nb.weak = [...(nb.weak || []), ...(ob.weak || []).map(fixK)];
      delete v2.books[ok];
    }
    const d = LM.today(); // 旧条目归一化（学习者模型 v1：老档一键补 due 字段，进度不丢）
    for (const b of Object.keys(BOOKS)) if (!v2.books[b]) v2.books[b] = { stars: {}, weak: [], skipped: {} };
    for (const b of Object.keys(v2.books)) (v2.books[b].weak || []).forEach(w => { if (w && typeof w === "object") LM.norm(w, d); });
    return v2;
  }''')
assert 'const s = { lastBook: "g2", books: {} };' in engine
engine = engine.replace('const s = { lastBook: "g2", books: {} };', 'const s = { lastBook: "kx1", books: {} };')
assert 'state.lastBook : "g2";' in engine
engine = engine.replace('state.lastBook : "g2";', 'state.lastBook : "kx1";')
# 低年级册（一年级上下）识字量有限 → 自动朗读讲解与题目（原 g1 分支语义；聚合后一年级 = kx1）
assert engine.count('curBook === "g1"') == 2
engine = engine.replace('curBook === "g1"', '(curBook === "kx1")')
# 学科版 BOOKS 无 g2：数学旧进度迁移行会把 undefined.stars 写崩（2026-12-12 Arc file:// 首开白屏实锤）
mig = "if (old && old.stars) { s.books.g2.stars = old.stars; s.books.g2.weak = (old.weak || []).map(w => LM.norm(JSON.parse(JSON.stringify(w)), LM.today())); }"
assert engine.count(mig) == 1
engine = engine.replace(mig, '// 学科版不迁移数学进度（s.books 里没有 g2）')
# （徽章字母引擎已按 opts.length 自适应 ABCD，无需组装层替换）

# --- 3. boss 注册（12 册全量：每册全关卡混抽 10 题） ---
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
  lesson: { tag: "毕业时刻", title: BOOKS[bk].name + "科学大检阅",
    say: `${BOOKS[bk].sub}——<b>${BOOKS[bk].trails.filter(t => !t.boss).length} 条主线全通关</b>，才能进这道大门。<br>10 道题从本册全部关卡随机抽，每次都不同。全对拿 3 星，你就是<b>${BOOKS[bk].name}科学小博士</b>！`,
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
