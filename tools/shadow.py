"""Convert only the pinned Shadow E3M5 MJCF to the browser's indexed geometry.
Source: Google DeepMind MuJoCo Menagerie, Apache-2.0. Run from repository root.
"""
from base64 import b64encode
import hashlib, json, math, struct, subprocess
from pathlib import Path
import xml.etree.ElementTree as ET

manifest=json.loads(Path('models/shadow-manifest.json').read_text())
src='https://raw.githubusercontent.com/google-deepmind/mujoco_menagerie/'+manifest['commit']+'/shadow_hand/'
folder=Path('.cache/shadow')

def fetch(file):
    local=folder/file
    if not local.is_file():
        local.parent.mkdir(parents=True,exist_ok=True)
        data=subprocess.check_output(['curl','-fsSL','--retry','2',src+file])
    else:
        data=local.read_bytes()
    digest=hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
    assert digest==manifest['files'][file],file
    if not local.is_file():
        local.write_bytes(data)
    return data

def vector(s):
    return list(map(float,s.split()))

def rpy(body):
    w,x,y,z=vector(body.get('quat','1 0 0 0'))
    norm=w*w+x*x+y*y+z*z
    return [math.atan2(2*(w*x+y*z),norm-2*(x*x+y*y)),
            math.asin(2*(w*y-z*x)/norm),
            math.atan2(2*(w*z+x*y),norm-2*(z*z+y*y))]

def encode(values,fmt):
    return b64encode(struct.pack('<'+str(len(values))+fmt,*values)).decode()

def mesh(file,scale):
    xyz,triangles=[],[]
    for line in fetch('assets/'+file).decode().splitlines():
        fields=line.split()
        if not fields:
            continue
        if fields[0]=='v':
            assert len(fields)==4
            xyz.extend(round(float(v)*s*100000) for v,s in zip(fields[1:],scale))
        if fields[0]=='f':
            face=[int(v.split('/')[0])-1 for v in fields[1:]]
            assert len(face)==3 and min(face)>=0
            if math.prod(scale)<0:
                face.reverse()
            triangles.extend(face)
    assert max(triangles)<len(xyz)//3
    return [encode(xyz,'h'),encode(triangles,'H')]

def convert(side):
    file=side+'_hand.xml'
    xml=ET.fromstring(fetch(file))
    assets={Path(e.get('file')).stem:e for e in xml.findall('asset/mesh')}
    defaults={}
    def visit(e,parent):
        joint=e.find('joint')
        base=parent.copy()
        if joint is not None:
            base.update(joint.attrib)
        defaults[e.get('class')]=base
        for child in e.findall('default'):
            visit(child,base)
    visit(xml.find('default'),{})
    # Rebase at the wrist, retaining its two rotations and omitting the forearm.
    links=[dict(name='wrist_origin',visual=[],mass=None)]
    joints,geometry=[],{}
    def process(body,parent):
        i=len(links)
        visual=[]
        for geom in body.findall('geom'):
            if geom.get('class')!='plastic_visual':
                continue
            name=geom.get('mesh')
            key='shadow_'+side+'_'+name
            if key not in geometry:
                asset=assets[name]
                geometry[key]=mesh(asset.get('file'),vector(asset.get('scale','0.001 0.001 0.001')))
            visual.append([key,vector(geom.get('pos','0 0 0'))+rpy(geom),[1,1,1],name+'.obj'])
        links.append(dict(name=body.get('name'),visual=visual,mass=None))
        joint,=body.findall('joint')
        j={**defaults[joint.get('class')],**joint.attrib}
        assert 'pos' not in j
        lo,hi=vector(j['range'])
        axis=vector(j['axis'])
        assert abs(math.hypot(*axis)-1)<.0001 and lo<hi
        pos=vector(body.get('pos','0 0 0')) if parent else [0,0,0]
        joints.append(dict(name=j['name'],parent=parent,child=i,origin=pos+rpy(body),type='revolute',axis=axis,lower=lo,upper=hi))
        for child in body.findall('body'):
            process(child,i)
    process(xml.find('worldbody/body/body'),0)
    assert len(joints)==24 and len(geometry)==10 and len(xml.findall('actuator/position'))==20
    url=src.replace('raw.githubusercontent.com','github.com').replace('/'+manifest['commit'],'/blob/'+manifest['commit'])+file
    model=dict(brand='shadow',side=side,links=links,joints=joints,url=url,meshCount=len(geometry))
    Path('models/shadow-'+side+'.json').write_text(json.dumps(dict(model=model,geometry=geometry),separators=(',',':')))

if __name__=='__main__':
    Path('models/shadow-license.txt').write_bytes(fetch('LICENSE'))
    for side in ['left','right']:
        convert(side)
