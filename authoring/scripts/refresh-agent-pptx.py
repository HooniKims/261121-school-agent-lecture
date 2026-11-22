"""Package slide artwork with PowerPoint click timing and shared looping backgrounds."""
import json
import posixpath
import sys
import shutil
from copy import deepcopy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from lxml import etree as E

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}


def element(prefix, name, **attrs):
    return E.Element(f"{{{NS[prefix]}}}{name}", **attrs)


def serialize(root):
    return E.tostring(root, encoding='UTF-8', xml_declaration=True, standalone=True)


def properties(picture):
    return picture.find("p:nvPicPr/p:cNvPr", NS)


def stack_foreground(picture, background_id, step):
    """The group retains the original click target. Its opaque base covers the preceding scene."""
    source = properties(picture)
    group = element("p", "grpSp")
    non_visual = element("p", "nvGrpSpPr")
    non_visual.append(deepcopy(source))
    non_visual.extend([element("p", "cNvGrpSpPr"), element("p", "nvPr")])
    group.append(non_visual)
    transform = deepcopy(picture.find("p:spPr/a:xfrm", NS))
    for original, child in [("off", "chOff"), ("ext", "chExt")]:
        transform.append(element("a", child, **transform.find(f"a:{original}", NS).attrib))
    gp = element("p", "grpSpPr")
    gp.append(transform)
    group.append(gp)

    back = deepcopy(picture)
    properties(back).attrib.update({
        "id":str(10+step*2), "name":"움직이는 배경", "descr":""
    })
    back.find("p:blipFill/a:blip", NS).set(f"{{{NS['r']}}}embed", background_id)
    source.attrib.update({"id":str(11+step*2), "name":"글과 그림"})
    group.extend([back, picture])
    return group


def build(source, timing_source, result, folder):
    mapping_path = folder / 'layers.json'
    background_map = json.loads(mapping_path.read_text()) if mapping_path.exists() else {}
    schema = E.XMLSchema(E.parse('/Users/hoonikim/.agents/skills/pptx/ooxml/schemas/ISO-IEC29500-4_2016/pml.xsd'))
    overrides = {}
    temp = result.with_suffix('.new')
    with ZipFile(source) as src, ZipFile(timing_source) as previous, ZipFile(temp,'w',ZIP_DEFLATED) as out:
        slides=E.fromstring(src.read('ppt/presentation.xml')).find('p:sldIdLst',NS)
        for n in range(1,len(slides)+1):
            slide_path = f'ppt/slides/slide{n}.xml'
            rel_path = f'ppt/slides/_rels/slide{n}.xml.rels'
            slide = E.fromstring(src.read(slide_path))
            old_slide = E.fromstring(previous.read(slide_path if slide_path in previous.namelist() else 'ppt/slides/slide1.xml'))
            timing = old_slide.find("p:timing",NS)
            assert timing is not None
            old_timing = slide.find("p:timing",NS)
            if old_timing is not None:
                slide.remove(old_timing)
            rels = E.fromstring(src.read(rel_path))
            shape_tree = slide.find("p:cSld/p:spTree",NS)
            pictures = shape_tree.findall("p:pic",NS)
            assert len(pictures)==3
            for step,picture in enumerate(pictures):
                assert properties(picture).get('id')==str(2+step)
                name = f'{n:02}-{step}'
                if name not in background_map:
                    continue
                media_name = background_map[name]
                rel_id = 'rIdAmbient'+str(step+1)
                rels.append(element("rel", "Relationship", Id=rel_id, Type=NS['r']+'/image', Target='../media/'+media_name))
                ref = picture.find("p:blipFill/a:blip",NS).get(f"{{{NS['r']}}}embed")
                fg = next(r.get('Target') for r in rels if r.get('Id')==ref)
                file = posixpath.normpath(posixpath.join('ppt/slides',fg))
                # Animated foregrounds are encoded with transparency by the capture scripts.
                if file.endswith('.png'):
                    overrides[file] = (folder/(name+'.png')).read_bytes()
                position = shape_tree.index(picture)
                shape_tree.insert(position, stack_foreground(picture,rel_id,step))
            slide.append(deepcopy(timing))
            schema.assertValid(slide)
            overrides[slide_path]=serialize(slide)
            overrides[rel_path]=serialize(rels)
        for file in src.namelist():
            out.writestr(file, overrides[file] if file in overrides else src.read(file))
        for asset in sorted(set(background_map.values())):
            out.write(folder/asset, 'ppt/media/'+asset)
    temp.replace(result)


if __name__ == "__main__":
    public = Path('public/school-agents.pptx')
    raw = Path('authoring/school-raw.pptx')
    if len(sys.argv)>1:
        build(*map(Path,sys.argv[1:]))
    else:
        # The captured deck is the input to the archived PowerPoint builder.
        course = json.loads(Path('authoring/course-export/deck.json').read_text())
        with ZipFile(raw) as pkg:
            slides=E.fromstring(pkg.read('ppt/presentation.xml')).find('p:sldIdLst',NS)
            if len(slides)!=len(course):
                raise ValueError('Course and PPTX order differ. Run build-agent-slides.cjs before publishing.')
            contains_insert=any(el.get('{'+NS['r']+'}id','').startswith('rIdConcept') for el in slides)
            if contains_insert!=any(lesson.get('concept') for lesson in course):
                raise ValueError('PowerPoint is missing its current concept lessons.')
            if pkg.testzip() is not None:raise ValueError('Invalid PowerPoint ZIP')
        if contains_insert:
            temp=public.with_suffix('.new')
            shutil.copyfile(raw,temp)
            temp.replace(public)
        else:
            build(raw,public,public,Path('authoring/frames-layers'))
