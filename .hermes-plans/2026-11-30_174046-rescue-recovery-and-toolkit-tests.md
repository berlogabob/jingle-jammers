# UNIDCOM Rescue — Post-Crash Resume Plan

Date: 2026-11-30
Mode: plan (implementation only, not executed here)

## Goal
Resume the crashed UNIDCOM rescue by recovering the broken version-control repo and adding an automated test suite to the `wp-static-rescue` toolkit, so both the rescued sites and the reusable tools are verifiable.

## Current context / assumptions

### What was done (authoritative: `UNIDCOM-websites/recovery-status-report.typ`, dated 2026-11-25)
The rescue itself completed before the crash. Five sites were rebuilt to static Hugo in `C:/Users/UNIDCOM-V001/MyHermes/UNIDCOM-websites/`:
- `senses2023.unidcom-iade.pt` — 107 pages, 191 MB media. Close to original.
- `senses2021.unidcom-iade.pt` — close to original.
- `senses.unidcom-iade.pt_Senses25` — partial/approximate design.
- `ddc2021.unidcom-iade.pt` — partial, as archived from the Wayback Machine.
- `radicaldesignist.unidcom-iade.pt` — done, as published (crawl).

Five more were correctly classified "nothing to save" (empty WordPress installs). The open-source toolkit `wp-static-rescue` was distilled (README, `skill/SKILL.md`, 10 tools in `tools/`, examples keep their own helper copies by design, a copy lives in `.claude/skills/wordpress-to-static`). The status report `.typ` and `.pdf` were generated. Nothing was deployed (by design — the report says so).

### What is NOT done / crash residue
1. **`C:/Users/UNIDCOM-V001/MyHermes/UNIDCOM-recreation/.git` is corrupt.** `objects/` has 569 intact files and `HEAD` points at `refs/heads/main`, but `.git/refs/` and `.git/index` are missing, so `git status` fails with `fatal: not a git repository`. The rescued material was never committed. This is the clearest crash residue.
2. **The toolkit has zero automated tests.** The reusable open-source deliverable (`wpsql.py`, `phpser.py`, `wpcommon.py`, `make_portable.py`, `check_links.py`) is unverified — nobody has asserted that the parsers actually parse.
3. **Per-site known gaps** (accepted approximations, NOT crash damage — most are unavoidable):
   - senses2023: forms replaced by a note, pagination missing, 4 test pages omitted.
   - senses2021: registration form missing, external fonts/map absent.
   - senses25: spacing/animations/rotating headline not faithful, 7 demo blog posts + proceedings page omitted.
   - ddc2021: 2 banner images never archived, blog posts not archived, Google fonts unavailable (source was down when archived).
   - radicaldesignist: search/comment forms do not work, 3 theme files were unretrievable.
4. **`projects/senses25` is empty** (the empty-install project) and does not follow the `01_raw_dump` / `02_extracted` / `03_hugo_site` convention. Low priority.
5. Hugo `v0.166.0-extended` is installed and on PATH.

### Assumptions
- The crash happened right after the status report was generated (last file mtime 2026-11-25 16:40); the five rescues are intact on disk.
- The user's priority is the open-source toolkit (per their stated goal), so P1 is the toolkit test suite. Adjust if they want the per-site partials finished instead.

## Architecture / proposed approach
Two independent workstreams, each bite-sized:
- **P0 — Version control:** recover the intact-but-unreferenced git objects in `UNIDCOM-recreation` so history survives; fall back to a fresh commit if recovery is not feasible.
- **P1 — Toolkit tests:** add a `tests/` suite to `wp-static-rescue` covering the pure parsers (phpser, wpsql, wpcommon) and one end-to-end integration test for `make_portable`. Use stdlib `pytest`-free assertions where possible, but pytest is fine. No new dependencies.

## Step-by-step tasks

### P0 — Recover the broken git repo
**Task P0.1 — Diagnose, confirm the diagnosis.**
```bash
cd C:/Users/UNIDCOM-V001/MyHermes/UNIDCOM-recreation
git fsck --full --no-reflogs
```
Expected: prints dangling commits/trees (e.g. `dangling commit <40-hex>`). Confirms objects survive.

**Task P0.2 — Recover refs.**
Take the tip commit hash from P0.1 (`dangling commit <HASH>`) and restore the missing branch:
```bash
git update-ref refs/heads/main <HASH>
git log --oneline | head
```
Expected: `git log` lists the recovered history; `git status` no longer errors.

**Task P0.3 — If P0.2 fails (no single reachable tip), recover by force.**
```bash
# find the commit with no children
for c in $(git fsck --full 2>/dev/null | awk '/dangling commit/{print $3}'); do
  echo "$c $(git rev-list --parents $c | wc -l)"
done | sort -n | head -1
```
Then `git update-ref refs/heads/main <that-hash>`. If even this yields nothing recoverable, accept a fresh commit (history lost, but material preserved):
```bash
rm -rf .git && git init -b main && git add -A && git commit -m "Rescue material as recovered from crashed session"
```

### P1 — Toolkit test suite (TDD per task)
Create `C:/Users/UNIDCOM-V001/MyHermes/wp-static-rescue/tests/`. Run everything from the repo root with:
```bash
python -m pytest tests/ -q
```
(The tools import each other with bare `import wpsql`, so tests must run with the `tools/` dir on the path — run pytest from `wp-static-rescue/` with `PYTHONPATH=tools`, or add a tiny `conftest.py` in `tests/` that appends `../tools`.)

**Task P1.1 — `tests/test_phpser.py` (write failing, expect failures, then it passes).**
Create the file with the cases below, run `pytest test_phpser.py` (expect failures), confirm.
```python
from phpser import unserialize

def test_int():
    assert unserialize("i:42;") == 42

def test_string_utf8():
    assert unserialize('s:5:"hello";') == "hello"

def test_null_and_bool():
    assert unserialize("N;") is None
    assert unserialize("b:1;") is True
    assert unserialize("b:0;") is False

def test_double():
    assert unserialize("d:3.14;") == 3.14

def test_array():
    assert unserialize('a:2:{s:1:"a";i:1;s:1:"b";i:2;}') == {"a": 1, "b": 2}

def test_object():
    assert unserialize('O:8:"stdClass":1:{s:4:"x";i:5;}') == {"x": 5}
```
Commit on pass.

**Task P1.2 — `tests/test_wpsql.py`.**
```python
import wpsql

DUMP = (
"-- WordPress database dump\n"
"CREATE TABLE `twdkxiv8d_options` (`option_id` bigint, `option_name` text, `option_value` text);\n"
"INSERT INTO `twdkxiv8d_options` VALUES (1,'siteurl','http://example.org');\n"
"INSERT INTO `twdkxiv8d_options` VALUES (2,'admin','a\\'b');\n"   # escaped quote in the dump
"CREATE TABLE `twdkxiv8d_posts` (`ID` bigint, `post_type` text, `post_status` text, `post_name` text);\n"
"INSERT INTO `twdkxiv8d_posts` VALUES (1,'page','publish','about');\n"
"INSERT INTO `twdkxiv8d_posts` VALUES (2,'post','draft','hello');\n"
)

def test_columns():
    cols = wpsql.columns(DUMP, "twdkxiv8d_options")
    assert "option_name" in cols

def test_rows_unescapes_quote_and_newline():
    rows = wpsql.rows(DUMP, "twdkxiv8d_options")
    assert rows[1][2] == "a'b"                       # \' -> '
    nl = wpsql.rows("INSERT INTO `twdkxiv8d_options` VALUES (9,'x','a\\nb');\n", "twdkxiv8d_options")
    assert nl[0][2] == "a\nb"                         # \\n -> newline

def test_table_returns_dicts():
    posts = wpsql.table(DUMP, "twdkxiv8d_posts")
    assert {p["ID"] for p in posts} == {"1", "2"}
    assert posts[0]["post_status"] == "publish"
```
Commit on pass.

**Task P1.3 — `tests/test_wpcommon.py`.**
```python
from wpcommon import esc, wpautop, parse_blocks, acf_rows, Site

def test_esc_no_double_encode():
    assert esc('<b>"x"</b>') == "&lt;b&gt;&quot;x&quot;&lt;/b&gt;"

def test_wpautop_paragraphs():
    assert wpautop("hello\nworld") == "<p>hello<br />\nworld</p>"

def test_parse_blocks_nesting():
    out = parse_blocks("<!-- wp:paragraph -->Hello<!-- /wp:paragraph -->")
    assert out[0]["name"] == "paragraph"
    assert out[0]["children"] == ["Hello"]

def test_acf_rows_flattened():
    rows = acf_rows({"x": "2", "x_0_a": "1", "x_1_a": "2"}, "x")
    assert len(rows) == 2 and rows[0]["a"] == "1"

def test_site_loads_and_filters():
    dump = (
      "CREATE TABLE `twdkxiv8d_options` (`option_id` bigint, `option_name` text, `option_value` text);\n"
      "INSERT INTO `twdkxiv8d_options` VALUES (1,'siteurl','http://example.org');\n"
      "CREATE TABLE `twdkxiv8d_posts` (`ID` bigint, `post_type` text, `post_status` text, `post_name` text);\n"
      "INSERT INTO `twdkxiv8d_posts` VALUES (1,'page','publish','about');\n"
      "INSERT INTO `twdkxiv8d_posts` VALUES (2,'post','draft','hello');\n"
    )
    site = Site(dump)
    assert site.option("siteurl") == "http://example.org"
    assert [p["post_name"] for p in site.published("page")] == ["about"]
```
Commit on pass.

**Task P1.4 — `tests/test_make_portable.py` (integration; runs the real script).**
```python
import subprocess, sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1] / "tools"

def test_make_portable_rewrites_internal_makes_external_relative(tmp_path):
    src = tmp_path / "src"
    (src / "sub").mkdir(parents=True)
    (src / "sub" / "index.html").write_text(
        '<a href="http://example.org/sub/page.html">x</a><a href="http://other.org/z">ext</a>',
        encoding="utf-8")
    (src / "sub" / "page.html").write_text("body", encoding="utf-8")
    dst = tmp_path / "dst"
    r = subprocess.run(
        [sys.executable, "-I", "-X", "utf8", "make_portable.py",
         str(src), str(dst), "--host", "example.org"],
        cwd=TOOLS, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    out = (dst / "sub" / "index.html").read_text(encoding="utf-8")
    assert "sub/page.html" in out        # internal link -> relative
    assert "other.org" in out            # external link preserved
```
Commit on pass.

**Task P1.5 — `conftest.py` so the bare imports resolve.**
`C:/Users/UNIDCOM-V001/MyHermes/wp-static-rescue/tests/conftest.py`:
```python
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
```
Run `python -m pytest tests/ -q` from the repo root; expect all green. Commit.

### P2 (optional) — Verify the rescued sites still build
Only if the user wants a build gate. For each site under `UNIDCOM-websites/*/`:
```bash
cd C:/Users/UNIDCOM-V001/MyHermes/UNIDCOM-websites/<site>
hugo --quiet --baseUrl http://localhost/ -s hugo-source build -d /tmp/hugo-verify/<site> 2>&1 | tail
```
Expected: exit 0 and the site's known page count (e.g. senses2023 ≈ 107). Failures here feed P3.

## Tests / validation
- P0: `git log --oneline` shows recovered history; `git status` returns cleanly.
- P1: `python -m pytest tests/ -q` returns `N passed` with zero failures, run from `wp-static-rescue/`.
- P2 (optional): each `hugo build` exits 0 with the expected page count.
Follow TDD per P1.1–P1.4: write the file first (asserts fail), then it passes, then commit.

## Risks, tradeoffs, and open questions
- **P0 scope:** recovering 569 objects preserves history but `git update-ref` on a dangling tip may not reconstruct the full branch if the crash split history. If recovery is partial, a fresh commit (P0.3 fallback) loses history but keeps material. Judgment call — recover first.
- **Per-site partials (P3):** several gaps are unavoidable (Google Fonts hotlinking, banner images never archived, down source servers). Do not budget time to "fix" these without the user confirming they matter now.
- **Tests vs. real dumps:** the fixtures in P1.2/P1.3 are minimal and will not cover every MySQL escape or ACF layout. They verify the core path; add cases as real regressions appear.
- **Open question:** is the priority (a) crash recovery + toolkit tests as above, or (b) finishing specific per-site gaps? If (b), which sites and which gaps are in scope — some are intentionally out of scope in the report.
