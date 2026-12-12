"use strict";
/* ============================================================
   英语大冒险 · 教学卡交互配置（复用 kx_components.js 的 KXC 核心）
   只含英语版注册表，页面组装顺序：yy_data + engine + kx_components + 本文件
   点位：单词翻卡三组（文具 / 身体 / 动物）——正面看图读词，翻面见中文
   flip 配 speak: true：翻面后再点卡片 = 朗读 say 字段（单词 + 例句纯英文，en-US 慢速）
   注意：say 里不能混中文——speak() 检测到汉字会切 zh-CN 声音，中文腔读英文听不清
   ============================================================ */
Object.assign(KXC, {
  flip: {
    yy_school: {
      speak: true,
      cards: [
        { icon: "✏️", name: "pencil", say: "Pencil. I have a pencil.", back: "<b>pencil</b> 铅笔<br>/ˈpensl/<br>✏️ I have a pencil." },
        { icon: "📏", name: "ruler", say: "Ruler. This is my ruler.", back: "<b>ruler</b> 尺子<br>/ˈruːlə/<br>📏 This is my ruler." },
        { icon: "📖", name: "book", say: "Book. Open your book.", back: "<b>book</b> 书<br>/bʊk/<br>📖 Open your book." },
        { icon: "🎒", name: "schoolbag", say: "Schoolbag. Look at my schoolbag.", back: "<b>schoolbag</b> 书包<br>/ˈskuːlbæɡ/<br>🎒 Look at my schoolbag." },
      ],
      foot: "指着实物念名字——见一次，念一次",
      hint: "👆 点卡片翻面——再点一下卡片，听单词和例句",
    },
    yy_face: {
      speak: true,
      cards: [
        { icon: "👁️", name: "eye", say: "Eye. Close your eyes.", back: "<b>eye</b> 眼睛<br>/aɪ/<br>👁️ Close your eyes." },
        { icon: "👂", name: "ear", say: "Ear. Touch your ear.", back: "<b>ear</b> 耳朵<br>/ɪə/<br>👂 Touch your ear." },
        { icon: "👃", name: "nose", say: "Nose. Touch your nose.", back: "<b>nose</b> 鼻子<br>/nəʊz/<br>👃 Touch your nose." },
        { icon: "👄", name: "mouth", say: "Mouth. Open your mouth.", back: "<b>mouth</b> 嘴巴<br>/maʊθ/<br>👄 Open your mouth." },
      ],
      foot: "照镜子指一指——念一个，摸一个",
      hint: "👆 翻面学单词——再点一下卡片听发音，跟着念",
    },
    yy_animal: {
      speak: true,
      cards: [
        { icon: "🐱", name: "cat", say: "Cat. Act like a cat.", back: "<b>cat</b> 小猫<br>/kæt/<br>🎭 Act like a cat." },
        { icon: "🐶", name: "dog", say: "Dog. Act like a dog.", back: "<b>dog</b> 小狗<br>/dɒɡ/<br>🎭 Act like a dog." },
        { icon: "🐦", name: "bird", say: "Bird. Act like a bird.", back: "<b>bird</b> 小鸟<br>/bɜːd/<br>🎭 Act like a bird." },
        { icon: "🐵", name: "monkey", say: "Monkey. Act like a monkey.", back: "<b>monkey</b> 猴子<br>/ˈmʌŋki/<br>🎭 Act like a monkey." },
      ],
      foot: "演过的动物忘不掉——身体是最好的记忆卡",
      hint: "👆 翻面学单词——再点一下卡片听发音，学它演",
    },
  },
  tint: {
    yy_colour: {
      hint: "👆 点色球听发音——点单词也行，点谁读谁",
      items: W_COLOUR.map(([en, cn, dot]) => ({ en, cn, dot })),
    },
  },
});
