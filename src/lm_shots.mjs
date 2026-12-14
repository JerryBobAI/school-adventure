// 学习者模型回归截图（headless 后台；playwright 走 cat-chores node_modules 绝对路径 import）
// 前置：项目根起静态伺服 → node src/lm_shots.mjs
import { chromium } from "/Users/baoxiehao/Workspace/Creation/cat-chores/node_modules/playwright/index.mjs";
import fs from "node:fs";

const BASE = "http://127.0.0.1:8941/小学数学大冒险.html";
const OUT = "/tmp/lm_shots";
fs.mkdirSync(OUT, { recursive: true });
const D = Math.floor(Date.now() / 86400000); // UTC 天序（与引擎一致）
const mk = (k, q, over = {}) => ({ k, q, w: 0, step: 0, due: D + 1, ...over });

function archive(weak) {
  const books = {};
  for (const b of ["g1", "g2", "g3", "g4", "g5", "g6"]) books[b] = { stars: {}, weak: [], skipped: {} };
  books.g2.stars = { "g2.mul1": 2, "g2.div1": 3, "g2.rem1": 1 };
  books.g2.weak = weak;
  return { lastBook: "g2", books };
}

const browser = await chromium.launch({ headless: true });
try {
  // 01 到期态：3 道到期错题 → 橙色「今天该复习 N 道」
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(data => localStorage.setItem("aitutor_v2", data),
      JSON.stringify(archive([mk("g2.mul1", "题A", { due: D }), mk("g2.div1", "题B", { due: D }), mk("g2.rem1", "题C", { due: D - 3 })])));
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const label = await page.evaluate(() => document.getElementById("goReviewMap").textContent);
    console.log((label.includes("今天该复习 3 道") ? "✓" : "✗") + " 01 到期按钮文案=" + label);
    await page.screenshot({ path: `${OUT}/01-due-button.png`, fullPage: true });
    await ctx.close();
  }

  // 02 睡觉态：错题全部未到期 → 灰色「错题睡觉中」
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(data => localStorage.setItem("aitutor_v2", data),
      JSON.stringify(archive([mk("g2.mul1", "题A", { due: D + 1 }), mk("g2.div1", "题B", { due: D + 4 })])));
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const label = await page.evaluate(() => document.getElementById("goReviewMap").textContent);
    console.log((label.includes("睡觉中") ? "✓" : "✗") + " 02 睡觉按钮文案=" + label);
    await page.screenshot({ path: `${OUT}/02-sleep-button.png`, fullPage: true });
    await ctx.close();
  }

  // 03 复习会话：2 道（1 道已赢 1 场会毕业 + 1 道输了明天再来）
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(data => localStorage.setItem("aitutor_v2", data),
      JSON.stringify(archive([
        mk("g2.mul1", "题A", { w: 1, step: 1, due: D - 3 }), // 最早到期+已赢一场：首题赢→毕业
        mk("g2.rem1", "题C", { due: D - 1 }),                // 第二题：打算答错→归零明天
      ])));
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.evaluate(() => document.getElementById("goReviewMap").click());
    await page.waitForTimeout(600);
    const head = await page.evaluate(() => document.querySelector(".quizhead .prog").textContent);
    console.log((head.includes("复习 1 / 2") ? "✓" : "✗") + " 03a 复习进度头=" + head);
    await page.screenshot({ path: `${OUT}/03-review-session.png`, fullPage: true });

    // 第 1 题：首试答对 → 毕业路径
    await page.evaluate(() => { const Q = cur.quiz[0]; if (Q.type === "choice") answerChoice(Q, Q.ans); else onCorrect(Q); });
    await page.waitForTimeout(1100);
    // 第 2 题：走真实输题链路（提示再试 → 讲解继续）
    const lost = await page.evaluate(() => {
      const Q = cur.quiz[cur.qi];
      onWrong(Q); // 第一次错：提示浮窗
      return Q.type;
    });
    await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById("retry").click()); // 再试一次（仍会错第二次由下一发 onWrong 触发讲解）
    await page.waitForTimeout(300);
    await page.evaluate(() => { onWrong(cur.quiz[cur.qi]); }); // 第二次错：讲解浮窗
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/04-review-explain.png` });
    await page.evaluate(() => document.getElementById("nextAfterLearn").click());
    await page.waitForTimeout(800);
    const settle = await page.evaluate(() => document.querySelector("#stage .result h2").textContent);
    const weakN = await page.evaluate(() => JSON.parse(localStorage.getItem("aitutor_v2")).books.g2.weak.length);
    console.log((settle.includes("毕业") ? "✓" : "✗") + " 03b 结算=" + settle + " · 错题余 " + weakN);
    await page.screenshot({ path: `${OUT}/05-review-settle.png`, fullPage: true });
    await ctx.close();
  }

  // 06 家长面板：薄弱知识点聚合 + 到期统计
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(data => localStorage.setItem("aitutor_v2", data),
      JSON.stringify(archive([
        mk("g2.mul1", "题A", { due: D }), mk("g2.mul1", "题A2", { due: D + 3 }),
        mk("g2.div1", "题B", { due: D - 1 }), mk("g2.rem1", "题C", { due: D + 1 }),
      ])));
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.evaluate(() => document.getElementById("parentBtn").click());
    await page.waitForTimeout(300);
    const panel = await page.evaluate(() => document.getElementById("parentStatus").textContent);
    const good = panel.includes("薄弱知识点") && panel.includes("今天该复习 2 道") && panel.includes("间隔休息");
    console.log((good ? "✓" : "✗") + " 06 家长面板：薄弱知识点+到期统计" + (good ? "" : " · 内容=" + panel.slice(0, 120)));
    await page.screenshot({ path: `${OUT}/06-parent-panel.png`, fullPage: true });
    await ctx.close();
  }

  // 07 睡觉浮窗：到期 0 道 → 温柔说明
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(data => localStorage.setItem("aitutor_v2", data),
      JSON.stringify(archive([mk("g2.mul1", "题A", { due: D + 1 })])));
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.evaluate(() => document.getElementById("goReviewMap").click());
    await page.waitForTimeout(400);
    const veil = await page.evaluate(() => document.getElementById("veil").textContent);
    const good = veil.includes("睡觉") && veil.includes("明天");
    console.log((good ? "✓" : "✗") + " 07 睡觉浮窗=" + veil.replace(/\s+/g, " ").slice(0, 60));
    await page.screenshot({ path: `${OUT}/07-sleep-sheet.png` });
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log("全部完成 → " + OUT);
