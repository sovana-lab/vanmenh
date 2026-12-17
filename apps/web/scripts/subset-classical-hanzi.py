"""Rebuild the lazy OFL Chiron-derived face for characters in the shipped corpus.

Requires installed workspace dependencies and Python fonttools[woff]. This is a
maintainer command, not part of the app build or of the browser's loading path.
"""
import io
import json
import re
from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEB = Path(__file__).resolve().parents[1]
ROOT = WEB.parents[1]
PACKAGE = WEB / 'node_modules/@fontsource-variable/chiron-sung-hk'
OUT = WEB / 'src/styles/fonts'
ZHOU_YI = ROOT / 'kb/src/zhouyi'
HAN = re.compile(r'[\u3400-\u9fff\U00020000-\U000323af]')


def main():
    catalog = json.loads((ROOT / 'kb/vanmenh_rules.json').read_text('utf8'))
    passages = ['易命乾坤', *(row.get('hanziOriginal', '') for row in catalog),
                *(path.read_text('utf8') for path in sorted(ZHOU_YI.glob('*.json')))]
    remaining = {ord(char) for text in passages for char in HAN.findall(text)}
    required = len(remaining)
    pieces = []
    faces = (PACKAGE / 'wght.css').read_text('utf8')
    for filename, ranges in re.findall(r'url\(\./files/([^)]+)\)[^}]*?unicode-range:\s*([^;]+);', faces, re.S):
        chars = set()
        for low, high in re.findall(r'U\+([0-9a-f]+)(?:-([0-9a-f]+))?', ranges, re.I):
            lo, hi = int(low, 16), int(high or low, 16)
            chars.update(n for n in remaining if lo <= n <= hi)
        if not chars:
            continue
        with TTFont(PACKAGE / 'files' / filename, recalcTimestamp=False) as source:
            regular = instantiateVariableFont(source, {'wght': 400}, inplace=False, updateFontNames=True)
            options = subset.Options()
            # These disjoint subsets provide individual Han glyphs, not layout
            # rules for Latin or vertical text. Keep the other faces as fallback.
            options.drop_tables.extend(['GSUB', 'GPOS', 'GDEF', 'STAT'])
            extract = subset.Subsetter(options=options)
            extract.populate(unicodes=sorted(chars))
            extract.subset(regular)
            actual = set(regular.getBestCmap())
            regular.flavor = None
            piece = io.BytesIO()
            regular.save(piece)
            piece.seek(0)
            pieces.append(piece)
            remaining.difference_update(actual)

    merged = Merger().merge(pieces)
    coverage = merged.getBestCmap()
    assert all(ord(char) in coverage for char in '易命乾坤'), 'Classical test characters are missing'
    names = merged['name']
    renamed = {1: 'Van Menh Classical Han', 2: 'Regular', 3: 'VanMenhClassicalHan-Regular-1',
               4: 'Van Menh Classical Han Regular', 6: 'VanMenhClassicalHan-Regular',
               16: 'Van Menh Classical Han', 17: 'Regular'}
    for record in names.names:
        if record.nameID in renamed:
            record.string = renamed[record.nameID]
    merged.recalcTimestamp = False
    merged['head'].created = merged['head'].modified = 2082844800
    merged.flavor = 'woff2'
    OUT.mkdir(parents=True, exist_ok=True)
    artifact = OUT / 'chiron-sung-hk-vanmenh-han.woff2'
    merged.save(artifact)
    (OUT / 'chiron-sung-hk.OFL.txt').write_bytes((PACKAGE / 'LICENSE').read_bytes())
    print(f'{required - len(remaining)}/{required} Han code points; {artifact.stat().st_size} bytes; '
          f'{len(remaining)} fall back to the system CJK faces.')


if __name__ == '__main__':
    main()
