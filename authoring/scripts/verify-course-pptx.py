"""Check presentation order, preserved media/notes, native click timing and inserted artwork."""
from io import BytesIO
import json
from pathlib import Path
from posixpath import dirname, join, normpath
from zipfile import ZipFile
from lxml import etree as E
from PIL import Image

ns={'p':'http://schemas.openxmlformats.org/presentationml/2006/main',
    'r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    'a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
embed='{'+ns['r']+'}embed'
deck=json.loads(Path('authoring/course-export/deck.json').read_text())
def xml(z,path):return E.fromstring(z.read(path))
def rels(z,path):
    name=Path(path).name
    target=join(dirname(path),'_rels',name+'.rels')
    return {r.get('Id'):normpath(join(dirname(path),r.get('Target'))) for r in xml(z,target)}
def notes(body):
    return '\n'.join(body.xpath('.//p:sp[p:nvSpPr/p:nvPr/p:ph[@type="body"]]//a:t/text()',namespaces=ns)).replace('\r\n','\n')
def slide_order(z):
    path='ppt/presentation.xml'
    r=rels(z,path)
    return [r[id_] for id_ in xml(z,path).xpath('p:sldIdLst/p:sldId/@r:id',namespaces=ns)]
def canonical(e): return E.tostring(e,method='c14n')
def note_path(rels):return next(v for v in rels.values() if '/notesSlides/notesSlide' in v)
def images(shape):return shape.xpath('descendant-or-self::p:pic',namespaces=ns)
def target(pic,rels):return rels[pic.find('p:blipFill/a:blip',ns).get(embed)]
def assert_looping(blob):
    with Image.open(BytesIO(blob)) as im:
        assert im.n_frames>1 and im.info.get('loop')==0
        previous=im.convert('RGBA').tobytes()
        assert any(im.seek(i) is None and im.convert('RGBA').tobytes()!=previous for i in range(1,im.n_frames))

with ZipFile('public/school-agents.pptx') as z, ZipFile('authoring/pptx-templates/original-30.pptx') as prev:
    assert z.testzip() is None
    source=slide_order(prev)
    order=slide_order(z)
    assert len(order)==len(deck) and len(order)==len(set(order))
    for name in prev.namelist():
        if name.startswith('ppt/media/') or name.startswith('ppt/notesSlides/'):
            assert z.read(name)==prev.read(name),name
    for lesson,path in zip(deck,order,strict=True):
        current=xml(z,path)
        rel=rels(z,path)
        tree=current.find('p:cSld/p:spTree',ns)
        groups=tree.findall('p:grpSp',ns)
        assert len(groups)==3
        oldpath=source[(lesson['source'] or 1)-1]
        old=xml(prev,oldpath)
        timing=current.find('p:timing',ns)
        assert canonical(timing)==canonical(old.find('p:timing',ns))
        old_stages=old.xpath('p:cSld/p:spTree/p:pic|p:cSld/p:spTree/p:grpSp',namespaces=ns)
        if lesson['source']:assert oldpath==path
        for step,(group,state) in enumerate(zip(groups,lesson['states'],strict=True)):
            label=group.find('p:nvGrpSpPr/p:cNvPr',ns)
            assert label.get('id')==str(2+step) and label.get('descr')==state['title']+' · '+state['caption'],(lesson['slide'],step)
            media=[target(p,rel) for p in images(group)]
            if lesson['source']:
                orig=[target(p,rels(prev,path)) for p in images(old_stages[step])]
                assert media[:-2]==orig,(lesson['slide'],step,'original media')
                for key,field in zip(media[-2:],['counter','bar']):
                    assert z.read(key)==Path('authoring/course-export',state['id']+'-'+field+'.png').read_bytes()
            else:
                assert len(media)==3
                assert z.read(media[0])==Path('authoring/course-export',state['id']+'-base.png').read_bytes()
                artwork=z.read(media[1])
                assert artwork==Path(state['art']).read_bytes()
                assert_looping(artwork)
                mask=Image.open(BytesIO(z.read(media[2])))
                alpha=mask.getchannel('A')
                assert alpha.getextrema()==(0,255) and len(alpha.getcolors(256))>32
                ext=images(group)[1].find('p:spPr/a:xfrm/a:ext',ns)
                with Image.open(BytesIO(artwork)) as im:
                    assert abs(int(ext.get('cx'))/int(ext.get('cy'))-im.width/im.height)<.00001
        if not lesson['source']:
            expected='\n'.join(f"{i+1}단계 · {state['caption']}" for i,state in enumerate(lesson['states']))+'\n\n'+lesson['note']
            assert notes(xml(z,note_path(rel)))==expected
    print(f'{len(order)} slides / {sum(len(l["states"]) for l in deck)} states, legacy media and notes byte-identical, click timings, new pagination, added GIFs, aspect ratios, feather and narration verified')
