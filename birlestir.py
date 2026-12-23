"""index.html + css + js -> besiktas.html (tek dosya, çift tıkla açılır). Kullanım: python birlestir.py"""
import io, re
oku = lambda p: io.open(p, encoding="utf8").read()
h = oku("index.html")
duz = oku("css/duz.css")
h = re.sub(r'<noscript><link rel="stylesheet" href="css/duz.css">', lambda m: "<noscript><style>\n" + duz + "</style>", h)
h = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', lambda m: "<style>\n" + oku(m.group(1)) + "</style>", h)
def js(m):
    s = oku(m.group(1)).replace("</script", "<\\/script")
    if m.group(1) == "js/main.js":
        s = s.replace('const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/duz.css"; document.head.append(l);',
                      'const l = document.createElement("style"); l.textContent = document.querySelector("noscript").textContent.split("<style>")[1].split("</style>")[0]; document.head.append(l);')
    return "<script>\n" + s + "</script>"
h = re.sub(r'<script src="(js/[^"]+)"></script>', js, h)
assert 'href="css/' not in h and 'src="js/' not in h
io.open("besiktas.html", "w", encoding="utf8", newline="\n").write(h)
print("besiktas.html", len(h.encode()) // 1024, "KB")
