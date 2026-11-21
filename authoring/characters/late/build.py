"""Render the 7–8 slide character sprites with Pillow 12.1 or newer.

From the project root, run `python3 authoring/characters/late/build.py`.
The two *-parts.webp atlases are alpha-preserving ImageGen originals prepared
at 896 × 896. The build writes the GIF and its representative WebP to public/art.
Both GIFs pause at full extension, ease back to rest and loop on the same pivot.
"""

from dataclasses import dataclass
from math import atan2, cos, hypot, radians, sin, sqrt
from pathlib import Path

from PIL import Image


HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[2] / "public" / "art"
SIZE = (384, 352)
FOOT = (165, 322)
BODY_HEIGHT = 252
SUPERSAMPLE = 2
TRANSPARENT = 255
FRAME_MS = 70


@dataclass(frozen=True)
class Rig:
    crops: tuple
    shoulders: tuple
    tool_grip: tuple
    tool_width: int
    keys: tuple
    poster: int


# Crop coordinates are measured on a 560 × 560 preview of each sheet.
# Key poses are frame, near-hand offset, far-hand offset, and prop angle.
RIGS = {
    "handoff": Rig(
        crops=((43, 34, 299, 522), (326, 93, 519, 185),
               (325, 208, 533, 316), (335, 331, 510, 500)),
        shoulders=((.16, .55), (.92, .54)),
        tool_grip=(.14, .62),
        tool_width=67,
        keys=(
            (0, 22, 47, -23, 45, -9),
            (4, 19, 37, -21, 42, -15),
            (9, 43, 9, -25, 43, -16),
            (15, 75, -17, -28, 47, 2),
            (19, 77, -11, -27, 45, 3),
            (24, 72, -8, -25, 44, 0),
            (34, 22, 47, -23, 45, -9),
        ),
        poster=19,
    ),
    "chief": Rig(
        crops=((29, 23, 289, 518), (328, 121, 514, 216),
               (317, 251, 536, 357), (299, 402, 547, 455)),
        shoulders=((.11, .58), (.94, .57)),
        tool_grip=(.14, .50),
        tool_width=94,
        keys=(
            (0, 26, 48, -21, 47, -72),
            (5, 36, 22, -23, 43, -59),
            (11, 56, -26, -27, 37, -32),
            (15, 67, -34, -27, 43, -12),
            (19, 61, -19, -23, 46, -24),
            (23, 68, -28, -26, 43, -5),
            (27, 66, -28, -25, 44, -10),
            (37, 26, 48, -21, 47, -72),
        ),
        poster=15,
    ),
}


def read_parts(name, crop_boxes):
    with Image.open(HERE / f"{name}-parts.webp") as sheet:
        sheet = sheet.convert("RGBA")
        sx, sy = (dimension / 560 for dimension in sheet.size)
        for left, top, right, bottom in crop_boxes:
            part = sheet.crop(tuple(round(value * scale) for value, scale in
                                    zip((left, top, right, bottom), (sx, sy, sx, sy))))
            visible = part.getchannel("A").point(lambda alpha: 255 if alpha > 16 else 0)
            yield part.crop(visible.getbbox())


def track(keys):
    for first, last in zip(keys, keys[1:]):
        for frame in range(first[0], last[0]):
            amount = (frame - first[0]) / (last[0] - first[0])
            ease = amount * amount * (3 - 2 * amount)
            yield tuple(start + (end - start) * ease for start, end in zip(first[1:], last[1:]))
    yield keys[-1][1:]


def composite_sprite(canvas, sprite, origin, grip, width, angle):
    """Rotate about the sprite's grip and map that grip onto the supplied origin."""
    scale = width * SUPERSAMPLE / sprite.width
    c, s = cos(angle) / scale, sin(angle) / scale
    ox, oy = (value * SUPERSAMPLE for value in origin)
    gx, gy = grip[0] * sprite.width, grip[1] * sprite.height
    inverse = (c, s, gx - c * ox - s * oy, -s, c, gy + s * ox - c * oy)
    moved = sprite.transform(canvas.size, Image.Transform.AFFINE, inverse, Image.Resampling.BICUBIC)
    canvas.alpha_composite(moved)


def composite_segment(canvas, sprite, start, end, joints):
    dx, dy = end[0] - start[0], end[1] - start[1]
    width = hypot(dx, dy) / (joints[1] - joints[0])
    composite_sprite(canvas, sprite, start, (joints[0], .50), width, atan2(dy, dx))


def elbow_for(shoulder, offset):
    """Use fixed limb lengths and a single elbow bend direction."""
    upper, fore = 37, 43
    dx, dy = offset
    distance = hypot(dx, dy)
    if not abs(upper - fore) < distance < upper + fore:
        raise ValueError(f"Hand target is outside arm reach: {offset}")
    axis_x, axis_y = dx / distance, dy / distance
    along = (upper * upper - fore * fore + distance * distance) / (2 * distance)
    across = sqrt(upper * upper - along * along)
    return (
        shoulder[0] + axis_x * along - axis_y * across,
        shoulder[1] + axis_y * along + axis_x * across,
    )


def composite_arm(canvas, upper, fore, shoulder, offset, prop=None):
    elbow = elbow_for(shoulder, offset)
    hand = (shoulder[0] + offset[0], shoulder[1] + offset[1])
    composite_segment(canvas, upper, shoulder, elbow, (.12, .88))
    if prop:
        sprite, grip, width, angle = prop
        composite_sprite(canvas, sprite, hand, grip, width, angle)
    composite_segment(canvas, fore, elbow, hand, (.12, .86))


def render(name, rig):
    body, upper, fore, tool = read_parts(name, rig.crops)
    width = round(body.width * BODY_HEIGHT / body.height)
    left, top = FOOT[0] - width // 2, FOOT[1] - BODY_HEIGHT
    far, near = ((left + width * x, top + BODY_HEIGHT * y) for x, y in rig.shoulders)
    body = body.resize((width * SUPERSAMPLE, BODY_HEIGHT * SUPERSAMPLE), Image.Resampling.LANCZOS)
    frames = []
    for near_x, near_y, far_x, far_y, tool_angle in track(rig.keys):
        canvas = Image.new("RGBA", tuple(value * SUPERSAMPLE for value in SIZE))
        composite_arm(canvas, upper, fore, far, (far_x, far_y))
        canvas.alpha_composite(body, (left * SUPERSAMPLE, top * SUPERSAMPLE))
        composite_arm(canvas, upper, fore, near, (near_x, near_y),
                      (tool, rig.tool_grip, rig.tool_width, radians(tool_angle)))
        frames.append(canvas.resize(SIZE, Image.Resampling.LANCZOS))
    return frames


def shared_palette(animations):
    colors = []
    for frames in animations.values():
        for frame in frames[::4]:
            colors.extend((r, g, b) for r, g, b, a in frame.get_flattened_data() if a > 180)
    sample = Image.new("RGB", (len(colors), 1))
    sample.putdata(colors)
    palette = sample.quantize(colors=255, method=Image.Quantize.MEDIANCUT).getpalette()[:765]
    indexed = Image.new("P", (1, 1))
    indexed.putpalette(palette + palette[-3:])
    return indexed


def index_frame(frame, palette):
    indexed = frame.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE)
    indexed = indexed.point(lambda color: min(color, TRANSPARENT - 1))
    invisible = frame.getchannel("A").point(lambda alpha: 255 if alpha < 126 else 0)
    indexed.paste(TRANSPARENT, mask=invisible)
    return indexed


def main():
    animations = {name: render(name, rig) for name, rig in RIGS.items()}
    palette = shared_palette(animations)
    for name, frames in animations.items():
        path = OUTPUT / f"character-{name}"
        frames[RIGS[name].poster].save(path.with_suffix(".webp"), lossless=True, method=6)
        indexed = [index_frame(frame, palette) for frame in frames]
        durations = [FRAME_MS] * len(indexed)
        durations[RIGS[name].keys[-2][0]] = 500
        durations[-1] = 720
        indexed[0].save(
            path.with_suffix(".gif"),
            save_all=True,
            append_images=indexed[1:],
            duration=durations,
            loop=0,
            disposal=2,
            transparency=TRANSPARENT,
            background=TRANSPARENT,
            optimize=False,
            palette=bytes(palette.getpalette()),
        )


if __name__ == "__main__":
    main()
