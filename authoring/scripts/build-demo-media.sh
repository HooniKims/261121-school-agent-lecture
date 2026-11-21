#!/bin/zsh
# Recordly에서 내보낸 원본 영상으로 17·18장에 쓰는 영상 두 개와 그림을 만든다.
# 프로젝트 루트에서 실행: zsh authoring/scripts/build-demo-media.sh
#
# 1) 강조 상자: authoring/recordly/boxes.tsv 의 각 줄(시작초 끝초 x y w h)마다
#    원본 영상 위에 빨간 네모를 그린다. 위치는 find-box.py 로 프레임에서 잰 값이다.
# 2) 요청 장면(codex-ask)과 작업 과정(codex-work)으로 자르고, 기다리는 구간은 빠르게 돌린다.
# 3) 왼쪽 아래 계정 사진은 창 배경색 상자로 가린다.
# 시각 값은 authoring/recordly/cuts.env 에 둔다. 다시 녹화하면 두 파일을 새 영상에 맞춘다.
set -e
SRC="authoring/recordly/회의록-에이전트-recordly.mp4"
OUT="public/build"
source authoring/recordly/cuts.env
ENC=(-an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -r 30)
mkdir -p "$OUT"

# 빨간 네모: 두께 4px 빨강 + 바깥 2px 흰 테두리로 어떤 배경에서도 보이게 한다.
BOXES=""
while read -r t0 t1 x y w h; do
  [[ -z "$t0" || "$t0" == \#* ]] && continue
  BOXES+="drawbox=x=$((x-2)):y=$((y-2)):w=$((w+4)):h=$((h+4)):color=white@0.9:t=2:enable='between(t,${t0},${t1})',"
  BOXES+="drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=0xE5262B:t=4:enable='between(t,${t0},${t1})',"
done < authoring/recordly/boxes.tsv
BASE="${MASK},${BOXES%,}"
FIRST_BOX=$(grep -v '^#' authoring/recordly/boxes.tsv | head -1)
read -r _ _ FX FY FW FH <<< "$FIRST_BOX"
OPEN_BOX="drawbox=x=$((FX-2)):y=$((FY-2)):w=$((FW+4)):h=$((FH+4)):color=white@0.9:t=2,drawbox=x=${FX}:y=${FY}:w=${FW}:h=${FH}:color=0xE5262B:t=4"

ffmpeg -loglevel error -y -ss "$OPEN_AT" -i "$SRC" -frames:v 1 -vf "$MASK,$OPEN_BOX" -q:v 3 "$OUT/codex-open.jpg"

ffmpeg -loglevel error -y -i "$SRC" -vf "$BASE,trim=$ASK_FROM:$ASK_TO,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=1.5" "${ENC[@]}" "$OUT/codex-ask.mp4"

ffmpeg -loglevel error -y -i "$SRC" -filter_complex "
[0:v]$BASE,split=3[x][y][z];
[x]trim=$WORK_FROM:$FAST_TO,setpts=(PTS-STARTPTS)/${FAST}[a];
[y]trim=$FAST_TO:$SLOW_TO,setpts=(PTS-STARTPTS)/2[b];
[z]trim=$SLOW_TO:$END,setpts=(PTS-STARTPTS)/${END_SPEED}[c];
[a][b][c]concat=n=3:v=1,fps=30,tpad=stop_mode=clone:stop_duration=3[v]" -map "[v]" "${ENC[@]}" "$OUT/codex-work.mp4"

for name in codex-ask codex-work; do
  ffmpeg -loglevel error -y -i "$OUT/$name.mp4" -frames:v 1 -q:v 3 "$OUT/$name-start.jpg"
  ffmpeg -loglevel error -y -sseof -0.2 -i "$OUT/$name.mp4" -frames:v 1 -update 1 -q:v 3 "$OUT/$name-end.jpg"
  # 영상을 재생하지 못하는 브라우저에서 build-art.js 가 대신 보여 주는 GIF
  ffmpeg -loglevel error -y -i "$OUT/$name.mp4" -vf "fps=12,scale=1040:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" "$OUT/$name.gif"
done

# 18장 결과 그림: 에이전트가 저장한 회의록(HWPX)을 rhwp로 렌더링한 1쪽
node demo/build/tools/hwpx2png.mjs "$PWD/authoring/recordly/result/2026-11-18_교직원협의회_회의록.hwpx" "$PWD/$OUT/result.png"
ls -la "$OUT"
