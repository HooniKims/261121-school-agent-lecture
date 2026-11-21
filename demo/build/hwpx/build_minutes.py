#!/usr/bin/env python3
"""Build the editable blank HWPX and sample with the installed hwpx skill.

Run python3 demo/build/hwpx/build_minutes.py from the project root.
Pass --skill-dir to use a different installation of the hwpx skill.
"""

import argparse
import json
import shutil
import struct
import subprocess
import sys
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from lxml import etree


HERE = Path(__file__).resolve().parent
DEMO = HERE.parent.parent / "회의록 에이전트"
LOGO = DEMO / "로고" / "학교로고.png"
FORM = DEMO / "양식" / "회의록 양식.hwpx"
SAMPLE = HERE / "견본_채운회의록.hwpx"
A4_WIDTH = 59528
A4_HEIGHT = 84189
MARGIN = 5669  # 20 mm in HWPUNIT
BODY_WIDTH = A4_WIDTH - 2 * MARGIN
NS = {
    "hp": "http://www.hancom.co.kr/hwpml/2011/paragraph",
    "hh": "http://www.hancom.co.kr/hwpml/2011/head",
    "hc": "http://www.hancom.co.kr/hwpml/2011/core",
}
BODY, TITLE, LABEL, HINT = "6", "7", "10", "11"
LEFT, CENTER, TITLE_PARA, SECTION_PARA = "0", "23", "24", "25"
LOGO_ID = "image1"


def find(node, path):
    return node.find(path, NS)


def add(node, tag, **attrs):
    prefix, name = tag.split(":")
    return etree.SubElement(node, f"{{{NS[prefix]}}}{name}", **attrs)


def write_xml(tree, path):
    tree.write(str(path), encoding="UTF-8", xml_declaration=True)


def style_header(template, destination):
    header = etree.parse(template / "header.xml")
    chars = find(header, ".//hh:charProperties")
    original_label = find(chars, f"hh:charPr[@id='{TITLE}']")
    label = deepcopy(original_label)
    label.attrib.update({"id": LABEL, "height": "1100"})
    hint = deepcopy(find(chars, f"hh:charPr[@id='{BODY}']"))
    hint.attrib.update({"id": HINT, "textColor": "#666666"})
    chars.extend((label, hint))
    chars.set("itemCnt", str(len(chars)))

    para_styles = find(header, ".//hh:paraProperties")
    body = find(para_styles, f"hh:paraPr[@id='{LEFT}']")
    find(body, "hh:align").set("horizontal", "LEFT")
    for spacing in body.findall(".//hh:lineSpacing", NS):
        spacing.set("value", "130")
    for style_id, align, before, after in (
        (CENTER, "CENTER", "0", "0"),
        (TITLE_PARA, "CENTER", "180", "950"),
        (SECTION_PARA, "LEFT", "750", "360"),
    ):
        style = deepcopy(body)
        style.set("id", style_id)
        find(style, "hh:align").set("horizontal", align)
        for property_name, value in (("prev", before), ("next", after)):
            for item in style.findall(f".//hc:{property_name}", NS):
                item.set("value", value)
        para_styles.append(style)
    para_styles.set("itemCnt", str(len(para_styles)))

    borders = find(header, ".//hh:borderFills")
    for border_id in ("3", "4"):
        border = find(borders, f"hh:borderFill[@id='{border_id}']")
        for edge in ("left", "right", "top", "bottom"):
            find(border, f"hh:{edge}Border").attrib.update({"width": "0.15 mm", "color": "#666666"})
    find(borders, "hh:borderFill[@id='4']/hc:fillBrush/hc:winBrush").set("faceColor", "#ECECEC")
    write_xml(header, destination)


def paragraph(parent, next_id, text="", char=BODY, style=LEFT):
    p = add(parent, "hp:p", id=next_id(), paraPrIDRef=style, styleIDRef="0",
            pageBreak="0", columnBreak="0", merged="0")
    run = add(p, "hp:run", charPrIDRef=char)
    if text is not None:
        add(run, "hp:t").text = text
    return p, run


def table(parent, next_id, widths, rows):
    """Rows specify a height and cells of (text or paragraphs, column span, style)."""
    _, run = paragraph(parent, next_id, text=None)
    tbl = add(run, "hp:tbl", id=next_id(), zOrder="0", numberingType="TABLE",
              textWrap="TOP_AND_BOTTOM", textFlow="BOTH_SIDES", lock="0",
              dropcapstyle="None", pageBreak="CELL", repeatHeader="0",
              rowCnt=str(len(rows)), colCnt=str(len(widths)), cellSpacing="0",
              borderFillIDRef="3", noAdjust="0")
    add(tbl, "hp:sz", width=str(sum(widths)), widthRelTo="ABSOLUTE",
        height=str(sum(height for height, _ in rows)), heightRelTo="ABSOLUTE", protect="0")
    add(tbl, "hp:pos", treatAsChar="1", affectLSpacing="0", flowWithText="1",
        allowOverlap="0", holdAnchorAndSO="0", vertRelTo="PARA", horzRelTo="COLUMN",
        vertAlign="TOP", horzAlign="LEFT", vertOffset="0", horzOffset="0")
    for margin in ("outMargin", "inMargin"):
        add(tbl, f"hp:{margin}", left="0", right="0", top="0", bottom="0")
    for row_index, (height, cells) in enumerate(rows):
        row = add(tbl, "hp:tr")
        col = 0
        for content, span, kind in cells:
            shaded = kind == "label"
            cell = add(row, "hp:tc", name="", header="0", hasMargin="1",
                       protect="0", editable="0", dirty="1", borderFillIDRef="4" if shaded else "3")
            sub = add(cell, "hp:subList", id="", textDirection="HORIZONTAL",
                      lineWrap="BREAK", vertAlign="CENTER", linkListIDRef="0",
                      linkListNextIDRef="0", textWidth="0", textHeight="0",
                      hasTextRef="0", hasNumRef="0")
            for line in content if isinstance(content, list) else [content]:
                char = LABEL if shaded else HINT if line.startswith("(") else BODY
                paragraph(sub, next_id, line, char, CENTER if kind != "left" else LEFT)
            add(cell, "hp:cellAddr", colAddr=str(col), rowAddr=str(row_index))
            add(cell, "hp:cellSpan", colSpan=str(span), rowSpan="1")
            add(cell, "hp:cellSz", width=str(sum(widths[col:col + span])), height=str(height))
            add(cell, "hp:cellMargin", left="520", right="520", top="210", bottom="210")
            col += span
        if col != len(widths):
            raise ValueError(f"Row {row_index} does not match the table grid")


def write_section(template, destination, values, helpers):
    section = etree.parse(template / "section0.xml", etree.XMLParser(remove_blank_text=True, remove_comments=True))
    root = section.getroot()
    controls = root.find(".//hp:secPr", NS).getparent()
    page = find(controls, "hp:secPr/hp:pagePr")
    page.attrib.update({"width": str(A4_WIDTH), "height": str(A4_HEIGHT)})
    margin = find(page, "hp:margin")
    for edge in ("left", "right", "top", "bottom"):
        margin.set(edge, str(MARGIN))
    margin.attrib.update({"header": "0", "footer": "0"})
    for item in list(root):
        root.remove(item)

    helpers.reset_id(1000000000)
    next_id = helpers.next_id
    logo_width = 11339  # 40 mm
    image_width, image_height = struct.unpack(">II", LOGO.read_bytes()[16:24])
    logo_height = round(logo_width * image_height / image_width)
    image_xml = helpers.make_image_para(LOGO_ID, logo_width, logo_height, LEFT)
    image = etree.fromstring(f"<root {helpers.NS_DECL}>{image_xml}</root>")[0]
    picture = find(image, "hp:run/hp:pic")
    # Paragraph placement uses the display size. The crop covers the full source
    # image in HWPUNIT, at the HWPX convention of 75 units per image pixel.
    source_width, source_height = str(image_width * 75), str(image_height * 75)
    find(picture, "hp:imgDim").attrib.update({"dimwidth": source_width, "dimheight": source_height})
    find(picture, "hp:imgClip").attrib.update({"right": source_width, "bottom": source_height})
    image.insert(0, controls)
    root.append(image)
    paragraph(root, next_id, "회의록", TITLE, TITLE_PARA)

    def label(text, span=1):
        return text, span, "label"

    def field(name, span=1):
        return values.get(name, ""), span, "left"

    label_width = 7200
    table(root, next_id, [label_width, 17500, label_width, BODY_WIDTH - 31900], [
        (3000, [label("회의명"), field("회의명", 3)]),
        (2900, [label("일시"), field("일시"), label("장소"), field("장소")]),
        (2900, [label("참석자"), field("참석자"), label("작성자"), field("작성자")]),
    ])

    agenda = [f"{n}. {item}" for n, item in enumerate(values.get("안건", []), 1)]
    discussion = [
        f"{n}. {line}" if index == 0 else f"    {line}"
        for n, topic in enumerate(values.get("논의 내용", []), 1)
        for index, line in enumerate(topic)
    ]
    table(root, next_id, [label_width, BODY_WIDTH - label_width], [
        (5400, [label("안건"), (agenda or ["(안건 목록)"], 1, "left")]),
        (14300, [label("논의 내용"), (discussion or ["(안건별 2~3줄)"], 1, "left")]),
    ])

    paragraph(root, next_id, "결정 사항", LABEL, SECTION_PARA)
    decisions = values.get("결정 사항", [["", "", ""] for _ in range(6)])
    table(root, next_id, [BODY_WIDTH - 16400, 8200, 8200], [
        (2650, [label("결정 내용"), label("담당"), label("기한")]),
        *((2700, [(decision, 1, "left"), (owner, 1, "center"), (due, 1, "center")])
          for decision, owner, due in decisions),
    ])
    table(root, next_id, [label_width, BODY_WIDTH - label_width], [
        (2950, [label("다음 회의"), field("다음 회의")]),
    ])
    write_xml(section, destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skill-dir", type=Path, default=Path.home() / ".codex/skills/hwpx")
    args = parser.parse_args()
    skill = args.skill_dir.resolve()
    scripts = skill / "scripts"
    sys.path.insert(0, str(scripts))
    import build_hwpx
    import hwpx_helpers as helpers

    template = skill / "templates" / "minutes"
    content = json.loads((HERE / "meeting-content.json").read_text(encoding="utf-8"))
    with TemporaryDirectory(prefix="school-minutes-") as work:
        temp = Path(work)
        header = temp / "header.xml"
        section = temp / "section0.xml"
        style_header(template, header)
        for output, values in ((FORM, {}), (SAMPLE, content)):
            write_section(template, section, values, helpers)
            candidate = temp / output.name
            build_hwpx.build("minutes", header, section, "회의록", "솔빛연습학교", candidate, "2026-11-18")
            images = [{"file": f"{LOGO_ID}.png", "id": LOGO_ID, "src_path": LOGO}]
            helpers.add_images_to_hwpx(candidate, images)
            helpers.update_content_hpf(candidate, images)
            for script, options in (
                ("fix_namespaces.py", []),
                ("finalize_hwpx.py", ["--strip-linesegarray", "--layout"]),
                ("validate.py", ["--layout"]),
            ):
                subprocess.run([sys.executable, str(scripts / script), str(candidate), *options], check=True)
            with TemporaryDirectory(dir=output.parent, prefix=".minutes-") as publish:
                staged = Path(publish) / output.name
                shutil.copyfile(candidate, staged)
                staged.replace(output)


if __name__ == "__main__":
    main()
