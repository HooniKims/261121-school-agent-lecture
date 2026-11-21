"""Insert web concept lessons into the original slide show, retaining every legacy media part and click."""
from copy import deepcopy
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED

from lxml import etree as E
import numpy as np
from PIL import Image

P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
VT = 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes'
NS = {'p':P,'a':A,'r':R}
EMU = 9525
FULL = {'x':0,'y':0,'width':1280,'height':720}


def xml(root):
    return E.tostring(root, encoding='UTF-8', xml_declaration=True, standalone=True)


def tag(ns, name):
    return f'{{{ns}}}{name}'


def pic_props(pic):
    return pic.find('p:nvPicPr/p:cNvPr', NS)


def pictures(slide):
    tree = slide.find('p:cSld/p:spTree',NS)
    return tree, [child for child in tree if child.tag in (tag(P,'grpSp'),tag(P,'pic'))]


def group(tree, old, template, sid):
    if old.tag == tag(P,'grpSp'):
        return old
    new = deepcopy(template)
    for pic in new.findall('p:pic',NS):
        new.remove(pic)
    props = new.find('p:nvGrpSpPr/p:cNvPr',NS)
    props.attrib.clear()
    props.attrib.update(pic_props(old).attrib)
    at = tree.index(old)
    tree.remove(old)
    pic_props(old).set('id',str(sid))
    new.append(old)
    tree.insert(at,new)
    return new


def rect(pic, bounds):
    xfrm = pic.find('p:spPr/a:xfrm',NS)
    xfrm.find('a:off',NS).attrib.update({'x':str(round(bounds['x']*EMU)), 'y':str(round(bounds['y']*EMU))})
    xfrm.find('a:ext',NS).attrib.update({'cx':str(round(bounds['width']*EMU)), 'cy':str(round(bounds['height']*EMU))})


def overlay(grouped, template, rels, media, bounds, shape_id, label):
    name,blob=media
    relationship='rIdOverlay'+str(shape_id)
    E.SubElement(rels,tag(PKG,'Relationship'),Id=relationship,Type=R+'/image',Target='../media/'+name)
    pic=deepcopy(template)
    props=pic_props(pic)
    props.attrib.update({'id':str(shape_id),'name':label,'descr':label})
    pic.find('p:blipFill/a:blip',NS).set(tag(R,'embed'),relationship)
    rect(pic,bounds)
    grouped.append(pic)
    return 'ppt/media/'+name,blob


def hashed_image(blob, suffix):
    return 'course-'+sha256(blob).hexdigest()[:24]+suffix,blob


def matte(folder, scene):
    black=np.asarray(Image.open(folder/(scene['id']+'-black.png')).convert('RGB'),dtype='float32')
    white=np.asarray(Image.open(folder/(scene['id']+'-white.png')).convert('RGB'),dtype='float32')
    transmission=np.clip((white-black)/255,0,1)
    # Any illustration pixel replaced by black then white gives its effective opacity
    # after the browser's feather. Everywhere outside the GIF is untouched by PowerPoint.
    alpha=1-np.mean(transmission,axis=2,keepdims=True)
    color=np.minimum(255,black/np.maximum(alpha,.00001))
    out=np.concatenate((color,alpha*255),axis=2).round().astype('uint8')
    area=scene['artRect']
    x,y=int(np.floor(area['x'])),int(np.floor(area['y']))
    right, bottom=int(np.ceil(area['x']+area['width'])),int(np.ceil(area['y']+area['height']))
    box=(max(0,x),max(0,y),min(1280,right),min(720,bottom))
    img=Image.fromarray(out).crop(box)
    stream=BytesIO();img.save(stream,format='PNG',optimize=True)
    return stream.getvalue(),dict(x=box[0],y=box[1],width=box[2]-box[0],height=box[3]-box[1])


def relation_targets(rels):
    return {x.get('Id'): x.get('Target') for x in rels}


def write_notes(template, number, notes):
    root=deepcopy(template)
    body=root.xpath('.//p:sp[p:nvSpPr/p:nvPr/p:ph[@type="body"]]//a:t',namespaces=NS)
    body[0].text=notes
    for run in body[1:]:
        run.text=''
    for txt in root.xpath('.//a:fld[@type="slidenum"]/a:t',namespaces=NS):
        txt.text=str(number)
    return xml(root)


def package(template,folder,output):
    deck=json.loads((folder/'deck.json').read_text())
    if not deck or not any(l.get('concept') for l in deck):raise ValueError('Missing concept slides')
    if any(len(l['states'])!=3 for l in deck):raise ValueError('Every slide needs three states')
    overrides={}
    schema=E.XMLSchema(E.parse('/Users/hoonikim/.agents/skills/pptx/ooxml/schemas/ISO-IEC29500-4_2016/pml.xsd'))
    with ZipFile(template) as original:
        pres=E.fromstring(original.read('ppt/presentation.xml'))
        slide_ids=pres.find('p:sldIdLst',NS)
        source_order=list(slide_ids)
        legacy_count=len(source_order)
        if [l['source'] for l in deck if not l.get('concept')]!=list(range(1,legacy_count+1)):
            raise ValueError('Original slide order does not match the preserved presentation')
        rel_path='ppt/_rels/presentation.xml.rels'
        presentation_rels=E.fromstring(original.read(rel_path))
        targets=relation_targets(presentation_rels)
        content_types=E.fromstring(original.read('[Content_Types].xml'))
        first_slide=E.fromstring(original.read('ppt/slides/slide1.xml'))
        _,first_shapes=pictures(first_slide)
        template_pic=first_shapes[0]
        _,second_shapes=pictures(E.fromstring(original.read('ppt/slides/slide2.xml')))
        template_group=next(shape for shape in second_shapes if shape.tag==tag(P,'grpSp'))
        note_template=E.fromstring(original.read('ppt/notesSlides/notesSlide1.xml'))
        next_part=legacy_count+1
        next_slideid=max(int(el.get('id')) for el in source_order)+1
        for id_ in source_order:slide_ids.remove(id_)
        for lesson in deck:
            index=lesson['slide']
            new=bool(lesson.get('concept'))
            if new:
                part=next_part;next_part+=1
                rid=f'rIdConcept{part}'
                E.SubElement(slide_ids,tag(P,'sldId'),id=str(next_slideid)).set(tag(R,'id'),rid)
                next_slideid+=1
                E.SubElement(presentation_rels,tag(PKG,'Relationship'),Id=rid,Type=R+'/slide',Target=f'slides/slide{part}.xml')
                for prefix, suffix in [('slides/slide','slide'),('notesSlides/notesSlide','notesSlide')]:
                    E.SubElement(content_types,tag(CT,'Override'),PartName=f'/ppt/{prefix}{part}.xml',ContentType=f'application/vnd.openxmlformats-officedocument.presentationml.{suffix}+xml')
                slide=deepcopy(first_slide)
                slide.find('p:cSld',NS).set('name',lesson['title'])
                rels=E.fromstring(original.read('ppt/slides/_rels/slide1.xml.rels'))
                for rel in list(rels):
                    if rel.get('Type')==R+'/image':rels.remove(rel)
                    if rel.get('Type')==R+'/notesSlide':rel.set('Target',f'../notesSlides/notesSlide{part}.xml')
                notes='\n'.join(f"{step+1}단계 · {scene['caption']}" for step,scene in enumerate(lesson['states']))+'\n\n'+lesson['note']
                overrides[f'ppt/notesSlides/notesSlide{part}.xml']=write_notes(note_template,index,notes)
                links=E.fromstring(original.read('ppt/notesSlides/_rels/notesSlide1.xml.rels'))
                for e in links:
                    if e.get('Type')==R+'/slide':e.set('Target',f'../slides/slide{part}.xml')
                overrides[f'ppt/notesSlides/_rels/notesSlide{part}.xml.rels']=xml(links)
            else:
                identifier=source_order[lesson['source']-1]
                slide_ids.append(identifier)
                file=targets[identifier.get(tag(R,'id'))]
                part=int(re.search(r'slide(\d+).xml$',file).group(1))
                slide=E.fromstring(original.read('ppt/'+file))
                rels=E.fromstring(original.read(f'ppt/slides/_rels/slide{part}.xml.rels'))
            tree,shapes=pictures(slide)
            for step,(scene,shape) in enumerate(zip(lesson['states'],shapes,strict=True)):
                shape_id=50+10*step
                grouped=group(tree,shape,template_group,shape_id)
                if new:
                    grouped.remove(grouped.find('p:pic',NS))
                    gp=grouped.find('p:nvGrpSpPr/p:cNvPr',NS)
                    gp.set('descr',scene['title']+' · '+scene['caption'])
                    base=(folder/(scene['id']+'-base.png')).read_bytes()
                    artwork=Path(scene['art']).read_bytes()
                    with Image.open(BytesIO(artwork)) as gif:
                        if gif.n_frames<2 or gif.info.get('loop')!=0:raise ValueError('New illustration must loop: '+scene['art'])
                        aspect=gif.width/gif.height; r=scene['artRect']
                        if abs(aspect-r['width']/r['height'])>0.001:raise ValueError('Animated illustration is stretched')
                    cover,bounds=matte(folder,scene)
                    media=[('슬라이드 배경과 글',base,FULL,'.png'),('움직이는 개념 삽화',artwork,scene['artRect'],'.gif'),('페더',cover,bounds,'.png')]
                else:
                    media=[('쪽 번호',(folder/(scene['id']+'-counter.png')).read_bytes(),scene['counter'],'.png'),('단계 진행',(folder/(scene['id']+'-bar.png')).read_bytes(),scene['bar'],'.png')]
                for k,(label,blob,bounds,ext) in enumerate(media):
                    name,data=overlay(grouped,template_pic,rels,hashed_image(blob,ext),bounds,shape_id+k+1,label)
                    overrides[name]=data
            schema.assertValid(slide)
            overrides[f'ppt/slides/slide{part}.xml']=xml(slide)
            overrides[f'ppt/slides/_rels/slide{part}.xml.rels']=xml(rels)
        overrides['ppt/presentation.xml']=xml(pres)
        overrides[rel_path]=xml(presentation_rels)
        overrides['[Content_Types].xml']=xml(content_types)
        props=E.fromstring(original.read('docProps/app.xml'))
        for key in ['Slides','Notes']:props.find('{*}'+key).text=str(len(deck))
        props.findall('.//'+tag(VT,'i4'))[-1].text=str(len(deck))
        titles=props.find('{*}TitlesOfParts')[0]
        for item in list(titles)[-legacy_count:]:titles.remove(item)
        for lesson in deck:E.SubElement(titles,tag(VT,'lpstr')).text=lesson['title']
        titles.set('size',str(len(titles)))
        overrides['docProps/app.xml']=xml(props)
        temp=output.with_suffix('.new.pptx')
        with ZipFile(temp,'w',ZIP_DEFLATED) as out:
            for key in original.namelist():out.writestr(key,overrides.pop(key) if key in overrides else original.read(key))
            for key,data in overrides.items():out.writestr(key,data)
    with ZipFile(temp) as z:
        if z.testzip() is not None:raise ValueError('PowerPoint ZIP CRC error')
    temp.replace(output)
    print(f'{len(deck)} slides, {sum(len(l["states"]) for l in deck)} states, {output.stat().st_size/1024**2:.2f} MiB')

if __name__=='__main__':
    args=[Path(p) for p in sys.argv[1:]] or [Path('authoring/pptx-templates/original-30.pptx'),Path('authoring/course-export'),Path('public/school-agents.pptx')]
    package(*args)
