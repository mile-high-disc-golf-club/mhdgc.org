# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools", "brotli"]
# ///
"""Draws the Home page banner illustrations in app/banner-art as SVG, in the logo's
colors. Only First Tags so far: a wide version for desktop and a narrow one for
phones and tablets, both 3:1 and cropped to fit, so keep what matters in the middle.

It needs fonttools and brotli (to read the site's Outfit font from node_modules, for
the tag's text), and `bun install` run first:

    uv run scripts/draw-banner-art.py

or, without uv, with a virtual environment outside the repo:

    python3 -m venv /tmp/banner-art && /tmp/banner-art/bin/pip install fonttools brotli
    /tmp/banner-art/bin/python scripts/draw-banner-art.py

The stars and the mountains' jags come from a seeded random generator, so the art is
the same each run. Changing the order of drawing calls that use it moves them.
"""
import math
import random
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'app' / 'banner-art'
OUTFIT = ROOT / 'node_modules' / '@fontsource-variable' / 'outfit' / 'files' / 'outfit-latin-wght-normal.woff2'

# The year on First Tags' gold tag.
FIRST_TAGS_LABEL = 'MHDGC 2027'

NAVY_950 = '#1b1a45'
NAVY = '#24235a'
NAVY_800 = '#32317d'
PERI = '#8b94ba'
PERI_LIGHT = '#c5c9de'
SNOW = '#eef0f7'
WHITE = '#ffffff'
PINK = '#e11a53'
PINK_LIGHT = '#f49187'
GOLD = '#f0b429'
GOLD_DARK = '#dda015'


def f(n):
    return f'{n:.1f}'.rstrip('0').rstrip('.')


def text_path(text, cx, baseline, width, weight=700):
    """`text` in Outfit, the site's font, as one path `width` wide, centred on `cx`,
    since an SVG shown as an image can't load web fonts."""
    font = instantiateVariableFont(TTFont(OUTFIT), {'wght': weight})
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    names = [cmap[ord(c)] for c in text]
    scale = width / sum(glyphs[n].width for n in names)
    pen = SVGPathPen(glyphs, lambda v: f(round(v, 2)))
    x = cx - width / 2
    for n in names:
        glyphs[n].draw(TransformPen(pen, (scale, 0, 0, -scale, x, baseline)))
        x += glyphs[n].width * scale
    return pen.getCommands()


def svg(w, h, body, defs=''):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
        f'<defs>{defs}</defs>{body}</svg>\n'
    )


def lingrad(id_, stops, x2=0, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def radgrad(id_, color, opacity):
    return (
        f'<radialGradient id="{id_}"><stop offset="0" stop-color="{color}" stop-opacity="{opacity}"/>'
        f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'
    )


def rect(w, h, fill):
    return f'<rect width="{w}" height="{h}" fill="{fill}"/>'


def ridge(w, h, base, peaks, fill, rng, jag=6):
    """A mountain range: `peaks` are (x, height) points, joined with small jags."""
    pts = [(0, base)]
    pts += [(x, base - ph) for x, ph in peaks]
    pts.append((w, base))
    out = []
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        out.append((x1, y1))
        steps = max(1, int(abs(x2 - x1) / 24))
        for i in range(1, steps):
            t = i / steps
            out.append((x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + rng.uniform(-jag, jag)))
    out.append(pts[-1])
    d = 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in out) + f' L{w} {h} L0 {h} Z'
    return f'<path d="{d}" fill="{fill}"/>', pts, d


def snowcaps(pts, ridge_d, fill, id_, depth=0.28):
    """Caps on each peak taller than its neighbours, clipped to the ridge so they
    follow its jagged slopes. Each is a shape reaching above the peak, with a
    ragged snowline below it; the clip cuts its top to the mountain's outline."""
    out = []
    inner = pts[1:-1]
    for i, ((x0, y0), (x1, y1), (x2, y2)) in enumerate(zip(pts, pts[1:], pts[2:])):
        # Not the outermost peaks, whose slopes run off the edge.
        if i in (0, len(inner) - 1) or y1 >= y0 or y1 >= y2:
            continue
        dl, dr = (y0 - y1) * depth, (y2 - y1) * depth
        lx = x1 + (x0 - x1) * depth
        rx = x1 + (x2 - x1) * depth
        top = y1 - 40
        line = [
            (rx, y1 + dr),
            (x1 + (rx - x1) * 0.55, y1 + dr * 1.1),
            (x1 + (rx - x1) * 0.15, y1 + dr * 0.75),
            (x1 - (x1 - lx) * 0.2, y1 + dl * 1.05),
            (x1 - (x1 - lx) * 0.6, y1 + dl * 0.8),
            (lx, y1 + dl),
        ]
        d = f'M{f(lx)} {f(top)} L{f(rx)} {f(top)} ' + ' '.join(f'L{f(x)} {f(y)}' for x, y in line) + ' Z'
        out.append(f'<path d="{d}"/>')
    if not out:
        return ''
    return (
        f'<clipPath id="{id_}"><path d="{ridge_d}"/></clipPath>'
        f'<g fill="{fill}" clip-path="url(#{id_})">{"".join(out)}</g>'
    )


def hills(w, h, base, bumps, fill):
    """Rolling ground: a smooth curve through (x, y) points."""
    pts = [(0, base)] + bumps + [(w, base)]
    d = f'M0 {f(base)}'
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        cx = (x1 + x2) / 2
        d += f' C{f(cx)} {f(y1)} {f(cx)} {f(y2)} {f(x2)} {f(y2)}'
    d += f' L{w} {h} L0 {h} Z'
    return f'<path d="{d}" fill="{fill}"/>'


def stars(rng, w, h, n, top=0, bottom=None):
    bottom = bottom or h
    return ''.join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(top, bottom))}" '
        f'r="{f(rng.choice([0.8, 1, 1.2, 1.6]))}" fill="{WHITE}" opacity="{f(rng.uniform(0.35, 0.85))}"/>'
        for _ in range(n)
    )


def firework(cx, cy, r, color, rays=14, inner=0.3, dots=True, width=2.4):
    out = [f'<g stroke="{color}" stroke-width="{width}" stroke-linecap="round" fill="{color}">']
    for i in range(rays):
        a = 2 * math.pi * i / rays
        x1, y1 = cx + math.cos(a) * r * inner, cy + math.sin(a) * r * inner
        x2, y2 = cx + math.cos(a) * r * 0.82, cy + math.sin(a) * r * 0.82
        out.append(f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}"/>')
        if dots:
            out.append(
                f'<circle cx="{f(cx + math.cos(a) * r)}" cy="{f(cy + math.sin(a) * r)}" r="{f(width * 0.8)}" stroke="none"/>'
            )
    out.append('</g>')
    return ''.join(out)


def along_curve(p0, p1, p2, step):
    """Points `step` apart along a quadratic curve, with the curve's angle there."""
    def at(t):
        u = 1 - t
        return (
            u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
            u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
        )
    samples = [at(i / 400) for i in range(401)]
    points, travelled, next_at = [], 0.0, 0.0
    for (ax, ay), (bx, by) in zip(samples, samples[1:]):
        seg = math.hypot(bx - ax, by - ay)
        while travelled + seg >= next_at:
            t = (next_at - travelled) / seg if seg else 0
            angle = math.degrees(math.atan2(by - ay, bx - ax))
            points.append((ax + (bx - ax) * t, ay + (by - ay) * t, angle))
            next_at += step
        travelled += seg
    return points


def basket(x, ground, s, pole, band, metal):
    """A disc golf basket standing on `ground`, about 150 * s tall: a plain
    rectangular band, chains drawn as links, and a wire tray, all in `metal`
    but the band."""
    top = ground - 150 * s
    out = []
    out.append(
        f'<rect x="{f(x - 3 * s)}" y="{f(top + 6 * s)}" width="{f(6 * s)}" height="{f(150 * s - 6 * s)}" fill="{pole}"/>'
    )
    # Chains: from under the band, curving in to the pole above the tray, each a
    # row of open oval links end to end.
    rx, ry = 2.7 * s, 1.6 * s
    out.append(f'<g stroke="{metal}" stroke-width="{f(0.9 * s)}" fill="none">')
    for k in range(-4, 5):
        p0 = (x + k * 7.6 * s, top + 17 * s + rx)
        p1 = (x + k * 9 * s, top + 50 * s)
        p2 = (x + k * 2.2 * s, top + 80 * s)
        for lx, ly, angle in along_curve(p0, p1, p2, 2 * rx):
            out.append(
                f'<ellipse cx="{f(lx)}" cy="{f(ly)}" rx="{f(rx)}" ry="{f(ry)}" '
                f'transform="rotate({f(angle)} {f(lx)} {f(ly)})"/>'
            )
    out.append('</g>')
    # Band: a plain rectangle.
    out.append(
        f'<rect x="{f(x - 36 * s)}" y="{f(top + 3 * s)}" width="{f(72 * s)}" height="{f(14 * s)}" fill="{band}"/>'
    )
    # Tray: a wire cage, with a rim, a middle ring and a floor.
    t0 = top + 82 * s
    depth = 26 * s
    out.append(
        f'<path d="M{f(x - 40 * s)} {f(t0)} L{f(x + 40 * s)} {f(t0)} L{f(x + 34 * s)} {f(t0 + depth)} '
        f'L{f(x - 34 * s)} {f(t0 + depth)} Z" fill="{metal}" opacity="0.18"/>'
    )
    out.append(f'<g stroke="{metal}" stroke-width="{f(1.6 * s)}" stroke-linecap="round" fill="none">')
    for k in range(-5, 6):
        out.append(
            f'<line x1="{f(x + k * 7.8 * s)}" y1="{f(t0)}" x2="{f(x + k * 6.6 * s)}" y2="{f(t0 + depth)}"/>'
        )
    out.append(
        f'<line x1="{f(x - 37 * s)}" y1="{f(t0 + depth * 0.5)}" x2="{f(x + 37 * s)}" y2="{f(t0 + depth * 0.5)}"/>'
    )
    out.append('</g>')
    out.append(
        f'<rect x="{f(x - 41 * s)}" y="{f(t0 - 2 * s)}" width="{f(82 * s)}" height="{f(4 * s)}" rx="{f(2 * s)}" fill="{metal}"/>'
    )
    out.append(
        f'<rect x="{f(x - 35 * s)}" y="{f(t0 + depth - 2 * s)}" width="{f(70 * s)}" height="{f(4 * s)}" rx="{f(2 * s)}" fill="{metal}"/>'
    )
    return ''.join(out)


def tag(cx, cy, w, h, rot, color, edge, mark, label=None):
    """A bag tag: a rounded rectangle with a hole, a raised edge and a mountain mark,
    with `label` below the mountains, or a plain line there without one. The hole is
    cut out with a mask, so whatever is behind the tag shows through it."""
    x, y = cx - w / 2, cy - h / 2
    r = h * 0.22
    hx, hy = x + h * 0.3, cy
    mid = f'tag-hole-{f(cx)}'.replace('.', '-')
    out = [
        f'<g transform="rotate({rot} {f(cx)} {f(cy)})">'
        f'<mask id="{mid}" maskUnits="userSpaceOnUse" x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}">'
        f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="#fff"/>'
        f'<circle cx="{f(hx)}" cy="{f(hy)}" r="{f(h * 0.11)}" fill="#000"/></mask>'
        f'<g mask="url(#{mid})">'
    ]
    out.append(
        f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(r)}" fill="{color}"/>'
    )
    i = h * 0.09
    out.append(
        f'<rect x="{f(x + i)}" y="{f(y + i)}" width="{f(w - 2 * i)}" height="{f(h - 2 * i)}" rx="{f(r - i * 0.6)}" '
        f'fill="none" stroke="{edge}" stroke-width="{f(h * 0.035)}"/>'
    )
    out.append(
        f'<circle cx="{f(hx)}" cy="{f(hy)}" r="{f(h * 0.16)}" fill="none" stroke="{edge}" stroke-width="{f(h * 0.03)}"/>'
    )
    # Mountains, the club's mark, and the label or a line under them.
    mx = x + w * 0.62
    mw = w * 0.42
    mh = h * 0.36
    base = cy + h * (0.05 if label else 0.12)
    out.append(
        f'<path d="M{f(mx - mw / 2)} {f(base)} L{f(mx - mw * 0.14)} {f(base - mh)} L{f(mx + mw * 0.04)} {f(base - mh * 0.45)} '
        f'L{f(mx + mw * 0.2)} {f(base - mh * 0.83)} L{f(mx + mw / 2)} {f(base)} Z" fill="{mark}"/>'
    )
    if label:
        d = text_path(label, mx - w * 0.01, cy + h * 0.28, w * 0.52)
        out.append(f'<path d="{d}" fill="{mark}"/>')
    else:
        out.append(
            f'<rect x="{f(mx - mw / 2)}" y="{f(base + h * 0.08)}" width="{f(mw)}" height="{f(h * 0.06)}" rx="{f(h * 0.03)}" fill="{mark}"/>'
        )
    out.append('</g></g>')
    return ''.join(out)


# First Tags: New Year's Day. Bag tags and fireworks over the Front Range at night.
def first_tags(w, h, narrow):
    rng = random.Random(7)
    # Phones show the narrow art at about half size, so its objects are drawn larger.
    k = h / 300 * (1.35 if narrow else 1)
    defs = lingrad('sky', [(0, NAVY_950), (0.55, NAVY_800), (1, '#6a4b8e')]) + radgrad('glow', PINK, 0.55)
    body = [rect(w, h, 'url(#sky)')]
    body.append(stars(rng, w, h, 60 if not narrow else 45, 0, h * 0.55))
    body.append(f'<ellipse cx="{f(w * 0.62)}" cy="{f(h * 0.8)}" rx="{f(w * 0.45)}" ry="{f(h * 0.4)}" fill="url(#glow)"/>')
    if narrow:
        body.append(firework(w * 0.14, h * 0.22, 30 * k, GOLD))
        body.append(firework(w * 0.36, h * 0.13, 20 * k, PINK_LIGHT, rays=12))
        body.append(firework(w * 0.6, h * 0.2, 34 * k, PINK, rays=16))
        body.append(firework(w * 0.95, h * 0.14, 16 * k, GOLD, rays=10, width=1.8))
    else:
        body.append(firework(w * 0.34, h * 0.26, 40 * k, GOLD))
        body.append(firework(w * 0.52, h * 0.17, 26 * k, PINK_LIGHT, rays=12))
        body.append(firework(w * 0.74, h * 0.22, 46 * k, PINK, rays=16))
        body.append(firework(w * 0.62, h * 0.42, 15 * k, WHITE, rays=10, dots=False, width=1.6))
        body.append(firework(w * 0.9, h * 0.38, 18 * k, GOLD, rays=10, width=1.8))
    far, pts, far_d = ridge(w, h, h * 0.86, [(w * x, h * y) for x, y in (
        (0.06, 0.22), (0.16, 0.36), (0.26, 0.27), (0.38, 0.42), (0.5, 0.3), (0.6, 0.38),
        (0.72, 0.26), (0.84, 0.4), (0.94, 0.3))], PERI, rng)
    body.append(far)
    body.append(snowcaps(pts, far_d, SNOW, 'far-ridge', depth=0.42))
    near, _, _ = ridge(w, h, h * 0.9, [(w * x, h * y) for x, y in (
        (0.1, 0.12), (0.24, 0.2), (0.4, 0.13), (0.55, 0.22), (0.7, 0.14), (0.86, 0.2))], '#4b4f90', rng, jag=4)
    body.append(near)
    body.append(hills(w, h, h * 0.9, [(w * 0.3, h * 0.86), (w * 0.62, h * 0.92), (w * 0.85, h * 0.87)], NAVY))
    if narrow:
        bx, tx = w * 0.82, w * 0.4
    else:
        bx, tx = w * 0.6, w * 0.38
    body.append(basket(bx, h * 0.92, 0.95 * k, NAVY_950, GOLD, PERI_LIGHT))
    # Two tags, the front one gold.
    body.append(tag(tx - 4 * k, h * 0.58, 120 * k, 70 * k, 9, PINK, PINK_LIGHT, NAVY))
    body.append(tag(tx - 22 * k, h * 0.54, 128 * k, 74 * k, -10, GOLD, GOLD_DARK, NAVY, FIRST_TAGS_LABEL))
    return svg(w, h, ''.join(body), defs)


for name, draw in (('first-tags', first_tags),):
    (OUT / f'{name}-wide.svg').write_text(draw(900, 300, False))
    (OUT / f'{name}-narrow.svg').write_text(draw(750, 250, True))
    print(f'Drew app/banner-art/{name}-wide.svg and {name}-narrow.svg')
