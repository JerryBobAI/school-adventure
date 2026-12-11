#!/usr/bin/env bash
# 英语大冒险 截图验证——注入动画归零样式拍终态
set -euo pipefail
HTML="$(cd "$(dirname "$0")/.." && pwd)/英语大冒险.html"
TMP="${TMPDIR:-/tmp}"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
KILLANIM='try{const d=f.contentDocument,s=d.createElement("style");s.textContent="*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}";d.head.appendChild(s)}catch(e){document.title="ERR:"+e.message}'
SHOT() { "$CH" --headless --disable-gpu --allow-file-access-from-files \
  --screenshot="$2" --window-size="$3" --virtual-time-budget=3000 "$1" 2>/dev/null; }
WRAP() { # $1=outfile $2=js $3=iframe width
  printf '<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe id="f" src="file://%s" style="%s;height:100vh;border:0"></iframe>\n<script>document.getElementById("f").addEventListener("load",()=>{setTimeout(()=>{%s;try{%s}catch(e){document.title="ERR:"+e.message}},250)})</script></body>' "$HTML" "$3" "$KILLANIM" "$2" > "$1"; }

# 1. 宽屏首页
WRAP "$TMP/yy_home_wrap.html" '' 'width:1100px'
SHOT "file://$TMP/yy_home_wrap.html" "$TMP/yy_wide.png" 1100,900
# 2. 窄屏（iframe 包 390px 手机宽）
WRAP "$TMP/yy_narrow_wrap.html" '' 'width:390px'
SHOT "file://$TMP/yy_narrow_wrap.html" "$TMP/yy_narrow.png" 500,860
# 3. 讲解卡（问候车站）+ 4. 答题态（文具词汇题）
WRAP "$TMP/yy_lesson_wrap.html" 'f.contentWindow.openLevel("yy1.hello1")' 'width:800px'
SHOT "file://$TMP/yy_lesson_wrap.html" "$TMP/yy_lesson.png" 900,900
WRAP "$TMP/yy_quiz_wrap.html" 'f.contentWindow.openLevel("yy1.sch1");setTimeout(()=>{f.contentWindow.document.getElementById("goQuiz").click()},250)' 'width:800px'
SHOT "file://$TMP/yy_quiz_wrap.html" "$TMP/yy_quiz.png" 900,900
echo "✓ 截图: $TMP/yy_wide.png $TMP/yy_narrow.png $TMP/yy_lesson.png $TMP/yy_quiz.png"
