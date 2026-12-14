// 试玩模式（mock）探针：入口→隔离档→塞错题→快进→复习按钮→退回 + 真实档零写入验证
// mock 逻辑在引擎层五科同构：数学页全链验证 + 英语页抽查按钮/造题前缀
// 前置：项目根起静态伺服（127.0.0.1:8941）→ node src/mock_shots.mjs
import { chromium } from "/Users/baoxiehao/Workspace/Creation/cat-chores/node_modules/playwright/index.mjs";
import fs from "node:fs";

const OUT = "/tmp/mock_shots";
fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (detail ? " · " + detail : "")); }
};

const browser = await chromium.launch({ headless: true });
try {
  // —— 数学页全链 ——
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto("http://127.0.0.1:8941/小学数学大冒险.html", { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    // 1. 家长面板入口开试玩（写 sessionStorage + reload）
    await page.evaluate(() => document.getElementById("mockBtn").click());
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    ok("01 横幅常驻", await page.evaluate(() => !!document.getElementById("mockBar")));
    ok("01 真实档未被创建", await page.evaluate(() => localStorage.getItem("aitutor_v2") === null));

    // 2. 塞 3 道错题（mockSheet 直调 → mkSeed）
    await page.evaluate(() => mockSheet(""));
    await page.evaluate(() => document.getElementById("mkSeed").click());
    await page.waitForTimeout(400);
    const mock = await page.evaluate(() => JSON.parse(localStorage.getItem("aitutor_v2_mock")));
    const seedN = mock.books.g2.weak.length;
    ok(`02 试玩档塞错题 ${seedN} 条`, seedN === 3);
    ok("02 真实档仍未被写", await page.evaluate(() => localStorage.getItem("aitutor_v2") === null));
    await page.screenshot({ path: `${OUT}/01-seed.png` });

    // 3. 未到期：按钮灰色睡觉
    let label = await page.evaluate(() => document.getElementById("goReviewMap").textContent);
    ok("03 未到期=睡觉中", label.includes("睡觉中"), label);

    // 4. 快进 1 天 → 到期橙
    await page.evaluate(() => document.getElementById("mkFF1").click());
    await page.waitForTimeout(400);
    label = await page.evaluate(() => document.getElementById("goReviewMap").textContent);
    ok("04 快进后=今天该复习 3 道", label.includes("今天该复习 3 道"), label);
    await page.screenshot({ path: `${OUT}/02-due.png`, fullPage: true });

    // 5. 复习链路照常走（造的题是真实题面）
    await page.evaluate(() => document.getElementById("goReviewMap").click());
    await page.waitForTimeout(600);
    const head = await page.evaluate(() => document.querySelector(".quizhead .prog").textContent);
    ok("05 复习会话可进", head.includes("复习 1 / 3"), head);
    await page.screenshot({ path: `${OUT}/03-review.png` });

    // 6. 清空试玩档
    await page.evaluate(() => document.getElementById("backBtn").click()); // 回地图（会话中途 back 引擎已有处理）
    await page.waitForTimeout(300);
    await page.evaluate(() => mockSheet(""));
    await page.evaluate(() => document.getElementById("mkReset").click());
    await page.waitForTimeout(300);
    const resetN = await page.evaluate(() => JSON.parse(localStorage.getItem("aitutor_v2_mock")).books.g2.weak.length);
    ok("06 清空后错题 0 条", resetN === 0, String(resetN));

    // 7. 退回真实进度：横幅消失、真实档仍从未被写（全程隔离的核心断言）
    await page.evaluate(() => document.getElementById("mkExit").click());
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    ok("07 退回后横幅消失", await page.evaluate(() => !document.getElementById("mockBar")));
    ok("07 真实档全程零写入", await page.evaluate(() => localStorage.getItem("aitutor_v2") === null));
    ok("07 试玩档仍在（未激活）", await page.evaluate(() => localStorage.getItem("aitutor_v2_mock") !== null));
    await ctx.close();
  }

  // —— 英语页抽查（组装层同一下发：入口在 + 造题用 yy1 键）——
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto("http://127.0.0.1:8941/英语大冒险.html", { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    ok("08 英语入口按钮在", await page.evaluate(() => !!document.getElementById("mockBtn")));
    await page.evaluate(() => document.getElementById("mockBtn").click());
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    await page.evaluate(() => mockSheet(""));
    await page.evaluate(() => document.getElementById("mkSeed").click());
    await page.waitForTimeout(400);
    const k0 = await page.evaluate(() => (JSON.parse(localStorage.getItem("yy_v1_mock")).books.yy1.weak[0] || {}).k || "");
    ok("08 英语造题键前缀 yy1", k0.startsWith("yy1."), k0);
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`结果：${pass} 过 / ${fail} 挂 → ` + OUT);
process.exit(fail ? 1 : 0);
