# 学习大冒险 School Adventure

> 数学语文英语三科闯关：答错不公布答案，先提示孩子再想一次

给 6-12 岁小学生的三学科闯关游戏：**数学 81 关、语文 119 关、英语 108 关**，每关先「学一学」再「考一考」，答对拿星星、集星开新路。答错时游戏不公布答案——先给一条提示让孩子再想一次，两次都错才讲解并入错题本；错题按到期日回来赴约（明天→隔 3 天），隔天连赢两次才毕业划掉。题目由生成器现场出，背不住答案；跳级挑战答错即止，会就是会。

在线玩：[onemac.fun/study/school-adventure/](https://onemac.fun/study/school-adventure/) ｜ 档案页：[onemac.fun/works/school-adventure/](https://onemac.fun/works/school-adventure/) ｜ 作者：[Jerry 的一人公司](https://jerrybob.com)

![数学大冒险 · 二年级乘法闯关答题](docs/screenshots/play.jpg)

<details>
<summary>查看学科选择页</summary>

![学习大冒险首页，星星牧场和学科入口](docs/screenshots/home.jpg)

</details>

School Adventure is a free browser quiz-adventure game for ages 6–12: 81 math levels, 119 Chinese (literacy) levels and 108 English levels, each pairing a "learn" card with a "quiz" round. Wrong answers never reveal the answer — the game drops a hint and lets the child try again; only after a second miss does the explanation appear, and the question enters a spaced-repetition notebook and comes back on a schedule (next day, then 3 days later), leaving only after wins on two different days. Questions are generated on the fly, so they cannot be memorized. No signup, progress saved locally.

## 玩法与机制

- **三张冒险地图**：门厅三张卡片分别进入数学、语文、英语地图，按教材年级铺开关卡。
- **先学后考**：每关先给「学一学」讲解卡（数学含结构化竖式与 fig 图示，语文含字形/拼音/诗意，英语含词条与情景对话），再进「考一考」。
- **错题不公布答案**：答错先给提示再想一次；两次都错才讲解并入错题本；错题按到期日回来赴约，隔天连赢两次毕业划掉，复习一次最多带 8 道。
- **生成器出题**：计算类、句型类题目全部参数化现场生成，同一关每次做都不一样；概念说理/图形观察题用静态题库。
- **语音读题**：`speechSynthesis` 逐题朗读（中文 zh-CN、英文听音题 en-US），一年级自动读、口语化符号读法；全站音效走 WebAudio 采样。
- **进度本地保存**：按学科存 `localStorage`，无需注册；家长面板带掌握度热力图（星级底色 + 错次红点）与薄弱知识点聚合（按主题路线归并错题）。

## 运行

纯静态 HTML，无构建依赖，本地起一个静态伺服即可（`localStorage` 在 `http://` 同源下体验最佳）：

```bash
python3 -m http.server 8930
# 打开 http://localhost:8930/
```

## 项目结构

```
index.html            门厅（三学科入口 + 总星星胶囊）
小学数学大冒险.html    数学 81 关（一~六年级 + boss，手写单文件）
小学语文大冒险.html    语文 119 关（一~六年级 + boss）
英语大冒险.html        英语 108 关（人教新起点 1-6 年级 + boss）
src/                  语文/英语的组装与验证脚本
  yw_data.js / yw_build.py   语文题库与组装
  yy_data.js / yy_build.py   英语题库与组装（双语语音链）
  *_assert.js                结构互引 + 生成器抽样校验
  *_probe.html               ?m= 切册探针
  *_shots.sh                 四态截图
PROJECT_BACKGROUND.md  项目缘起与设计原则
PROJECT_STATUS.md      开发状态档案（分批功能记录）
ai-tutor-二年级试用/    二年级试用记录与产出
```

## 开发档案

- [答错不公布答案——给女儿立的三条做题规矩](https://jerrybob.com/blog/school-adventure/)：设计原则的来龙去脉。
- `PROJECT_STATUS.md`：每批功能的实装记录——生成器化、语音链、错题本机制、家长面板热力图等。
