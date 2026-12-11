#!/usr/bin/env bash
# 小学语文大冒险 截图验证——注入动画归零样式拍终态
set -euo pipefail
HTML="$(cd "$(dirname "$0")/.." && pwd)/小学语文大冒险.html"
TMP="${TMPDIR:-/tmp}"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
KILLANIM='try{const d=f.contentDocument,s=d.createElement("style");s.textContent="*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}";d.head.appendChild(s)}catch(e){document.title="ERR:"+e.message}'
SHOT() { "$CH" --headless --disable-gpu --allow-file-access-from-files \
  --screenshot="$2" --window-size="$3" --virtual-time-budget=3000 "$1" 2>/dev/null; }
WRAP() { # $1=outfile $2=js
  printf '<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe id="f" src="file://%s" style="%s;height:100vh;border:0"></iframe>\n<script>document.getElementById("f").addEventListener("load",()=>{setTimeout(()=>{%s;try{%s}catch(e){document.title="ERR:"+e.message}},250)})</script></body>' "$HTML" "$3" "$KILLANIM" "$2" > "$1"; }

# 1. 宽屏首页
WRAP "$TMP/yw_home_wrap.html" '' 'width:1100px'
SHOT "file://$TMP/yw_home_wrap.html" "$TMP/yw_wide.png" 1100,900
# 2. 窄屏（iframe 包 390px 手机宽）
WRAP "$TMP/yw_narrow_wrap.html" '' 'width:390px'
SHOT "file://$TMP/yw_narrow_wrap.html" "$TMP/yw_narrow.png" 500,860
# 3. 讲解卡（单韵母，fig 图示）+ 4. 答题态
WRAP "$TMP/yw_lesson_wrap.html" 'f.contentWindow.openLevel("yw1.ym1")' 'width:800px'
SHOT "file://$TMP/yw_lesson_wrap.html" "$TMP/yw_lesson.png" 900,900
WRAP "$TMP/yw_quiz_wrap.html" 'f.contentWindow.openLevel("yw1.tn1");setTimeout(()=>{f.contentWindow.document.getElementById("goQuiz").click()},250)' 'width:800px'
SHOT "file://$TMP/yw_quiz_wrap.html" "$TMP/yw_quiz.png" 900,900
echo "✓ 截图: $TMP/yw_wide.png $TMP/yw_narrow.png $TMP/yw_lesson.png $TMP/yw_quiz.png"
