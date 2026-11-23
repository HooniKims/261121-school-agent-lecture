#!/usr/bin/env python3
"""Join the recorded slide takes and app clips with narration and Korean captions."""

import argparse
from difflib import SequenceMatcher
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
VIDEO = ROOT / "video"
FPS = 30
SAMPLE_RATE = 48000
WIDTH, HEIGHT = 1920, 1080
STRIP = 155
LEAD = 9
TAIL = 15
LINE_LIMIT = 28
PUNCTUATION = r"""[.!?,。？！…][”"'’)]*$"""
APP_WIDTH, APP_HEIGHT, APP_TOP = 1600, 900, 20
APP_MATTE = "0xf5f0e4"
LOUDNESS_TARGET = "I=-14:TP=-1.5:LRA=11"
STEP_CHAPTERS = {
    "b1": "1단계 · 폴더에 자료 모으기",
    "b3": "2단계 · 안내 문서 만들기",
    "b6": "3단계 · 맡길 일과 조건 정하기",
    "b9": "4단계 · 시키고 고쳐 달라고 하기",
    "b15": "5단계 · 고쳐 준 말을 기억하게 하기",
}


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", *map(str, args)], check=True)


def probe(path, stream=None):
    options = ["-select_streams", stream, "-show_entries", "stream=duration"] if stream else [
        "-show_entries", "format=duration"
    ]
    result = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", *options, "-of", "json", path]
    ))
    if stream:
        duration = result["streams"][0].get("duration")
        return float(duration) if duration and duration != "N/A" else probe(path)
    return float(result["format"]["duration"])


def subtitle_font(size):
    override = os.environ.get("SUBTITLE_FONT")
    if override:
        return ImageFont.truetype(override, size)
    for directory in [Path.home() / "Library/Fonts", Path("/Library/Fonts"), Path("/usr/share/fonts")]:
        for name in ("Pretendard-SemiBold.otf", "Pretendard-Bold.otf", "Pretendard-Regular.otf",
                     "Pretendard-SemiBold.ttf", "PretendardVariable.ttf"):
            match = next(directory.rglob(name), None)
            if match:
                return ImageFont.truetype(str(match), size)
    fallback = Path("/System/Library/Fonts/AppleSDGothicNeo.ttc")
    if fallback.exists():
        return ImageFont.truetype(str(fallback), size, index=2)
    raise RuntimeError("Install Pretendard or set SUBTITLE_FONT to a Korean font file.")


def caption_lines(text):
    tokens = list(re.finditer(r"\S+", text))
    lines = []
    offset = 0
    while offset < len(tokens):
        position = offset
        length = 0
        while position < len(tokens):
            size = len(tokens[position].group())
            if size > LINE_LIMIT:
                raise ValueError(f"Caption has a token longer than {LINE_LIMIT} characters: {tokens[position].group()}")
            if length + bool(length) + size > LINE_LIMIT:
                break
            length += bool(length) + size
            position += 1
        # Prefer a natural pause near the line limit.
        for cut in range(position, offset, -1):
            prefix = " ".join(token.group() for token in tokens[offset:cut])
            if len(prefix) >= LINE_LIMIT // 2 and re.search(PUNCTUATION, prefix):
                position = cut
                break
        words = tokens[offset:position]
        lines.append((" ".join(token.group() for token in words), words[0].start(), words[-1].end()))
        offset = position
    if len(lines) >= 2 and len(lines[-1][0]) <= 8:
        combined = [token for token in tokens if token.start() >= lines[-2][1]]
        alternatives = []
        for cut in range(1, len(combined)):
            before = " ".join(token.group() for token in combined[:cut])
            after = " ".join(token.group() for token in combined[cut:])
            if len(before) <= LINE_LIMIT and len(after) <= LINE_LIMIT:
                score = (len(after) <= 8, not re.search(PUNCTUATION, before), abs(len(before) - len(after)))
                alternatives.append((score, cut, before, after))
        _, cut, before, after = min(alternatives)
        lines[-2:] = [
            (before, combined[0].start(), combined[cut - 1].end()),
            (after, combined[cut].start(), combined[-1].end()),
        ]
    return lines


def char_times(text, words):
    # Align displayed spelling (AGENTS.md) with the timed pronunciation (에이전츠 엠디).
    visible = [(i, c.casefold()) for i, c in enumerate(text) if c.isalnum()]
    spoken = []
    for word in words:
        chars = [c.casefold() for c in word["text"] if c.isalnum()]
        start, end = float(word["start"]), float(word["end"])
        if not math.isfinite(start) or not math.isfinite(end) or end < start:
            raise ValueError(f"Invalid word timing: {word!r}")
        for i, char in enumerate(chars):
            interval = (end - start) / len(chars)
            spoken.append((char, start + i * interval, start + (i + 1) * interval))
    if not spoken:
        return {}
    matcher = SequenceMatcher(a=[c for _, c in visible], b=[c for c, _, _ in spoken], autojunk=False)
    times = {}
    for tag, a, end_a, b, end_b in matcher.get_opcodes():
        if tag == "equal":
            for index in range(end_a - a):
                times[visible[a + index][0]] = spoken[b + index][1:]
        elif end_a > a:
            start = spoken[min(b, len(spoken) - 1)][1]
            end = spoken[end_b - 1][2] if end_b > b else start
            span = (end - start) / (end_a - a)
            for index in range(end_a - a):
                times[visible[a + index][0]] = start + index * span, start + (index + 1) * span
    return times


def captions(text, duration, words):
    lines = caption_lines(text)
    times = char_times(text, words)

    def interval(start, end):
        matched = [times[index] for index in range(start, end) if index in times]
        if matched:
            return max(0, matched[0][0]), min(duration, matched[-1][1])
        return start / len(text) * duration, end / len(text) * duration

    cues = []
    i = 0
    while i < len(lines):
        first, start, end = lines[i]
        cue = first
        i += 1
        if i < len(lines) and (not re.search(r"[.!?。？！…][”’]?$", first) or interval(start, end)[1] - interval(start, end)[0] < 1.2):
            second, _, end = lines[i]
            cue += "\n" + second
            i += 1
        begin, finish = interval(start, end)
        first_frame = LEAD + round(begin * FPS)
        end_frame = LEAD + round(finish * FPS)
        if cues:
            first_frame = max(first_frame, cues[-1][1])
        if end_frame > first_frame:
            cues.append((first_frame, end_frame, cue))
    return cues


def timestamp(frame, separator):
    ms = round(frame * 1000 / FPS)
    hours, rest = divmod(ms, 3_600_000)
    minutes, rest = divmod(rest, 60_000)
    seconds, millis = divmod(rest, 1000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}{separator}{millis:03d}"


def paint_caption(text, font, path):
    image = Image.new("RGBA", (WIDTH, STRIP))
    draw = ImageDraw.Draw(image)
    lines = text.splitlines()
    height = 52
    width = max(draw.textlength(line, font=font) for line in lines) + 48
    bottom = STRIP - 23
    top = bottom - len(lines) * height - 12
    draw.rounded_rectangle(((WIDTH - width) / 2, top, (WIDTH + width) / 2, bottom),
                           radius=13, fill=(15, 22, 20, 200))
    for index, line in enumerate(lines):
        draw.text((WIDTH / 2, top + 6 + index * height + height / 2), line,
                  font=font, fill="white", anchor="mm")
    image.save(path)


def overlay_list(directory, cues, count, font):
    blank = directory / "blank.png"
    Image.new("RGBA", (WIDTH, STRIP)).save(blank)
    rows = ["ffconcat version 1.0"]
    previous_end = 0

    def append(path, frames):
        rows.extend((f"file {path.name}", "option framerate 30", f"duration {frames / FPS:.9f}"))

    for index, (start, end, text) in enumerate(cues):
        if start > previous_end:
            append(blank, start - previous_end)
        image = directory / f"caption-{index}.png"
        paint_caption(text, font, image)
        append(image, end - start)
        previous_end = end
    if previous_end < count:
        append(blank, count - previous_end)
    rows.extend((f"file {blank.name}", "option framerate 30"))
    track = directory / "captions.ffconcat"
    track.write_text("\n".join(rows) + "\n")
    return track


def placeholder(path, name, font):
    image = Image.new("RGB", (WIDTH, HEIGHT), "#f5f0e4")
    draw = ImageDraw.Draw(image)
    draw.text((WIDTH / 2, 485), "녹화 예정", font=font, fill="#19554d", anchor="mm")
    draw.text((WIDTH / 2, 608), name, font=subtitle_font(30), fill="#34544d", anchor="mm")
    image.save(path)


def fit_video(clone, app):
    if app:
        fit = (f"scale={APP_WIDTH}:{APP_HEIGHT}:force_original_aspect_ratio=decrease:force_divisible_by=2,"
               f"setsar=1,pad={WIDTH}:{HEIGHT}:(ow-iw)/2:{APP_TOP}+({APP_HEIGHT}-ih)/2:color={APP_MATTE}")
    else:
        fit = (f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=decrease:force_divisible_by=2,"
               f"setsar=1,pad={WIDTH}:{HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=black")
    return f"fps={FPS},{fit},tpad=stop_mode=clone:stop_duration={clone},format=yuv420p"


def narration_filter(manifest):
    stats = subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-f", "concat", "-safe", "0",
         "-i", manifest, "-vn", "-af", f"loudnorm={LOUDNESS_TARGET}:print_format=json",
         "-f", "null", "-"],
        check=True, capture_output=True, text=True,
    ).stderr
    measured = json.loads(stats[stats.rfind("{"):stats.rfind("}") + 1])
    if not math.isfinite(float(measured["input_i"])):
        return "anull"
    fields = ("input_i", "input_tp", "input_lra", "input_thresh")
    values = ":".join(f"measured_{name.removeprefix('input_')}={measured[name]}" for name in fields)
    return f"loudnorm={LOUDNESS_TARGET}:{values}:offset={measured['target_offset']}:linear=true"


def assemble_piece(segment, timing, directory, font, burn):
    identifier = segment["id"]
    source = segment["source"]
    audio = ROOT / timing["audio"] if timing.get("audio") else None
    if audio and not audio.is_file():
        raise FileNotFoundError(audio)
    duration = float(timing.get("duration", len(segment["text"]) / 9.6))
    if not math.isfinite(duration) or duration < 0:
        raise ValueError(f"Invalid duration for {identifier}")
    count = math.floor(duration * FPS + LEAD + TAIL + .5)
    planned = count
    clone = 1
    app = False
    if source["type"] == "slide":
        path = VIDEO / "out/seg" / f"{identifier}.mp4"
        if not path.is_file():
            raise FileNotFoundError(f"{path} — record-slides.cjs must run first")
        actual = probe(path, "v:0")
        if abs(actual - count / FPS) > 1.1 / FPS:
            raise ValueError(f"Duration changed for {identifier}; rerun record-slides.cjs --only {identifier}")
        video = ["-i", path]
    elif source["type"] == "clip":
        path = VIDEO / "clips" / f'{source["name"]}.mp4'
        if path.is_file():
            app = True
            count = max(count, math.ceil(probe(path, "v:0") * FPS - .00001))
            clone = planned / FPS + 1
            video = ["-i", path]
        else:
            print(f"{identifier}: missing {path.name}; inserting placeholder", flush=True)
            image = directory / "placeholder.png"
            placeholder(image, source["name"], subtitle_font(90))
            video = ["-loop", "1", "-framerate", str(FPS), "-i", image]
    else:
        raise ValueError(f"Unknown source type for {identifier}: {source['type']}")
    cues = captions(segment["text"], duration, timing.get("words") or [])
    sound = ["-i", audio] if audio else ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    vf = f"{fit_video(clone, app)},trim=end_frame={count}"
    video_map = f"{vf}[v]"
    inputs = [*video, *sound]
    if burn:
        track = overlay_list(directory, cues, count, font)
        inputs.extend(("-f", "concat", "-safe", "0", "-i", track))
        video_map = f"{vf}[base];[base][2:v]overlay=0:{HEIGHT - STRIP}:repeatlast=0[v]"
    # Use PCM until concatenation. Encoding AAC for each piece adds encoder delay at cuts.
    path = directory / "piece.mov"
    fades = ""
    if audio and duration >= .06:
        fades = f",afade=t=in:d=0.015,afade=t=out:st={duration - .025:.9f}:d=0.025"
    samples = count * (SAMPLE_RATE // FPS)
    audio_filter = (f"atrim=duration={duration:.9f},asetpts=PTS-STARTPTS{fades},"
                    f"adelay=300:all=1,aresample={SAMPLE_RATE},apad,atrim=end_sample={samples}")
    ffmpeg(*inputs, "-filter_complex_threads", "2", "-filter_complex", f"[0:v]{video_map}",
           "-map", "[v]", "-map", "1:a:0",
           "-af", audio_filter, "-c:v", "libx264", "-crf", "17", "-preset", "veryfast",
           "-threads", "4", "-pix_fmt", "yuv420p", "-video_track_timescale", "90000",
           "-c:a", "pcm_s16le", "-ac", "2", path)
    return path, count, cues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-burn", action="store_true", help="Write the SRT without burning captions into the MP4.")
    parser.add_argument("--estimate", action="store_true", help="Ignore timing.json and make a silent proof.")
    parser.add_argument("--only", help="Build a proof from comma-separated segment IDs in script order.")
    parser.add_argument("--out", type=Path, default=VIDEO / "out", help="Output directory.")
    args = parser.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    segments = json.loads((VIDEO / "segments.json").read_text())
    if args.only:
        chosen = set(args.only.split(","))
        unknown = chosen - {segment["id"] for segment in segments}
        if unknown:
            parser.error("Unknown IDs: " + ", ".join(sorted(unknown)))
        segments = [segment for segment in segments if segment["id"] in chosen]
    if any(not re.fullmatch(r"[\w-]+", segment["id"], re.ASCII) for segment in segments):
        parser.error("Invalid segment ID.")
    if not segments:
        parser.error("No segments selected.")
    timing_path = VIDEO / "timing.json"
    timing = json.loads(timing_path.read_text()) if not args.estimate and timing_path.is_file() else {}
    font = subtitle_font(38) if not args.no_burn else None

    starts, chapters, subtitles = [], [], []
    parts, youtube_chapters = [], []
    start = 0
    with tempfile.TemporaryDirectory(prefix="assemble-", dir=out) as temporary:
        temp = Path(temporary)
        pieces = []
        for segment in segments:
            identifier = segment["id"]
            directory = temp / identifier
            directory.mkdir()
            path, count, cues = assemble_piece(segment, timing.get(identifier, {}), directory, font, not args.no_burn)
            starts.append((identifier, start, count))
            if not parts or parts[-1][1] != segment["part"]:
                parts.append((start, segment["part"]))
                if not segment["part"].startswith("2부"):
                    youtube_chapters.append((start, segment["part"]))
            if identifier in STEP_CHAPTERS:
                youtube_chapters.append((start, STEP_CHAPTERS[identifier]))
            title = " ".join(segment["text"].split())
            chapters.append(f"{timestamp(start, '.')}  {identifier}  {title}")
            pieces.append(f"file {path.relative_to(temp).as_posix()}\nduration {count / FPS:.9f}")
            for begin, end, text in cues:
                subtitles.append(f"{len(subtitles) + 1}\n{timestamp(start+begin, ',')} --> {timestamp(start+end, ',')}\n{text}\n")
            start += count
            print(f"{identifier}: {count / FPS:.3f}s", flush=True)
        manifest = temp / "pieces.ffconcat"
        manifest.write_text("ffconcat version 1.0\n" + "\n".join(pieces) + "\n")
        movie = temp / "school-agent.mp4"
        samples = start * (SAMPLE_RATE // FPS)
        master_audio = (f"{narration_filter(manifest)},aresample={SAMPLE_RATE},apad,"
                        f"atrim=end_sample={samples},asetpts=N/SR/TB")
        ffmpeg("-f", "concat", "-safe", "0", "-i", manifest, "-map", "0:v", "-map", "0:a",
               "-c:v", "copy", "-af", master_audio, "-c:a", "aac",
               "-b:a", "192k", "-movflags", "+faststart", movie)
        actual = probe(movie)
        if abs(actual - start / FPS) > .12:
            raise RuntimeError(f"Unexpected output duration: {actual:.3f}s, expected {start / FPS:.3f}s")
        checks = out / "check"
        checks.mkdir(exist_ok=True)
        for identifier, begin, count in starts:
            when = (begin + min(count // 2, 105)) / FPS
            ffmpeg("-ss", f"{when:.6f}", "-i", movie, "-frames:v", "1", "-q:v", "3",
                   checks / f"{identifier}.jpg")
        movie.replace(out / movie.name)
    # 영상과 같은 이름이면 재생기가 자동으로 불러와 구운 자막과 겹친다. 이름을 다르게 둔다.
    (out / "captions-ko.srt").write_text("\n".join(subtitles), encoding="utf-8")
    youtube = [f"{timestamp(begin,'.').split('.')[0]}  {part}" for begin, part in parts]
    (out / "chapters.txt").write_text(
        "\n".join(["YouTube 챕터", *youtube, "", "토막별 시작 시각", *chapters]) + "\n",
        encoding="utf-8",
    )
    (out / "chapters-youtube.txt").write_text(
        "\n".join(f"{begin // FPS // 60:02d}:{begin // FPS % 60:02d} {part}"
                  for begin, part in youtube_chapters) + "\n",
        encoding="utf-8",
    )
    print(f"{len(segments)} segments, {actual:.3f}s — {out / 'school-agent.mp4'}")


if __name__ == "__main__":
    main()
