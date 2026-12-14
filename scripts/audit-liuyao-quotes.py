"""Locate contiguous quote fragments in the named local book (screening only).

Removes non-CJK punctuation and splits ellipses; does not normalize character
variants or prove that a passage supports the rule's condition and conclusion.
"""
import csv
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
books = root.parent / 'knowledge/public-domain-classics/markdown'
names = ['zh_liuyao_zeng_shan_bu_yi.md', 'zh_iching_mei_hua_yi_shu.md']
normalized = {name: ''.join(re.findall(r'[一-龥]', (books / name).read_text(encoding='utf8')))
              for name in names}
rules = json.loads((root / 'kb/vanmenh_rules.json').read_text(encoding='utf8'))
rows = []
for rule in rules:
    if not rule['id'].startswith('VM-LY-') or not rule.get('hanziOriginal'):
        continue
    source = rule['classicalSource']
    matches = [name for name in names if name in source]
    fragments = [''.join(re.findall(r'[一-龥]', s))
                 for s in re.split(r'…|\.{3}', rule['hanziOriginal'])]
    fragments = [s for s in fragments if s]
    found = bool(len(matches) == 1 and fragments and
                 all(fragment in normalized[matches[0]] for fragment in fragments))
    rows.append([rule['id'], source, rule['classicalStatus'],
                 'tìm thấy các đoạn' if found else 'cần rà thủ công', rule['hanziOriginal']])
with (root / 'kb/liuyao-quote-screen.csv').open('w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['ID', 'Nguồn khai báo', 'Nhãn kho', 'Kết quả so chữ', 'Câu Hán trong kho'])
    w.writerows(rows)
print('quotes:', len(rows), 'all fragments found:', sum(r[3] == 'tìm thấy các đoạn' for r in rows))
