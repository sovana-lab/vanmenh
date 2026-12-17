"""Reconcile the previously unlocated claims with the server's current catalog.

This compares text and conditions, not whether a rule is reachable or true.
Run from the repository root; Node and the installed esbuild are required.
"""
import csv
import json
import subprocess
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
effective = json.loads(subprocess.check_output(
    ['node', 'scripts/export-effective-rules.mjs'], cwd=root, text=True, encoding='utf-8'))
by_id = {r['id']: r for r in effective}
assert len(by_id) == len(effective) == 1863
with (root / 'kb/source-review.csv').open(encoding='utf-8-sig', newline='') as f:
    old = [r for r in csv.DictReader(f)
           if r['Mức đối chiếu'] == 'Chưa có đoạn gốc xác nhận lời diễn giải']
assert len(old) == 172
rows = []
for previous in old:
    current = by_id[previous['ID']]
    same_claim = previous['Nhận định'] == current['claimVi']
    same_condition = json.loads(previous['Điều kiện áp dụng']) == current['when']
    rows.append([current['id'], current['silo'], current['domain'],
                 'giữ nguyên' if same_claim else 'đã đổi',
                 'giữ nguyên' if same_condition else 'đã đổi',
                 current['classicalStatus'], current['classicalSource'],
                 json.dumps(current['when'], ensure_ascii=False, sort_keys=True),
                 current['claimVi'], current.get('actionableAdviceVi', '')])
with (root / 'kb/open-evidence-inventory.csv').open('w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['ID', 'Hệ', 'Chủ đề', 'Lời so với bảng cũ', 'Điều kiện so với bảng cũ',
                'Nhãn hiện tại', 'Nguồn hiện tại', 'Điều kiện hiện tại', 'Lời hiện tại', 'Lời khuyên hiện tại'])
    w.writerows(rows)
print('Rows:', len(rows), 'unchanged claims:', sum(r[3] == 'giữ nguyên' for r in rows),
      'unchanged conditions:', sum(r[4] == 'giữ nguyên' for r in rows))
print('Unchanged claim by family:', Counter(r[0].split('-')[1] for r in rows if r[3] == 'giữ nguyên'))
