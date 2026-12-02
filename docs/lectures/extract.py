"""把讲义 PDF/PPTX 抽取为纯文本，供知识图谱整理使用。"""

import os
import re
import zipfile
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
RAW_ALGO = ROOT / "raw-algo"
OUT = ROOT / "extracted"
OUT.mkdir(exist_ok=True)

# 去重后的数据结构讲义（按章节顺序）
DS_FILES = [
    "第1章-线性表-完整版本.pdf",
    "第2章-栈与队列.pdf",
    "第3章-串.pdf",
    "第4章-树.pdf",
    "第5章-不相交集.pdf",
    "第6章-图.pdf",
    "prim.pdf",
    "DijkstraPQ.pdf",
    "EulerCircle.pdf",
]


def pdf_text(path: Path) -> str:
    reader = PdfReader(str(path))
    chunks = []
    for index, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception as exc:  # noqa: BLE001
            text = f"[抽取失败] {exc}"
        chunks.append(f"\n--- page {index} ---\n{text}")
    return "".join(chunks)


def pptx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as archive:
        slide_names = sorted(
            (name for name in archive.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", name)),
            key=lambda name: int(re.search(r"slide(\d+)\.xml", name).group(1)),
        )
        chunks = []
        for name in slide_names:
            xml = archive.read(name).decode("utf-8", errors="ignore")
            texts = re.findall(r"<a:t>(.*?)</a:t>", xml, flags=re.S)
            texts = [re.sub(r"<[^>]+>", "", item).strip() for item in texts]
            texts = [item for item in texts if item]
            chunks.append(f"\n--- slide {name.split('/')[-1]} ---\n" + "\n".join(texts))
        return "".join(chunks)


for name in DS_FILES:
    src = RAW / name
    if not src.exists():
        print("MISSING", src)
        continue
    dst = OUT / f"ds-{src.stem}.txt"
    dst.write_text(pdf_text(src), encoding="utf-8")
    print("PDF", name, len(dst.read_text(encoding="utf-8")))

for src in sorted(RAW_ALGO.rglob("*.pptx")):
    dst = OUT / f"algo-{src.stem}.txt"
    dst.write_text(pptx_text(src), encoding="utf-8")
    print("PPTX", src.name, len(dst.read_text(encoding="utf-8")))
