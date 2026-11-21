"""Eliminate repeated GIF rectangles without changing any visible pixel or frame timing."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
from itertools import zip_longest
from pathlib import Path
import shutil
import subprocess
import tempfile
import sys

from PIL import Image, ImageSequence

DIR = Path("authoring/frames-gif")


def playback(path):
    with Image.open(path) as image:
        yield image.size, image.info.get("loop")
        elapsed = 0
        previous = None
        for frame in ImageSequence.Iterator(image):
            # Premultiplied RGBA ignores the unused RGB values in fully transparent pixels.
            digest = hashlib.sha256(frame.convert("RGBA").convert("RGBa").tobytes()).digest()
            if digest != previous:
                yield elapsed, digest
            elapsed += frame.info.get('duration', 0)
            previous = digest
        yield elapsed, None


def optimize(source):
    with tempfile.TemporaryDirectory(prefix="school-gif-") as temp:
        out = Path(temp)/source.name
        subprocess.run([*tool, "-O3", str(source), "-o", str(out)], check=True, capture_output=True)
        before, after = source.stat().st_size, out.stat().st_size
        if after >= before:
            return
        if any(a != b for a,b in zip_longest(playback(source),playback(out))):
            print(source.name, "kept original animation (pixel/timing difference)", flush=True)
            return
        # Use an adjacent temporary file for an atomic replacement across volumes.
        replace = source.with_suffix('.new.gif')
        shutil.copyfile(out, replace)
        replace.replace(source)
        print(f'{source.name} {before/1048576:.2f} → {after/1048576:.2f} MiB', flush=True)


if __name__ == '__main__':
    binary = shutil.which('gifsicle')
    tool = [binary] if binary else ['npx','--yes','--package=gifsicle','--','gifsicle']
    slides = {int(n) for arg in sys.argv[1:] for n in arg.split(',')}
    files = sorted(DIR.glob('[0-9][0-9]-[0-2].gif'))
    if slides:
        files = [f for f in files if int(f.name[:2]) in slides]
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(optimize, files))
