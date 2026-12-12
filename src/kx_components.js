/* ============================================================
   科学大冒险 · 教学卡交互组件层（kx_components）
   fig 占位协议：数据层 fig 写 <div class="kxc" data-kxc="sort" data-key="plant"></div>
   挂载：MutationObserver 扫 .kxc（引擎 showLesson 每次重写 innerHTML 都会触发）
   音效：复用引擎 beep(freq, dur, type, gain)；样式自注入 .kxc-* 独立命名空间，零引擎耦合
   组件清单：sort 按序点击排卡 / grow 按住浇水盆栽长高 / flip 翻卡 / pick 点击分类
   ============================================================ */

/* ---------- 音阶工具（C 大调五声，点对递进） ---------- */
const KXC_SCALE = [523, 587, 659, 784]; // do re mi so
const KXC_WRONG = () => beep(180, .18, "triangle", .05);
const KXC_STEP = i => beep(KXC_SCALE[i % 4], .14, "sine", .06);

/* ---------- 组件注册表（数据层 data-key 全部要在里面） ---------- */
const KXC = {
  /* sort：把打乱的步骤卡按正确顺序点击——点对飞入序列槽，点错摇头 */
  sort: {
    plant: {
      slotN: 4,
      items: [
        { id: 1, icon: "🪣", label: "盆里铺营养土" },
        { id: 2, icon: "✋", label: "栽苗、压实泥土" },
        { id: 3, icon: "💧", label: "浇透水" },
        { id: 4, icon: "🏷️", label: "贴标签写名字" },
      ],
      done: "三步栽种法 + 一张标签 = 科学家的做事方式 🎉",
    },
  },
  /* grow：按住浇水，盆栽慢慢长高——体会「持续适量」；长满开花 */
  grow: {
    flower: {
      tip: "按住下面的按钮浇水——浇一浇，看一看，别一口气浇太多",
      full: "长高了，开花啦！浇透就够，天天适量才长得好 🌻",
      again: "🔄 再种一次",
    },
  },
  /* flip：植物卡，正面名字，翻面看「住哪 / 来自哪 + 本领」 */
  flip: {
    env: {
      cards: [
        { icon: "🏜️", name: "胡杨", back: "住在<b>干旱的沙漠</b>——根扎得很深很深，到地下找水" },
        { icon: "🏠", name: "瓦松", back: "住在<b>屋顶瓦缝间</b>——耐旱，靠一点点雨水就能活" },
        { icon: "🪷", name: "睡莲", back: "住在<b>池塘的水里</b>——叶子浮在水面，根泡在水里" },
      ],
      foot: "家千差万别，但都离不开 💧 水 + ☀️ 阳光",
      hint: "👆 点卡片翻面，看看它们住在哪、有什么本领",
    },
    food: {
      cards: [
        { icon: "🍚", name: "米饭", back: "来自<b>水稻</b>——脱掉稻壳、蒸熟" },
        { icon: "🥟", name: "馒头", back: "来自<b>小麦</b>——磨成面粉再蒸" },
        { icon: "🍿", name: "爆米花", back: "来自<b>玉米</b>——玉米粒加热爆开" },
        { icon: "🧊", name: "豆腐", back: "来自<b>大豆</b>——泡软磨浆、点卤" },
      ],
      foot: "每样主食背后都站着一种植物 🌾",
      hint: "👆 点卡片翻面——追着食物找植物",
    },
  },
  /* pick：点一张卡再点桶——有生命判断、植物用途配对 */
  pick: {
    alive: {
      buckets: [{ icon: "✅", name: "有生命" }, { icon: "❌", name: "没有生命" }],
      cards: [
        { id: 1, icon: "🌱", label: "小草", to: 0 },
        { id: 2, icon: "🐜", label: "蚂蚁", to: 0 },
        { id: 3, icon: "🐦", label: "麻雀", to: 0 },
        { id: 4, icon: "🪨", label: "石头", to: 1 },
        { id: 5, icon: "🪑", label: "长椅", to: 1 },
        { id: 6, icon: "🤖", label: "玩具机器人", to: 1 },
      ],
      done: "会长大、要吃喝的是活的——石头和长椅永远不变 🎉",
    },
    use: {
      buckets: [{ icon: "👕", name: "衣" }, { icon: "🏠", name: "住" }, { icon: "🚗", name: "行" }, { icon: "💊", name: "药" }],
      cards: [
        { id: 1, icon: "🤍", label: "棉花", to: 0 },
        { id: 2, icon: "🌳", label: "树木", to: 1 },
        { id: 3, icon: "⚫", label: "橡胶树", to: 2 },
        { id: 4, icon: "🌿", label: "黄花蒿", to: 3 },
      ],
      done: "衣住行药都有植物——屠呦呦奶奶从黄花蒿里找到青蒿素 🎉",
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
.mface { animation: kxc-owl-swing 3.2s ease-in-out infinite; transform-origin: 50% 85%; cursor: pointer; }
@keyframes kxc-owl-swing { 0%,100% { transform: rotate(-3.5deg) } 50% { transform: rotate(3.5deg) } }
.mface.kxc-peck { animation: kxc-owl-peck .55s ease !important; }
@keyframes kxc-owl-peck { 0% { transform: rotate(0) } 30% { transform: rotate(-14deg) scale(1.08) } 60% { transform: rotate(9deg) } 100% { transform: rotate(0) } }

/* ---- sort ---- */
.kxc { min-height: 60px; font-family: inherit; }
.kxc-sort .kxc-slots { display: flex; gap: 8px; justify-content: center; margin-bottom: 12px; }
.kxc-sort .kxc-slot { width: 64px; height: 64px; border: 2px dashed #cdbf9d; border-radius: 12px;
  display: flex; align-items: center; justify-content: center; font-size: 13px; color: #b6a888; background: rgba(255,255,255,.55); }
.kxc-sort .kxc-slot .kxc-slot-ic { font-size: 30px; animation: kxc-pop-in .45s cubic-bezier(.34,1.56,.64,1); }
.kxc-sort .kxc-pool { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.kxc-sort .kxc-card { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #fff;
  border: 2px solid #e3d5b4; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px; font-size: 15px; font-weight: 600; color: #5d5038;
  cursor: pointer; user-select: none; -webkit-user-select: none; transition: transform .15s, box-shadow .15s;
  animation: kxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.kxc-sort .kxc-card:nth-child(1) { animation-delay: .05s } .kxc-sort .kxc-card:nth-child(2) { animation-delay: .15s }
.kxc-sort .kxc-card:nth-child(3) { animation-delay: .25s } .kxc-sort .kxc-card:nth-child(4) { animation-delay: .35s }
.kxc-sort .kxc-card:hover { transform: translateY(-2px); box-shadow: 0 4px 10px rgba(150,120,60,.18); }
.kxc-sort .kxc-card:active { transform: translateY(0) scale(.96); box-shadow: none; }
.kxc-sort .kxc-card .kxc-card-ic { font-size: 24px; }
.kxc-sort .kxc-card.kxc-shake { animation: kxc-shake .45s ease; }
.kxc-sort .kxc-card.kxc-used { visibility: hidden; pointer-events: none; }
.kxc-sort .kxc-done { text-align: center; font-size: 14px; color: #7e6530; font-weight: 700; margin-top: 12px;
  animation: kxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
@keyframes kxc-shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-7px) } 50% { transform: translateX(6px) } 75% { transform: translateX(-4px) } }
@keyframes kxc-pop-in { 0% { transform: scale(.2); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes kxc-card-in { 0% { transform: translateY(14px); opacity: 0 } 100% { transform: translateY(0); opacity: 1 } }

/* ---- grow ---- */
.kxc-grow { text-align: center; }
.kxc-grow svg { display: block; margin: 0 auto; }
.kxc-grow .kxc-drop { animation: kxc-drop .7s ease-in infinite; }
@keyframes kxc-drop { 0% { transform: translateY(-6px); opacity: 0 } 25% { opacity: 1 } 100% { transform: translateY(46px); opacity: 0 } }
.kxc-grow .kxc-press { margin-top: 10px; padding: 12px 26px; font-size: 17px; font-weight: 800; color: #fff;
  background: #4d9e5f; border: none; border-radius: 14px 16px 13px 17px / 16px 13px 17px 14px; cursor: pointer;
  touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 4px 0 #3c7f4c;
  transition: transform .12s, box-shadow .12s; }
.kxc-grow .kxc-press:active, .kxc-grow .kxc-press.kxc-holding { transform: translateY(3px) scale(.97); box-shadow: 0 1px 0 #3c7f4c; }
.kxc-grow .kxc-press:hover { filter: brightness(1.06); }
.kxc-grow .kxc-bar { width: 220px; height: 12px; margin: 12px auto 6px; background: rgba(255,255,255,.6);
  border: 2px solid #d8cbae; border-radius: 8px; overflow: hidden; }
.kxc-grow .kxc-bar > div { height: 100%; width: 0%; background: repeating-linear-gradient(45deg, #7ec48a 0 8px, #5aab6b 8px 16px); transition: width .25s; }
.kxc-grow .kxc-tip, .kxc-grow .kxc-done { font-size: 13.5px; color: #7e6530; margin-top: 6px; }
.kxc-grow .kxc-done { font-weight: 700; animation: kxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
.kxc-grow .kxc-again { margin-top: 8px; background: none; border: 2px solid #cdbf9d; color: #7e6530;
  border-radius: 10px; padding: 6px 14px; font-size: 13px; font-weight: 700; cursor: pointer; }

/* ---- flip ---- */
.kxc-flip .kxc-fliprow { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.kxc-flip .kxc-fcard { width: 132px; height: 150px; perspective: 700px; cursor: pointer; transition: transform .18s ease; }
.kxc-flip .kxc-fcard:nth-child(odd):hover { transform: translateY(-4px) rotate(-1.6deg); }
.kxc-flip .kxc-fcard:nth-child(even):hover { transform: translateY(-4px) rotate(1.6deg); }
.kxc-flip .kxc-fcard:hover .kxc-fface { box-shadow: 0 6px 14px rgba(150,120,60,.2); }
.kxc-flip .kxc-fcard:active { transform: translateY(-1px) scale(.97); }
.kxc-flip .kxc-fcard.kxc-flipped { animation: kxc-flip-pop .4s ease; }
@keyframes kxc-flip-pop { 0%,100% { transform: translateY(0) scale(1) } 40% { transform: translateY(-4px) scale(1.05) } }
.kxc-flip .kxc-finner { position: relative; width: 100%; height: 100%; transition: transform .6s cubic-bezier(.4,.2,.2,1);
  transform-style: preserve-3d; }
.kxc-flip .kxc-fcard.kxc-flipped .kxc-finner { transform: rotateY(180deg); }
.kxc-flip .kxc-fface { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  border: 2px solid #e3d5b4; border-radius: 14px 17px 12px 18px / 17px 12px 18px 14px; background: #fffdf7; padding: 10px; }
.kxc-flip .kxc-fface .kxc-fic { font-size: 44px; animation: kxc-card-in .5s backwards; }
.kxc-flip .kxc-fface .kxc-fname { font-size: 16px; font-weight: 800; color: #5d5038; }
.kxc-flip .kxc-fback { transform: rotateY(180deg); font-size: 13.5px; color: #5d5038; line-height: 1.55;
  background: #f6efdd; }
.kxc-flip .kxc-fhint { text-align: center; font-size: 12.5px; color: #b6a888; margin-top: 10px; }
.kxc-flip .kxc-fcard.speaking .kxc-fic { animation: kxc-say .4s ease infinite alternate; }
@keyframes kxc-say { from { transform: translateY(0) } to { transform: translateY(-5px) } }
/* 翻面卡朗读交互：翻面后再点卡片即朗读——不需要独立喇叭按钮 */

.kxc-flip .kxc-ffoot { text-align: center; font-size: 14.5px; font-weight: 800; color: #7e6530; margin-top: 12px;
  animation: kxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }
.kxc-flip .kxc-fcard:nth-child(1) .kxc-fic { animation-delay: .05s } .kxc-flip .kxc-fcard:nth-child(2) .kxc-fic { animation-delay: .18s }
.kxc-flip .kxc-fcard:nth-child(3) .kxc-fic { animation-delay: .31s } .kxc-flip .kxc-fcard:nth-child(4) .kxc-fic { animation-delay: .44s }

/* ---- pick ---- */
.kxc-pick .kxc-pbuckets { display: flex; gap: 10px; justify-content: center; margin-bottom: 14px; flex-wrap: wrap; }
.kxc-pick .kxc-pbucket { flex: 1; min-width: 88px; max-width: 160px; border: 2px dashed #cdbf9d; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px;
  display: flex; flex-direction: column; align-items: center; padding: 10px 6px 8px; cursor: pointer; background: rgba(255,255,255,.5);
  transition: border-color .15s, background .15s, transform .15s; }
.kxc-pick .kxc-pbucket:hover { border-color: #e0a95e; background: #fff8ea; transform: translateY(-2px); }
.kxc-pick.kxc-has-sel .kxc-pbucket { animation: kxc-call 1s ease-in-out infinite alternate; }
@keyframes kxc-call { from { border-color: #cdbf9d; background: rgba(255,255,255,.5) } to { border-color: #e0a95e; background: #fff8ea } }
.kxc-pick .kxc-pb-ic { font-size: 26px; }
.kxc-pick .kxc-pb-name { font-size: 13.5px; font-weight: 800; color: #7e6530; margin-top: 2px; }
.kxc-pick .kxc-pb-drop { display: flex; gap: 4px; min-height: 24px; margin-top: 4px; }
.kxc-pick .kxc-pb-drop span { font-size: 20px; animation: kxc-pop-in .45s cubic-bezier(.34,1.56,.64,1); }
.kxc-pick .kxc-ppool { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.kxc-pick .kxc-pcard { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #fff;
  border: 2px solid #e3d5b4; border-radius: 12px 15px 11px 14px / 15px 11px 14px 12px; font-size: 15px; font-weight: 600; color: #5d5038;
  cursor: pointer; user-select: none; -webkit-user-select: none; transition: transform .15s, box-shadow .15s, border-color .15s, background .15s;
  animation: kxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.kxc-pick .kxc-pcard:hover { transform: translateY(-2px); box-shadow: 0 4px 10px rgba(150,120,60,.18); }
.kxc-pick .kxc-pcard:active { transform: translateY(0) scale(.96); box-shadow: none; }
.kxc-pick .kxc-pcard.kxc-sel { border-color: #e0a95e; background: #fff8ea; transform: translateY(-3px); box-shadow: 0 5px 12px rgba(200,150,60,.28); }
.kxc-pick .kxc-pcard .kxc-pc-ic { font-size: 24px; }
.kxc-pick .kxc-pcard.kxc-shake { animation: kxc-shake .45s ease; }
.kxc-pick .kxc-pcard.kxc-used { visibility: hidden; pointer-events: none; }
.kxc-pick .kxc-ptip { text-align: center; font-size: 12.5px; color: #b6a888; margin-top: 10px; }
.kxc-pick .kxc-pdone { text-align: center; font-size: 14px; color: #7e6530; font-weight: 700; margin-top: 12px;
  animation: kxc-pop-in .5s cubic-bezier(.34,1.56,.64,1); }

/* ---- tint：点色球/图标读词卡 ---- */
.kxc-tint .kxc-trow { display:flex; justify-content:center; align-items:flex-end; gap:20px; margin:8px 0 12px; flex-wrap:wrap; }
.kxc-tint .kxc-tdot { position:relative; font-size:46px; line-height:1.15; cursor:pointer; display:inline-block;
  transition:transform .18s, filter .18s; animation:kxc-card-in .5s cubic-bezier(.34,1.4,.64,1) backwards; }
.kxc-tint .kxc-tdot:nth-child(1) { animation-delay:.05s } .kxc-tint .kxc-tdot:nth-child(2) { animation-delay:.15s }
.kxc-tint .kxc-tdot:nth-child(3) { animation-delay:.25s } .kxc-tint .kxc-tdot:nth-child(4) { animation-delay:.35s }
.kxc-tint .kxc-tdot:nth-child(5) { animation-delay:.45s } .kxc-tint .kxc-tdot:nth-child(n+6) { animation-delay:.55s }
.kxc-tint .kxc-tdot:hover { transform:scale(1.18) translateY(-3px); filter:drop-shadow(0 5px 9px rgba(150,120,60,.35)); }
.kxc-tint .kxc-tdot:active { transform:scale(.9); }
.kxc-tint .kxc-tdot.kxc-bounce { animation:kxc-tbounce .6s cubic-bezier(.34,1.56,.64,1); }
@keyframes kxc-tbounce { 0%{transform:translateY(0) scale(1)} 35%{transform:translateY(-14px) scale(1.15)} 62%{transform:translateY(0) scale(.93)} 82%{transform:translateY(-5px) scale(1.04)} 100%{transform:translateY(0) scale(1)} }
.kxc-tint .kxc-tcn { position:absolute; top:-20px; left:50%; transform:translateX(-50%); background:#fffdf7; border:1.5px solid #e3d5b4;
  border-radius:10px 12px 10px 12px; padding:1px 8px; font-size:12px; font-weight:700; color:#5d5038; white-space:nowrap;
  opacity:0; transition:opacity .25s; pointer-events:none; }
.kxc-tint .kxc-tdot.kxc-say .kxc-tcn { opacity:1; }
.kxc-tint .kxc-twords { text-align:center; font-size:19px; font-weight:700; color:#5d5038; letter-spacing:1px; margin-top:2px; }
.kxc-tint .kxc-tw { cursor:pointer; padding:2px 4px; border-radius:6px; display:inline-block; transition:color .15s, background .15s, transform .15s; }
.kxc-tint .kxc-tw:hover { color:#e0a95e; background:#fff8ea; transform:translateY(-2px); }
.kxc-tint .kxc-tw.kxc-hl { color:#e0a95e; background:#fff8ea; }
.kxc-tint .kxc-thint { text-align:center; font-size:12.5px; color:#b6a888; margin-top:9px; }
`;
  document.head.appendChild(st);
})();

/* ---------- 渲染器 ---------- */
KXC.render = {
  /* sort：按序点击。正确→飞入槽+音阶递进；错误→摇头+低音 */
  sort(el, cfg) {
    const pool = [...cfg.items].sort(() => Math.random() - .5);
    el.innerHTML = `<div class="kxc-slots">${cfg.items.map((_, i) =>
      `<div class="kxc-slot" data-i="${i}">${i + 1}</div>`).join("")}</div>
      <div class="kxc-pool">${pool.map(it =>
        `<div class="kxc-card" data-id="${it.id}"><span class="kxc-card-ic">${it.icon}</span>${it.label}</div>`).join("")}</div>`;
    let next = 0;
    el.querySelectorAll(".kxc-card").forEach(card => {
      card.addEventListener("pointerdown", () => {
        if (card.classList.contains("kxc-used")) return;
        const id = +card.dataset.id;
        if (id === next + 1) {
          KXC_STEP(next);
          const slot = el.querySelector(`.kxc-slot[data-i="${next}"]`);
          slot.innerHTML = `<span class="kxc-slot-ic">${cfg.items[next].icon}</span>`;
          card.classList.add("kxc-used");
          next++;
          if (next === cfg.items.length) {
            el.querySelectorAll(".kxc-slot").forEach(s => s.style.borderColor = "#8fbf8a");
            const done = document.createElement("div");
            done.className = "kxc-done"; done.textContent = cfg.done;
            el.appendChild(done);
            playSfx("clear", [() => beep(523, .15, "sine", .06), () => beep(659, .15, "sine", .06), () => beep(784, .3, "sine", .07)]);
          }
        } else {
          KXC_WRONG();
          card.classList.remove("kxc-shake"); void card.offsetWidth;
          card.classList.add("kxc-shake");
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
      el.querySelector(".kxc-plant").innerHTML = `
        <ellipse cx="120" cy="150" rx="34" ry="26" fill="#c98a4b" stroke="#a5693a" stroke-width="2.5"/>
        <path d="M86 150 q34 26 68 0" fill="none" stroke="#a5693a" stroke-width="2.5"/>
        <path d="M120 150 L120 ${150 - h}" stroke="#5a9a4d" stroke-width="5" stroke-linecap="round" fill="none"/>
        ${h > 20 ? `<ellipse cx="104" cy="${150 - h * .45}" rx="14" ry="7" fill="#6ab55e" stroke="#4d9e5f" stroke-width="2" transform="rotate(-28 104 ${150 - h * .45})"/>` : ""}
        ${h > 45 ? `<ellipse cx="136" cy="${150 - h * .68}" rx="14" ry="7" fill="#6ab55e" stroke="#4d9e5f" stroke-width="2" transform="rotate(28 136 ${150 - h * .68})"/>` : ""}
        ${petal()}`;
      el.querySelector(".kxc-bar > div").style.width = (prog * 100) + "%";
    };
    el.innerHTML = `
      <svg viewBox="0 0 ${W} 170" width="100%" style="max-width:${W}px" role="img" aria-label="盆栽：按住浇水会慢慢长高">
        ${cfg.rain ? "" : ""}
        <g class="kxc-plant"></g>
        <g class="kxc-rain" style="display:none">
          ${[96, 112, 128, 144].map(x => `<circle class="kxc-drop" cx="${x}" cy="18" r="3.5" fill="#5aa7d6"/>`).join("")}
        </g>
        ${prog >= 1 ? "" : ""}
      </svg>
      <div class="kxc-bar"><div></div></div>
      <button class="kxc-press">💧 按住浇水</button>
      <div class="kxc-tip">${cfg.tip}</div>`;
    draw();
    const rain = el.querySelector(".kxc-rain");
    const press = el.querySelector(".kxc-press");
    const stop = () => {
      holding = false; press.classList.remove("kxc-holding");
      rain.style.display = "none";
      if (timer) { clearInterval(timer); timer = null; }
    };
    press.addEventListener("pointerdown", e => {
      if (done) return;
      e.preventDefault();
      holding = true; press.classList.add("kxc-holding");
      rain.style.display = "block";
      beep(392, .08, "sine", .04);
      timer = setInterval(() => {
        prog = Math.min(1, prog + .012);
        draw();
        if (prog >= 1) {
          stop(); done = true;
          press.style.display = "none";
          rain.style.display = "none";
          el.querySelector(".kxc-tip").style.display = "none";
          const d = document.createElement("div");
          d.className = "kxc-done"; d.textContent = cfg.full;
          el.appendChild(d);
          const ag = document.createElement("button");
          ag.className = "kxc-again"; ag.textContent = cfg.again;
          ag.addEventListener("click", () => { prog = 0; done = false; draw(); press.style.display = ""; d.remove(); ag.remove(); el.querySelector(".kxc-tip").style.display = ""; });
          el.appendChild(ag);
          playSfx("fanfare", [() => beep(523, .12, "square", .05), () => beep(659, .12, "square", .05), () => beep(784, .12, "square", .05), () => beep(1047, .35, "square", .06)]);
        }
      }, 33);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => press.addEventListener(ev, stop));
  },

  /* flip：三卡翻面。全翻开后浮现共同点；背面带显式喇叭按钮（点按钮读词，点卡片也能读） */
  flip(el, cfg) {
    el.innerHTML = `<div class="kxc-fliprow">${cfg.cards.map((c, i) => `
      <div class="kxc-fcard" data-i="${i}">
        <div class="kxc-finner">
          <div class="kxc-fface"><span class="kxc-fic">${c.icon}</span><span class="kxc-fname">${c.name}</span></div>
          <div class="kxc-fface kxc-fback">${c.back}</div>
        </div>
      </div>`).join("")}</div>
      <div class="kxc-fhint">${cfg.hint || "👆 点卡片翻面看看"}</div>`;
    const readCard = (card, i) => {
      // cfg.speak 启用才朗读（英语单词卡用；无 speak 引擎的版本安全跳过）
      if (cfg.speak && typeof speak === "function") speak(cfg.cards[i].say || cfg.cards[i].name, card);
    };
    let n = 0;
    el.querySelectorAll(".kxc-fcard").forEach((card, i) => {
      card.addEventListener("click", () => {
        // 翻面后再点卡片 = 朗读（双保险，按钮藏在背面）
        if (card.classList.contains("kxc-flipped")) {
          readCard(card, i);
          return;
        }
        card.classList.add("kxc-flipped");
        KXC_STEP(n++);
        beep(660, .12, "sine", .05);
        if (n === cfg.cards.length) {
          const hint = el.querySelector(".kxc-fhint");
          if (hint) hint.style.display = "none";
          setTimeout(() => {
            const f = document.createElement("div");
            f.className = "kxc-ffoot"; f.textContent = cfg.foot;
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
      <div class="kxc-pbuckets">${cfg.buckets.map((b, i) => `
        <div class="kxc-pbucket" data-i="${i}"><span class="kxc-pb-ic">${b.icon}</span><span class="kxc-pb-name">${b.name}</span><div class="kxc-pb-drop"></div></div>`).join("")}</div>
      <div class="kxc-ppool">${pool.map(c =>
        `<div class="kxc-pcard" data-id="${c.id}"><span class="kxc-pc-ic">${c.icon}</span>${c.label}</div>`).join("")}</div>
      <div class="kxc-ptip">👆 先点一张卡，再点它该去的桶</div>`;
    let sel = null, placed = 0;
    el.querySelectorAll(".kxc-pcard").forEach(card => {
      card.addEventListener("pointerdown", () => {
        if (card.classList.contains("kxc-used")) return;
        const cur = el.querySelector(".kxc-pcard.kxc-sel");
        if (cur) cur.classList.remove("kxc-sel");
        sel = card; card.classList.add("kxc-sel"); el.classList.add("kxc-has-sel");
        beep(660, .08, "sine", .04);
      });
    });
    el.querySelectorAll(".kxc-pbucket").forEach(bk => {
      bk.addEventListener("pointerdown", () => {
        if (!sel) return;
        const card = cfg.cards.find(c => c.id === +sel.dataset.id);
        if (card.to === +bk.dataset.i) {
          KXC_STEP(placed++);
          bk.querySelector(".kxc-pb-drop").innerHTML += `<span>${card.icon}</span>`;
          sel.classList.remove("kxc-sel"); sel.classList.add("kxc-used"); sel = null; el.classList.remove("kxc-has-sel");
          if (placed === cfg.cards.length) {
            el.querySelector(".kxc-ptip").style.display = "none";
            const d = document.createElement("div");
            d.className = "kxc-pdone"; d.textContent = cfg.done;
            el.appendChild(d);
            playSfx("clear", [() => beep(523, .15, "sine", .06), () => beep(659, .15, "sine", .06), () => beep(784, .3, "sine", .07)]);
          }
        } else {
          KXC_WRONG();
          sel.classList.remove("kxc-shake"); void sel.offsetWidth;
          sel.classList.add("kxc-shake");
          setTimeout(() => sel && sel.classList.remove("kxc-shake"), 460); // 摇完保持选中，直接点对的桶
        }
      });
    });
  },
  /* tint：一排可点图标/色球——点谁弹谁读谁（speak 引擎在则读英文词），词行同步高亮 + 中文冒泡 */
  tint(el, cfg) {
    el.innerHTML = `
      <div class="kxc-trow">${cfg.items.map((it, i) =>
        `<span class="kxc-tdot" data-i="${i}">${it.dot}<span class="kxc-tcn">${it.cn}</span></span>`).join("")}</div>
      <div class="kxc-twords">${cfg.items.map((it, i) =>
        `<span class="kxc-tw" data-i="${i}">${it.en}</span>`).join(" · ")}</div>
      <div class="kxc-thint">${cfg.hint || "👆 点一下，听发音"}</div>`;
    const hit = i => {
      const dot = el.querySelector(`.kxc-tdot[data-i="${i}"]`), tw = el.querySelector(`.kxc-tw[data-i="${i}"]`);
      el.querySelectorAll(".kxc-tdot.kxc-say").forEach(d => d.classList.remove("kxc-say"));
      el.querySelectorAll(".kxc-tw.kxc-hl").forEach(w => w.classList.remove("kxc-hl"));
      dot.classList.remove("kxc-bounce"); void dot.offsetWidth;
      dot.classList.add("kxc-bounce", "kxc-say");
      tw.classList.add("kxc-hl");
      setTimeout(() => dot.classList.remove("kxc-say"), 1600);
      if (cfg.speak !== false && typeof speak === "function") speak(cfg.items[i].en, dot);
      KXC_STEP(i);
    };
    el.querySelectorAll(".kxc-tdot").forEach(d => d.addEventListener("pointerdown", () => hit(+d.dataset.i)));
    el.querySelectorAll(".kxc-tw").forEach(w => w.addEventListener("pointerdown", () => hit(+w.dataset.i)));
  },
};

/* ---------- 挂载：MutationObserver 盯 .kxc 占位（引擎每进关卡重写 innerHTML 都触发） ---------- */
KXC.mount = el => {
  const kind = el.dataset.kxc, key = el.dataset.key;
  el.classList.add("kxc-" + kind); // CSS 全部走 .kxc-<kind> 后代选择器，容器类必须补
  const reg = KXC[kind], cfg = reg && reg[key];
  const fn = KXC.render[kind];
  if (!reg || !cfg || !fn) { el.innerHTML = `<div style="color:#b6a888;font-size:13px">组件缺注册：${kind}/${key}</div>`; return; }
  fn(el, cfg);
};
new MutationObserver(() => {
  document.querySelectorAll(".kxc:not(.kxc-on)").forEach(el => {
    el.classList.add("kxc-on");
    try { KXC.mount(el); } catch (e) { el.innerHTML = `<div style="color:#c26d4f;font-size:13px">组件错误：${e.message}</div>`; }
  });
}).observe(document.body, { childList: true, subtree: true });

/* ---------- 猫头鹰讲解员：点击歪头啄一下 ---------- */
new MutationObserver(() => {
  const m = document.querySelector(".mface:not(.kxc-owl-on)");
  if (m) {
    m.classList.add("kxc-owl-on");
    m.addEventListener("pointerdown", () => {
      m.classList.remove("kxc-peck"); void m.offsetWidth;
      m.classList.add("kxc-peck");
      beep(880, .1, "sine", .05);
    });
  }
}).observe(document.body, { childList: true, subtree: true });
