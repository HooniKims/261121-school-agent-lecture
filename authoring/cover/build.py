"""Build the 10-second cover loop from the untouched WebP (Pillow, NumPy, SciPy, FFmpeg)."""
from math import cos, pi
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, map_coordinates

from cover_props import Patch, ReadingProps, submit_layer

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public" / "art"
SIZE = (1152, 768)
FPS, SECONDS = 24, 10
FRAME_COUNT = FPS * SECONDS
RESET_FRAME = int(9.5 * FPS)
SCALE = SIZE[0] / 768
FIRST_MOTION = (0.17, 4.45)
SECOND_MOTION = (4.60, 9.45)
# These coordinates are on the 768×512 drawing. The shoulder cut ends inside
# the stationary socket. The claw and its sheet continue the moving wrist.
CROP = (502, 209, 745, 340)
OUTLINE = [
    (510, 286), (521, 279.5), (533, 273), (545, 265.5),
    (551.5, 262), (555, 258.5), (558, 257.4), (561.4, 258.2),
    (567, 253.1), (575, 246.4), (582, 240.1), (590, 235),
    (599, 229.6), (606, 225.8), (612, 224.8), (619, 226.3),
    (622, 229), (621, 248), (620, 265), (611, 269.7),
    (605, 272.8), (599, 275.7), (592, 278.6), (586, 280.1),
    (582, 281.7), (575, 283.7), (570, 288.2), (565, 290.7),
    (559, 293.1), (549, 296.6), (537, 300.2), (528, 303.3),
    (520, 305.9), (515, 305.1), (511, 305.6),
]
# Where the arm meets the background underneath. This is also the edge from
# which the original chair and wall grain are continued into the revealed strip.
UNDERSIDE = [
    (512, 305), (521, 305.4), (529, 302.9), (539, 299.6),
    (550, 296.5), (560, 292.7), (567, 289.7), (572, 285),
    (582, 281.7), (591, 279), (602, 274.6), (613, 268.8), (622, 265),
]


def pulse(t, start, peak, hold, end):
    def ease(u):
        return (1 - cos(pi * min(1, max(0, u)))) / 2
    return ease((t - start) / (peak - start)) - ease((t - hold) / (end - hold))


def lift(t):
    first = pulse(t, FIRST_MOTION[0], 2.34, 2.46, FIRST_MOTION[1])
    second = pulse(t, SECOND_MOTION[0], 7.02, 7.14, SECOND_MOTION[1])
    return 7.4 * (.82 * first + second)


def inspect(t):
    first = pulse(t, FIRST_MOTION[0], 1.99, 2.10, FIRST_MOTION[1])
    second = pulse(t, SECOND_MOTION[0], 6.67, 6.78, SECOND_MOTION[1])
    return .88 * first + second


class Cover:
    def __init__(self):
        self.source = Image.open(ART / "foundation-cover.webp").convert("RGB").resize(
            SIZE, Image.Resampling.LANCZOS
        )
        self.props = ReadingProps(self.source, SCALE)
        self.box = tuple(round(v * SCALE) for v in CROP)
        self.encode_box = (self.props.reader.patch.box[0], self.props.lens.patch.box[1],
                           self.box[2], self.props.reader.patch.box[3])
        original = self.source.crop(self.box)
        self.rgb = np.asarray(original).astype(np.float32)
        yy, xx = np.indices(self.rgb.shape[:2], dtype=np.float32)
        self.yy, self.xx = yy, xx
        x = (xx + self.box[0]) / SCALE
        y = (yy + self.box[1]) / SCALE

        # Two straight links share the elbow. The short, smoothly eased
        # transitions keep the bolt moving as a unit and the sockets pinned.
        self.weight = np.interp(x, [515, 522, 550, 556, 567, 575, 614, 623],
                                [0, .14, .91, 1, 1, .92, .61, .59]).astype(np.float32)
        self.alpha = self.arm_alpha(original.size)

        bx, by = zip(*UNDERSIDE)
        bottom = np.interp(x, bx, by)
        depth = np.clip(bottom - y, 0, 9)
        sample_y = bottom + 1.6 + .55 * depth
        # The chair side is slanted. Follow its edge when extending the chair
        # and the wall next to it so the two materials remain separated.
        follow_chair = np.clip((x - 571) / 6, 0, 1) * np.clip((600 - x) / 6, 0, 1)
        sample_x = x - .16 * (sample_y - y) * follow_chair
        sy = sample_y * SCALE - self.box[1]
        sx = sample_x * SCALE - self.box[0]
        restored = np.stack([map_coordinates(self.rgb[:, :, c], [sy, sx], order=1, mode="nearest")
                             for c in range(3)], axis=2)
        under_arm = (self.alpha > 0) & (y > bottom - 12)
        claw_alpha, claw_edge, claw_plate = submit_layer(Patch(self.source, CROP, SCALE))
        wrist_seam = (x > 619.5) & (x < 623) & (y > 261) & (y < 266)
        claw_restore = (claw_edge > 0) & ((self.alpha < .5) | wrist_seam) & (x > 620)
        restored = np.where(claw_restore[:, :, None], claw_plate, restored)
        under_arm |= claw_restore
        self.alpha = np.maximum(self.alpha, claw_alpha)
        self.cleanup = np.where(claw_restore, claw_edge, self.alpha)
        self.background = np.where(under_arm[:, :, None], restored, self.rgb)
        # Recover premultiplied arm color against the local clean plate.
        a = self.alpha[:, :, None]
        arm = self.rgb - self.background * (1 - a)
        self.arm = np.where((x > 620)[:, :, None], np.clip(arm, 0, 255 * a), arm)

    def arm_alpha(self, size):
        ss = 4
        mask = Image.new("L", (size[0] * ss, size[1] * ss))
        path = [((x * SCALE - self.box[0]) * ss, (y * SCALE - self.box[1]) * ss)
                for x, y in OUTLINE]
        ImageDraw.Draw(mask).polygon(path, fill=255)
        return np.asarray(mask.resize(size, Image.Resampling.LANCZOS), dtype=np.float32) / 255

    def frame(self, t):
        up = lift(t)
        strength = inspect(t)
        if not (up or strength):
            return self.source
        result = self.source.copy()
        if up:
            self.draw_submission(result, up)
        return self.props.draw(result, strength)

    def draw_submission(self, result, up):
        coordinates = [self.yy + up * SCALE * self.weight, self.xx]
        new_a = map_coordinates(self.alpha, coordinates, order=1)
        new_arm = np.stack([map_coordinates(self.arm[:, :, c], coordinates, order=1)
                            for c in range(3)], axis=2)
        active = (self.weight > 0) & ((self.cleanup > 0) | (new_a > 0))
        rgb = self.rgb.copy()
        # Composite the rig only in the swept silhouette. At rest the
        # exact source pixels show through, including its original edges.
        moved = new_arm + self.background * (1 - new_a[:, :, None])
        rgb[active] = moved[active]
        # A dark chair-edge sample can extend into the wall at the upper
        # corner. Replace only those exposed brown pixels with nearby wall
        # grain; leave the teal arm and the chair below untouched.
        gx, gy = self.xx + self.box[0], self.yy + self.box[1]
        corner = (gx >= 856) & (gx <= 876) & (gy >= 356) & (gy <= 368)
        dark = (rgb[:, :, 0] < 170) & (rgb[:, :, 1] < 120) & (rgb[:, :, 0] > rgb[:, :, 1] + 25)
        exposed = corner & dark & active
        wall = np.stack([map_coordinates(self.rgb[:, :, c], [self.yy - 12, self.xx],
                                         order=1, mode="nearest") for c in range(3)], axis=2)
        rgb[exposed] = wall[exposed]
        # A two-pixel socket fringe sits just outside both hand mattes.
        fringe = (gx == 931) & (gy >= 394) & (gy <= 395)
        uncovered = fringe & (new_a < .05) & (up > 2.5)
        rgb[uncovered] = self.rgb[self.yy[uncovered].astype(int) + 9,
                                  self.xx[uncovered].astype(int)]
        result.paste(Image.fromarray(np.uint8(np.rint(np.clip(rgb, 0, 255)))), self.box[:2])


FFMPEG = ["ffmpeg", "-hide_banner", "-loglevel", "error"]
RAW_INPUT = ["-f", "rawvideo", "-video_size", f"{SIZE[0]}x{SIZE[1]}", "-framerate", str(FPS)]
ENCODER = [
    *FFMPEG, *RAW_INPUT, "-pixel_format", "yuv420p", "-i", "-", "-an",
    "-c:v", "libx264", "-preset", "fast", "-qp", "4", "-g", str(FRAME_COUNT),
    "-tune", "zerolatency", "-x264-params",
    "scenecut=0:ref=1:no-deblock=1:ipratio=1:aq-mode=0:mbtree=0:weightp=0",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart",
]


def encode(cover, work, video):
    # P-frames reference the actual decoded opening still. Supplying those
    # exact samples in static regions avoids fresh compression of the room
    # while retaining standard browser-compatible H.264 4:2:0.
    opening = subprocess.check_output(
        [*FFMPEG, *RAW_INPUT, "-pixel_format", "rgb24", "-i", "-",
         "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"],
        input=cover.source.tobytes(),
    )
    still = work / "opening.mp4"
    subprocess.run([*ENCODER, str(still)], input=opening, check=True)
    reference = subprocess.check_output(
        [*FFMPEG, "-i", str(still), "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"]
    )
    width, height = SIZE
    count = width * height
    # Even crop limits keep the RGB change aligned with the 4:2:0 grid.
    left, top, right, bottom = (v // 2 * 2 + 2 * (i >= 2) for i, v in enumerate(cover.encode_box))
    crop = (left, top, right, bottom)
    original = np.asarray(cover.source.crop(crop), dtype=np.float32)
    a = np.zeros((height, width), dtype=bool)
    cmd = [*ENCODER, "-force_key_frames", str(RESET_FRAME / FPS), str(video)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
        for i in range(FRAME_COUNT):
            if i in (0, RESET_FRAME):
                encoder.stdin.write(opening)
                continue
            if lift(i / FPS) == 0 and inspect(i / FPS) == 0:
                encoder.stdin.write(reference)
                continue
            frame = cover.frame(i / FPS)
            delta = np.asarray(frame.crop(crop), dtype=np.float32) - original
            a[top:bottom, left:right] |= np.any(delta != 0, axis=2)
            samples = np.frombuffer(reference, dtype=np.uint8).copy()
            y, u, v = np.split(samples, [count, count * 5 // 4])
            y = y.reshape(height, width)[top:bottom, left:right]
            chroma = np.stack((u, v)).reshape(2, height // 2, width // 2)
            uv = chroma[:, top // 2:bottom // 2, left // 2:right // 2]
            reduced = delta.reshape((bottom - top) // 2, 2, (right - left) // 2, 2, 3).mean(axis=(1, 3))
            # BT.601 limited-range offsets cancel because only deltas are added.
            y[:] = np.clip(y + np.rint(delta @ [.257, .504, .098]), 0, 255)
            uv[0] = np.clip(uv[0] + np.rint(reduced @ [-.148, -.291, .439]), 0, 255)
            uv[1] = np.clip(uv[1] + np.rint(reduced @ [.439, -.368, -.071]), 0, 255)
            u[:] = chroma[0].ravel()
            v[:] = chroma[1].ravel()
            encoder.stdin.write(samples)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("ffmpeg encoding failed")
    return a


def verify(video, swept):
    width, height = SIZE
    cmd = [*FFMPEG, "-i", str(video), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as decoder:
        def read_frame():
            pixels = decoder.stdout.read(width * height * 3)
            return np.frombuffer(pixels, dtype=np.uint8).reshape(height, width, 3)

        first = read_frame()
        maximum = np.zeros((height, width), dtype=np.uint8)
        for _ in range(1, FRAME_COUNT):
            last = read_frame()
            delta = np.abs(last.astype(np.int16) - first).max(axis=2)
            np.maximum(maximum, delta, out=maximum, casting="unsafe")
        if decoder.stdout.read(1) or decoder.wait():
            raise RuntimeError("unexpected video length or decoding failure")
    if not np.array_equal(first, last):
        raise RuntimeError("the decoded loop endpoints differ")
    distance = distance_transform_edt(~swept)
    # Compression can change samples immediately adjacent to the cutouts.
    if maximum[distance > 18].any() or maximum[distance > 3].max() > 6:
        raise RuntimeError("decoded changes extend past the cutouts and their encoding edges")
    if maximum[swept].max() < 60:
        raise RuntimeError("arm motion was lost")
    print(f"{FRAME_COUNT} frames; endpoints identical; "
          f"codec-only differences beyond 3 px: at most {maximum[distance > 3].max()}/255")


def main():
    cover = Cover()
    out = ART / "foundation-cover-loop.mp4"
    with TemporaryDirectory(dir=ART) as work:
        work = Path(work)
        temp = work / out.name
        swept = encode(cover, work, temp)
        verify(temp, swept)
        temp.replace(out)


if __name__ == "__main__":
    main()
