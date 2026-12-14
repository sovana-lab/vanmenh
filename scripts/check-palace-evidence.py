"""Verify placement provenance, not the truth of a prediction or paraphrase."""
import ast
import hashlib
import csv
import json
import re
from pathlib import Path

import fitz

root = Path(__file__).resolve().parents[1]
book = root.parent / 'knowledge/vn-namphai-reference'
lines = [''] + (book / 'markdown/vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md').read_text(encoding='utf8').split('\n')
pages = {}
for path in sorted((book / 'raw').glob('TanBien_0[2345].pdf')):
    with fitz.open(path) as doc:
        for page in doc:
            pages[f'{path.name} p.{page.number+1}'] = ''.join(page.get_text().split())

rules = {r['id']: r for r in json.loads((root / 'kb/vanmenh_rules.json').read_text(encoding='utf8'))
         if r['id'].startswith(('VM-CT-', 'VM-ST-'))}
with (root / 'kb/brightness-review.csv').open(encoding='utf-8-sig') as f:
    brightness = {r[0]:r for r in csv.reader(f) if r[0].startswith('VM-CT-')}
topics = {(r[2],r[1]):r[5] for r in brightness.values()}
api = (root / 'api/_lib/palaceEvidence.ts').read_text(encoding='utf8')
for p, data in re.findall(r"^  '([^']+)': (\{.+\}),$", api, re.M):
    for star, section in json.loads(data).items():
        assert topics.pop((p,star)).split()[0] == section
assert not topics
pair_notes = {}
for line in (root / 'shared/pairReadings.ts').read_text(encoding='utf8').splitlines():
    if ' // ST-' not in line:
        continue
    spec, ref = line.split(', // ')
    code, location = ref.split(', L')
    rid, pos = 'VM-'+code, int(location)
    palace, a, b, branches, section, note = ast.literal_eval(spec.strip())
    pair, where = rules[rid]['when']['args']
    assert pair['stars'] == [a,b] and where['branches'] == branches
    assert palace == pair['palace'] == where['palace']
    ranges = [r[5] for r in brightness.values() if r[1] in (a,b) and r[2] == palace]
    assert any(int(lo) <= pos <= int(hi) for s in ranges if s.split()[0] == section
               for lo,hi in re.findall(r'(\d+)–(\d+)',s)), rid
    phrase = ''.join(lines[pos].split())
    assert 'đồngcung' in phrase.lower(), rid
    found = [page for page, text in pages.items() if phrase in text]
    if len(found) != 1:
        phrase += ''.join(lines[pos+1].split())
        found = [page for page,text in pages.items() if phrase in text]
    if len(found) > 1:
        # Identical clauses also occur in the next section. Count page breaks
        # from the heading before choosing a match in the same PDF.
        heading = next(r for r in brightness.values() if r[1] in (a,b) and r[2]==palace
                       and r[5].split()[0] == section)
        start = int(heading[5].split('(')[1].split('–')[0])
        filename, first = heading[11].split(' · trang PDF ')
        page_no = int(first) + sum(line.count('\f') for line in lines[start+1:pos+1])
        found = [page for page in found if page == f'{filename} p.{page_no}']
    assert len(found)==1 and rid not in pair_notes, (rid, found)
    pair_notes[rid] = (section, pos, ' / '.join(found), note)

# The other 68 statements include rejected and conditional readings.
# Lock each decision to the predicate and the original Vietnamese claim.
review = json.loads((root/'kb/pair-review.json').read_text(encoding='utf8'))
assert len(review) == 68 and not review.keys() & pair_notes.keys()
for rid, item in review.items():
    rule = rules[rid]
    digest = hashlib.sha256(json.dumps([rule['when'],rule['claimVi']],sort_keys=True).encode()).hexdigest()
    assert digest == item['sha256'], rid
    anchors = []
    for pos in item['lines']:
        phrase = ''.join(lines[pos].split())
        assert phrase, (rid,pos)
        found = [page for page,text in pages.items() if phrase in text]
        if len(found) > 1:
            # Repeated passages in volume 04. Anchor to the page of the
            # Thái Dương heading at line 8104, then follow page breaks.
            assert 8104 <= pos <= 11021
            page = 2 + sum(line.count('\f') for line in lines[8105:pos+1])
            found = [x for x in found if x == f'TanBien_04.pdf p.{page}']
        assert len(found) == 1, (rid,pos,found)
        anchors.append(found[0])
    pair_notes[rid] = (item['section'], ', '.join(map(str,item['lines'])),
                       ' / '.join(dict.fromkeys(anchors)), item['decision'] + ' · ' + item['reason'])
assert set(pair_notes) == {rid for rid in rules if rid.startswith('VM-ST-')}
rows = []
for rid,r in sorted(rules.items()):
    cond = r['when']
    fact = cond['args'][0] if cond['op']=='and' else cond
    p = fact['palace']
    if rid in brightness:
        entry = brightness[rid]
        assert entry[1:3] == [fact['star'],p]
        proof = [entry[5],entry[4],entry[11],'Độ sáng không xác lập đơn thủ, sao hội hay kết quả của cả cung.']
    elif rid in pair_notes:
        proof = pair_notes[rid]
    elif fact['op']=='vo_chinh_dieu':
        proof = ['1.6','','','Xét đối cung riêng, không biến sao mượn thành sao tọa thủ.']
    else:
        raise AssertionError('Missing review ' + rid)
    rows.append([rid,p,r['polarity'],r['claimVi'],'TRUNG',*proof])
assert len(rows)==504 and len(brightness)==336 and len(pair_notes)==144
with (root/'kb/palace-evidence.csv').open('w',encoding='utf-8-sig',newline='') as f:
    out = csv.writer(f,lineterminator='\n')
    out.writerow(['ID','Cung','Nhãn gốc','Lời cũ bị tách khỏi API','Nhãn vị trí','Mục tham khảo',
                  'Dòng đối chiếu','PDF','Giới hạn hoặc lời diễn giải có điều kiện'])
    out.writerows(rows)
print(len(rows),'placements;',len(pair_notes),'pair decisions with PDF anchors')

# Match the full section heading and at least one line of its body, including
# page breaks. A heading match by itself cannot establish a modern paraphrase.
aux = (root/'shared/auxiliaryRules.ts').read_text(encoding='utf8')
entries = re.findall(r"section: '([0-9.]+)', line: ([0-9]+), stars: (\[.*?\])",aux)
assert len(entries) == 43
audit = []
for section, number, stars in entries:
    pos = int(number)
    assert lines[pos].startswith(section+'. '), (section, pos)
    heading = ''.join(lines[pos].split())
    first = next(i for i in range(pos+1,pos+8)
                 if lines[i].strip() and not lines[i].startswith(( '\f', 'Tử Vi đẩu số')))
    body = ''.join(lines[first].split())
    matches = [page for page,text in pages.items() if heading in text and body in text]
    assert len(matches)==1, (section,pos,matches,body[:24])
    audit.append([section,pos,first,matches[0],', '.join(ast.literal_eval(stars))])
with (root/'kb/auxiliary-evidence.csv').open('w',encoding='utf-8-sig',newline='') as f:
    out = csv.writer(f,lineterminator='\n')
    out.writerow(['Mục','Dòng tiêu đề','Dòng nội dung','Trang PDF','Sao xét tại cung'])
    out.writerows(audit)
print(len(audit),'auxiliary conditions with PDF anchors')
