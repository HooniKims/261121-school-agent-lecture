#!/bin/zsh
# PowerPoint 17장 2·3단계용 움직이는 그림을 만든다.
# 정지 장면(authoring/frames/17-1.png, 17-2.png) 위의 영상 자리에 public/build 의 영상을 겹쳐 GIF로 저장한다.
# 영상 자리(78,156, 779x437, 모서리 10px)는 1280x720 무대 기준으로 잰 값이다. 화면 배치를 바꾸면 다시 잰다.
set -e
X=78; Y=156; W=779; H=437; R=10
FRAMES=authoring/frames
[[ -f authoring/frames-layers/layers.json ]] && FRAMES=authoring/frames-layers
OUT=authoring/frames-gif
mkdir -p $OUT
# 둥근 모서리 마스크
uv run --quiet --with pillow python - <<PY
from PIL import Image, ImageDraw
m=Image.new('L',($W,$H),0); ImageDraw.Draw(m).rounded_rectangle((0,0,$W-1,$H-1),radius=$R,fill=255); m.save('$OUT/mask.png')
PY
make(){ # make <frame> <video> <out> [배속 표시 x y w h]
  local keep="" bg="[0:v]" last="o"
  [[ -n "$4" ]] && bg="[0:v]split[bg][bg2];[bg]" && last="o2" && keep=";[bg2]crop=${6}:${7}:${4}:${5}[k];[o][k]overlay=${4}:${5}:format=auto[o2]"
  local dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$2")
  ffmpeg -loglevel error -y -loop 1 -framerate 10 -t "$dur" -i "$1" -i "$2" -loop 1 -framerate 10 -t "$dur" -i $OUT/mask.png -filter_complex "
    [1:v]fps=10,scale=${W}:${H}:flags=lanczos,format=rgba[v];[2:v]format=gray[m];[v][m]alphamerge[vm];
    ${bg}[vm]overlay=${X}:${Y}:shortest=1:format=auto[o]$keep;
    [${last}]split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" "$3"
}
make $FRAMES/17-1.png public/build/codex-ask.mp4 $OUT/17-1.gif
make $FRAMES/17-2.png public/build/codex-work.mp4 $OUT/17-2.gif 611 164 236 27
ls -la $OUT
