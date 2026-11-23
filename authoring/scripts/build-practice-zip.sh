#!/bin/sh
set -eu

repo=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
python3 - "$repo" <<'PY'
import pathlib
import sys
import zipfile

root = pathlib.Path(sys.argv[1])
source = root / "demo" / "솔빛연습학교 홍보"
output = root / "public" / "practice.zip"
festival = source / "축제 안내 글.txt"
photos = [source / "사진" / (name + ".jpg") for name in ("정문", "아침 독서", "도서관", "동아리", "급식")]
materials = [source / "학교 소개 글.txt", source / "학교로고.png", *photos]
entries = [(festival, festival.name)] + [(file, file.relative_to(source.parent).as_posix()) for file in materials]
contents = [(name, file.read_bytes()) for file, name in entries]
with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, data in contents:
        entry = zipfile.ZipInfo(name, (2026, 11, 23, 0, 0, 0))
        archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
print(f"{output.name}: {len(entries)} files, {output.stat().st_size:,} bytes")
PY
