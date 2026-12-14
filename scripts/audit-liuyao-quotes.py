"""Screen Chinese quotations in the cited lines, not the entire book.

The screen ignores punctuation and compatibility-glyph differences and checks
that fragments separated by ellipses occur in order. It does not normalize
edition variants or establish that the passage supports a rule's meaning.
"""
import csv
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOKS = ROOT.parent / 'knowledge/public-domain-classics/markdown'
NAMES = ('zh_liuyao_zeng_shan_bu_yi.md', 'zh_iching_mei_hua_yi_shu.md')
SPAN = r'\d+(?:\s*[-–]\s*\d+)?'
REFERENCE = re.compile(r'([\w.-]+\.md):(' + SPAN + r'(?:\s*,\s*' + SPAN + r')*)\)')
CJK = re.compile(r'[\u3400-\u9fff\U00020000-\U000323af]')


def cjk(text):
    return ''.join(CJK.findall(unicodedata.normalize('NFKC', text)))


def cited_ranges(source, books):
    match = REFERENCE.findall(source)
    if len(match) != 1:
        return []
    name, spans = match[0]
    if name not in books:
        return []
    lines = books[name]
    bounds = []
    for span in spans.split(','):
        ends = [int(n) for n in re.findall(r'\d+', span)]
        lo, hi = ends[0], ends[-1]
        if not 1 <= lo <= hi <= len(lines):
            return []
        bounds.append((lo, hi))
    merged = []
    for lo, hi in sorted(bounds):
        if merged and lo <= merged[-1][1] + 1:
            first, last = merged.pop()
            merged.append((first, max(last, hi)))
        else:
            merged.append((lo, hi))
    return [cjk(''.join(lines[lo - 1:hi])) for lo, hi in merged]


def quote_located(source, quote, books):
    pieces = [part for part in map(cjk, re.split(r'…+|\.{3,}', quote)) if part]
    if not pieces:
        return False
    ranges = cited_ranges(source, books)
    cursor = 0
    for piece in pieces:
        while ranges:
            index = ranges[0].find(piece, cursor)
            if index >= 0:
                cursor = index + len(piece)
                break
            ranges.pop(0)
            cursor = 0
        else:
            return False
    return True


def main():
    books = {name: (BOOKS / name).read_text(encoding='utf8').split('\n') for name in NAMES}
    rules = json.loads((ROOT / 'kb/vanmenh_rules.json').read_text(encoding='utf8'))
    rows = []
    for rule in rules:
        if not rule['id'].startswith('VM-LY-') or not rule.get('hanziOriginal'):
            continue
        source = rule['classicalSource']
        quote = rule['hanziOriginal']
        found = quote_located(source, quote, books)
        rows.append([rule['id'], source, rule['classicalStatus'],
                     'tìm thấy các đoạn' if found else 'cần rà thủ công', quote])
    with (ROOT / 'kb/liuyao-quote-screen.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(['ID', 'Nguồn khai báo', 'Nhãn kho', 'Kết quả so chữ', 'Câu Hán trong kho'])
        writer.writerows(rows)
    print('quotes:', len(rows), 'all fragments found at cited lines:',
          sum(r[3] == 'tìm thấy các đoạn' for r in rows))


if __name__ == '__main__':
    main()
