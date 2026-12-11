"use strict";
/* ============================================================
   语文大冒险 · 一年级（上册 + 下册）
   ai-tutor 三步法（知识地图→底层逻辑→反向测验）网页化
   教材底座：统编版语文一年级上下册（识字表 700 字 / 写字表 300 字 /
   拼音 13 课 / 笔画 20 种 / 偏旁 60+ / 古诗 10 首 / 日积月累 8 处）
   题目：集合抽取类生成器随机出题；知识点表述类精写静态、选项乱序
   ============================================================ */

/* ---------- 工具 ---------- */
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffleArr(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
// 生成乱序 choice 题（gen 用）：opts 全集数组，ansIdx 为正确项下标
function cQ(q, opts, ansIdx, hint) {
  const idx = shuffleArr(opts.map((_, i) => i));
  return { q, type: "choice", opts: idx.map(i => opts[i]), ans: idx.indexOf(ansIdx), hint };
}
// 静态 choice 题运行时乱序
function shuffleStatic(q) {
  if (q.type !== "choice") return q;
  const idx = shuffleArr(q.opts.map((_, i) => i));
  const out = { q: q.q, type: "choice", opts: idx.map(i => q.opts[i]), ans: idx.indexOf(q.ans), hint: q.hint };
  if (q.fig) out.fig = q.fig;
  return out;
}
// 干扰挑选：从候选池按「文本不重复」挑 n 个（防退化参数撞车）
function pickWrong(pool, seen, n) {
  const out = [];
  for (const w of shuffleArr(pool)) {
    if (seen.has(w)) continue;
    seen.add(w); out.push(w);
    if (out.length === n) break;
  }
  return out;
}
// 去调比较：mā 和 mǎ 视为同音（一年级同音异调极易混，干扰必须避开）
const bare = p => p.normalize("NFD").replace(/[̀-̏]/g, "");

/* ---------- 拼音资料库（统编版一上拼音单元） ---------- */
const YM_DAN = ["a", "o", "e", "i", "u", "ü"];
const YM_FU = ["ai", "ei", "ui", "ao", "ou", "iu", "ie", "üe", "er"];
const YM_BI = ["an", "en", "in", "un", "ün", "ang", "eng", "ing", "ong"];
const SM_ALL = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"];
const ZT_16 = ["zhi", "chi", "shi", "ri", "zi", "ci", "si", "yi", "wu", "yu", "ye", "yue", "yuan", "yin", "yun", "ying"];
// 四声认读音节库（四声形齐全、全是常用音节）
const SYL4 = [
  ["ma", ["mā", "má", "mǎ", "mà"]], ["ba", ["bā", "bá", "bǎ", "bà"]],
  ["di", ["dī", "dí", "dǐ", "dì"]], ["tu", ["tū", "tú", "tǔ", "tù"]],
  ["la", ["lā", "lá", "lǎ", "là"]], ["hu", ["hū", "hú", "hǔ", "hù"]],
  ["fa", ["fā", "fá", "fǎ", "fà"]], ["li", ["lī", "lí", "lǐ", "lì"]],
  ["bo", ["bō", "bó", "bǒ", "bò"]], ["mi", ["mī", "mí", "mǐ", "mì"]],
  ["ni", ["nī", "ní", "nǐ", "nì"]], ["du", ["dū", "dú", "dǔ", "dù"]],
];
const TONE_NAME = ["第一声", "第二声", "第三声", "第四声"];

/* ---------- 识字字库（教材识字表精选，读音均为唯一常用音） ---------- */
const ZI = [
  ["天", "tiān"], ["地", "dì"], ["人", "rén"], ["你", "nǐ"], ["我", "wǒ"], ["他", "tā"],
  ["水", "shuǐ"], ["火", "huǒ"], ["山", "shān"], ["石", "shí"], ["田", "tián"], ["禾", "hé"],
  ["马", "mǎ"], ["鸟", "niǎo"], ["虫", "chóng"], ["鱼", "yú"], ["云", "yún"], ["雪", "xuě"],
  ["风", "fēng"], ["花", "huā"], ["草", "cǎo"], ["树", "shù"], ["春", "chūn"], ["秋", "qiū"],
  ["口", "kǒu"], ["耳", "ěr"], ["目", "mù"], ["手", "shǒu"], ["足", "zú"], ["日", "rì"],
  ["月", "yuè"], ["上", "shàng"], ["下", "xià"], ["大", "dà"], ["小", "xiǎo"], ["多", "duō"],
  ["白", "bái"], ["黑", "hēi"], ["妈", "mā"], ["米", "mǐ"], ["土", "tǔ"], ["竹", "zhú"],
  ["牛", "niú"], ["羊", "yáng"], ["中", "zhōng"], ["出", "chū"], ["飞", "fēi"], ["开", "kāi"],
  ["门", "mén"], ["书", "shū"], ["笔", "bǐ"], ["坐", "zuò"], ["站", "zhàn"], ["雨", "yǔ"],
];

/* ---------- 数笔画字库（笔画数为教材规范） ---------- */
const BH_SHU = [
  ["一", 1, "横"], ["二", 2, "横、横"], ["三", 3, "横、横、横"],
  ["十", 2, "先横后竖"], ["人", 2, "先撇后捺"], ["口", 3, "竖、横折、横"],
  ["山", 3, "竖、竖折、竖"], ["木", 4, "横、竖、撇、捺"], ["火", 4, "点、撇、撇、捺"],
  ["水", 4, "竖钩、横撇、撇、捺"], ["月", 4, "先外后内再关门"], ["日", 4, "竖、横折、横、横"],
  ["田", 5, "先外后内再关门"], ["目", 5, "先外后内再关门"], ["云", 4, "横、横、撇折、点"],
  ["鸟", 5, "撇、横折钩、点、竖折折钩、横"], ["手", 4, "撇、横、横、竖钩"], ["心", 4, "点、卧钩、点、点"],
];

/* ---------- 偏旁 → 字 映射（归类题用，字均属该偏旁） ---------- */
const PP_ZI = [
  ["氵", "三点水", ["河", "湖", "江", "海", "池", "洗", "游", "洒"]],
  ["讠", "言字旁", ["说", "话", "语", "请", "让", "认", "讲", "读"]],
  ["木", "木字旁", ["树", "林", "村", "板", "桥", "桃", "松"]],
  ["艹", "草字头", ["花", "草", "节", "苗", "菜", "蓝"]],
  ["虫", "虫字旁", ["蚂", "蚁", "蜻", "蜓", "蛛", "蚪"]],
  ["扌", "提手旁", ["打", "拍", "拔", "扔", "摘", "推", "抱", "捉"]],
  ["足", "足字旁", ["跑", "跳", "踢", "蹦", "踏", "跟"]],
  ["亻", "单人旁", ["你", "们", "他", "伙", "伴", "位"]],
  ["忄", "竖心旁", ["快", "情", "怕", "惊", "悄"]],
  ["日", "日字旁", ["时", "晴", "明", "春", "晚", "晒"]],
  ["女", "女字旁", ["妈", "奶", "姐", "妹", "姑", "娘"]],
  ["口", "口字旁", ["叫", "吃", "唱", "听", "吹", "呀", "吧"]],
  ["鸟", "鸟字边", ["鸡", "鸭", "鹅", "鸦"]],
  ["犭", "反犬旁", ["猫", "狗", "狐", "狸", "猪", "猴"]],
  ["纟", "绞丝旁", ["红", "绿", "给", "细", "线"]],
  ["雨", "雨字头", ["雪", "霜", "雷"]],
  ["辶", "走之底", ["过", "这", "送", "远", "近", "连", "还", "追"]],
  ["火", "火字旁", ["烧", "炮", "灯", "烟"]],
];

/* ---------- 词语资料库 ---------- */
const LIANG = [
  ["匹", "马"], ["头", "牛"], ["只", "鸡"], ["条", "鱼"], ["朵", "花"], ["棵", "树"],
  ["座", "山"], ["册", "书"], ["支", "笔"], ["颗", "星"], ["辆", "车"], ["把", "伞"],
  ["双", "鞋"], ["群", "鸭"], ["片", "云"], ["条", "河"], ["件", "衣服"], ["架", "飞机"],
];
const FANYI = [
  ["大", "小"], ["上", "下"], ["长", "短"], ["高", "低"], ["多", "少"], ["黑", "白"],
  ["开", "关"], ["进", "出"], ["来", "去"], ["东", "西"], ["南", "北"], ["远", "近"],
  ["里", "外"], ["早", "晚"], ["好", "坏"],
];
const CI_LEI = [
  ["天气", ["雨", "雪", "风", "云", "雷"], ["马", "花", "树", "鱼"]],
  ["动物", ["猫", "狗", "鸟", "鱼", "虫"], ["雨", "花", "山", "月"]],
  ["植物", ["花", "草", "树", "苗"], ["猫", "雨", "车", "门"]],
  ["水果", ["桃", "李", "瓜", "果"], ["猫", "花", "山", "笔"]],
];

/* ---------- 古诗库（一年级上下册 10 首，原文全文） ---------- */
const SHI = [
  { t: "咏鹅", z: "骆宾王", l: ["鹅，鹅，鹅，", "曲项向天歌。", "白毛浮绿水，", "红掌拨清波。"] },
  { t: "江南", z: "汉乐府", l: ["江南可采莲，", "莲叶何田田。", "鱼戏莲叶间。"] },
  { t: "画", z: "王维", l: ["远看山有色，", "近听水无声。", "春去花还在，", "人来鸟不惊。"] },
  { t: "悯农（其二）", z: "李绅", l: ["锄禾日当午，", "汗滴禾下土。", "谁知盘中餐，", "粒粒皆辛苦。"] },
  { t: "风", z: "李峤", l: ["解落三秋叶，", "能开二月花。", "过江千尺浪，", "入竹万竿斜。"] },
  { t: "静夜思", z: "李白", l: ["床前明月光，", "疑是地上霜。", "举头望明月，", "低头思故乡。"] },
  { t: "池上", z: "白居易", l: ["小娃撑小艇，", "偷采白莲回。", "不解藏踪迹，", "浮萍一道开。"] },
  { t: "小池", z: "杨万里", l: ["泉眼无声惜细流，", "树阴照水爱晴柔。", "小荷才露尖尖角，", "早有蜻蜓立上头。"] },
  { t: "春晓", z: "孟浩然", l: ["春眠不觉晓，", "处处闻啼鸟。", "夜来风雨声，", "花落知多少。"] },
  { t: "赠汪伦", z: "李白", l: ["李白乘舟将欲行，", "忽闻岸上踏歌声。", "桃花潭水深千尺，", "不及汪伦送我情。"] },
];

/* ---------- 日积月累库 ---------- */
const YANYU = [
  ["一年之计在于春", "一日之计在于晨", "早上是一天里最宝贵的时光，就像春天是一年里最宝贵的一样"],
  ["朝霞不出门", "晚霞行千里", "早上看见朝霞，天可能要下雨别出门；傍晚看见晚霞，明天是好天可以出远门"],
  ["不知则问", "不能则学", "不懂就问，不会就学——这是《荀子》里教我们的学习方法"],
  ["种瓜得瓜", "种豆得豆", "付出什么努力，就收获什么结果"],
];
const DUIYUN = [
  ["云", "雨"], ["雪", "风"], ["花", "树"], ["鸟", "虫"], ["山清", "水秀"], ["柳绿", "桃红"],
];

/* ---------- 生成器库（集合抽取类随机出题） ---------- */
const GEN = {
  // 单韵母认读：正确项从单韵母抽，干扰从复韵母/鼻韵母抽（文本不重复）
  ymDan() {
    const t = pick(YM_DAN);
    const w = pickWrong([...YM_FU, ...YM_BI], new Set([t]), 3);
    return cQ("下面哪个是<b>单韵母</b>？", [t, ...w], 0,
      "单韵母只有 6 个：a、o、e、i、u、ü——数不多，一个个记牢。" + t + " 是其中之一；其他像 ai、an、ang 都是两个字母以上组成的，不是单韵母。");
  },
  // 复韵母认读
  ymFu() {
    const t = pick(YM_FU);
    const w = pickWrong([...YM_DAN, ...YM_BI], new Set([t]), 3);
    return cQ("下面哪个是<b>复韵母</b>？", [t, ...w], 0,
      "复韵母是由两个字母合起来一起发音的：ai、ei、ui、ao、ou、iu、ie、üe，还有特殊韵母 er，一共 9 个。" + t + " 是两个字母合成的，所以是复韵母。");
  },
  // 鼻韵母认读
  ymBi() {
    const qian = Math.random() < .5;
    const pool = qian ? YM_BI.slice(0, 5) : YM_BI.slice(5);
    const t = pick(pool);
    const w = pickWrong([...YM_DAN, ...YM_FU], new Set([t]), 3);
    return cQ(qian ? "下面哪个是<b>前鼻韵母</b>（带 n 尾巴）？" : "下面哪个是<b>后鼻韵母</b>（带 ng 尾巴）？", [t, ...w], 0,
      qian
        ? "前鼻韵母 5 个：an、en、in、un、ün——尾巴是短短的 n，发音时舌尖顶住上牙床。" + t + " 的尾巴是 n，是前鼻韵母。"
        : "后鼻韵母 4 个：ang、eng、ing、ong——尾巴是长长的 ng，发音时舌头往后缩。" + t + " 的尾巴是 ng，是后鼻韵母。");
  },
  // 声母认读：正确项从声母抽，干扰从韵母抽
  smRenshi() {
    const t = pick(SM_ALL);
    const w = pickWrong([...YM_DAN, ...YM_FU, ...YM_BI], new Set([t]), 3);
    return cQ("下面哪个是<b>声母</b>？", [t, ...w], 0,
      "声母一共 23 个：b p m f、d t n l、g k h、j q x、zh ch sh r、z c s，还有 y 和 w。" + t + " 站在音节开头，是声母家族的。");
  },
  // 平舌 / 翘舌分类
  smLeixing() {
    const qiao = Math.random() < .5;
    const t = qiao ? pick(["zh", "ch", "sh", "r"]) : pick(["z", "c", "s"]);
    return cQ(t + " 是<b>平舌音</b>还是<b>翘舌音</b>？",
      [qiao ? "翘舌音" : "平舌音", qiao ? "平舌音" : "翘舌音"], 0,
      qiao
        ? t + " 要把舌头<b>翘起来</b>卷着发音——zh、ch、sh、r 是翘舌音四兄弟。"
        : t + " 舌头放<b>平平</b>的就行——z、c、s 是平舌音三兄弟。");
  },
  // 四声认读：给带调音节选声调（4 选项 = 四声全集，天然不重复）
  toneRead() {
    const [base, forms] = pick(SYL4);
    const ti = rint(0, 3);
    return cQ(forms[ti] + " 是<b>第几声</b>？", TONE_NAME, ti,
      "声调小口诀：一声平（—），二声扬（／），三声拐弯（∨），四声降（＼）。" + forms[ti] + " 的调号是" + ["平平的", "向上扬的", "先降再升拐个弯的", "从高往下降的"][ti] + "，所以是" + TONE_NAME[ti] + "。");
  },
  // 标调位置：有 a 不放过（生成带 a 的音节）
  toneA() {
    const syl = pick([["dà", "a", "d"], ["tā", "a", "t"], ["bǎ", "a", "b"], ["kǎi", "a", "k"], ["huā", "a", "h"], ["shǎ", "a", "sh"]]);
    return cQ("音节 <b>" + syl[0] + "</b> 的声调标在哪个字母上？",
      [syl[1], syl[2], "都不标"], 0,
      "标调规则：<b>有 a 不放过，没 a 找 o e</b>。" + syl[0] + " 里有 a，调号就戴在 a 头上——帽子永远先给 a 戴！");
  },
  // 两拼法：声母 + 韵母 → 音节（KEPIN 限制干扰为真音节）
  pl2yin() {
    const INIT = [["b", "a", "ba"], ["p", "o", "po"], ["m", "a", "ma"], ["m", "o", "mo"], ["d", "u", "du"], ["t", "e", "te"], ["n", "a", "na"], ["l", "u", "lu"], ["g", "e", "ge"], ["k", "a", "ka"], ["h", "u", "hu"], ["f", "a", "fa"], ["b", "i", "bi"], ["d", "a", "da"], ["t", "a", "ta"], ["l", "e", "le"], ["g", "u", "gu"], ["h", "a", "ha"], ["p", "u", "pu"], ["k", "u", "ku"], ["n", "u", "nu"], ["f", "u", "fu"]];
    const KEPIN = { b: ["a", "o", "i", "u"], p: ["a", "o", "u"], m: ["a", "o", "i"], f: ["a", "u"], d: ["a", "i", "u", "e"], t: ["a", "e", "u"], n: ["a", "u", "i"], l: ["a", "e", "u", "i"], g: ["a", "e", "u"], k: ["a", "u"], h: ["a", "u", "e"] };
    const [s, y, r] = pick(INIT);
    const w1 = s + pick(KEPIN[s].filter(x => x !== y));               // 同声母换韵母（表内组合都是真音节）
    const ks = Object.keys(KEPIN).filter(k => k !== s && KEPIN[k].includes(y));
    const w2 = pick(ks) + y;                                          // 同韵母换声母
    const w = pickWrong([w1, w2], new Set([r]), 2);
    return cQ("拼一拼：<b>" + s + "—（" + s + "）　" + y + "（" + y + "）</b>→ 合起来是？",
      [r, ...w], 0,
      "前音轻短后音重，两音相连猛一碰：" + s + " 和 " + y + " 碰在一起，就是 " + r + "。");
  },
  // 三拼法：声母 + 介音 + 韵母（干扰 = 丢介音音节 + 池内互串，都是真音节）
  pl3yin() {
    const SAN = [["g", "u", "a", "gua"], ["h", "u", "a", "hua"], ["k", "u", "a", "kua"], ["g", "u", "o", "guo"], ["h", "u", "o", "huo"], ["d", "u", "o", "duo"], ["t", "u", "o", "tuo"], ["x", "i", "a", "xia"], ["j", "i", "a", "jia"], ["q", "i", "a", "qia"]];
    const [s, j, y, r] = pick(SAN);
    const w = pickWrong([s + y, pick(SAN.filter(x => x[3] !== r))[3]], new Set([r]), 2);
    return cQ("拼一拼（三拼音节）：<b>" + s + "—" + j + "—" + y + "</b> → ？",
      [r, ...w], 0,
      "三拼音节像夹心饼干：声母 " + s + " 是饼，中间的 " + j + " 是<b>介音</b>夹心，韵母 " + y + " 也是饼——三个连起来快速滑过，读成 " + r + "。中间的介音不能丢，丢了就变成 " + s + y + " 啦。");
  },
  // 整体认读 16 个：干扰用普通两拼音节
  zhengti() {
    const t = pick(ZT_16);
    const w = pickWrong(["ba", "ma", "po", "du", "te", "lu", "ge", "ka", "hu", "fa", "ni", "mo", "bo", "pa", "ti"], new Set([t]), 3);
    return cQ("下面哪个是<b>整体认读音节</b>？（不能拼读，要整体记）", [t, ...w], 0,
      "整体认读音节一共 16 个：zhi chi shi ri、zi ci si、yi wu yu、ye yue yuan、yin yun ying——它们是一个<b>整块</b>，直接读出来，不能拆开拼。" + t + " 就是整块读的；像 ba、ma 是声母和韵母<b>拼</b>出来的，不算整体认读。");
  },
  // 看字选音：目标字 + 干扰音（读音不能与目标同音，含异调）
  szPinyin() {
    const [z, p] = pick(ZI);
    const pool = ZI.filter(x => x[0] !== z && bare(x[1]) !== bare(p)).map(x => x[1]);
    const w = pickWrong(pool, new Set([p]), 3);
    return cQ("「<b style='font-size:30px'>" + z + "</b>」的读音是哪个？", [p, ...w], 0,
      z + " 读 " + p + "。小口诀：把字放进词语里读一读——比如「" + z + "」，音就出来了。");
  },
  // 看音选字：干扰字读音（去调）不能与目标相同
  szNi() {
    const [z, p] = pick(ZI);
    const pool = ZI.filter(x => x[0] !== z && bare(x[1]) !== bare(p)).map(x => x[0]);
    const w = pickWrong(pool, new Set([z]), 2);
    return cQ("哪个字读 <b>" + p + "</b>？",
      [z, ...w].map(x => "<b style='font-size:30px'>" + x + "</b>"), 0,
      p + " 就是「" + z + "」——想想「" + z + "」在哪个词里见过，比如喊一喊它的名字。");
  },
  // 数笔画：nums 题型
  bhShu() {
    const [z, n, tip] = pick(BH_SHU);
    return { q: "「<b style='font-size:34px'>" + z + "</b>」一共几笔？", type: "nums", ans: n, hint: tip + "——用手指在空中写一遍，写一笔数一数。" };
  },
  // 偏旁归类：给出例字，找同偏旁的伙伴（正确项 = 同表另一个字，干扰 = 他表字）
  ppGui() {
    const [fú, name, zis] = pick(PP_ZI);
    const t = pick(zis);
    const t2 = pick(zis.filter(x => x !== t));                        // 正确项：同偏旁另一个字（必存在）
    const others = PP_ZI.filter(x => x[0] !== fú);
    const wRaw = pickWrong(others.map(x => pick(x[2])), new Set([t, t2]), 2);
    const hint = "「" + t + "」戴的是<b>" + name + "</b>（" + fú + "）这顶帽子，「" + t2 + "」也戴着同一顶。" + wRaw.map(x => {
      const g = PP_ZI.find(y => y[2].includes(x));
      return g ? "「" + x + "」是" + g[1] + "（" + g[0] + "）家的。" : "";
    }).join("");
    return cQ("「<b style='font-size:28px'>" + t + "</b>」的偏旁是" + name + "（" + fú + "）。下面哪个字也是这个偏旁的伙伴？",
      [t2, ...wRaw], 0, hint);
  },
  // 量词填空
  cyLiang() {
    const [l, m] = pick(LIANG);
    const w = pickWrong(LIANG.filter(x => x[1] !== m).map(x => x[0]), new Set([l]), 3);
    return cQ("一（　）" + m + "——括号里填哪个量词？", [l, ...w], 0,
      "量词要对上号：我们说「一" + l + m + "」，不说「一" + w[0] + m + "」。读一读，顺口的那个就是对的！");
  },
  // 反义词
  cyFan() {
    const [a, b] = pick(FANYI);
    const w = pickWrong(FANYI.filter(x => x[0] !== a).flatMap(x => x), new Set([a, b]), 2);
    return cQ("「<b>" + a + "</b>」的反义词是什么？", [b, ...w], 0,
      "反义词就是意思相反的词：" + a + " 对 " + b + "。想想「天" + a + "了」反过来该怎么说。");
  },
  // 同类词圈选
  cyLei() {
    const [lei, goods, bads] = pick(CI_LEI);
    const t = pick(goods);
    const w = pickWrong(bads, new Set([t]), 2);
    return cQ("下面哪个词属于<b>" + lei + "</b>？", [t, ...w], 0,
      t + " 是" + lei + "——" + goods.join("、") + " 都是" + lei + "家族的；" + w.join("、") + " 不是。");
  },
  // 古诗接句：上句选下句，干扰句来自其他诗
  gsJie() {
    const s = pick(SHI);
    const li = rint(0, s.l.length - 2);
    const q = s.l[li], a = s.l[li + 1];
    const others = SHI.filter(x => x.t !== s.t).flatMap(x => x.l).filter(x => x !== q && x !== a);
    const w = pickWrong(others, new Set([a]), 2);
    return cQ("「<b>" + q + "</b>」的下一句是？", [a, ...w], 0,
      "《" + s.t + "》（" + s.z + "）整首连起来是：" + s.l.join("") + " ——多读两遍，画面感就出来了。");
  },
  // 诗题配作者
  gsZuozhe() {
    const s = pick(SHI);
    const w = pickWrong(SHI.filter(x => x.z !== s.z).map(x => x.z).filter((x, i, a2) => a2.indexOf(x) === i), new Set([s.z]), 2);
    return cQ("古诗《<b>" + s.t + "</b>》是谁写的？", [s.z, ...w], 0,
      "《" + s.t + "》的作者是<b>" + s.z + "</b>。第一句「" + s.l[0] + "」——想起第一句，作者也跟着想起来啦。");
  },
  // 谚语接句
  ljJie() {
    const [q, a, tip] = pick(YANYU);
    const others = YANYU.filter(x => x[0] !== q).map(x => x[1]);
    const w = pickWrong(others, new Set([a]), 2);
    return cQ("「<b>" + q + "</b>」的下一句是什么？", [a, ...w], 0, a + "——" + tip + "。");
  },
  // 对韵歌配对
  ljDuiyun() {
    const [a, b] = pick(DUIYUN);
    const w = pickWrong(DUIYUN.filter(x => x[0] !== a).flatMap(x => x), new Set([a, b]), 2);
    return cQ("对韵歌：「<b>" + a + "</b>」对什么？", [b, ...w], 0,
      "对韵歌要成对记：云对雨、雪对风、花对树、鸟对虫——" + a + " 的好搭档就是 " + b + "。");
  },
  // 综合大阅兵：全年级生成器混抽
  bossMix() {
    const pool = [GEN.ymDan, GEN.ymFu, GEN.ymBi, GEN.smRenshi, GEN.smLeixing, GEN.toneRead, GEN.toneA,
      GEN.pl2yin, GEN.pl3yin, GEN.zhengti, GEN.szPinyin, GEN.szNi, GEN.bhShu, GEN.ppGui,
      GEN.cyLiang, GEN.cyFan, GEN.cyLei, GEN.gsJie, GEN.gsZuozhe, GEN.ljJie, GEN.ljDuiyun];
    return pick(pool)();
  },
};
/* ============================================================
   年级数据 BOOKS（trails 引用 LEVELS 的 key）
   ============================================================ */
const BOOKS = {
  yw1: { name: "一年级", ready: true, sub: "拼音 · 识字 · 古诗 · 词语", trails: [] },
};
/* ---------- 一年级语文主线（上册 + 下册 合一册） ---------- */
BOOKS.yw1.trails = [
  { key: "ywt1", name: "🔤 韵母乐园", color: "var(--blue)", note: "单韵母 6 个是地基，复韵母、鼻韵母都是它们的组合", levels: ["yw1.ym1", "yw1.ym2", "yw1.ym3"] },
  { key: "ywt2", name: "🚂 声母火车", color: "var(--green)", note: "23 个声母是音节的开路车——平翘舌最容易搞混哦", levels: ["yw1.sm1", "yw1.sm2"] },
  { key: "ywt3", name: "🎵 声调音符", color: "var(--pink)", note: "一声平、二声扬、三声拐弯、四声降", levels: ["yw1.tn1", "yw1.tn2"] },
  { key: "ywt4", name: "🔗 拼读小桥", color: "var(--orange)", note: "声母韵母碰一碰，两拼三拼都过得去", levels: ["yw1.pl1", "yw1.pl2", "yw1.pl3"] },
  { key: "ywt5", name: "🌾 识字草原", color: "var(--green)", note: "一年级要认识 700 个字——先从这里常考的开始", levels: ["yw1.sz1", "yw1.sz2"] },
  { key: "ywt6", name: "✍️ 笔画小镇", color: "var(--blue)", note: "横竖撇捺点，笔顺有规则", levels: ["yw1.bh1", "yw1.bh2"] },
  { key: "ywt7", name: "🏮 偏旁家族", color: "var(--orange)", note: "偏旁是字的姓——同姓的字常常是一家人", levels: ["yw1.pp1", "yw1.pp2"] },
  { key: "ywt8", name: "🎈 词语乐园", color: "var(--pink)", note: "量词、反义词、找同类——说话准确的小秘密", levels: ["yw1.cy1", "yw1.cy2", "yw1.cy3"] },
  { key: "ywt9", name: "🏯 古诗城堡", color: "var(--gold)", note: "一年级 10 首古诗，一句接一句背下来", levels: ["yw1.gs1", "yw1.gs2"] },
  { key: "ywt10", name: "💎 积累宝库", color: "var(--gold)", note: "谚语、对韵歌——老祖宗留下的聪明话", levels: ["yw1.lj1", "yw1.lj2"] },
  { key: "ywtb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全年级混排 10 题——都拿下才算真正毕业这一册", levels: ["yw1.boss"] },
];
const LEVELS = {};

/* ---------- 韵母乐园 ---------- */
Object.assign(LEVELS, {
  "yw1.ym1": { icon: "🍎", name: "单韵母 a o e i u ü", trail: "ywt1",
    lesson: { tag: "底层逻辑 1", title: "6 个单韵母，发音嘴巴不动",
      say: "单韵母只有 6 个：<b>a、o、e、i、u、ü</b>。它们像 6 个<b>声音积木</b>——发音时嘴巴形状保持不变，声音又响又长。<br>张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e，牙齿对齐 i i i，嘴巴突出 u u u，像吹笛子 ü ü ü。",
      care: "小心：<b>ü 不是 u</b>！ü 头上戴两个小点像小鱼吐的泡泡。单韵母「数不多、个个是宝贝」，先把这 6 个记牢。",
      fig: "<div style='font-size:26px;text-align:center;letter-spacing:10px'><b>a o e i u ü</b></div><div style='text-align:center;margin-top:6px;font-size:16px'>张大嘴 😮 · 圆圆嘴 ⭕ · 扁扁嘴 ➖ · 齿对齐 😁 · 嘴突出 👄 · 鱼吐泡 🐟</div><div class='figcap'>发音时嘴巴形状不变——6 块声音积木，拼音大厦的第一层</div>" },
    quiz: [
      { gen: () => GEN.ymDan() }, { gen: () => GEN.ymDan() }, { gen: () => GEN.ymDan() },
      { q: "单韵母一共有几个？", type: "nums", ans: 6, hint: "a、o、e、i、u、ü——掰手指数一数，正好 6 个。" },
      { q: "下面哪个是单韵母？", type: "choice", opts: ["e", "ei", "en"], ans: 0, hint: "单韵母只有一个字母：e 是；ei、en 都是两个字母合成的。" },
    ] },
  "yw1.ym2": { icon: "🎯", name: "复韵母 ai ei ui ao ou iu ie üe er", trail: "ywt1",
    lesson: { tag: "底层逻辑 2", title: "两个字母合成一个音",
      say: "复韵母是<b>两个字母合起来发出一个音</b>：ai（阿姨的 a）、ei（欸）、ui（围巾的 ui）、ao（棉袄的 ao）、ou（海鸥）、iu（邮局）、ie（树叶 ie）、üe（月亮 üe）。<br>还有个特殊韵母 <b>er</b>——它不和任何声母拼，总自己出现（耳朵的 er）。",
      care: "小心：<b>复韵母发音嘴巴要「滑动」</b>——从第一个字母滑向第二个，像滑滑梯，不能分开读成两个音！",
      fig: "<div style='font-size:22px;text-align:center'>ai · ei · ui · ao · ou · iu · ie · üe · <b>er</b></div><div style='text-align:center;font-size:16px;margin-top:6px'>🛝 两个字母滑滑梯：a 滑向 i，嘴形在动，只出一个音</div><div class='figcap'>复韵母 9 个（含特殊韵母 er）——er 不拼声母，独来独往</div>" },
    quiz: [
      { gen: () => GEN.ymFu() }, { gen: () => GEN.ymFu() }, { gen: () => GEN.ymFu() },
      { q: "复韵母里的「特殊韵母」是哪个？它有什么特别？", type: "choice",
        opts: ["er——它不和任何声母相拼，总是自己出现", "ui——它最漂亮", "iu——它字母最少"], ans: 0,
        hint: "er 是特殊韵母：它从来不和声母拼，像「耳朵」的 er 一样独立出现。" },
      { q: "ai 是几个字母组成的？", type: "nums", ans: 2, hint: "a 和 i 两个字母合起来读一个音——这就是「复」韵母的复。" },
    ] },
  "yw1.ym3": { icon: "👃", name: "鼻韵母 an en in un ün ang eng ing ong", trail: "ywt1",
    lesson: { tag: "底层逻辑 3", title: "带 n 尾巴的韵母",
      say: "鼻韵母 = 韵母 + <b>鼻音尾巴</b>：<br><b>前鼻韵母 5 个</b>尾巴是 n：an、en、in、un、ün（舌尖顶住上牙，像关门轻轻「嗯」）；<br><b>后鼻韵母 4 个</b>尾巴是 ng：ang、eng、ing、ong（舌根抬起，声音从鼻子出来，像大钟「嗡」）。",
      care: "小心：分不清 an 和 ang？记住「<b>前 n 短、后 ng 长</b>」——ang 收尾时喉咙里像有个大钟在嗡嗡响！",
      fig: "<div style='font-size:20px;text-align:center'>前鼻：an · en · in · un · ün　<span style='color:#2e7d32'>🚪 轻轻关门「嗯」</span></div><div style='font-size:20px;text-align:center;margin-top:6px'>后鼻：ang · eng · ing · ong　<span style='color:#d9482e'>🔔 大钟嗡嗡「昂」</span></div><div class='figcap'>n 短 ng 长：尾巴不同，鼻音长短也不同</div>" },
    quiz: [
      { gen: () => GEN.ymBi() }, { gen: () => GEN.ymBi() }, { gen: () => GEN.ymBi() },
      { q: "后鼻韵母一共有几个？", type: "nums", ans: 4, hint: "ang、eng、ing、ong——数一数，4 个，个个带长长的 ng 尾巴。" },
      { q: "an 和 ang 的尾巴有什么不同？", type: "choice",
        opts: ["an 尾巴是 n（短），ang 尾巴是 ng（长）", "一样长", "an 的尾巴更长"], ans: 0,
        hint: "an 的尾巴短短的 n；ang 的尾巴是 ng，读起来长长的像钟声「昂——」。" },
    ] },
});

/* ---------- 声母火车 ---------- */
Object.assign(LEVELS, {
  "yw1.sm1": { icon: "🚂", name: "认识 23 个声母", trail: "ywt2",
    lesson: { tag: "底层逻辑 1", title: "声母是音节的开路车",
      say: "声母站在<b>音节的最前面</b>，一共 23 个：<br>b p m f（嘴唇音）→ d t n l（舌尖顶上牙）→ g k h（喉咙音）→ j q x（舌头放平）→ zh ch sh r（翘舌）→ z c s（平舌）→ y w（两个小哑巴，只带路不发声）。",
      care: "小心：<b>声母自己读不响</b>——它必须拉着一个韵母才能发出完整的音节，像火车头拖着车厢跑。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🚂 b p m f ＋ d t n l<br>🚋 g k h ＋ j q x ＋ zh ch sh r<br>🚋 z c s ＋ y w　<span style='color:#999'>共 23 个声母</span></div><div class='figcap'>声母 = 火车头（开头），韵母 = 车厢（响亮部分）</div>" },
    quiz: [
      { gen: () => GEN.smRenshi() }, { gen: () => GEN.smRenshi() }, { gen: () => GEN.smRenshi() },
      { q: "声母一共有几个？", type: "nums", ans: 23, hint: "b p m f、d t n l、g k h、j q x、zh ch sh r、z c s，加上 y 和 w——一共 23 个。" },
      { q: "下面哪个是声母？", type: "choice", opts: ["m", "ma", "mai"], ans: 0, hint: "m 是声母（火车头）；ma、mai 都是声母加韵母拼成的音节（整列火车）。" },
    ] },
  "yw1.sm2": { icon: "👅", name: "平舌音与翘舌音", trail: "ywt2",
    lesson: { tag: "底层逻辑 2", title: "舌头放平还是翘起来",
      say: "<b>平舌音 3 兄弟</b>：z、c、s——舌头<b>放平</b>，轻轻发音，像蛇「嘶嘶」。<br><b>翘舌音 4 兄弟</b>：zh、ch、sh、r——舌尖<b>翘起来</b>顶住上牙床，像「知了」叫。<br>南方小朋友最容易把「四」说成「是」——就是这对兄弟在捣乱！",
      care: "小心：<b>照镜子练</b>——发 zh ch sh r 时舌尖要翘起来碰到上牙床；发 z c s 时舌头平平的别翘！",
      fig: "<div style='display:flex;gap:26px;justify-content:center;font-size:26px'><span>👅 z c s<br><span style='font-size:15px;color:#2e7d32'>舌头放平</span></span><span>👅⬆️ zh ch sh r<br><span style='font-size:15px;color:#d9482e'>舌尖翘起</span></span></div><div class='figcap'>平舌三兄弟、翘舌四兄弟——对镜子练，看舌位</div>" },
    quiz: [
      { gen: () => GEN.smLeixing() }, { gen: () => GEN.smLeixing() }, { gen: () => GEN.smLeixing() },
      { q: "翘舌音有几个兄弟？", type: "nums", ans: 4, hint: "zh、ch、sh、r——翘舌四兄弟。" },
      { q: "「四」和「是」，哪个是翘舌音开头的字？", type: "choice", opts: ["是（shì）", "四（sì）", "都是"], ans: 0, hint: "「是」开头是 sh——翘舌；「四」开头是 s——平舌。舌头翘不翘，一听就知道。" },
    ] },
});

/* ---------- 声调音符 ---------- */
Object.assign(LEVELS, {
  "yw1.tn1": { icon: "🎵", name: "四声：一声平二声扬", trail: "ywt3",
    lesson: { tag: "底层逻辑 1", title: "四个调号，四种唱法",
      say: "同样的 m—a，戴上不同的调号帽子，就是不同的字：<br><b>一声平</b> mā（—，妈妈）· <b>二声扬</b> má（／，麻花）· <b>三声拐弯</b> mǎ（∨，骑马）· <b>四声降</b> mà（＼，骂人）。<br>声调是汉语的<b>魔法帽子</b>——帽子不同，意思全变！",
      care: "小心：三声最难读——要<b>先降下去再升上来</b>，读「拐弯」的感觉。可以用手势帮忙：手画 ∨。",
      fig: "<div style='font-size:22px;text-align:center;letter-spacing:6px'>mā（—平）　má（／扬）　mǎ（∨拐弯）　mà（＼降）</div><div style='text-align:center;font-size:15px;margin-top:6px'>妈 👩 · 麻 🌿 · 马 🐴 · 骂 😠</div><div class='figcap'>同一串字母，帽子不同就是不同的字——声调是汉语的魔法</div>" },
    quiz: [
      { gen: () => GEN.toneRead() }, { gen: () => GEN.toneRead() }, { gen: () => GEN.toneRead() },
      { q: "「第二声」的调号长什么样、怎么读？", type: "choice",
        opts: ["／——从低往高扬上去", "——平平稳稳", "＼——从高往低降"], ans: 0,
        hint: "二声像上坡：／，声音从低往高扬——「扬」就是往上的意思。" },
      { q: "mǎ 是第几声？", type: "choice", opts: ["第三声", "第一声", "第四声"], ans: 0, hint: "调号是 ∨，先降再升拐个弯——第三声。小马的马。" },
    ] },
  "yw1.tn2": { icon: "🎩", name: "标调规则：有 a 不放过", trail: "ywt3",
    lesson: { tag: "底层逻辑 2", title: "帽子给谁戴？有 a 不放过",
      say: "调号帽子戴给谁？背口诀：<br><b>有 a 不放过，没 a 找 o e，i u 并列标在后。</b><br>dà（a 戴）· guó（没 a，o 戴）· mèi（没 a 没 o e……找 e）· liù（i u 并列，标在后面的 u）。",
      care: "小心：<b>i 戴帽子要点就擦掉</b>——i 的点被调号「吃」掉了：dì 的 i 上只有调号没有点。ui、iu 并列时标在后面那个。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>有 a 不放过 → d<b>à</b> ✅<br>没 a 找 o e → g<b>uó</b> · m<b>èi</b><br>i u 并列标在后 → l<b>iù</b>（标 u）· g<b>uī</b>（标 i）</div><div class='figcap'>帽子优先级：a 最优先，o e 第二，i u 并列给后面的戴</div>" },
    quiz: [
      { gen: () => GEN.toneA() }, { gen: () => GEN.toneA() }, { gen: () => GEN.toneA() },
      { q: "liū 应该把调号标给谁？", type: "choice", opts: ["u（i u 并列标在后）", "i（i 最先）", "l"], ans: 0, hint: "口诀最后一句：i u 并列标在后——liū 的帽子给 u 戴。" },
      { q: "guó 的调号为什么标在 o 上？", type: "choice",
        opts: ["有 a 不放过，没 a 找 o e——u 和 o 里没有 a，就找 o", "随便标的", "因为 o 最好看"], ans: 0, hint: "guo 里没有 a，按口诀「没 a 找 o e」——o 在，帽子就给 o。" },
    ] },
});

/* ---------- 拼读小桥 ---------- */
Object.assign(LEVELS, {
  "yw1.pl1": { icon: "🌉", name: "两拼音节", trail: "ywt4",
    lesson: { tag: "底层逻辑 1", title: "前音轻短后音重，两音相连猛一碰",
      say: "两拼音 = 声母 + 韵母：b—a→ba。<br>口诀：<b>前音（声母）读得轻又短，后音（韵母）读得响亮</b>，然后两个音「猛一碰」，合成一个音节 ba（爸）。<br>把声母读重了会变成 b-o-a 三个音，就不像话啦。",
      care: "小心：<b>别把声母读成 bō pē</b>（教学里叫「呼读」）——声母要读得又轻又短，像轻轻推一下韵母。",
      fig: "<div style='font-size:22px;text-align:center'><b>b</b>（轻）＋<b>a</b>（响）→ 碰！→ <b style='color:#d9482e'>ba</b>（爸）</div><div style='text-align:center;font-size:15px;margin-top:6px'>🚂 车头轻推 + 车厢响亮 = 一列火车 ba</div><div class='figcap'>前音轻短后音重，两音相连猛一碰</div>" },
    quiz: [
      { gen: () => GEN.pl2yin() }, { gen: () => GEN.pl2yin() }, { gen: () => GEN.pl2yin() },
      { q: "拼「d—a」时，声母 d 应该读得？", type: "choice",
        opts: ["又轻又短，然后和 a 一碰合成 da", "又重又长", "先读三遍 d 再读 a"], ans: 0,
        hint: "口诀「前音轻短后音重」——声母轻轻带过，韵母读响亮，两音一碰就是 da。" },
      { gen: () => GEN.pl2yin() },
    ] },
  "yw1.pl2": { icon: "🍪", name: "三拼音节与介音", trail: "ywt4",
    lesson: { tag: "底层逻辑 2", title: "夹心饼干：声母 + 介音 + 韵母",
      say: "三拼音节像<b>夹心饼干</b>：g—u—a→gua（瓜）。<br>中间的 <b>u（或 i）叫介音</b>——它是夹心，连接声母和韵母，读得又轻又快地滑过去。<br>口诀：<b>声轻、介快、韵母响</b>——三音连读，一滑而过。",
      care: "小心：<b>介音不能丢</b>！gua 丢了 u 变 ga（嘎），意思就错了。常见的介音有 i 和 u。",
      fig: "<div style='font-size:22px;text-align:center'>🍪 <b>g</b>（声轻）＋ <b>u</b>（介快）＋ <b>a</b>（韵响）→ gua 瓜 🍉</div><div class='figcap'>三拼音节 = 夹心饼干：介音是夹心，丢了就变味</div>" },
    quiz: [
      { gen: () => GEN.pl3yin() }, { gen: () => GEN.pl3yin() }, { gen: () => GEN.pl3yin() },
      { q: "三拼音节 gua 中间的 u 叫什么？", type: "choice", opts: ["介音（夹心）", "声母", "整体认读"], ans: 0, hint: "夹在声母和韵母中间的 u（或 i）叫介音——像夹心饼干的心。" },
      { q: "拼三拼音节的口诀是？", type: "choice",
        opts: ["声轻、介快、韵母响", "大声喊三遍", "一个一个慢慢读"], ans: 0,
        hint: "声母读轻、介音读快、韵母读响——三个音滑过去连成一个 gua。" },
    ] },
  "yw1.pl3": { icon: "🧱", name: "整体认读音节 16 个", trail: "ywt4",
    lesson: { tag: "底层逻辑 3", title: "16 个整块，不许拆开拼",
      say: "有 16 个音节很特殊——它们是<b>整块的砖</b>，直接读，<b>不能拆开拼</b>：<br>zhi chi shi ri · zi ci si（翘平舌系列）· yi wu yu · ye yue yuan · yin yun ying。<br>比如 yuan，你没法用 y+u+an 拼出它——要把它当一整块记下来。",
      care: "小心：<b>yi、wu、yu 是 i u ü 穿上大 Y W 的衣服</b>——i 自己站不住要加 y 变 yi；ü 跟 y 走要擦点变 yu！",
      fig: "<div style='font-size:18px;text-align:center;line-height:1.9'>zhi chi shi ri · zi ci si<br>yi wu yu · ye yue yuan · yin yun ying<br><span style='color:#999'>（16 个，整块读，不拆拼）</span></div><div class='figcap'>🧱 16 块整砖：见到就整块读出来，别拆开拼</div>" },
    quiz: [
      { gen: () => GEN.zhengti() }, { gen: () => GEN.zhengti() }, { gen: () => GEN.zhengti() },
      { q: "整体认读音节一共几个？", type: "nums", ans: 16, hint: "zhi chi shi ri、zi ci si、yi wu yu、ye yue yuan、yin yun ying——数一数 16 个。" },
      { q: "yu 是怎么来的？", type: "choice",
        opts: ["ü 跟 y 走时擦掉两点变 yu", "u 和 y 拼出来的", "u 加点变成 yu"], ans: 0,
        hint: "ü 跟 y 一起走要擦掉两点——所以 yu 其实是 ü 穿上了 y 衣服。" },
    ] },
});

/* ---------- 识字草原 ---------- */
Object.assign(LEVELS, {
  "yw1.sz1": { icon: "🌾", name: "识字入门：字音对对碰", trail: "ywt5",
    lesson: { tag: "底层逻辑 1", title: "字和音，一对好朋友",
      say: "每个汉字都有自己的读音。记字有三个妙招：<br>1️⃣ <b>放进词语读</b>——「花」读 huā，想想「花朵」；<br>2️⃣ <b>看偏旁猜意思</b>——三点水的字多和水有关；<br>3️⃣ <b>和形近字比一比</b>——「鸟」和「乌」差一个点：鸟有眼睛（点），乌鸦太黑看不见眼睛。",
      care: "小心：<b>同音字会捣乱</b>——「东 dōng」和「冬 dōng」读音一样，是两个不同的字！所以读音要和字的样子<b>手拉手</b>一起记。",
      fig: "<div style='font-size:24px;text-align:center'>🐦 鸟（有点）· 🐦‍⬛ 乌（没点）</div><div style='text-align:center;font-size:16px;margin-top:4px'>把字放进词语读：「花」→ 花朵 huā</div><div class='figcap'>形近字找不同，同音字分清楚——字和音手拉手</div>" },
    quiz: [
      { gen: () => GEN.szPinyin() }, { gen: () => GEN.szNi() }, { gen: () => GEN.szPinyin() },
      { gen: () => GEN.szNi() }, { gen: () => GEN.szPinyin() },
    ] },
  "yw1.sz2": { icon: "🌻", name: "识字进阶：火眼金睛认字", trail: "ywt5",
    lesson: { tag: "底层逻辑 2", title: "越多字认识，书越读越顺",
      say: "一年级要认识 <b>700 个字</b>（上册 300 + 下册 400），会写 300 个。识字多的孩子读书像跑步，识字少的孩子读书像爬坡。<br>认新字就用「<b>见字问三遍</b>」：它读什么？它戴什么偏旁？它在哪个词里见过？",
      care: "小心：<b>别死记硬背</b>——把新字放到故事、招牌、包装盒上去认，见得多了自然就熟了，这叫「语境识字」。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>📖 上册 300 字 ＋ 下册 400 字 = <b>700 个字朋友</b><br>🔍 见字问三遍：读什么？什么偏旁？哪里见过？</div><div class='figcap'>识字 700，写字 300——一年级毕业的字库目标</div>" },
    quiz: [
      { gen: () => GEN.szNi() }, { gen: () => GEN.szPinyin() }, { gen: () => GEN.szNi() },
      { gen: () => GEN.szPinyin() }, { q: "一年级要认识多少个字？", type: "nums", ans: 700, hint: "上册 300 个，下册 400 个，一共 700 个字朋友。" },
    ] },
});

/* ---------- 笔画小镇 ---------- */
Object.assign(LEVELS, {
  "yw1.bh1": { icon: "📏", name: "基本笔画名称", trail: "ywt6",
    lesson: { tag: "认一认", title: "笔画是字的零件",
      say: "汉字由<b>笔画</b>搭成，就像积木由零件搭成。基本笔画：<br><b>横（一）竖（丨）撇（丿）捺（㇏）点（丶）</b>是五大件；加上<b>提（㇀）</b>和各种「拐弯的」：横折（𠃍）、竖钩（亅）、竖弯钩（乚）。<br>写「十」字 = 一横 + 一竖，两个零件。",
      care: "小心：<b>横要平、竖要直</b>——横不能写成斜坡，竖不能写成歪杆。撇捺像屋顶两边：撇往左下，捺往右下。",
      fig: "<div style='font-size:26px;text-align:center;letter-spacing:14px'>一（横）　丨（竖）　丿（撇）　㇏（捺）　丶（点）</div><div style='font-size:22px;text-align:center;margin-top:8px'>十 ＝ 一 ＋ 丨</div><div class='figcap'>横竖撇捺点是五大件——笔画是字的零件</div>" },
    quiz: [
      { q: "「丿」这个笔画叫什么？", type: "choice", opts: ["撇", "捺", "竖"], ans: 0, hint: "从右上往左下斜斜地下来，像大象鼻子——这是撇。" },
      { q: "「㇏」这个笔画叫什么？", type: "choice", opts: ["捺", "撇", "横"], ans: 0, hint: "从左上往右下「踩一脚」再出锋——这是捺，和撇是一对。" },
      { q: "「丨」这个笔画叫什么？", type: "choice", opts: ["竖", "横", "点"], ans: 0, hint: "直直地从上往下——这是竖。横要平，竖要直！" },
      { q: "「丶」这个笔画叫什么？", type: "choice", opts: ["点", "提", "竖"], ans: 0, hint: "轻轻一点像雨滴——这是点。点可以往右下也可以往左下。" },
      { q: "写「十」字要用几笔？", type: "nums", ans: 2, hint: "一横 + 一竖 = 2 笔。先横后竖哦。" },
    ] },
  "yw1.bh2": { icon: "🪜", name: "笔顺规则", trail: "ywt6",
    lesson: { tag: "底层逻辑", title: "先写哪笔有规矩",
      say: "写字按笔顺写，又快又好看。五大规则：<br>1️⃣ <b>先横后竖</b>（十：一→丨）2️⃣ <b>先撇后捺</b>（人：丿→㇏）<br>3️⃣ <b>从上到下</b>（三）4️⃣ <b>从左到右</b>（川）<br>5️⃣ <b>先外后内再关门</b>（月、田：先框，再里面，最后一横封口）。",
      care: "小心：<b>全包围的字要「关门」</b>——田、日、目，最后一笔都是里面的横，先把门关上才算写完！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>十：先横后竖　　人：先撇后捺<br>三：从上到下　　川：从左到右<br>田：先外后内<b>再关门</b> 🚪</div><div class='figcap'>五大笔顺规则——按规矩写，字才站得稳</div>" },
    quiz: [
      { q: "写「十」字，先写哪一笔？", type: "choice", opts: ["先写横，再写竖（先横后竖）", "先写竖，再写横", "随便哪笔都行"], ans: 0, hint: "规则一：先横后竖——十，先一横落地，再一竖站直。" },
      { q: "写「人」字，先写哪一笔？", type: "choice", opts: ["先写撇，再写捺（先撇后捺）", "先写捺", "一起写"], ans: 0, hint: "规则二：先撇后捺——人，先迈左腿（撇），再迈右腿（捺）。" },
      { q: "「田」字的最后一笔是？", type: "choice",
        opts: ["里面的一横（先外后内，最后关门）", "竖", "外面的横"], ans: 0,
        hint: "规则五：先外后内再关门——田字先写方框，再写里面，最后一横像把门关上。" },
      { q: "「三」字的笔顺规则是？", type: "choice", opts: ["从上到下", "从下到上", "先中间后两边"], ans: 0, hint: "三：最上面的横先写，一横一横往下——从上到下。" },
      { gen: () => GEN.bhShu() },
    ] },
});

/* ---------- 偏旁家族 ---------- */
Object.assign(LEVELS, {
  "yw1.pp1": { icon: "🏮", name: "认识常见偏旁", trail: "ywt7",
    lesson: { tag: "认一认", title: "偏旁是字的「帽子」",
      say: "很多字戴着一样的帽子：<b>三点水（氵）</b>的字和水有关（江河湖海）；<b>提手旁（扌）</b>和手有关（打拍抱捉）；<b>口字旁（口）</b>和嘴有关（叫吃唱）；<b>木字旁（木）</b>和树有关（树林桥）。<br>认识偏旁，就能<b>猜出字的意思</b>——这是识字的魔法钥匙！",
      care: "小心：偏旁位置会变——三点水在左边，草字头在上边，走之底在下面。帽子戴哪儿都还是那顶帽子！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💧 氵：江 河 海 洗<br>✋ 扌：打 拍 抱 捉<br>👄 口：叫 吃 唱<br>🌳 木：树 林 桥</div><div class='figcap'>偏旁是字的帽子——看帽子猜意思</div>" },
    quiz: [
      { q: "三点水（氵）的字，大多和什么有关？", type: "choice", opts: ["水", "火", "手"], ans: 0, hint: "三点水就是小水滴——江河湖海洗，都和水有关。" },
      { q: "「打、拍、抱、捉」都戴什么偏旁？", type: "choice", opts: ["提手旁（扌）", "口字旁（口）", "木字旁（木）"], ans: 0, hint: "这些动作都要用手——提手旁（扌）就是「手」变成的偏旁。" },
      { q: "「树、林、桥」的偏旁是？", type: "choice", opts: ["木字旁", "草字头", "三点水"], ans: 0, hint: "树和桥都是木头做的——木字旁（木）的字大多和树、木头有关。" },
      { q: "「叫、吃、唱」为什么都有口字旁？", type: "choice",
        opts: ["这些动作都要用嘴（口）", "它们都很好吃", "没有任何原因"], ans: 0,
        hint: "叫是用嘴喊，吃是用嘴吃，唱是用嘴唱——口字旁（口）就是嘴巴变的。" },
      { gen: () => GEN.ppGui() },
    ] },
  "yw1.pp2": { icon: "👨‍👩‍👧‍👦", name: "偏旁归类：找家人", trail: "ywt7",
    lesson: { tag: "底层逻辑", title: "同偏旁的字是一家",
      say: "同一个偏旁的字就像<b>一家人</b>，意思常常相关：<br>虫字旁住着<b>昆虫</b>（蚂蚁、蜻蜓、蜘蛛）；鸟字边住着<b>鸟类</b>（鸡鸭鹅）；反犬旁住着<b>兽类</b>（猫狗猪猴）。<br>认出一个字戴什么帽子，就能猜出它的<b>家族和意思</b>。",
      care: "小心：别只看形状猜——「晴」戴日字旁（和太阳有关），不是三点水！先看清楚帽子再归类。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🐛 虫字旁：蚂蚁 蜻蜓 蜘蛛<br>🐦 鸟字边：鸡 鸭 鹅<br>🐶 反犬旁：猫 狗 猪 猴</div><div class='figcap'>偏旁是家族的姓——同姓的字住在一起</div>" },
    quiz: [
      { gen: () => GEN.ppGui() }, { gen: () => GEN.ppGui() }, { gen: () => GEN.ppGui() },
      { q: "「蜻蜓」两个字为什么都是虫字旁？", type: "choice",
        opts: ["蜻蜓是昆虫，虫字旁的字和虫有关", "巧合", "因为它们会飞"], ans: 0,
        hint: "蜻蜓是昆虫家族的——虫字旁（虫）就是它们家的姓。蚂蚁、蜘蛛也都戴这个帽子。" },
      { gen: () => GEN.ppGui() },
    ] },
});

/* ---------- 词语乐园 ---------- */
Object.assign(LEVELS, {
  "yw1.cy1": { icon: "🎈", name: "量词对对碰", trail: "ywt8",
    lesson: { tag: "底层逻辑 1", title: "量词要和东西配对",
      say: "说东西要用<b>量词</b>：一<b>匹</b>马、一<b>头</b>牛、一<b>只</b>鸡、一<b>条</b>鱼、一<b>朵</b>花、一<b>棵</b>树、一<b>座</b>山。<br>量词像<b>衣服</b>——什么身材穿什么衣服：马穿「匹」，牛穿「头」，不能乱穿，说「一匹牛」就闹笑话啦。",
      care: "小心：同一种东西有时能换量词，但意思会变——「一<b>群</b>鸭」是很多只，「一<b>只</b>鸭」是一只。量词还告诉你<b>数量</b>信息呢！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🐴 一匹马　🐂 一头牛　🐔 一只鸡<br>🐟 一条鱼　🌸 一朵花　🌳 一棵树　⛰️ 一座山</div><div class='figcap'>量词是东西的衣服——匹、头、只、条、朵、棵、座，各穿各的</div>" },
    quiz: [
      { gen: () => GEN.cyLiang() }, { gen: () => GEN.cyLiang() }, { gen: () => GEN.cyLiang() },
      { gen: () => GEN.cyLiang() }, { gen: () => GEN.cyLiang() },
    ] },
  "yw1.cy2": { icon: "🔄", name: "反义词：相反配对", trail: "ywt8",
    lesson: { tag: "底层逻辑 2", title: "意思相反，词语成对",
      say: "反义词是<b>意思相反的词</b>，总是成对出现：大—小、上—下、长—短、多—少、黑—白、开—关、来—去、远—近。<br>「天亮了」对「天黑了」——一个意思翻个面，就是它的反义词。",
      care: "小心：<b>反义词要在同一类里找</b>——「大」的反义词是「小」（都是大小类），不是「红」！先想这个词说的是哪方面，再翻个面。",
      fig: "<div style='font-size:21px;text-align:center;line-height:1.9'>🐘 大 ↔ 🐭 小　⬆️ 上 ↔ ⬇️ 下<br> ↔ 短　⬛ 黑 ↔ ⬜ 白</div><div class='figcap'>反义词像镜子的两边——照出完全相反的意思</div>" },
    quiz: [
      { gen: () => GEN.cyFan() }, { gen: () => GEN.cyFan() }, { gen: () => GEN.cyFan() },
      { gen: () => GEN.cyFan() }, { q: "「进」的反义词是什么？", type: "choice", opts: ["出", "来", "去"], ans: 0, hint: "进门 ↔ 出门——进的反义词是出，一进一出。" },
    ] },
  "yw1.cy3": { icon: "🧺", name: "词语分类：找同类", trail: "ywt8",
    lesson: { tag: "底层逻辑 3", title: "词语也有自己的家",
      say: "词语可以按<b>类别</b>归家：动物家（猫狗鸟鱼虫）、植物家（花草树苗）、天气家（雨雪风云雷）、水果家（桃李瓜果）。<br>分类是整理知识的大本领——超市货架、图书馆书架，都是把同类放一起。",
      care: "小心：<b>有的词住两家</b>——「鱼」是动物，也是食物；看问题问的是哪一面。分类标准不同，家就不同。",
      fig: "<div style='font-size:18px;text-align:center;line-height:2'>🏠 动物家：猫 狗 鸟 鱼 虫<br>🌱 植物家：花 草 树 苗<br>🌦️ 天气家：雨 雪 风 云 雷</div><div class='figcap'>词语分类——把同类请进同一个家</div>" },
    quiz: [
      { gen: () => GEN.cyLei() }, { gen: () => GEN.cyLei() }, { gen: () => GEN.cyLei() },
      { q: "「雨、雪、风、云」都是什么类？", type: "choice", opts: ["天气", "动物", "植物"], ans: 0, hint: "它们都住在天上——天气家族的成员。" },
      { gen: () => GEN.cyLei() },
    ] },
});

/* ---------- 古诗城堡 ---------- */
Object.assign(LEVELS, {
  "yw1.gs1": { icon: "🏯", name: "上册古诗五首", trail: "ywt9",
    lesson: { tag: "背一背", title: "《咏鹅》《画》《悯农》《风》《江南》",
      say: "一年级上册有 5 首诗：<br>🦢《咏鹅》（骆宾王 7 岁写的！）：白毛浮绿水，红掌拨清波。<br>🖼️《画》：远看山有色，近听水无声。<br>🌾《悯农》（李绅）：谁知盘中餐，粒粒皆辛苦。<br>🍃《风》（李峤）：解落三秋叶，能开二月花。<br>🐟《江南》：江南可采莲，莲叶何田田。",
      care: "小心：<b>背诗抓画面</b>——咏鹅想白鹅浮水，悯农想农民锄禾。脑子里有画，句子就忘不掉！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🦢 咏鹅·骆宾王　🖼️ 画　🌾 悯农·李绅<br>🍃 风·李峤　🐟 江南·汉乐府</div><div class='figcap'>上册 5 首——每首脑子里存一幅画</div>" },
    quiz: [
      { gen: () => GEN.gsJie() }, { gen: () => GEN.gsJie() }, { gen: () => GEN.gsZuozhe() },
      { gen: () => GEN.gsJie() }, { gen: () => GEN.gsZuozhe() },
    ] },
  "yw1.gs2": { icon: "🌙", name: "下册古诗五首", trail: "ywt9",
    lesson: { tag: "背一背", title: "《静夜思》《池上》《小池》《春晓》《赠汪伦》",
      say: "一年级下册又有 5 首：<br>🌙《静夜思》（李白）：举头望明月，低头思故乡。<br>🛶《池上》（白居易）：小娃撑小艇，偷采白莲回。<br>蜻《小池》（杨万里）：小荷才露尖尖角，早有蜻蜓立上头。<br>🐦《春晓》（孟浩然）：春眠不觉晓，处处闻啼鸟。<br>💛《赠汪伦》（李白）：桃花潭水深千尺，不及汪伦送我情。",
      care: "小心：<b>李白有两首</b>——静夜思和赠汪伦都是他写的，别只记一首的作者！送别朋友的汪伦情、望月想家的静夜思，画面完全不同。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌙 静夜思·李白　🛶 池上·白居易　蜻 小池·杨万里<br>🐦 春晓·孟浩然　💛 赠汪伦·李白</div><div class='figcap'>下册 5 首——李白一个人占两首</div>" },
    quiz: [
      { gen: () => GEN.gsJie() }, { gen: () => GEN.gsJie() }, { gen: () => GEN.gsZuozhe() },
      { gen: () => GEN.gsJie() }, { gen: () => GEN.gsZuozhe() },
    ] },
});

/* ---------- 积累宝库 ---------- */
Object.assign(LEVELS, {
  "yw1.lj1": { icon: "💎", name: "谚语接龙", trail: "ywt10",
    lesson: { tag: "记一记", title: "老祖宗的聪明话",
      say: "谚语是<b>一句顶一万句</b>的聪明话：<br>🌅 一年之计在于春，<b>一日之计在于晨</b>——早晨最宝贵。<br>🌤️ 朝霞不出门，<b>晚霞行千里</b>——看霞识天气。<br>❓ 不知则问，<b>不能则学</b>——不懂就问不会就学。<br>🌱 种瓜得瓜，<b>种豆得豆</b>——付出才有收获。",
      care: "小心：<b>谚语要成对记</b>——只记半句不算会！想上半句时下半句能自动蹦出来，才算真记住。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌅 一年之计在于春 ↔ 一日之计在于晨<br>🌤️ 朝霞不出门 ↔ 晚霞行千里<br>❓ 不知则问 ↔ 不能则学</div><div class='figcap'>谚语成对出现——前半句是问题，后半句是答案</div>" },
    quiz: [
      { gen: () => GEN.ljJie() }, { gen: () => GEN.ljJie() }, { gen: () => GEN.ljJie() },
      { q: "「朝霞不出门」的下一句是什么？", type: "choice",
        opts: ["晚霞行千里", "早睡早起身体好", "一年之计在于春"], ans: 0,
        hint: "早上朝霞满天可能要下雨别出门；傍晚晚霞漂亮，明天好天能走千里路。" },
      { gen: () => GEN.ljJie() },
    ] },
  "yw1.lj2": { icon: "🎶", name: "对韵歌与春天词语", trail: "ywt10",
    lesson: { tag: "记一记", title: "云对雨，雪对风",
      say: "《对韵歌》是对联的启蒙：<b>云对雨，雪对风，花对树，鸟对虫，山清对水秀，柳绿对桃红</b>——字数一样、类别相对，读起来像唱歌。<br>描写春天的词也要记一组：<b>春回大地、万物复苏、柳绿花红、莺歌燕舞、百花齐放、百鸟争鸣</b>。",
      care: "小心：<b>「对」的两边要同类</b>——云对雨（都是天气）、花对树（都是植物）；要是「云对猫」就闹笑话了。对韵歌练的就是<b>分类的语感</b>！",
      fig: "<div style='font-size:18px;text-align:center;line-height:1.9'>☁️ 云对雨　❄️ 雪对风　🌸 花对树<br>🐦 鸟对虫　⛰️ 山清对水秀　🌳 柳绿对桃红</div><div class='figcap'>对韵歌：字数相同、类别相对——汉语的音乐感</div>" },
    quiz: [
      { gen: () => GEN.ljDuiyun() }, { gen: () => GEN.ljDuiyun() }, { gen: () => GEN.ljDuiyun() },
      { q: "「莺歌燕舞」是什么季节的成语？", type: "choice", opts: ["春天", "冬天", "秋天"], ans: 0, hint: "黄莺唱歌燕子跳舞——春天暖和了它们才出来活动，是描写春天的词。" },
      { q: "对韵歌里「山清」对什么？", type: "choice", opts: ["水秀", "桃红", "柳绿"], ans: 0, hint: "山清对水秀——山和水是一对，清和秀是一对，整整齐齐。" },
    ] },
});

/* ---------- 综合大阅兵（boss）----------
   由组装层注册：pickFromBook("yw1") 从全部关卡混抽 10 题（含静态题），见 HTML 装配段 */
