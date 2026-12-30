# Apply Hi5 branding directly to the two original PDF files.
# A temporary output is validated before replacing each original.
from pathlib import Path
import os
import fitz

SOURCES = [
    Path("Nursery/Baby-Class/Lesson-Notes/Hi5 READING BABY NOTES  TERM 1 2026.pdf"),
    Path("Nursery/Baby-Class/Lesson-Notes/baby English notes I-III.pdf"),
]
TITLE = "HI5 EDUCATION CENTRE"
MOTTO = "Learn Today, Lead Tomorrow"
EMAIL = "hi5educentre256@gmail.com"

def brand_pdf(source: Path) -> None:
    if not source.is_file():
        raise FileNotFoundError(f"Source PDF not found: {source}")

    temp = source.with_name(source.stem + ".hi5-branding-tmp.pdf")
    doc = fitz.open(source)
    if doc.is_encrypted:
        doc.close()
        raise RuntimeError(f"Encrypted PDF; refusing to modify: {source}")

    original_pages = len(doc)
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

    metadata = dict(doc.metadata)
    metadata.update({
        "title": f"Hi5 Education Centre - {source.stem}",
        "author": "Hi5 Education Centre",
        "subject": "Hi5 Education Centre branded learning material",
    })
    doc.set_metadata(metadata)
    doc.save(temp, garbage=4, deflate=True)
    doc.close()

    check = fitz.open(temp)
    valid = len(check) == original_pages and all(len(page.get_text()) >= 0 for page in check)
    check.close()
    if not valid:
        temp.unlink(missing_ok=True)
        raise RuntimeError(f"Validation failed; original left unchanged: {source}")

    os.replace(temp, source)
    print(f"Branded original in place: {source} ({original_pages} pages)")

def main():
    for source in SOURCES:
        brand_pdf(source)

if __name__ == "__main__":
    main()
