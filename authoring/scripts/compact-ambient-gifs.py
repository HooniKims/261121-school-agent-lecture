"""Share perceptually identical painted phases of the same slide, and recompress GIF deltas."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json
import subprocess
import shutil
import sys
from PIL import Image, ImageChops, ImageStat
from functools import lru_cache

folder=Path('authoring/frames-layers')
manifest_path=folder/'layers.json'
manifest=json.loads(manifest_path.read_text())
selected = {int(n) for arg in sys.argv[1:] for n in arg.split(',')} or {int(k.split('-')[0]) for k in manifest}

@lru_cache(maxsize=None)
def sample(name):
    with Image.open(folder/name) as im:
        views=[]
        duration=0
        for i in range(im.n_frames):
            im.seek(i)
            duration+=im.info.get('duration',0)
            if i in (0,im.n_frames//4,im.n_frames//2,3*im.n_frames//4):
                views.append(im.convert('RGB').resize((160,90),Image.Resampling.BOX))
    return duration,views

def same_scene(a,b):
    if a==b: return True
    (ta,views_a),(tb,views_b)=sample(a),sample(b)
    if ta!=tb:return False
    # Palette rounding and fractional-pixel layout can encode identical props differently.
    # A different position, prop, or base colour produces a visibly different signature.
    for left,right in zip(views_a,views_b):
        difference=ImageChops.difference(left,right)
        stat=ImageStat.Stat(difference)
        if max(stat.mean)>.16 or max(channel[1] for channel in stat.extrema)>12:return False
    return True

for n in sorted(selected):
    unique=[]
    for s in range(3):
        key=f'{n:02}-{s}'
        candidate=manifest[key]
        match=next((v for v in unique if same_scene(candidate,v)),None)
        if match:manifest[key]=match
        else:unique.append(candidate)
manifest_path.write_text(json.dumps(manifest,indent=2)+'\n')
tool=[shutil.which('gifsicle')] if shutil.which('gifsicle') else ['npx','--yes','--package=gifsicle','--','gifsicle']
used=set(manifest.values())
def compress(name):
    src=folder/name
    output=src.with_suffix('.opt.gif')
    subprocess.run([*tool,'-O3',str(src),'-o',str(output)],check=True,capture_output=True)
    if output.stat().st_size<src.stat().st_size:output.replace(src)
    else:output.unlink()
changed = {name for key,name in manifest.items() if int(key[:2]) in selected}
shared = {name for key,name in manifest.items() if int(key[:2]) not in selected}
with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(compress,sorted(changed - shared)))
# These are generated caches, not source artwork.
for old in folder.glob('bg-*.gif'):
    if old.name not in used:old.unlink()
print(f'{len(manifest)} layered stages, {len(used)} unique backdrops, {sum((folder/n).stat().st_size for n in used)/1048576:.2f} MiB')
