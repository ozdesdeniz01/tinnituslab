"""Takvim duyurusunun kapak ve paylaşım görselini üretir (1200x630).
Kullanım: python3 scripts/takvim-kapagi.py  →  public/gorseller/takvim-2027.jpg
Playwright (Python) gerekir. Yıl ve etkinlikler aşağıdaki listeden okunur."""
import math, datetime, pathlib
from playwright.sync_api import sync_playwright

KOK = pathlib.Path(__file__).resolve().parent.parent
YIL = 2027
# (başlangıç, bitiş, tür, etiket)
ETKINLIKLER = [
    ((2, 1), (2, 7), 'farkindalik', '1–7 Şub'),
    ((2, 2), (2, 2), 'kongre', '2 Şub'),
    ((3, 3), (3, 3), 'farkindalik', '3 Mar'),
    ((4, 28), (4, 28), 'farkindalik', '28 Nis'),
    ((6, 30), (7, 2), 'kongre', '30 Haz'),
    ((7, 9), (7, 9), 'farkindalik', '9 Tem'),
]
AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
RENK = {'farkindalik': '#f2994a', 'kongre': '#b9aef5'}
G, KENAR, TABAN = 1200, 70, 430

ilk = datetime.date(YIL, 1, 1).toordinal()
son = datetime.date(YIL + 1, 1, 1).toordinal()
x = lambda no: KENAR + (no - ilk) / (son - ilk) * (G - 2 * KENAR)
gun = lambda ag: datetime.date(YIL, ag[0], ag[1]).toordinal()

noktalar = []
for bas, bit, tur, etiket in ETKINLIKLER:
    x1, x2 = x(gun(bas)), x(gun(bit))
    noktalar.append({'x': (x1 + x2) / 2, 'yari': 15 + (x2 - x1) / 2, 'tur': tur, 'etiket': etiket})
ARA = 78
for i, n in enumerate(noktalar):
    n['ex'] = n['x'] if i == 0 else max(n['x'], noktalar[i - 1]['ex'] + ARA)

def genlik(px):
    return min(5 + sum(62 * math.exp(-((px - n['x']) / n['yari']) ** 2) for n in noktalar), 84)

N = 560
cizgi = ' '.join(
    f"{KENAR + i / (N - 1) * (G - 2 * KENAR):.1f},{TABAN + math.sin(i * 0.62) * genlik(KENAR + i / (N - 1) * (G - 2 * KENAR)) * (0.72 + 0.28 * math.sin(i * 0.137 + 1.3)):.1f}"
    for i in range(N)
)
ay_cizim = ''
for i in range(12):
    a = x(datetime.date(YIL, i + 1, 1).toordinal())
    b = x(datetime.date(YIL + (i == 11), (i + 1) % 12 + 1, 1).toordinal())
    ay_cizim += f'<line x1="{a:.1f}" x2="{a:.1f}" y1="345" y2="520" stroke="rgba(255,255,255,.13)"/>'
    ay_cizim += f'<text x="{(a + b) / 2:.1f}" y="560" text-anchor="middle" class="ay">{AYLAR[i]}</text>'
ay_cizim += f'<line x1="{G - KENAR}" x2="{G - KENAR}" y1="345" y2="520" stroke="rgba(255,255,255,.13)"/>'
isaret = ''
for n in noktalar:
    r = RENK[n['tur']]
    isaret += f'<line x1="{n["x"]:.1f}" y1="356" x2="{n["ex"]:.1f}" y2="326" stroke="{r}" stroke-width="1.6" opacity=".75"/>'
    isaret += f'<rect x="{n["ex"] - 36:.1f}" y="292" width="72" height="34" rx="17" fill="{r}"/>'
    isaret += f'<text x="{n["ex"]:.1f}" y="315" text-anchor="middle" class="etiket">{n["etiket"]}</text>'

fr = (KOK / 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2').as_uri()
fr2 = (KOK / 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2').as_uri()
pj = (KOK / 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-wght-normal.woff2').as_uri()
pj2 = (KOK / 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2').as_uri()
logo = (KOK / 'public/logo-acik.png').as_uri()

html = f"""<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:F;src:url({fr}) format('woff2');font-weight:100 900;unicode-range:U+0100-02AF,U+1E00-1EFF,U+20A0-20AB}}
@font-face{{font-family:F;src:url({fr2}) format('woff2');font-weight:100 900;unicode-range:U+0000-00FF,U+2013-2019}}
@font-face{{font-family:P;src:url({pj}) format('woff2');font-weight:200 800;unicode-range:U+0100-02AF,U+1E00-1EFF,U+20A0-20AB}}
@font-face{{font-family:P;src:url({pj2}) format('woff2');font-weight:200 800;unicode-range:U+0000-00FF,U+2013-2019}}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:630px;overflow:hidden;color:#fff;font-family:P,sans-serif;
background:radial-gradient(620px 330px at 98% 0%,rgba(214,86,155,.5),transparent 68%),radial-gradient(560px 300px at 0% 100%,rgba(242,153,74,.26),transparent 70%),linear-gradient(125deg,#171331 0%,#2a2160 52%,#43349f 100%)}}
.ust{{position:absolute;left:70px;right:70px;top:54px;display:flex;justify-content:space-between;align-items:flex-start}}
h1{{font-family:F,serif;font-weight:560;font-size:92px;line-height:1;letter-spacing:-.01em}}
h1 b{{font-weight:560;color:#ffd9b3}}
p{{margin-top:20px;font-size:27px;line-height:1.35;color:rgba(255,255,255,.84);max-width:720px}}
img{{height:58px;margin-top:10px}}
svg{{position:absolute;inset:0}}
.ay{{fill:rgba(255,255,255,.8);font:560 21px P,sans-serif}}
.etiket{{fill:#171331;font:750 17px P,sans-serif}}
</style>
<svg viewBox="0 0 1200 630" width="1200" height="630">
<defs><linearGradient id="c" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f6bedb"/><stop offset="1" stop-color="#f2994a"/></linearGradient></defs>
{ay_cizim}
<polyline points="{cizgi}" fill="none" stroke="url(#c)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
{isaret}
</svg>
<div class="ust"><div><h1><b>{YIL}</b> Takvimi</h1><p>Tinnitus, hiperakuzi ve mizofoni alanında farkındalık günleri ve bilimsel toplantılar</p></div><img src="{logo}" alt=""></div>
"""
gecici = KOK / 'scripts' / '.takvim-kapagi.html'
gecici.write_text(html, encoding='utf-8')
hedef = KOK / 'public/gorseller' / f'takvim-{YIL}.jpg'
with sync_playwright() as p:
    b = p.chromium.launch()
    s = b.new_page(viewport={'width': 1200, 'height': 630})
    s.goto(gecici.as_uri())
    s.evaluate('document.fonts.ready')
    s.wait_for_timeout(400)
    s.screenshot(path=str(hedef), type='jpeg', quality=90)
    b.close()
gecici.unlink()
print(hedef, hedef.stat().st_size)
