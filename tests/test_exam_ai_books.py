# -*- coding: utf-8 -*-
"""Unit tests for exam-ai course-book grouping and legacy AI deck migration.

Run: python tests/test_exam_ai_books.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER = ROOT / "exam-ai" / "server.py"


def load_server():
    spec = importlib.util.spec_from_file_location("examai_server_test", SERVER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class FakeAPI:
    """In-memory stand-in for the Memory Lab /api/v1 endpoints used by exam-ai."""

    def __init__(self):
        self.decks = []
        self.cards = []
        self.next_deck = 1
        self.next_card = 1

    def __call__(self, method, path, data=None, timeout=60):
        if path == "/decks" and method == "GET":
            return [dict(d) for d in self.decks]
        if path == "/decks" and method == "POST":
            d = {
                "id": self.next_deck,
                "parentId": data.get("parentId", 0),
                "name": data["name"],
                "description": data.get("description", ""),
                "cardCount": 0,
            }
            self.next_deck += 1
            self.decks.append(d)
            return d
        if path.startswith("/decks/") and method == "PUT":
            did = int(path.split("/")[2])
            d = next(x for x in self.decks if x["id"] == did)
            d.update({"name": data["name"], "description": data.get("description", ""),
                      "parentId": data["parentId"]})
            return d
        if path.startswith("/decks/") and method == "DELETE":
            did = int(path.split("/")[2])
            if any(c["deckId"] == did for c in self.cards):
                raise RuntimeError("deck still has cards")
            self.decks = [x for x in self.decks if x["id"] != did]
            return None
        if path == "/cards" and method == "POST":
            c = {"id": self.next_card, "deckId": data["deckId"]}
            self.next_card += 1
            self.cards.append(c)
            return c
        raise AssertionError((method, path))


def question(n=3):
    return [{"no": i + 1, "stem": "题干", "options": ["A1", "B1", "C1", "D1"],
             "answer": "A", "explanation": "解析", "ref": "ref"} for i in range(n)]


def test_subject_mapping():
    m = load_server()
    cases = [
        ({"source_name": "操作系统", "file": "操作系统原理-精讲（重构版）.docx"}, "操作系统"),
        ({"source_name": "计算机网络", "file": "计算机网络-精讲图解（考试版）.docx"}, "计算机网络"),
        ({"source_name": "深度学习", "file": "深度学习-精讲图解.docx"}, "深度学习"),
        ({"source_name": "操作系统原理-精讲（重构版）.docx",
          "file": "操作系统原理-精讲（重构版）.docx"}, "操作系统"),
        ({"source_name": "Java程序设计", "file": "Java程序设计-第2章.pdf"}, "Java程序设计"),
        ({"source_name": "", "file": ""}, "综合"),
    ]
    for source, expected in cases:
        assert m.subject_for_source(source) == expected, (source, m.subject_for_source(source))

    # A 深度学习 chapter whose topic mentions 线性代数 must stay under 深度学习.
    desc = ("AI 出题｜来源：知识库「深度学习」/ 深度学习-精讲图解.docx｜范围：第 2 章 "
            "预备知识：张量、线性代数与自动求导｜主题：张量、线性代数｜10 题")
    assert m.subject_from_description(desc) == "深度学习"


def test_save_cards_groups_by_course():
    m = load_server()
    fake = FakeAPI()
    m.mem = fake
    for source_name, topic in [("计算机网络", "IP 地址"), ("操作系统", "死锁"),
                               ("深度学习", "张量、线性代数")]:
        source = {"source_name": source_name, "file": source_name + ".docx",
                  "label": "知识库「%s」/ %s.docx" % (source_name, source_name)}
        root, child, ids = m.save_cards(source, topic, [{"point": "考点"}], question(), 3)
        assert root["name"] == source_name
        assert child["parentId"] == root["id"]
        assert child["name"].startswith("AI 出题 · ")
        assert len(ids) == 3
    roots = [d["name"] for d in fake.decks if d["parentId"] == 0]
    assert sorted(roots) == sorted(["操作系统", "计算机网络", "深度学习"]), roots
    assert not any(d["name"] == m.LEGACY_AI_ROOT_NAME for d in fake.decks)


def test_legacy_migration_idempotent():
    m = load_server()
    fake = FakeAPI()
    m.mem = fake
    legacy = fake("POST", "/decks", {"name": m.LEGACY_AI_ROOT_NAME, "parentId": 0,
                                     "description": "old"})
    rows = [
        ("12-19 11:50 · 进程与线程 · 10题",
         "知识库「操作系统」/ 操作系统原理-精讲（重构版）.docx"),
        ("12-19 13:02 · IP 地址 · 15题",
         "知识库「计算机网络」/ 计算机网络-精讲图解（考试版）.docx"),
        ("12-22 20:45 · 张量、线性代数与自动求导 · 10题",
         "知识库「深度学习」/ 深度学习-精讲图解.docx"),
    ]
    for name, src in rows:
        child = fake("POST", "/decks", {
            "name": name, "parentId": legacy["id"],
            "description": "AI 出题｜来源：%s｜主题：x｜10 题" % src,
        })
        for _ in range(3):
            fake("POST", "/cards", {"deckId": child["id"], "front": "q", "back": "a"})

    res = m.migrate_legacy_ai_decks()
    assert res["moved"] == 3 and res["removed"] is True, res
    roots = {d["name"] for d in fake.decks if d["parentId"] == 0}
    assert roots == {"操作系统", "计算机网络", "深度学习"}, roots
    assert not any(d["name"] == m.LEGACY_AI_ROOT_NAME for d in fake.decks)
    # 深度学习 stays 深度学习 (not 线性代数 from the topic text).
    deep = next(d for d in fake.decks if d["name"] == "深度学习")
    assert any(d["parentId"] == deep["id"] and "张量、线性代数" in d["name"] for d in fake.decks)

    again = m.migrate_legacy_ai_decks()
    assert again == {"moved": 0, "removed": False}, again


if __name__ == "__main__":
    test_subject_mapping()
    test_save_cards_groups_by_course()
    test_legacy_migration_idempotent()
    print("exam-ai book grouping tests: PASS")
