"""Cross-check each CT rule against the 1956 text, not the palace paragraph alone."""
import fitz
import csv
import json
import re
from pathlib import Path
from functools import lru_cache

root = Path(__file__).resolve().parents[1]
kb = root / 'kb'
text = (root.parent / 'knowledge/vn-namphai-reference/markdown/vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md').read_text(encoding='utf8')
pdf = fitz.open(root.parent/'knowledge/vn-namphai-reference/raw/TanBien_02.pdf')
pages = [' '.join(pg.get_text().split()) for pg in pdf]
source_pages = []
for filename in sorted((root.parent / 'knowledge/vn-namphai-reference/raw').glob('TanBien_0[2345].pdf')):
    with fitz.open(filename) as doc:
        source_pages.extend((filename.name, pg.number+1, ''.join(pg.get_text().split())) for pg in doc)
lines = [''] + text.split('\n')
branches = 'Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split()
@lru_cache(maxsize=None)
def locate(i):
    heading = ''.join(lines[i].split())
    hits = [(f,p) for f,p,txt in source_pages if heading in txt]
    if i > 1605 and len(hits)>1:
        hits = [(f,p) for f,p,txt in source_pages if re.search(r'(?<![0-9])' + re.escape(heading),txt)]
    if i <= 1605:
        # The first part-II file preserves page breaks. Several different
        # stars share a list of branches, so matching text alone is ambiguous.
        page = 1 + sum(l.count('\f') for l in lines[:i+1])
        hits = [hit for hit in hits if hit == ('TanBien_02.pdf', page)]
    assert len(hits) == 1, (i, heading, hits)
    return '%s · trang PDF %s' % hits[0]

table = {}
for i in range(1231, 1606):
    heading = re.match(r'3\.\d+\. (.+?) \(', lines[i])
    if heading:
        star = heading[1]
        table[star] = {}
    match = re.match(r'- (Miếu|Vượng|Đắc|Hãm|Bình) (?:địa|hòa): ([^:]+)', lines[i])
    if match:
        phrase = ': '.join(lines[i].split(': ')[:2]).rstrip(':')
        assert any(phrase in page for page in pages), (i,phrase)
        locate(i)
        for branch in match[2].split(', '):
            assert branch in branches and branch not in table[star], (star,i,branch)
            table[star][branch] = (match[1], i)
assert len(table)==14 and all(len(values)==12 for values in table.values())
for path in [root.parent/'sovana/specs/axioms/nam-phai.json', root/'node_modules/sovana-geo-time/data/specs/axioms/nam-phai.json',root/'node_modules/sovana-kernel/data/nam-phai.json']:
    actual = json.loads(path.read_text(encoding='utf8'))['majorStarBrightnessByBranch']
    for star, values in table.items():
        for idx, branch in enumerate(branches):
            assert actual[star][idx] == values[branch][0], (path,star,branch,actual[star][idx],values[branch])

def predicates(condition):
    if condition['op'] == 'star_brightness_in':
        yield condition
    for arg in condition.get('args', []):
        yield from predicates(arg)

# The original lexical screen is a frozen cohort, independent of later wording.
with (kb/'brightness-cohort.txt').open(encoding='utf8') as f:
    cohort = set(f.read().split())
with (kb/'evidence-ledger.csv').open(encoding='utf-8-sig') as f:
    review = {r[0]:r for r in csv.reader(f) if r[0].startswith('VM-CT-') and int(r[0][-3:])<=336}
# Chapter 9 groups stars together, while section 11.1.1 discusses two stars.
chapters = dict(zip('Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ'.split('|'),range(4,16)))
def passage(palace, star):
    if palace == 'Nô Bộc':
        return '9.1 (10499–10725)', 'Chương này xét nhiều sao và quan hệ giữa các cung.'
    if palace == 'Tật Ách' and star in ('Tử Vi','Thiên Phủ'):
        return '11.1.1 (11348–11353)', 'Đoạn chung về sao cứu giải. Không suy ra chẩn đoán sức khỏe.'
    chapter = chapters[palace]
    expression = rf'^\s*({chapter}\.(?:\d+\.)+)\s*{star}\s*$'
    hit = next((i for i,line in enumerate(lines) if 2750<i<14500 and re.match(expression,line)),None)
    assert hit, (palace,star)
    end = next(i for i in range(hit+1,len(lines)) if re.match(r'^\s*\d+\.\d+\.',lines[i]))
    section = re.match(expression,lines[hit])[1].rstrip('.')
    excerpt = ' '.join(lines[hit+1:end]).lower()
    distinctions = [token for token in ['đơn thủ','đồng cung','tuần','triệt','hãm địa','miếu địa'] if token in excerpt]
    return f'{section} ({hit}–{end-1})', ', '.join(distinctions) or 'Xét riêng điều kiện trong mục'
rows = []
for rule in json.loads((kb/'vanmenh_rules.json').read_text(encoding='utf8')):
    key = rule['id']
    if key not in review:
        continue
    assert rule['silo']=='nam-phai'
    cond, = predicates(rule['when'])
    star, palace, levels = cond['star'], cond['palace'], cond['levels']
    values = table[star]
    accepted = [b for b in branches if values[b][0] in levels]
    assert accepted, (key, levels)
    section, caveat = passage(palace,star)
    refs = ' | '.join(f'{b} {values[b][0]} ({values[b][1]})' for b in accepted)
    missing = [level for level in levels if level not in {v[0] for v in values.values()}]
    assert not missing and rule['when']['op']=='star_brightness_in', key
    start, end = map(int, re.search(r'\((\d+)–(\d+)\)', section).groups())
    original = ' '.join(lines[start-1:end]).lower()
    clauses = [part.strip() for part in re.split(r'[.!?;]+',rule['claimVi']) if part.strip()]
    literal = sum(' '.join(clause.lower().split()) in ' '.join(original.split()) for clause in clauses)
    locations = ', '.join(dict.fromkeys(locate(values[b][1]) for b in accepted))
    rows.append([key,star,palace,', '.join(levels),refs,section,caveat,review[key][2],
                 'Có' if key in cohort else 'Không',rule['claimVi'],locations,locate(start),f'{literal}/{len(clauses)} câu trùng chữ'])
assert len(rows)==336 and sum(r[8]=='Có' for r in rows)==277
with (kb/'brightness-review.csv').open('w',encoding='utf-8-sig',newline='') as f:
    out = csv.writer(f,lineterminator='\n')
    out.writerow(['ID','Chính tinh','Cung','Điều kiện','Chi khớp và dòng Tân Biên','Mục Tân Biên theo sao và cung (dòng)','Điều kiện cần đọc thêm','Chỉ dẫn bổ sung','Trong 277 dòng ban đầu','Diễn giải hiện đại chưa xác nhận nguyên văn','Vị trí bảng sáng','Mục luận trong PDF','So khớp văn bản, không chấm nghĩa'])
    out.writerows(rows)
print('Verified brightness predicates:',len(rows),'original cohort:',len(cohort))
