"""Praise Library logo, icon and sharing-image files for the site (public/brand/).

The drawing code is copied from the brand kit of 5 Nov 2026 (chat "Brand kit download"), so these match the kit.
The outputs are committed; run this again only if the logo changes.
  pip install fonttools brotli uharfbuzz pillow   (and rsvg-convert)
  npm i --no-save @fontsource/cormorant-garamond @fontsource/inter
  python3 scripts/make-brand.py <folder holding node_modules/@fontsource>

Rules from the brand guide: full colour on light backgrounds, reversed (Paper spines) on Navy, Ink or dark pages;
drop the tagline below 120 px wide; no effects, outlines or recoloured spines.
"""
import os, subprocess, sys, tempfile
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import uharfbuzz as hb
from PIL import Image

FONTS = os.path.join(sys.argv[1], "node_modules/@fontsource")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/brand"); os.makedirs(OUT, exist_ok=True)
TMP = tempfile.mkdtemp()
NAVY, GOLD, PAPER, INK, INK3, ONDARK = "#1f2a54", "#c99a37", "#faf6ee", "#1a1d29", "#6b6f82", "#c4baa0"

def ttf(path, name):
    f = TTFont(os.path.join(FONTS, path)); f.flavor = None; p = os.path.join(TMP, name); f.save(p); return p
CG600 = ttf("cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2", "cg.ttf")
INTER400 = ttf("inter/files/inter-latin-400-normal.woff2", "inter.ttf")

# ---------- text -> outlined SVG path (shaped with HarfBuzz) ----------
def text_path(fontfile, text, size, x, y, tracking=0.0):
    blob = hb.Blob.from_file_path(fontfile)
    face = hb.Face(blob); font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    tt = TTFont(fontfile); gs = tt.getGlyphSet(); order = tt.getGlyphOrder()
    upem = tt["head"].unitsPerEm; k = size / upem
    pen = SVGPathPen(gs)
    cx = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        tp = TransformPen(pen, (k, 0, 0, -k, x + (cx + pos.x_offset) * k, y - pos.y_offset * k))
        gs[name].draw(tp)
        cx += pos.x_advance + tracking / k
    width = cx * k - tracking
    return pen.getCommands(), width

def cap_height(fontfile, size):
    tt = TTFont(fontfile)
    return tt["OS/2"].sCapHeight * size / tt["head"].unitsPerEm

# ---------- the mark (verbatim geometry from live brand-mark) ----------
def mark(spine, accent, tx=0, ty=0, s=1.0):
    return f'''<g transform="translate({tx} {ty}) scale({s})">
  <rect x="4" y="56" width="56" height="3.5" rx="1.75" fill="{spine}"/>
  <rect x="6" y="34" width="8" height="22" rx="2" fill="{spine}"/>
  <rect x="16" y="28" width="9" height="28" rx="2" fill="{spine}"/>
  <rect x="27" y="24" width="9" height="32" rx="2" fill="{accent}"/>
  <g transform="rotate(16 38 56)"><rect x="38" y="33" width="8" height="23" rx="2" fill="{spine}"/></g>
  <ellipse cx="41" cy="20" rx="3.6" ry="2.7" transform="rotate(-20 41 20)" fill="{accent}"/>
  <rect x="43.6" y="6" width="1.8" height="14" fill="{accent}"/>
  <ellipse cx="53" cy="15" rx="3.6" ry="2.7" transform="rotate(-20 53 15)" fill="{accent}"/>
  <rect x="55.6" y="1.5" width="1.8" height="13.5" fill="{accent}"/>
  <path d="M43.6 5 L57.4 1 V4.6 L43.6 8.6 Z" fill="{accent}"/>
</g>'''

def svg(w, h, body, bg=None, title="Praise Library"):
    rect = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.2f}" height="{h:.2f}">'
            f'<title>{title}</title>{rect}{body}</svg>\n')

# Lockups. Live header: mark 36px, wordmark Cormorant Garamond 600 20px (lh 1), tagline Inter 10.5px
# tracking 0.4px, 3px between lines. Scaled x(64/36) so the mark is 64 units tall.
K = 64 / 36
WM_SIZE, TG_SIZE, TG_TRACK, GAP_MARK = 20 * K, 10.5 * K, 0.4 * K, 12 * K

def horizontal(spine, accent, word, tag):
    wm_cap = cap_height(CG600, WM_SIZE)
    tg_cap = cap_height(INTER400, TG_SIZE)
    block = wm_cap + 3 * K + (TG_SIZE * 1.4 - (TG_SIZE * 1.4 - tg_cap) / 2) + 2
    # vertically centre the text block on the mark's visible height (y 1 .. 59.5)
    top = (1 + 59.5) / 2 - (wm_cap + 6 * K + tg_cap) / 2
    x0 = 64 + GAP_MARK
    d1, w1 = text_path(CG600, "Praise Library", WM_SIZE, x0, top + wm_cap)
    d2, w2 = text_path(INTER400, "Christadelphian Song Resources", TG_SIZE, x0 + 0.5, top + wm_cap + 6 * K + tg_cap, TG_TRACK)
    W = x0 + max(w1, w2) + 2
    body = mark(spine, accent) + f'<path d="{d1}" fill="{word}"/><path d="{d2}" fill="{tag}"/>'
    return svg(W, 64, body), W

def horizontal_notag(spine, accent, word):
    wm_cap = cap_height(CG600, WM_SIZE * 1.25)
    x0 = 64 + GAP_MARK
    d1, w1 = text_path(CG600, "Praise Library", WM_SIZE * 1.25, x0, (1 + 59.5) / 2 + wm_cap / 2)
    return svg(x0 + w1 + 2, 64, mark(spine, accent) + f'<path d="{d1}" fill="{word}"/>')

def stacked(spine, accent, word, tag):
    size_w, size_t = 44, 15.5
    cw = cap_height(CG600, size_w); ct = cap_height(INTER400, size_t)
    _, w1 = text_path(CG600, "Praise Library", size_w, 0, 0)
    _, w2 = text_path(INTER400, "Christadelphian Song Resources", size_t, 0, 0, 0.6)
    W = max(w1, w2, 120) + 8
    mk = 120
    my = 0
    y1 = mk + 26 + cw
    y2 = y1 + 16 + ct
    d1, _ = text_path(CG600, "Praise Library", size_w, (W - w1) / 2, y1)
    d2, _ = text_path(INTER400, "Christadelphian Song Resources", size_t, (W - w2) / 2, y2, 0.6)
    body = mark(spine, accent, (W - mk) / 2, my, mk / 64) + f'<path d="{d1}" fill="{word}"/><path d="{d2}" fill="{tag}"/>'
    return svg(W, y2 + 6, body)

def icon(bg, spine, accent, radius, pad, size=512):
    s = (size - 2 * pad) / 64
    body = f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>' + mark(spine, accent, pad, pad - 0.75 * s, s)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">{body}</svg>\n'

def save(name, text):
    p = os.path.join(OUT, name); open(p, "w").write(text); return p
def png(svg_path, name, w, h=None):
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h or w), "-o", os.path.join(OUT, name), svg_path], check=True)

save("mark.svg", svg(64, 64, mark(NAVY, GOLD)))
save("mark-reversed.svg", svg(64, 64, mark(PAPER, GOLD)))
save("lockup-horizontal.svg", horizontal(NAVY, GOLD, INK, INK3)[0])
save("lockup-horizontal-reversed.svg", horizontal(PAPER, GOLD, PAPER, ONDARK)[0])
stack = stacked(NAVY, GOLD, INK, INK3)
save("lockup-stacked.svg", stack)
save("lockup-stacked-reversed.svg", stacked(PAPER, GOLD, PAPER, ONDARK))

# Browser tab and home-screen icons (kit sizes). iPhones round the corners themselves, so that one is square.
fav = save("favicon.svg", icon(PAPER, NAVY, GOLD, 96, 28))
png(fav, "favicon-32.png", 32); png(fav, "favicon-64.png", 64)
Image.open(os.path.join(OUT, "favicon-64.png")).save(os.path.join(OUT, "../favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
os.remove(os.path.join(OUT, "favicon-64.png"))
def tmp(name, text): p = os.path.join(TMP, name); open(p, "w").write(text); return p
png(tmp("apple.svg", icon(PAPER, NAVY, GOLD, 0, 72)), "apple-touch-icon.png", 180)
app = tmp("app.svg", icon(PAPER, NAVY, GOLD, 112, 72)); png(app, "icon-192.png", 192); png(app, "icon-512.png", 512)
png(tmp("mask.svg", icon(PAPER, NAVY, GOLD, 0, 112)), "icon-maskable-512.png", 512)

# Link-preview image, 1200 x 630 (the version Josh approved on 5 Nov 2026: stacked logo, gold bar above, navy below).
import re
lw, lh = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', stack).groups())
inner = re.sub(r"</?svg[^>]*>|<title>.*?</title>", "", stack)
W, H, th = 1200, 630, 440; s = th / lh
png(tmp("og.svg", f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<rect width="{W}" height="{H}" fill="#fbf8f1"/><rect width="{W}" height="10" fill="{GOLD}"/><rect y="{H-10}" width="{W}" height="10" fill="{NAVY}"/>
<g transform="translate({(W - lw * s) / 2:.2f} {(H - th) / 2:.2f}) scale({s:.4f})">{inner}</g></svg>'''), "share.png", W, H)
print("stacked", lw, lh)
