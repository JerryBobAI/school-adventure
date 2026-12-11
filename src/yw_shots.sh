#!/usr/bin/env bash
# 语文 1-6 年级扩册截图验证（HTTP 预览 + localStorage 探针跳转）
# wrapper 必须走 HTTP 同源：file:// 外层访问 http iframe 会跨域被拦（openLevel 调不到）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="${TMPDIR:-/tmp}"
WRAP_DIR="$ROOT/src/.shots"
mkdir -p "$WRAP_DIR"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BASE="http://localhost:8642"
KILLANIM='try{const d=f.contentDocument,s=d.createElement("style");s.textContent="*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}";d.head.appendChild(s)}catch(e){document.title="ERR:"+e.message}'
SHOT() { "$CH" --headless --disable-gpu \
  --screenshot="$2" --window-size="$3" --virtual-time-budget=4000 "$1" 2>/dev/null; }
WRAP() { # $1=name $2=src $3=style $4=js —— wrapper 落服务根内，HTTP 同源打开；title 供 SHOTO 探测 ERR
  printf '<!doctype html><meta charset="utf-8"><title>OK</title><body style="margin:0"><iframe id="f" src="%s" style="%s;height:100vh;border:0"></iframe>\n<script>document.getElementById("f").addEventListener("load",()=>{setTimeout(()=>{%s;try{%s}catch(e){document.title="ERR:"+e.message}},250)})</script></body>' "$BASE/$2" "$3" "$KILLANIM" "$4" > "$WRAP_DIR/$1"; }
SHOTO() { # 抓 wrapper 的 title（同样 HTTP 打开），ERR 时显式失败（截图可能只是地图假象）
  local dom; dom=$("$CH" --headless --disable-gpu --dump-dom --virtual-time-budget=4000 "$BASE/src/.shots/$1" 2>/dev/null | grep -o '<title>[^<]*</title>' | head -1)
  case "$dom" in *ERR:*) echo "WRAPPER_ERR $1 -> $dom"; exit 1;; esac; }

# 1. yw3 地图（宽屏多列，探针已切 lastBook=yw3）
WRAP yw_w3.html "src/yw_probe.html?m=yw3" 'width:1237px' ''
SHOTO yw_w3.html
SHOT "$BASE/src/.shots/yw_w3.html" "$TMP/yw_map3.png" 1237,950

# 2. yw5 修辞讲解卡（同源 iframe 上执行 openLevel）
WRAP yw_l5.html "小学语文大冒险.html" 'width:800px' 'f.contentWindow.openLevel("yw5.xc1")'
SHOTO yw_l5.html
SHOT "$BASE/src/.shots/yw_l5.html" "$TMP/yw_lesson5.png" 900,1000

# 3. 旧一年级语文存档注入（白屏回归防线：v2ret 补全 6 册）
WRAP yw_old.html "src/yw_probe.html?m=old" 'width:1237px' ''
SHOTO yw_old.html
SHOT "$BASE/src/.shots/yw_old.html" "$TMP/yw_old.png" 1237,950

# 4. yw6 文言讲解卡
WRAP yw_l6.html "小学语文大冒险.html" 'width:800px' 'f.contentWindow.openLevel("yw6.wy1")'
SHOTO yw_l6.html
SHOT "$BASE/src/.shots/yw_l6.html" "$TMP/yw_lesson6.png" 900,1000

echo "done: $TMP/yw_map3.png $TMP/yw_lesson5.png $TMP/yw_old.png $TMP/yw_lesson6.png"
