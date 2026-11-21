"""Animate three paper puppets from the accompanying ImageGen sheets.

Run from any directory with Python, Pillow, and ffmpeg. A fixed camera and
planted feet let the paper handoff, receiving gestures and final seal read
clearly through the slide's feathered edge.
"""
from collections import namedtuple
from functools import lru_cache
from math import cos, exp, pi, sin
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
DEST = HERE.parents[3] / 'public/art/concepts'
SIZE = (720, 480)
FPS, FRAMES = 12, 54
Pose = namedtuple('Pose', 'x foot height')
POSES = [
    [Pose(147, 413, 244), Pose(359, 383, 285), Pose(577, 413, 243)],
    [Pose(114, 422, 309), Pose(359, 411, 298), Pose(607, 420, 306)],
    [Pose(110, 389, 218), Pose(306, 401, 232), Pose(558, 433, 319)],
]


def ease(t):
    t = max(0., min(1., t))
    return t*t*(3-2*t)


def between(t, a, b):
    return ease((t-a)/(b-a))


def pulse(t, center, width):
    return exp(-((t-center)/width)**2)


def cut(im, box):
    part = im.crop(box)
    alpha = part.getchannel('A')
    # Generated sprites have faint antialiasing around the opaque paper.
    alpha = alpha.point(lambda p: 0 if p < 5 else min(255, round((p-5)*255/248)))
    part.putalpha(alpha)
    x0,y0,x1,y1 = alpha.point(lambda p: 255 if p > 45 else 0).getbbox()
    return part.crop((x0-2, y0-2, x1+2, y1+2))


art = Image.open(HERE/'puppets.png').convert('RGBA')
puppets = [cut(art,(a,0,b,1024)) for a,b in [(0,525),(525,1000),(1000,1536)]]
art = Image.open(HERE/'props.png').convert('RGBA')
folder = cut(art,(0,0,820,1024))
document = cut(art,(820,0,1536,1024))
stage = Image.open(HERE/'stage.png').convert('RGB').resize(SIZE, Image.Resampling.LANCZOS)


def sticker():
    w = 160
    im = Image.new('RGBA',(w,w))
    d = ImageDraw.Draw(im)
    d.ellipse((5,8,153,156),fill='#7e7350')
    d.ellipse((3,2,153,151),fill='#e7bd68',outline='#b57937',width=3)
    d.ellipse((12,10,144,143),fill='#327263',outline='#f1d592',width=4)
    d.ellipse((19,17,137,136),outline='#669589',width=2)
    pts=[(37,79),(65,105),(117,52)]
    d.line([(x+1,y+3) for x,y in pts],fill='#1d4c42',width=14,joint='curve')
    d.line(pts,fill='#fff1be',width=13,joint='curve')
    return im
seal=sticker()


@lru_cache(maxsize=None)
def puppet_layer(scene, role):
    original = puppets[role]
    h = POSES[scene][role].height
    w = round(original.width*h/original.height)
    panel = Image.new('RGBA',(w+48,h+34))
    panel.alpha_composite(original.resize((w,h),Image.Resampling.LANCZOS),(24,12))
    return panel


def rig(scene, role, t, lean, nod, reach):
    """Warp a pinned 10×16 mesh. Feet are fixed, the head turns about its neck
    and the outer mitten reaches from a fixed shoulder toward the work."""
    src=puppet_layer(scene,role)
    w,h = src.size
    direction = (1,1,-1)[role]
    bend = lean + .65*sin(2*pi*t+role*.7)
    tilt = nod + .55*sin(2*pi*t+role)
    def sample(x,y):
        u=(x-24)/(w-48); v=(y-12)/(h-34)
        shoulders = max(0,min(1,(.90-v)/.43))
        head = 1-ease((v-.38)/.17)
        face_rotation = tilt*pi/180*head
        glove_center = .84 if direction==1 else .18
        glove = exp(-((u-glove_center)/.28)**2 - ((v-.59)/.14)**2)
        dx=bend*shoulders-face_rotation*(y-.43*h)+direction*reach*glove
        dy=face_rotation*(x-w*.5)+(.85*abs(bend)+1.8*nod)*head - abs(reach)*.24*glove
        return (x-dx,y-dy)
    xs=[round(i*w/10) for i in range(11)]
    ys=[round(i*h/16) for i in range(17)]
    mesh=[]
    for y0,y1 in zip(ys,ys[1:]):
        for x0,x1 in zip(xs,xs[1:]):
            quad=sum((sample(x,y) for x,y in [(x0,y0),(x0,y1),(x1,y1),(x1,y0)]),())
            mesh.append(((x0,y0,x1,y1),quad))
    return src.transform(src.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)


def prop(im, source, x, y, height, angle=0, opacity=1):
    if opacity<=.008 or height<2:return
    h=round(height); w=round(h*source.width/source.height)
    layer=source.resize((w,h),Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
    if opacity<.999:layer.putalpha(layer.getchannel('A').point(lambda a:round(a*opacity)))
    at=(round(x-layer.width/2),round(y-layer.height/2))
    shadow=Image.new('RGBA',layer.size,(82,48,27,0))
    shadow.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(2)).point(lambda a:round(a*.22)))
    im.alpha_composite(shadow,(at[0]+2,at[1]+4))
    im.alpha_composite(layer,at)


def fly(im, source, p, start, end, height, arc, tilt=0, opacity=1):
    x = start[0]+(end[0]-start[0])*p
    y = start[1]+(end[1]-start[1])*p - arc*sin(pi*p)
    prop(im,source,x,y,height,tilt+8*sin(2*pi*p),opacity)


@lru_cache(maxsize=None)
def set_for(scene):
    im=stage.convert('RGBA')
    shadows=Image.new('RGBA',SIZE)
    pen=ImageDraw.Draw(shadows)
    for actor in POSES[scene]:
        r=actor.height*.235
        pen.ellipse((actor.x-r,actor.foot-4,actor.x+r*1.25,actor.foot+11),fill=(83,52,18,85))
    im.alpha_composite(shadows.filter(ImageFilter.GaussianBlur(5)))
    return im


def frame(scene,t):
    # The result holds before a short dissolve resets the paper for the next loop.
    reset=1-between(t,.90,1.0)
    im = set_for(scene).copy()
    if scene==0:
        # Chief fans one assignment into two separate work slips.
        beats=[pulse(t,.46,.10),pulse(t,.27,.12),pulse(t,.69,.09)]
        leans=[3*beats[0],4*(pulse(t,.3,.09)-pulse(t,.53,.1)),-4*beats[2]]
    elif scene==1:
        # The next worker reacts only after the folder reaches its hands.
        beats=[pulse(t,.19,.10),pulse(t,.46,.11),pulse(t,.76,.10)]
        leans=[6*beats[0],-3*pulse(t,.39,.08)+5*pulse(t,.57,.1),-6*beats[2]]
    else:
        beats=[pulse(t,.28,.1),pulse(t,.52,.09),pulse(t,.75,.1)]
        leans=[5*beats[0],5*beats[1],-4*beats[2]]
    for i,pos in enumerate(POSES[scene]):
        puppet=rig(scene,i,t,leans[i],(2.5 if i<2 else -2.4)*beats[i],7*beats[i])
        im.alpha_composite(puppet,(round(pos.x-puppet.width/2),pos.foot-pos.height-12))
    if scene==0:
        prop(im,folder,359,282,69+5*pulse(t,.12,.075),-3)
        for start,end,a,b,tilt in [
           ((337,280),(173,299),.10,.46,7),
           ((380,280),(550,299),.33,.69,-7)]:
            p=between(t,a,b)
            fly(im,document,p,start,end,51,36,tilt,between(t,a-.055,a+.06)*reset)
    elif scene==1:
        # One physical folder goes through two hands and rests in each.
        pos=[(151,296),(359,291),(567,294)]
        p=between(t,.13,.40);q=between(t,.49,.76)
        if t < .46:
            fly(im,folder,p,pos[0],pos[1],77,29,-3,1)
        else:
            fly(im,folder,q,pos[1],pos[2],77,26,-3,reset)
        if t>.90:prop(im,folder,*pos[0],77,-3,1-reset)
    else:
        # Papers arrive one after another. Only then does the review seal land.
        for start,arrive,depart,angle,offset in [
            ((132,294),.43,.09,7,(-9,-8)),
            ((312,299),.64,.33,-6,(5,1))]:
            p=between(t,depart,arrive)
            dest=(526+offset[0],292+offset[1])
            fly(im,document,p,start,dest,57+8*p,39,angle,(1 if t<.90 else reset))
            if t>.90:prop(im,document,*start,57,angle,1-reset)
        prop(im,folder,522,320,86,-6)
        land=between(t,.65,.79)
        prop(im,seal,544,320-26*(1-land),32*(1+.18*pulse(t,.77,.045)),10*(1-land),land*reset)
    return im.convert('RGB')


def export(scene):
    name='multi-'+str(scene+1)
    with TemporaryDirectory(prefix=name+'-') as tmp:
        tmp=Path(tmp)
        for i in range(FRAMES):
            im=frame(scene,i/(FRAMES-1))
            im.save(tmp/f'{i:03}.png')
            if i==[37,27,44][scene]:
                im.save(DEST/(name+'.webp'),quality=93,method=6)
        filt='split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(tmp/'%03d.png'),
                        '-filter_complex',filt,'-loop','0',str(DEST/(name+'.gif'))],check=True)
    with Image.open(DEST/(name+'.gif')) as im:
        assert im.size==SIZE and im.n_frames==FRAMES and im.info.get('loop')==0
        im.seek(0); first=im.convert('RGB')
        im.seek(26); changed=ImageChops.difference(first,im.convert('RGB')).convert('L').point(lambda v:255 if v>14 else 0)
        assert sum(changed.histogram()[1:])>1800
        print(name,im.size,im.n_frames,'frames,',sum(changed.histogram()[1:]),'changed pixels', flush=True)


if __name__=='__main__':
    DEST.mkdir(parents=True,exist_ok=True)
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as pool:list(pool.map(export,range(3)))
