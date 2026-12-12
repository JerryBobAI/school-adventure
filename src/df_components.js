/* ============================================================
   道法大冒险 · 教学卡交互组件层（df_components）
   fig 占位协议：数据层 fig 写 <div class="dxc" data-dxc="sort" data-key="plant"></div>
   挂载：MutationObserver 扫 .dxc（引擎 showLesson 每次重写 innerHTML 都会触发）
   音效：复用引擎 beep(freq, dur, type, gain)；样式自注入 .dxc-* 独立命名空间，零引擎耦合
   组件清单：sort 按序点击排卡 / grow 按住浇水盆栽长高 / flip 翻卡 / pick 点击分类
   ============================================================ */

/* ---------- 音阶工具（C 大调五声，点对递进） ---------- */
const DXC_SCALE = [523, 587, 659, 784]; // do re mi so
const DXC_WRONG = () => beep(180, .18, "triangle", .05);
const DXC_STEP = i => beep(DXC_SCALE[i % 4], .14, "sine", .06);

/* ---------- 组件注册表（数据层 data-key 全部要在里面） ---------- */
const DXC = {
  /* sort：把打乱的步骤卡按正确顺序点击——点对飞入序列槽，点错摇头 */
  sort: {
    class: {
      slotN: 4,
      items: [
        { id: 1, icon: "🔔", label: "铃响进教室" },
        { id: 2, icon: "📖", label: "摆好课本和文具" },
        { id: 3, icon: "🧑‍🏫", label: "坐端正认真听" },
        { id: 4, icon: "✋", label: "想发言先举手" },
      ],
      done: "铃响 → 备书 → 听讲 → 举手，课堂好习惯四步走 🎉",
    },
    eat: {
      slotN: 4,
      items: [
        { id: 1, icon: "🧼", label: "饭前洗干净手" },
        { id: 2, icon: "🥣", label: "坐好慢慢吃" },
        { id: 3, icon: "🥬", label: "青菜米饭都吃光" },
        { id: 4, icon: "🧹", label: "收拾好碗筷" },
      ],
      done: "洗净手、慢慢嚼、不挑食——好好吃饭身体棒 🎉",
    },
  },
  /* grow：按住浇水盆栽长高——「持续适量」类概念（道法册片段可按需配置） */
  grow: {},
  /* flip：翻卡，正面名字，翻面看好习惯 */
  flip: {
    pack: {
      cards: [
        { icon: "📚", name: "课本", back: "上课要用的书——<b>按课表</b>装，不落下" },
        { icon: "✏️", name: "铅笔橡皮", back: "写字的小帮手，<b>削好铅笔</b>再睡觉" },
        { icon: "📏", name: "尺子", back: "画直线、量长短都用它" },
        { icon: "📓", name: "作业本", back: "写作业、记事情——<b>保持整洁</b>" },
        { icon: "🚫", name: "弹弓玩具", back: "<b>不能带</b>到学校——会伤到同学，还让你分心" },
      ],
      foot: "小书包，别着急，用品文具想仔细 🎒",
      hint: "👆 点卡片翻面——看看书包里该装什么",
    },
    friend: {
      cards: [
        { icon: "👋", name: "主动问好", back: "见到老师同学<b>打招呼</b>——「老师好」「你好」" },
        { icon: "🎮", name: "一起玩", back: "「一网不捞鱼」——<b>一起做游戏</b>就成了朋友" },
        { icon: "🎵", name: "会安慰", back: "同学伤心时，<b>给他唱支歌</b>、说句暖心话" },
        { icon: "🤲", name: "肯分享", back: "把故事、玩具<b>分享</b>给朋友，快乐加倍" },
      ],
      foot: "如果你开心，请告诉我，我们一起拍拍手 🤝",
      hint: "👆 点卡片翻面——交朋友的四个小妙招",
    },
  },
  /* pick：点卡再点桶——家中安全判断 */
  pick: {
    hurt: {
      buckets: [{ icon: "✅", name: "可以做" }, { icon: "⚠️", name: "要请大人" }],
      cards: [
        { id: 1, icon: "🧼", label: "自己洗手洗脸", to: 0 },
        { id: 2, icon: "🔌", label: "湿手去摸插座", to: 1 },
        { id: 3, icon: "🍵", label: "倒刚烧开的热水", to: 1 },
        { id: 4, icon: "📚", label: "在书桌上看书", to: 0 },
        { id: 5, icon: "✂️", label: "拿着剪刀跑着玩", to: 1 },
        { id: 6, icon: "🪟", label: "爬到窗台上够东西", to: 1 },
        { id: 7, icon: "🧸", label: "把玩具收进箱子", to: 0 },
      ],
      done: "拿不准的危险事先喊大人——会求助才是真正的勇敢 🎉",
    },
  },
};

/* ---------- 样式注入（手绘质感 + 组件样式 + 猫头鹰动效，独立命名空间） ---------- */
(function () {
  const st = document.createElement("style");
  st.textContent = `
/* lfig 手绘质感（looseleaf 思想：纸纹底 + 不规则圆角 + 微噪描边） */
.lfig { background:
  repeating-linear-gradient(0deg, rgba(120,90,40,.018) 0 2px, transparent 2px 4px),
  #faf6ec;
  border: 2px solid #d8cbae; border-radius: 14px 18px 12px 20px / 18px 12px 20px 14px; }
/* 猫头鹰讲解员：待机摇摆 + 点击歪头（rubber-hose 节拍思想，纯 CSS 零资产） */
.mface { animation: dxc-owl-swing 3.2s ease-in-out infinite; transform-origin: 50% 85%; cursor: pointer; }
@keyframes dxc-owl-swing { 0%,100% { transform: rotate(-3.5deg) } 50% { transform: rotate(3.5deg) } }
.mface.dxc-peck { animation: dxc-owl-peck .55s ease !important; }
@keyframes dxc-owl-peck { 0% { transform: rotate(0) } 30% { transform: rotate(-14deg) scale(1.08) } 60% { transform: rotate(9deg) } 100% { transform: rotate(0) } }

/* ---- sort ---- */
.dxc { min-height: 60px; font-family: inherit; }
.dxc-sort .dxc-slots { display: flex; gap: 8px; justify-content: center; margin-bottom: 12px; }
.dxc-sort .dxc-slot { width: 64px; height: 64px; border: 2px dashed #cdbf9d; border-radius: 12px;
  display: flex; align-items: center; justify-content: center; font-size: 13px; color: #b6a888; background: rgba(255,255,255,.55); }
.dxc-sort .dxc-slot .dxc-slot-ic { font-size: 30px; animation: dxc-pop-in .45s cubic-bezier(.34,1.56,.64,1); }
.dxc-sort .dxc-pool { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.dxc-sort .dxc-card { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #fff;
  border: 2px solid #e3d5b4; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px; font-size: 15px; font-weight: 600; color: #5d5038;
  cursor: pointer; user-select: none; -webkit-user-select: none; transition: transform .15s, box-shadow .15s;
  animation: dxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.dxc-sort .dxc-card:nth-child(1) { animation-delay: .05s } .dxc-sort .dxc-card:nth-child(2) { animation-delay: .15s }
.dxc-sort .dxc-card:nth-child(3) { animation-delay: .25s } .dxc-sort .dxc-card:nth-child(4) { animation-delay: .35s }
.dxc-sort .dxc-card:hover { transform: translateY(-2px); box-shadow: 0 4px 10px rgba(150,120,60,.18); }
.dxc-sort .dxc-card:active { transform: translateY(0) scale(.96); box-shadow: none; }
.dxc-sort .dxc-card .dxc-card-ic { font-size: 24px; }
.dxc-sort .dxc-card.dxc-shake { animation: dxc-shake .45s ease; }
.dxc-sort .dxc-card.dxc-used { visibility: hidden; pointer-events: none; }
.dxc-sort .dxc-done { text-align: center; font-size: 14px; color: #7e6530; font-weight: 700; margin-top: 12px;
  animation: dxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
@keyframes dxc-shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-7px) } 50% { transform: translateX(6px) } 75% { transform: translateX(-4px) } }
@keyframes dxc-pop-in { 0% { transform: scale(.2); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes dxc-card-in { 0% { transform: translateY(14px); opacity: 0 } 100% { transform: translateY(0); opacity: 1 } }

/* ---- grow ---- */
.dxc-grow { text-align: center; }
.dxc-grow svg { display: block; margin: 0 auto; }
.dxc-grow .dxc-drop { animation: dxc-drop .7s ease-in infinite; }
@keyframes dxc-drop { 0% { transform: translateY(-6px); opacity: 0 } 25% { opacity: 1 } 100% { transform: translateY(46px); opacity: 0 } }
.dxc-grow .dxc-press { margin-top: 10px; padding: 12px 26px; font-size: 17px; font-weight: 800; color: #fff;
  background: #4d9e5f; border: none; border-radius: 14px 16px 13px 17px / 16px 13px 17px 14px; cursor: pointer;
  touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 4px 0 #3c7f4c;
  transition: transform .12s, box-shadow .12s; }
.dxc-grow .dxc-press:active, .dxc-grow .dxc-press.dxc-holding { transform: translateY(3px) scale(.97); box-shadow: 0 1px 0 #3c7f4c; }
.dxc-grow .dxc-press:hover { filter: brightness(1.06); }
.dxc-grow .dxc-bar { width: 220px; height: 12px; margin: 12px auto 6px; background: rgba(255,255,255,.6);
  border: 2px solid #d8cbae; border-radius: 8px; overflow: hidden; }
.dxc-grow .dxc-bar > div { height: 100%; width: 0%; background: repeating-linear-gradient(45deg, #7ec48a 0 8px, #5aab6b 8px 16px); transition: width .25s; }
.dxc-grow .dxc-tip, .dxc-grow .dxc-done { font-size: 13.5px; color: #7e6530; margin-top: 6px; }
.dxc-grow .dxc-done { font-weight: 700; animation: dxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
.dxc-grow .dxc-again { margin-top: 8px; background: none; border: 2px solid #cdbf9d; color: #7e6530;
  border-radius: 10px; padding: 6px 14px; font-size: 13px; font-weight: 700; cursor: pointer; }

/* ---- flip ---- */
.dxc-flip .dxc-fliprow { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.dxc-flip .dxc-fcard { width: 132px; height: 150px; perspective: 700px; cursor: pointer; transition: transform .18s ease; }
.dxc-flip .dxc-fcard:nth-child(odd):hover { transform: translateY(-4px) rotate(-1.6deg); }
.dxc-flip .dxc-fcard:nth-child(even):hover { transform: translateY(-4px) rotate(1.6deg); }
.dxc-flip .dxc-fcard:hover .dxc-fface { box-shadow: 0 6px 14px rgba(150,120,60,.2); }
.dxc-flip .dxc-fcard:active { transform: translateY(-1px) scale(.97); }
.dxc-flip .dxc-fcard.dxc-flipped { animation: dxc-flip-pop .4s ease; }
@keyframes dxc-flip-pop { 0%,100% { transform: translateY(0) scale(1) } 40% { transform: translateY(-4px) scale(1.05) } }
.dxc-flip .dxc-finner { position: relative; width: 100%; height: 100%; transition: transform .6s cubic-bezier(.4,.2,.2,1);
  transform-style: preserve-3d; }
.dxc-flip .dxc-fcard.dxc-flipped .dxc-finner { transform: rotateY(180deg); }
.dxc-flip .dxc-fface { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  border: 2px solid #e3d5b4; border-radius: 14px 17px 12px 18px / 17px 12px 18px 14px; background: #fffdf7; padding: 10px; }
.dxc-flip .dxc-fface .dxc-fic { font-size: 44px; animation: dxc-card-in .5s backwards; }
.dxc-flip .dxc-fface .dxc-fname { font-size: 16px; font-weight: 800; color: #5d5038; }
.dxc-flip .dxc-fback { transform: rotateY(180deg); font-size: 13.5px; color: #5d5038; line-height: 1.55;
  background: #f6efdd; }
.dxc-flip .dxc-fhint { text-align: center; font-size: 12.5px; color: #b6a888; margin-top: 10px; }
.dxc-flip .dxc-fcard.speaking .dxc-fic { animation: dxc-say .4s ease infinite alternate; }
@keyframes dxc-say { from { transform: translateY(0) } to { transform: translateY(-5px) } }
/* 翻面卡朗读交互：翻面后再点卡片即朗读——不需要独立喇叭按钮 */

.dxc-flip .dxc-ffoot { text-align: center; font-size: 14.5px; font-weight: 800; color: #7e6530; margin-top: 12px;
  animation: dxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
.dxc-flip .dxc-fcard:nth-child(1) .dxc-fic { animation-delay: .05s } .dxc-flip .dxc-fcard:nth-child(2) .dxc-fic { animation-delay: .18s }
.dxc-flip .dxc-fcard:nth-child(3) .dxc-fic { animation-delay: .31s } .dxc-flip .dxc-fcard:nth-child(4) .dxc-fic { animation-delay: .44s }

/* ---- pick ---- */
.dxc-pick .dxc-pbuckets { display: flex; gap: 10px; justify-content: center; margin-bottom: 14px; flex-wrap: wrap; }
.dxc-pick .dxc-pbucket { flex: 1; min-width: 88px; max-width: 160px; border: 2px dashed #cdbf9d; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px;
  display: flex; flex-direction: column; align-items: center; padding: 10px 6px 8px; cursor: pointer; background: rgba(255,255,255,.5);
  transition: border-color .15s, background .15s, transform .15s; }
.dxc-pick .dxc-pbucket:hover { border-color: #e0a95e; background: #fff8ea; transform: translateY(-2px); }
.dxc-pick.dxc-has-sel .dxc-pbucket { animation: dxc-call 1s ease-in-out infinite alternate; }
@keyframes dxc-call { from { border-color: #cdbf9d; background: rgba(255,255,255,.5) } to { border-color: #e0a95e; background: #fff8ea } }
.dxc-pick .dxc-pb-ic { font-size: 26px; }
.dxc-pick .dxc-pb-name { font-size: 13.5px; font-weight: 800; color: #7e6530; margin-top: 2px; }
.dxc-pick .dxc-pb-drop { display: flex; gap: 4px; min-height: 24px; margin-top: 4px; }
.dxc-pick .dxc-pb-drop span { font-size: 20px; animation: dxc-pop-in .45s cubic-bezier(.34,1.56,.64,1); }
.dxc-pick .dxc-ppool { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.dxc-pick .dxc-pcard { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #fff;
  border: 2px solid #e3d5b4; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px; font-size: 15px; font-weight: 600; color: #5d5038;
  cursor: pointer; user-select: none; -webkit-user-select: none; transition: transform .15s, box-shadow .15s, border-color .15s, background .15s;
  animation: dxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.dxc-pick .dxc-pcard:hover { transform: translateY(-2px); box-shadow: 0 4px 10px rgba(150,120,60,.18); }
.dxc-pick .dxc-pcard:active { transform: translateY(0) scale(.96); box-shadow: none; }
.dxc-pick .dxc-pcard.dxc-sel { border-color: #e0a95e; background: #fff8ea; transform: translateY(-3px); box-shadow: 0 5px 12px rgba(200,150,60,.28); }
.dxc-pick .dxc-pcard .dxc-pc-ic { font-size: 24px; }
.dxc-pick .dxc-pcard.dxc-shake { animation: dxc-shake .45s ease; }
.dxc-pick .dxc-pcard.dxc-used { visibility: hidden; pointer-events: none; }
.dxc-pick .dxc-ptip { text-align: center; font-size: 12.5px; color: #b6a888; margin-top: 10px; }
.dxc-pick .dxc-pdone { text-align: center; font-size: 14px; color: #7e6530; font-weight: 700; margin-top: 12px;
  animation: dxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }

/* ---- tint：点色球/图标读词卡 ---- */
.dxc-tint .dxc-trow { display:flex; justify-content:center; align-items:flex-end; gap:20px; margin:8px 0 12px; flex-wrap:wrap; }
.dxc-tint .dxc-tdot { position:relative; font-size:46px; line-height:1.15; cursor:pointer; display:inline-block;
  transition:transform .18s, filter .18s; animation:dxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.dxc-tint .dxc-tdot:nth-child(1) { animation-delay:.05s } .dxc-tint .dxc-tdot:nth-child(2) { animation-delay:.15s }
.dxc-tint .dxc-tdot:nth-child(3) { animation-delay:.25s } .dxc-tint .dxc-tdot:nth-child(4) { animation-delay:.35s }
.dxc-tint .dxc-tdot:nth-child(5) { animation-delay:.45s } .dxc-tint .dxc-tdot:nth-child(n+6) { animation-delay:.55s }
.dxc-tint .dxc-tdot:hover { transform:scale(1.18) translateY(-3px); filter:drop-shadow(0 5px 9px rgba(150,120,60,.35)); }
.dxc-tint .dxc-tdot:active { transform:scale(.9); }
.dxc-tint .dxc-tdot.dxc-bounce { animation:dxc-tbounce .6s cubic-bezier(.34,1.56,.64,1); }
@keyframes dxc-tbounce { 0%{transform:translateY(0) scale(1)} 35%{transform:translateY(-14px) scale(1.15)} 62%{transform:translateY(0) scale(.93)} 82%{transform:translateY(-5px) scale(1.04)} 100%{transform:translateY(0) scale(1)} }
.dxc-tint .dxc-tcn { position:absolute; top:-20px; left:50%; transform:translateX(-50%); background:#fffdf7; border:1.5px solid #e3d5b4;
  border-radius:10px 12px 10px 12px; padding:1px 8px; font-size:12px; font-weight:700; color:#5d5038; white-space:nowrap;
  opacity:0; transition:opacity .25s; pointer-events:none; }
.dxc-tint .dxc-tdot.dxc-say .dxc-tcn { opacity:1; }
.dxc-tint .dxc-twords { text-align:center; font-size:19px; font-weight:700; color:#5d5038; letter-spacing:1px; margin-top:2px; }
.dxc-tint .dxc-tw { cursor:pointer; padding:2px 4px; border-radius:6px; display:inline-block; transition:color .15s, background .15s, transform .15s; }
.dxc-tint .dxc-tw:hover { color:#e0a95e; background:#fff8ea; transform:translateY(-2px); }
.dxc-tint .dxc-tw.dxc-hl { color:#e0a95e; background:#fff8ea; }
.dxc-tint .dxc-thint { text-align:center; font-size:12.5px; color:#b6a888; margin-top:9px; }
`;
  document.head.appendChild(st);
})();

/* ---------- 渲染器 ---------- */
DXC.render = {
  /* sort：按序点击。正确→飞入槽+音阶递进；错误→摇头+低音 */
  sort(el, cfg) {
    const pool = [...cfg.items].sort(() => Math.random() - .5);
    el.innerHTML = `<div class="dxc-slots">${cfg.items.map((_, i) =>
      `<div class="dxc-slot" data-i="${i}">${i + 1}</div>`).join("")}</div>
      <div class="dxc-pool">${pool.map(it =>
        `<div class="dxc-card" data-id="${it.id}"><span class="dxc-card-ic">${it.icon}</span>${it.label}</div>`).join("")}</div>`;
    let next = 0;
    el.querySelectorAll(".dxc-card").forEach(card => {
      card.addEventListener("pointerdown", () => {
        if (card.classList.contains("dxc-used")) return;
        const id = +card.dataset.id;
        if (id === next + 1) {
          DXC_STEP(next);
          const slot = el.querySelector(`.dxc-slot[data-i="${next}"]`);
          slot.innerHTML = `<span class="dxc-slot-ic">${cfg.items[next].icon}</span>`;
          card.classList.add("dxc-used");
          next++;
          if (next === cfg.items.length) {
            el.querySelectorAll(".dxc-slot").forEach(s => s.style.borderColor = "#8fbf8a");
            const done = document.createElement("div");
            done.className = "dxc-done"; done.textContent = cfg.done;
            el.appendChild(done);
            playSfx("clear", [() => beep(523, .15, "sine", .06), () => beep(659, .15, "sine", .06), () => beep(784, .3, "sine", .07)]);
          }
        } else {
          DXC_WRONG();
          card.classList.remove("dxc-shake"); void card.offsetWidth;
          card.classList.add("dxc-shake");
        }
      });
    });
  },

  /* grow：按住浇水茎长高。pointerdown 开浇、up/leave/cancel 停；满格开花 + fanfare */
  grow(el, cfg) {
    const H = 100, W = 240;
    let prog = 0, timer = null, holding = false, done = false;
    const petal = () => {
      if (prog < 1) return "";
      const cyC = 150 - H - 16;
      const petals = [0, 1, 2, 3, 4].map(i => {
        const a = i * 72 * Math.PI / 180;
        return `<circle cx="${(120 + 11 * Math.sin(a)).toFixed(1)}" cy="${(cyC - 11 * Math.cos(a)).toFixed(1)}" r="7.5" fill="#f2b23c" stroke="#c78a2a" stroke-width="1.6"/>`;
      }).join("");
      return petals + `<circle cx="120" cy="${cyC}" r="6" fill="#8a5a1e"/>`;
    };
    const draw = () => {
      const h = H * prog;
      el.querySelector(".dxc-plant").innerHTML = `
        <ellipse cx="120" cy="150" rx="34" ry="26" fill="#c98a4b" stroke="#a5693a" stroke-width="2.5"/>
        <path d="M86 150 q34 26 68 0" fill="none" stroke="#a5693a" stroke-width="2.5"/>
        <path d="M120 150 L120 ${150 - h}" stroke="#5a9a4d" stroke-width="5" stroke-linecap="round" fill="none"/>
        ${h > 20 ? `<ellipse cx="104" cy="${150 - h * .45}" rx="14" ry="7" fill="#6ab55e" stroke="#4d9e5f" stroke-width="2" transform="rotate(-28 104 ${150 - h * .45})"/>` : ""}
        ${h > 45 ? `<ellipse cx="136" cy="${150 - h * .68}" rx="14" ry="7" fill="#6ab55e" stroke="#4d9e5f" stroke-width="2" transform="rotate(28 136 ${150 - h * .68})"/>` : ""}
        ${petal()}`;
      el.querySelector(".dxc-bar > div").style.width = (prog * 100) + "%";
    };
    el.innerHTML = `
      <svg viewBox="0 0 ${W} 170" width="100%" style="max-width:${W}px" role="img" aria-label="盆栽：按住浇水会慢慢长高">
        ${cfg.rain ? "" : ""}
        <g class="dxc-plant"></g>
        <g class="dxc-rain" style="display:none">
          ${[96, 112, 128, 144].map(x => `<circle class="dxc-drop" cx="${x}" cy="18" r="3.5" fill="#5aa7d6"/>`).join("")}
        </g>
        ${prog >= 1 ? "" : ""}
      </svg>
      <div class="dxc-bar"><div></div></div>
      <button class="dxc-press">💧 按住浇水</button>
      <div class="dxc-tip">${cfg.tip}</div>`;
    draw();
    const rain = el.querySelector(".dxc-rain");
    const press = el.querySelector(".dxc-press");
    const stop = () => {
      holding = false; press.classList.remove("dxc-holding");
      rain.style.display = "none";
      if (timer) { clearInterval(timer); timer = null; }
    };
    press.addEventListener("pointerdown", e => {
      if (done) return;
      e.preventDefault();
      holding = true; press.classList.add("dxc-holding");
      rain.style.display = "block";
      beep(392, .08, "sine", .04);
      timer = setInterval(() => {
        prog = Math.min(1, prog + .012);
        draw();
        if (prog >= 1) {
          stop(); done = true;
          press.style.display = "none";
          rain.style.display = "none";
          el.querySelector(".dxc-tip").style.display = "none";
          const d = document.createElement("div");
          d.className = "dxc-done"; d.textContent = cfg.full;
          el.appendChild(d);
          const ag = document.createElement("button");
          ag.className = "dxc-again"; ag.textContent = cfg.again;
          ag.addEventListener("click", () => { prog = 0; done = false; draw(); press.style.display = ""; d.remove(); ag.remove(); el.querySelector(".dxc-tip").style.display = ""; });
          el.appendChild(ag);
          playSfx("fanfare", [() => beep(523, .12, "square", .05), () => beep(659, .12, "square", .05), () => beep(784, .12, "square", .05), () => beep(1047, .35, "square", .06)]);
        }
      }, 33);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => press.addEventListener(ev, stop));
  },

  /* flip：三卡翻面。全翻开后浮现共同点；背面带显式喇叭按钮（点按钮读词，点卡片也能读） */
  flip(el, cfg) {
    el.innerHTML = `<div class="dxc-fliprow">${cfg.cards.map((c, i) => `
      <div class="dxc-fcard" data-i="${i}">
        <div class="dxc-finner">
          <div class="dxc-fface"><span class="dxc-fic">${c.icon}</span><span class="dxc-fname">${c.name}</span></div>
          <div class="dxc-fface dxc-fback">${c.back}</div>
        </div>
      </div>`).join("")}</div>
      <div class="dxc-fhint">${cfg.hint || "👆 点卡片翻面看看"}</div>`;
    const readCard = (card, i) => {
      // cfg.speak 启用才朗读（英语单词卡用；无 speak 引擎的版本安全跳过）
      if (cfg.speak && typeof speak === "function") speak(cfg.cards[i].say || cfg.cards[i].name, card);
    };
    let n = 0;
    el.querySelectorAll(".dxc-fcard").forEach((card, i) => {
      card.addEventListener("click", () => {
        // 翻面后再点卡片 = 朗读（双保险，按钮藏在背面）
        if (card.classList.contains("dxc-flipped")) {
          readCard(card, i);
          return;
        }
        card.classList.add("dxc-flipped");
        DXC_STEP(n++);
        beep(660, .12, "sine", .05);
        if (n === cfg.cards.length) {
          const hint = el.querySelector(".dxc-fhint");
          if (hint) hint.style.display = "none";
          setTimeout(() => {
            const f = document.createElement("div");
            f.className = "dxc-ffoot"; f.textContent = cfg.foot;
            el.appendChild(f);
            playSfx("clear", [() => beep(523, .15, "sine", .06), () => beep(659, .15, "sine", .06), () => beep(784, .3, "sine", .07)]);
          }, 650);
        }
      });
    });
  },
  /* pick：点一张卡选中，再点桶投放。对→飞入桶+音阶递进；错→摇头（保持选中） */
  pick(el, cfg) {
    const pool = [...cfg.cards].sort(() => Math.random() - .5);
    el.innerHTML = `
      <div class="dxc-pbuckets">${cfg.buckets.map((b, i) => `
        <div class="dxc-pbucket" data-i="${i}"><span class="dxc-pb-ic">${b.icon}</span><span class="dxc-pb-name">${b.name}</span><div class="dxc-pb-drop"></div></div>`).join("")}</div>
      <div class="dxc-ppool">${pool.map(c =>
        `<div class="dxc-pcard" data-id="${c.id}"><span class="dxc-pc-ic">${c.icon}</span>${c.label}</div>`).join("")}</div>
      <div class="dxc-ptip">👆 先点一张卡，再点它该去的桶</div>`;
    let sel = null, placed = 0;
    el.querySelectorAll(".dxc-pcard").forEach(card => {
      card.addEventListener("pointerdown", () => {
        if (card.classList.contains("dxc-used")) return;
        const cur = el.querySelector(".dxc-pcard.dxc-sel");
        if (cur) cur.classList.remove("dxc-sel");
        sel = card; card.classList.add("dxc-sel"); el.classList.add("dxc-has-sel");
        beep(660, .08, "sine", .04);
      });
    });
    el.querySelectorAll(".dxc-pbucket").forEach(bk => {
      bk.addEventListener("pointerdown", () => {
        if (!sel) return;
        const card = cfg.cards.find(c => c.id === +sel.dataset.id);
        if (card.to === +bk.dataset.i) {
          DXC_STEP(placed++);
          bk.querySelector(".dxc-pb-drop").innerHTML += `<span>${card.icon}</span>`;
          sel.classList.remove("dxc-sel"); sel.classList.add("dxc-used"); sel = null; el.classList.remove("dxc-has-sel");
          if (placed === cfg.cards.length) {
            el.querySelector(".dxc-ptip").style.display = "none";
            const d = document.createElement("div");
            d.className = "dxc-pdone"; d.textContent = cfg.done;
            el.appendChild(d);
            playSfx("clear", [() => beep(523, .15, "sine", .06), () => beep(659, .15, "sine", .06), () => beep(784, .3, "sine", .07)]);
          }
        } else {
          DXC_WRONG();
          sel.classList.remove("dxc-shake"); void sel.offsetWidth;
          sel.classList.add("dxc-shake");
          setTimeout(() => sel && sel.classList.remove("dxc-shake"), 460); // 摇完保持选中，直接点对的桶
        }
      });
    });
  },
  /* tint：一排可点图标/色球——点谁弹谁读谁（speak 引擎在则读英文词），词行同步高亮 + 中文冒泡 */
  tint(el, cfg) {
    el.innerHTML = `
      <div class="dxc-trow">${cfg.items.map((it, i) =>
        `<span class="dxc-tdot" data-i="${i}">${it.dot}<span class="dxc-tcn">${it.cn}</span></span>`).join("")}</div>
      <div class="dxc-twords">${cfg.items.map((it, i) =>
        `<span class="dxc-tw" data-i="${i}">${it.en}</span>`).join(" · ")}</div>
      <div class="dxc-thint">${cfg.hint || "👆 点一下，听发音"}</div>`;
    const hit = i => {
      const dot = el.querySelector(`.dxc-tdot[data-i="${i}"]`), tw = el.querySelector(`.dxc-tw[data-i="${i}"]`);
      el.querySelectorAll(".dxc-tdot.dxc-say").forEach(d => d.classList.remove("dxc-say"));
      el.querySelectorAll(".dxc-tw.dxc-hl").forEach(w => w.classList.remove("dxc-hl"));
      dot.classList.remove("dxc-bounce"); void dot.offsetWidth;
      dot.classList.add("dxc-bounce", "dxc-say");
      tw.classList.add("dxc-hl");
      setTimeout(() => dot.classList.remove("dxc-say"), 1600);
      if (cfg.speak !== false && typeof speak === "function") speak(cfg.items[i].en, dot);
      DXC_STEP(i);
    };
    el.querySelectorAll(".dxc-tdot").forEach(d => d.addEventListener("pointerdown", () => hit(+d.dataset.i)));
    el.querySelectorAll(".dxc-tw").forEach(w => w.addEventListener("pointerdown", () => hit(+w.dataset.i)));
  },
};

/* ---------- 挂载：MutationObserver 盯 .dxc 占位（引擎每进关卡重写 innerHTML 都触发） ---------- */
DXC.mount = el => {
  const kind = el.dataset.dxc, key = el.dataset.key;
  el.classList.add("dxc-" + kind); // CSS 全部走 .dxc-<kind> 后代选择器，容器类必须补
  const reg = DXC[kind], cfg = reg && reg[key];
  const fn = DXC.render[kind];
  if (!reg || !cfg || !fn) { el.innerHTML = `<div style="color:#b6a888;font-size:13px">组件缺注册：${kind}/${key}</div>`; return; }
  fn(el, cfg);
};
new MutationObserver(() => {
  document.querySelectorAll(".dxc:not(.dxc-on)").forEach(el => {
    el.classList.add("dxc-on");
    try { DXC.mount(el); } catch (e) { el.innerHTML = `<div style="color:#c26d4f;font-size:13px">组件错误：${e.message}</div>`; }
  });
}).observe(document.body, { childList: true, subtree: true });

/* ---------- 猫头鹰讲解员：点击歪头啄一下 ---------- */
new MutationObserver(() => {
  const m = document.querySelector(".mface:not(.dxc-owl-on)");
  if (m) {
    m.classList.add("dxc-owl-on");
    m.addEventListener("pointerdown", () => {
      m.classList.remove("dxc-peck"); void m.offsetWidth;
      m.classList.add("dxc-peck");
      beep(880, .1, "sine", .05);
    });
  }
}).observe(document.body, { childList: true, subtree: true });
