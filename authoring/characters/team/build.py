"""Build the three specialist GIFs and their completed and idle WebPs.

Run with Pillow 12.1 or later: python3 authoring/characters/team/build.py
The three *-parts.webp files are the ImageGen pieces at 832 × 832.
The shared renderer in ../late/build.py keeps the same body and foot pivot
as the file handoff robot and the chief. Each action starts immediately on loop.
"""

from dataclasses import dataclass
from math import cos, radians, sin
from pathlib import Path
import sys

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
from late.build import (BODY_HEIGHT, FOOT, OUTPUT, SIZE, SUPERSAMPLE, TRANSPARENT,
                        composite_arm, composite_sprite, index_frame, shared_palette, track)

FRAME_MS = 50


@dataclass(frozen=True)
class Role:
    crops: tuple
    shoulders: tuple
    work: tuple
    tool_grip: tuple
    tool_contact: tuple
    tool_width: int
    keys: tuple
    poster: int


# The controls are (frame, contact x, contact y, tool angle).
ROLES = {
    "research": Role(
        crops=((21, 1, 282, 558), (316, 23, 518, 107), (305, 108, 527, 205),
               (309, 207, 531, 375), (286, 376, 542, 552)),
        shoulders=((.12, .50), (.93, .49)),
        work=(255, 198, 115),
        tool_grip=(.14, .82),
        tool_contact=(.68, .41),
        tool_width=88,
        keys=((0, 277, 223, 25), (5, 289, 246, 29), (10, 308, 239, 35),
              (16, 330, 238, 36), (20, 333, 245, 41), (25, 300, 220, 28),
              (29, 277, 223, 25)),
        poster=20,
    ),
    "plan": Role(
        crops=((15, 0, 272, 555), (307, 32, 506, 114), (294, 124, 530, 245),
               (268, 256, 549, 341), (278, 350, 545, 550)),
        shoulders=((.13, .51), (.90, .51)),
        work=(253, 212, 105),
        tool_grip=(.11, .51),
        tool_contact=(.99, .51),
        tool_width=84,
        keys=((0, 263, 232, 23), (2, 261, 249, 25), (4, 270, 239, 27),
              (6, 280, 249, 29), (8, 291, 236, 25), (9, 291, 249, 28),
              (11, 299, 239, 29), (12, 306, 239, 28), (14, 312, 249, 26),
              (16, 321, 236, 23), (17, 323, 246, 21), (19, 342, 246, 21),
              (20, 336, 240, 23), (21, 342, 246, 21), (22, 336, 251, 23),
              (26, 333, 226, 14), (30, 263, 232, 23)),
        poster=26,
    ),
    "review": Role(
        crops=((35, 0, 307, 559), (335, 19, 527, 104), (331, 107, 531, 204),
               (355, 203, 504, 351), (350, 353, 512, 552)),
        shoulders=((.14, .54), (.92, .54)),
        work=(249, 171, 96),
        tool_grip=(.50, .37),
        tool_contact=(.50, .98),
        tool_width=53,
        keys=((0, 265, 199, -9), (5, 274, 216, 0), (7, 275, 199, 7),
              (10, 276, 217, -6), (13, 274, 241, 0), (15, 275, 224, 7),
              (18, 277, 244, -5), (21, 274, 266, 0), (23, 280, 245, 5),
              (26, 283, 211, -4), (30, 265, 199, -9)),
        poster=26,
    ),
}


def read_parts(name, crops):
    with Image.open(HERE / f"{name}-parts.webp") as source:
        sheet = source.convert("RGBA")
    scale = sheet.width / 560
    parts = []
    for box in crops:
        part = sheet.crop(tuple(round(coordinate * scale) for coordinate in box))
        alpha = part.getchannel("A").point(lambda value: 255 if value > 16 else 0)
        parts.append(part.crop(alpha.getbbox()))
    return parts


def pixels(point):
    return tuple(round(value * SUPERSAMPLE) for value in point)


def put_paper(canvas, paper, x, y, width):
    height = width * paper.height / paper.width
    canvas.alpha_composite(paper.resize(pixels((width, height)), Image.Resampling.LANCZOS),
                           pixels((x, y)))


def point_at_grip(tool, role, tip, angle):
    gx, gy = role.tool_grip
    tx, ty = role.tool_contact
    dx = (tx - gx) * role.tool_width
    dy = (ty - gy) * role.tool_width * tool.height / tool.width
    return (tip[0] - dx * cos(angle) + dy * sin(angle),
            tip[1] - dx * sin(angle) - dy * cos(angle))


def draw_marks(canvas, name, frame, motion):
    marks = Image.new("RGBA", canvas.size)
    brush = ImageDraw.Draw(marks)
    if name == "research":
        for time, box in ((8, (265, 264, 307, 269)), (19, (315, 264, 357, 269))):
            if frame >= time:
                brush.rounded_rectangle(pixels(box), radius=4, fill="#b77c31")
    elif name == "plan":
        for start, end in ((2, 6), (9, 14), (17, 22)):
            if frame > start:
                points = [pixels(spot[:2]) for spot in motion[start:min(frame, end) + 1]]
                brush.line(points, fill="#135f58", width=5, joint="curve")
    else:
        for time, y in ((5, 216), (13, 241), (21, 266)):
            if frame >= time:
                brush.line([pixels((268, y)), pixels((273, y + 6)), pixels((284, y - 7))],
                           fill="#b74632", width=8, joint="curve")
    canvas.alpha_composite(marks)


def render(name, role, parts, received_report):
    body, upper, fore, tool, paper = parts
    width = round(body.width * BODY_HEIGHT / body.height)
    left, top = FOOT[0] - width // 2, FOOT[1] - BODY_HEIGHT
    far, near = ((left + width * x, top + BODY_HEIGHT * y) for x, y in role.shoulders)
    body = body.resize(pixels((width, BODY_HEIGHT)), Image.Resampling.LANCZOS)
    motion = list(track(role.keys))
    frames = []
    for frame, (x, y, degrees) in enumerate(motion):
        canvas = Image.new("RGBA", pixels(SIZE))
        if name == "plan":
            put_paper(canvas, received_report, 254, 161, 66)
        put_paper(canvas, paper, *role.work)
        draw_marks(canvas, name, frame, motion)
        angle = radians(degrees)
        grip = point_at_grip(tool, role, (x, y), angle)
        offset = (grip[0] - near[0], grip[1] - near[1])
        composite_arm(canvas, upper, fore, far, (-24, 44))
        canvas.alpha_composite(body, pixels((left, top)))
        composite_arm(canvas, upper, fore, near, offset,
                      (tool, role.tool_grip, role.tool_width, angle))
        frames.append(canvas.resize(SIZE, Image.Resampling.LANCZOS))
    return frames


def main():
    parts = {name: read_parts(name, role.crops) for name, role in ROLES.items()}
    received_report = parts["research"][-1]
    animations = {name: render(name, role, parts[name], received_report)
                  for name, role in ROLES.items()}
    palette = shared_palette(animations)
    for name, frames in animations.items():
        path = OUTPUT / f"character-{name}"
        frames[0].save(path.with_name(f"{path.name}-idle.webp"), lossless=True, method=6)
        frames[ROLES[name].poster].save(path.with_suffix(".webp"), lossless=True, method=6)
        indexed = [index_frame(frame, palette) for frame in frames]
        durations = [FRAME_MS] * len(indexed)
        durations[ROLES[name].poster] = 300
        indexed[0].save(path.with_suffix(".gif"), save_all=True, append_images=indexed[1:],
                        duration=durations, loop=0, disposal=2, transparency=TRANSPARENT,
                        background=TRANSPARENT, optimize=False, palette=bytes(palette.getpalette()))


if __name__ == "__main__":
    main()
