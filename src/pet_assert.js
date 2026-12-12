// 星星牧场状态机断言：提取 index.html 门厅脚本，stub DOM/localStorage 后测纯派生逻辑
// 用法：node src/pet_assert.js
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 1) { console.error("✗ 期望 1 个 script 块，实际 " + scripts.length); process.exit(1); }

function stubEl() {
  return { textContent: "", innerHTML: "", style: { setProperty() {}, display: "" },
    classList: { add() {}, remove() {} }, dataset: {}, onclick: null, appendChild() {},
    querySelectorAll() { return []; } };
}
global.document = { getElementById: () => stubEl(), querySelectorAll: () => [], createElement: () => stubEl() };
global.window = {};
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
global.module = {}; // new Function 作用域链只到全局，导出钩子挂在 global.module 上
new Function(scripts[0])();
const PET = global.module.exports;

let pass = 0, fail = 0;
function eq(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log(`  ✗ ${name}：期望 ${JSON.stringify(want)}，实际 ${JSON.stringify(got)}`); }
}
function dayShift(n) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function freshS() {
  return { v: 1, spentTotal: 0, pickedCount: 0, freeWakeUsed: false, vacationUntil: null,
    lastCheerDate: null, dailyStar: { date: "", picked: false }, pets: {} };
}
function seededS(lastFedDaysAgo, base) {
  const s = freshS();
  s.pets.sx = { satBase: base, lastFedDate: dayShift(-lastFedDaysAgo), feedCount: 0, wakeDate: null, name: "小狐狸" };
  s.pets.yw = { satBase: 100, lastFedDate: dayShift(0), feedCount: 0, wakeDate: null, name: "小鹿" };
  s.pets.yy = { satBase: 100, lastFedDate: dayShift(0), feedCount: 0, wakeDate: null, name: "猫头鹰" };
  return s;
}
const today = PET.petToday();

console.log("— 日期工具");
eq("同日差 0", PET.petBetween(today, today), 0);
eq("次日差 1", PET.petBetween(today, dayShift(1)), 1);
eq("前日差 -1", PET.petBetween(today, dayShift(-1)), -1);

console.log("— 新档初始化");
const fresh = PET.petLoad();
eq("三只初始化半血（领养来是饿的）", Object.keys(fresh.pets).sort(), ["sx", "yw", "yy"]);
eq("新档钱包为 0", PET.petWallet(fresh), 0);
const st0 = PET.petState(fresh, "sx", today);
eq("新档 miss 50——喂一口 80 即 happy", [st0.mood, st0.satiety, st0.cap], ["miss", 50, 100]);

console.log("— 衰减曲线（每天 -20）");
eq("漏 1 天 miss 80", [PET.petState(seededS(1, 100), "sx", today).mood, PET.petState(seededS(1, 100), "sx", today).satiety], ["miss", 80]);
eq("漏 3 天 hungry 40", [PET.petState(seededS(3, 100), "sx", today).mood, PET.petState(seededS(3, 100), "sx", today).satiety], ["hungry", 40]);
eq("漏 4 天 hungry 20", [PET.petState(seededS(4, 100), "sx", today).mood, PET.petState(seededS(4, 100), "sx", today).satiety], ["hungry", 20]);
eq("漏 5 天 sleeping 0", [PET.petState(seededS(5, 100), "sx", today).mood, PET.petState(seededS(5, 100), "sx", today).satiety], ["sleeping", 0]);
eq("漏 5 天唤醒价 10", PET.petState(seededS(5, 100), "sx", today).wakePrice, 10);
eq("漏 7 天唤醒价 20 封顶", PET.petState(seededS(7, 100), "sx", today).wakePrice, 20);
eq("漏 9 天唤醒价仍 20", PET.petState(seededS(9, 100), "sx", today).wakePrice, 20);

console.log("— 假期保护");
const vac1 = seededS(10, 100); vac1.vacationUntil = dayShift(3);
eq("假期中冻结 missed 0", [PET.petState(vac1, "sx", today).missed, PET.petState(vac1, "sx", today).mood], [0, "happy"]);
const vac2 = seededS(10, 100); vac2.vacationUntil = dayShift(-2);
const s2 = PET.petState(vac2, "sx", today);
eq("假期后从假期末日续算 missed 2", s2.missed, 2);
eq("假期后 satiety 60 miss", [s2.satiety, s2.mood], [60, "miss"]);

console.log("— 唤醒与恢复期");
const rec1 = seededS(1, 70); rec1.pets.sx.wakeDate = dayShift(-1);
const r1 = PET.petState(rec1, "sx", today);
eq("唤醒次日 50 recovering cap70", [r1.satiety, r1.mood, r1.cap], [50, "recovering", 70]);
const rec2 = seededS(0, 70); rec2.pets.sx.wakeDate = dayShift(-3);
const r2 = PET.petState(rec2, "sx", today);
eq("恢复期过 + 昨天喂过 70 → miss（还不满 80）", [r2.satiety, r2.mood, r2.cap], [70, "miss", 100]);
const rec3 = seededS(3, 70); rec3.pets.sx.wakeDate = dayShift(-3);
eq("唤醒后连漏 3 天又睡（恢复期喂不上就回沉睡）", PET.petState(rec3, "sx", today).mood, "sleeping");

console.log("— 成长阶段");
eq("0 口 stage0", PET.petStage(0), 0);
eq("29 口 stage0", PET.petStage(29), 0);
eq("30 口 stage1", PET.petStage(30), 1);
eq("100 口 stage2", PET.petStage(100), 2);
eq("250 口 stage2", PET.petStage(250), 2);

console.log("— 派生钱包");
const w1 = freshS(); w1.pickedCount = 5; w1.spentTotal = 3;
eq("捡 5 花 3 = 2（sum=0 环境）", PET.petWallet(w1), 2);
const w2 = freshS(); w2.spentTotal = 99;
eq("异常档如实为负（显示层 clamp，喂食检查仍拦得住）", PET.petWallet(w2), -99);

console.log("— 存档迁移");
store.pet_v1 = JSON.stringify({ v: 1, spentTotal: 0, pickedCount: 0, freeWakeUsed: false, vacationUntil: null, lastCheerDate: null, pets: {} });
const mig = PET.petLoad();
eq("旧档缺 dailyStar 补齐", mig.dailyStar, { date: "", picked: false });
eq("旧档补三只宠物", Object.keys(mig.pets).length, 3);
store.pet_v1 = "not json{{{";
eq("坏档兜底重建", PET.petLoad().v, 1);

console.log(`\n结果：${pass} 过 / ${fail} 挂`);
process.exit(fail > 0 ? 1 : 0);
