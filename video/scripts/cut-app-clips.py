#!/usr/bin/env python3
"""실제 앱 녹화 원본(video/raw/app-full.mp4)에서 3부에 쓸 구간을 잘라 video/clips/<이름>.mp4 로 만든다.
구간은 (시작초, 끝초, 배속). 클릭한 자리에는 빨간 고리를 0.7초 보여 준다(원본에는 커서가 없다).
가리는 곳: 왼쪽 아래 계정 사진, 앱 개인 설정 때문에 답 첫머리에 붙은 호칭, 신뢰 창의 사용자 폴더 이름.
실행: python3 video/scripts/cut-app-clips.py [이름 ...]"""
import json, subprocess, sys, os, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = f'{ROOT}/raw/app-full.mp4'
W, H = 1560, 878
CLICKS = [(s['timeMs']/1000, s['cx']*W, s['cy']*H) for s in json.load(open(f'{ROOT}/raw/app-full.cursor.json'))['samples'] if s['interactionType'] == 'click']
CLIPS = {   # 2차: 음성 길이(11~22초)에 맞춰 기다리는 구간을 더 빠르게 했다
 'folder':   [(26.5,29.0,1), (50.5,64.0,1)],
 'guide':    [(73.5,82.0,1), (82.0,100.0,3), (126.5,131.0,1), (177.0,180.0,1), (180.0,205.0,6), (227.0,234.5,1)],
 'task':     [(244.3,249.8,1), (255.0,260.0,2.5), (286.2,291.2,1), (292.0,330.0,19), (334.0,340.0,1)],
 'run':      [(347.5,356.0,1), (356.0,436.0,14), (436.0,441.0,1)],
 'result':   [(665.5,675.5,1)],
 'feedback': [(678.9,682.0,1), (877.4,879.8,1), (881.0,912.0,20), (1038.0,1040.0,1), (1046.9,1052.5,1)],
 'memory':   [(1053.3,1057.0,1), (1070.5,1073.0,1), (1074.0,1095.0,10), (1158.9,1161.5,1), (1169.3,1178.0,1)],
 'festival': [(1185.0,1193.0,1), (1193.0,1245.0,10), (1245.0,1248.0,1), (1405.5,1413.0,1)],
}
# 호칭이 보이는 시간대와 자리(창 안 좌표)
# (시작초, 끝초, x, y, w, h). 답 첫머리의 호칭, 신뢰 창에 보이는 사용자 폴더 이름
MASKS = [(253.0, 345.6, 182, 226, 53, 26), (53.4, 60.3, 632, 334, 96, 26)]
RING = f'{ROOT}/raw/ring.png'
if not os.path.exists(RING):
    subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','color=c=black@0:s=72x72,format=rgba',
        '-vf',"geq=r=229:g=38:b=43:a='if(between(hypot(X-36,Y-36),24,32),230,0)'",'-frames:v','1',RING],check=True)
def part(a, b, speed, out):
    f = ["delogo=x=12:y=832:w=38:h=38"]
    for t0, t1, x, y, w, h in MASKS:
        if a < t1 and b > t0:
            f.append(f"delogo=x={x}:y={y}:w={w}:h={h}:enable='between(t,{max(t0-a,0):.2f},{t1-a:.2f})'")
    chain = f"[0:v]{','.join(f)}[v0]"; last = 'v0'; n = 0
    for t, x, y in CLICKS:
        if a - 0.05 <= t <= b:
            n += 1
            chain += f";[{last}][1:v]overlay=x={x-36:.0f}:y={y-36:.0f}:enable='between(t,{t-a:.2f},{t-a+0.7:.2f})'[v{n}]"; last = f'v{n}'
    chain += f";[{last}]setpts=PTS/{speed},fps=30,format=yuv420p[o]"
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',str(b-a),'-i',SRC,'-loop','1','-i',RING,
        '-filter_complex',chain,'-map','[o]','-t',str((b-a)/speed),'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True)
os.makedirs(f'{ROOT}/clips', exist_ok=True)
for name in (sys.argv[1:] or CLIPS):
    with tempfile.TemporaryDirectory() as d:
        lst = []
        for i, (a, b, sp) in enumerate(CLIPS[name]):
            p = f'{d}/{i:02d}.mp4'; part(a, b, sp, p); lst.append(f"file '{p}'")
        open(f'{d}/l.txt','w').write('\n'.join(lst))
        out = f'{ROOT}/clips/{name}.mp4'
        subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{d}/l.txt','-c','copy',out],check=True)
    dur = subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out]).decode().strip()
    print(name, dur)
