"""
Convert MAJOR_PROJECT_REPORT.md → MAJOR_PROJECT_REPORT.docx
Formatting spec (AITR CSE AI&ML):
  - Font: Times New Roman throughout
  - Chapter Heading  : 16 pt, ALL CAPS, Bold
  - Main Heading     : 14 pt, ALL CAPS, Bold
  - Sub Heading      : 12 pt, Title Case, Bold
  - Body             : 12 pt, 1.5 line spacing, 6 pt para spacing
  - Margins          : Left 1.5 in, Right/Top/Bottom 1 in
  - Cover colour     : Royal Blue #002366
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
SCRIPT_DIR = Path(__file__).parent
MD_PATH = SCRIPT_DIR / "MAJOR_PROJECT_REPORT.md"
OUT_PATH = SCRIPT_DIR / "MAJOR_PROJECT_REPORT.docx"

ROYAL_BLUE = RGBColor(0x00, 0x23, 0x66)
BLACK = RGBColor(0x00, 0x00, 0x00)
FONT_NAME = "Times New Roman"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def set_margins(doc: Document) -> None:
    for section in doc.sections:
        section.left_margin = Inches(1.5)
        section.right_margin = Inches(1.0)
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)


def _run_font(run, size_pt: int, bold: bool = False, italic: bool = False,
              color: RGBColor = BLACK) -> None:
    run.font.name = FONT_NAME
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color


def _para_spacing(para, line_rule=WD_LINE_SPACING.ONE_POINT_FIVE,
                  before_pt: int = 0, after_pt: int = 6) -> None:
    pf = para.paragraph_format
    pf.line_spacing_rule = line_rule
    pf.space_before = Pt(before_pt)
    pf.space_after = Pt(after_pt)


def add_chapter_heading(doc: Document, text: str) -> None:
    """16 pt, ALL CAPS, Bold, centred, Royal Blue."""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _para_spacing(para, before_pt=18, after_pt=12)
    run = para.add_run(text.upper())
    _run_font(run, 16, bold=True, color=ROYAL_BLUE)


def add_main_heading(doc: Document, text: str) -> None:
    """14 pt, ALL CAPS, Bold, left."""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.LEFT
    _para_spacing(para, before_pt=12, after_pt=6)
    run = para.add_run(text.upper())
    _run_font(run, 14, bold=True)


def add_sub_heading(doc: Document, text: str) -> None:
    """12 pt, Title Case, Bold, left."""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.LEFT
    _para_spacing(para, before_pt=8, after_pt=4)
    run = para.add_run(text.title())
    _run_font(run, 12, bold=True)


def add_body(doc: Document, text: str, bold_inline: bool = False) -> None:
    """12 pt, Times New Roman, 1.5 spacing."""
    if not text.strip():
        return
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    _para_spacing(para)
    # Handle inline **bold** and `code`
    _add_inline_runs(para, text)


def _add_inline_runs(para, text: str) -> None:
    """Parse **bold**, *italic*, and `code` inline markers and add runs."""
    # Split on bold/italic/code markers
    pattern = re.compile(r'(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)')
    parts = pattern.split(text)
    for part in parts:
        if part.startswith('**') and part.endswith('**'):
            run = para.add_run(part[2:-2])
            _run_font(run, 12, bold=True)
        elif part.startswith('*') and part.endswith('*'):
            run = para.add_run(part[1:-1])
            _run_font(run, 12, italic=True)
        elif part.startswith('`') and part.endswith('`'):
            run = para.add_run(part[1:-1])
            run.font.name = "Courier New"
            run.font.size = Pt(11)
        else:
            if part:
                run = para.add_run(part)
                _run_font(run, 12)


def add_bullet(doc: Document, text: str) -> None:
    para = doc.add_paragraph(style="List Bullet")
    _para_spacing(para, before_pt=2, after_pt=2)
    _add_inline_runs(para, text)


def add_numbered(doc: Document, text: str) -> None:
    para = doc.add_paragraph(style="List Number")
    _para_spacing(para, before_pt=2, after_pt=2)
    _add_inline_runs(para, text)


def add_code_block(doc: Document, lines: list[str]) -> None:
    for line in lines:
        para = doc.add_paragraph()
        run = para.add_run(line)
        run.font.name = "Courier New"
        run.font.size = Pt(10)
        pf = para.paragraph_format
        pf.left_indent = Inches(0.5)
        pf.space_before = Pt(0)
        pf.space_after = Pt(0)
        pf.line_spacing_rule = WD_LINE_SPACING.SINGLE


def add_table_from_md(doc: Document, rows: list[list[str]]) -> None:
    if len(rows) < 1:
        return
    # Remove separator row (---|---| style)
    data_rows = [r for r in rows if not all(re.match(r'^[-:]+$', c.strip()) for c in r if c.strip())]
    if not data_rows:
        return
    ncols = max(len(r) for r in data_rows)
    table = doc.add_table(rows=len(data_rows), cols=ncols)
    table.style = "Table Grid"
    for i, row in enumerate(data_rows):
        for j, cell_text in enumerate(row):
            if j >= ncols:
                break
            cell = table.rows[i].cells[j]
            cell.text = ""
            p = cell.paragraphs[0]
            run = p.add_run(cell_text.strip())
            run.font.name = FONT_NAME
            run.font.size = Pt(11)
            if i == 0:
                run.font.bold = True
    doc.add_paragraph()  # spacing after table


# ---------------------------------------------------------------------------
# Heading level detection
# ---------------------------------------------------------------------------

def heading_level(line: str):
    """Return (level, text) for markdown headings, or None."""
    m = re.match(r'^(#{1,6})\s+(.*)', line)
    if m:
        return len(m.group(1)), m.group(2).strip()
    return None


# ---------------------------------------------------------------------------
# Main parser
# ---------------------------------------------------------------------------

def parse_and_build(md_text: str, doc: Document) -> None:
    lines = md_text.splitlines()
    i = 0
    table_buffer: list[list[str]] = []

    def flush_table():
        nonlocal table_buffer
        if table_buffer:
            add_table_from_md(doc, table_buffer)
            table_buffer = []

    in_code_block = False
    code_lines: list[str] = []
    in_blockquote = False

    while i < len(lines):
        line = lines[i]

        # ── Blockquote (formatting note at top) ──────────────────────────
        if line.startswith('>'):
            flush_table()
            text = line.lstrip('> ').strip()
            para = doc.add_paragraph()
            run = para.add_run(text)
            _run_font(run, 11, italic=True, color=RGBColor(0x44, 0x44, 0x44))
            pf = para.paragraph_format
            pf.left_indent = Inches(0.5)
            pf.space_after = Pt(4)
            i += 1
            continue

        # ── Code fences ───────────────────────────────────────────────────
        if line.strip().startswith('```'):
            if not in_code_block:
                flush_table()
                in_code_block = True
                code_lines = []
            else:
                in_code_block = False
                add_code_block(doc, code_lines)
                code_lines = []
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        # ── Table rows ────────────────────────────────────────────────────
        if line.strip().startswith('|'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            table_buffer.append(cells)
            i += 1
            continue
        else:
            flush_table()

        # ── Horizontal rule ───────────────────────────────────────────────
        if re.match(r'^---+$', line.strip()):
            doc.add_paragraph()
            i += 1
            continue

        # ── Headings ──────────────────────────────────────────────────────
        h = heading_level(line)
        if h:
            level, text = h
            # Strip any markdown formatting from heading text
            text = re.sub(r'\*+([^*]+)\*+', r'\1', text)
            if level == 1:
                add_chapter_heading(doc, text)
            elif level == 2:
                add_main_heading(doc, text)
            elif level == 3:
                add_sub_heading(doc, text)
            else:
                add_sub_heading(doc, text)
            i += 1
            continue

        # ── Bullet lists ──────────────────────────────────────────────────
        m = re.match(r'^(\s*[-*+])\s+(.*)', line)
        if m:
            add_bullet(doc, m.group(2))
            i += 1
            continue

        # ── Numbered lists ────────────────────────────────────────────────
        m = re.match(r'^\s*\d+\.\s+(.*)', line)
        if m:
            add_numbered(doc, m.group(1))
            i += 1
            continue

        # ── Blank line ────────────────────────────────────────────────────
        if line.strip() == '':
            i += 1
            continue

        # ── Normal paragraph ──────────────────────────────────────────────
        add_body(doc, line.strip())
        i += 1

    flush_table()


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def main() -> None:
    if not MD_PATH.exists():
        print(f"ERROR: {MD_PATH} not found", file=sys.stderr)
        sys.exit(1)

    md_text = MD_PATH.read_text(encoding="utf-8")

    doc = Document()
    set_margins(doc)

    # Set default body style
    style = doc.styles["Normal"]
    style.font.name = FONT_NAME
    style.font.size = Pt(12)

    parse_and_build(md_text, doc)

    doc.save(str(OUT_PATH))
    print(f"Saved: {OUT_PATH}")


if __name__ == "__main__":
    main()
