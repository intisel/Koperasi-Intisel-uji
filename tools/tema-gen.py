#!/usr/bin/env python3
"""Ubah warna hex pada deklarasi CSS (di <style>, atribut style=, dan string CSS di JS) menjadi variabel tema:
   #e3eeff  ->  var(--kb-e3eeff,#e3eeff)     (kb = latar, kf = teks/ikon, kd = garis/bayangan)
Tampilan terang tidak berubah (nilai cadangan = hex asli). Nilai gelap ditulis ke assets/css/tema-gelap.css.
Aturan:
 - hanya hex yang berada di dalam deklarasi 'properti: nilai' (bukan selector #id, bukan atribut SVG fill=, bukan canvas/JS)
 - pasangan latar-teks: satu blok (aturan CSS atau atribut style) yang punya latar sedang/gelap/berwarna (L<0.72) tidak diubah sama sekali,
   supaya teks di atas latar berwarna (tombol, lencana, header) tetap terbaca.
Pemakaian: tema-gen.py <folder repo>"""
import re, sys, os, glob, colorsys, json

ROOT = sys.argv[1]
FILES = [os.path.join(ROOT, 'index.html')] + sorted(
    f for f in glob.glob(os.path.join(ROOT, 'js', '**', '*.js'), recursive=True)
    if not f.endswith(('tema.js', 'apk-config.js', 'firebase-config.js')))

HEX = re.compile(r'(?<![\w&#%])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])')
BG = {'background', 'background-color', 'background-image'}
FG = {'color', 'fill', 'stroke', 'caret-color', 'accent-color', 'text-decoration-color'}
BD = {'border', 'border-top', 'border-bottom', 'border-left', 'border-right', 'border-color', 'border-top-color', 'border-bottom-color',
      'border-left-color', 'border-right-color', 'outline', 'outline-color', 'box-shadow', 'text-shadow', 'column-rule'}
PROPS = BG | FG | BD
BOUND = set(';{}"\'`')
BLOCK = set('{}"\'`')


def rgb(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def hexs(r, g, b):
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(x * 255))) for x in (r, g, b))


def hls(h):
    r, g, b = rgb(h); hh, l, s = colorsys.rgb_to_hls(r, g, b); return hh, l, s


def norm(h):
    h = h.lstrip('#').lower()
    return ''.join(c * 2 for c in h) if len(h) == 3 else h


def gelap_bg(h):  # latar terang -> permukaan gelap kebiruan; urutan tingkat terjaga (kartu putih lebih terang dari halaman)
    hh, l, s = hls(h); t = (l - .72) / .28
    L = .04 + .115 * t ** 4
    if s < .15: hh, s2 = 212 / 360, .30
    else: s2 = min(s, .6) * .55
    return hexs(*colorsys.hls_to_rgb(hh, L, s2))


def gelap_bd(h):  # garis terang -> garis gelap yang masih terlihat di atas kartu
    hh, l, s = hls(h); t = (l - .72) / .28
    L = .17 + .12 * (1 - t)
    if s < .15: hh, s2 = 212 / 360, .30
    else: s2 = min(s, .6) * .55
    return hexs(*colorsys.hls_to_rgb(hh, L, s2))


def gelap_fg(h):  # teks gelap -> teks terang
    hh, l, s = hls(h)
    L = max(.70, 1 - l)
    return hexs(*colorsys.hls_to_rgb(hh, L, s * .85))


def peran_nilai(role, h):  # (apakah diubah, nilai gelap)
    hh, l, s = hls(h)
    if role == 'kb': return (l >= .72), (gelap_bg(h) if l >= .72 else None)
    if role == 'kd': return (l >= .72), (gelap_bd(h) if l >= .72 else None)
    return (l < .55), (gelap_fg(h) if l < .55 else None)


def kelas_prop(p):
    p = p.lower()
    return 'kb' if p in BG else 'kf' if p in FG else 'kd' if p in BD else None


def dekl_dari_segmen(seg):
    m = re.match(r'^\s*([-\w]+)\s*:', seg)
    return m.group(1).lower() if m and m.group(1).lower() in PROPS else None


def blok_di(text, i):
    a = i
    while a > 0 and text[a - 1] not in BLOCK: a -= 1
    b = i
    while b < len(text) and text[b] not in BLOCK: b += 1
    return a, b


def blok_tahan(teks_blok):  # True bila blok punya latar sedang/gelap/berwarna: seluruh blok dibiarkan apa adanya
    for d in teks_blok.split(';'):
        m = re.match(r'^\s*([-\w]+)\s*:(.*)$', d, re.S)
        if not m or m.group(1).lower() not in BG: continue
        for c in HEX.finditer(m.group(2)):
            if hls(c.group(0))[1] < .72: return True
    return False


peta = {}  # token -> (hex asli, nilai gelap)
jumlah = 0
for f in FILES:
    s = open(f, encoding='utf-8').read(); out = []; last = 0; n = 0
    for m in HEX.finditer(s):
        i = m.start()
        # segmen deklarasi: mundur ke batas ; { } kutip
        j = i
        while j > 0 and s[j - 1] not in BOUND: j -= 1
        prop = dekl_dari_segmen(s[j:i])
        if not prop: continue
        # deklarasi harus berakhir dengan ; } kutip atau akhir (bukan '{' => itu selector)
        k = m.end()
        while k < len(s) and s[k] not in BOUND: k += 1
        if k < len(s) and s[k] == '{': continue
        # jangan sentuh deklarasi properti khusus (--x:) dan nilai dalam url(data:...)
        if 'url(' in s[j:i] and 'data:' in s[j:i]: continue
        a, b = blok_di(s, i)
        if blok_tahan(s[a:b]): continue
        role = kelas_prop(prop)
        ubah, gelap = peran_nilai(role, m.group(0))
        if not ubah: continue
        tok = '--%s-%s' % (role, norm(m.group(0)))
        peta[tok] = (m.group(0) if len(m.group(0)) == 7 else '#' + norm(m.group(0)), gelap)
        out.append(s[last:i]); out.append('var(%s,%s)' % (tok, m.group(0))); last = m.end(); n += 1
    if n:
        out.append(s[last:]); open(f, 'w', encoding='utf-8').write(''.join(out)); jumlah += n
        print('%4d  %s' % (n, os.path.relpath(f, ROOT)))
print('total diganti:', jumlah, ' token unik:', len(peta))

os.makedirs(os.path.join(ROOT, 'assets', 'css'), exist_ok=True)
tok = sorted(peta)
gel = ''.join('%s:%s;' % (t, peta[t][1]) for t in tok)
asli = ''.join('%s:%s;' % (t, peta[t][0]) for t in tok)
css = ('/* Dibangkitkan oleh tema-gen.py: nilai warna tema gelap. Warna terang = nilai cadangan var(--kX-hex,hex) di kode. */\n'
       '@media screen{html[data-tema=gelap]{color-scheme:dark;' + gel + '}}\n'
       '/* Dokumen cetak/kuitansi tetap terang walau mode gelap aktif */\n'
       'html[data-tema=gelap] .kartu-box{' + asli + '}\n')
open(os.path.join(ROOT, 'assets', 'css', 'tema-gelap.css'), 'w', encoding='utf-8').write(css)
json.dump({t: peta[t] for t in tok}, open('/tmp/tema-peta.json', 'w'), indent=0)
