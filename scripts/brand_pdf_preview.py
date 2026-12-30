# Replace the existing Creative Printers header/footer branding in the original PDFs.
# The script uses the detected brand text block rectangles, not guessed page margins.
from pathlib import Path
import os
import fitz

SOURCES = [
    Path("Nursery/Baby-Class/Lesson-Notes/Hi5 READING BABY NOTES  TERM 1 2026.pdf"),
    Path("Nursery/Baby-Class/Lesson-Notes/baby English notes I-III.pdf"),
]
BRAND_TERMS = ("creative printers",)
TITLE = "HI5 EDUCATION CENTRE"
EMAIL = "hi5educentre256@gmail.com"
NAVY = (0.08, 0.18, 0.34)

def brand_rectangles(page, region):
    matches = []
    page_rect = page.rect
    for block in page.get_text("blocks"):
        x0, y0, x1, y1, content = block[:5]
        if not isinstance(content, str):
            continue
        normalized = " ".join(content.lower().split())
        if not any(term in normalized for term in BRAND_TERMS):
            continue
        box = fitz.Rect(x0, y0, x1, y1)
        if region == "header" and box.y0 <= page_rect.height * 0.25:
            matches.append(box)
        elif region == "footer" and box.y1 >= page_rect.height * 0.75:
            matches.append(box)
    return matches

def union_rect(rects):
    result = fitz.Rect(rects[0])
    for rect in rects[1:]:
        result |= rect
    return result

def redact_and_write(page, rect, label, fontsize):
    # Small padding removes the complete printer mark while staying within its own block.
    area = fitz.Rect(rect.x0 - 2, rect.y0 - 2, rect.x1 + 2, rect.y1 + 2)
    area &= page.rect
    page.add_redact_annot(area, fill=(1, 1, 1), cross_out=False)
    page.apply_redactions(images=2, graphics=0, text=0)
    inset = fitz.Rect(area.x0 + 2, area.y0 + 1, area.x1 - 2, area.y1 - 1)
    result = page.insert_textbox(
        inset, label, fontname="hebo" if label == TITLE else "helv",
        fontsize=fontsize, color=NAVY, align=fitz.TEXT_ALIGN_LEFT,
        overlay=True
    )
    if result < 0:
        raise RuntimeError(
            f"Replacement text does not fit detected {label} area {tuple(inset)}; "
            "original PDF has not been replaced."
        )
    return area

def brand_pdf(source):
    if not source.is_file():
        raise FileNotFoundError(f"PDF not found: {source}")
    temp = source.with_name(source.stem + ".hi5-replacement-tmp.pdf")
    doc = fitz.open(source)
    if doc.is_encrypted:
        doc.close()
        raise RuntimeError(f"Encrypted PDF: {source}")

    try:
        first = doc[0]
        header_hits = brand_rectangles(first, "header")
        if not header_hits:
            raise RuntimeError(
                f'Could not detect "Creative Printers" in the first-page header of {source}. '
                "No changes made; manual inspection is required."
            )
        header_box = union_rect(header_hits)

        footer_boxes = []
        for page_no, page in enumerate(doc):
            hits = brand_rectangles(page, "footer")
            if not hits:
                raise RuntimeError(
                    f'Could not detect "Creative Printers" in the footer of page {page_no + 1} '
                    f'of {source}. No changes made to this PDF.'
                )
            footer_boxes.append(union_rect(hits))

        # Apply all redactions before writing replacement text, so no new text is erased.
        first.add_redact_annot(fitz.Rect(header_box.x0 - 2, header_box.y0 - 2,
                                        header_box.x1 + 2, header_box.y1 + 2) & first.rect,
                               fill=(1, 1, 1), cross_out=False)
        for page_no, box in enumerate(footer_boxes):
            page = doc[page_no]
            page.add_redact_annot(fitz.Rect(box.x0 - 2, box.y0 - 2,
                                           box.x1 + 2, box.y1 + 2) & page.rect,
                                  fill=(1, 1, 1), cross_out=False)
        for page in doc:
            page.apply_redactions(images=2, graphics=0, text=0)

        def insert_in_box(page, box, label, font_size):
            area = fitz.Rect(box.x0 - 2, box.y0 - 2, box.x1 + 2, box.y1 + 2) & page.rect
            inset = fitz.Rect(area.x0 + 2, area.y0 + 1, area.x1 - 2, area.y1 - 1)
            fit = page.insert_textbox(
                inset, label, fontname="hebo" if label == TITLE else "helv",
                fontsize=font_size, color=NAVY, align=fitz.TEXT_ALIGN_LEFT,
                overlay=True
            )
            if fit < 0:
                raise RuntimeError(
                    f"Replacement '{label}' does not fit the detected branding space "
                    f"on {source}; original remains unchanged."
                )

        insert_in_box(first, header_box, TITLE, 10)
        for page_no, box in enumerate(footer_boxes):
            insert_in_box(doc[page_no], box, EMAIL, 7)

        doc.set_metadata({
            **doc.metadata,
            "title": f"Hi5 Education Centre - {source.stem}",
            "author": "Hi5 Education Centre",
            "subject": "Hi5 Education Centre learning material",
        })
        page_count = len(doc)
        doc.save(temp, garbage=4, deflate=True)
    finally:
        doc.close()

    check = fitz.open(temp)
    if len(check) != page_count:
        check.close()
        temp.unlink(missing_ok=True)
        raise RuntimeError(f"Page-count check failed for {source}; original retained.")
    check.close()
    os.replace(temp, source)
    print(f"REPLACED ORIGINAL: {source} ({page_count} pages)")

def main():
    for source in SOURCES:
        brand_pdf(source)

if __name__ == "__main__":
    main()
