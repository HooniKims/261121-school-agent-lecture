"""Animate the three frames of the generated paper puppet. Run with Pillow, NumPy, SciPy."""
from math import cos, pi, radians, sin
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
from scipy.ndimage import map_coordinates, binary_fill_holes, binary_closing, binary_dilation, distance_transform_edt

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3] / "public" / "art" / "concepts"
SOURCE = Image.open(HERE / "storyboard.png").convert("RGB")
SIZE = (720, 480)
PERIOD = 45
FRAME_MS = 80
Y, X = np.mgrid[:510, :1024].astype("float32")


def ease(value):
    t = max(0, min(1, value))
    return t*t*(3-2*t)


def ramp(t, start, end):
    return ease((t-start)/(end-start))


def polygon(points, blur=1):
    mask = Image.new('L', (1024,510))
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask.filter(ImageFilter.GaussianBlur(blur))


def clean(layer, region, flat):
    return Image.composite(flat, layer, region)


def cut(layer, mask):
    result = layer.copy().convert("RGBA")
    result.putalpha(mask)
    return result


def paste(dst, sprite):
    return Image.alpha_composite(dst.convert("RGBA"), sprite).convert("RGB")


def move_joint(image, pivot, angle, weight):
    # Local backward rotation at the shoulder or wrist. Farther material stays planted.
    x, y = pivot
    a = radians(angle)*weight
    xx = (X-x)*np.cos(a) - (Y-y)*np.sin(a)+x
    yy = (X-x)*np.sin(a) + (Y-y)*np.cos(a)+y
    area = weight>.001
    lo,hi = np.where(area)
    box = np.s_[lo.min():lo.max()+1,hi.min():hi.max()+1]
    pixels = np.asarray(image)
    moved = pixels.copy()
    moved[box] = np.stack([map_coordinates(pixels[:,:,c], [yy[box],xx[box]], order=1,mode='nearest')
                           for c in range(3)],axis=-1)
    return Image.fromarray(moved)


def tile(sample, bounds=(1024,510)):
    """Repeat a mirrored piece of unmarked art paper to supply grain beneath moving props."""
    sw,sh=sample.size
    texture=Image.new('RGB',bounds)
    for r in range((bounds[1]+sh-1)//sh):
        for c in range((bounds[0]+sw-1)//sw):
            part=ImageOps.mirror(sample) if c%2 else sample
            texture.paste(ImageOps.flip(part) if r%2 else part,(c*sw,r*sh))
    return texture


def target(panel):
    # The card and its shadow travel independently towards the waiting palm.
    card_mask = polygon([(96,106),(123,102),(335,103),(350,110),(352,304),
                         (344,317),(105,318),(93,310)],1.4)
    bare = tile(panel.crop((2,4,151,90)))
    background = clean(panel,card_mask.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(5)),bare)
    shadowmask = polygon([(60,374),(169,365),(294,372),(358,396),(308,414),(88,417)],11)
    background = clean(background,shadowmask,bare)
    card = cut(panel,card_mask)
    weight=np.exp(-((X-428)/122)**4-((Y-263)/63)**4).astype('float32')
    def frame(t):
        reach=ramp(t,.06,.53)*(1-ramp(t,.73,.99))
        base=move_joint(background,(550,324),-6*reach,weight)
        dx=-62+113*reach
        dy=-18+35*reach
        shadow = Image.new('RGBA',base.size)
        ImageDraw.Draw(shadow).ellipse((113+dx,385,316+dx,404),fill=(97,63,26,62))
        base=paste(base,shadow.filter(ImageFilter.GaussianBlur(10)))
        rotated=card.rotate(5-7*reach, Image.Resampling.BICUBIC, center=(225,213),
                            translate=(round(dx),round(dy)))
        return paste(base,rotated)
    return frame


def operate(panel):
    # Everything distal to the elbow is one painted rigid link, including the chosen stamp.
    red,green,blue=np.asarray(panel).astype('int16').transpose(2,0,1)
    reach=(X>=562)&(Y>60)&(Y<351)&(X<819)
    material=(red<221)|(green<150)
    silhouette=binary_fill_holes(binary_closing(reach & material,iterations=2))
    segment=Image.fromarray((255*binary_dilation(silhouette,iterations=2)).astype('uint8'))
    segment=segment.filter(ImageFilter.GaussianBlur(.65))
    spare=tile(panel.crop((826,30,1000,225)))
    bg=clean(panel,segment.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.0)),spare)
    arm=cut(panel,segment)
    def frame(t):
        force=(ramp(t,.18,.49)-ramp(t,.6,.80))
        anticipation=ramp(t,0,.13)-ramp(t,.13,.25)
        angle=4*anticipation-27.5*force
        tool=arm.rotate(angle,Image.Resampling.BICUBIC,center=(575,234))
        return paste(bg,tool)
    return frame


# Coordinates are in the original 1024 × 510 inspect panel. The golden rim,
# wrist and fingers are separate from the head, body and planted arm.
INSPECT_PIVOT = (377, 347)
INSPECT_RIM = [
    (474,287),(470,273),(470,255),(474,238),(483,220),(495,203),
    (510,188),(527,174),(550,160),(574,148),(598,139),(621,134),
    (637,134),(652,138),(664,146),(673,156),(679,170),(683,189),
    (682,208),(676,230),(665,250),(651,269),(634,285),(614,299),
    (590,309),(566,314),(543,315),(523,313),(506,308),(491,300),
]
INSPECT_APERTURE = [
    (493,267),(500,248),(510,230),(524,213),(542,196),(562,182),
    (587,170),(613,161),(634,162),(650,169),(661,182),(665,196),
    (663,210),(657,227),(645,246),(630,262),(611,276),(587,287),
    (565,293),(544,296),(522,294),(507,288),(498,281),
]
INSPECT_GRIP = [
    (361,350),(377,333),(397,318),(420,306),(429,294),(439,286),
    (451,283),(462,284),(473,290),(487,280),(503,287),(512,304),
    (505,318),(508,330),(506,341),(499,349),(495,358),(487,364),
    (478,373),(463,380),(449,382),(430,380),(414,375),(402,374),
    (392,369),(386,361),(372,361),(361,355),
]


def texture_on(panel, bounds, color):
    """Keep the grain from a feature-free donor while setting its local tint."""
    donor = panel.crop(bounds)
    data = np.asarray(donor, dtype=np.float32)
    grain = data - np.asarray(donor.filter(ImageFilter.GaussianBlur(4)), dtype=np.float32)
    gain = np.asarray(color, dtype=np.float32) + grain
    return tile(Image.fromarray(np.clip(gain, 0, 255).astype('uint8')))


def restore_inspect_panel(panel, region):
    pixels = np.asarray(panel)
    # The donor strip includes the wall-to-desk boundary. Shift it by the
    # local slope to keep the horizon continuous through the old hand shadow.
    seam_shift = np.interp(X, [356, 435, 560, 700], [5, 4, 2, 0])
    donor_y = np.clip(np.rint(Y - seam_shift).astype(int), 0, panel.height - 1)
    donor_x = 899 + (X.astype(int) - 390) % 83
    wall_and_desk = pixels[donor_y, donor_x]
    sheet = np.asarray(tile(panel.crop((741, 364, 789, 396))))
    top_edge = 361 + (X - 500) * .004
    left_edge = 416 - (Y - 361) * .54
    on_sheet = np.clip(np.minimum(Y - top_edge, X - left_edge) + .5, 0, 1)
    material = Image.composite(
        Image.fromarray(sheet), Image.fromarray(wall_and_desk),
        Image.fromarray((255 * on_sheet).astype('uint8')),
    )

    # Continue only the two contours occluded by the rim. The visible head,
    # face, eyes and cheek remain the original pixels throughout the sequence.
    head_right = np.interp(Y, [125, 142, 157, 173, 191, 207, 223, 239, 253, 264],
                          [550, 548, 539, 531, 520, 508, 493, 473, 453, 416])
    face_right = np.interp(Y, [136, 150, 162, 177, 193, 209, 225, 238, 251],
                          [511, 518, 519, 514, 504, 490, 476, 456, 414])

    def contour(edge, low, high):
        strip = (Y >= low) & (Y <= high) & (X >= 445)
        alpha = np.where(strip, np.clip((edge-X+.7)/1.4, 0, 1), 0)
        return Image.fromarray((255*alpha).astype('uint8'))

    rim = texture_on(panel, (348, 62, 423, 80), (58, 84, 65))
    face = texture_on(panel, (386, 120, 441, 144), (233, 184, 117))
    material = Image.composite(rim, material, contour(head_right, 125, 264))
    material = Image.composite(face, material, contour(face_right, 136, 251))
    return clean(panel, region, material)


def inspect_layers(panel):
    rim = polygon(INSPECT_RIM, .55)
    grip = polygon(INSPECT_GRIP, .55)
    aperture = polygon(INSPECT_APERTURE, .75)
    outline = ImageChops.lighter(rim, grip)
    opaque = ImageChops.subtract(outline, aperture)

    # Give the opening translucent glass, retaining only the highlights as
    # artwork. This prevents the old background from moving inside the lens.
    glass = Image.new('RGBA', panel.size, (218, 229, 203, 0))
    glass.putalpha(aperture.point(lambda value: round(value * .17)))
    highlights = polygon([(599,207),(611,193),(632,184),(645,186),(646,194),
                          (632,206),(609,214)], 2)
    glint = Image.new('RGBA', panel.size, (255, 252, 219, 0))
    glint.putalpha(highlights.point(lambda value: round(value * .59)))
    arm = Image.alpha_composite(Image.alpha_composite(glass, glint), cut(panel, opaque))
    # The upper bevel is thinner than the moving cutout. Remove it explicitly
    # from the clean plate through the temple and into the empty wall.
    old_bevel = Image.new('L', panel.size)
    ImageDraw.Draw(old_bevel).line(
        [(473,222),(483,204),(494,187),(507,174),(523,163),(539,154),
         (558,144),(580,136),(604,130),(624,128),(641,129)],
        fill=255, width=16, joint='curve',
    )
    old_shadow = polygon([(378,359),(411,350),(476,352),(506,371),
                          (494,393),(466,406),(416,409),(389,397),(374,376)], 2)
    removed = ImageChops.lighter(outline.filter(ImageFilter.MaxFilter(7)), old_bevel)
    removed = ImageChops.lighter(removed, old_shadow).filter(ImageFilter.GaussianBlur(1.1))
    return restore_inspect_panel(panel, removed), arm


def inspect(panel):
    plate, arm = inspect_layers(panel)
    red,green,blue=np.asarray(panel).astype('int16').transpose(2,0,1)
    colored=(green>red)&(X>540)&(Y>360)
    def prop_mask(region):
        shape=binary_fill_holes(binary_closing(colored & region,iterations=1))
        return Image.fromarray((255*binary_dilation(shape,iterations=4)).astype('uint8')).filter(ImageFilter.GaussianBlur(1.0))
    check=prop_mask(Y>=407)
    arrow=prop_mask(Y<407)
    # Patch from the same results sheet under the two hand-cut symbols.
    paper=tile(panel.crop((759,371,804,396)))
    base=clean(clean(plate,check,paper),arrow,paper)
    def reveal(dst,mask,progress,start,width):
        sweep=np.clip((start+progress*(width+10)-X)/10,0,1)
        reveal_mask=Image.fromarray((np.asarray(mask)*sweep).astype('uint8'))
        return Image.composite(panel,dst,reveal_mask)
    def frame(t):
        scan=ramp(t,.06,.42)-ramp(t,.67,.99)
        turn=ramp(t,.17,.35)*(1-ramp(t,.73,.91))
        done=ramp(t,.44,.67)*(1-ramp(t,.85,.99))
        result=reveal(base,arrow,turn,545,185)
        result=reveal(result,check,done,661,148)
        # Negative rotation takes the lens down and away from the face.
        moved=arm.rotate(-9-15*scan,Image.Resampling.BICUBIC,center=INSPECT_PIVOT,
                         translate=(0, -round(27*scan)))
        shadow = Image.new('RGBA', panel.size)
        y = 381 - round(17*scan)
        ImageDraw.Draw(shadow).ellipse((392, y, 495, y + 13), fill=(76, 52, 32, 47))
        result=paste(result,shadow.filter(ImageFilter.GaussianBlur(6)))
        return paste(result,moved)
    return frame


def presentation(image):
    # Add full paper bleed vertically; original landscape composition stays uncropped.
    # Upper border is a horizontal reflection of its clean background with soft feathering.
    scaled=image.resize((720,359),Image.Resampling.LANCZOS)
    paper=tile(SOURCE.crop((2,3,172,80)),SIZE)
    matte=Image.new('L',scaled.size)
    y,x=np.mgrid[:scaled.height,:scaled.width]
    dist=np.minimum(np.minimum(x,scaled.width-1-x)/27,
                    np.minimum(y,scaled.height-1-y)/27)
    alpha=np.clip(dist,0,1)
    matte=Image.fromarray((255*alpha*alpha*(3-2*alpha)).astype('uint8'))
    paper.paste(scaled,(0,61),matte)
    return paper


def encode(stage, renderer, poster):
    frames=[presentation(renderer(i/PERIOD)) for i in range(PERIOD)]
    if stage == 3:
        # Resampling must not leak motion into protected output pixels.
        fixed = Image.new('L', SIZE, 255)
        d = ImageDraw.Draw(fixed)
        for x0,y0,x1,y1 in [(268,145,505,338),(240,265,350,352),(378,312,565,398)]:
            d.rectangle((x0,y0,x1-1,y1-1),fill=0)
        for x0,y0,x1,y1 in [(157,67,328,245),(328,67,390,145),
                             (248,158,276,192),(314,180,342,212),
                             (318,52,378,95),(145,80,200,152),
                             (0,240,240,480),(240,352,265,480),(305,350,440,398)]:
            d.rectangle((x0,y0,x1-1,y1-1),fill=255)
        # Fade the moving layer into the fixed plate inside the permitted area;
        # the protected pixels themselves remain identical to frame zero.
        moving = np.asarray(fixed) == 0
        distance = distance_transform_edt(moving)
        alpha = np.clip(distance / 10.0, 0, 1)
        alpha = alpha * alpha * (3 - 2 * alpha)
        blend = Image.fromarray(np.uint8(np.round(alpha * 255)), 'L')
        frames=[Image.composite(frame,frames[0],blend) for frame in frames]
    # The same palette in every frame keeps stationary paper from flickering.
    atlas=Image.new('RGB',(360*3,240*3))
    for i,frame in enumerate(frames[::5]):
        atlas.paste(frame.resize((360,240)),((i%3)*360,(i//3)*240))
    palette=atlas.quantize(colors=192,method=Image.Quantize.MEDIANCUT)
    paletted=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
    path=OUT/f'single-{stage}.gif'
    paletted[0].save(path,save_all=True,append_images=paletted[1:],duration=FRAME_MS,loop=0,
                     disposal=1,optimize=True)
    frames[poster].save(OUT/f'single-{stage}.webp',quality=92,method=6)
    print(stage,path.stat().st_size,flush=True)


if __name__=='__main__':
    from argparse import ArgumentParser

    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--stage', type=int, choices=(1, 2, 3))
    selected = parser.parse_args().stage
    OUT.mkdir(parents=True,exist_ok=True)
    # The thin divider rows of the contact sheet never enter the presentation.
    for i,(top,bottom,renderer,poster) in enumerate([(0,506,target,24),(511,1018,operate,23),
                                                    (1023,1536,inspect,29)],1):
        if selected is not None and selected != i:
            continue
        panel=SOURCE.crop((0,top,1024,bottom)).resize((1024,510),Image.Resampling.LANCZOS)
        encode(i,renderer(panel),poster)
