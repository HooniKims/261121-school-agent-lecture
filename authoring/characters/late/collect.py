"""Animate the existing chief filing three returned reports, with fixed shoulders and feet."""
from PIL import Image, ImageDraw
import build as cast

KEYS = (
    (0, 40, 20, -22, 42, 0),
    (6, 52, 9, -20, 37, -4),
    (22, 52, 9, -20, 37, -4),
    (32, 24, 30, -15, 32, -12),
)


def report(color):
    page = Image.new("RGBA", (88, 104))
    pen = ImageDraw.Draw(page)
    pen.rounded_rectangle((2, 2, 85, 102), radius=4, fill="#fff7df", outline="#725e46", width=3)
    pen.rectangle((11, 12, 30, 25), fill=color)
    for y, end in [(39, 70), (50, 61), (61, 67)]:
        pen.line((12, y, end, y), fill="#9d9585", width=3)
    return page


def render():
    rig = cast.RIGS["chief"]
    body, upper, fore, _ = cast.read_parts("chief", rig.crops)
    folder = list(cast.read_parts("handoff", cast.RIGS["handoff"].crops))[-1]
    documents = [report(c) for c in ("#348072", "#e3ac39", "#de795b")]
    width = round(body.width * cast.BODY_HEIGHT / body.height)
    left, top = cast.FOOT[0] - width // 2, cast.FOOT[1] - cast.BODY_HEIGHT
    far, near = [(left + width*x, top + cast.BODY_HEIGHT*y) for x, y in rig.shoulders]
    scale = cast.SUPERSAMPLE
    body = body.resize((width*scale, cast.BODY_HEIGHT*scale), Image.Resampling.LANCZOS)
    frames = []
    for i, (nx, ny, fx, fy, angle) in enumerate(cast.track(KEYS)):
        canvas = Image.new("RGBA", tuple(x*scale for x in cast.SIZE))
        cast.composite_arm(canvas, upper, fore, far, (fx, fy))
        canvas.alpha_composite(body, (left*scale, top*scale))
        hand = (near[0] + nx, near[1] + ny)
        for j, page in enumerate(documents):
            if i < j*6:
                continue
            u = min(1, (i-j*6)/9)
            travel = (1-u)**2
            x = hand[0] + 37 + j*4 + travel*35
            y = hand[1] - 3 - j*2 - travel*64
            cast.composite_sprite(canvas, page, (x,y), (.5,.7), 49, (j-1)*.13+travel*.35+angle*.01745)
        cast.composite_arm(canvas, upper, fore, near, (nx,ny),
                           (folder, (.14,.62), 78, angle*.01745))
        frames.append(canvas.resize(cast.SIZE, Image.Resampling.LANCZOS))
    return frames


if __name__ == "__main__":
    frames = render()
    palette = cast.shared_palette({"collect": frames})
    indexed = [cast.index_frame(frame, palette) for frame in frames]
    path = cast.OUTPUT / "character-collect"
    frames[0].save(cast.OUTPUT / "character-collect-idle.webp", lossless=True, method=6)
    frames[-1].save(path.with_suffix(".webp"), lossless=True, method=6)
    indexed[0].save(path.with_suffix(".gif"), save_all=True, append_images=indexed[1:],
                    duration=[70]*(len(frames)-1)+[950], disposal=2, loop=0,
                    background=255, transparency=255, optimize=False, palette=bytes(palette.getpalette()))
