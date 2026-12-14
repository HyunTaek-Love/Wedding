from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GALLERY_DIR = ROOT / "assets" / "images" / "gallery"
OUTPUT = ROOT / "assets" / "js" / "gallery-images.js"
SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"}


def natural_key(value: str):
    return [
        (1, int(part)) if part.isdigit() else (0, part.lower())
        for part in re.split(r"(\d+)", value)
    ]


def main() -> None:
    files = sorted(
        (
            path
            for path in GALLERY_DIR.iterdir()
            if path.is_file() and path.suffix.lower() in SUPPORTED_EXTENSIONS
        ),
        key=lambda path: natural_key(path.name),
    )

    image_paths = [
        f"assets/images/gallery/{path.name}"
        for path in files
    ]

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        "// 자동 생성 파일입니다. 직접 수정하지 마세요.\n"
        "window.WEDDING_GALLERY_IMAGES = "
        + json.dumps(image_paths, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    print(f"Generated gallery manifest: {len(image_paths)} image(s)")


if __name__ == "__main__":
    main()
