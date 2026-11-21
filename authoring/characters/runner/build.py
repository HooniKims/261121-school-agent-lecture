"""Register six independently drawn poses on one canvas, then encode a run cycle."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ART = HERE.parents[2] / "public" / "art"
# X is the vertical axis through the robot's ear. Y is the sole contact line.
# Coordinates are in each 512 x 512 cell of poses.png.
ANCHORS = [(242, 454), (239, 455), (237, 458),
           (243, 459), (240, 457), (238, 461)]
PIVOT = (236, 464)
SIZE = (480, 480)
OUTPUT_SIZE = (256, 256)


def render_poses():
    atlas = Image.open(HERE / "poses.png").convert("RGBA")
    frames = []
    for i, (anchor_x, anchor_y) in enumerate(ANCHORS):
        x, y = (i % 3) * 512, (i // 3) * 512
        pose = atlas.crop((x, y, x + 512, y + 512))
        canvas = Image.new("RGBA", SIZE)
        canvas.alpha_composite(pose, (PIVOT[0] - anchor_x, PIVOT[1] - anchor_y))
        frames.append(canvas.resize(OUTPUT_SIZE, Image.Resampling.LANCZOS))
    return frames


def encode(frames):
    # A shared palette avoids hue changes on the static armour as the limbs move.
    sample = Image.new("RGB", (256 * 3, 256 * 2), "#f7f1e5")
    for i, frame in enumerate(frames):
        sample.paste(frame, ((i % 3) * 256, (i // 3) * 256), frame)
    palette = sample.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
    tables = []
    for frame in frames:
        indexed = frame.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE)
        indexed.paste(255, mask=frame.getchannel("A").point(lambda a: 255 if a < 118 else 0))
        tables.append(indexed)
    tables[0].save(ART / "character-runner.gif", save_all=True, append_images=tables[1:],
                   duration=[90, 80, 90, 90, 80, 90], loop=0, optimize=False,
                   transparency=255, background=255, disposal=2)
    frames[0].save(ART / "character-runner.webp", lossless=True)


if __name__ == "__main__":
    encode(render_poses())
