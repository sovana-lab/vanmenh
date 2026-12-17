"""Generate the Vận Mệnh dashboard offline or serve it on local loopback."""
import argparse
import csv
from collections import Counter
from datetime import date
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
from threading import Lock
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / 'docs/project'
KB = ROOT / 'kb'
MARKER = '<!-- PROJECT_SNAPSHOT -->'
AREAS = dict(knowledge='Kho luận giải', engine='Engine lá số', ui='Giao diện',
             qa='Kiểm thử', release='Production')
LEVEL_AREA = dict(knowledge='kb', engine='engine', ui='ui', qa='qa', release='docs')
STATUS = dict(todo='Chưa làm', doing='Đang làm', done='Đã có bằng chứng', blocked='Đang vướng')
TASK_FIELDS = ('id', 'area', 'title', 'status', 'scope', 'evidence', 'commit',
               'checks', 'depends', 'blocks_release', 'notes')
CHECK_FIELDS = ('id', 'label', 'level', 'status', 'commit', 'date', 'result', 'evidence')
TASK_ID = re.compile(r'[A-Z]{1,12}(?:-[A-Z0-9]{1,14})+')
RULE_ID = re.compile(r'\bVM-[A-Z][A-Z0-9]*-\d{3,}\b')
SHA = re.compile(r'[0-9a-f]{7,40}')
BOOKS = {
    'TT': 'public-domain-classics/markdown/zh_ziwei_doushu_quanshu.md',
    'TB': 'vn-namphai-reference/markdown/vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md',
    'TC': 'vn-namphai-reference/markdown/zh_ziwei_zhongzhou_shenzao_shang.md',
    'NL': 'vn-namphai-reference/markdown/vi_tu_vi_nghiem_ly_toan_thu_thien_luong.md',
    'TS': 'public-domain-classics/markdown/zh_liuyao_zeng_shan_bu_yi.md',
    'NH': 'public-domain-classics/markdown/zh_bazi_yuan_hai_zi_ping.md',
    'MH': 'public-domain-classics/markdown/zh_iching_mei_hua_yi_shu.md',
}


class ProjectError(ValueError):
    pass


def require(condition, message):
    if not condition:
        raise ProjectError(message)


def git(*args):
    return subprocess.run(
        ['git', '-C', str(ROOT), *args], capture_output=True, encoding='utf-8',
        errors='replace', env={**os.environ, 'GIT_OPTIONAL_LOCKS': '0'}, timeout=10,
    )


def git_text(*args):
    result = git(*args)
    require(result.returncode == 0, f'Git: {result.stderr.strip() or "lệnh thất bại"}')
    return result.stdout.strip()


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def csv_rows(path, fields=()):
    with path.open(encoding='utf-8-sig', newline='') as handle:
        reader = csv.DictReader(handle, strict=True)
        names = reader.fieldnames or []
        require(len(names) == len(set(names)) and set(fields) <= set(names),
                f'{path.name}: thiếu hoặc trùng tên cột')
        rows = []
        for row in reader:
            require(None not in row and all(v is not None for v in row.values()),
                    f'{path.name}:{reader.line_num}: sai số cột')
            rows.append(row)
        return rows


def indexed(rows, key, label):
    result = {}
    for row in rows:
        value = row[key]
        require(value and value not in result, f'{label}: ID rỗng hoặc trùng {value}')
        result[value] = row
    return result


def safe_evidence(value, label):
    """Evidence displayed in a local dashboard must stay inside this repository."""
    if not value:
        return
    path = PurePosixPath(value)
    require(value == path.as_posix() and not path.is_absolute()
            and '..' not in path.parts and ':' not in value and '\\' not in value
            and not re.search(r'[\x00-\x1f?#%]', value),
            f'{label}: bằng chứng phải là đường dẫn tương đối trong repo')
    full = (ROOT / value).resolve()
    require(full.is_relative_to(ROOT.resolve()) and full.is_file(),
            f'{label}: không tìm thấy bằng chứng {value}')


def parts(value):
    return [x.strip() for x in value.split('|') if x.strip()]


def check_date(value, label):
    try:
        require(date.fromisoformat(value).isoformat() == value, f'{label}: ngày không đúng ISO')
    except ValueError as error:
        raise ProjectError(f'{label}: ngày không đúng YYYY-MM-DD') from error


def read_state():
    basis = read_json(PROJECT / 'BASIS.json')
    for key in ('project', 'branch', 'commit', 'reportCommit', 'date', 'evidence'):
        require(isinstance(basis.get(key), str) and basis[key].strip(), f'BASIS.json: thiếu {key}')
    check_date(basis['date'], 'BASIS.json')
    safe_evidence(basis['evidence'], 'BASIS.json')
    known_commits = {}

    def ref(value, label):
        require(bool(SHA.fullmatch(value)), f'{label}: cần SHA commit hợp lệ')
        if value not in known_commits:
            known_commits[value] = git_text('rev-parse', '--verify', value + '^{commit}')
        return known_commits[value]

    basis['commit'] = ref(basis['commit'], 'BASIS.commit')
    basis['reportCommit'] = ref(basis['reportCommit'], 'BASIS.reportCommit')
    checks = indexed(csv_rows(PROJECT / 'CHECKS.csv', CHECK_FIELDS), 'id', 'CHECKS')
    for check in checks.values():
        ident = check['id']
        require(bool(TASK_ID.fullmatch(ident)), f'CHECKS: ID không hợp lệ {ident}')
        require(check['status'] in ('pass', 'fail', 'not_run') and check['level'] in ('L1', 'L2', 'L3', 'human')
                and check['label'] and check['result'], f'CHECKS: trạng thái/cấp hoặc kết quả thiếu cho {ident}')
        safe_evidence(check['evidence'], ident)
        if check['status'] != 'not_run':
            require(check['evidence'], f'{ident}: cần bằng chứng để ghi nhận kết quả')
            check['commit'] = ref(check['commit'], ident)
            check_date(check['date'], ident)
        else:
            require(not check['commit'] and not check['date'], f'{ident}: chưa chạy không được gắn commit/ngày thử')

    raw = read_json(KB / 'vanmenh_rules.json')
    rules = indexed(raw, 'id', 'Catalog')
    tasks = indexed(csv_rows(PROJECT / 'TASKS.csv', TASK_FIELDS), 'id', 'TASKS')
    owner = {}
    ancestors = {}
    for task in tasks.values():
        ident = task['id']
        state = task['status']
        require(bool(TASK_ID.fullmatch(ident)), f'TASKS: ID không hợp lệ {ident}')
        require(task['area'] in AREAS and state in STATUS and task['title'] and task['scope'],
                f'{ident}: thiếu tiêu đề/phạm vi hoặc nhóm/trạng thái chưa hợp lệ')
        require(task['blocks_release'] in ('true', 'false'), f'{ident}: blocks_release phải là true/false')
        task['blocksRelease'] = task.pop('blocks_release') == 'true'
        safe_evidence(task['evidence'], ident)
        for field, valid in (('checks', checks), ('depends', tasks)):
            values = parts(task[field])
            require(len(values) == len(set(values)) and all(v in valid and v != ident for v in values),
                    f'{ident}: {field} có ID thiếu, tự trỏ hoặc trùng')
            task[field] = values

        if re.fullmatch(r'KB-\d\d', ident):
            selected = RULE_ID.findall(task['scope'])
            require(8 <= len(selected) <= 10 and len(selected) == len(set(selected)),
                    f'{ident}: cần 8–10 ID quy tắc không trùng')
            require(all(item in rules for item in selected), f'{ident}: ID không còn trong catalog')
            if state != 'done':
                for item in selected:
                    require(item not in owner, f'{ident}: {item} đã giao trong {owner.get(item)}')
                    owner[item] = ident

        if state == 'done':
            require(task['evidence'], f'{ident}: không hoàn tất nếu thiếu chứng cứ')
            task['commit'] = ref(task['commit'], ident)
            eligible = [checks[k]['commit'] for k in task['checks'] if checks[k]['status'] == 'pass']
            for tested in eligible:
                key = (task['commit'], tested)
                if key not in ancestors:
                    ancestors[key] = git('merge-base', '--is-ancestor', *key).returncode == 0
            require(any(ancestors[(task['commit'], tested)] for tested in eligible),
                    f'{ident}: cần ít nhất một lượt đạt tại commit chứa công việc')
        elif task['commit']:
            task['commit'] = ref(task['commit'], ident)

    def check_dependencies(key, stack=()):
        require(key not in stack, 'Phụ thuộc vòng: ' + ' → '.join((*stack, key)))
        for other in tasks[key]['depends']:
            check_dependencies(other, (*stack, key))
    for ident in tasks:
        check_dependencies(ident)
        if tasks[ident]['status'] == 'done':
            require(all(tasks[k]['status'] == 'done' for k in tasks[ident]['depends']),
                    f'{ident}: chưa thể hoàn tất khi phụ thuộc vẫn mở')
    return basis, checks, tasks, rules


def canonical(value):
    """Only AND/OR child order is immaterial; equality is a structural screen."""
    if isinstance(value, list):
        return [canonical(child) for child in value]
    if not isinstance(value, dict):
        return value
    result = {key: canonical(child) for key, child in sorted(value.items())}
    if result.get('op') in ('and', 'or') and isinstance(result.get('args'), list):
        result['args'].sort(key=lambda item: json.dumps(item, ensure_ascii=False, sort_keys=True))
    return result


def duplicate_groups(rules):
    bins = {}
    for rule in rules.values():
        key = (rule['silo'], rule['domain'], json.dumps(canonical(rule['when']), sort_keys=True))
        bins.setdefault(key, []).append(rule)
    return [rows for rows in bins.values() if len(rows) > 1]


def read_metrics(rules):
    groups = duplicate_groups(rules)
    quote = indexed(csv_rows(KB / 'liuyao-quote-screen.csv',
                    ('ID', 'Nhãn kho', 'Câu Hán trong kho', 'Nguồn khai báo', 'Kết quả so chữ')), 'ID', 'Sàng lọc')
    expected = {ident for ident, r in rules.items() if ident.startswith('VM-LY-') and r.get('hanziOriginal')}
    require(set(quote) == expected, 'Sàng lọc lệch danh sách catalog. Chạy python scripts/audit-liuyao-quotes.py')
    for ident, q in quote.items():
        entry = rules[ident]
        require((q['Câu Hán trong kho'],q['Nhãn kho'],q['Nguồn khai báo']) ==
                (entry['hanziOriginal'],entry['classicalStatus'],entry['classicalSource']),
                f'{ident}: sàng lọc chưa đồng bộ với catalog')
        require(q['Kết quả so chữ'] in ('tìm thấy các đoạn','cần rà thủ công'), f'{ident}: nhãn sàng lọc không rõ')
    inventory = indexed(csv_rows(KB / 'open-evidence-inventory.csv',
                        ('ID', 'Lời so với bảng cũ', 'Lời hiện tại')), 'ID', 'Kiểm kê')
    require(set(inventory) <= set(rules), 'Kiểm kê chứa ID không còn trong catalog')
    require(all(item['Lời so với bảng cũ'] in ('giữ nguyên','đã đổi') for item in inventory.values()),
            'Kiểm kê có nhãn so sánh không rõ')
    ledger = indexed(csv_rows(KB / 'evidence-ledger.csv',
                     ('ID','Chỉ dẫn','Giới hạn','Nguồn kho','Điều kiện kho trước hiệu chỉnh API',
                      'Lời luận kho','Lời khuyên hiện đại')), 'ID', 'Sổ dẫn nguồn')
    expected_ledger = {ident for ident, rule in rules.items() if rule.get('classicalStatus') != 'verified'
                       or 'Tân Biên' in rule.get('classicalSource','') or ident == 'VM-BP-040'}
    require(set(ledger) == expected_ledger, 'Sổ dẫn nguồn lệch phạm vi, chạy python scripts/review-sources.py')
    for ident, row in ledger.items():
        rule = rules[ident]
        require((row['Nguồn kho'], row['Lời luận kho'], row['Lời khuyên hiện đại'],
                 json.loads(row['Điều kiện kho trước hiệu chỉnh API'])) ==
                (rule['classicalSource'], rule['claimVi'], rule.get('actionableAdviceVi',''), rule['when']),
                f'{ident}: sổ dẫn nguồn chưa đồng bộ với catalog thô')
    statuses = Counter(r.get('classicalStatus') for r in rules.values())
    metrics = dict(rules=len(rules), verified=statuses['verified'], editorial=statuses['editorial_synthesis'],
                   disputed=statuses['disputed'], inventory=len(inventory),
                   unchanged=sum(r['Lời so với bảng cũ'] == 'giữ nguyên' for r in inventory.values()),
                   quoteTotal=len(quote), quoteFlagged=sum(r['Kết quả so chữ'] == 'cần rà thủ công' for r in quote.values()),
                   ledger=len(ledger), duplicateGroups=len(groups),
                   duplicateConflicts=sum(len({r['polarity'] for r in rows}) > 1 for rows in groups))
    return metrics, ledger


def brief(task):
    ident = task['id']
    area = LEVEL_AREA[task['area']]
    if task['status'] == 'done':
        initial = 'Chỉ đọc bằng chứng; đây là mục đã hoàn tất. Không chạy lại nếu không có thay đổi liên quan.'
    else:
        initial = f"Chỉ xử lý {ident} — {task['title']}."
    lines = [
        'Làm việc tại repo Vận Mệnh đang mở; kiểm tra Git trước. Đọc docs/project/STATUS.md và TASKS.csv.',
        initial, f"Phạm vi: {task['scope']}",
    ]
    if task['evidence']:
        lines.append(f"Đọc phần liên quan ở {task['evidence']}; không cần đọc toàn bộ lịch sử.")
    if task['depends']:
        lines.append('Phụ thuộc: ' + ', '.join(task['depends']) + '. Nếu chưa xong, báo vướng và dừng.')
    if task['notes']:
        lines.append(task['notes'])
    if re.fullmatch(r'KB-\d\d', ident):
        lines.append(f'Chạy pnpm run project:evidence {ident}; tách lời sách, điều kiện máy và suy luận. Không sửa engine trong batch KB.')
    if task['status'] != 'done':
        lines += [
            f'Chạy pnpm run project:verify L1 {area} và L2 {area} khi chốt batch; không chạy L3 nếu không cần.',
            'Ghi trạng thái vào docs/project/TASKS.csv, kết quả có SHA vào CHECKS.csv và commit. Không đánh dấu xong nếu thiếu kiểm thử; không mở batch khác, không push/deploy.',
            'Dừng khi xong hoặc có blocker. Báo ID, số mục rà/sửa/vướng, test và SHA trong tối đa 300 từ.',
        ]
    return '\n'.join(lines)


def local_run(meta):
    path = ROOT / '.project-checks/latest.json'
    if not path.exists():
        return None
    try:
        raw = read_json(path)
        record = raw.get('git') or {}
        steps = [{k: item.get(k) for k in ('label', 'status', 'seconds')}
                 for item in raw['steps'] if isinstance(item, dict)]
        return {**{k: raw.get(k) for k in ('level', 'area', 'status', 'finishedAt')},
                'git': {'head': record.get('head'), 'dirty': record.get('dirty')},
                'steps': steps,
                'current': record.get('head') == meta['head'] and record.get('dirty') is False
                and meta['dirty'] is False and raw.get('inputStable') is True}
    except (OSError, TypeError, AttributeError, KeyError, ValueError):
        return {'status': 'unknown', 'current': False, 'git': {}, 'steps': []}


def checkout():
    head, _, subject = git_text('log', '-1', '--format=%H%n%s').partition('\n')
    return dict(branch=git_text('branch', '--show-current') or '(detached HEAD)',
                head=head, subject=subject, dirty=bool(git_text('status', '--porcelain')), live=True)


def payload(basis, checks, tasks, metrics, *, live, meta=None):
    if meta is None:
        meta = checkout() if live else dict(branch=basis['branch'], head=basis['reportCommit'], dirty=None, live=False)
    test_items = [{**entry, 'current': live and meta['dirty'] is False and entry['commit'] == meta['head']}
                  for entry in checks.values()]
    task_items = [{**entry, 'prompt': brief(entry)} for entry in tasks.values()]
    blockers = [{k: entry[k] for k in ('id','title','notes')}
                for entry in tasks.values() if entry['blocksRelease'] and entry['status'] != 'done']
    return dict(schema=1, git=meta, basis=basis, metrics=metrics,
                areas=[dict(id=key,label=value) for key,value in AREAS.items()],
                tasks=task_items, checks=test_items,
                localRun=local_run(meta) if live else None,
                release=dict(status='hold' if blockers else 'review', blockers=blockers))


def markdown(data):
    m, b = data['metrics'], data['basis']
    tasks = data['tasks']
    display = lambda v: str(v).replace('|','\\|').replace('\n',' ')
    top = [
        '# Vận Mệnh · Trạng thái dự án',
        '',
        '> Tệp tự sinh. Chỉnh TASKS.csv, CHECKS.csv và BASIS.json; chạy project:snapshot. Không sửa tay.',
        '',
        f"**{'Chưa duyệt production' if data['release']['status']=='hold' else 'Chờ người có quyền duyệt'}.** "
        f"Bằng chứng tại mã `{b['commit'][:7]}`; [bàn giao](../../{b['evidence']}) `{b['reportCommit'][:7]}`, {b['date']}.",
        '',
        '[Mở dashboard local](dashboard.html) · [Bảng việc](TASKS.csv) · [Tiêu chí kiểm thử](TEST-RESULTS.md) · [Brief phiên sau](HANDOFF.md)',
        '',
        '| Mảng | Đã có bằng chứng | Đang làm | Chưa làm | Đang vướng |',
        '|---|---:|---:|---:|---:|',
    ]
    for key, name in AREAS.items():
        counts = Counter(t['status'] for t in tasks if t['area'] == key)
        top.append(f"| {name} | {counts['done']} | {counts['doing']} | {counts['todo']} | {counts['blocked']} |")
    top += ['', '## Điểm chặn phát hành', '']
    for item in data['release']['blockers']:
        top.append(f"- **{item['id']} · {item['title']}:** {item['notes']}")
    if not data['release']['blockers']:
        top.append('- Không có điểm chặn trong bảng hiện tại; vẫn cần duyệt thủ công.')
    top += ['', '## Dữ liệu đang theo dõi', '',
            f"- **{m['rules']}** quy tắc; nhãn kho: {m['verified']} verified, {m['editorial']} diễn giải, {m['disputed']} dị bản/tranh luận. Đây là nhãn dữ liệu, không phải số kết luận đã chứng minh.",
            f"- Bảng hiệu lực đã ghi nhận có **{m['inventory']}** dòng lịch sử, **{m['unchanged']}** lời còn nguyên. Sàng lọc **{m['quoteTotal']}** trích đoạn, còn **{m['quoteFlagged']}** cờ so chữ. Không gộp các số này thành tổng mục chưa rà.",
            f"- Sổ nguồn **{m['ledger']}** dòng; **{m['duplicateGroups']}** nhóm có cùng hệ/chủ đề/điều kiện cấu trúc, **{m['duplicateConflicts']}** nhóm khác nhãn cát–hung. Cùng điều kiện không tự động là trùng ý.",
            '', '## Các batch kiến thức kế tiếp', '',
            '| ID | Gói việc | Số ID | Trạng thái |',
            '|---|---|---:|---|']
    for t in tasks:
        if re.fullmatch(r'KB-\d\d', t['id']):
            top.append(f"| `{t['id']}` | {display(t['title'])} | {len(RULE_ID.findall(t['scope']))} | {STATUS[t['status']]} |")
    top += ['', 'Tạo prompt: `pnpm run project:batch KB-01`. Mở bảng tự cập nhật bằng `pnpm run project:live` hoặc tạo bản HTML offline bằng `pnpm run project:status`.', '']
    return '\n'.join(top)


def html(data):
    template = (PROJECT / 'dashboard.template.html').read_text(encoding='utf-8')
    require(template.count(MARKER)==1, 'Template phải có đúng một vị trí PROJECT_SNAPSHOT')
    serialized = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    for char, escape in (('<',r'\u003c'),('>',r'\u003e'),('&',r'\u0026'),('\u2028',r'\u2028'),('\u2029',r'\u2029')):
        serialized = serialized.replace(char,escape)
    return template.replace(MARKER, '<script type="application/json" id="project-snapshot">'+serialized+'</script>')


def atomic(path, value):
    tmp = path.with_name('.' + path.name + f'.{os.getpid()}.tmp')
    try:
        tmp.write_text(value, encoding='utf-8', newline='\n')
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def file_stamp(path):
    try:
        record = path.stat()
        return record.st_mtime_ns, record.st_size, record.st_ino
    except FileNotFoundError:
        return None


class LiveSnapshot:
    """Cache validated project data; only read the checkout and ignored test record."""

    def __init__(self):
        self.lock = Lock()
        self.key = None
        self.value = None

    def read(self):
        with self.lock:
            meta = checkout()
            inputs = [PROJECT / name for name in ('BASIS.json', 'TASKS.csv', 'CHECKS.csv')]
            inputs += [KB / name for name in ('vanmenh_rules.json', 'open-evidence-inventory.csv',
                                             'liuyao-quote-screen.csv', 'evidence-ledger.csv')]
            inputs.append(ROOT / '.project-checks/latest.json')
            stamps = tuple(map(file_stamp, inputs))
            key = (meta, stamps)
            if key != self.key:
                basis, checks, tasks, rules = read_state()
                metrics, _ = read_metrics(rules)
                data = payload(basis, checks, tasks, metrics, live=True, meta=meta)
                data['watch'] = True
                require(tuple(map(file_stamp, inputs)) == stamps and checkout() == meta,
                        'Checkout vừa thay đổi, sẽ đọc lại ở lượt kế tiếp.')
                body = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
                evidence_paths = {basis['evidence'], *(r['evidence'] for r in tasks.values()),
                                  *(r['evidence'] for r in checks.values())}
                self.value = (data, body, '"' + hashlib.sha256(body).hexdigest() + '"', evidence_paths)
                self.key = key
            return self.value


LIVE_ERRORS = (OSError, ValueError, KeyError, TypeError, csv.Error, subprocess.TimeoutExpired)


def live_server(port):
    snapshot = LiveSnapshot()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # Polling and evidence paths don't need an access log.

        def reply(self, code, body=b'', mime='text/plain; charset=utf-8', etag=None):
            self.send_response(code)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
            self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; "
                             "style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; "
                             "frame-ancestors 'none'; form-action 'none'")
            if etag:
                self.send_header('ETag', etag)
            self.end_headers()
            if body:
                self.wfile.write(body)

        def do_GET(self):
            if (self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}'
                    or self.headers.get('Sec-Fetch-Site') == 'cross-site'):
                self.reply(403)
                return
            path = self.path
            if path not in ('/', '/api/snapshot') and not path.startswith('/evidence/'):
                self.reply(404)
                return
            try:
                try:
                    data, body, etag, evidence_paths = snapshot.read()
                except LIVE_ERRORS as error:
                    if path != '/':
                        self.reply(503, json.dumps({'error': str(error)[:250]}, ensure_ascii=False).encode('utf-8'),
                                   'application/json; charset=utf-8')
                        return
                    data = {'schema': 1, 'watch': True}
                if path == '/':
                    self.reply(200, html(data).encode('utf-8'), 'text/html; charset=utf-8')
                elif path == '/api/snapshot':
                    if self.headers.get('If-None-Match') == etag:
                        self.reply(304, etag=etag)
                    else:
                        self.reply(200, body, 'application/json; charset=utf-8', etag)
                else:
                    value = unquote(path.removeprefix('/evidence/'))
                    if not value or value not in evidence_paths or any(p.startswith('.') for p in value.split('/')):
                        self.reply(404)
                        return
                    safe_evidence(value, 'Bằng chứng')
                    with (ROOT / value).resolve().open('rb') as handle:
                        evidence_bytes = handle.read(8 * 1024 * 1024 + 1)
                    if len(evidence_bytes) > 8 * 1024 * 1024:
                        self.reply(413)
                    else:
                        self.reply(200, evidence_bytes)
            except (BrokenPipeError, ConnectionResetError):
                pass
            except LIVE_ERRORS:
                self.reply(404)

    return ThreadingHTTPServer(('127.0.0.1', port), Handler)


def evidence(task, rules, ledger):
    ids = RULE_ID.findall(task['scope'])
    require(8 <= len(ids) <= 10, 'Chọn một batch KB có phạm vi 8–10 ID.')
    knowledge = Path(os.environ.get('VANMENH_KNOWLEDGE_DIR', str(ROOT.parent / 'knowledge'))).resolve()
    cache = {}
    print(f"{task['id']} · {task['title']} · {len(ids)} mục\nChỉ dẫn và mẩu văn dưới đây là đầu mối, không phải xác nhận ngữ nghĩa.")
    for ident in ids:
        rule = rules[ident]
        row = ledger.get(ident)
        print(f'\n{ident} · {rule.get("classicalStatus","")} · {rule["classicalSource"]}')
        print('Điều kiện kho:', json.dumps(rule['when'], ensure_ascii=False,separators=(',',':')))
        print('Lời kho:', rule.get('claimVi',''))
        if not row:
            print('Sổ nguồn: chưa có chỉ dẫn cho ID này.'); continue
        print('Chỉ dẫn:', row['Chỉ dẫn'], '|',row['Giới hạn'])
        printed = 0
        for pointer in row['Chỉ dẫn'].split():
            book, _, tail = pointer.partition(':')
            if book not in BOOKS or not re.fullmatch(r'\d+(?:,\d+)*', tail):
                continue
            if book not in cache:
                target = knowledge / BOOKS[book]
                cache[book] = target.read_text(encoding='utf-8-sig').split('\n') if target.is_file() else None
            if cache[book] is None:
                print(f'  {book}: thiếu bản địa phương; chưa xác định.'); continue
            for val in tail.split(','):
                i=int(val)
                if printed == 3:
                    break
                if not 1 <= i <= len(cache[book]):
                    print(f'  {book}:{i}: ngoài phạm vi bản này.'); continue
                text = cache[book][i-1].strip()
                print(f"  {book}:{i}: {text[:240]}"+('…' if len(text)>240 else ''))
                printed += 1
            if printed == 3:
                break
        if printed==0:
            print('  Chưa có mẩu địa phương theo số dòng; kiểm tra ấn bản/chỉ mục thủ công.')


def verify_effective_inventory():
    """Compare the recorded API-effective subset without regenerating tracked files."""
    data = subprocess.run(
        ['node', 'scripts/export-effective-rules.mjs'], cwd=ROOT, capture_output=True,
        encoding='utf-8', timeout=60,
    )
    require(data.returncode == 0, 'Không xuất được catalog hiệu lực: ' + data.stderr.strip()[-600:])
    effective = indexed(json.loads(data.stdout), 'id', 'Catalog hiệu lực')
    columns = {
        'Hệ': 'silo', 'Chủ đề': 'domain', 'Nhãn hiện tại': 'classicalStatus',
        'Nguồn hiện tại': 'classicalSource', 'Lời hiện tại': 'claimVi',
        'Lời khuyên hiện tại': 'actionableAdviceVi',
    }
    persisted = csv_rows(KB / 'open-evidence-inventory.csv', ('ID','Điều kiện hiện tại',*columns))
    for row in persisted:
        ident = row['ID']
        rule = effective.get(ident)
        require(rule is not None and all(row[k] == rule.get(v,'') for k,v in columns.items())
                and json.loads(row['Điều kiện hiện tại']) == rule['when'],
                f'{ident}: kiểm kê API chưa đồng bộ, chạy python scripts/inventory-open-evidence.py')
    print(f'Kiểm kê hiệu lực khớp: {len(persisted)} dòng qua hai lớp API. Không thay đổi tệp.')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command',nargs='?',default='status',
                        choices=('status','snapshot','check','batch','evidence','duplicates','audit','serve'))
    parser.add_argument('id',nargs='?')
    parser.add_argument('--port',type=int,default=None)
    args=parser.parse_args()
    require(bool(args.id) == (args.command in ('batch','evidence')), 'Chỉ batch/evidence nhận một ID.')
    require(args.port is None or (args.command == 'serve' and 0 <= args.port <= 65535),
            '--port chỉ dùng với serve (0–65535).')
    if args.command == 'serve':
        with live_server(4381 if args.port is None else args.port) as server:
            print(f'Dashboard Vận Mệnh: http://127.0.0.1:{server.server_port}/  (Ctrl+C để dừng)', flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
        return
    basis, checks, tasks, rules = read_state()
    if args.command == 'batch':
        require(args.id in tasks, f'Không có task {args.id}')
        print(brief(tasks[args.id])); return
    if args.command == 'duplicates':
        groups = duplicate_groups(rules)
        print(f'{len(groups)} nhóm cùng hệ/chủ đề/điều kiện cấu trúc; không suy trùng nghĩa.')
        for entries in groups:
            print(' · '.join(f"{r['id']} ({r['polarity']})" for r in entries))
        return
    metrics,ledger=read_metrics(rules)
    if args.command == 'evidence':
        require(args.id in tasks, f'Không có task {args.id}')
        evidence(tasks[args.id], rules, ledger); return
    if args.command == 'audit':
        verify_effective_inventory(); return
    live = args.command == 'status'
    data = payload(basis, checks, tasks, metrics, live=live)
    if live:
        atomic(PROJECT / 'dashboard.local.html',html(data))
        state = 'chưa duyệt production' if data['release']['status']=='hold' else 'chờ duyệt thủ công'
        print(f"HEAD {data['git']['head'][:7]} ({data['git']['branch']}), {state}. Dashboard: docs/project/dashboard.local.html")
        print(f"{len(tasks)} việc · {len(data['release']['blockers'])} điểm chặn · {metrics['quoteFlagged']} cờ so chữ.")
        return
    outputs={'STATUS.md':markdown(data),'dashboard.html':html(data)}
    if args.command=='check':
        for name,value in outputs.items():
            path=PROJECT / name
            require(path.is_file() and path.read_text(encoding='utf-8')==value,
                    f'{name} chưa đồng bộ; chạy pnpm run project:snapshot')
        print(f'Hợp lệ: {len(tasks)} việc, {len(checks)} lần kiểm tra, {metrics["rules"]} quy tắc. Ảnh chụp khớp.')
    else:
        for name,value in outputs.items():
            atomic(PROJECT / name,value)
        print('Đã tạo lại docs/project/STATUS.md và dashboard.html theo mốc bằng chứng.')


if __name__=='__main__':
    for stream in (sys.stdout,sys.stderr):
        if hasattr(stream,'reconfigure'):
            stream.reconfigure(encoding='utf-8')
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, csv.Error, subprocess.TimeoutExpired) as error:
        print(f'Lỗi bảng tiến độ: {error}',file=sys.stderr)
        sys.exit(1)
