"""Animate the original cut-paper illustration with a local puppet mesh; render a seamless 10s H.264 loop."""
from math import cos, pi, sin
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public" / "art"
SIZE = (1152, 768)
FPS, SECONDS = 24, 10
# Control regions and motion distances are authored on a 768 × 512 reference.
SCALE = SIZE[0] / 768
STEP = 16
xs = np.arange(0, SIZE[0] + STEP, STEP)
ys = np.arange(0, SIZE[1] + STEP, STEP)
x, y = [v / SCALE for v in np.meshgrid(xs, ys)]


def region(cx, cy, rx, ry):
    radius = np.hypot((x-cx)/rx, (y-cy)/ry)
    t = np.clip((1.18-radius)/.39, 0, 1)
    return t*t*(3-2*t)


def rise(t, start, length):
    u = np.clip((t-start)/length, 0, 1)
    return u*u*(3-2*u)


def beat(t, start, reach, release, finish):
    return rise(t, start, reach-start) - rise(t, release, finish-release)


head = region(466, 185, 94, 92)
lens = region(380, 232, 41, 42)
reader = region(368, 298, 74, 63)
hand = region(649, 262, 111, 64)
leaves = region(259, 45, 78, 83)
shade = region(638, 155, 66, 62)
source = Image.open(ART / "foundation-cover.webp").convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)


def light_reflection(t):
    # A short reflection travels within the magnifier glass during the inspection.
    strength = beat(t, .45, 1.35, 2.5, 3.35)
    if strength <= 0:
        return source
    center = 355 + 75*rise(t, .45, 2.9)
    overlay = Image.new("L", (104, 110))
    d = ImageDraw.Draw(overlay)
    xx = (center-345)*SCALE
    d.polygon([(xx-11,0),(xx+4,0),(xx+33,110),(xx+16,110)], fill=int(strength*85))
    overlay = overlay.filter(ImageFilter.GaussianBlur(4))
    mask = Image.new("L", overlay.size)
    ImageDraw.Draw(mask).ellipse((13,17,87,95), fill=255)
    from PIL import ImageChops
    mask = ImageChops.multiply(mask.filter(ImageFilter.GaussianBlur(2)), overlay)
    result = source.copy()
    result.paste((255,241,200), (round(345*SCALE), round(197*SCALE), round(345*SCALE)+104, round(197*SCALE)+110), mask)
    return result


def frame(t):
    inspect = beat(t, 0, 2.0, 2.85, 4.4)
    submit = beat(t, 3.6, 5.65, 6.75, 8.95)
    cycle = 2*pi*t/SECONDS
    # Rotate solid parts about their joints; soft falloff is confined to the attachment area.
    head_turn = -.048*inspect + .028*submit
    arm_turn = .15*submit - .045*inspect
    dx = head*(y-247)*head_turn - lens*(8*inspect) - reader*(3*inspect)
    dy = -head*(x-466)*head_turn + lens*(10*inspect) + reader*(4*inspect)
    dx += hand*(y-275)*arm_turn + leaves*(6*sin(cycle)) + shade*2*sin(cycle)
    dy -= hand*(x-555)*arm_turn + leaves*2.5*sin(cycle)
    zoom = 1 + .028*(1-cos(cycle))/2
    coords = np.stack(((467+(x-467)/zoom+dx)*SCALE, (249+(y-249)/zoom+dy)*SCALE), axis=-1)
    quads = np.concatenate((coords[:-1,:-1],coords[1:,:-1],coords[1:,1:],coords[:-1,1:]),axis=-1)
    mesh = [((int(a),int(b),int(a+STEP),int(b+STEP)),tuple(quads[j,i]))
            for j,b in enumerate(ys[:-1]) for i,a in enumerate(xs[:-1])]
    return light_reflection(t).transform(SIZE, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


if __name__ == "__main__":
    out = ART / "foundation-cover-loop.mp4"
    tmp = out.with_suffix(".tmp.mp4")
    args = ["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pixel_format","rgb24",
            "-video_size",f"{SIZE[0]}x{SIZE[1]}","-framerate",str(FPS),"-i","-","-an","-c:v","libx264",
            "-crf","23","-preset","fast","-pix_fmt","yuv420p","-movflags","+faststart",str(tmp)]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
        for i in range(SECONDS*FPS):
            enc.stdin.write(frame(i/FPS).tobytes())
        enc.stdin.close()
        if enc.wait():
            raise RuntimeError("ffmpeg failed")
    tmp.replace(out)
