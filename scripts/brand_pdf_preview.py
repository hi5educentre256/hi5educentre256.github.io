# Hi5 Education Centre PDF branding preview: preserves source files and writes separate branded copies.
from pathlib import Path
import fitz

SOURCES = [
    Path("Nursery/Baby-Class/Lesson-Notes/Hi5 READING BABY NOTES  TERM 1 2026.pdf"),
    Path("Nursery/Baby-Class/Lesson-Notes/baby English notes I-III.pdf"),
]

TITLE = "HI5 EDUCATION CENTRE"
MOTTO = "Learn Today, Lead Tomorrow"
EMAIL = "Email: hi5educentre256@gmail.com"

def brand_pdf(source: Path) -> None:
    if not source.is_file():
        raise FileNotFoundError(f"Source PDF not found: {source}")

    output = Path("branded-preview") / f"{source.stem} - BRANDED PREVIEW.pdf"
    output.parent.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(source)
    if doc.is_encrypted:
        raise RuntimeError(f"Encrypted PDF; refusing to modify it: {source}")

    for index, page in enumerate(doc):
        rect = page.rect
        if index == 0:
            page.insert_text((36, 23), TITLE, fontname="hebo", fontsize=13,
                             color=(0.08, 0.18, 0.34), overlay=True)
            page.insert_text((36, 38), MOTTO, fontname="heit", fontsize=8.5,
                             color=(0.25, 0.30, 0.38), overlay=True)
        page.draw_line(fitz.Point(36, rect.height - 27),
                       fitz.Point(rect.width - 36, rect.height - 27),
                       color=(0.65, 0.69, 0.74), width=0.5, overlay=True)
        page.insert_text((36, rect.height - 14), EMAIL, fontname="helv",
                         fontsize=7, color=(0.12, 0.18, 0.25), overlay=True)

    doc.set_metadata({
        **doc.metadata,
        "title": f"Hi5 Education Centre - {source.stem}",
        "author": "Hi5 Education Centre",
        "subject": "Hi5 Education Centre branded learning material",
    })
    doc.save(output, garbage=4, deflate=True)
    page_count = len(doc)
    doc.close()

    check = fitz.open(output)
    if len(check) != page_count:
        raise RuntimeError(f"Page-count validation failed for {output}")
    print(f"Created {output} ({len(check)} pages)")
    check.close()

def main():
    for source in SOURCES:
        brand_pdf(source)

if __name__ == "__main__":
    main()
