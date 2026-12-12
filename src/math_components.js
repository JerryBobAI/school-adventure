"use strict";
/* ============================================================
   数学大冒险 · 教学卡交互配置（复用 kx_components.js 的 KXC 核心）
   数学版数据层内嵌 HTML（无组装流程），注入段 = kx_components 全文 + 本文件
   点位：数位拆解分类 / 运算顺序排卡 / 余数进一去尾分类
   ============================================================ */
Object.assign(KXC, {
  sort: {
    m_order: {
      slotN: 3,
      items: [
        { id: 1, icon: "👀", label: "看：4 + 3×2" },
        { id: 2, icon: "✖️", label: "先算 3×2 = 6" },
        { id: 3, icon: "➕", label: "再算 4 + 6 = 10" },
      ],
      done: "先乘除、后加减——括号里的更优先 🎉",
    },
  },
  pick: {
    m_place: {
      buckets: [{ icon: "🏛️", name: "千位" }, { icon: "💯", name: "百位" }, { icon: "🔟", name: "十位" }, { icon: "1️⃣", name: "个位" }],
      cards: [
        { id: 1, icon: "3️⃣", label: "", to: 0 },
        { id: 2, icon: "0️⃣", label: "", to: 1 },
        { id: 3, icon: "5️⃣", label: "", to: 2 },
        { id: 4, icon: "0️⃣", label: "", to: 3 },
      ],
      done: "3050：百位和个位都是 0——读数时零要读出来 🎉",
    },
    m_round: {
      buckets: [{ icon: "➕", name: "进一" }, { icon: "✂️", name: "去尾" }],
      cards: [
        { id: 1, icon: "🚣", label: "31÷4＝7……3 租船", to: 0 },
        { id: 2, icon: "🍬", label: "50÷6＝8……2 装袋", to: 1 },
      ],
      done: "人不能丢下要进一，不够装一袋就去尾 🎉",
    },
  },
});
