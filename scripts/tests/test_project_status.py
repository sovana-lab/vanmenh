import csv
import importlib.util
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / 'project-status.py'
spec = importlib.util.spec_from_file_location('project_status', SCRIPT)
status = importlib.util.module_from_spec(spec)
spec.loader.exec_module(status)


class ProjectStatusTest(unittest.TestCase):
    def test_checked_inventory_is_from_real_repo(self):
        basis, checks, tasks, rules = status.read_state()
        metrics, _ = status.read_metrics(rules)
        snapshot = status.payload(basis, checks, tasks, metrics, live=False)
        self.assertEqual(snapshot['git']['head'], basis['reportCommit'])
        self.assertEqual(snapshot['metrics']['rules'], len(rules))
        self.assertFalse(snapshot['git']['live'])
        self.assertIsNone(snapshot['git']['dirty'])
        self.assertIsNone(snapshot['localRun'])
        # Closing the last review must not make the dashboard inventory fail.
        batches = [status.RULE_ID.findall(t['scope']) for t in tasks.values()
                   if t['id'].startswith('KB-') and t['id'][3:].isdigit()]
        ids = [ident for group in batches for ident in group]
        self.assertTrue(batches and all(8 <= len(group) <= 10 for group in batches))
        self.assertEqual(len(ids), len(set(ids)))

    def test_done_requires_evidence(self):
        with TemporaryDirectory() as folder:
            base = Path(folder)
            for name in ('BASIS.json','CHECKS.csv'):
                (base / name).write_bytes((status.PROJECT / name).read_bytes())
            rows = status.csv_rows(status.PROJECT / 'TASKS.csv', status.TASK_FIELDS)
            candidate = next(row for row in rows if row['status'] == 'done')
            candidate['evidence'] = ''
            with (base / 'TASKS.csv').open('w', encoding='utf-8', newline='') as f:
                writer = csv.DictWriter(f, status.TASK_FIELDS)
                writer.writeheader()
                writer.writerows(rows)
            with patch.object(status,'PROJECT',base):
                with self.assertRaisesRegex(status.ProjectError,'không hoàn tất nếu thiếu chứng cứ'):
                    status.read_state()

    def test_untrusted_data_cannot_end_the_embedded_payload(self):
        html = status.html({'label': '</script><img src=x>', 'controls': 'A\u2028B'})
        tag = '<script type="application/json" id="project-snapshot">'
        payload = html.split(tag,1)[1].split('</script>',1)[0]
        self.assertEqual(json.loads(payload)['label'], '</script><img src=x>')
        self.assertNotIn('<img',payload)
        self.assertNotIn('\u2028',payload)
        with self.assertRaises(status.ProjectError):
            status.safe_evidence('../../outside.txt','test')

    def test_duplicate_key_is_order_insensitive_only_for_boolean_children(self):
        children = [{'op':'fact','value':1},{'op':'fact','value':2}]
        self.assertEqual(status.canonical({'op':'or','args':children}),
                         status.canonical({'op':'or','args':children[::-1]}))
        self.assertNotEqual(status.canonical({'op':'other','args':children}),
                            status.canonical({'op':'other','args':children[::-1]}))
