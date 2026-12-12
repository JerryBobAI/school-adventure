"use strict";
/* ============================================================
   语文大冒险 · 教学卡交互配置（复用 kx_components.js 的 KXC 核心）
   只含语文版注册表，页面组装顺序：yw_data + engine + kx_components + 本文件
   点位：多音字翻卡 / 青字家族分类 / 偏旁密码分类
   ============================================================ */
Object.assign(KXC, {
  flip: {
    yw_poly: {
      cards: [
        { icon: "📏", name: "长", back: "📏 <b>cháng</b> 长短、长江<br>🧒 <b>zhǎng</b> 长大、长高" },
        { icon: "😄", name: "乐", back: "😄 <b>lè</b> 快乐、乐趣<br>🎵 <b>yuè</b> 音乐、乐器" },
        { icon: "🐦", name: "只", back: "🐦 <b>zhī</b> 一只鸟、一只猫<br>💡 <b>zhǐ</b> 只有、只是" },
      ],
      foot: "词语变了，读音跟着变——先读词，再定音",
      hint: "👆 点卡片翻面——一字两读，放进词语里记",
    },
  },
  pick: {
    yw_qing: {
      buckets: [{ icon: "💧", name: "氵" }, { icon: "🗣️", name: "讠" }, { icon: "☀️", name: "日" }, { icon: "❤️", name: "忄" }, { icon: "👁️", name: "目" }],
      cards: [
        { id: 1, icon: "🚰", label: "清", to: 0 },
        { id: 2, icon: "🙏", label: "请", to: 1 },
        { id: 3, icon: "🌤️", label: "晴", to: 2 },
        { id: 4, icon: "💓", label: "情", to: 3 },
        { id: 5, icon: "👀", label: "睛", to: 4 },
      ],
      done: "声旁表音、偏旁表义——青字家族五兄弟 🎉",
    },
    yw_radical: {
      buckets: [{ icon: "⚙️", name: "钅" }, { icon: "🍚", name: "饣" }, { icon: "👗", name: "衤" }, { icon: "🕳️", name: "穴" }],
      cards: [
        { id: 1, icon: "🔔", label: "铜", to: 0 },
        { id: 2, icon: "🍜", label: "饭", to: 1 },
        { id: 3, icon: "🧣", label: "裙", to: 2 },
        { id: 4, icon: "🏠", label: "窝", to: 3 },
      ],
      done: "偏旁是意思的密码——看帽子，猜意思 🎉",
    },
  },
});
