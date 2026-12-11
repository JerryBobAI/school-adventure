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

/* ---------- 2-6 年级册定义（统编版口径，每册 9 条主线 + 1 条 boss 线） ---------- */
BOOKS.yw2 = { name: "二年级", ready: true, sub: "多音字 · 形近字 · 部首表义 · 近反义词 · 词语仿写", trails: [] };
BOOKS.yw2.trails = [
  { key: "yw2t1", name: "🔊 多音字起步", color: "var(--blue)", note: "同一个字在不同的词里读音不同——放进词语里定音", levels: ["yw2.duo1", "yw2.duo2"] },
  { key: "yw2t2", name: "👯形近字家族", color: "var(--pink)", note: "声旁相同、偏旁不同——看偏旁定字", levels: ["yw2.xj1", "yw2.xj2"] },
  { key: "yw2t3", name: "🏮 部首猜意思", color: "var(--orange)", note: "偏旁是字的姓——看帽子猜意思", levels: ["yw2.bs1", "yw2.bs2"] },
  { key: "yw2t4", name: "🎈 量词拓展", color: "var(--green)", note: "一（幅）画、一（艘）船——量词继续配对", levels: ["yw2.lc1", "yw2.lc2"] },
  { key: "yw2t5", name: "🔄 反义词进阶", color: "var(--blue)", note: "谦虚对骄傲，诚实对虚假——成对记", levels: ["yw2.fy1", "yw2.fy2"] },
  { key: "yw2t6", name: "🤝 近义词起步", color: "var(--pink)", note: "美丽≈漂亮，高兴≈开心——手拉手的词", levels: ["yw2.jy1", "yw2.jy2"] },
  { key: "yw2t7", name: "🏯 古诗城堡", color: "var(--gold)", note: "二年级 10 首古诗：登鹳雀楼、望庐山瀑布、村居……", levels: ["yw2.gs1", "yw2.gs2"] },
  { key: "yw2t8", name: "💎 日积月累", color: "var(--gold)", note: "谚语与对联——灯不拨不亮，理不辨不明", levels: ["yw2.lj1", "yw2.lj2"] },
  { key: "yw2t9", name: "🧩 词语仿写", color: "var(--orange)", note: "AABB、ABAC、又A又B——照样子写词语", levels: ["yw2.cf1", "yw2.cf2"] },
  { key: "yw2tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["yw2.boss"] },
];
BOOKS.yw3 = { name: "三年级", ready: true, sub: "查字典 · 多音字 · 的地得 · 比喻 · 文言入门", trails: [] };
BOOKS.yw3.trails = [
  { key: "yw3t1", name: "📖 查字典·音序", color: "var(--blue)", note: "音序 = 拼音首字母大写——字典第一把钥匙", levels: ["yw3.cx1", "yw3.cx2"] },
  { key: "yw3t2", name: "🔍 查字典·部首", color: "var(--orange)", note: "先查部首再数笔画——字典第二把钥匙", levels: ["yw3.bs1", "yw3.bs2"] },
  { key: "yw3t3", name: "🔊 多音字词组定位", color: "var(--pink)", note: "弯曲 qū 与歌曲 qǔ——放进词组辨读音", levels: ["yw3.duo1", "yw3.duo2"] },
  { key: "yw3t4", name: "👯辨字填空", color: "var(--blue)", note: "暮幕墓、辩辨辫——同音形近字分清楚", levels: ["yw3.xj1", "yw3.xj2"] },
  { key: "yw3t5", name: "🎯 的地得", color: "var(--green)", note: "名词前的、动词前的地、动词后的得", levels: ["yw3.dd1", "yw3.dd2"] },
  { key: "yw3t6", name: "🤝 近反义词", color: "var(--pink)", note: "近义词手拉手，反义词翻个面", levels: ["yw3.jf1", "yw3.jf2"] },
  { key: "yw3t7", name: "✨ 修辞·比喻", color: "var(--orange)", note: "像字句不全是比喻——本体喻体要不同类", levels: ["yw3.by1", "yw3.by2"] },
  { key: "yw3t8", name: "📜 文言入门", color: "var(--gold)", note: "《司马光》《守株待兔》——第一次读古文", levels: ["yw3.wy1", "yw3.wy2"] },
  { key: "yw3t9", name: "🏯 古诗理解", color: "var(--gold)", note: "山行、望天门山、九月九日忆山东兄弟……", levels: ["yw3.gs1", "yw3.gs2"] },
  { key: "yw3tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["yw3.boss"] },
];
BOOKS.yw4 = { name: "四年级", ready: true, sub: "多音字 · 拟人 · 把被句 · 病句 · 文言", trails: [] };
BOOKS.yw4.trails = [
  { key: "yw4t1", name: "🔊 多音字大满贯", color: "var(--blue)", note: "人参 shēn 与参加 cān——高频多音字一次记牢", levels: ["yw4.duo1", "yw4.duo2"] },
  { key: "yw4t2", name: "👯形近字三级跳", color: "var(--pink)", note: "钩沟构、译泽择——偏旁决定意思", levels: ["yw4.xj1", "yw4.xj2"] },
  { key: "yw4t3", name: "✨ 修辞·拟人", color: "var(--orange)", note: "让花儿微笑、星星眨眼——把东西当人写", levels: ["yw4.nr1", "yw4.nr2"] },
  { key: "yw4t4", name: "🔀 把字句被字句", color: "var(--green)", note: "谁把什么怎么样 ⇄ 什么被谁怎么样", levels: ["yw4.bb1", "yw4.bb2"] },
  { key: "yw4t5", name: "🩹 病句门诊", color: "var(--blue)", note: "成分残缺、用词不当——给句子治病", levels: ["yw4.bj1", "yw4.bj2"] },
  { key: "yw4t6", name: "📜 文言字义", color: "var(--gold)", note: "王戎不取道旁李、囊萤夜读、铁杵成针", levels: ["yw4.wy1", "yw4.wy2"] },
  { key: "yw4t7", name: "🤝 近反义词深化", color: "var(--pink)", note: "敏捷对迟钝，陌生对熟悉", levels: ["yw4.jf1", "yw4.jf2"] },
  { key: "yw4t8", name: "🏯 古诗理解", color: "var(--gold)", note: "题西林壁、出塞、暮江吟……", levels: ["yw4.gs1", "yw4.gs2"] },
  { key: "yw4t9", name: "💎 日积月累", color: "var(--gold)", note: "读书破万卷，下笔如有神", levels: ["yw4.lj1", "yw4.lj2"] },
  { key: "yw4tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["yw4.boss"] },
];
BOOKS.yw5 = { name: "五年级", ready: true, sub: "文言进阶 · 修辞识别 · 句式转换 · 病句", trails: [] };
BOOKS.yw5.trails = [
  { key: "yw5t1", name: "📜 文言字义进阶", color: "var(--gold)", note: "自相矛盾、杨氏之子、古人谈读书", levels: ["yw5.wy1", "yw5.wy2"] },
  { key: "yw5t2", name: "✨ 修辞识别", color: "var(--orange)", note: "比喻拟人排比夸张——四种手法一眼辨认", levels: ["yw5.xc1", "yw5.xc2"] },
  { key: "yw5t3", name: "🔀 句式转换", color: "var(--green)", note: "把字句被字句继续互换练", levels: ["yw5.bb1", "yw5.bb2"] },
  { key: "yw5t4", name: "🩹 病句门诊进阶", color: "var(--blue)", note: "重复啰嗦、词序颠倒——对症下药", levels: ["yw5.bj1", "yw5.bj2"] },
  { key: "yw5t5", name: "🤝 近反义词综合", color: "var(--pink)", note: "深奥对浅显，渊博对浅薄", levels: ["yw5.jf1", "yw5.jf2"] },
  { key: "yw5t6", name: "🔊 多音字综合", color: "var(--blue)", note: "效率 lǜ 与率领 shuài——书面口语分开记", levels: ["yw5.duo1", "yw5.duo2"] },
  { key: "yw5t7", name: "🏯 古诗理解", color: "var(--gold)", note: "示儿、题临安邸、枫桥夜泊……", levels: ["yw5.gs1", "yw5.gs2"] },
  { key: "yw5t8", name: "💎 日积月累", color: "var(--gold)", note: "敏而好学，不耻下问——《论语》", levels: ["yw5.lj1", "yw5.lj2"] },
  { key: "yw5t9", name: "👯易错字辨析", color: "var(--orange)", note: "慕幕暮、祥详抗杭——五年级易混字", levels: ["yw5.xj1", "yw5.xj2"] },
  { key: "yw5tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["yw5.boss"] },
];
BOOKS.yw6 = { name: "六年级", ready: true, sub: "文言综合 · 古诗 · 修辞 · 句式 · 小学总复习", trails: [] };
BOOKS.yw6.trails = [
  { key: "yw6t1", name: "📜 文言文综合", color: "var(--gold)", note: "伯牙鼓琴、两小儿辩日、学弈——小升初文言", levels: ["yw6.wy1", "yw6.wy2"] },
  { key: "yw6t2", name: "🏯 古诗理解综合", color: "var(--gold)", note: "石灰吟、竹石、泊船瓜洲、长歌行……", levels: ["yw6.gs1", "yw6.gs2"] },
  { key: "yw6t3", name: "✨ 修辞综合", color: "var(--orange)", note: "四种修辞混在一起辨", levels: ["yw6.xc1", "yw6.xc2"] },
  { key: "yw6t4", name: "🔀 句式转换综合", color: "var(--green)", note: "把被句互换不丢分", levels: ["yw6.bb1", "yw6.bb2"] },
  { key: "yw6t5", name: "🤝 近反义词总复习", color: "var(--pink)", note: "郑重对轻率，果断对犹豫", levels: ["yw6.jf1", "yw6.jf2"] },
  { key: "yw6t6", name: "🔊 多音字总复习", color: "var(--blue)", note: "星宿 xiù、含情脉脉 mò——易错音最后过一遍", levels: ["yw6.duo1", "yw6.duo2"] },
  { key: "yw6t7", name: "👯易错字总复习", color: "var(--orange)", note: "裁栽载、竟境镜——形近字收官", levels: ["yw6.xj1", "yw6.xj2"] },
  { key: "yw6t8", name: "💎 日积月累", color: "var(--gold)", note: "鞠躬尽瘁，死而后已——小学最后的积累", levels: ["yw6.lj1", "yw6.lj2"] },
  { key: "yw6t9", name: "🩹 病句综合", color: "var(--blue)", note: "前后矛盾、分类不当——小学病句全类型", levels: ["yw6.bj1", "yw6.bj2"] },
  { key: "yw6tb", name: "🏁 综合大阅兵", color: "var(--gold)", boss: true, note: "全册混排 10 题——都拿下才算真正毕业这一册", levels: ["yw6.boss"] },
];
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

/* ---------- 二年级主线 ---------- */
Object.assign(LEVELS, {
  "yw2.duo1": { icon: "🔊", name: "多音字初见", trail: "yw2t1",
    lesson: { tag: "底层逻辑 1", title: "一个字，多个读音",
      say: "有的字很「多才多艺」——在不同词语里读音不同：<br><b>长</b>：很<b>长</b> cháng 的头发 / <b>长</b> zhǎng 大了；<br><b>乐</b>：<b>乐</b> lè 快 / 音<b>乐</b> yuè；<br><b>只</b>：一<b>只</b> zhī 鸟 / <b>只</b> zhǐ 有。<br>多音字不怕多，怕乱——记住它是「一词一音」。",
      care: "小心：<b>别背孤立的单字</b>！把多音字放进词语里记：想起「长大」就想起 zhǎng，想起「长短」就想起 cháng。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📏 长短 cháng ↔ 长大 zhǎng<br>🎵 快乐 lè ↔ 音乐 yuè<br>🐦 一只鸟 zhī ↔ 只有 zhǐ</div><div class='figcap'>多音字 = 一字多音——词语变了，读音跟着变</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO2) }, { gen: () => GENP.duoP(DUO2) }, { gen: () => GENP.duoP(DUO2) },
      { q: "「音乐」的「乐」读什么？", type: "choice", opts: ["yuè", "lè", "yuē"], ans: 0, hint: "快乐、乐趣的乐读 lè；音乐、乐曲的乐读 yuè——「音乐」是艺术，读 yuè。" },
      { gen: () => GENP.duoP(DUO2) },
    ] },
  "yw2.duo2": { icon: "🎭", name: "多音字变变变", trail: "yw2t1",
    lesson: { tag: "底层逻辑 2", title: "放进词语里定音",
      say: "定音三步法：1️⃣ 读词语（不是读单字）2️⃣ 想意思（种 zhǒng 子是名词「种子」，种 zhòng 树是动作）3️⃣ 定读音。<br>像「觉」：睡<b>觉</b> jiào 是睡一觉，<b>觉</b> jué 得是感觉——意思不同，音就不同。",
      care: "小心：<b>「还书」不是 hái</b>——还 hái 是「还有」，还 huán 是「归还」。把词语大声读出来，嘴巴比脑子更早知道答案。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌱 种子 zhǒng（名词）→ 种树 zhòng（动作）<br>😴 睡觉 jiào → 觉得 jué（感觉）<br>📚 还书 huán（归还）→ 还有 hái</div><div class='figcap'>一词一音——先读词，再想意思，最后定音</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO2) }, { gen: () => GENP.duoP(DUO2) }, { gen: () => GENP.duoP(DUO2) },
      { gen: () => GENP.duoP(DUO2) },
      { q: "「种树」的「种」应该读？", type: "choice", opts: ["zhòng", "zhǒng", "zǒng"], ans: 0, hint: "「种子」是名词读 zhǒng；「种树」是动作（栽种）读 zhòng。" },
    ] },
  "yw2.xj1": { icon: "👯", name: "青字家族", trail: "yw2t2",
    lesson: { tag: "底层逻辑 1", title: "一个声旁，生出一窝字",
      say: "「青」加上不同的偏旁，就生出一窝「青字宝宝」：<br>💧 加三点水 = <b>清</b>（清水）；🗣️ 加言字旁 = <b>请</b>（请坐）；<br>☀️ 加日字旁 = <b>晴</b>（晴天）；❤️ 加竖心旁 = <b>情</b>（心情）。<br><b>偏旁管意思，声旁管读音</b>——都读 qing，但意思全看偏旁！",
      care: "小心：<b>别只看读音猜字</b>——清清晴都读 qīng，写哪个要看意思：水干净用三点水的清，太阳出来用日字旁的晴。",
      fig: "<div style='font-size:20px;text-align:center;line-height:1.9'>💧氵+青=清（清水）　🗣️讠+青=请（请坐）<br>☀️日+青=晴（晴天）　❤️忄+青=情（心情）</div><div class='figcap'>声旁表音、偏旁表义——青字家族五兄弟</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ2) }, { gen: () => GENP.xjP(XJ2) }, { gen: () => GENP.xjP(XJ2) },
      { q: "「明天天气很晴朗」的「晴」为什么是日字旁？", type: "choice",
        opts: ["晴天有太阳，日字旁表示和太阳有关", "随便选的", "因为青是日字旁"], ans: 0,
        hint: "太阳出来才是晴天——日字旁的字和太阳有关：晴、晒、时。" },
      { gen: () => GENP.xjP(XJ2) },
    ] },
  "yw2.xj2": { icon: "🔍", name: "偏旁定字", trail: "yw2t2",
    lesson: { tag: "底层逻辑 2", title: "看偏旁，选对字",
      say: "填空选字的秘诀：<b>先读句子想意思，再看偏旁定字形</b>。<br>「小鱼吐出一串水（　）」——水泡和水有关 → 三点水的<b>泡</b>；<br>「运动会上我最喜欢（　）步」——跑步用脚 → 足字旁的<b>跑</b>；<br>「我张开双臂（　）住妈妈」——用手抱 → 提手旁的<b>抱</b>。",
      care: "小心：<b>形近字就爱混淆视听</b>——抱包跑炮泡都读 bao/pao，考的就是你知不知道偏旁的意思！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🤗 双臂环住 → 提手旁的抱<br>👟 用脚蹬地 → 足字旁的跑<br>💧 和水有关 → 三点水的泡</div><div class='figcap'>读句想意 → 看偏旁 → 定字——三步选字法</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ2) }, { gen: () => GENP.xjP(XJ2) }, { gen: () => GENP.xjP(XJ2) },
      { gen: () => GENP.xjP(XJ2) },
      { q: "「开口己、半口已、闭口巳」——「已经」的「已」是？", type: "choice", opts: ["半开口", "全开口", "闭口"], ans: 0, hint: "已经的已，左边封一半——半开口。口诀跟着字形走。" },
    ] },
  "yw2.bs1": { icon: "🏮", name: "看帽子猜意思", trail: "yw2t2",
    lesson: { tag: "底层逻辑 1", title: "偏旁是意思的密码",
      say: "偏旁会「泄露」字的意思：<br>💰 <b>金字旁（钅）</b>：铜、锋、钉——和金属有关；<br>🍚 <b>食字旁（饣）</b>：饭、糕、饿——和食物有关；<br>👗 <b>衣字旁（衤）</b>：裙、袜、被——和衣服有关；<br>🏠 <b>穴宝盖（穴）</b>：窝、窟、窗——和洞穴、孔洞有关。",
      care: "小心：<b>衤和礻只差一点</b>！衣字旁（衤）有两点（裙袜），示字旁（礻）只有一点（神礼）——衣服穿在身，两点才够暖。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💰 钅：铜 锋 钉<br>🍚 饣：饭 糕 饿<br>👗 衤：裙 袜 被<br>🕳️ 穴：窝 窟 窗</div><div class='figcap'>偏旁是意思的密码——看帽子，猜意思</div>" },
    quiz: [
      { gen: () => GENP.bsP(BS2) }, { gen: () => GENP.bsP(BS2) }, { gen: () => GENP.bsP(BS2) },
      { q: "「裙」「袜」都戴衣字旁（衤），说明它们和什么有关？", type: "choice", opts: ["衣服", "神仙", "食物"], ans: 0, hint: "裙子和袜子都是衣服——衣字旁（衤）管穿戴。" },
      { gen: () => GENP.bsP(BS2) },
    ] },
  "yw2.bs2": { icon: "🕵️", name: "偏旁大侦探", trail: "yw2t2",
    lesson: { tag: "底层逻辑 2", title: "用偏旁猜生字",
      say: "遇到不认识的字，偏旁就是你的侦探线索：<br>看见「钻」——金字旁，八成和金属有关（钻头是金属）；<br>看见「糕」——食字旁，和吃的有关（米糕）；<br>看见「窟」——穴宝盖，和洞有关（窟窿）。<br><b>认字一半靠偏旁</b>——这是中国人造字的智慧！",
      care: "小心：<b>猜完要查证</b>——偏旁给方向，读音和准确意思还要查字典确认。猜意思 ≠ 代替字典。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>生字 → 看偏旁 → 猜意思 → 查字典确认<br>🔍 钻（钅）→ 金属 → 钻头</div><div class='figcap'>偏旁侦探四步法：看、猜、查、记</div>" },
    quiz: [
      { gen: () => GENP.bsP(BS2) }, { gen: () => GENP.bsP(BS2) }, { gen: () => GENP.bsP(BS2) },
      { gen: () => GENP.bsP(BS2) },
      { q: "「赠」是贝字旁，猜猜它和什么有关？", type: "choice", opts: ["钱财宝贝", "跑步", "天气"], ans: 0, hint: "古代用贝壳当钱——贝字旁的字大多和钱财有关：赠、购、财、贵。" },
    ] },
  "yw2.lc1": { icon: "🎈", name: "量词新朋友", trail: "yw2t3",
    lesson: { tag: "拓展 1", title: "二年级的量词更讲究",
      say: "一年级学了一匹马、一条鱼，二年级又来一批新朋友：<br>一<b>幅</b>画、一<b>扇</b>门、一<b>张</b>桌、一<b>艘</b>船、一<b>顶</b>帽子、一<b>道</b>题。<br>量词更细了：画论「幅」、船论「艘」、帽子论「顶」——各说各的词。",
      care: "小心：<b>「一幅画」不是「一副画」</b>——一幅画（单张的画）用巾字旁的幅；一副手套、一副眼镜（成双成套）才用副。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🖼️ 一幅画　🚪 一扇门　🚢 一艘船<br>🎩 一顶帽子　❓ 一道题　🎁 一份礼物</div><div class='figcap'>量词是东西的衣服——二年级的衣服更合身了</div>" },
    quiz: [
      { gen: () => GENP.cyLiangP(LIANG2) }, { gen: () => GENP.cyLiangP(LIANG2) }, { gen: () => GENP.cyLiangP(LIANG2) },
      { gen: () => GENP.cyLiangP(LIANG2) },
      { q: "墙上一幅画？还是一副画？", type: "choice", opts: ["一幅画", "一副画", "都可以"], ans: 0, hint: "单张的画用「幅」（巾字旁）；成套的（手套、眼镜）才用「副」。" },
    ] },
  "yw2.lc2": { icon: "🏆", name: "量词配对王", trail: "yw2t3",
    lesson: { tag: "拓展 2", title: "量词大赛",
      say: "量词还有讲究：<b>一粒米</b>（小小的圆粒）、<b>一块橡皮</b>（方方块块）、<b>一阵风</b>（来得快去得快）、<b>一场雨</b>（从头到尾一次）。<br>量词还会暗示<b>形状和数量感</b>——粒是小的，块是方的，阵是一阵一阵的。",
      care: "小心：同一样东西可以有多个量词，<b>意思会变</b>——「一场雨」是一整场，「一阵雨」是下了一小会儿。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⚪ 一粒米（小）　🧱 一块橡皮（方）<br>🍃 一阵风（一阵阵）　🌧️ 一场雨（一整场）</div><div class='figcap'>量词藏着形状和数量感——选对了才生动</div>" },
    quiz: [
      { gen: () => GENP.cyLiangP(LIANG2) }, { gen: () => GENP.cyLiangP(LIANG2) }, { gen: () => GENP.cyLiangP(LIANG2) },
      { gen: () => GENP.cyLiangP(LIANG2) }, { gen: () => GENP.cyLiangP(LIANG2) },
    ] },
  "yw2.fy1": { icon: "🔄", name: "反义词进阶", trail: "yw2t4",
    lesson: { tag: "底层逻辑 1", title: "二年级的反义词更长",
      say: "一年级是大对小、上对下，二年级反义词升级成双音词：<br><b>谦虚</b> ↔ <b>骄傲</b>；<b>诚实</b> ↔ <b>虚假</b>；<b>宽阔</b> ↔ <b>狭窄</b>；<b>节省</b> ↔ <b>浪费</b>。<br>找反义词还是老办法：先想这个词说<b>哪方面</b>（谦虚是待人态度），再<b>翻个面</b>（骄傲）。",
      care: "小心：<b>要在同一类里翻面</b>——「宽阔」的反义词是「狭窄」（都是说宽窄），不是「黑暗」！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🙏 谦虚 ↔ 😤 骄傲<br>🤝 诚实 ↔ 🎭 虚假<br>🏞️ 宽阔 ↔ 🤏 狭窄</div><div class='figcap'>双音反义词成对记——待人、品格、空间各有一对</div>" },
    quiz: [
      { gen: () => GENP.cyFanP(FANYI2) }, { gen: () => GENP.cyFanP(FANYI2) }, { gen: () => GENP.cyFanP(FANYI2) },
      { gen: () => GENP.cyFanP(FANYI2) },
      { q: "「诚实」的反义词是？", type: "choice", opts: ["虚假", "骄傲", "马虎"], ans: 0, hint: "诚实是不撒谎，虚假是不真实——一对品格反义词。" },
    ] },
  "yw2.fy2": { icon: "⚖️", name: "反义词对对碰", trail: "yw2t4",
    lesson: { tag: "底层逻辑 2", title: "反义词也会玩组合",
      say: "反义词放进句子会「打架」：<b>「他外表安静，内心热闹」</b>——安静和热闹一对反义词，把对比写活了。<br>写作文用一对反义词，句子立刻有张力：成功与失败、保护与破坏、简单与复杂。",
      care: "小心：<b>反义词成对积累</b>最划算——记「成功↔失败」一组，写作文两头都能用上！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🏆 成功 ↔ 💔 失败<br>🛡️ 保护 ↔ 💥 破坏<br>🧩 简单 ↔ 🌀 复杂</div><div class='figcap'>成对积累反义词——作文里的对比句全靠它们</div>" },
    quiz: [
      { gen: () => GENP.cyFanP(FANYI2) }, { gen: () => GENP.cyFanP(FANYI2) }, { gen: () => GENP.cyFanP(FANYI2) },
      { gen: () => GENP.cyFanP(FANYI2) }, { gen: () => GENP.cyFanP(FANYI2) },
    ] },
  "yw2.jy1": { icon: "🤝", name: "近义词手拉手", trail: "yw2t5",
    lesson: { tag: "底层逻辑 1", title: "意思相近的词",
      say: "近义词是<b>意思差不多</b>的词，手拉手站一排：<br>美丽 ≈ 漂亮；高兴 ≈ 开心；立刻 ≈ 马上；著名 ≈ 有名。<br>它们像双胞胎——大部分时候能互换：「美丽的花」也可以说「漂亮的花」。",
      care: "小心：<b>双胞胎也有细微差别</b>——「立刻」比「马上」更急一点点；「著名」比「有名」更书面。近义不等于完全相同！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌸 美丽 ≈ 漂亮　😄 高兴 ≈ 开心<br>⚡ 立刻 ≈ 马上　🌟 著名 ≈ 有名</div><div class='figcap'>近义词像双胞胎——互相替换句子不变味</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY2, "jy") }, { gen: () => GENP.yfP(JY2, "jy") }, { gen: () => GENP.yfP(JY2, "jy") },
      { gen: () => GENP.yfP(JY2, "jy") },
      { q: "「著名」的意思是？", type: "choice", opts: ["有名", "没有名", "普通"], ans: 0, hint: "著名就是很有名——著名的作家、著名的景点。" },
    ] },
  "yw2.jy2": { icon: "👯", name: "近义词找朋友", trail: "yw2t5",
    lesson: { tag: "底层逻辑 2", title: "近义词是作文的好帮手",
      say: "写作文时最怕重复：「高兴、高兴、真高兴」太单调——换上它的朋友：<b>开心、快乐、喜悦</b>，句子立刻活泼。<br>近义词还能帮你<b>猜词义</b>：读到「他非常感激」不认识「感激」？想想「感谢」——意思差不多！",
      care: "小心：<b>近义词也要挑着用</b>——「马上」口语、「立刻」书面；给老师写信用「立刻」更得体。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>作文急救箱：<br>高兴 → 开心 → 快乐 → 喜悦<br>（一次比一次书面）</div><div class='figcap'>近义词替换——让作文不再重复单调</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY2, "jy") }, { gen: () => GENP.yfP(JY2, "jy") }, { gen: () => GENP.yfP(JY2, "jy") },
      { gen: () => GENP.yfP(JY2, "jy") }, { gen: () => GENP.yfP(JY2, "jy") },
    ] },
  "yw2.gs1": { icon: "🏯", name: "二年级古诗（上）", trail: "yw2t6",
    lesson: { tag: "背一背", title: "《梅花》《登鹳雀楼》《江雪》《夜宿山寺》",
      say: "二年级上册古诗都不长，画面感十足：<br>🌸《梅花》（王安石）：墙角数枝梅，凌寒独自开。<br>🗼《登鹳雀楼》（王之涣）：欲穷千里目，更上一层楼。<br>🎣《江雪》（柳宗元）：孤舟蓑笠翁，独钓寒江雪。<br>🏨《夜宿山寺》（李白）：危楼高百尺，手可摘星辰。",
      care: "小心：<b>登鹳雀楼和夜宿山寺都写「高楼」</b>——但一个说「再上一层楼」的志向，一个说「手可摘星辰」的夸张。画面不同，别背串！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌸 梅花·王安石　🗼 登鹳雀楼·王之涣<br>🎣 江雪·柳宗元　🏨 夜宿山寺·李白<br>🎣 小儿垂钓·胡令能</div><div class='figcap'>上册 5 首——每首存一幅画在脑子里</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsZuozheP(SHI2) },
      { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsZuozheP(SHI2) },
    ] },
  "yw2.gs2": { icon: "🎏", name: "二年级古诗（下）", trail: "yw2t6",
    lesson: { tag: "背一背", title: "《村居》《咏柳》《晓出净慈寺送林子方》《绝句》",
      say: "二年级下册都是名篇：<br>🪁《村居》（高鼎）：儿童散学归来早，忙趁东风放纸鸢。<br>🌿《咏柳》（贺知章）：不知细叶谁裁出，二月春风似剪刀。<br>🪷《晓出净慈寺送林子方》（杨万里）：接天莲叶无穷碧，映日荷花别样红。<br>🐦《绝句》（杜甫）：两个黄鹂鸣翠柳，一行白鹭上青天。",
      care: "小心：<b>「二月春风似剪刀」是比喻</b>——把春风比作剪刀，剪出细细的柳叶。古诗里的比喻也是比喻！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🪁 村居·高鼎　🌿 咏柳·贺知章<br>🪷 晓出净慈寺·杨万里　🐦 绝句·杜甫<br>🏔️ 望庐山瀑布·李白</div><div class='figcap'>下册 5 首——春天西湖黄鹂，全在画里</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsZuozheP(SHI2) },
      { gen: () => GENP.gsJieP(SHI2) }, { gen: () => GENP.gsZuozheP(SHI2) },
    ] },
  "yw2.lj1": { icon: "💎", name: "谚语与对联", trail: "yw2t7",
    lesson: { tag: "记一记", title: "灯不拨不亮，理不辨不明",
      say: "二年级的积累宝库：<br>💡 灯不拨不亮，<b>理不辨不明</b>——道理越讨论越清楚。<br>🚶 有理走遍天下，<b>无理寸步难行</b>。<br>💪 一时强弱在于力，<b>万古胜负在于理</b>。<br>🌸 有山皆图画，<b>无水不文章</b>——山水对联。",
      care: "小心：<b>对联要上下联成对记</b>——「有山皆图画」对「无水不文章」，字数相同、词性相对。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>💡 灯不拨不亮 ↔ 理不辨不明<br>🚶 有理走遍天下 ↔ 无理寸步难行<br>⛰️ 有山皆图画 ↔ 🌊 无水不文章</div><div class='figcap'>谚语对联成对背——前句是谜面，后句是谜底</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU2) }, { gen: () => GENP.ljJieP(YANYU2) }, { gen: () => GENP.ljJieP(YANYU2) },
      { q: "「有山皆图画」的下一句是？", type: "choice", opts: ["无水不文章", "无理寸步难行", "理不辨不明"], ans: 0, hint: "有山对无水，皆图画对不文章——山水对联。" },
      { gen: () => GENP.ljJieP(YANYU2) },
    ] },
  "yw2.lj2": { icon: "💌", name: "与人相处的聪明话", trail: "yw2t7",
    lesson: { tag: "记一记", title: "予人玫瑰，手有余香",
      say: "这一组讲怎么待人：<br>🌹 予人玫瑰，<b>手有余香</b>——帮助别人，快乐留给自己。<br>🤲 平时肯帮人，<b>急时有人帮</b>。<br>❄️ 与其锦上添花，<b>不如雪中送炭</b>——别人最困难时帮忙最珍贵。",
      care: "小心：<b>「雪中送炭」不是「雪中送炭好冷」</b>——炭是取暖的，下雪天送炭是雪中送来的温暖，专指在别人最需要时给予帮助。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌹 予人玫瑰 ↔ 手有余香<br>🤲 平时肯帮人 ↔ 急时有人帮<br>❄️ 雪中送炭 > 锦上添花</div><div class='figcap'>帮助别人的三条聪明话——越早记住越好</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU2) }, { gen: () => GENP.ljJieP(YANYU2) }, { gen: () => GENP.ljJieP(YANYU2) },
      { gen: () => GENP.ljJieP(YANYU2) },
      { q: "「予人玫瑰」的下一句是什么？", type: "choice", opts: ["手有余香", "急时有人帮", "不如雪中送炭"], ans: 0, hint: "送人玫瑰，手上还留着香气——帮助别人自己也有收获。" },
    ] },
  "yw2.cf1": { icon: "🧩", name: "照样子写词语", trail: "yw2t8",
    lesson: { tag: "底层逻辑 1", title: "词语也有叠叠乐",
      say: "词语可以「叠着玩」：<br><b>AABB 式</b>：高高兴兴、开开心心——前两字相同后两字相同；<br><b>ABAC 式</b>：一心一意、人山人海——第一三字相同；<br><b>ABB 式</b>：绿油油、红彤彤——后两字叠；<br><b>又 A 又 B 式</b>：又大又红、又香又甜。",
      care: "小心：<b>对样式别对感觉</b>——「人山人海」看着像 AABB，其实是 ABAC（人 X 人 Y）！数一数相同字的位置。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>AABB：高高·兴兴（1=2，3=4）<br>ABAC：一·心·一·意（1=3）<br>ABB：绿·油油（3=4）<br>又A又B：又·大·又·红（1=3=又）</div><div class='figcap'>叠词四式——对样式像对拼图，位置要对准</div>" },
    quiz: [
      { gen: () => GENP.ciFang(CF2) }, { gen: () => GENP.ciFang(CF2) }, { gen: () => GENP.ciFang(CF2) },
      { q: "「绿油油」是什么样式？", type: "choice", opts: ["ABB 式", "AABB 式", "ABAC 式"], ans: 0, hint: "绿 + 油油——后两字叠起来，是 ABB 式。" },
      { gen: () => GENP.ciFang(CF2) },
    ] },
  "yw2.cf2": { icon: "🎨", name: "词语样式大师", trail: "yw2t8",
    lesson: { tag: "底层逻辑 2", title: "叠词让句子更生动",
      say: "叠词是句子的<b>魔法调料</b>：<br>「花开了」一般 → 「花<b>高高兴兴</b>地开了」生动；<br>「苹果红」一般 → 「苹果<b>又大又红</b>」馋人。<br>照样子写词语时，<b>先数样式，再造词</b>——样式对上，词语自己长出来。",
      care: "小心：<b>造词要造真词</b>——「高高兴兴」对，「高高矮矮」就不成词。写完读一遍，顺口才算对。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌸 花开了 → 花<b>高高兴兴</b>地开了<br>🍎 苹果红 → 苹果<b>又大又红</b></div><div class='figcap'>叠词是句子的魔法调料——撒上就香</div>" },
    quiz: [
      { gen: () => GENP.ciFang(CF2) }, { gen: () => GENP.ciFang(CF2) }, { gen: () => GENP.ciFang(CF2) },
      { gen: () => GENP.ciFang(CF2) }, { gen: () => GENP.ciFang(CF2) },
    ] },
});

/* ---------- 三年级主线 ---------- */
Object.assign(LEVELS, {
  "yw3.cx1": { icon: "📖", name: "音序查字法", trail: "yw3t1",
    lesson: { tag: "底层逻辑 1", title: "字典的第一把钥匙",
      say: "会读但不会写的字，用<b>音序查字法</b>：<br>1️⃣ 找到字的拼音，取<b>第一个字母的大写</b>——「河 hé」→ <b>H</b>；<br>2️⃣ 在字典「汉语拼音音节索引」里找到 H；<br>3️⃣ 在 H 下面找到 hé，翻到对应页码。<br>音序就是 26 个字母的顺序——字典按 A 到 Z 排队。",
      care: "小心：<b>zh ch sh 的音序取第一个字母</b>——「箱 xiāng」音序是 X，不是 XIA！只取大写首字母。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>河 hé → 取 H → 索引 H → hé → 页码<br>（A→Z 一共 26 个音序）</div><div class='figcap'>音序 = 拼音首字母大写——字典第一把钥匙</div>" },
    quiz: [
      { gen: () => GENP.cxP(ZD3) }, { gen: () => GENP.cxP(ZD3) }, { gen: () => GENP.cxP(ZD3) },
      { q: "「箱 xiāng」的音序是？", type: "choice", opts: ["X", "I", "Z"], ans: 0, hint: "xiāng 第一个字母是 x，大写 X——音序只取首字母。" },
      { gen: () => GENP.cxP(ZD3) },
    ] },
  "yw3.cx2": { icon: "🗝️", name: "音序实战", trail: "yw3t1",
    lesson: { tag: "底层逻辑 2", title: "什么时候用音序查字",
      say: "音序查字法适合：<b>知道读音、不知道写法</b>的字。比如读书时听到「yì lùn」，想写「议论」却不会写——查 Y，找 yì，找到「议」。<br>口诀：<b>知音序，查首母；找音节，翻页码</b>。",
      care: "小心：<b>音序查字的前提是会拼音</b>——拼音不熟的字用部首查字法（下一关学）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>听到 yì lùn → 查 Y → 议 → ✍️ 会写了<br>知音序，查首母；找音节，翻页码</div><div class='figcap'>会读不会写？音序查字法来救场</div>" },
    quiz: [
      { gen: () => GENP.cxP(ZD3) }, { gen: () => GENP.cxP(ZD3) }, { gen: () => GENP.cxP(ZD3) },
      { gen: () => GENP.cxP(ZD3) }, { gen: () => GENP.cxP(ZD3) },
    ] },
  "yw3.bs1": { icon: "🔍", name: "部首查字法", trail: "yw3t2",
    lesson: { tag: "底层逻辑 1", title: "字典的第二把钥匙",
      say: "看到生字不会读？用<b>部首查字法</b>：<br>1️⃣ 找出字的偏旁——「裙」的偏旁是<b>衤</b>；<br>2️⃣ 在「部首目录」里找到衤（衣字旁），标着页码；<br>3️⃣ 数除部首外还有几画，在「检字表」衤的下面找 6 画；<br>4️⃣ 找到「裙」，看注音读出 qún。",
      care: "小心：<b>先找部首要找对</b>——「想」的部首是「心」不是「木」！不会读的字，偏旁就是它的身份证。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>裙 → 部首衤 → 部首目录 → 检字表 6 画 → qún<br>（不会读也能查到！）</div><div class='figcap'>部首查字四步——生字的身份证是偏旁</div>" },
    quiz: [
      { gen: () => GENP.bushuP(ZD3) }, { gen: () => GENP.bushuP(ZD3) }, { gen: () => GENP.bushuP(ZD3) },
      { q: "「想」用部首查字法，先查什么部？", type: "choice", opts: ["心", "木", "相"], ans: 0, hint: "想 = 相 + 心——「心想」的事归心部管。" },
      { gen: () => GENP.bushuP(ZD3) },
    ] },
  "yw3.bs2": { icon: "🔎", name: "部首实战", trail: "yw3t2",
    lesson: { tag: "底层逻辑 2", title: "两部钥匙一起用",
      say: "聪明的学习者两部字典钥匙都会用：<br><b>会读不会写</b> → 音序查字法（qún → Q → 裙）；<br><b>会看不会读</b> → 部首查字法（裙 → 衤 → qún）；<br>两部钥匙合起来，字典就是你的<b>随身老师</b>。",
      care: "小心：<b>别嫌查字典慢</b>——三年级开始，字典越翻越熟，以后读书遇到生字第一反应就是「查字典」而不是「问妈妈」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🗝️ 音序钥匙：会读不会写<br>🔍 部首钥匙：会看不会读<br>两部钥匙 = 随身字典老师</div><div class='figcap'>查字典两种法子各管一头——都学会才算出师</div>" },
    quiz: [
      { gen: () => GENP.bushuP(ZD3) }, { gen: () => GENP.bushuP(ZD3) }, { gen: () => GENP.cxP(ZD3) },
      { gen: () => GENP.bushuP(ZD3) }, { gen: () => GENP.cxP(ZD3) },
    ] },
  "yw3.duo1": { icon: "🔊", name: "多音字词组定位", trail: "yw3t3",
    lesson: { tag: "底层逻辑 1", title: "读音藏在词组里",
      say: "三年级的多音字更狡猾：<br><b>曲</b>：歌<b>曲</b> qǔ / <b>弯</b>曲 qū；<b>假</b>：<b>真</b>假 jiǎ / 放<b>假</b> jià；<br><b>降</b>：降 jiàng 落 / 投降 xiáng；<b>都</b>：都是 dōu / 首都 dū。<br>同一个字，换个词就换音——<b>词组是读音的家</b>。",
      care: "小心：<b>「首都」不读 dōu</b>——首都的「都」指城市读 dū；「都是」的「都」表示全部读 dōu。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🎵 歌曲 qǔ ↔ 〰️ 弯曲 qū<br>🏖️ 放假 jià ↔ 🎭 真假 jiǎ<br>🏙️ 首都 dū ↔ 全都 dōu</div><div class='figcap'>词组是读音的家——先看词组再定音</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO3) }, { gen: () => GENP.duoP(DUO3) }, { gen: () => GENP.duoP(DUO3) },
      { q: "「首都」的「都」读什么？", type: "choice", opts: ["dū", "dōu", "dòu"], ans: 0, hint: "首都的都指城市，读 dū；「我们都来了」表示全部，读 dōu。" },
      { gen: () => GENP.duoP(DUO3) },
    ] },
  "yw3.duo2": { icon: "🎯", name: "多音字瞄准镜", trail: "yw3t3",
    lesson: { tag: "底层逻辑 2", title: "意思决定读音",
      say: "多音字的读音其实有规律：<b>意思不同，读音不同</b>。<br>「重」：重量 zhòng（很沉）/ 重复 chóng（再来一次）；<br>「数」：数学 shù（数目）/ 数一数 shǔ（数数这个动作）。<br>读准音的秘诀是<b>想清意思</b>——意思对了，音自然对。",
      care: "小心：<b>「几乎」的「几」读 jī</b>——几乎、茶几读 jī；几个、几天读 jǐ。「几乎」是「差不多」的意思。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⚖️ 重量 zhòng ↔ 🔁 重复 chóng<br>🔢 数学 shù ↔ 🧮 数一数 shǔ<br>意思定读音——先想意思再开口</div><div class='figcap'>多音字的瞄准镜：意思对准了，音就中了</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO3) }, { gen: () => GENP.duoP(DUO3) }, { gen: () => GENP.duoP(DUO3) },
      { gen: () => GENP.duoP(DUO3) }, { gen: () => GENP.duoP(DUO3) },
    ] },
  "yw3.xj1": { icon: "👯", name: "暮幕墓三兄弟", trail: "yw3t4",
    lesson: { tag: "底层逻辑 1", title: "同音形近字，看下半截",
      say: "mù 有三个字兄弟，全看<b>下面的偏旁</b>：<br>☀️ 日字底 = <b>暮</b>——太阳落下去，天色晚了（暮色）；<br>🧵 巾字底 = <b>幕</b>——像一块大布（开幕、银幕）；<br>⛰️ 土字底 = <b>墓</b>——埋在土里（坟墓）。<br>三兄弟读音一模一样，<b>意思全靠偏旁区分</b>。",
      care: "小心：<b>「日落草中」是暮</b>——暮字上面是「莫」（日落在草丛里），下面加个日还是天黑；幕是布做的用巾，墓在土里用土。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>☀️ 暮（日）= 天黑　🧵 幕（巾）= 大布　⛰️ 墓（土）= 坟墓</div><div class='figcap'>暮幕墓读音全同——下半截的偏旁是身份证</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ3) }, { gen: () => GENP.xjP(XJ3) }, { gen: () => GENP.xjP(XJ3) },
      { q: "「开幕」的「幕」为什么是巾字底？", type: "choice", opts: ["幕布像一块大布", "因为是舞台", "随便选的"], ans: 0, hint: "幕是布做的——巾字旁的字和布有关：幕、布、帐。" },
      { gen: () => GENP.xjP(XJ3) },
    ] },
  "yw3.xj2": { icon: "🗣️", name: "辩辨辫分清楚", trail: "yw3t4",
    lesson: { tag: "底层逻辑 2", title: "中间部位定字义",
      say: "biàn 三兄弟的秘密藏在<b>中间</b>：<br>🗣️ 中间言字旁（讠）= <b>辩</b>——用言语争辩（辩论、争辩）；<br>👀 中间一点一撇 = <b>辨</b>——像眯着眼仔细看（分辨、辨别）；<br>🧵 中间绞丝旁（纟）= <b>辫</b>——丝线编成辫子（辫子）。<br>口诀：<b>有言开口辩，有丝扎辫子，中间睁眼细分辨</b>。",
      care: "小心：<b>「分辨是非」用辨不用辩</b>——辨别是用心眼去看（一点一撇像眯眼），辩论才是开口说话。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🗣️ 辩（讠）= 争辩　👀 辨（丶丿）= 分辨　🧵 辫（纟）= 辫子</div><div class='figcap'>有言开口辩、有丝扎辫子、中间睁眼细分辨</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ3) }, { gen: () => GENP.xjP(XJ3) }, { gen: () => GENP.xjP(XJ3) },
      { gen: () => GENP.xjP(XJ3) }, { gen: () => GENP.xjP(XJ3) },
    ] },
  "yw3.dd1": { icon: "🎯", name: "的地得初识", trail: "yw3t5",
    lesson: { tag: "底层逻辑 1", title: "三个 dé 兄弟站好队",
      say: "「的、地、得」读音一样，岗位不同：<br>🌸 <b>的</b>站名词前面：美丽<b>的</b>花园（花园是东西的名字）；<br>🏃 <b>地</b>站动词前面：飞快<b>地</b>跑（跑是动作）；<br>🌟 <b>得</b>站动词后面：跑<b>得</b>飞快（补充跑得怎么样）。",
      care: "小心：<b>看后面的词定「的」</b>——「美丽」后面跟着东西的名字就用「的」；「飞快」后面跟着动作就用「地」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌸 美丽「的」+ 花园（名词）<br>🏃 飞快「地」+ 跑（动词）<br>🌟 跑「得」+ 飞快（补语）</div><div class='figcap'>的 · 地 · 得——三兄弟各站各的岗</div>" },
    quiz: [
      { gen: () => GENP.ddP(DD3) }, { gen: () => GENP.ddP(DD3) }, { gen: () => GENP.ddP(DD3) },
      { q: "「认真＿＿写作业」应该填？", type: "choice", opts: ["地", "的", "得"], ans: 0, hint: "「写作业」是动作——动词前面用「地」：认真地写作业。" },
      { gen: () => GENP.ddP(DD3) },
    ] },
  "yw3.dd2": { icon: "🏅", name: "的地得小裁判", trail: "yw3t5",
    lesson: { tag: "底层逻辑 2", title: "口诀 + 读句子",
      say: "裁判三步法：1️⃣ 念口诀——<b>名词前面「的」站岗、动词前面「地」开路、动词后面「得」补充</b>；<br>2️⃣ 找关键——空后面的词是名词还是动词？空前面是不是动作？<br>3️⃣ 读句子——「洗<b>得</b>干干净净」读起来顺，就对了。",
      care: "小心：<b>「笑得合不拢嘴」不是「笑的」</b>——「合不拢嘴」在补充笑成什么样，动词后面用「得」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>口诀 + 找词性 + 读句子 = 三步判官<br>😄 笑「得」合不拢嘴（补充笑的程度）</div><div class='figcap'>的地得小裁判——口诀在手，判案不愁</div>" },
    quiz: [
      { gen: () => GENP.ddP(DD3) }, { gen: () => GENP.ddP(DD3) }, { gen: () => GENP.ddP(DD3) },
      { gen: () => GENP.ddP(DD3) }, { gen: () => GENP.ddP(DD3) },
    ] },
  "yw3.jf1": { icon: "🤝", name: "三年级近义词", trail: "yw3t6",
    lesson: { tag: "底层逻辑 1", title: "近义词更精细",
      say: "三年级近义词组更多更细：<br>连忙 ≈ 赶忙；嘱咐 ≈ 叮嘱；鼓励 ≈ 鼓舞；立即 ≈ 立刻。<br>辨析近义词有个妙招：<b>拆字猜义</b>——「嘱咐」的嘱是叮嘱、咐是吩咐，两个字都带着「认真交代」的意思。",
      care: "小心：<b>「命令」不是「嘱咐」的近义词</b>——命令是上级对下级的强硬要求，嘱咐是亲切地提醒，语气完全不同！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🏃 连忙 ≈ 赶忙　💌 嘱咐 ≈ 叮嘱<br>📣 鼓励 ≈ 鼓舞　⚡ 立即 ≈ 立刻</div><div class='figcap'>近义词辨析——意思相近，语气和场合有别</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY3, "jy") }, { gen: () => GENP.yfP(JY3, "jy") }, { gen: () => GENP.yfP(JY3, "jy") },
      { gen: () => GENP.yfP(JY3, "jy") },
      { q: "与「嘱咐」意思相近的词是？", type: "choice", opts: ["叮嘱", "命令", "禁止"], ans: 0, hint: "嘱咐和叮嘱都是亲切认真地交代——命令和禁止是强硬要求。" },
    ] },
  "yw3.jf2": { icon: "↔️", name: "三年级反义词", trail: "yw3t6",
    lesson: { tag: "底层逻辑 2", title: "反义词要成对囤",
      say: "三年级的反义词成对囤进脑子：<br>勤劳 ↔ 懒惰；炎热 ↔ 寒冷；节约 ↔ 浪费；团结 ↔ 分裂。<br>这些词写作文超好用：「勤劳的蜜蜂从不懒惰」「节约用水，不浪费一滴」。",
      care: "小心：<b>「勤奋」不是「勤劳」的反义词</b>——它俩意思相近！反义词要找意思<b>相反</b>的：勤劳 ↔ 懒惰。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🐜 勤劳 ↔ 😴 懒惰　🔥 炎热 ↔ ❄️ 寒冷<br>💰 节约 ↔ 💸 浪费　🤝 团结 ↔ ✂️ 分裂</div><div class='figcap'>反义词成对囤——作文对比句的弹药库</div>" },
    quiz: [
      { gen: () => GENP.yfP(FY3, "fy") }, { gen: () => GENP.yfP(FY3, "fy") }, { gen: () => GENP.yfP(FY3, "fy") },
      { gen: () => GENP.yfP(FY3, "fy") }, { gen: () => GENP.yfP(FY3, "fy") },
    ] },
  "yw3.by1": { icon: "✨", name: "认识比喻句", trail: "yw3t7",
    lesson: { tag: "底层逻辑 1", title: "把 A 比作 B",
      say: "比喻句 = 把一样东西<b>比作</b>另一样东西：<br>弯弯的月儿<b>像</b>一条小船（月儿 → 小船）；<br>燕子的尾巴<b>像</b>一把剪刀（尾巴 → 剪刀）。<br>比喻句三件套：<b>本体</b>（月儿）、<b>喻体</b>（小船）、<b>比喻词</b>（像）。",
      care: "小心：<b>有「像」字不一定是比喻句</b>！「我长得像妈妈」是同类比较（人和人比），不是比喻——本体和喻体必须是<b>不同类</b>的东西。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌙 月儿「像」小船（不同类 ✅）<br>👩 我长得像妈妈（同类比较 ❌）<br>本体 + 像 + 喻体 = 比喻句</div><div class='figcap'>比喻句三件套——本体、喻体、比喻词</div>" },
    quiz: [
      { gen: () => GENP.biyu(BY3) }, { gen: () => GENP.biyu(BY3) }, { gen: () => GENP.biyu(BY3) },
      { q: "「我长得像妈妈」是比喻句吗？", type: "choice", opts: ["不是——人和人是同类比较", "是——有像字", "是——妈妈像镜子"], ans: 0, hint: "比喻要把 A 比作<b>不同类</b>的 B；人和人长得像，只是比较，不是比喻。" },
      { gen: () => GENP.biyu(BY3) },
    ] },
  "yw3.by2": { icon: "🖼️", name: "比喻 vs 拟人", trail: "yw3t7",
    lesson: { tag: "底层逻辑 2", title: "两种魔法别搞混",
      say: "比喻和拟人都是修辞魔法：<br><b>比喻</b> = A 像 B（月儿<b>像</b>小船）——两个东西作比较；<br><b>拟人</b> = 东西做人的动作（花儿<b>点头微笑</b>）——直接把东西当人。<br>判断口诀：<b>有「像」找比喻，有人的动作找拟人</b>。",
      care: "小心：<b>「花儿像笑脸」是比喻不是拟人</b>——「像」字出现了，就是拿花儿和笑脸作比较。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>比喻：月儿 像 小船 🌙=🚤<br>拟人：花儿 点头微笑 🌸→😊<br>「像」字找比喻，人的动作找拟人</div><div class='figcap'>比喻是作比较，拟人是当人写</div>" },
    quiz: [
      { gen: () => GENP.biyu(BY3) }, { gen: () => GENP.biyu(BY3) }, { gen: () => GENP.biyu(BY3) },
      { gen: () => GENP.biyu(BY3) }, { gen: () => GENP.biyu(BY3) },
    ] },
  "yw3.wy1": { icon: "📜", name: "司马光", trail: "yw3t8",
    lesson: { tag: "文言入门 1", title: "第一次读古文",
      say: "《司马光》是我们学的第一篇文言文：<br>「群儿<b>戏</b>于庭，一儿<b>登瓮</b>，足跌<b>没</b>水中。众皆<b>弃去</b>，光<b>持</b>石击瓮，水迸，儿得活。」<br>翻译：一群孩子在<b>庭院</b>玩，一个孩子爬上<b>大缸</b>，掉进水里。<b>都跑了</b>，司马光<b>拿</b>石头砸缸，水涌出，孩子得救。",
      care: "小心：<b>古文里的「去」是「离开」</b>——「弃去」是跑开，不是去某处。文言文词义和今天常常不同，要逐字琢磨。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>戏=玩　瓮=大缸　没（mò）=淹没<br>弃去=跑开　持=拿<br>文言文一个字 ≈ 今天一个词</div><div class='figcap'>文言字义第一课——一个字顶一个词</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY3) }, { gen: () => GENP.wenyan(WY3) }, { gen: () => GENP.wenyan(WY3) },
      { q: "「群儿戏于庭」的「戏」是什么意思？", type: "choice", opts: ["玩耍", "唱戏", "游戏机"], ans: 0, hint: "一群孩子在院子里玩耍——戏就是玩。" },
      { gen: () => GENP.wenyan(WY3) },
    ] },
  "yw3.wy2": { icon: "🌱", name: "守株待兔", trail: "yw3t8",
    lesson: { tag: "文言入门 2", title: "古文的「走」是跑",
      say: "《守株待兔》里的字义陷阱：<br>「兔<b>走</b>触株」——古文的「走」是<b>跑</b>（跑着跑着撞上树桩）；<br>「因<b>释</b>其耒而守株」——<b>放下</b>农具守着树桩；<br>「<b>冀</b>复得兔」——<b>希望</b>再捡到兔子。<br>这个故事告诉我们：别指望不劳而获。",
      care: "小心：<b>古文一字一义</b>——「走」今天指走路，古文指奔跑（「走马观花」的走也是跑）。读古文要随时准备「字义穿越」。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>走=跑　释=放下　冀=希望<br>株=树桩　耒=农具<br>字义穿越：古义 ≠ 今义</div><div class='figcap'>守株待兔——成语背后的文言密码</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY3) }, { gen: () => GENP.wenyan(WY3) }, { gen: () => GENP.wenyan(WY3) },
      { q: "「兔走触株」的「走」是什么意思？", type: "choice", opts: ["跑", "走路", "跳"], ans: 0, hint: "古文的「走」是跑——兔子跑得太快，撞上树桩。" },
      { gen: () => GENP.wenyan(WY3) },
    ] },
  "yw3.gs1": { icon: "🏯", name: "三年级古诗（上）", trail: "yw3t9",
    lesson: { tag: "背一背", title: "《山行》《赠刘景文》《夜书所见》《望天门山》",
      say: "三年级古诗开始有了「情绪」：<br>🍁《山行》（杜牧）：停车<b>坐</b>爱枫林晚——「坐」是「因为」（文言遗留！）；<br>🍐《赠刘景文》（苏轼）：一年好景君须记，最是橙黄橘绿时。<br>🍂《夜书所见》（叶绍翁）：萧萧梧叶送寒声。<br>⛰️《望天门山》（李白）：两岸青山相对出。",
      care: "小心：<b>「停车坐爱枫林晚」的「坐」不是坐下</b>——古汉语「坐」可作「因为」讲：因为爱这枫林晚景才停车。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🍁 山行·杜牧　🍐 赠刘景文·苏轼<br>🍂 夜书所见·叶绍翁　⛰️ 望天门山·李白<br>🌊 饮湖上初晴后雨·苏轼</div><div class='figcap'>上册 5 首——古诗里也藏着文言字义</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsZuozheP(SHI3) },
      { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsZuozheP(SHI3) },
    ] },
  "yw3.gs2": { icon: "🐉", name: "三年级古诗（下）", trail: "yw3t9",
    lesson: { tag: "背一背", title: "《清明》《九月九日忆山东兄弟》《望洞庭》",
      say: "三年级下册古诗情感更浓：<br>🌧️《清明》（杜牧）：清明时节雨纷纷，路上行人欲断魂。<br>🏔️《九月九日忆山东兄弟》（王维）：独在异乡为异客，每逢佳节<b>倍</b>思亲。<br>🌕《望洞庭》（刘禹锡）：遥望洞庭山水翠，白银盘里一青螺。<br>🚤《早发白帝城》（李白）：轻舟已过万重山。",
      care: "小心：<b>「倍思亲」的「倍」是加倍</b>——节日里别人都团圆了，游子想念家人的心加倍地浓。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌧️ 清明·杜牧　🏔️ 九月九日忆山东兄弟·王维<br>🌕 望洞庭·刘禹锡　🚤 早发白帝城·李白<br>🪷 采莲曲·王昌龄　🐟 惠崇春江晚景·苏轼</div><div class='figcap'>下册 6 首——佳节思亲、湖光山色各有滋味</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsZuozheP(SHI3) },
      { gen: () => GENP.gsJieP(SHI3) }, { gen: () => GENP.gsZuozheP(SHI3) },
    ] },
});

/* ---------- 四年级主线 ---------- */
Object.assign(LEVELS, {
  "yw4.duo1": { icon: "🔊", name: "多音字大满贯", trail: "yw4t1",
    lesson: { tag: "底层逻辑 1", title: "高频多音字大集合",
      say: "四年级要拿下这批高频多音字：<br><b>参</b>：参加 cān / 人参 shēn；<b>似</b>：似的 shì / 相似 sì；<br><b>便</b>：方便 biàn / 便宜 pián；<b>藏</b>：躲藏 cáng / 西藏 zàng。<br>它们有个规律：<b>口语一个音、书面一个音</b>，或者「专门名词一个音」。",
      care: "小心：<b>「似的」读 shì 不读 sì</b>——「他高兴得像个孩子似的」，这个「似的」是固定的口语搭配。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🤝 参加 cān ↔ 🌿 人参 shēn<br>🗣️ 似的 shì ↔ 🤔 相似 sì<br>💰 方便 biàn ↔ 🏷️ 便宜 pián</div><div class='figcap'>多音字大满贯——高频字一次记牢</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO4) }, { gen: () => GENP.duoP(DUO4) }, { gen: () => GENP.duoP(DUO4) },
      { q: "「他跑得飞快，像一阵风似的」的「似」读？", type: "choice", opts: ["shì", "sì", "shēn"], ans: 0, hint: "「似的」是固定口语搭配，读 shì；「相似」才读 sì。" },
      { gen: () => GENP.duoP(DUO4) },
    ] },
  "yw4.duo2": { icon: "🎪", name: "多音字杂技团", trail: "yw4t1",
    lesson: { tag: "底层逻辑 2", title: "动作变了，读音也变",
      say: "这批多音字的诀窍是<b>看动作方向</b>：<br><b>挑</b>：挑水 tiāo（用肩担）/ 挑战 tiǎo（去挑衅）；<br><b>担</b>：担心 dān（心里扛着）/ 重担 dàn（肩上的担子）；<br><b>缝</b>：缝补 féng（用线缝）/ 缝隙 fèng（细长的口子）；<br><b>磨</b>：磨刀 mó（动作）/ 石磨 mò（工具）。",
      care: "小心：<b>「重担」读 dàn 不读 dān</b>——担子这个名词读 dàn；「担心」是动词读 dān。名词动词一换，读音跟着换。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💪 挑水 tiāo（动作） ↔ ⚔️ 挑战 tiǎo<br>😢 担心 dān（动词） ↔ 🪵 重担 dàn（名词）<br>动作 ↔ 名词，读音跟着换</div><div class='figcap'>看词性定音——动词和名词读音分工</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO4) }, { gen: () => GENP.duoP(DUO4) }, { gen: () => GENP.duoP(DUO4) },
      { gen: () => GENP.duoP(DUO4) }, { gen: () => GENP.duoP(DUO4) },
    ] },
  "yw4.xj1": { icon: "👯", name: "钩沟构认一认", trail: "yw4t2",
    lesson: { tag: "底层逻辑 1", title: "gōu 三兄弟各管一行",
      say: "金字旁的<b>钩</b>是金属做的（鱼钩、挂钩）；三点水的<b>沟</b>盛着水（水沟、山沟）；木字旁的<b>构</b>搭起木头（结构、构图）。<br>三个字都带「勾」的音，<b>偏旁一换，行业全变</b>——金匠、水利、木工。",
      care: "小心：<b>「水沟」别写成「水钩」</b>——沟里流的是水，三点水；钩是金属弯钩，金字旁。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🪝 钩（钅）= 金属　🌊 沟（氵）= 水道　🪵 构（木）= 构建</div><div class='figcap'>钩沟构——一个声旁，三种行业</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ4) }, { gen: () => GENP.xjP(XJ4) }, { gen: () => GENP.xjP(XJ4) },
      { q: "「这条水（　）又深又直」填哪个字？", type: "choice", opts: ["沟", "钩", "构"], ans: 0, hint: "水流的通道——三点水的沟。" },
      { gen: () => GENP.xjP(XJ4) },
    ] },
  "yw4.xj2": { icon: "🔍", name: "译泽择辨一辨", trail: "yw4t2",
    lesson: { tag: "底层逻辑 2", title: "yì/zé 家族看偏旁",
      say: "言字旁的<b>译</b>和说话有关（翻译是把一种语言换成另一种）；三点水的<b>泽</b>和水有关（光泽、沼泽）；提手旁的<b>择</b>和手有关（选择是用手挑）。<br>「拆」用提手旁（动手拆包装）、「惜」用竖心旁（用心珍惜）——<b>偏旁永远是意思的线索</b>。",
      care: "小心：<b>「翻译」是语言的转换</b>——言字旁；「沼泽」是积水的地方——三点水。两个字长得再像，偏旁不会骗人。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🗣️ 译（讵）= 翻译　🌊 泽（氵）= 光泽<br>✋ 择（扌）= 选择　✋ 拆（扌）= 拆开<br>❤️ 惜（忄）= 珍惜</div><div class='figcap'>偏旁定意思——翻译、光泽、选择各归各家</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ4) }, { gen: () => GENP.xjP(XJ4) }, { gen: () => GENP.xjP(XJ4) },
      { gen: () => GENP.xjP(XJ4) }, { gen: () => GENP.xjP(XJ4) },
    ] },
  "yw4.nr1": { icon: "✨", name: "认识拟人句", trail: "yw4t3",
    lesson: { tag: "底层逻辑 1", title: "把东西当人写",
      say: "拟人句 = 让事物<b>做人的动作、有人的感情</b>：<br>花儿在风中<b>点头微笑</b>（花儿会点头吗？）；<br>小溪<b>唱着歌</b>跑下山（小溪会唱歌吗？）；<br>星星<b>眨着眼睛</b>看着我们。<br>判断口诀：<b>人的动作跑到东西身上，就是拟人</b>。",
      care: "小心：<b>拟人和比喻都「不像本来的它」</b>——但拟人是直接当人写（花儿微笑），比喻是拿别的东西比（花儿像笑脸）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🌸 花儿点头微笑（拟人）<br>🌊 小溪唱着歌跑下山（拟人）<br>⭐ 星星眨着眼睛（拟人）</div><div class='figcap'>拟人句——万物都活了起来</div>" },
    quiz: [
      { gen: () => GENP.niren(NR4) }, { gen: () => GENP.niren(NR4) }, { gen: () => GENP.niren(NR4) },
      { q: "「花儿像一张张笑脸」是拟人句吗？", type: "choice", opts: ["不是——这是比喻句", "是——花儿笑了", "是——笑脸是人的脸"], ans: 0, hint: "「像」字出现，是拿花儿和笑脸作比较——比喻；拟人要直接让花儿做人的动作。" },
      { gen: () => GENP.niren(NR4) },
    ] },
  "yw4.nr2": { icon: "🎭", name: "拟人妙用", trail: "yw4t3",
    lesson: { tag: "底层逻辑 2", title: "拟人让作文活起来",
      say: "对比两句：<br>①「风把树叶吹落了。」②「风儿<b>揪着</b>树叶，一片片<b>扔</b>向天空。」<br>②用了拟人——风会「揪」会「扔」，画面立刻活了。<br>写作文时，给太阳、月亮、小草安排几个人的动作，句子马上有生气。",
      care: "小心：<b>拟人要合乎事物的特点</b>——柳条垂下来像梳辫子（合乎），石头蹦蹦跳跳去上学（不合逻辑）——拟人不是乱拟。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>普通：风把树叶吹落了<br>拟人：风儿揪着树叶，扔向天空<br>拟人 = 给事物安排「人的戏份」</div><div class='figcap'>拟人妙用——句子立刻活起来</div>" },
    quiz: [
      { gen: () => GENP.niren(NR4) }, { gen: () => GENP.niren(NR4) }, { gen: () => GENP.niren(NR4) },
      { gen: () => GENP.niren(NR4) }, { gen: () => GENP.niren(NR4) },
    ] },
  "yw4.bb1": { icon: "🔀", name: "把字句与被字句", trail: "yw4t4",
    lesson: { tag: "底层逻辑 1", title: "两个句式一个核心",
      say: "同一件事有两种说法：<br><b>把字句</b> = 谁「把」什么怎么样：我<b>把</b>门关上了。<br><b>被字句</b> = 什么「被」谁怎么样：门<b>被</b>我关上了。<br>互换的秘诀只有一个：<b>做动作的和挨动作的交换位置</b>，动作不变。",
      care: "小心：<b>「门把我关上了」就闹笑话了</b>——门怎么会关我？被字句里，「被」前面必须是挨动作的东西。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>把字句：我 把 门 关上了<br>被字句：门 被 我 关上了<br>⇄ 主语宾语交换，动词原地不动</div><div class='figcap'>把被句互换——换位置，不换动作</div>" },
    quiz: [
      { gen: () => GENP.babei(BB4) }, { gen: () => GENP.babei(BB4) }, { gen: () => GENP.babei(BB4) },
      { q: "「我把作业写完了」改成被字句是？", type: "choice", opts: ["作业被我写完了", "我被作业写完了", "我把作业被写完了"], ans: 0, hint: "作业是被写完的东西，站在「被」前面；我是做动作的人，站在「被」后面。" },
      { gen: () => GENP.babei(BB4) },
    ] },
  "yw4.bb2": { icon: "🏗️", name: "句式转换工坊", trail: "yw4t4",
    lesson: { tag: "底层逻辑 2", title: "换句式，意思不变",
      say: "把被句互换后，<b>意思完全不变</b>——只是强调的重点变了：<br>「我把门关上了」强调<b>我</b>做了什么；<br>「门被我关上了」强调<b>门</b>怎么了。<br>检查转换对不对，就看意思有没有跑偏——句式像换衣服，人还是那个人。",
      care: "小心：<b>转换完读一遍</b>——「树叶被风儿吹落了」顺；「树叶把风儿吹落了」怪（树叶吹不动风）——怪 = 转错了。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>👉 我把门关上了（强调我）<br>👈 门被我关上了（强调门）<br>句式换衣服，意思还是同一个</div><div class='figcap'>把被句工坊——转换后读一遍，意思不跑偏</div>" },
    quiz: [
      { gen: () => GENP.babei(BB4) }, { gen: () => GENP.babei(BB4) }, { gen: () => GENP.babei(BB4) },
      { gen: () => GENP.babei(BB4) }, { gen: () => GENP.babei(BB4) },
    ] },
  "yw4.bj1": { icon: "🩹", name: "找病因", trail: "yw4t5",
    lesson: { tag: "病句门诊 1", title: "病句的三种常见病",
      say: "病句是「生病的句子」，常见三种病：<br>1️⃣ <b>成分残缺</b>——「看了这部电影，很受教育。」谁受教育？缺主语！<br>2️⃣ <b>用词不当</b>——「他的写作水平明显改进了。」水平只能「提高」，不能「改进」。<br>3️⃣ <b>搭配不当</b>——「我们要养成讲卫生。」养成后面缺了对象（好习惯）。",
      care: "小心：<b>先读一遍，找「别扭」的地方</b>——别扭就是病灶：谁？干什么？说完整了吗？词配对了吗？",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🩺 病句三种病：<br>缺胳膊少腿（成分残缺）<br>词不对号（用词不当）<br>话说一半（搭配不当）</div><div class='figcap'>病句门诊——先找病因，再开药方</div>" },
    quiz: [
      { q: "「看了这部电影，很受教育。」这个句子有什么毛病？", type: "choice",
        opts: ["成分残缺——不知道谁受教育", "用词不当", "字数太多"], ans: 0,
        hint: "谁看了电影？谁受教育？句子缺了主语「我」，补上才完整。" },
      { q: "「他的写作水平明显改进了。」错在哪？", type: "choice",
        opts: ["用词不当——水平只能「提高」不能「改进」", "缺少主语", "标点用错"], ans: 0,
        hint: "「水平」配「提高」，「方法」才配「改进」——词要配对。" },
      { q: "「我们要养成讲卫生。」的毛病是？", type: "choice",
        opts: ["话说一半——养成……的好习惯才完整", "主语多余", "动词太多"], ans: 0,
        hint: "「养成」后面要接「对象」——养成讲卫生的好习惯。" },
      { q: "「老师的心情十分激烈。」该怎么改？", type: "choice",
        opts: ["「激烈」改成「激动」", "「老师」改成「同学们」", "「十分」改成「非常」"], ans: 0,
        hint: "心情用「激动」，争论、比赛才用「激烈」——心情激动，场面激烈。" },
      { q: "「同学们都关怀集体的荣誉。」怎么改更好？", type: "choice",
        opts: ["「关怀」改成「关心」", "「集体」改成「个人」", "「都」改成「非常」"], ans: 0,
        hint: "「关怀」多用于长辈对晚辈；对集体的荣誉，用「关心」更合适。" },
    ] },
  "yw4.bj2": { icon: "💊", name: "开药方", trail: "yw4t5",
    lesson: { tag: "病句门诊 2", title: "对症下药改句子",
      say: "改病句的原则：<b>保持原意，最小改动</b>：<br>缺主语 → 补主语；用词不当 → 换对的词；搭配不当 → 补全搭配。<br>改完再读一遍——通顺、和原句意思一样，才算治好。",
      care: "小心：<b>别把原句推倒重写</b>——「最小改动」是规矩：药到病除就行，不是全身换血。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💊 改病句三原则：<br>保持原意 · 最小改动 · 改后通顺</div><div class='figcap'>病句门诊药房——对症下药，不过度治疗</div>" },
    quiz: [
      { q: "「看了报告，受到了教育。」改成通顺的句子是？", type: "choice",
        opts: ["我看了报告，受到了教育。", "报告看了，教育受到了。", "看了报告，十分受到了教育。"], ans: 0,
        hint: "补上主语「我」——谁看报告、谁受教育，说清楚。" },
      { q: "「他的写作水平明显改进了。」改对的是？", type: "choice",
        opts: ["他的写作水平明显提高了。", "他的写作明显水平提高了。", "他的水平明显写作提高了。"], ans: 0,
        hint: "换上搭配正确的词——水平「提高」。" },
      { q: "「我们要养成讲卫生。」改对的是？", type: "choice",
        opts: ["我们要养成讲卫生的好习惯。", "我们要讲卫生养成好习惯。", "我们要养成的好习惯讲卫生。"], ans: 0,
        hint: "补全搭配——养成（讲卫生的）好习惯。" },
      { q: "「老师的心情十分激烈。」改对的是？", type: "choice",
        opts: ["老师的心情十分激动。", "老师的激烈心情十分。", "老师的心情十分激烈地。"], ans: 0,
        hint: "心情——激动；激烈的留给比赛和争论。" },
      { q: "「妈妈买回苹果、香蕉、白菜等水果。」有什么毛病？", type: "choice",
        opts: ["白菜不是水果，归类不当", "缺主语", "动词用错"], ans: 0,
        hint: "「等水果」要兜住列举的所有东西——白菜是蔬菜，混不进水果堆。" },
    ] },
  "yw4.wy1": { icon: "📜", name: "王戎不取道旁李", trail: "yw4t6",
    lesson: { tag: "文言字义 1", title: "聪明的王戎",
      say: "「树在道边而多<b>子</b>（果实），诸儿<b>竞</b>（争着）走取之，<b>唯</b>（只有）戎不动。人问之，答曰：『树在道边而多子，此<b>必</b>（一定）苦李。』取之，<b>信然</b>（果然如此）。」<br>王戎的推理：路边的李树没人摘还果子满枝——一定不好吃！",
      care: "小心：<b>「竞走」在古文里是「争着跑」</b>——和今天的运动项目「竞走」完全两回事！「子」也不是孩子，是李子。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>子=果实　竞=争着　唯=只有<br>必=一定　信然=果然这样<br>王戎七岁，不取道旁李</div><div class='figcap'>读文言学推理——观察+思考=聪明</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY4) }, { gen: () => GENP.wenyan(WY4) }, { gen: () => GENP.wenyan(WY4) },
      { q: "「树在道边而多子」的「子」指什么？", type: "choice", opts: ["果实", "孩子", "儿子"], ans: 0, hint: "树上结的果子——道边的李树果子多却没人摘。" },
      { gen: () => GENP.wenyan(WY4) },
    ] },
  "yw4.wy2": { icon: "🔦", name: "囊萤夜读与铁杵成针", trail: "yw4t6",
    lesson: { tag: "文言字义 2", title: "勤学的两个故事",
      say: "《囊萤夜读》：车胤家<b>贫</b>（穷）买不起灯油，用白绢口袋<b>盛</b>（装）几十只萤火虫照书。<br>《铁杵成针》：李白读书未成<b>弃去</b>（离开），见老妇人磨铁杵问之，曰「欲作针」。李白<b>感其意</b>（被她的意志感动），还<b>卒业</b>（完成学业）。",
      care: "小心：<b>「盛」读 chénɡ 是「装」的意思</b>——盛饭、盛水读 chéng；茂盛、盛大才读 shèng。文言文也要注意多音字！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>贫=穷　盛（chéng）=装　弃去=离开<br>感其意=被意志感动　卒业=完成学业<br>只要功夫深，铁杵磨成针</div><div class='figcap'>两个勤学故事——囊萤照读，铁杵成针</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY4) }, { gen: () => GENP.wenyan(WY4) }, { gen: () => GENP.wenyan(WY4) },
      { q: "「练囊盛数十萤火」的「盛」是什么意思？读什么？", type: "choice", opts: ["装，读 chéng", "盛大，读 shèng", "茂盛，读 shèng"], ans: 0, hint: "用口袋装萤火虫——「盛」当「装」讲时读 chéng。" },
      { gen: () => GENP.wenyan(WY4) },
    ] },
  "yw4.jf1": { icon: "🤝", name: "四年级近义词", trail: "yw4t7",
    lesson: { tag: "底层逻辑 1", title: "近义词看语气",
      say: "四年级近义词辨析看<b>语气和对象</b>：<br>吩咐 ≈ 嘱咐（都是交代事情）；榜样 ≈ 典范（都值得学习）；<br>但「命令」是强硬的，「吩咐」是日常的——对象和语气不同，词就不同。",
      care: "小心：<b>「朴素」和「华丽」是一对反义词</b>——朴素 ≈ 朴实（近义）；朴素 ↔ 华丽（反义）。同一个词，朋友和对手都要认识！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⚡ 敏捷 ≈ 灵敏　🏛️ 严肃 ≈ 庄重<br>🎨 精美 ≈ 精致　🧓 朴素 ≈ 朴实<br>近义词朋友团——按语气和对象分队</div><div class='figcap'>近义词辨析——语气不同，用法不同</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY4, "jy") }, { gen: () => GENP.yfP(JY4, "jy") }, { gen: () => GENP.yfP(JY4, "jy") },
      { gen: () => GENP.yfP(JY4, "jy") },
      { q: "与「朴素」意思相近的词是？", type: "choice", opts: ["朴实", "华丽", "奢侈"], ans: 0, hint: "朴素 ≈ 朴实（都不追求华丽）；华丽、奢侈是它的反义词。" },
    ] },
  "yw4.jf2": { icon: "↔️", name: "四年级反义词", trail: "yw4t7",
    lesson: { tag: "底层逻辑 2", title: "抽象词的反义词",
      say: "四年级反义词变得抽象：<br>镇定 ↔ 慌张（心态）；陌生 ↔ 熟悉（认识程度）；普通 ↔ 特殊（特别程度）；悲观 ↔ 乐观（看事情的角度）。<br>抽象词找反义词，先想它<b>描述什么方面</b>——心态、程度、还是角度？",
      care: "小心：<b>「悲观」的反义词不是「伤心」</b>——伤心是情绪，悲观是看事情总往坏处想的角度。角度的反面是「乐观」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>😌 镇定 ↔ 😱 慌张　🆕 陌生 ↔ 🤝 熟悉<br>✨ 普通 ↔ 🌟 特殊　🌧️ 悲观 ↔ ☀️ 乐观</div><div class='figcap'>抽象反义词——先想它说的是哪个方面</div>" },
    quiz: [
      { gen: () => GENP.yfP(FY4, "fy") }, { gen: () => GENP.yfP(FY4, "fy") }, { gen: () => GENP.yfP(FY4, "fy") },
      { gen: () => GENP.yfP(FY4, "fy") }, { gen: () => GENP.yfP(FY4, "fy") },
    ] },
  "yw4.gs1": { icon: "🏯", name: "四年级古诗（上）", trail: "yw4t8",
    lesson: { tag: "背一背", title: "《题西林壁》《暮江吟》《出塞》《夏日绝句》",
      say: "四年级古诗开始讲道理、抒豪情：<br>⛰️《题西林壁》（苏轼）：不识庐山真面目，只缘身在此山中——当局者迷！<br>🌇《暮江吟》（白居易）：露似真珠月似弓——一句两个比喻。<br>🛡️《出塞》（王昌龄）：但使龙城飞将在，不教胡马度阴山。<br>⚔️《夏日绝句》（李清照）：生当作人杰，死亦为鬼雄。",
      care: "小心：<b>「只缘身在此山中」的「缘」是「因为」</b>——缘 = 因为，为什么看不清庐山？因为你自己就在山里。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>⛰️ 题西林壁·苏轼　🌇 暮江吟·白居易<br>🛡️ 出塞·王昌龄　⚔️ 夏日绝句·李清照<br>❄️ 别董大·高适　🏰 塞下曲·卢纶</div><div class='figcap'>上册古诗——哲理与豪情并存</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsZuozheP(SHI4) },
      { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsZuozheP(SHI4) },
    ] },
  "yw4.gs2": { icon: "🌸", name: "四年级古诗（下）", trail: "yw4t8",
    lesson: { tag: "背一背", title: "《宿新市徐公店》《芙蓉楼送辛渐》《墨梅》《蜂》",
      say: "四年级下册古诗多写品格：<br>🦋《宿新市徐公店》（杨万里）：儿童急走追黄蝶，飞入菜花无处寻。<br>🏺《芙蓉楼送辛渐》（王昌龄）：一片冰心在玉壶——冰一样纯洁的心。<br>🖤《墨梅》（王冕）：不要人夸好颜色，只留清气满乾坤。<br>🐝《蜂》（罗隐）：采得百花成蜜后，为谁辛苦为谁甜。",
      care: "小心：<b>「冰心玉壶」比喻纯洁</b>——王昌龄用「冰放在玉壶里」表明自己心地纯洁，不受功名污染。咏物的诗常常在说人！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🦋 宿新市徐公店·杨万里　🏺 芙蓉楼送辛渐·王昌龄<br>🖤 墨梅·王冕　🐝 蜂·罗隐<br>降雪梅·卢钺</div><div class='figcap'>下册古诗——咏物言志，借物说人</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsZuozheP(SHI4) },
      { gen: () => GENP.gsJieP(SHI4) }, { gen: () => GENP.gsZuozheP(SHI4) },
    ] },
  "yw4.lj1": { icon: "💎", name: "读书与提问", trail: "yw4t9",
    lesson: { tag: "记一记 1", title: "古人怎么谈读书",
      say: "四年级的积累围绕「学习」：<br>❓ 好问则裕，<b>自用则小</b>——爱提问收获多，自以为是进步慢（《尚书》）。<br>📚 读书破万卷，<b>下笔如有神</b>（杜甫）。<br>😅 书到用时方恨少，<b>事非经过不知难</b>。<br>📖 一日无书，<b>百事荒芜</b>。",
      care: "小心：<b>「好问则裕」的「好」读 hào</b>——喜爱的意思（和「敏而好学」同一个好）。名句里的多音字要特别注意！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>❓ 好问则裕 ↔ 自用则小<br>📚 读书破万卷 ↔ 下笔如有神<br>📖 一日无书 ↔ 百事荒芜</div><div class='figcap'>学习的智慧——多问、多读、多经历</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU4) }, { gen: () => GENP.ljJieP(YANYU4) }, { gen: () => GENP.ljJieP(YANYU4) },
      { q: "「读书破万卷」的下一句是？", type: "choice", opts: ["下笔如有神", "事非经过不知难", "百事荒芜"], ans: 0, hint: "杜甫名句——书读得多，写文章如有神助。" },
      { gen: () => GENP.ljJieP(YANYU4) },
    ] },
  "yw4.lj2": { icon: "⏳", name: "惜时与农谚", trail: "yw4t9",
    lesson: { tag: "记一记 2", title: "珍惜时间和观察天气",
      say: "两组成对记：<br>⏳ 少壮不努力，<b>老大徒伤悲</b>——《长歌行》劝学惜时。<br>🍂 一场秋雨一场寒，<b>十场秋雨要穿棉</b>——秋雨一场比一场凉。<br>这类<b>农谚</b>是劳动人民长期观察天气的经验总结。",
      care: "小心：<b>「徒伤悲」的「徒」是「白白地」</b>——老大（年老时）白白悲伤，后悔也来不及了。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>⏳ 少壮不努力 ↔ 老大徒伤悲<br>🍂 一场秋雨一场寒 ↔ 十场秋雨要穿棉</div><div class='figcap'>惜时谚语 + 气象农谚——都来自生活观察</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU4) }, { gen: () => GENP.ljJieP(YANYU4) }, { gen: () => GENP.ljJieP(YANYU4) },
      { gen: () => GENP.ljJieP(YANYU4) },
      { q: "「少壮不努力」的下一句是？", type: "choice", opts: ["老大徒伤悲", "岁月不待人", "一日难再晨"], ans: 0, hint: "《长歌行》——年轻时不用功，老了只能白白伤心。" },
    ] },
});

/* ---------- 五年级主线 ---------- */
Object.assign(LEVELS, {
  "yw5.wy1": { icon: "📜", name: "自相矛盾", trail: "yw5t1",
    lesson: { tag: "文言进阶 1", title: "卖矛又卖盾的人",
      say: "「楚人有<b>鬻</b>（卖）盾与矛者，誉之曰：『吾盾之坚，物<b>莫</b>能<b>陷</b>（刺穿）也。』又誉其矛曰：『吾矛之利，于物无不陷也。』或曰：『以子之矛，<b>陷</b>子之盾，何如？』其人<b>弗</b>能<b>应</b>（回答）也。」<br>什么都刺得穿的矛 + 什么都刺不穿的盾 = 说不通的笑话。",
      care: "小心：<b>「鬻」读 yù 是「卖」</b>——下面是米（古时卖粮），别看成「粥」！「弗能应」就是「答不上来」。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>鬻（yù）=卖　陷=刺穿　莫=没有<br>弗能应=答不上来<br>矛无坚不摧 + 盾无物能陷 = 自相矛盾</div><div class='figcap'>成语「自相矛盾」的出处——说话办事要前后一致</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY5) }, { gen: () => GENP.wenyan(WY5) }, { gen: () => GENP.wenyan(WY5) },
      { q: "「楚人有鬻盾与矛者」的「鬻」是什么意思？", type: "choice", opts: ["卖", "买", "制作"], ans: 0, hint: "鬻（yù）=卖——这个楚国人同时卖矛和盾。" },
      { gen: () => GENP.wenyan(WY5) },
    ] },
  "yw5.wy2": { icon: "🎩", name: "杨氏之子与古人谈读书", trail: "yw5t1",
    lesson: { tag: "文言进阶 2", title: "聪慧的孩子，读书的智慧",
      say: "《杨氏之子》：梁国杨<b>氏</b>（姓氏家族）子九岁，<b>甚</b>（很）聪惠。孔君平<b>诣</b>（拜见）其父，父不在，<b>乃</b>（就）呼儿出，<b>为设</b>（摆上）果。<br>《古人谈读书》：<b>敏而好学，不耻下问</b>；<b>学而不厌，诲人不倦</b>——《论语》的读书智慧。",
      care: "小心：<b>「聪惠」的「惠」通「慧」</b>——古人常用「通假字」，一个字顶另一个字用，读古文要留心这类「替身演员」。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>氏=家族　诣（yì）=拜见　乃=就、于是<br>设=摆上　聪惠=聪慧（通假）<br>敏而好学，不耻下问</div><div class='figcap'>九岁孩子的机智 + 两千年的读书智慧</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY5) }, { gen: () => GENP.wenyan(WY5) }, { gen: () => GENP.wenyan(WY5) },
      { q: "「敏而好学」的「好」是什么意思？读什么？", type: "choice", opts: ["喜爱，读 hào", "好事，读 hǎo", "好像，读 hǎo"], ans: 0, hint: "敏而好（hào）学——聪敏又<b>喜爱</b>学习。名句里的多音字要连意思一起记。" },
      { gen: () => GENP.wenyan(WY5) },
    ] },
  "yw5.xc1": { icon: "✨", name: "四种修辞初识", trail: "yw5t2",
    lesson: { tag: "底层逻辑 1", title: "比喻 · 拟人 · 排比 · 夸张",
      say: "四种常用修辞，各有各的招牌：<br>🌸 <b>比喻</b>：妹妹的脸蛋像红苹果（A 像 B）；<br>🤲 <b>拟人</b>：春风轻轻抚摸着大地（人的动作）；<br>三板斧 <b>排比</b>：燕子去了，有再来的时候；杨柳枯了，有再青的时候……（三句以上结构相同）；<br>💥 <b>夸张</b>：教室里静得连针掉地上都听得见（放大到夸张）。",
      care: "小心：<b>排比至少三句结构相同</b>——两个「有……的时候」不算，三个连排才算排比！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>比喻 = A 像 B<br>拟人 = 东西做人的动作<br>排比 = 三句以上同结构<br>夸张 = 放大到离谱</div><div class='figcap'>四种修辞的招牌动作——见招认招</div>" },
    quiz: [
      { gen: () => GENP.xiuci(XC5) }, { gen: () => GENP.xiuci(XC5) }, { gen: () => GENP.xiuci(XC5) },
      { q: "「燕子去了，有再来的时候；杨柳枯了，有再青的时候；桃花谢了，有再开的时候」用的修辞是？", type: "choice", opts: ["排比", "比喻", "夸张"], ans: 0, hint: "三个「……了，有再……的时候」结构相同连排——这是《匆匆》里的经典排比。" },
      { gen: () => GENP.xiuci(XC5) },
    ] },
  "yw5.xc2": { icon: "🎭", name: "修辞火眼金睛", trail: "yw5t2",
    lesson: { tag: "底层逻辑 2", title: "一句话可能藏两种修辞",
      say: "有的句子修辞叠加：「飞流直下三千尺」既是<b>夸张</b>（三千尺！）又有比喻意味；<br>「红得像火，粉得像霞，白得像雪」既是<b>排比</b>又是<b>比喻</b>。<br>考试怎么办？<b>看问法</b>：问「最主要的手法」就选最显眼的；分析时可以说「既……又……」。",
      care: "小心：<b>「白发三千丈」主打夸张</b>——虽然后半句「缘愁似个长」有比喻，但整句最震撼的是夸张。抓住最显眼的特征作答。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>一句多修辞很常见：<br>排比+比喻：红得像火，粉得像霞，白得像雪<br>夸张+比喻：飞流直下三千尺</div><div class='figcap'>修辞叠加——答题抓主要手法</div>" },
    quiz: [
      { gen: () => GENP.xiuci(XC5) }, { gen: () => GENP.xiuci(XC5) }, { gen: () => GENP.xiuci(XC5) },
      { gen: () => GENP.xiuci(XC5) }, { gen: () => GENP.xiuci(XC5) },
    ] },
  "yw5.bb1": { icon: "🔀", name: "句式转换熟练度", trail: "yw5t3",
    lesson: { tag: "底层逻辑 1", title: "更复杂的把被句",
      say: "五年级的把被句更长更复杂：<br>「警察把小偷抓住了。」→「小偷被警察抓住了。」<br>「洪水把庄稼淹没了。」→「庄稼被洪水淹没了。」<br>注意：<b>无生命的主语也能造把字句</b>——洪水、大雪、大风都可以「把」。",
      care: "小心：<b>被字句里「被」后面必须是施动者</b>——「庄稼被洪水淹没了」，洪水是淹庄稼的「凶手」，位置别放错。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>👮 警察把小偷抓住了 ⇄ 小偷被警察抓住了<br>🌊 洪水把庄稼淹没了 ⇄ 庄稼被洪水淹没了<br>无生命主语照样能「把」能「被」</div><div class='figcap'>长句式转换——先找施动者和受动者</div>" },
    quiz: [
      { gen: () => GENP.babei(BB5) }, { gen: () => GENP.babei(BB5) }, { gen: () => GENP.babei(BB5) },
      { q: "「洪水把庄稼淹没了」改成被字句是？", type: "choice", opts: ["庄稼被洪水淹没了", "洪水被庄稼淹没了", "庄稼把洪水淹没了"], ans: 0, hint: "洪水淹庄稼，庄稼被淹——施动者（洪水）放「被」后面。" },
      { gen: () => GENP.babei(BB5) },
    ] },
  "yw5.bb2": { icon: "🏗️", name: "句子变形记", trail: "yw5t3",
    lesson: { tag: "底层逻辑 2", title: "转换自查两步法",
      say: "转换完自查两步：1️⃣ <b>动作查</b>——动词（淹没、抓住）还在原位吗？2️⃣ <b>角色查</b>——做动作的（警察）和挨动作的（小偷）位置换了吗？<br>两步都对，句子才真正变形成功。",
      care: "小心：<b>别把「了」弄丢</b>——「把瓶子打翻了」↔「瓶子被他打翻了」，句尾的「了」是句子的完成标志，转换时保留。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>✅ 自查两步：<br>① 动词在原位？② 主宾换位置？<br>③（附加）句尾「了」还在？</div><div class='figcap'>变形记——转完必须自查</div>" },
    quiz: [
      { gen: () => GENP.babei(BB5) }, { gen: () => GENP.babei(BB5) }, { gen: () => GENP.babei(BB5) },
      { gen: () => GENP.babei(BB5) }, { gen: () => GENP.babei(BB5) },
    ] },
  "yw5.bj1": { icon: "🩹", name: "病句门诊·重复啰嗦", trail: "yw5t4",
    lesson: { tag: "病句门诊 1", title: "说话别绕圈子",
      say: "五年级病句主攻<b>重复啰嗦</b>：<br>「他经常回忆<b>过去的往事</b>。」——往事 = 过去的事，重复！<br>「<b>大约</b>有 50 名<b>左右</b>的同学。」——大约和左右留一个就够。<br>还有<b>句式杂糅</b>：「他的家乡是山东济南人。」——「家乡是……」和「……人」混成了一句。",
      care: "小心：<b>两个意思相同的词挤在一起就是病</b>——「大约」和「左右」、「过去的」和「往事」，见面就得散伙。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🩹 五年级病句三型：<br>重复啰嗦（过去的往事）<br>双词重复（大约+左右）<br>句式杂糅（家乡是……人）</div><div class='figcap'>病句门诊——一个意思只说一遍</div>" },
    quiz: [
      { q: "「他经常回忆过去的往事。」怎么改？", type: "choice",
        opts: ["他经常回忆往事。", "他过去的经常回忆往事。", "他经常过去回忆往事。"], ans: 0,
        hint: "「往事」就是过去的事——删掉「过去的」，一个意思说一遍。" },
      { q: "「大约有 50 名左右的同学参加了比赛。」的毛病是？", type: "choice",
        opts: ["「大约」和「左右」重复，删一个", "「参加」用错", "缺少主语"], ans: 0,
        hint: "大约 ≈ 左右，两个都是「大概」——留一个就行。" },
      { q: "「他的家乡是山东济南人。」改对的是？", type: "choice",
        opts: ["他的家乡是山东济南。", "他家乡人是山东济南。", "他的家乡山东人是济南。"], ans: 0,
        hint: "「家乡是……」和「……人」两种句式混在一起（杂糅）——拆开留一种。" },
      { q: "「公园里盛开着五颜六色的红花。」的毛病是？", type: "choice",
        opts: ["「五颜六色」和「红」矛盾", "「盛开」用错", "缺宾语"], ans: 0,
        hint: "五颜六色（很多颜色）和红（一种颜色）打架——删「红」或删「五颜六色」。" },
      { q: "「我估计他大概明天会来。」怎么改？", type: "choice",
        opts: ["我估计他明天会来。", "我确定他大概明天会来。", "我估计他一定明天会来。"], ans: 0,
        hint: "估计 ≈ 大概，都表示不确定——留一个。" },
    ] },
  "yw5.bj2": { icon: "💊", name: "病句门诊·语序与矛盾", trail: "yw5t4",
    lesson: { tag: "病句门诊 2", title: "词序要合事理",
      say: "<b>词序颠倒</b>：「我们讨论并听取了校长的报告。」——事情顺序是先<b>听</b>后<b>讨论</b>，词序要跟事理走。<br><b>前后矛盾</b>：「我心神不定，心跳得非常平静。」——不安又平静，自己打自己。",
      care: "小心：<b>改词序题先想「事情实际怎么做」</b>——先听取再讨论、先学习再复习——句子要跟着生活的顺序走。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💊 词序颠倒：讨论并听取 → 听取并讨论<br>💊 前后矛盾：心神不定 + 非常平静<br>句子要跟着生活的顺序走</div><div class='figcap'>病句门诊第二诊——理顺顺序，消灭矛盾</div>" },
    quiz: [
      { q: "「我们讨论并听取了校长的报告。」怎么改？", type: "choice",
        opts: ["我们听取并讨论了校长的报告。", "我们讨论了校长并听取报告。", "校长讨论并听取了我们的报告。"], ans: 0,
        hint: "先「听」完才能「讨论」——词序要合乎事理。" },
      { q: "「我心神不定，心跳得非常平静。」的毛病是？", type: "choice",
        opts: ["前后矛盾——不安又说平静", "缺少主语", "用词重复"], ans: 0,
        hint: "「心神不定」和「非常平静」互相打架——把「平静」改成「厉害」就顺了。" },
      { q: "「展览馆里陈列着两千多年前新出土的文物。」的毛病是？", type: "choice",
        opts: ["词序颠倒——应说「新出土的两千多年前的文物」", "缺主语", "「陈列」用错"], ans: 0,
        hint: "两千多年前出土？那时文物还没埋进去呢——应说「新出土的两千多年前的文物」。" },
      { q: "「开会的人陆续到齐了，还有几个人没来。」错在哪？", type: "choice",
        opts: ["前后矛盾——到齐了就是都来了", "「陆续」用错", "缺少主语"], ans: 0,
        hint: "「到齐」= 全到了，「还有几个人没来」和它矛盾——删后半句或改「陆续到来」。" },
      { q: "「全班同学都积极参加课外活动，只有李明从不参加。」错在哪？", type: "choice",
        opts: ["前后矛盾——「都积极参加」和「从不参加」打架", "「参加」用错", "缺少主语"], ans: 0,
        hint: "「都积极参加」说全班都在参加，「只有李明从不参加」又说有人没参加——把「都」改成「大部分」就顺了。" },
    ] },
  "yw5.jf1": { icon: "🤝", name: "五年级近义词", trail: "yw5t5",
    lesson: { tag: "底层逻辑 1", title: "书面语升级",
      say: "五年级近义词开始「书面化」：<br>珍惜 ≈ 爱惜；勤奋 ≈ 勤勉；仰慕 ≈ 敬仰；简朴 ≈ 朴素；渊博 ≈ 广博。<br>书面词多用于作文：「爷爷学识<b>渊博</b>」比「知道得很多」高级。",
      care: "小心：<b>「斟酌」和「推敲」</b>都是「反复琢磨」——斟酌常用于权衡决定，推敲专指炼字选词（贾岛的故事）。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💎 珍惜 ≈ 爱惜　💪 勤奋 ≈ 勤勉<br>🙏 仰慕 ≈ 敬仰　📚 渊博 ≈ 广博<br>五年级词库——书面语升级包</div><div class='figcap'>近义词书面化——作文词汇升级</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY5, "jy") }, { gen: () => GENP.yfP(JY5, "jy") }, { gen: () => GENP.yfP(JY5, "jy") },
      { gen: () => GENP.yfP(JY5, "jy") },
      { q: "与「渊博」意思相近的词是？", type: "choice", opts: ["广博", "浅薄", "贫乏"], ans: 0, hint: "渊博 ≈ 广博——学问又深又广；浅薄、贫乏是反义词。" },
    ] },
  "yw5.jf2": { icon: "↔️", name: "五年级反义词", trail: "yw5t5",
    lesson: { tag: "底层逻辑 2", title: "高阶反义词对对碰",
      say: "五年级反义词继续升级：<br>深奥 ↔ 浅显；娴熟 ↔ 生疏；崭新 ↔ 陈旧；吝啬 ↔ 大方；脆弱 ↔ 坚强。<br>这些词在阅读理解里高频出现——认识它们，理解课文情感变化就不难。",
      care: "小心：<b>「吝啬」和「节俭」不是一回事</b>——节俭是美德（自己不浪费），吝啬是毛病（对别人小气）。反义词找「大方」，不是「节俭」！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📚 深奥 ↔ 浅显　🛠️ 娴熟 ↔ 生疏<br>🎁 崭新 ↔ 陈旧　🤝 吝啬 ↔ 大方<br>🥀 脆弱 ↔ 🌳 坚强</div><div class='figcap'>高阶反义词——阅读理解的常客</div>" },
    quiz: [
      { gen: () => GENP.yfP(FY5, "fy") }, { gen: () => GENP.yfP(FY5, "fy") }, { gen: () => GENP.yfP(FY5, "fy") },
      { gen: () => GENP.yfP(FY5, "fy") }, { gen: () => GENP.yfP(FY5, "fy") },
    ] },
  "yw5.duo1": { icon: "🔊", name: "五年级多音字", trail: "yw5t6",
    lesson: { tag: "底层逻辑 1", title: "书面语里的多音字",
      say: "五年级多音字藏在书面语里：<br><b>率</b>：效率 lǜ / 率领 shuài；<b>禁</b>：情不自禁 jīn / 禁止 jìn；<br><b>嚼</b>：咀嚼 jué（书面）/ 嚼东西 jiáo（口语）；<b>露</b>：露水 lù / 露马脚 lòu。<br>规律：<b>书面合成词一个音，口语词一个音</b>。",
      care: "小心：<b>「情不自禁」读 jīn</b>——「禁」表示「忍住」时读 jīn（情不自禁、弱不禁风）；表示「不允许」才读 jìn。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📊 效率 lǜ ↔ 🚩 率领 shuài<br>😶 情不自禁 jīn ↔ 🚫 禁止 jìn<br>💧 露水 lù ↔ 🐴 露马脚 lòu</div><div class='figcap'>书面多音字——合成词与口语词分工</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO5) }, { gen: () => GENP.duoP(DUO5) }, { gen: () => GENP.duoP(DUO5) },
      { q: "「情不自禁」的「禁」读？", type: "choice", opts: ["jīn", "jìn", "jǐn"], ans: 0, hint: "情不自禁 = 忍不住——「禁」表示「忍住」读 jīn。" },
      { gen: () => GENP.duoP(DUO5) },
    ] },
  "yw5.duo2": { icon: "🎯", name: "多音字终点站", trail: "yw5t6",
    lesson: { tag: "底层逻辑 2", title: "一词一音终极记忆法",
      say: "终极记忆法：<b>每个读音配一个固定词组</b>，见词读音：<br>薄 báo 纸 / 单薄 bó；差 chà 不多 / 出差 chāi；将 jiāng 来 / 大将 jiàng。<br>别背「薄有 báo bó 两个音」——要背「薄纸 báo、单薄 bó」两对词组。",
      care: "小心：<b>「出差」不读 chà</b>——差 chā 差别、chāi 出差、chà 差不多——这个字有多个常用音，词组必须成对记。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>📄 薄纸 báo ↔ 🎓 单薄 bó<br>🧳 出差 chāi ↔ 🤏 差不多 chà<br>词组成对背——见词读音不出错</div><div class='figcap'>多音字终点站——词组是最后的家</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO5) }, { gen: () => GENP.duoP(DUO5) }, { gen: () => GENP.duoP(DUO5) },
      { gen: () => GENP.duoP(DUO5) }, { gen: () => GENP.duoP(DUO5) },
    ] },
  "yw5.gs1": { icon: "🏯", name: "五年级古诗（上）", trail: "yw5t7",
    lesson: { tag: "背一背", title: "《蝉》《乞巧》《示儿》《题临安邸》",
      say: "五年级古诗开始「托物言志」：<br>🍃《蝉》（虞世南）：居高声自远，非是藉秋风——品格高，声名自然远。<br>🌠《乞巧》（林杰）：七夕今宵看碧霄，牵牛织女渡河桥。<br>🇨🇳《示儿》（陆游）：王师北定中原日，家祭无忘告乃翁——临终牵挂国家统一。<br>😔《题临安邸》（林升）：暖风熏得游人醉，直把杭州作汴州。",
      care: "小心：<b>《示儿》是陆游的绝笔</b>——临死前念念不忘的还是国家统一（「但悲不见九州同」），这是全诗的「诗眼」。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🍃 蝉·虞世南　🌠 乞巧·林杰<br>🇨🇳 示儿·陆游　😔 题临安邸·林升<br>🚩 己亥杂诗·龚自珍</div><div class='figcap'>上册古诗——托物言志，家国情怀</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsZuozheP(SHI5) },
      { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsZuozheP(SHI5) },
    ] },
  "yw5.gs2": { icon: "🌊", name: "五年级古诗（下）", trail: "yw5t7",
    lesson: { tag: "背一背", title: "《从军行》《凉州词》《枫桥夜泊》《渔歌子》",
      say: "五年级下册古诗风格多样：<br>🛡️《从军行》（王昌龄）：黄沙百战穿金甲，不破楼兰终不还。<br>🍶《凉州词》（王之涣）：羌笛何须怨杨柳，春风不度玉门关。<br>🌙《枫桥夜泊》（张继）：姑苏城外寒山寺，夜半钟声到客船。<br>🎣《渔歌子》（张志和）：青箬笠，绿蓑衣，斜风细雨不须归。",
      care: "小心：<b>《渔歌子》是词不是诗</b>——句子长短不一（词的长短句特点），有词牌名「渔歌子」；诗则句式整齐。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🛡️ 从军行·王昌龄　🍶 凉州词·王之涣<br>🌙 枫桥夜泊·张继　🎣 渔歌子·张志和<br>🚢 黄鹤楼送孟浩然之广陵·李白　🌿 乡村四月·翁卷</div><div class='figcap'>下册古诗——边塞、送别、田园全景</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsZuozheP(SHI5) },
      { gen: () => GENP.gsJieP(SHI5) }, { gen: () => GENP.gsZuozheP(SHI5) },
    ] },
  "yw5.lj1": { icon: "💎", name: "《论语》读书智慧", trail: "yw5t8",
    lesson: { tag: "记一记 1", title: "孔子的三句学习箴言",
      say: "五年级积累《论语》名句：<br>🧠 敏而好学，<b>不耻下问</b>——向不如自己的人请教不丢人。<br>🪞 知之为知之，<b>不知为不知，是知也</b>——诚实面对自己的知识盲区。<br>🔁 学而不厌，<b>诲人不倦</b>——学习不满足，教人不疲倦。",
      care: "小心：<b>「是知也」的「知」通「智」</b>——这才是智慧。通假字又出现了：知 = 智。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🧠 敏而好学 ↔ 不耻下问<br>🪞 知之为知之 ↔ 不知为不知<br>🔁 学而不厌 ↔ 诲人不倦</div><div class='figcap'>《论语》三句箴言——诚实、好问、不倦</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU5) }, { gen: () => GENP.ljJieP(YANYU5) }, { gen: () => GENP.ljJieP(YANYU5) },
      { q: "「敏而好学」的下一句是？", type: "choice", opts: ["不耻下问", "诲人不倦", "是知也"], ans: 0, hint: "敏而好学，不耻下问——《论语·公冶长》。" },
      { gen: () => GENP.ljJieP(YANYU5) },
    ] },
  "yw5.lj2": { icon: "⏳", name: "惜时名言", trail: "yw5t8",
    lesson: { tag: "记一记 2", title: "古人的时间管理",
      say: "三句惜时名言接力：<br>🌅 盛年不重来，<b>一日难再晨</b>（陶渊明）——最好的年华不会重来。<br>⏰ 及时当勉励，<b>岁月不待人</b>。<br>🧘 君子坦荡荡，<b>小人长戚戚</b>（《论语》）——做心胸开阔的人。",
      care: "小心：<b>「盛年」指壮年</b>——人生最好的时光，不是「盛开的花期」哦，是说人的黄金年龄。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🌅 盛年不重来 ↔ 一日难再晨<br>⏰ 及时当勉励 ↔ 岁月不待人<br>🧘 君子坦荡荡 ↔ 小人长戚戚</div><div class='figcap'>惜时名言——古人也懂时间管理</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU5) }, { gen: () => GENP.ljJieP(YANYU5) }, { gen: () => GENP.ljJieP(YANYU5) },
      { gen: () => GENP.ljJieP(YANYU5) },
      { q: "「盛年不重来」的下一句是？", type: "choice", opts: ["一日难再晨", "岁月不待人", "老大徒伤悲"], ans: 0, hint: "盛年不重来，一日难再晨——陶渊明《杂诗》。" },
    ] },
  "yw5.xj1": { icon: "👯", name: "慕幕暮再辨", trail: "yw5t9",
    lesson: { tag: "底层逻辑 1", title: "心字底的慕",
      say: "三年级学过暮幕墓，五年级补上第四兄弟<b>慕</b>：<br>❤️ 心字底（⺗）= <b>慕</b>——爱慕发自内心（羡慕、爱慕）；<br>☀️ 日字底 = <b>暮</b>——天色晚了；🧵 巾字底 = <b>幕</b>——大布；⛰️ 土字底 = <b>墓</b>——坟墓。<br>四个 mù，四种心肠：<b>看下半截</b>。",
      care: "小心：<b>「慕」的下面不是「小」</b>——是变形的心字底（⺗）！心有所慕，心字藏底。",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>❤️ 慕（⺗心）= 爱慕　☀️ 暮（日）= 天黑<br>🧵 幕（巾）= 大布　⛰️ 墓（土）= 坟墓</div><div class='figcap'>mù 家族四兄弟——下半截是身份证</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ5) }, { gen: () => GENP.xjP(XJ5) }, { gen: () => GENP.xjP(XJ5) },
      { q: "「羡慕」的「慕」下面是？", type: "choice", opts: ["变形的心字底（⺗）", "日", "小"], ans: 0, hint: "心有所慕——慕的心字底（⺗）藏在了下面。" },
      { gen: () => GENP.xjP(XJ5) },
    ] },
  "yw5.xj2": { icon: "🔍", name: "祥详抗杭娱误", trail: "yw5t9",
    lesson: { tag: "底层逻辑 2", title: "礻和讠的分工",
      say: "<b>礻（示字旁）</b>的字和福气、祭祀有关：祥（吉祥）、福、礼；<b>讠（言字旁）</b>的字和说话有关：详（详细描述）、误（说错话）。<br>提手旁的<b>抗</b>要用力（抗击）；木字旁的<b>杭</b>和木头有关（杭州的古船）——<b>偏旁分工，从不越界</b>。",
      care: "小心：<b>礻衻衤只差一点</b>——「祥」是示字旁（礻，一点）；「裙」是衣字旁（衤，两点）。一点之差，福气变衣裳。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🙏 礻：祥 福 礼（一点，管福气）<br>🗣️ 讠：详 误 让（管说话）<br>✋ 抗（扌）抗击　🌳 杭（木）杭州</div><div class='figcap'>礻讠分工明确——一点之差，各管一行</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ5) }, { gen: () => GENP.xjP(XJ5) }, { gen: () => GENP.xjP(XJ5) },
      { gen: () => GENP.xjP(XJ5) }, { gen: () => GENP.xjP(XJ5) },
    ] },
});

/* ---------- 六年级主线 ---------- */
Object.assign(LEVELS, {
  "yw6.wy1": { icon: "📜", name: "伯牙鼓琴", trail: "yw6t1",
    lesson: { tag: "文言综合 1", title: "知音的故事",
      say: "「伯牙<b>鼓</b>（弹）琴，锺子期听之。方鼓琴而<b>志</b>（心里想着）在太山，锺子期曰：『<b>善哉</b>（好啊），乎鼓琴，巍巍乎若太山。』」<br>子期能听出伯牙琴声里的高山流水——这就是「知音」。子期死后，伯牙破琴绝弦，终身不复鼓琴。",
      care: "小心：<b>「鼓琴」的「鼓」是「弹」</b>——古文的「鼓」可作弹奏讲；「善哉」的「善」是「好」，不是「善良」。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>鼓=弹　志=心里想着　善哉=好啊<br>知音：懂你琴声的人<br>伯牙绝弦——知音难觅</div><div class='figcap'>伯牙鼓琴——高山流水遇知音</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY6) }, { gen: () => GENP.wenyan(WY6) }, { gen: () => GENP.wenyan(WY6) },
      { q: "「伯牙鼓琴」的「鼓」是什么意思？", type: "choice", opts: ["弹", "打鼓", "敲"], ans: 0, hint: "古文的「鼓琴」就是弹琴——鼓在这里是弹奏。" },
      { gen: () => GENP.wenyan(WY6) },
    ] },
  "yw6.wy2": { icon: "☀️", name: "两小儿辩日与学弈", trail: "yw6t1",
    lesson: { tag: "文言综合 2", title: "孔子辩不过小孩？",
      say: "《两小儿辩日》：「我以日始出时<b>去</b>（距离）人近」「<b>及</b>（等到）日中则如盘盂」「孰为汝多<b>知</b>（同智）乎」——两个小孩辩论太阳早晚远近，孔子也答不上。<br>《学弈》：「弈秋，通国之<b>善</b>（擅长）弈者也」——同样学棋，专心的人进步，「一心以为有<b>鸿鹄</b>（天鹅）将至」的人<b>弗若</b>（不如）之。",
      care: "小心：<b>「去人近」的「去」是「距离」</b>——古文「去」常表距离（离……近）；「知」通「智」又是通假字！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>去=距离　及=等到　知通智<br>善=擅长　鸿鹄=天鹅　弗若=不如<br>学弈：专心者胜</div><div class='figcap'>两小儿辩日——敢于质疑；学弈——专心致志</div>" },
    quiz: [
      { gen: () => GENP.wenyan(WY6) }, { gen: () => GENP.wenyan(WY6) }, { gen: () => GENP.wenyan(WY6) },
      { q: "「我以日始出时去人近」的「去」是什么意思？", type: "choice", opts: ["距离", "离开", "回去"], ans: 0, hint: "古文「去」常作「距离」讲——太阳刚出来时离人近。" },
      { gen: () => GENP.wenyan(WY6) },
    ] },
  "yw6.gs1": { icon: "🏯", name: "六年级古诗（上）", trail: "yw6t2",
    lesson: { tag: "背一背", title: "《宿建德江》《六月二十七日望湖楼醉书》《江南春》",
      say: "六年级古诗意境更深：<br>🛶《宿建德江》（孟浩然）：野旷天低树，江清月近人——愁在旅途。<br>⛈️《六月二十七日望湖楼醉书》（苏轼）：黑云翻墨未遮山，白雨跳珠乱入船——夏日急雨。<br>🌸《江南春》（杜牧）：南朝四百八十寺，多少楼台烟雨中。<br>🌊《浪淘沙》（刘禹锡）：九曲黄河万里沙。<br>🏞️《书湖阴先生壁》（王安石）：一水护田将绿绕，两山排闼送青来。",
      care: "小心：<b>「两山排闼送青来」用了拟人</b>——山「推开门」把绿色送进来（排闼 = 推门），山水成了热情的朋友。",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🛶 宿建德江·孟浩然　⛈️ 望湖楼醉书·苏轼<br>🌸 江南春·杜牧　🌊 浪淘沙·刘禹锡<br>🏞️ 书湖阴先生壁·王安石</div><div class='figcap'>上册古诗——烟雨江南，山水有情</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsZuozheP(SHI6) },
      { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsZuozheP(SHI6) },
    ] },
  "yw6.gs2": { icon: "🪨", name: "六年级古诗（下）", trail: "yw6t2",
    lesson: { tag: "背一背", title: "《石灰吟》《竹石》《泊船瓜洲》《马诗》",
      say: "六年级下册古诗全是「言志」名篇：<br>🪨《石灰吟》（于谦）：粉骨碎身浑不怕，要留清白在人间——石灰=清白人格。<br>🎋《竹石》（郑燮）：千磨万击还坚劲，任尔东西南北风——竹=坚韧。<br>🏇《马诗》（李贺）：何当金络脑，快走踏清秋——马=建功立业的渴望。<br>🌅《长歌行》：少壮不努力，老大徒伤悲。<br>🌙《泊船瓜洲》（王安石）：春风又绿江南岸——「绿」字千锤百炼。",
      care: "小心：<b>「春风又绿江南岸」的「绿」是动词</b>——「吹绿了」，据说王安石改过「到、入、满」十几次才定「绿」。炼字炼到极致！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🪨 石灰吟·于谦　🎋 竹石·郑燮<br>🏇 马诗·李贺　🌅 长歌行·汉乐府<br>🌙 泊船瓜洲·王安石　🏮 寒食·韩翃　🌕 十五夜望月·王建</div><div class='figcap'>下册古诗——咏物言志的巅峰之作</div>" },
    quiz: [
      { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsZuozheP(SHI6) },
      { gen: () => GENP.gsJieP(SHI6) }, { gen: () => GENP.gsZuozheP(SHI6) },
    ] },
  "yw6.xc1": { icon: "✨", name: "修辞综合识别", trail: "yw6t3",
    lesson: { tag: "底层逻辑 1", title: "四种手法一网打尽",
      say: "六年级要把四种修辞练成「秒判」：<br>看到「像、好似、仿佛」→ 先想<b>比喻</b>；<br>看到事物做人的动作 → <b>拟人</b>；<br>看到三句以上同结构 → <b>排比</b>；<br>看到「三千丈、十里香」→ <b>夸张</b>。<br>「蟋蟀在平台上弹琴」——弹琴是人的动作 → 拟人！",
      care: "小心：<b>「桂子花开，十里飘香」是夸张不是写实</b>——香气真能飘十里吗？放大到不可能就是夸张。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>像/好似 → 比喻　人的动作 → 拟人<br>三句同结构 → 排比　放大到离谱 → 夸张<br>秒判四步——特征对号入座</div><div class='figcap'>修辞综合——特征识别法</div>" },
    quiz: [
      { gen: () => GENP.xiuci(XC6) }, { gen: () => GENP.xiuci(XC6) }, { gen: () => GENP.xiuci(XC6) },
      { gen: () => GENP.xiuci(XC6) },
      { q: "「蟋蟀在平台上弹琴」用的修辞是？", type: "choice", opts: ["拟人", "比喻", "夸张"], ans: 0, hint: "弹琴是人的动作——蟋蟀被当成了音乐家，这是拟人。" },
      { gen: () => GENP.xiuci(XC6) },
    ] },
  "yw6.xc2": { icon: "🏆", name: "修辞满分冲刺", trail: "yw6t3",
    lesson: { tag: "底层逻辑 2", title: "修辞的表达效果",
      say: "六年级不只认修辞，还要说<b>效果</b>：<br>比喻让事物<b>形象生动</b>；拟人让景物<b>有情有义</b>；排比让气势<b>层层递进</b>；夸张让特征<b>鲜明突出</b>。<br>答题模板：「本句运用了……修辞，生动形象地写出了……，表达了……的感情。」",
      care: "小心：<b>模板不是万能的</b>——先看清句子真的用了这种修辞再套模板，硬套会闹笑话。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>比喻→形象生动　拟人→有情有义<br>排比→气势递进　夸张→特征突出<br>答题模板：手法 + 写出了什么 + 表达什么情</div><div class='figcap'>修辞满分冲刺——认得出，说得清</div>" },
    quiz: [
      { gen: () => GENP.xiuci(XC6) }, { gen: () => GENP.xiuci(XC6) }, { gen: () => GENP.xiuci(XC6) },
      { gen: () => GENP.xiuci(XC6) }, { gen: () => GENP.xiuci(XC6) },
    ] },
  "yw6.bb1": { icon: "🔀", name: "把被句冲刺", trail: "yw6t4",
    lesson: { tag: "底层逻辑 1", title: "考试高频句式",
      say: "六年级把被句常考<b>长句转换</b>：<br>「消防员把大火扑灭了。」→「大火被消防员扑灭了。」<br>「雪花把田野覆盖了。」→「田野被雪花覆盖了。」<br>句子再长，套路不变：<b>施动者 ↔ 受动者换位，「把」「被」互换</b>。",
      care: "小心：<b>别丢修饰语</b>——「大火被勇敢的消防员扑灭了」，「勇敢的」这个修饰语跟着消防员走，别落下。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🚒 消防员把大火扑灭了 ⇄ 大火被消防员扑灭了<br>❄️ 雪花把田野覆盖了 ⇄ 田野被雪花覆盖了<br>修饰语跟着主人走</div><div class='figcap'>把被句冲刺——长句转换不丢分</div>" },
    quiz: [
      { gen: () => GENP.babei(BB6) }, { gen: () => GENP.babei(BB6) }, { gen: () => GENP.babei(BB6) },
      { q: "「猫把老鼠抓住了」改成被字句是？", type: "choice", opts: ["老鼠被猫抓住了", "猫被老鼠抓住了", "老鼠把猫抓住了"], ans: 0, hint: "猫抓老鼠——老鼠被猫抓住；别把追捕关系弄反了。" },
      { gen: () => GENP.babei(BB6) },
    ] },
  "yw6.bb2": { icon: "🏗️", name: "句式收尾战", trail: "yw6t4",
    lesson: { tag: "底层逻辑 2", title: "小学句式总验收",
      say: "小学阶段句式转换收官验收：<br>✅ 把字句 ⇄ 被字句（主宾换位）；✅ 转换后意思不变；✅ 修饰语跟着主人走；✅ 句尾语气词保留。<br>四条全过，句式转换从此不丢分——这也是小升初的高频考点。",
      care: "小心：<b>转换题做完务必回读</b>——「钱包被小偷偷走了」对，「钱包把小偷偷走了」错——谁偷谁，别弄反！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>✅ 主宾换位　✅ 意思不变<br>✅ 修饰语随主　✅ 语气词保留<br>四条全过 = 句式转换毕业</div><div class='figcap'>句式收尾战——四条验收标准</div>" },
    quiz: [
      { gen: () => GENP.babei(BB6) }, { gen: () => GENP.babei(BB6) }, { gen: () => GENP.babei(BB6) },
      { gen: () => GENP.babei(BB6) }, { gen: () => GENP.babei(BB6) },
    ] },
  "yw6.jf1": { icon: "🤝", name: "六年级近义词", trail: "yw6t5",
    lesson: { tag: "底层逻辑 1", title: "高阶词汇收官",
      say: "六年级近义词收官团：<br>郑重 ≈ 慎重（都认真）；慈祥 ≈ 慈爱（长辈的温柔）；沉默 ≈ 缄默（不说话）；奋斗 ≈ 拼搏（努力争取）。<br>辨析高阶近义词，看<b>搭配对象</b>：「郑重宣布」不说「慎重宣布」，「沉默寡言」不说「缄默寡言」——搭配有惯性。",
      care: "小心：<b>「沉默」和「缄默」书面度不同</b>——日常说沉默，公文说缄默（三缄其口）。意思相近，语体有别。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🎩 郑重 ≈ 慎重　👵 慈祥 ≈ 慈爱<br>🤐 沉默 ≈ 缄默　⚔️ 奋斗 ≈ 拼搏<br>高阶近义词——看搭配对象辨析</div><div class='figcap'>近义词收官——搭配有惯性</div>" },
    quiz: [
      { gen: () => GENP.yfP(JY6, "jy") }, { gen: () => GENP.yfP(JY6, "jy") }, { gen: () => GENP.yfP(JY6, "jy") },
      { gen: () => GENP.yfP(JY6, "jy") },
      { q: "与「郑重」意思相近的词是？", type: "choice", opts: ["慎重", "轻率", "敷衍"], ans: 0, hint: "郑重 ≈ 慎重——都很认真；轻率、敷衍是反义方向。" },
    ] },
  "yw6.jf2": { icon: "↔️", name: "六年级反义词", trail: "yw6t5",
    lesson: { tag: "底层逻辑 2", title: "小学反义词总决算",
      say: "反义词总决算：<br>果断 ↔ 犹豫；含糊 ↔ 明确；繁重 ↔ 轻松；清澈 ↔ 浑浊；振作 ↔ 颓丧；新鲜 ↔ 陈腐。<br>六年攒下的反义词对子，是阅读理解与作文的<b>双重底牌</b>。",
      care: "小心：<b>「清澈」说水，「清爽」说感觉</b>——清澈的反义词是浑浊（水的状态）；别拿「清爽」硬配「浑浊」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⚡ 果断 ↔ 🤔 犹豫　💧 清澈 ↔ 🥶 浑浊<br>🌟 振作 ↔ 😔 颓丧　🆕 新鲜 ↔ 🥀 陈腐<br>反义词总决算——六年存货清点</div><div class='figcap'>反义词总决算——阅读作文双底牌</div>" },
    quiz: [
      { gen: () => GENP.yfP(FY6, "fy") }, { gen: () => GENP.yfP(FY6, "fy") }, { gen: () => GENP.yfP(FY6, "fy") },
      { gen: () => GENP.yfP(FY6, "fy") }, { gen: () => GENP.yfP(FY6, "fy") },
    ] },
  "yw6.duo1": { icon: "🔊", name: "多音字易错音", trail: "yw6t6",
    lesson: { tag: "底层逻辑 1", title: "这些音最容易读错",
      say: "六年级易错多音字清点：<br><b>宿</b>：宿舍 sù / 星宿 xiù；<b>咽</b>：咽喉 yān / 狼吞虎咽 yàn；<br><b>脉</b>：山脉 mài / 含情脉脉 mò；<b>哄</b>：哄堂大笑 hōng / 哄孩子 hǒng。<br>「含情脉脉」千万别读 mài——它说的是眼神含情，读 mò。",
      care: "小心：<b>「星宿」读 xiù</b>——「宿」表示夜晚住宿读 sù，表示星座单位读 xiù。天文用语要单独记。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>🏨 宿舍 sù ↔ ✨ 星宿 xiù<br>🫁 咽喉 yān ↔ 🍚 狼吞虎咽 yàn<br>💓 含情脉脉 mò（不读 mài！）</div><div class='figcap'>易错音清点——考试前的最后排查</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO6) }, { gen: () => GENP.duoP(DUO6) }, { gen: () => GENP.duoP(DUO6) },
      { q: "「含情脉脉」的「脉」读？", type: "choice", opts: ["mò", "mài", "mù"], ans: 0, hint: "含情脉脉（mò）——形容眼神含情；山脉、血脉才读 mài。" },
      { gen: () => GENP.duoP(DUO6) },
    ] },
  "yw6.duo2": { icon: "🎯", name: "多音字毕业考", trail: "yw6t6",
    lesson: { tag: "底层逻辑 2", title: "六年多音字总集",
      say: "小学六年多音字毕业总集：把字放进词语——<br>泊 bó 停泊 / pō 湖泊；冠 guān 鸡冠 / guàn 冠军；屏 píng 屏幕 / bǐng 屏住呼吸；载 zǎi 记载 / zài 载重。<br>毕业标准：<b>见词读音，出口不错</b>。",
      care: "小心：<b>「屏住呼吸」读 bǐng</b>——屏风、屏幕读 píng（名词）；「屏住」（忍住、憋住）这个动作读 bǐng。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>⚓ 停泊 bó ↔ 🏞️ 湖泊 pō<br>🐓 鸡冠 guān ↔ 🏆 冠军 guàn<br>📱 屏幕 píng ↔ 😤 屏住呼吸 bǐng</div><div class='figcap'>多音字毕业考——见词读音，出口不错</div>" },
    quiz: [
      { gen: () => GENP.duoP(DUO6) }, { gen: () => GENP.duoP(DUO6) }, { gen: () => GENP.duoP(DUO6) },
      { gen: () => GENP.duoP(DUO6) }, { gen: () => GENP.duoP(DUO6) },
    ] },
  "yw6.xj1": { icon: "👯", name: "裁栽载分家", trail: "yw6t7",
    lesson: { tag: "底层逻辑 1", title: "半包围里的字谜",
      say: "zài/cái 三兄弟，谜底藏在<b>半包围里</b>：<br>🌳 木字在里面 = <b>栽</b>（栽树——种的是树木）；<br>👕 衣字在里面 = <b>裁</b>（裁剪——剪的是衣料）；<br>🚗 车字在里面 = <b>载</b>（装载——运的是货物）。<br>包在里面的是什么，字义就是什么。",
      care: "小心：<b>「载歌载舞」的「载」是「又……又……」</b>——又是唱歌又是跳舞（读 zài）；「记载」读 zǎi。这个字还藏着多音身份！",
      fig: "<div style='font-size:20px;text-align:center;line-height:2'>🌳 栽（里藏木）= 种树　👕 裁（里藏衣）= 裁剪<br>🚗 载（里藏车）= 装载<br>半包围里的字谜——看里面定字义</div><div class='figcap'>裁栽载——半包围字谜三兄弟</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ6) }, { gen: () => GENP.xjP(XJ6) }, { gen: () => GENP.xjP(XJ6) },
      { q: "「我们（　）下一棵小树苗」填哪个字？", type: "choice", opts: ["栽", "裁", "载"], ans: 0, hint: "种树——里面藏着木字，是「栽」。" },
      { gen: () => GENP.xjP(XJ6) },
    ] },
  "yw6.xj2": { icon: "🔍", name: "竟境镜峻竣俊", trail: "yw6t7",
    lesson: { tag: "底层逻辑 2", title: "易错字大扫除",
      say: "毕业前最后一批易错字：<br>「<b>竟</b>然」立字头（出乎意料）；「环<b>境</b>」土字旁（与土地有关）；「<b>镜</b>子」金字旁（金属做的）。<br>「险<b>峻</b>」山字旁（山势陡峭）；「<b>竣</b>工」立字旁（站立完工）。<br>峻和竣都带「夋」声旁——偏旁分工：山峻、立竣。",
      care: "小心：<b>「峻」和「竣」读音一样</b>——但「险峻」归山（山字旁），「竣工」归立（立字旁，站立完工）。写错偏旁就是错别字！",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>😲 竟（立字头）= 竟然　🗺️ 境（土）= 环境　🪞 镜（钅）= 镜子<br>⛰️ 峻（山）= 险峻　🏛️ 竣（立）= 竣工</div><div class='figcap'>易错字大扫除——偏旁不骗人</div>" },
    quiz: [
      { gen: () => GENP.xjP(XJ6) }, { gen: () => GENP.xjP(XJ6) }, { gen: () => GENP.xjP(XJ6) },
      { gen: () => GENP.xjP(XJ6) }, { gen: () => GENP.xjP(XJ6) },
    ] },
  "yw6.bj1": { icon: "🩹", name: "病句综合·矛盾与分类", trail: "yw6t9",
    lesson: { tag: "病句综合 1", title: "前后矛盾与分类不当",
      say: "六年级病句两大高频：<br>💥 <b>前后矛盾</b>：「我<b>肯定</b>这件事<b>大概</b>是老王干的。」——肯定和大概打架！<br>🗂️ <b>分类不当</b>：「菜市场里有黄瓜、西红柿、<b>苹果</b>等蔬菜。」——苹果是水果，混不进蔬菜堆！<br>病因常藏在「都/只有」「肯定/大概」这类词的对立里。",
      care: "小心：<b>「都……只有……」是矛盾高发区</b>——「全班都到了，只有小明没来」前后打架，改成「大部分同学到了」。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💥 前后矛盾：肯定 + 大概<br>🗂️ 分类不当：苹果混进蔬菜<br>矛盾藏在反义词同框的地方</div><div class='figcap'>病句综合——揪出打架的词</div>" },
    quiz: [
      { q: "「我肯定这件事大概是老王干的。」怎么改？", type: "choice",
        opts: ["删「大概」——肯定就不该大概", "删「肯定」留「大概」也不行", "「老王」改成「别人」"], ans: 0,
        hint: "「肯定」和「大概」一个确定一个不确定——前后矛盾，删「大概」最干净。" },
      { q: "「菜市场里有黄瓜、西红柿、苹果等蔬菜。」的毛病是？", type: "choice",
        opts: ["分类不当——苹果是水果不是蔬菜", "「有」用错", "缺少主语"], ans: 0,
        hint: "「等蔬菜」要兜住列举的所有东西——苹果是水果，混不进来。" },
      { q: "「全班同学都到了，只有小明没来。」错在哪？", type: "choice",
        opts: ["前后矛盾——都到了就没有「只有没来」", "「只有」用错", "缺主语"], ans: 0,
        hint: "「都到了」= 全到；「只有小明没来」说没全到——改成「大部分同学都到了」。" },
      { q: "「因为天气冷，所以他坚持锻炼身体。」的关联词用对了吗？", type: "choice",
        opts: ["不对——应该用「虽然……但是」", "对了", "应该用「不但……而且」"], ans: 0,
        hint: "天冷还坚持锻炼是<b>转折</b>关系：虽然天气冷，但是他坚持锻炼。" },
      { q: "「这里的风景美丽得很，是世界上最美的风景之一。」矛盾吗？", type: "choice",
        opts: ["矛盾——「最美」和「之一」打架", "不矛盾", "「风景」用错"], ans: 0,
        hint: "「最」只有一个，「之一」好几个——改「是最美的风景」或「是世界著名的风景之一」。" },
    ] },
  "yw6.bj2": { icon: "💊", name: "病句综合·全类型收官", trail: "yw6t9",
    lesson: { tag: "病句综合 2", title: "小学病句全类型总验收",
      say: "六种病句类型一网打尽：成分残缺、用词不当、重复啰嗦、词序颠倒、前后矛盾、分类不当。<br>改病句流程：<b>读句子 → 找病因 → 最小改动 → 回读检查</b>——四年练成的本事，最后全验收。",
      care: "小心：<b>关联词也是重灾区</b>——「不但……而且」表递进，「虽然……但是」表转折，「因为……所以」表因果——关系搞错，句子就歪。",
      fig: "<div style='font-size:19px;text-align:center;line-height:2'>💊 病句六型全验收：<br>残缺 · 用词 · 重复 · 语序 · 矛盾 · 分类<br>读 → 找 → 改 → 查</div><div class='figcap'>病句收官——六型全通，小学病句毕业</div>" },
    quiz: [
      { q: "「多读多写，写作水平就能提高。」这句话有毛病吗？", type: "choice",
        opts: ["成分残缺——缺主语，补「我们」更完整", "没有毛病", "关联词用错"], ans: 0,
        hint: "谁多读多写？谁的水平提高？补上主语「我们」句子才完整。" },
      { q: "「他首先第一个发言。」的毛病是？", type: "choice",
        opts: ["「首先」和「第一个」重复", "「发言」用错", "缺主语"], ans: 0,
        hint: "首先 = 第一个——两个意思挤在一起，删一个。" },
      { q: "「通过这次运动会，使我明白了团结的力量。」的毛病是？", type: "choice",
        opts: ["「通过……使……」把主语吃掉了", "「力量」用错", "「明白」用错"], ans: 0,
        hint: "「通过」和「使」连用，句子就没了主语——删「使」，让「这次运动会」当主语。" },
      { q: "「他的看法基本上完全正确。」怎么改？", type: "choice",
        opts: ["删「基本上」或「完全」", "删「看法」", "「正确」改成「错误」"], ans: 0,
        hint: "基本上 ≠ 完全——程度打架，留一个。" },
      { q: "「我校开展了植树活动，全体同学基本上都参加了，只有生病的小华没参加。」的毛病是？", type: "choice",
        opts: ["「全体……都」与「只有小华没参加」矛盾", "「开展」用错", "缺少宾语"], ans: 0,
        hint: "全体都参加 + 只有小华没参加 = 打架——改成「大部分同学都参加了」。" },
    ] },
});

/* ---------- 六年级补线：日积月累（yw6t8） ---------- */
Object.assign(LEVELS, {
  "yw6.lj1": { icon: "💎", name: "励志名句", trail: "yw6t8",
    lesson: { tag: "记一记 1", title: "鞠躬尽瘁，死而后已",
      say: "六年级的积累走向人生道理：<br>🕯️ <b>鞠躬尽瘁，死而后已</b>——诸葛亮《后出师表》：竭尽全力，到死才停止。<br>🌊 <b>人固有一死，或重于泰山，或轻于鸿毛</b>——司马迁：死的价值有轻重之分。<br>🌱 有志者事<b>竟</b>成——有志气的人，事情最终能办成。",
      care: "小心：<b>「鞠躬尽瘁」的「瘁」是「劳累」</b>——不是「憔悴」的憔悴脸；鞠躬：恭敬谨慎；尽瘁：竭尽劳苦。成语字面拆开记！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>🕯️ 鞠躬尽瘁，死而后已——诸葛亮<br>🌊 人固有一死——司马迁<br>🌱 有志者事竟成</div><div class='figcap'>六年级积累——人生格局的句子</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU6) }, { gen: () => GENP.ljJieP(YANYU6) }, { gen: () => GENP.ljJieP(YANYU6) },
      { q: "「鞠躬尽瘁，死而后已」出自谁的作品？", type: "choice", opts: ["诸葛亮《后出师表》", "司马迁《史记》", "孔子《论语》"], ans: 0, hint: "诸葛亮《后出师表》——竭尽全力，到死方休，鞠躬尽瘁的千古名句。" },
      { gen: () => GENP.ljJieP(YANYU6) },
    ] },
  "yw6.lj2": { icon: "⏳", name: "时间与友谊", trail: "yw6t8",
    lesson: { tag: "记一记 2", title: "毕业前的最后积累",
      say: "收官积累聚焦「时间与离别」：<br>⏳ <b>一寸光阴一寸金，寸金难买寸光阴</b>——时间用钱买不到。<br>🍂 <b>莫愁前路无知己，天下谁人不识君</b>——高适送别董大：别愁没朋友，天下人谁不认识你！<br>🌅 <b>明日复明日，明日何其多</b>——明天接着明天，事情永远做不完。",
      care: "小心：<b>「莫愁前路无知己」是送别诗</b>——高适《别董大》劝朋友别担心前路，不是自己发愁。古诗的情感方向要看清：这句是<b>宽慰</b>！",
      fig: "<div style='font-size:17px;text-align:center;line-height:2'>⏳ 一寸光阴一寸金 ↔ 寸金难买寸光阴<br>🍂 莫愁前路无知己 ↔ 天下谁人不识君<br>🌅 明日复明日 ↔ 明日何其多</div><div class='figcap'>最后的积累——时间、友谊、惜时收尾</div>" },
    quiz: [
      { gen: () => GENP.ljJieP(YANYU6) }, { gen: () => GENP.ljJieP(YANYU6) }, { gen: () => GENP.ljJieP(YANYU6) },
      { gen: () => GENP.ljJieP(YANYU6) },
      { q: "「莫愁前路无知己」的下一句是？", type: "choice", opts: ["天下谁人不识君", "西出阳关无故人", "天涯何处无芳草"], ans: 0, hint: "莫愁前路无知己，天下谁人不识君——高适《别董大》，送别时的宽慰话。" },
    ] },
});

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

/* ============================================================
   2-6 年级扩展（统编版口径：按教材年级知识结构组织，词库精选通识）
   一年级数据与生成器零改动——新年级全部走参数化生成器层 GENP
   池条目均自带干扰项，从源头杜绝双解与撞车
   ============================================================ */

/* ---------- 多音字库 [字, 音1, 词1, 音2, 词2]（均规范常用音） ---------- */
const DUO2 = [
  ["长", "cháng", "长短", "zhǎng", "长大"], ["乐", "lè", "快乐", "yuè", "音乐"],
  ["只", "zhī", "一只鸟", "zhǐ", "只有"], ["还", "hái", "还有", "huán", "还书"],
  ["好", "hǎo", "好人", "hào", "爱好"], ["觉", "jiào", "睡觉", "jué", "觉得"],
  ["种", "zhǒng", "种子", "zhòng", "种树"], ["教", "jiāo", "教书", "jiào", "教室"],
  ["兴", "xīng", "兴旺", "xìng", "高兴"], ["空", "kōng", "天空", "kòng", "空地"],
  ["地", "dì", "土地", "de", "轻轻地走"],
];
const DUO3 = [
  ["曲", "qǔ", "歌曲", "qū", "弯曲"], ["假", "jiǎ", "真假", "jià", "放假"],
  ["降", "jiàng", "降落", "xiáng", "投降"], ["都", "dōu", "都是", "dū", "首都"],
  ["重", "zhòng", "重量", "chóng", "重复"], ["数", "shù", "数学", "shǔ", "数一数"],
  ["处", "chù", "到处", "chǔ", "相处"], ["几", "jǐ", "几个", "jī", "几乎"],
  ["间", "jiān", "中间", "jiàn", "间接"], ["传", "chuán", "传说", "zhuàn", "传记"],
];
const DUO4 = [
  ["参", "cān", "参加", "shēn", "人参"], ["似", "shì", "似的", "sì", "相似"],
  ["便", "biàn", "方便", "pián", "便宜"], ["挑", "tiāo", "挑水", "tiǎo", "挑战"],
  ["担", "dān", "担心", "dàn", "重担"], ["缝", "féng", "缝补", "fèng", "缝隙"],
  ["磨", "mó", "磨刀", "mò", "石磨"], ["卷", "juǎn", "卷起", "juàn", "试卷"],
  ["藏", "cáng", "躲藏", "zàng", "西藏"], ["折", "zhé", "打折", "shé", "绳子折了"],
];
const DUO5 = [
  ["薄", "báo", "薄纸", "bó", "单薄"], ["差", "chà", "差不多", "chāi", "出差"],
  ["调", "tiáo", "调整", "diào", "声调"], ["将", "jiāng", "将来", "jiàng", "大将"],
  ["率", "lǜ", "效率", "shuài", "率领"], ["尽", "jìn", "尽力", "jǐn", "尽快"],
  ["禁", "jīn", "情不自禁", "jìn", "禁止"], ["露", "lù", "露水", "lòu", "露马脚"],
  ["嚼", "jiáo", "嚼东西", "jué", "咀嚼"], ["晃", "huàng", "晃动", "huǎng", "明晃晃"],
];
const DUO6 = [
  ["泊", "bó", "停泊", "pō", "湖泊"], ["冠", "guān", "鸡冠", "guàn", "冠军"],
  ["脉", "mài", "山脉", "mò", "含情脉脉"], ["咽", "yān", "咽喉", "yàn", "狼吞虎咽"],
  ["屏", "píng", "屏幕", "bǐng", "屏住呼吸"], ["载", "zǎi", "记载", "zài", "载重"],
  ["扎", "zhā", "扎针", "zā", "扎小辫"], ["宿", "sù", "宿舍", "xiù", "星宿"],
  ["哄", "hōng", "哄堂大笑", "hǒng", "哄孩子"], ["雀", "què", "麻雀", "qiāo", "家雀儿"],
];

/* ---------- 形近字家族 [家族串, 选字填空句（含＿＿）, 答案字, 提示] ---------- */
const XJ2 = [
  ["青清请晴情", "明天天气很（＿＿），我们去放风筝。", "晴", "有太阳才叫晴天——日字旁的晴"],
  ["青清请晴情", "有礼貌的小朋友进门先（＿＿）问一声。", "请", "开口说话用言字旁——请"],
  ["青清请晴情", "溪水很（＿＿），能看见小鱼游来游去。", "清", "水干净才清澈——三点水的清"],
  ["抱包跑炮泡", "我张开双臂（＿＿）住了妈妈。", "抱", "用手环住——提手旁的抱"],
  ["抱包跑炮泡", "小鱼吐出一串水（＿＿）。", "泡", "水泡离不开水——三点水的泡"],
  ["抱包跑炮泡", "运动会上我最喜欢（＿＿）步。", "跑", "跑步要用脚——足字旁的跑"],
  ["皮波坡破被", "一阵风吹过，湖面荡起（＿＿）纹。", "波", "水波离不开水——三点水的波"],
  ["皮波坡破被", "上山的小（＿＿）又陡又滑。", "坡", "山坡堆着土——提土旁的坡"],
  ["己已巳", "我（＿＿）经写完作业了。", "已", "口诀：开口己，半口已，闭口巳——已经是半开口"],
];
const XJ3 = [
  ["暮幕墓", "傍晚，天色渐渐（＿＿）了下来。", "暮", "太阳落进草丛，天色暗了——日字底的暮"],
  ["暮幕墓", "舞台的大（＿＿）缓缓拉开，演出开始了。", "幕", "幕布像一块大布——巾字底的幕"],
  ["暮幕墓", "清明节，我们去给先烈扫（＿＿）。", "墓", "坟墓在土里——土字底的墓"],
  ["辩辨辫", "法庭上，律师要善于争（＿＿）。", "辩", "辩论要开口说话——中间言字旁（讠）的辩"],
  ["辩辨辫", "我们要学会（＿＿）是非。", "辨", "分辨要睁大眼睛——中间一点一撇像眯眼看"],
  ["辩辨辫", "妹妹扎着两条小（＿＿）子。", "辫", "辫子要用丝线编——中间绞丝旁（纟）的辫"],
  ["燥躁操", "秋天气候干（＿＿），要多喝水。", "燥", "干燥得像要着火——火字旁的燥"],
  ["燥躁操", "他心里很急（＿＿），在屋里走来走去。", "躁", "急躁得直跺脚——足字旁的躁"],
  ["遥摇谣", "小船在水里轻轻（＿＿）晃。", "摇", "摇摆要用手——提手旁的摇"],
  ["遥摇谣", "奶奶哼起了熟悉的童（＿＿）。", "谣", "童谣要用嘴唱——言字旁的谣"],
];
const XJ4 = [
  ["钞抄吵", "好词好句要（＿＿）在笔记本上。", "抄", "抄写用手写——提手旁的抄"],
  ["钩沟构", "水（＿＿）把清水引到田里。", "沟", "水沟盛着水——三点水的沟"],
  ["钩沟构", "爷爷用鱼（＿＿）钓起一条大鱼。", "钩", "鱼钩是金属做的——金字旁的钩"],
  ["拆折", "快递到了，哥哥小心地（＿＿）开纸箱。", "拆", "拆包装要动手——提手旁的拆"],
  ["译泽择", "这份外文资料需要翻（＿＿）。", "译", "翻译是语言的转换——言字旁的译"],
  ["译泽择", "从书架上（＿＿）一本喜欢的书。", "择", "选择要动手挑——提手旁的择"],
  ["错惜借", "我们要珍（＿＿）每一粒粮食。", "惜", "珍惜是用心疼惜——竖心旁的惜"],
  ["错惜借", "这个（＿＿）误要马上改正。", "错", "错误（错）——和惜（忄）、借（亻）偏旁不同"],
];
const XJ5 = [
  ["慕幕暮", "我很（＿＿）航天员，长大也想飞上太空。", "慕", "爱慕发自内心——心字底（⺗）的慕"],
  ["慕幕暮", "夕阳西下，天边一片（＿＿）色。", "暮", "太阳落进草丛——日字底的暮"],
  ["祥详", "过年了，家家户户祈求吉（＿＿）。", "祥", "吉祥靠福气——示字旁（礻）的祥"],
  ["祥详", "请把事情的经过讲（＿＿）细一点。", "详", "详细要用言语描述——言字旁（讠）的详"],
  ["抗杭", "子弟兵奋力（＿＿）洪救灾。", "抗", "抗击要出力动手——提手旁的抗"],
  ["抗杭", "我的家乡在美丽的（＿＿）州。", "杭", "杭州的杭是木字旁"],
  ["娱误", "不要（＿＿）了宝贵的学习时间。", "误", "耽误是言语错过——言字旁的误"],
  ["娱误", "下课了，同学们（＿＿）乐起来。", "娱", "娱乐使人快乐——女字旁的娱"],
];
const XJ6 = [
  ["裁栽载", "春天到了，我们在山坡上（＿＿）下小树苗。", "栽", "栽种树木——木字在里面"],
  ["裁栽载", "奶奶会（＿＿）衣服，做的裙子真合身。", "裁", "裁剪和衣服有关——衣字在里面"],
  ["裁栽载", "这辆大卡车（＿＿）着满满的货物。", "载", "装载运输用车——车字在里面"],
  ["峻竣俊", "华山的北峰十分险（＿＿）。", "峻", "山势陡峭——山字旁的峻"],
  ["峻竣俊", "新体育馆即将（＿＿）工。", "竣", "竣工——立字旁的竣"],
  ["竟境镜", "打开门，（＿＿）然是一只小猫蹲在门口。", "竟", "出乎意料叫竟然——立字头的竟"],
  ["竟境镜", "小区的环（＿＿）越来越美了。", "境", "环境与土地有关——土字旁的境"],
  ["竟境镜", "对着（＿＿）子整理红领巾。", "镜", "镜子是金属做的——金字旁的镜"],
];

/* ---------- 部首表义库 [字, 部首, 部首名, 表义] ---------- */
const BS2 = [
  ["铜", "钅", "金字旁", "金属"], ["锋", "钅", "金字旁", "金属"],
  ["饭", "饣", "食字旁", "食物"], ["糕", "饣", "食字旁", "食物"],
  ["箱", "竹", "竹字头", "竹子"], ["笼", "竹", "竹字头", "竹子"],
  ["裙", "衤", "衣字旁", "衣服"], ["袜", "衤", "衣字旁", "衣服"],
  ["赠", "贝", "贝字旁", "钱财宝贝"], ["购", "贝", "贝字旁", "钱财宝贝"],
  ["窝", "穴", "穴宝盖", "洞穴"], ["窟", "穴", "穴宝盖", "洞穴"],
];

/* ---------- 二年级词语库 ---------- */
const LIANG2 = [
  ["幅", "画"], ["扇", "门"], ["张", "桌"], ["艘", "船"], ["匹", "布"], ["块", "橡皮"],
  ["粒", "米"], ["顶", "帽子"], ["道", "题"], ["阵", "风"], ["场", "雨"], ["份", "礼物"],
];
const FANYI2 = [
  ["谦虚", "骄傲"], ["诚实", "虚假"], ["宽阔", "狭窄"], ["清楚", "模糊"], ["明亮", "昏暗"],
  ["节省", "浪费"], ["简单", "复杂"], ["保护", "破坏"], ["成功", "失败"], ["安静", "热闹"],
  ["温暖", "寒冷"], ["仔细", "马虎"],
];

/* ---------- 近反义词库 [词, 答案, 干扰1, 干扰2]（干扰自带，杜绝歧义） ---------- */
const JY2 = [
  ["美丽", "漂亮", "丑陋", "平常"], ["高兴", "开心", "难过", "生气"],
  ["立刻", "马上", "缓慢", "最后"], ["著名", "有名", "无名", "普通"],
  ["帮忙", "帮助", "捣乱", "拒绝"], ["非常", "特别", "普通", "稍微"],
  ["保护", "爱护", "破坏", "伤害"], ["仔细", "认真", "马虎", "粗心"],
  ["渐渐", "慢慢", "突然", "短暂"], ["感谢", "感激", "抱怨", "责怪"],
];
const JY3 = [
  ["连忙", "赶忙", "从容", "迟缓"], ["秀丽", "美丽", "丑陋", "平凡"],
  ["告别", "道别", "相逢", "重逢"], ["嘱咐", "叮嘱", "命令", "禁止"],
  ["诚实", "老实", "虚伪", "狡猾"], ["观察", "观看", "忽视", "漠视"],
  ["鼓励", "鼓舞", "批评", "打击"], ["立即", "立刻", "逐渐", "最终"],
  ["著名", "闻名", "无名", "平凡"], ["四周", "周围", "中心", "内部"],
];
const FY3 = [
  ["勤劳", "懒惰", "勤奋", "辛苦"], ["高傲", "谦虚", "骄傲", "自大"],
  ["辽阔", "狭窄", "宽阔", "广袤"], ["清楚", "模糊", "明白", "清晰"],
  ["炎热", "寒冷", "温暖", "凉爽"], ["危险", "安全", "凶险", "危急"],
  ["节约", "浪费", "节省", "珍惜"], ["团结", "分裂", "联合", "相聚"],
  ["轻巧", "笨重", "灵活", "轻便"], ["富饶", "贫瘠", "丰富", "富裕"],
];
const JY4 = [
  ["敏捷", "灵敏", "迟钝", "笨拙"], ["严肃", "庄重", "随意", "轻浮"],
  ["温暖", "暖和", "寒冷", "冰凉"], ["精美", "精致", "粗糙", "简陋"],
  ["吩咐", "嘱咐", "命令", "训斥"], ["榜样", "典范", "坏蛋", "耻辱"],
  ["朴素", "朴实", "华丽", "奢侈"], ["陪伴", "陪同", "离开", "抛弃"],
  ["体贴", "关心", "冷漠", "忽视"], ["寂静", "安静", "喧闹", "吵嚷"],
];
const FY4 = [
  ["准确", "模糊", "精确", "正确"], ["茂密", "稀疏", "茂盛", "繁密"],
  ["坚硬", "柔软", "牢固", "结实"], ["隐约", "清晰", "朦胧", "含糊"],
  ["镇定", "慌张", "冷静", "沉着"], ["陌生", "熟悉", "生疏", "偏远"],
  ["普通", "特殊", "平常", "一般"], ["宽阔", "狭窄", "广阔", "宽敞"],
  ["悲观", "乐观", "消极", "伤心"], ["繁荣", "荒凉", "昌盛", "热闹"],
];
const JY5 = [
  ["珍惜", "爱惜", "浪费", "糟蹋"], ["勤奋", "勤勉", "懒惰", "懈怠"],
  ["庄重", "端庄", "轻浮", "随便"], ["仰慕", "敬仰", "鄙视", "讨厌"],
  ["宁静", "安静", "喧哗", "沸腾"], ["简朴", "朴素", "豪华", "奢侈"],
  ["渊博", "广博", "浅薄", "贫乏"], ["斟酌", "推敲", "果断", "随意"],
  ["凝望", "注视", "扫视", "忽略"], ["隐居", "归隐", "出仕", "游览"],
];
const FY5 = [
  ["深奥", "浅显", "深妙", "难懂"], ["娴熟", "生疏", "熟练", "老练"],
  ["拘束", "自然", "拘谨", "束缚"], ["崭新", "陈旧", "全新", "干净"],
  ["吝啬", "大方", "小气", "节俭"], ["脆弱", "坚强", "软弱", "娇气"],
  ["模糊", "清晰", "朦胧", "含糊"], ["从容", "慌忙", "镇定", "沉着"],
  ["繁华", "冷清", "热闹", "兴旺"], ["空虚", "充实", "寂寞", "空洞"],
];
const JY6 = [
  ["郑重", "慎重", "轻率", "敷衍"], ["慈祥", "慈爱", "凶狠", "严厉"],
  ["爱抚", "爱护", "虐待", "责打"], ["希望", "期望", "失望", "绝望"],
  ["谦虚", "虚心", "傲慢", "自满"], ["流畅", "通顺", "阻塞", "生涩"],
  ["照顾", "照料", "冷落", "遗忘"], ["沉默", "缄默", "喧哗", "发言"],
  ["充实", "丰满", "空虚", "无聊"], ["奋斗", "拼搏", "懈怠", "逃避"],
];
const FY6 = [
  ["果断", "犹豫", "坚决", "干脆"], ["含糊", "明确", "模糊", "马虎"],
  ["繁重", "轻松", "沉重", "繁忙"], ["深奥", "浅显", "深妙", "晦涩"],
  ["固执", "随和", "顽固", "倔强"], ["清澈", "浑浊", "明净", "纯净"],
  ["丰富", "单调", "多彩", "充足"], ["振作", "颓丧", "奋发", "沮丧"],
  ["干脆", "拖沓", "利落", "果断"], ["新鲜", "陈腐", "新颖", "鲜嫩"],
];

/* ---------- 古诗库（统编版各年级，原文全文行） ---------- */
const SHI2 = [
  { t: "梅花", z: "王安石", l: ["墙角数枝梅，", "凌寒独自开。", "遥知不是雪，", "为有暗香来。"] },
  { t: "小儿垂钓", z: "胡令能", l: ["蓬头稚子学垂纶，", "侧坐莓苔草映身。", "路人借问遥招手，", "怕得鱼惊不应人。"] },
  { t: "登鹳雀楼", z: "王之涣", l: ["白日依山尽，", "黄河入海流。", "欲穷千里目，", "更上一层楼。"] },
  { t: "望庐山瀑布", z: "李白", l: ["日照香炉生紫烟，", "遥看瀑布挂前川。", "飞流直下三千尺，", "疑是银河落九天。"] },
  { t: "江雪", z: "柳宗元", l: ["千山鸟飞绝，", "万径人踪灭。", "孤舟蓑笠翁，", "独钓寒江雪。"] },
  { t: "夜宿山寺", z: "李白", l: ["危楼高百尺，", "手可摘星辰。", "不敢高声语，", "恐惊天上人。"] },
  { t: "村居", z: "高鼎", l: ["草长莺飞二月天，", "拂堤杨柳醉春烟。", "儿童散学归来早，", "忙趁东风放纸鸢。"] },
  { t: "咏柳", z: "贺知章", l: ["碧玉妆成一树高，", "万条垂下绿丝绦。", "不知细叶谁裁出，", "二月春风似剪刀。"] },
  { t: "晓出净慈寺送林子方", z: "杨万里", l: ["毕竟西湖六月中，", "风光不与四时同。", "接天莲叶无穷碧，", "映日荷花别样红。"] },
  { t: "绝句（两个黄鹂）", z: "杜甫", l: ["两个黄鹂鸣翠柳，", "一行白鹭上青天。", "窗含西岭千秋雪，", "门泊东吴万里船。"] },
];
const SHI3 = [
  { t: "山行", z: "杜牧", l: ["远上寒山石径斜，", "白云生处有人家。", "停车坐爱枫林晚，", "霜叶红于二月花。"] },
  { t: "赠刘景文", z: "苏轼", l: ["荷尽已无擎雨盖，", "菊残犹有傲霜枝。", "一年好景君须记，", "最是橙黄橘绿时。"] },
  { t: "夜书所见", z: "叶绍翁", l: ["萧萧梧叶送寒声，", "江上秋风动客情。", "知有儿童挑促织，", "夜深篱落一灯明。"] },
  { t: "望天门山", z: "李白", l: ["天门中断楚江开，", "碧水东流至此回。", "两岸青山相对出，", "孤帆一片日边来。"] },
  { t: "饮湖上初晴后雨", z: "苏轼", l: ["水光潋滟晴方好，", "山色空蒙雨亦奇。", "欲把西湖比西子，", "淡妆浓抹总相宜。"] },
  { t: "望洞庭", z: "刘禹锡", l: ["湖光秋月两相和，", "潭面无风镜未磨。", "遥望洞庭山水翠，", "白银盘里一青螺。"] },
  { t: "早发白帝城", z: "李白", l: ["朝辞白帝彩云间，", "千里江陵一日还。", "两岸猿声啼不住，", "轻舟已过万重山。"] },
  { t: "采莲曲", z: "王昌龄", l: ["荷叶罗裙一色裁，", "芙蓉向脸两边开。", "乱入池中看不见，", "闻歌始觉有人来。"] },
  { t: "惠崇春江晚景", z: "苏轼", l: ["竹外桃花三两枝，", "春江水暖鸭先知。", "蒌蒿满地芦芽短，", "正是河豚欲上时。"] },
  { t: "清明", z: "杜牧", l: ["清明时节雨纷纷，", "路上行人欲断魂。", "借问酒家何处有，", "牧童遥指杏花村。"] },
  { t: "九月九日忆山东兄弟", z: "王维", l: ["独在异乡为异客，", "每逢佳节倍思亲。", "遥知兄弟登高处，", "遍插茱萸少一人。"] },
];
const SHI4 = [
  { t: "题西林壁", z: "苏轼", l: ["横看成岭侧成峰，", "远近高低各不同。", "不识庐山真面目，", "只缘身在此山中。"] },
  { t: "暮江吟", z: "白居易", l: ["一道残阳铺水中，", "半江瑟瑟半江红。", "可怜九月初三夜，", "露似真珠月似弓。"] },
  { t: "雪梅", z: "卢钺", l: ["梅雪争春未肯降，", "骚人阁笔费评章。", "梅须逊雪三分白，", "雪却输梅一段香。"] },
  { t: "出塞", z: "王昌龄", l: ["秦时明月汉时关，", "万里长征人未还。", "但使龙城飞将在，", "不教胡马度阴山。"] },
  { t: "凉州词", z: "王翰", l: ["葡萄美酒夜光杯，", "欲饮琵琶马上催。", "醉卧沙场君莫笑，", "古来征战几人回？"] },
  { t: "夏日绝句", z: "李清照", l: ["生当作人杰，", "死亦为鬼雄。", "至今思项羽，", "不肯过江东。"] },
  { t: "别董大", z: "高适", l: ["千里黄云白日曛，", "北风吹雁雪纷纷。", "莫愁前路无知己，", "天下谁人不识君。"] },
  { t: "宿新市徐公店", z: "杨万里", l: ["篱落疏疏一径深，", "树头新绿未成阴。", "儿童急走追黄蝶，", "飞入菜花无处寻。"] },
  { t: "芙蓉楼送辛渐", z: "王昌龄", l: ["寒雨连江夜入吴，", "平明送客楚山孤。", "洛阳亲友如相问，", "一片冰心在玉壶。"] },
  { t: "塞下曲", z: "卢纶", l: ["月黑雁飞高，", "单于夜遁逃。", "欲将轻骑逐，", "大雪满弓刀。"] },
  { t: "墨梅", z: "王冕", l: ["吾家洗砚池头树，", "朵朵花开淡墨痕。", "不要人夸好颜色，", "只留清气满乾坤。"] },
  { t: "蜂", z: "罗隐", l: ["不论平地与山尖，", "无限风光尽被占。", "采得百花成蜜后，", "为谁辛苦为谁甜。"] },
];
const SHI5 = [
  { t: "蝉", z: "虞世南", l: ["垂緌饮清露，", "流响出疏桐。", "居高声自远，", "非是藉秋风。"] },
  { t: "乞巧", z: "林杰", l: ["七夕今宵看碧霄，", "牵牛织女渡河桥。", "家家乞巧望秋月，", "穿尽红丝几万条。"] },
  { t: "示儿", z: "陆游", l: ["死去元知万事空，", "但悲不见九州同。", "王师北定中原日，", "家祭无忘告乃翁。"] },
  { t: "题临安邸", z: "林升", l: ["山外青山楼外楼，", "西湖歌舞几时休？", "暖风熏得游人醉，", "直把杭州作汴州。"] },
  { t: "己亥杂诗", z: "龚自珍", l: ["九州生气恃风雷，", "万马齐喑究可哀。", "我劝天公重抖擞，", "不拘一格降人才。"] },
  { t: "枫桥夜泊", z: "张继", l: ["月落乌啼霜满天，", "江枫渔火对愁眠。", "姑苏城外寒山寺，", "夜半钟声到客船。"] },
  { t: "渔歌子", z: "张志和", l: ["西塞山前白鹭飞，", "桃花流水鳜鱼肥。", "青箬笠，", "绿蓑衣，", "斜风细雨不须归。"] },
  { t: "观书有感", z: "朱熹", l: ["半亩方塘一鉴开，", "天光云影共徘徊。", "问渠那得清如许？", "为有源头活水来。"] },
  { t: "从军行", z: "王昌龄", l: ["青海长云暗雪山，", "孤城遥望玉门关。", "黄沙百战穿金甲，", "不破楼兰终不还。"] },
  { t: "凉州词（黄河远上）", z: "王之涣", l: ["黄河远上白云间，", "一片孤城万仞山。", "羌笛何须怨杨柳，", "春风不度玉门关。"] },
  { t: "黄鹤楼送孟浩然之广陵", z: "李白", l: ["故人西辞黄鹤楼，", "烟花三月下扬州。", "孤帆远影碧空尽，", "唯见长江天际流。"] },
  { t: "乡村四月", z: "翁卷", l: ["绿遍山原白满川，", "子规声里雨如烟。", "乡村四月闲人少，", "才了蚕桑又插田。"] },
];
const SHI6 = [
  { t: "宿建德江", z: "孟浩然", l: ["移舟泊烟渚，", "日暮客愁新。", "野旷天低树，", "江清月近人。"] },
  { t: "六月二十七日望湖楼醉书", z: "苏轼", l: ["黑云翻墨未遮山，", "白雨跳珠乱入船。", "卷地风来忽吹散，", "望湖楼下水如天。"] },
  { t: "浪淘沙", z: "刘禹锡", l: ["九曲黄河万里沙，", "浪淘风簸自天涯。", "如今直上银河去，", "同到牵牛织女家。"] },
  { t: "江南春", z: "杜牧", l: ["千里莺啼绿映红，", "水村山郭酒旗风。", "南朝四百八十寺，", "多少楼台烟雨中。"] },
  { t: "书湖阴先生壁", z: "王安石", l: ["茅檐长扫净无苔，", "花木成畦手自栽。", "一水护田将绿绕，", "两山排闼送青来。"] },
  { t: "寒食", z: "韩翃", l: ["春城无处不飞花，", "寒食东风御柳斜。", "日暮汉宫传蜡烛，", "轻烟散入五侯家。"] },
  { t: "十五夜望月", z: "王建", l: ["中庭地白树栖鸦，", "冷露无声湿桂花。", "今夜月明人尽望，", "不知秋思落谁家。"] },
  { t: "长歌行", z: "汉乐府", l: ["青青园中葵，", "朝露待日晞。", "阳春布德泽，", "万物生光辉。", "常恐秋节至，", "焜黄华叶衰。", "百川东到海，", "何时复西归？", "少壮不努力，", "老大徒伤悲。"] },
  { t: "马诗", z: "李贺", l: ["大漠沙如雪，", "燕山月似钩。", "何当金络脑，", "快走踏清秋。"] },
  { t: "石灰吟", z: "于谦", l: ["千锤万凿出深山，", "烈火焚烧若等闲。", "粉骨碎身浑不怕，", "要留清白在人间。"] },
  { t: "竹石", z: "郑燮", l: ["咬定青山不放松，", "立根原在破岩中。", "千磨万击还坚劲，", "任尔东西南北风。"] },
  { t: "泊船瓜洲", z: "王安石", l: ["京口瓜洲一水间，", "钟山只隔数重山。", "春风又绿江南岸，", "明月何时照我还。"] },
];

/* ---------- 文言字义库 [原句, 字, 正确释义, 干扰1, 干扰2, 提示]（统编版文言课文） ---------- */
const WY3 = [
  ["群儿戏于庭", "庭", "庭院", "教室", "山坡", "一群小朋友在院子里玩——庭就是院子"],
  ["一儿登瓮", "瓮", "大陶缸", "水井", "屋顶", "瓮是口小肚大的陶制大缸"],
  ["足跌没水中", "没", "淹没", "没有", "奔跑", "这里的没（mò）是沉入水中，不是「没有」"],
  ["众皆弃去", "去", "离开", "前往", "回家", "古文的「去」是离开（跑开），和今天意思不同"],
  ["光持石击瓮", "持", "拿着", "抱着", "举着", "持=拿、握——司马光拿着石头砸缸"],
  ["兔走触株", "走", "跑", "散步", "爬", "古文的「走」=跑——兔子跑得太快撞上树桩"],
  ["因释其耒而守株", "释", "放下", "解释", "捡起", "释=放下——农夫放下农具守在树桩旁"],
  ["冀复得兔", "冀", "希望", "北方", "得到", "冀=希望——他还想再白捡一只兔子"],
  ["身为宋国笑", "为", "被", "是", "做", "「身为宋国笑」=被全宋国人耻笑——这里的为=被"],
];
const WY4 = [
  ["树在道边而多子", "子", "果实", "孩子", "儿子", "树上结的果子——道边李树果子多"],
  ["诸儿竞走取之", "竞", "争着", "比赛", "竟然", "小伙伴们争着跑去摘李子"],
  ["唯戎不动", "唯", "只有", "唯一", "全都", "唯=只、只有——只有王戎不动"],
  ["此必苦李", "必", "一定", "必须", "或许", "必=一定——这李子一定是苦的"],
  ["取之，信然", "信然", "确实这样", "相信别人", "写信", "信然=果真如此——摘来一尝，果然是苦的"],
  ["胤恭勤不倦", "倦", "疲倦", "睡觉", "后悔", "倦=疲劳、懈怠——车胤谦恭勤学不知疲倦"],
  ["家贫不常得油", "贫", "贫穷", "贫嘴", "贫乏", "贫=穷——家里穷，常常买不起灯油"],
  ["练囊盛数十萤火", "盛", "装", "盛大", "茂盛", "盛（chéng）=装——白绢口袋装几十只萤火虫照明"],
  ["未成，弃去", "去", "离开", "回去", "过去", "李白读书没学完就离开了——去=离开"],
  ["感其意，还卒业", "卒业", "完成学业", "士兵", "终于", "卒业=学业完毕——李白被感动，回来完成了学业"],
];
const WY5 = [
  ["楚人有鬻盾与矛者", "鬻", "卖", "买", "赠送", "鬻（yù）=卖——楚国人同时卖矛和盾"],
  ["吾盾之坚，物莫能陷也", "陷", "刺穿", "陷坑", "塌陷", "陷=刺透——我的盾坚固得没有东西能刺穿它"],
  ["其人弗能应也", "应", "回答", "应该", "答应", "应（yìng）=回答——那人一句也答不上来"],
  ["梁国杨氏子九岁，甚聪惠", "甚", "很", "甚至", "什么", "甚=很、非常——非常聪明"],
  ["孔君平诣其父", "诣", "拜见", "指示", "意义", "诣（yì）=拜访——孔君平来拜见他父亲"],
  ["乃呼儿出，为设果", "设", "摆放", "设计", "建设", "设=摆上——给孩子拿出来摆上水果"],
  ["敏而好学，不耻下问", "好", "喜爱", "好事", "好像", "好（hào）=喜爱——聪明又爱学习，向人请教不觉得羞耻"],
  ["默而识之", "识", "记住", "认识", "知识", "识（zhì）=记住——默默地记住学过的东西"],
  ["学而不厌，诲人不倦", "厌", "满足", "讨厌", "厌倦", "厌=满足——学习从不满足，教人从不疲倦"],
];
const WY6 = [
  ["伯牙鼓琴，锺子期听之", "鼓", "弹", "打鼓", "敲", "鼓=弹——伯牙弹琴，锺子期听"],
  ["方鼓琴而志在太山", "志", "心里想着", "志气", "日记", "志=心志所向——弹琴时心里想着高山"],
  ["善哉乎鼓琴", "善", "好", "善良", "擅长", "善哉=好啊——这是在赞叹琴弹得好"],
  ["所宝以百数", "宝", "珍藏", "宝贝", "宝贵", "宝=珍藏——杜处士珍藏的书画数以百计"],
  ["有戴嵩《牛》一轴，尤所爱", "尤", "尤其、格外", "犹豫", "姓尤", "尤=格外——这幅《斗牛图》他尤其喜爱"],
  ["谬矣", "谬", "错误", "繁荣", "流言", "谬（miù）=错——「错了！」牧童大胆指出画家画错了"],
  ["我以日始出时去人近", "去", "距离", "回去", "离开", "去=距离——我认为太阳刚出来时离人近"],
  ["及日中则如盘盂", "及", "等到", "以及", "赶上", "及=等到——到了中午就像盘子一样小"],
  ["孰为汝多知乎", "知", "同「智」，智慧", "知道", "知识", "知通「智」——谁说你智慧多呢？"],
  ["弈秋，通国之善弈者也", "善", "擅长", "善良", "好事", "善=擅长——弈秋是全国最会下棋的人"],
  ["一心以为有鸿鹄将至", "鸿鹄", "天鹅", "大雁", "鸽子", "鸿鹄=天鹅——另一个人心里想着天鹅飞来"],
  ["虽与之俱学，弗若之矣", "弗若", "不如", "不像", "没有", "弗若=不如——虽然一起学，却不如人家"],
];

/* ---------- 修辞句库 [正确句, 干扰1, 干扰2, 提示] ---------- */
const BY3 = [
  ["弯弯的月儿像一条小船", "星星在天上眨眼睛", "我长得像妈妈", "把月儿比作小船——本体+像+喻体"],
  ["燕子的尾巴像一把剪刀", "春风轻轻地唱歌", "下雨了，天好像要变黑了", "把燕子尾巴比作剪刀；「天好像要变黑」是猜测，不是比喻"],
  ["圆圆的荷叶像一把把绿伞", "花儿在风中点头微笑", "弟弟跑得像哥哥一样快", "把荷叶比作绿伞；「跑得像哥哥」是同类比较，不算比喻"],
  ["太阳像个大火球挂在天上", "小溪一路欢唱着跑下山", "他说话好像不太高兴", "把太阳比作大火球；拟人句是让东西做人的动作"],
  ["平静的湖面像一面镜子", "柳树姑娘在梳长长的辫子", "图书馆和教室一样安静", "把湖面比作镜子；「一样安静」是同类比较，不是比喻"],
];
const NR4 = [
  ["花儿在风中点头微笑", "花儿像一张张笑脸", "花儿开了", "「点头微笑」是人的动作——花儿被当成人来写"],
  ["小溪唱着歌跑下山去", "小溪像一条银色的带子", "小溪哗哗地流着", "唱歌、跑都是人干的事——这是拟人；像银带子是比喻"],
  ["星星眨着眼睛看着我们", "星星像一颗颗钻石", "天上有很多星星", "眨眼睛、看着我们——星星被人格化了"],
  ["小雨点在伞上跳起了舞", "小雨点像断了线的珠子", "雨下得很大", "跳舞是人的动作——拟人；像珠子是比喻"],
  ["风儿轻轻地抚摸着我的脸", "风儿像妈妈温柔的手", "风吹在脸上有点凉", "「抚摸」是人才有的动作——风儿被拟人化了"],
];
const XC5 = [
  ["妹妹的脸蛋像红苹果", "比喻", "拟人", "夸张", "把脸蛋比作苹果——「像」字比喻"],
  ["春风轻轻抚摸着大地", "拟人", "比喻", "夸张", "「抚摸」是人的动作——春风被人格化了"],
  ["燕子去了，有再来的时候；杨柳枯了，有再青的时候；桃花谢了，有再开的时候", "排比", "比喻", "夸张", "三个「有……的时候」结构相同连排——排比"],
  ["教室里静得连一根针掉在地上都听得见", "夸张", "比喻", "拟人", "静到夸张的程度——针掉地上都听得见"],
  ["他饿得能吃下一头牛", "夸张", "比喻", "拟人", "「吃下一头牛」是夸大的说法——夸张"],
  ["大虫见掀他不着，吼一声，却似半天里起个霹雳", "比喻", "拟人", "排比", "把虎吼声比作半空里的炸雷——「似」字比喻"],
  ["太阳的脸红起来了", "拟人", "比喻", "排比", "太阳会「脸红」——被人格化了"],
  ["人群像潮水一样涌过来", "比喻", "拟人", "排比", "把人群比作潮水——「像」字比喻"],
];
const XC6 = [
  ["落叶像一群黄蝴蝶飞舞", "比喻", "拟人", "夸张", "把落叶比作黄蝴蝶——「像」字比喻"],
  ["太阳公公躲进了云层", "拟人", "比喻", "排比", "太阳公公会「躲」——被人格化了"],
  ["桂子花开，十里飘香", "夸张", "比喻", "拟人", "香飘十里是夸大的说法——夸张"],
  ["教室宽敞明亮，操场开阔平整，图书馆藏书丰富", "排比", "比喻", "夸张", "三个分句结构相同连排——排比"],
  ["蟋蟀在平台上弹琴", "拟人", "比喻", "夸张", "蟋蟀会「弹琴」——被人格化了（法布尔笔下的演奏家）"],
  ["寒风吹在脸上像刀割一样", "比喻", "拟人", "夸张", "把寒风比作刀——「像」字比喻"],
  ["白发三千丈，缘愁似个长", "夸张", "拟人", "排比", "白发哪有三千丈——极度夸大愁绪——夸张"],
  ["小鸟在枝头唱着欢乐的歌", "拟人", "比喻", "夸张", "小鸟会「唱欢乐的歌」——被人格化了"],
];

/* ---------- 词语仿写库 [示例词, 式名, 正确词, 干扰1, 干扰2, 式样描述] ---------- */
const CF2 = [
  ["高高兴兴", "AABB 式", "开开心心", "又大又红", "一心一意", "前两字相同、后两字相同"],
  ["快快乐乐", "AABB 式", "平平安安", "人山人海", "绿油油", "前两字相同、后两字相同"],
  ["一心一意", "ABAC 式", "十全十美", "高高兴兴", "又白又胖", "第一、三字相同（一 X 一 Y）"],
  ["人山人海", "ABAC 式", "无边无际", "干干净净", "红彤彤", "第一、三字相同（人 X 人 Y）"],
  ["又大又红", "又 A 又 B 式", "又香又甜", "高高兴兴", "一心一意", "「又」字开头、中间再有「又」"],
  ["绿油油", "ABB 式", "红彤彤", "快快乐乐", "人山人海", "后两字相同（A 加叠字）"],
  ["白花花", "ABB 式", "亮晶晶", "开开心心", "自言自语", "后两字相同（A 加叠字）"],
];

/* ---------- 的地得句库 [前段, 后段, 正确的字] ---------- */
const DD3 = [
  ["美丽", "花园开满了鲜花", "的"], ["清清", "河水向东流去", "的"],
  ["绿油油", "麦田一望无边", "的"], ["可爱", "小猫睡着了", "的"],
  ["飞快", "跑向学校", "地"], ["认真", "写作业", "地"],
  ["悄悄", "推开门", "地"], ["开心", "唱起歌来", "地"],
  ["跑", "上气不接下气", "得"], ["写", "工工整整", "得"],
  ["洗", "干干净净", "得"], ["笑", "合不拢嘴", "得"],
];

/* ---------- 查字典字库 [字, 惯用拼音带调, 部首] ---------- */
const ZD3 = [
  ["河", "hé", "氵"], ["洋", "yáng", "氵"], ["湖", "hú", "氵"],
  ["箱", "xiāng", "竹"], ["篮", "lán", "竹"], ["园", "yuán", "囗"],
  ["店", "diàn", "广"], ["裙", "qún", "衤"], ["袜", "wà", "衤"],
  ["铜", "tóng", "钅"], ["饭", "fàn", "饣"], ["窝", "wō", "穴"],
  ["帘", "lián", "穴"], ["赠", "zèng", "贝"], ["想", "xiǎng", "心"], ["雪", "xuě", "雨"],
];
// 部首查字法的形近干扰部首（先取形近误导，再从通用池补）
const BS_CONFUSE = { "衤": ["礻"], "礻": ["衤"], "氵": ["水", "冫"], "穴": ["宀"], "广": ["厂"], "囗": ["口"], "饣": ["食"], "钅": ["金"] };
const BS_FU = ["口", "木", "土", "亻", "讠", "日"];

/* ---------- 把字句被字句库 [主语, 动作, 宾语]（均满足「主把宾V了」通顺） ---------- */
const BB4 = [
  ["我", "关上", "门"], ["明明", "写完", "作业"], ["妹妹", "打开", "窗户"],
  ["风儿", "吹落", "树叶"], ["爸爸", "修好", "自行车"], ["园丁", "剪短", "树枝"],
  ["妈妈", "洗干净", "衣服"], ["小猫", "打翻", "花瓶"],
];
const BB5 = [
  ["警察", "抓住", "小偷"], ["洪水", "淹没", "庄稼"], ["园丁", "修剪", "树枝"],
  ["叔叔", "救起", "落水的孩子"], ["司机", "送回家", "乘客"], ["妹妹", "打翻", "花瓶"],
  ["老师", "夸奖", "小明"], ["寒风", "吹落", "树叶"], ["工人", "拆掉", "旧房子"],
];
const BB6 = [
  ["大雨", "淋湿", "衣服"], ["妈妈", "叫醒", "弟弟"], ["大风", "刮倒", "大树"],
  ["我", "打扫干净", "教室"], ["猫", "抓住", "老鼠"], ["小偷", "偷走", "钱包"],
  ["爷爷", "锁上", "大门"], ["雪花", "覆盖", "田野"], ["消防员", "扑灭", "大火"],
];

/* ---------- 日积月累库 [前句, 后句, 提示] ---------- */
const YANYU2 = [
  ["灯不拨不亮", "理不辨不明", "道理要越辩越明白，就像灯芯要拨才亮"],
  ["有理走遍天下", "无理寸步难行", "有道理到哪里都站得住脚"],
  ["一时强弱在于力", "万古胜负在于理", "靠力气只能赢一时，凭道理才能赢到最后"],
  ["予人玫瑰", "手有余香", "帮助别人，自己也会收获快乐"],
  ["平时肯帮人", "急时有人帮", "平时乐于助人，遇到困难时别人才会帮你"],
  ["与其锦上添花", "不如雪中送炭", "在别人最困难时帮忙，比锦上添花更珍贵"],
];
const YANYU4 = [
  ["好问则裕", "自用则小", "爱提问的人变得丰富，自以为是的人变得狭小——《尚书》"],
  ["读书破万卷", "下笔如有神", "杜甫的名句——书读得多，写文章就有神采"],
  ["书到用时方恨少", "事非经过不知难", "知识要用的时候才恨自己学得少"],
  ["一日无书", "百事荒芜", "一天没有书，做什么都没有滋味——陈寿《三国志》"],
  ["少壮不努力", "老大徒伤悲", "《长歌行》——年轻时不努力，老了只能白白伤心"],
  ["一场秋雨一场寒", "十场秋雨要穿棉", "秋天的雨一场比一场凉，下够十场就该穿棉衣了"],
];
const YANYU5 = [
  ["敏而好学", "不耻下问", "聪敏又爱学习，向不如自己的人请教也不觉得丢脸——《论语》"],
  ["知之为知之", "不知为不知，是知也", "知道就是知道，不知道就是不知道——这才是真智慧"],
  ["盛年不重来", "一日难再晨", "陶渊明——最好的年华一去不回，一天不会有第二个早晨"],
  ["及时当勉励", "岁月不待人", "岁月不等人——要抓紧时间努力"],
  ["君子坦荡荡", "小人长戚戚", "君子心胸开阔光明磊落，小人总是忧愁不安——《论语》"],
  ["人而无信", "不知其可也", "一个人不讲信用，真不知道他怎么立身处世——《论语》"],
];
const YANYU6 = [
  ["鞠躬尽瘁", "死而后已", "诸葛亮——竭尽全力操劳，直到生命最后一刻"],
  ["捐躯赴国难", "视死忽如归", "曹植——为国献身，把死亡看得像回家一样"],
  ["有意栽花花不发", "无心插柳柳成荫", "刻意去做的事未必成，无心做的事反而成了"],
  ["良药苦口利于病", "忠言逆耳利于行", "好药苦却治病，正直的话难听却有用"],
  ["树欲静而风不止", "子欲养而亲不待", "想尽孝要趁早——别等亲人不在了才后悔"],
  ["近朱者赤", "近墨者黑", "和好人相处会变好，和坏人相处会变坏"],
];

/* ============================================================
   GENP 参数化生成器层（2-6 年级）：一年级 GEN 闭包零改动，
   这一层全部「生成器(池)」形式——同一题型喂不同年级语料即出新册
   ============================================================ */
const GENP = {
  // 多音字：词组定位（「银行」的「行」读什么？）——干扰 = 另一读音 + 全池读音（去调防撞）
  duoP(pool) {
    const [z, a1, w1, a2, w2] = pick(pool);
    const flip = Math.random() < 0.5;
    const [word, ans, other, otherW] = flip ? [w1, a1, a2, w2] : [w2, a2, a1, w1];
    const sounds = pool.flatMap(x => [x[1], x[3]]).filter(s => bare(s) !== bare(ans) && bare(s) !== bare(other));
    const w = pickWrong(sounds, new Set([ans, other]), 1);
    return cQ(`「<b>${word}</b>」的「${z}」读什么？`, [ans, other, ...w], 0,
      `「${word}」的「${z}」读 <b>${ans}</b>；在「${otherW}」里才读 ${other}——多音字要放进词语里定音。`);
  },
  // 形近字选字填空：干扰 = 同家族其他字（天然易混）
  xjP(pool) {
    const [fam, tpl, ans, tip] = pick(pool);
    const others = fam.split("").filter(c => c !== ans);
    const w = pickWrong(others, new Set([ans]), 2);
    return cQ(`选字填空（<b>${fam}</b>）：${tpl}`, [ans, ...w], 0,
      tip + "——形近字长得像、偏旁不同，先看偏旁再定字。");
  },
  // 部首表义：看偏旁猜意思——干扰 = 其他部首的表义
  bsP(pool) {
    const [z, bs, name, meaning] = pick(pool);
    const meanings = [...new Set(pool.map(x => x[3]))].filter(m => m !== meaning);
    const w = pickWrong(meanings, new Set(), 2);
    return cQ(`「<b style='font-size:30px'>${z}</b>」的偏旁是${name}（${bs}）。戴这个偏旁的字大多和什么有关？`,
      [`和${meaning}有关`, ...w.map(m => `和${m}有关`)], 0,
      `看偏旁猜意思——${name}的字大多和${meaning}有关。下次见到生字，先看偏旁猜猜意思！`);
  },
  // 量词填空（参数化版一年级 cyLiang）
  cyLiangP(pool) {
    const [l, m] = pick(pool);
    const w = pickWrong(pool.filter(x => x[1] !== m).map(x => x[0]), new Set([l]), 3);
    return cQ(`一（　）${m}——括号里填哪个量词？`, [l, ...w], 0,
      `量词要对上号：我们说「一${l}${m}」，不说「一${w[0]}${m}」。读一读，顺口的那个就是对的！`);
  },
  // 反义词（参数化版一年级 cyFan）
  cyFanP(pool) {
    const [a, b] = pick(pool);
    const w = pickWrong(pool.filter(x => x[0] !== a).flatMap(x => x), new Set([a, b]), 2);
    return cQ(`「<b>${a}</b>」的反义词是什么？`, [b, ...w], 0,
      `反义词就是意思相反的词：${a} 对 ${b}。想想这个词说的是哪方面，再翻个面。`);
  },
  // 近/反义词（池自带干扰：[词, 答案, 干扰1, 干扰2]）mode="jy"|"fy"
  yfP(pool, mode) {
    const [w, a, d1, d2] = pick(pool);
    return cQ(mode === "jy" ? `与「<b>${w}</b>」意思相近的词是？` : `与「<b>${w}</b>」意思相反的词是？`,
      [a, d1, d2], 0,
      mode === "jy"
        ? `近义词手拉手：${w} ≈ ${a}——意思差不多的词放在一起记。`
        : `意思翻个面：${w} ↔ ${a}——反义词要在同一类里找（都是说大小/好坏/快慢……）。`);
  },
  // 古诗接句（参数化版一年级 gsJie）：上句选下句，干扰句来自同池其他诗
  gsJieP(pool) {
    const s = pick(pool);
    const li = rint(0, s.l.length - 2);
    const q = s.l[li], a = s.l[li + 1];
    const others = pool.filter(x => x.t !== s.t).flatMap(x => x.l).filter(x => x !== q && x !== a);
    const w = pickWrong(others, new Set([a]), 2);
    return cQ(`「<b>${q}</b>」的下一句是？`, [a, ...w], 0,
      `《${s.t}》（${s.z}）整首连起来是：${s.l.join("")}——多读两遍，画面感就出来了。`);
  },
  // 诗题配作者（参数化版一年级 gsZuozhe）
  gsZuozheP(pool) {
    const s = pick(pool);
    const w = pickWrong(pool.filter(x => x.z !== s.z).map(x => x.z).filter((x, i, a2) => a2.indexOf(x) === i), new Set([s.z]), 2);
    return cQ(`古诗《<b>${s.t}</b>》是谁写的？`, [s.z, ...w], 0,
      `《${s.t}》的作者是<b>${s.z}</b>。第一句「${s.l[0]}」——想起第一句，作者也跟着想起来啦。`);
  },
  // 日积月累接句（参数化版一年级 ljJie）：谚语/对联/名言成对
  ljJieP(pool) {
    const [q, a, tip] = pick(pool);
    const others = pool.filter(x => x[0] !== q).map(x => x[1]);
    const w = pickWrong(others, new Set([a]), 2);
    return cQ(`「<b>${q}</b>」的下一句是什么？`, [a, ...w], 0, a + "——" + tip + "。");
  },
  // 音序查字法：音序 = 拼音首字母大写——干扰 = 字母表相邻字母 + 池内其他音序
  cxP(pool) {
    const [z, py] = pick(pool);
    const ans = py[0].toUpperCase();
    const wrongs = [];
    const prev = String.fromCharCode(ans.charCodeAt(0) - 1), next = String.fromCharCode(ans.charCodeAt(0) + 1);
    if (prev >= "A") wrongs.push(prev);
    if (next <= "Z") wrongs.push(next);
    wrongs.push(...pool.map(x => x[1][0].toUpperCase()).filter(l => l !== ans));
    const w = pickWrong(wrongs, new Set([ans]), 2);
    return cQ(`用<b>音序查字法</b>查「<b style='font-size:30px'>${z}</b>」，要先查字母（　）`, [ans, ...w], 0,
      `${z} 读 ${py}，音序就是拼音第一个字母的大写——<b>${ans}</b>。字典的「汉语拼音音节索引」就按 A 到 Z 排。`);
  },
  // 部首查字法：干扰 = 形近部首优先（衤↔礻），再从通用池补
  bushuP(pool) {
    const [z, py, bs] = pick(pool);
    const wrongs = (BS_CONFUSE[bs] || []).filter(b => b !== bs);
    wrongs.push(...BS_FU);
    const w = pickWrong(wrongs, new Set([bs]), 2);
    return cQ(`用<b>部首查字法</b>查「<b style='font-size:30px'>${z}</b>」，要先查（　）部`, [bs, ...w], 0,
      `${z} 读 ${py}——先看它的偏旁「${bs}」，再到部首目录里找这一部，按笔画数翻到对应的页码。`);
  },
  // 的地得：名词前「的」、动词前「地」、动词后「得」——固定三选项，cQ 负责乱序
  ddP(pool) {
    const [s1, s2, ans] = pick(pool);
    const why = {
      "的": `「${s2}」是东西的名字（名词）——名词前面用「的」：${s1}的${s2}`,
      "地": `「${s2}」是动作（动词）——动词前面用「地」：${s1}地${s2}`,
      "得": `「${s1}」是动作，「${s2}」补充它做得怎么样——动词后面用「得」：${s1}得${s2}`,
    }[ans];
    return cQ(`选一选：${s1}（　）${s2}——填「的、地、得」哪个？`, ["的", "地", "得"], ["的", "地", "得"].indexOf(ans),
      `口诀：名词前面「的」站岗、动词前面「地」开路、动词后面「得」补充。${why}。`);
  },
  // 词语仿写：照样子选同式词（AABB/ABAC/ABB/又A又B）
  ciFang(pool) {
    const [demo, style, ans, d1, d2, tip] = pick(pool);
    return cQ(`「<b>${demo}</b>」是${style}词语（${tip}）。下面哪个词也是${style}？`,
      [ans, d1, d2], 0,
      `照样子写词语：${demo} → ${ans}。${tip}——对上结构就对上了样式；「${d1 === ans ? d2 : d1}」「${d2 === ans ? d1 : d2}」都是别的样子。`);
  },
  // 比喻句识别：[比喻句, 拟人/干扰句, 非比喻句, 提示]
  biyu(pool) {
    const [a, d1, d2, tip] = pick(pool);
    return cQ(`下面哪个句子是<b>比喻句</b>？（把一样东西比作另一样）`, [a, d1, d2], 0,
      `${a}——${tip}。拟人句是让东西做人的动作；同类比较（我像妈妈）不是比喻。`);
  },
  // 拟人句识别：[拟人句, 比喻句, 普通句, 提示]
  niren(pool) {
    const [a, d1, d2, tip] = pick(pool);
    return cQ(`下面哪个句子是<b>拟人句</b>？（把东西当成人来写）`, [a, d1, d2], 0,
      `${a}——${tip}。「像……」的句子是比喻，不是拟人。`);
  },
  // 修辞手法识别：[句子, 手法, 干扰手法1, 干扰手法2, 提示]
  xiuci(pool) {
    const [line, shoufa, d1, d2, tip] = pick(pool);
    return cQ(`下面的句子用了什么修辞手法？<div style='text-align:left;margin:8px 0;padding:8px;background:#f7f1e3;border-radius:10px'>「${line}」</div>`,
      [shoufa, d1, d2], 0, tip + "。");
  },
  // 文言字义：[原句, 字, 释义, 干扰1, 干扰2, 提示]
  wenyan(pool) {
    const [line, zi, meaning, d1, d2, tip] = pick(pool);
    return cQ(`文言文「<b>${line}</b>」中，「<b style='color:#d9482e'>${zi}</b>」的意思是？`,
      [meaning, d1, d2], 0, tip + "。");
  },
  // 把字句 ↔ 被字句互换：正确 = 主宾换位，两个干扰 = 只换字不换主宾 / 只换主宾不换字
  babei(pool) {
    const [s, v, o] = pick(pool);
    const ba = `${s}把${o}${v}了`, bei = `${o}被${s}${v}了`;
    const w1 = `${o}把${s}${v}了`, w2 = `${s}被${o}${v}了`;
    const toBei = Math.random() < 0.5;
    return cQ(toBei ? `把字句：「${ba}」。改成<b>被字句</b>：` : `被字句：「${bei}」。改成<b>把字句</b>：`,
      [toBei ? bei : ba, w1, w2], 0,
      `把字句 = 谁「把」什么怎么样（${ba}）；被字句 = 什么「被」谁怎么样（${bei}）。互换时，做动作的和挨动作的要<b>交换位置</b>——「${w1}」就是忘了交换主语宾语。`);
  },
};
