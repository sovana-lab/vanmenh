import csv
from collections import Counter
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent


def read(name):
    with (ROOT / name).open(encoding='utf8', newline='') as stream:
        return list(csv.DictReader(stream))


class CoverageInventoryTests(unittest.TestCase):
    def test_chapter_locators_have_distinct_keys_and_bounded_evidence(self):
        rows = read('tan-bien-8-14-coverage-queue-2026-12-15.csv')
        self.assertEqual(len(rows), 102)
        self.assertEqual(Counter(row['chapter'] for row in rows), {'8': 47, '14': 55})
        self.assertEqual(len({row['locator_key'] for row in rows}), 102)
        self.assertEqual(sum(row['status'] == 'locator_cau_truc' for row in rows), 2)
        for section in ('8.14', '14.14'):
            self.assertEqual(sum(row['section'] == section for row in rows), 2)
        for row in rows:
            if row['status'] != 'locator_cau_truc':
                self.assertTrue(row['reviewed_condition'], row['locator_key'])
                self.assertTrue(row['source_outcome_category'], row['locator_key'])
                self.assertTrue(row['remaining_or_blocker'], row['locator_key'])
                self.assertEqual(row['source_role'], 'nhan_dinh_la_so_goc')
        for section in ('8.18', '8.39', '14.23', '14.26'):
            row = next(row for row in rows if row['section'] == section)
            self.assertEqual(row['status'], 'co_doi_chung_browser')
            self.assertIn('real', row['integrated_or_tested'])
        sat = next(row for row in rows if row['section'] == '14.13')
        self.assertEqual(sat['integrated_or_tested'], 'sat_dan_than_real_and_controlled_browser')
        for section in ('8.3',):
            row = next(row for row in rows if row['section'] == section)
            self.assertEqual(row['status'], 'co_doi_chung_browser')
            self.assertIn('controlled_browser_only', row['integrated_or_tested'])
        quang = next(row for row in rows if row['section'] == '14.28')
        self.assertEqual(quang['integrated_or_tested'], 'quang_quy_real_and_controlled_browser')
        for section in ('8.12', '8.29', '14.3', '14.8', '14.25', '14.30'):
            row = next(row for row in rows if row['section'] == section)
            self.assertEqual(row['status'], 'co_tich_hop_mot_phan')
            self.assertEqual(row['integrated_or_tested'], 'offline_synthetic_condition_batch4')

    def test_full_backlog_preserves_every_locator_and_baseline(self):
        matrix = read('tan-bien-locator-status-2026-12-15.csv')
        backlog = read('tan-bien-chapter-backlog-2026-12-15.csv')
        self.assertEqual(len(matrix), 973)
        self.assertEqual({row['locator_key'] for row in matrix}, {row['locator_key'] for row in backlog})
        self.assertEqual(len({row['locator_key'] for row in backlog}), 973)
        missing = {row['section'] for row in backlog if row['queue_state'] == 'blocked_source_missing'}
        self.assertEqual(missing, {'3.2.16', '3.2.17', '3.2.18'})
        baseline = Counter(row['static_citation_status_1b57ae7'] for row in matrix if row['source_status'] == 'heading_present')
        self.assertEqual(baseline, {'chart_reading': 234, 'data_rule': 14, 'dictionary_only': 3,
                                    'citation_only': 3, 'not_cited': 716})


if __name__ == '__main__':
    unittest.main()
