// 学习者模型跨科探针（英语/语文组装成品；headless 后台）
// 数学版全套截图见 lm_shots.mjs——本脚本只验证组装层关键链路：due 按钮 → 复习会话结算 → 家长面板
// 前置：项目根起静态伺服 → node src/lm_shots_multi.mjs
import { chromium } from "/Users/baoxiehao/Workspace/Creation/cat-chores/node_modules/playwright/index.mjs";
import fs from "node:fs";

const OUT = "/tmp/lm_shots_multi";
fs.mkdirSync(OUT, { recursive: true });
const D = Math.floor(Date.now() / 86400000); // UTC 天序（与引擎一致）
const mk = (k, q, over = {}) => ({ k, q, w: 0, step: 0, due: D + 1, ...over });

const SUBJ = [
  { page: "英语大冒险.html", ls: "yy_v1", books: ["yy1", "yy2", "yy3", "yy4", "yy5", "yy6"], first: "yy1", keys: ["yy1.ani1", "yy1.col1", "yy1.drk1"] },
  { page: "小学语文大冒险.html", ls: "yw_v1", books: ["yw1", "yw2", "yw3", "yw4", "yw5", "yw6"], first: "yw1", keys: ["yw1.cy1", "yw1.gs1", "yw1.bh1"] },
  { page: "科学大冒险.html", ls: "kx_v1", books: ["kx1", "kx2", "kx3", "kx4", "kx5", "kx6"], first: "kx1", keys: ["kx1.fun1", "kx1.fun2", "kx1.pet1"] },
  { page: "道法大冒险.html", ls: "df_v1", books: ["df1", "df2", "df3", "df4", "df5", "df6", "dfd", "dfg"], first: "df1", keys: ["df1.school1", "df1.camp1", "df1.home1"] },
];

function archive(s, weak) {
  const books = {};
  for (const b of s.books) books[b] = { stars: {}, weak: [], skipped: {} };
  books[s.first].weak = weak;
  return { lastBook: s.first, books };
}

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (detail ? " · " + detail : "")); }
};

const browser = await chromium.launch({ headless: true });
try {
  for (const s of SUBJ) {
    const BASE = "http://127.0.0.1:8941/" + s.page;
    console.log("— " + s.page);

    // A. 到期态：3 道到期错题 → 橙色「今天该复习 3 道」
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const ls = s.ls;
      await page.addInitScript(({ ls, data }) => localStorage.setItem(ls, data),
        { ls, data: JSON.stringify(archive(s, [mk(s.keys[0], "题A", { due: D }), mk(s.keys[1], "题B", { due: D }), mk(s.keys[2], "题C", { due: D - 3 })])) });
      await page.goto(BASE, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      const label = await page.evaluate(() => document.getElementById("goReviewMap").textContent);
      ok("due 按钮=" + label, label.includes("今天该复习 3 道"));
      await page.screenshot({ path: `${OUT}/${s.first}-01-due.png` });
      await ctx.close();
    }

    // B. 复习会话：2 道（最早到期的已赢一场→首题答对毕业；第二题答输→归零明天）
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const ls = s.ls;
      const weak = [mk(s.keys[0], "题A", { w: 1, step: 1, due: D - 3 }), mk(s.keys[2], "题C", { due: D - 1 })];
      await page.addInitScript(({ ls, data }) => localStorage.setItem(ls, data), { ls, data: JSON.stringify(archive(s, weak)) });
      await page.goto(BASE, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      await page.evaluate(() => document.getElementById("goReviewMap").click());
      await page.waitForTimeout(600);
      const head = await page.evaluate(() => document.querySelector(".quizhead .prog").textContent);
      ok("复习进度头=" + head, head.includes("复习 1 / 2"));
      // 首题：首试答对 → 毕业路径
      await page.evaluate(() => { const Q = cur.quiz[0]; if (Q.type === "choice") answerChoice(Q, Q.ans); else onCorrect(Q); });
      await page.waitForTimeout(1100);
      // 第二题：真实输题链路（首错提示 → 再试 → 二错讲解 → 继续）
      await page.evaluate(() => onWrong(cur.quiz[cur.qi]));
      await page.waitForTimeout(300);
      await page.evaluate(() => document.getElementById("retry").click());
      await page.waitForTimeout(300);
      await page.evaluate(() => { onWrong(cur.quiz[cur.qi]); });
      await page.waitForTimeout(400);
      await page.evaluate(() => document.getElementById("nextAfterLearn").click());
      await page.waitForTimeout(800);
      const settle = await page.evaluate(() => document.querySelector("#stage .result h2").textContent);
      const weakN = await page.evaluate(o => JSON.parse(localStorage.getItem(o.ls)).books[o.first].weak.length, { ls: s.ls, first: s.first });
      ok("结算=" + settle + " · 错题余 " + weakN, settle.includes("毕业") && weakN === 1);
      await page.screenshot({ path: `${OUT}/${s.first}-02-settle.png`, fullPage: true });
      await ctx.close();
    }

    // C. 家长面板：薄弱知识点聚合 + 到期统计
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const ls = s.ls;
      const weak = [mk(s.keys[0], "题A", { due: D }), mk(s.keys[0], "题A2", { due: D + 3 }), mk(s.keys[1], "题B", { due: D - 1 }), mk(s.keys[2], "题C", { due: D + 1 })];
      await page.addInitScript(({ ls, data }) => localStorage.setItem(ls, data), { ls, data: JSON.stringify(archive(s, weak)) });
      await page.goto(BASE, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      await page.evaluate(() => document.getElementById("parentBtn").click());
      await page.waitForTimeout(300);
      const panel = await page.evaluate(() => document.getElementById("parentStatus").textContent);
      const good = panel.includes("薄弱知识点") && panel.includes("今天该复习 2 道") && panel.includes("间隔休息");
      ok("家长面板：薄弱知识点+到期统计", good, panel.slice(0, 120));
      await page.screenshot({ path: `${OUT}/${s.first}-03-parent.png`, fullPage: true });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`结果：${pass} 过 / ${fail} 挂 → ` + OUT);
process.exit(fail ? 1 : 0);
