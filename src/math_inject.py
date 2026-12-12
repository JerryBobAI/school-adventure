#!/usr/bin/env python3
# 数学版组件注入：骨架 HTML 尾部插 kx_components + math_components（幂等——重跑替换旧注入段）
# 锚点用引擎尾部（renderTabs 尾调 + </script>），绝不碰前部数据段：
# 2026-12-12 实锤——"use strict" 锚会误中数学版数据段开头，非贪婪匹配吞掉整个引擎+数据层
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
kx = (root / "src" / "kx_components.js").read_text()
mc = (root / "src" / "math_components.js").read_text()
html_p = root / "小学数学大冒险.html"
s = html_p.read_text()

tail = "renderTabs(); renderTrailsBox();\n</script>"
assert s.count(tail) == 1, f"尾部锚点 {s.count(tail)} 处，应为 1"
idx = s.index(tail)
s = s[:idx + len(tail)] + "\n<script>\n" + kx + "\n" + mc + "\n</script>\n</body>\n</html>\n"
html_p.write_text(s)
print(f"注入完成 → {html_p.name} {len(s.encode('utf8'))}B")
