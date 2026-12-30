from pathlib import Path
import fitz

SOURCE = Path("Nursery/Baby-Class/Lesson-Notes/Hi5 READING BABY NOTES  TERM 1 2026.pdf")
OUTPUT_DIR = Path("branded-preview")
OUTPUT = OUTPUT_DIR / "Hi5-Reading-Baby-Notes-Term-1-2026-Branded.pdf"

SCHOOL = "Hi5 Education Centre"
MOTTO = "Learn Today, Lead Tomorrow"
CONTACT = "WhatsApp: +256 702 234 701  |  Email: hi5educentre256@gmail.com"

def main():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"Sample PDF not found: {SOURCE}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(SOURCE)
    if doc.page_count == 0:
        raise ValueError("The source PDF contains no pages.")

    navy = (0.08, 0.18, 0.34)
    grey = (0.28, 0.32, 0.38)

    for index, page in enumerate(doc):
        rect = page.rect
        # Place branding in the page margins without covering or rearranging
        # the original PDF content.
        if index == 0:
            page.insert_text(
                (36, 23), SCHOOL,
                fontsize=13, fontname="hebo", color=navy, overlay=True
            )
            page.insert_text(
                (36, 39), MOTTO,
                fontsize=8.5, fontname="heit", color=grey, overlay=True
            )

        footer_y = rect.height - 13
        page.insert_text(
            (36, footer_y), CONTACT,
            fontsize=7.2, fontname="helv", color=navy, overlay=True
        )

    doc.set_metadata({
        **doc.metadata,
        "title": f"{SCHOOL} - Reading Baby Notes Term 1 2026",
        "author": SCHOOL,
        "subject": MOTTO,
    })
    doc.save(OUTPUT, garbage=4, deflate=True)
    doc.close()
    print(f"Created {OUTPUT}")

if __name__ == "__main__":
    main()
