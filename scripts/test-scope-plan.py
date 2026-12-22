"""python3 scripts/test-scope-plan.py で実行。外部へのアクセスは不要。"""

from pathlib import Path
import os
import re
import subprocess
import tempfile
import sys
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github/scripts"))
from scope_plan import PAGE_BYTES, PAGE_LINES, LINE_CHARS, _pages, plan, prompt


BASE, HEAD = "b" * 40, "a" * 40
PREFIX = f"git diff --no-ext-diff --no-textconv {BASE}...{HEAD} -- "


class ScopePlan(unittest.TestCase):
    def setUp(self):
        self.files = {
            "migrations/0019_links.sql": {"changes": 11},
            "server/events/links.ts": {"changes": 55},
            "server/menu/links.ts": {"changes": 245},
            "server/menu/routes.ts": {"changes": 2},
            "server/migrations.test.ts": {"changes": 13},
            "src/prep/Links.tsx": {"changes": 206},
            "src/prep/useLinks.ts": {"changes": 165},
            "src/prep/Links.test.tsx": {"changes": 126},
        }
        self.groups = plan(self.files)

    def test_担当を重ねずテストを優先する(self):
        self.assertEqual(self.groups, {
            "storage": ["migrations/0019_links.sql"],
            "api": ["server/events/links.ts", "server/menu/links.ts", "server/menu/routes.ts"],
            "ui": ["src/prep/Links.tsx", "src/prep/useLinks.ts"],
            "regression": ["server/migrations.test.ts", "src/prep/Links.test.tsx"],
        })
        for key, names in {
            "storage": ["server/repo.ts", "server/db/a.ts", "src/ui/state/persist.ts",
                        "src/systems/storage.ts", "src/sync/load.ts", "src/data/saveSchema.ts",
                        "src/hooks/useSync.ts", "src/ui/device/deviceStorage.ts"],
            "api": ["src/api/a.ts", "server/auth.ts", "src/auth/session.ts"],
            "ui": ["src/ui/Welcome.tsx", "web/Main.vue"],
            "regression": ["src/db/__tests__/a.ts", "e2e/ui.spec.ts", "new-file"],
        }.items():
            self.assertEqual(plan(dict.fromkeys(names))[key], sorted(names))

    def test_担当の固定コマンドだけを許可して長い差分を分ける(self):
        for key, names in self.groups.items():
            message, tools = prompt(key, self.groups, BASE, HEAD, self.files)
            self.assertNotIn("\n", message + tools)
            commands = re.findall(r"`([^`]+)`", message)
            for cmd in commands:
                self.assertTrue(cmd.startswith(PREFIX))
            self.assertEqual(tools, "Read,Glob,Grep," + "".join(f"Bash({c})," for c in commands))
            self.assertEqual(" ".join(c[len(PREFIX):] for c in commands).split(), names)
            if key == "api":
                self.assertEqual(len(commands), 3)

    def test_再確認では不足した複数分野だけを渡す(self):
        missing = {key: self.groups[key] for key in ("ui", "regression")}
        message, tools = prompt("retry", missing, BASE, HEAD, self.files)
        for key, names in self.groups.items():
            for name in names:
                self.assertEqual(name in message, key in missing)
                self.assertEqual(name in tools, key in missing)

    def test_全体の確認では非空の各分野の根拠を求める(self):
        groups = dict(self.groups, storage=[])
        with patch("scope_plan._prepare", return_value=["差分"]) as prepare:
            message, tools = prompt("overall", groups, BASE, HEAD, self.files)
            self.assertEqual(prepare.call_count, 3)
        self.assertEqual(tools, "Read,Glob,Grep,")
        self.assertIn("各分野で少なくとも1つ", message)
        self.assertNotIn("migrations/0019_links.sql", message)
        for names in groups.values():
            for name in names:
                self.assertIn(name, message)

    def test_改名の両側を同じ差分で確認する(self):
        files = {"src/new.ts": {"previous_filename": "src/old.ts"}}
        _, tools = prompt("ui", plan(files), BASE, HEAD, files)
        self.assertEqual(tools, f"Read,Glob,Grep,Bash({PREFIX}src/new.ts src/old.ts),")

    def test_全体の確認でも削除分の根拠を読める(self):
        files = {"src/old.ts": {"status": "removed"}, "server/routes.ts": {"status": "modified"}}
        message, tools = prompt("overall", plan(files), BASE, HEAD, files)
        self.assertIn("削除分", message)
        self.assertEqual(tools, f"Read,Glob,Grep,Bash({PREFIX}src/old.ts),")

    def test_大きな差分の全ページを連結すると元の日本語の差分に戻る(self):
        raw = (("長い行" * 5000 + "\r\n") + "改行\n" * 1200 + "末尾").encode()
        pages = list(_pages(raw))
        self.assertGreater(len(pages), 1)
        self.assertEqual(b"".join(pages), raw)
        for page in pages:
            self.assertLessEqual(len(page), PAGE_BYTES)
            lines = page.decode().splitlines()
            self.assertLessEqual(len(lines), PAGE_LINES)
            self.assertTrue(all(len(line) <= LINE_CHARS for line in lines))
        for bad in (b"", b"bad\x00data", b"\xff"):
            with self.assertRaises(ValueError):
                list(_pages(bad))

    def test_固定した版から担当分だけを読み取り専用に分割する(self):
        def git(*args):
            return subprocess.check_output(["git", *args])
        with tempfile.TemporaryDirectory() as tmp:
            old = os.getcwd()
            try:
                os.chdir(tmp)
                git("init", "-q")
                git("config", "user.name", "test")
                git("config", "user.email", "test@example.invalid")
                git("commit", "-qm", "基点", "--allow-empty")
                paths = [f"src/a{i}.ts" for i in range(8)]
                Path("src").mkdir()
                for path in paths:
                    Path(path).write_bytes(("非公開の例" * 500 + "\n").encode())
                Path("src/a0.ts").write_bytes(b"\x00binary")
                Path("outside.md").write_text("担当外の例")
                git("add", ".")
                git("commit", "-qm", "対象")
                base, head = [git("rev-parse", rev).decode().strip() for rev in ("HEAD^", "HEAD")]
                Path(paths[1]).write_text("未保存の例")
                files = {name: {} for name in paths + ["outside.md"]}
                task, tools = prompt("ui", plan(files), base, head, files)
                self.assertEqual(tools, "Read,Glob,Grep,")
                self.assertNotIn("非公開の例", task)
                self.assertNotIn("outside.md", task)
                pages = sorted(Path(".").glob(".review-pages-*/*.txt"))
                self.assertGreater(len(pages), 1)
                for page in pages:
                    self.assertIn(page.as_posix(), task)
                    self.assertEqual(page.stat().st_mode & 0o777, 0o400)
                self.assertEqual(b"".join(page.read_bytes() for page in pages),
                                 git("diff", "--full-index", base+"..."+head, "--", *paths))
                files["src/missing.ts"] = {}
                with self.assertRaises(ValueError):
                    prompt("ui", plan(files), base, head, files)
                files[paths[0]]["previous_filename"] = "../bad"
                with self.assertRaises(ValueError):
                    prompt("ui", plan(files), base, head, files)
            finally:
                os.chdir(old)

    def test_分担の境界をファイル数と変更行の合計で照合する(self):
        names = ["src/save.ts", "src/item.ts", "server/routes.ts", "tests/item.ts"]
        for count, lines, expected in ((4, 799, 0), (4, 800, 4), (7, 7, 0), (8, 8, 4)):
            with self.subTest(count=count, lines=lines), patch("scope_plan._prepare") as prepare:
                paths = names + [f"src/a{i}.ts" for i in range(count - 4)]
                files = {p: {"changes": lines // count + int(i < lines % count)}
                         for i, p in enumerate(paths)}
                prepare.return_value = ["差分"]
                prompt("overall", plan(files), BASE, HEAD, files)
                self.assertEqual(prepare.call_count, expected)

    def test_全体担当には小さな分野と削除も含めて変更前後を渡す(self):
        def git(*args):
            return subprocess.check_output(["git", *args])
        with tempfile.TemporaryDirectory() as tmp:
            old = os.getcwd()
            try:
                os.chdir(tmp)
                git("init", "-q")
                git("config", "user.name", "test")
                git("config", "user.email", "test@example.invalid")
                Path("src").mkdir()
                Path("src/old.ts").write_text("削除前")
                git("add", ".")
                git("commit", "-qm", "基点")
                Path("src/old.ts").unlink()
                Path("src/save.ts").write_text("保存")
                Path("src/story.ts").write_text("変更後\n" * 800)
                git("add", "-A")
                git("commit", "-qm", "変更")
                base, head = [git("rev-parse", rev).decode().strip() for rev in ("HEAD^", "HEAD")]
                files = {"src/old.ts": {"status": "removed"}, "src/story.ts": {"changes": 800},
                         "src/save.ts": {"changes": 1}}
                groups = plan(files)
                task, tools = prompt("overall", groups, base, head, files)
                self.assertEqual(tools, "Read,Glob,Grep,")
                self.assertIn("各分野で少なくとも1つ", task)
                self.assertNotIn("削除前", task)
                pages = re.findall(r"\.review-pages-[\w-]+/\d+\.txt", task)
                self.assertEqual(b"".join(Path(p).read_bytes() for p in pages), b"".join(
                    git("diff", "--full-index", base+"..."+head, "--", *names)
                    for names in groups.values() if names))
                files["src/missing.ts"] = {}
                with self.assertRaises(ValueError):
                    prompt("overall", plan(files), base, head, files)
            finally:
                os.chdir(old)

    def test_不正な版やパスでは依頼を作らない(self):
        with self.assertRaises(ValueError):
            prompt("ui", self.groups, BASE, HEAD + "\n")
        with self.assertRaises(ValueError):
            prompt("retry", {}, BASE, HEAD)
        for bad in ("", "src/a b", "src/*", "../other", "a\nkey=123", "foo),Bash(bar", "x;echo"):
            for files in ({bad: {}}, {"src/a.ts": {"previous_filename": bad}}):
                with self.assertRaises(ValueError):
                    prompt("retry", plan(files), BASE, HEAD, files)


if __name__ == "__main__":
    unittest.main()
