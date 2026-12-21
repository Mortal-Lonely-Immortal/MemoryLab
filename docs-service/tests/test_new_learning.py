import sqlite3
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from deeptutor.new_learning import heatmap, record_event  # noqa: E402


class NewLearningTest(unittest.TestCase):
    def setUp(self):
        self.conn = sqlite3.connect(":memory:")
        self.conn.row_factory = sqlite3.Row

    def tearDown(self):
        self.conn.close()

    def test_doc_read_and_ai_quiz_aggregate(self):
        record_event("doc_read", seconds=300, source="knowledge_base", title="操作系统",
                     event_date="2026-12-19", _conn=self.conn)
        record_event("ai_quiz", seconds=60, questions=10, source="exam-ai", title="死锁",
                     event_date="2026-12-19", _conn=self.conn)
        record_event("doc_read", seconds=60, source="reading", title="教材",
                     event_date="2026-12-20", _conn=self.conn)
        data = heatmap(days=365, today="2026-12-20", _conn=self.conn)
        self.assertEqual(data["days"], 365)
        self.assertEqual([i["date"] for i in data["items"]], ["2026-12-19", "2026-12-20"])
        day1 = data["items"][0]
        self.assertEqual(day1["read_seconds"], 300)
        self.assertEqual(day1["ai_seconds"], 60)
        self.assertEqual(day1["questions"], 10)
        self.assertEqual(day1["value"], 16.0)
        self.assertEqual(data["items"][1]["value"], 1.0)
        s = data["summary"]
        self.assertEqual(s["active_days"], 2)
        self.assertEqual(s["total_read_seconds"] if "total_read_seconds" in s else s["read_seconds"], 360)
        self.assertEqual(s["total_questions"], 10)
        self.assertEqual(s["total_value"], 17.0)

    def test_invalid_events_rejected(self):
        with self.assertRaises(ValueError):
            record_event("unknown", seconds=10, _conn=self.conn)
        with self.assertRaises(ValueError):
            record_event("doc_read", seconds=0, _conn=self.conn)
        with self.assertRaises(ValueError):
            record_event("ai_quiz", seconds=0, questions=0, _conn=self.conn)

    def test_question_weight_and_window(self):
        record_event("ai_quiz", seconds=0, questions=5, event_date="2026-12-19", _conn=self.conn)
        data = heatmap(days=2, today="2026-12-20", _conn=self.conn)
        self.assertEqual(len(data["items"]), 1)
        self.assertEqual(data["items"][0]["value"], 5.0)
        old = heatmap(days=1, today="2026-12-20", _conn=self.conn)
        self.assertEqual(old["items"], [])


if __name__ == "__main__":
    unittest.main()
