// 星星牧场各状态截图（headless 后台；playwright 走 cat-chores node_modules 绝对路径 import）
// 用法：bash -c 'python3 -m http.server 8931 ...' 已起服务器后 node src/pet_shots.mjs
import { chromium } from "/Users/baoxiehao/Workspace/Creation/cat-chores/node_modules/playwright/index.mjs";
import fs from "node:fs";

const BASE = "http://localhost:8931/index.html";
const OUT = "/tmp/pet_shots";
fs.mkdirSync(OUT, { recursive: true });

const today = new Date();
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dayShift = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

function archive(over = {}) {
  const base = {
    v: 1, spentTotal: 5, pickedCount: 8, freeWakeUsed: false, vacationUntil: null,
    lastCheerDate: dayShift(-1), // 预置已庆祝过，避免彩蛋动画干扰截图
    dailyStar: { date: iso(today), picked: false },
    pets: {
      sx: { satBase: 100, lastFedDate: iso(today), feedCount: 40, wakeDate: null, name: "阿狐" },
      yw: { satBase: 100, lastFedDate: iso(today), feedCount: 40, wakeDate: null, name: "阿鹿" },
      yy: { satBase: 100, lastFedDate: iso(today), feedCount: 40, wakeDate: null, name: "阿鸮" }
    }
  };
  return { ...base, ...over };
}
function pet(lastFedDaysAgo, base = 100, over = {}) {
  return { satBase: base, lastFedDate: dayShift(-lastFedDaysAgo), feedCount: 40, wakeDate: null, name: "阿狐", ...over };
}
const ywOk = () => pet(0, 100, { name: "阿鹿" });
const yyOk = () => pet(0, 100, { name: "阿鸮" });

const scenes = [
  { name: "01-happy-new", arch: null, note: "纯新档：三只 happy + 彩蛋 + 散落星未捡" },
  { name: "02-miss-1d", arch: { pets: { sx: pet(1), yw: ywOk(), yy: yyOk() } }, note: "小狐狸漏 1 天：蔫" },
  { name: "03-hungry-3d", arch: { pets: { sx: pet(3), yw: ywOk(), yy: yyOk() } }, note: "漏 3 天：饿" },
  { name: "04-sleeping-6d", arch: { pets: { sx: pet(6), yw: ywOk(), yy: yyOk() } }, note: "漏 6 天：沉睡" },
  { name: "05-recovering", arch: { pets: { sx: pet(0, 70, { wakeDate: dayShift(-1) }) } }, note: "唤醒次日恢复期" },
  { name: "06-vacation", arch: { vacationUntil: dayShift(3), pets: { sx: pet(10) } }, note: "假期中：漏 10 天仍满血冻结" },
];

const browser = await chromium.launch({ headless: true });
try {
  for (const sc of scenes) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    if (sc.arch) {
      const arch = archive(sc.arch);
      const payload = JSON.stringify(arch);
      await page.addInitScript(data => localStorage.setItem("pet_v1", data), payload);
    }
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${sc.name}.png`, fullPage: true });
    console.log("✓ " + sc.name + " · " + sc.note);
    await ctx.close();
  }

  // 交互态：喂食浮窗 + 请假浮窗
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.locator(".pet").first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/07-feed-dialog.png` });
  console.log("✓ 07-feed-dialog · 喂食浮窗");
  await page.keyboard.press("Escape");
  await page.mouse.click(10, 10); // 点遮罩关
  await page.waitForTimeout(200);
  await page.locator("#petVac").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/08-vac-dialog.png` });
  console.log("✓ 08-vac-dialog · 请假浮窗");
  await ctx.close();
} finally {
  await browser.close();
}
console.log("全部完成 → " + OUT);
