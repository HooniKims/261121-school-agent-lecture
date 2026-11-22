"""Cutouts and clean plates for the cover's magnifier and its two sheets.

Coordinates are measured on the 768×512 reference. Only covered pixels are
reconstructed. The scene itself is never resampled when a prop moves.
"""
from math import cos, radians, sin

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, maximum_filter

# The only visible part of the magnifier's handle starts at the lower rim;
# the reading sheet hides the remainder.
LENS_RIM = [
    (345, 223), (349, 214), (355, 207), (363, 202), (373, 199.4),
    (383, 201), (392, 204.1), (401, 209), (408, 215), (413, 223),
    (416, 232), (415, 244), (411, 254), (406, 260), (397, 265),
    (387, 266), (376, 263), (365, 258), (357, 250), (351, 240), (347, 232),
]
OLD_LENS = [
    (342.8, 225), (347, 213), (354, 205), (363, 200), (373, 197.3),
    (384.4, 197.3), (395, 201.3), (404, 207), (410, 214), (415, 222),
    (418, 232), (417.8, 244), (414, 254.5), (407, 262),
    (397, 267), (386, 267.6), (375, 265), (363, 259.2), (354, 250),
    (349, 241), (345, 233),
]
READING = [
    (320.7, 250.5), (343, 256.2), (368, 261.5), (388, 265.7),
    (414.2, 269.6), (419.7, 292.6), (426, 318), (434.8, 347.3),
    (407, 344.7), (374, 341.9), (349.1, 338.7), (346.7, 330.7),
    (334, 332.8), (322, 329), (315, 321), (312.4, 311),
    (313.8, 301.5), (319, 292.2), (325, 286.5), (330, 284.2),
]
SUBMIT = [
    (610, 227), (621, 229.5), (629, 227.2), (638, 226.7),
    (646, 228.5), (652, 232.5), (657.5, 240.2), (660.8, 249.4),
    (663, 254.5), (679.5, 257.9), (694, 261.4), (700.2, 265),
    (707, 278), (715, 292.8), (726.1, 309.7), (717, 317.3),
    (711, 322.2), (654.9, 318.4), (641, 284.6), (634.3, 267.5),
    (628.5, 265.7), (620, 260.8), (610, 259),
]


class Patch:
    def __init__(self, source, box, scale):
        self.scale = scale
        self.box = tuple(round(v * scale) for v in box)
        self.rgb = np.asarray(source.crop(self.box), dtype=np.float32)
        yy, xx = np.indices(self.rgb.shape[:2], dtype=np.float32)
        self.x = (xx + self.box[0]) / scale
        self.y = (yy + self.box[1]) / scale

    def alpha(self, path):
        height, width = self.rgb.shape[:2]
        ss = 4
        image = Image.new("L", (width * ss, height * ss))
        ImageDraw.Draw(image).polygon(
            [((x * self.scale - self.box[0]) * ss, (y * self.scale - self.box[1]) * ss)
             for x, y in path], fill=255
        )
        return np.asarray(image.resize((width, height), Image.Resampling.BOX),
                          dtype=np.float32) / 255

    def sample(self, array, x, y):
        points = [y * self.scale - self.box[1], x * self.scale - self.box[0]]
        if array.ndim == 2:
            return map_coordinates(array, points, order=1, mode="nearest")
        return np.stack([map_coordinates(array[:, :, c], points, order=1, mode="nearest")
                         for c in range(array.shape[2])], axis=2)

    def inverse(self, pivot, angle, dx, dy):
        x, y = self.x - pivot[0] - dx, self.y - pivot[1] - dy
        theta = radians(angle)
        return (pivot[0] + x * cos(theta) - y * sin(theta),
                pivot[1] + x * sin(theta) + y * cos(theta))


class Cutout:
    def __init__(self, patch, shape, restored):
        self.patch = patch
        self.alpha = patch.alpha(shape)
        self.clean = np.where(self.alpha[:, :, None] > 0, restored, patch.rgb)
        alpha = self.alpha[:, :, None]
        self.ink = np.clip(patch.rgb - self.clean * (1 - alpha), 0, 255 * alpha)
        self.erase = np.clip(maximum_filter(self.alpha, size=3) * 1.3, 0, 1)
        self.restored = restored

    def draw(self, frame, pivot, angle, dx, dy, strength):
        p = self.patch
        x, y = p.inverse(pivot, angle, dx, dy)
        alpha = p.sample(self.alpha, x, y)
        ink = p.sample(self.ink, x, y)
        target = np.asarray(frame.crop(p.box), dtype=np.float32)
        dirty = (self.erase > 0) | (alpha > 0)
        mask = self.erase[:, :, None]
        base = target + (self.restored - target) * mask
        moved = ink + base * (1 - alpha[:, :, None])
        blend = min(1, strength * 12)
        target[dirty] += (moved[dirty] - target[dirty]) * blend
        frame.paste(Image.fromarray(np.uint8(np.rint(np.clip(target, 0, 255)))), p.box)


def reading_plate(p):
    x, y = p.x, p.y
    # The paper rocks about the grip. Its lower edge exposes the cutting mat,
    # while the hand's lower-left edge exposes the original desk grain.
    bottom = 338.7 + .101 * (x - 349)
    mat = p.sample(p.rgb, x, bottom + 2 + .66 * np.clip(bottom - y, 0, 10))
    hand = p.sample(p.rgb, x - 6 - .2 * (y - 313), y + 3)
    left = p.sample(p.rgb, x - 7, y)
    right_edge = 414.2 + .266 * (y - 269.6)
    body = p.sample(p.rgb, np.maximum(x + 9, right_edge + 3), y)
    above = p.sample(p.rgb, x, np.minimum(y - 5, 248 + .23 * (x - 320)))
    return np.where((x < 347)[:, :, None],
                    np.where((y > 290)[:, :, None], hand, left),
                    np.where((y > bottom - 11)[:, :, None], mat,
                             np.where((x > 401)[:, :, None], body, above)))


def lens_plate(p):
    x, y = p.x, p.y
    # Sample only intact material. Extend the face panel and its teal bevel
    # under the old lens without ever sampling the eyes or captured lens glass.
    wall = p.sample(p.rgb, 336 + 2 * np.sin(x * .34), np.minimum(y, 249.5))
    lit_wall = p.sample(p.rgb, 417 + 2 * np.sin(x * .44), 253.3 + .7 * np.sin(y * .7))
    light = np.clip((x - 387) / 30, 0, 1) * np.clip((y - 238) / 14, 0, 1)
    wall += (lit_wall - wall) * light[:, :, None]
    ear_x = np.interp(y, [196, 200, 202, 204, 206], [375.5, 377, 378.5, 381, 385])
    ear_alpha = np.clip((x - ear_x) * 1.4, 0, 1) * np.clip((385.1 - x) * 1.5, 0, 1)
    ear = p.sample(p.rgb, np.clip(x, 377, 383), np.minimum(y - 7, 193))
    wall += (ear - wall) * ear_alpha[:, :, None]
    rim = p.sample(p.rgb, 421 + .19 * (x - 392), 242.5 + .18 * (x - 403))
    face = p.sample(p.rgb, 430 + .31 * (x - 390), 203 + .56 * (y - 220))
    cheek_tint = np.array([235, 152, 75])
    cheek_weight = .83 * np.clip((1.08 - np.hypot((x - 402.2) / 13.4, (y - 215) / 10.8)) * 2.4, 0, 1)
    face = face * (1 - cheek_weight[:, :, None]) + cheek_tint * cheek_weight[:, :, None]
    left = np.interp(y, [196, 207, 219, 229, 237, 243, 248],
                     [388, 390, 393, 399, 409, 420, 431])
    jaw = 237.0 + .28 * (x - 415)
    face_alpha = np.clip((x - left) * 1.2 + .4, 0, 1) * np.clip((jaw - y) * 1.3 + .5, 0, 1)
    shell_alpha = np.clip((x - left + 6.8) * 1.15, 0, 1) * np.clip((jaw + 7 - y) * 1.2 + .5, 0, 1)
    shell = wall * (1 - shell_alpha[:, :, None]) + rim * shell_alpha[:, :, None]
    restored = shell * (1 - face_alpha[:, :, None]) + face * face_alpha[:, :, None]
    threshold = 250.6 + .205 * (x - 321)
    paper = p.sample(p.rgb, x, threshold + 12 + .35 * (y - threshold))
    return np.where(((y > threshold) & (x < 411))[:, :, None], paper, restored)


class Magnifier(Cutout):
    def __init__(self, patch):
        restored = lens_plate(patch)
        super().__init__(patch, LENS_RIM, restored)
        # A one-pixel cleanup band removes the rim's original antialiased
        # edge. The sprite still uses the tighter silhouette.
        edge = patch.alpha(OLD_LENS)
        top = patch.y < 217
        edge[top] *= np.clip((410.2 - patch.x[top]) / 1.55, 0, 1)
        self.erase = np.clip(edge * 2.2, 0, 1)[:, :, None]
        self.clean = patch.rgb + (restored - patch.rgb) * self.erase

    def erase_original(self, frame):
        frame.paste(Image.fromarray(np.uint8(np.rint(np.clip(self.clean, 0, 255)))), self.patch.box[:2])

    def overlay(self, frame, strength):
        p = self.patch
        x, y = p.inverse((400, 260), 2.3 * strength, -7.4 * strength, -1.4 * strength)
        alpha = p.sample(self.alpha, x, y)[:, :, None]
        ink = p.sample(self.ink, x, y)
        target = np.asarray(frame.crop(p.box), dtype=np.float32)
        overlay = ink + target * (1 - alpha)
        frame.paste(Image.fromarray(np.uint8(np.rint(np.clip(overlay, 0, 255)))), p.box)


def submit_plate(p):
    x, y = p.x, p.y
    # Only the underneath and outside contours are exposed during the lift.
    # Continue the stationary wall, red tray lip, and top of the stacked sheets.
    hand_bottom = np.interp(x, [612, 623, 632, 638, 663], [259, 265, 269, 274, 261])
    wall = p.sample(p.rgb, x, hand_bottom + 2.4 + .55 * np.clip(hand_bottom - y, 0, 8))
    wrist = (x >= 619.8) & (x <= 624.5) & (y >= 260.5) & (y <= 268)
    wall[wrist] = p.sample(p.rgb, x, y + 9)[wrist]
    foot = 318.5 + .067 * (x - 655)
    stack = p.sample(p.rgb, x - 17, 326.8 + .65 * np.sin((x + y) * .3))
    # Match the contact shade on the stacked sheets along the old bottom.
    stack *= np.array([1, .96, .91])
    stack *= (1 - .08 * np.exp(-((y - foot) / 3.7) ** 2))[:, :, None]
    paper_right = np.interp(y, [264, 278, 293, 310], [700, 708, 715, 726])
    right = p.sample(p.rgb, np.maximum(x + 4, paper_right + 2.7), y + .6)
    paper_left = 630.5 + .373 * (y - 251)
    left = p.sample(p.rgb, np.minimum(x - 3, paper_left - 3), y + .7)
    lip = 322 - .78 * (x - 711)
    stack = np.where(((x > 706) & (y > lip))[:, :, None],
                     p.sample(p.rgb, x + 2, np.maximum(y + .5, lip + 2.6)), stack)
    restored = np.where((x > 679)[:, :, None], right, left)
    restored = np.where((y > foot - 9)[:, :, None], stack, restored)
    return np.where(((x < 665) & (y < hand_bottom + 3))[:, :, None], wall, restored)


def submit_layer(patch):
    """Return the claw/paper alpha and plate, ready to join the arm rig."""
    alpha = patch.alpha(SUBMIT)
    edge = maximum_filter(alpha, size=3)
    # The upper edge crosses the lamp. Never borrow lamp colour from the
    # background into the moving matte.
    return alpha, edge, submit_plate(patch)


class ReadingProps:
    def __init__(self, source, scale):
        self.lens = Magnifier(Patch(source, (309, 170, 455, 285), scale))
        clean_source = source.copy()
        self.lens.erase_original(clean_source)
        reading = Patch(clean_source, (296, 230, 457, 362), scale)
        self.reader = Cutout(reading, READING, reading_plate(reading))
        self.box = (self.reader.patch.box[0], self.lens.patch.box[1],
                    self.reader.patch.box[2], self.reader.patch.box[3])

    def draw(self, frame, strength):
        if strength <= 0:
            return frame
        region = frame.crop(self.box)
        self.lens.erase_original(frame)
        pose = ((337, 315), 2.7 * strength, -1.1 * strength, -.8 * strength)
        self.reader.draw(frame, *pose, 1)
        self.lens.overlay(frame, strength)
        blend = min(1, strength * 12)
        frame.paste(Image.blend(region, frame.crop(self.box), blend), self.box[:2])
        return frame
