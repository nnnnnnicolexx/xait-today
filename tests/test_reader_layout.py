"""Check the reader against real archives and small presentation edge cases."""

from collections import defaultdict
from html import escape
from html.parser import HTMLParser
import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("xait_reader", ROOT / "xait.py")
xait = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(xait)


class ReaderPage(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.tags = defaultdict(list)
        self.chapters = []
        self.months = {}
        self.month = None
        self.in_chapters = False
        self.feed(markup)
        self.close()

    def handle_starttag(self, tag, attrs):
        node = dict(attrs)
        self.tags[tag].append(node)
        classes = node.get("class", "").split()
        if tag == "nav":
            self.in_chapters = "reading-nav" in classes
        if tag == "a" and self.in_chapters:
            self.chapters.append(node["href"])
        if "archive-month" in classes:
            self.month = node["id"]
            self.months[self.month] = []
        if "sidebar-link" in classes:
            self.months[self.month].append(node["href"])

    def handle_endtag(self, tag):
        if tag == "nav":
            self.in_chapters = False
        if tag == "div":
            self.month = None


class ReaderLayoutTests(unittest.TestCase):
    def test_every_archive_and_home(self):
        issues = xait.load_issues()
        dates = [issue["date"] for issue in issues]
        template = xait.TEMPLATE_PATH.read_text(encoding="utf-8")
        catalogs = xait.load_language_catalogs(required=True)
        roles = {"table": "table", "thead": "rowgroup", "tbody": "rowgroup",
                 "tr": "row", "th": "columnheader", "td": "cell"}
        for index, issue in enumerate(issues + [issues[-1]]):
            home = index == len(issues)
            day = issue["date"]
            with self.subTest(day=day, home=home):
                markup = xait._render_page(template, issue, dates, home, catalogs)
                page = ReaderPage(markup)
                # Missing-board notices must be readable without expanding details.
                tagline = '<p class="tagline">{}</p>'.format(xait._escape_text(issue["tagline"]))
                self.assertEqual(markup.count(tagline), 1)
                header_end = markup.index("</div>", markup.index('<div class="issue-header">'))
                self.assertTrue(markup[header_end + len("</div>"):].lstrip().startswith(tagline))
                nodes = [node for group in page.tags.values() for node in group]
                self.assertNotIn("style", page.tags)
                self.assertFalse(any("style" in node for node in nodes))
                policy, = [m["content"] for m in page.tags["meta"] if m.get("http-equiv") == "Content-Security-Policy"]
                self.assertIn("style-src 'self'", [part.strip() for part in policy.split(";")])

                ids = [node["id"] for node in nodes if "id" in node]
                self.assertEqual(len(ids), len(set(ids)))
                self.assertEqual(issue["schemaVersion"] == 2, "today-brief" in ids)
                targets = ["#" + key for key in ids if key.startswith("module-") or key == "today-brief"]
                self.assertCountEqual(targets, page.chapters)

                tabs = [b for b in page.tags["button"] if b.get("aria-controls", "").startswith("month-")]
                self.assertCountEqual(page.months.keys(), [b["aria-controls"] for b in tabs])
                self.assertEqual(["month-" + day[:7]], [b["aria-controls"] for b in tabs if b["aria-pressed"] == "true"])
                prefix = "archive/" if home else "../../archive/"
                expected = defaultdict(list)
                for date in reversed(dates):
                    expected["month-" + date[:7]].append(prefix + date + "/")
                self.assertEqual(expected, page.months)
                current = [a["href"] for a in page.tags["a"] if a.get("aria-current") == "page"]
                self.assertEqual([prefix + day + "/"], current)

                for tag, role in roles.items():
                    self.assertTrue(all(n.get("role") == role for n in page.tags[tag]), tag)
                self.assertTrue(all(th.get("scope") == "col" for th in page.tags["th"]))
                self.assertTrue(all(td.get("data-label") or "colspan" in td for td in page.tags["td"]))

    def test_meter_scales_each_numeric_column_and_preserves_missing_values(self):
        table = {"id": "github-trending", "columns": ["今日增长", "Star", "简介"],
                 "rows": [["+2,000", "30", "3"], [{"text": "1,000"}, "100", "4"],
                          ["1", "0", "5"], ["—", "12,34", "6"]]}
        for rows, expected in [(table["rows"], ["10", "3", "5", "10", "1", "0"]), ([["0", "—", ""]], ["0"])]:
            markup = xait._render_table(dict(table, rows=rows))
            page = ReaderPage(markup)
            self.assertEqual(expected, [n["data-meter"] for n in page.tags["span"] if "data-meter" in n])
            self.assertIn("—", markup)

    def test_save_label_escapes_project_name(self):
        name = 'A "quoted" <project> & more'
        button = xait._save_project_button(name, "https://github.com/example/project", "github-trending", "2026-10-07")
        self.assertIn('aria-label="收藏 ' + escape(name) + '"', button)
        self.assertEqual("收藏 " + name, ReaderPage(button).tags["button"][0]["aria-label"])

    def test_news_and_descriptions_are_never_clamped_or_truncated(self):
        css = (ROOT / "site" / "assets" / "app.css").read_text(encoding="utf-8")
        js = (ROOT / "site" / "assets" / "app.js").read_text(encoding="utf-8")
        self.assertNotIn("line-clamp", css)
        self.assertNotIn("text-overflow: ellipsis", css)
        self.assertNotIn("compact-source", css)
        self.assertNotIn("compact-source", js)
