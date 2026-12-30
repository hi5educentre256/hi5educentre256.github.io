from pathlib import Path
import fitz

SOURCE = Path("Nursery/Baby-Class/Lesson-Notes/Hi5 READING BABY NOTES  TERM 1 2026.pdf")
OUTPUT = Path("branded-preview/Hi5 READING BABY NOTES TERM 1 2026 - BRANDED PREVIEW.pdf")

TITLE = "HI5 EDUCATION CENTRE"
MOTTO = "Learn Today, Lead Tomorrow"
CONTACT = "WhatsApp: +256 702 234 701  |  Email: hi5educentre256@gmail.com"

def main():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"Sample PDF not found: {SOURCE}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(SOURCE)
    if doc.is_encrypted:
        raise RuntimeError("The sample PDF is encrypted; refusing to modify it.")

    for index, page in enumerate(doc):
        rect = page.rect
        # Text is placed in the page margins without drawing opaque boxes,
        # so the original PDF artwork and text remain visible and unchanged.
        if index == 0:
            page.insert_text(
                (36, 23), TITLE, fontname="hebo", fontsize=13,
                color=(0.08, 0.18, 0.34), overlay=True
            )
            page.insert_text(
                (36, 38), MOTTO, fontname="heit", fontsize=8.5,
                color=(0.25, 0.30, 0.38), overlay=True
            )

        page.draw_line(
            fitz.Point(36, rect.height - 27),
            fitz.Point(rect.width - 36, rect.height - 27),
            color=(0.65, 0.69, 0.74), width=0.5, overlay=True
        )
        page.insert_text(
            (36, rect.height - 14), CONTACT, fontname="helv",
            fontsize=7, color=(0.12, 0.18, 0.25), overlay=True
        )

    doc.set_metadata({
        **doc.metadata,
        "title": "Hi5 Education Centre - Reading Baby Notes Term 1 2026",
        "author": "Hi5 Education Centre",
        "subject": "Hi5 Education Centre branded learning material",
    })
    doc.save(OUTPUT, garbage=4, deflate=True)
    doc.close()

    check = fitz.open(OUTPUT)
    if len(check) == 0:
        raise RuntimeError("Output validation failed: PDF has no pages.")
    print(f"Created {OUTPUT} ({len(check)} pages)")
    check.close()

if __name__ == "__main__":
    main()
