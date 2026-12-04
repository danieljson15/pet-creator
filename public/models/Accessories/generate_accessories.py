"""AI-assisted accessory geometry for Mewii. Python 3, no dependencies.
Run normally to rebuild GLBs/PNGs; run inside Blender to additionally save editable blends.
Coordinates here are Blender X-right, Y-back, Z-up. GLB converts to X, Z, -Y.
"""
import math, struct, json, zlib, binascii
from pathlib import Path
ROOT = Path(__file__).resolve().parent
MODELS=ROOT/'public/models'; TEXTURES=ROOT/'public/textures'
MODELS.mkdir(parents=True,exist_ok=True); TEXTURES.mkdir(parents=True,exist_ok=True)

def png(name, colors):
    n=128 if len(colors)==1 else 512
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',binascii.crc32(t+d)&0xffffffff)
    rgb=[bytes.fromhex(c) for c in colors]
    raw=b''.join(b'\0'+rgb[min(len(rgb)-1,y*len(rgb)//n)]*n for y in range(n))
    (TEXTURES/name).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b''))

PALETTE={'SunglassesFrame.png':['17191E'],'SunglassesLenses.png':['323C48'], 'OrangeFruit.png':['F28B26'],'OrangeStem.png':['815331'],'OrangeLeaf.png':['56893F'],'PartyHatTexture.png':['F9DB75','E8799B','87C9CB','F8E8CE','F9DB75','E8799B','87C9CB','F8E8CE'], 'PartyHatPomPom.png':['F4B4CC']}
for k,v in PALETTE.items():png(k,v)

def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def norm(a):
    l=math.sqrt(dot(a,a));return tuple(x/l for x in a)
def mean(pts):return tuple(sum(p[i] for p in pts)/len(pts) for i in range(3))
def g(v):return (v[0],v[2],-v[1])
class Mesh:
    def __init__(self,name,tex,rough=.8):self.name=name;self.tex=tex;self.rough=rough;self.p=[];self.n=[];self.uv=[]
    def face(self,points,uv=None,out=None):
        if uv is None:uv=[(.1,.1),(.9,.1),(.9,.9),(.1,.9)][:len(points)] if len(points)<=4 else [(0.5+0.4*math.cos(2*math.pi*i/len(points)),0.5+0.4*math.sin(2*math.pi*i/len(points))) for i in range(len(points))]
        if out is not None and dot(cross(sub(points[1],points[0]),sub(points[2],points[0])),out)<0: points=points[::-1];uv=uv[::-1]
        for i in range(1,len(points)-1):
            tri=[points[0],points[i],points[i+1]]; n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0]));
            if dot(n,n)<1e-14:continue
            self.p.extend(map(g,tri));self.n.extend([g(norm(n))]*3);self.uv.extend([uv[0],uv[i],uv[i+1]])

def octagon(w,h,c):return [(-w/2+c,-h/2),(w/2-c,-h/2),(w/2,-h/2+c),(w/2,h/2-c),(w/2-c,h/2),(-w/2+c,h/2),(-w/2,h/2-c),(-w/2,-h/2+c)]
def frame_shape(m,cx,outer,inner,front,back,yaw):
    def ring(poly,y):return [(cx+x*math.cos(yaw)-y*math.sin(yaw),x*math.sin(yaw)+y*math.cos(yaw),z) for x,z in poly]
    of,ob,inf,inb=ring(outer,front),ring(outer,back),ring(inner,front),ring(inner,back)
    for i in range(8):
        j=(i+1)%8
        m.face([of[i],of[j],inf[j],inf[i]],out=(0,-1,0));m.face([ob[i],inb[i],inb[j],ob[j]],out=(0,1,0))
        cen=mean([of[i],of[j]]); inn=mean([inf[i],inf[j]])
        m.face([of[i],ob[i],ob[j],of[j]],out=sub(cen,inn));m.face([inf[i],inf[j],inb[j],inb[i]],out=sub(inn,cen))

def prism(m,poly,cx,y0,y1,yaw=0):
    def ring(y):return [(cx+x*math.cos(yaw)-y*math.sin(yaw),x*math.sin(yaw)+y*math.cos(yaw),z) for x,z in poly]
    a,b=ring(y0),ring(y1);m.face(a,out=(0,-1,0));m.face(b,out=(0,1,0));cen=mean(a+b)
    for i in range(len(a)):
        j=(i+1)%len(a);p=[a[i],b[i],b[j],a[j]];m.face(p,out=sub(mean(p),cen))

def box_between(m,a,b,width,height):
    # Horizontal arm or bridge, with rectangular cross section.
    dx,dy,_=sub(b,a);L=math.hypot(dx,dy);side=(-dy/L*width/2,dx/L*width/2,0)
    pts=[(p[0]+s*side[0],p[1]+s*side[1],p[2]+z*height/2) for p in [a,b] for s,z in [(-1,-1),(1,-1),(1,1),(-1,1)]];cen=mean(pts)
    for ids in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:
        q=[pts[i] for i in ids];m.face(q,out=sub(mean(q),cen))

frame=Mesh('SunglassesFrame','SunglassesFrame.png',.7);lens=Mesh('SunglassesLenses','SunglassesLenses.png',.22)
for sign in [-1,1]:
    cx=sign*.94;yaw=sign*math.radians(9)
    frame_shape(frame,cx,octagon(1.70,1.05,.17),octagon(1.40,.75,.115),-.10,.10,yaw)
    prism(lens,octagon(1.415,.765,.12),cx,-.035,.035,yaw)
    # Arms angle outward slightly to follow the head's faceted sides.
    box_between(frame,(sign*1.77,.12,.13),(sign*2.00,1.37,.03),.13,.14)
box_between(frame,(-.23,-.025,.12),(.23,-.025,.12),.15,.16)

# Icosahedral sphere with optional one subdivision (80 triangles).
def ico(m,center,radii,subdiv=1,tilt=0):
    t=(1+math.sqrt(5))/2
    v=[(-1,t,0),(1,t,0),(-1,-t,0),(1,-t,0),(0,-1,t),(0,1,t),(0,-1,-t),(0,1,-t),(t,0,-1),(t,0,1),(-t,0,-1),(-t,0,1)]
    v=[norm(x) for x in v];f=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    tris=[[v[i] for i in ids] for ids in f]
    for _ in range(subdiv):
        new=[]
        for a,b,c in tris:
            ab=norm(tuple(x+y for x,y in zip(a,b)));bc=norm(tuple(x+y for x,y in zip(b,c)));ca=norm(tuple(x+y for x,y in zip(c,a)))
            new.extend([[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])
        tris=new
    def trans(v):
        x,y,z=[v[i]*radii[i] for i in range(3)];return (center[0]+x*math.cos(tilt)-z*math.sin(tilt),center[1]+y,center[2]+x*math.sin(tilt)+z*math.cos(tilt))
    for tri in tris:
        p=list(map(trans,tri));m.face(p,out=sub(mean(p),center))

def cone(m,r0,r1,h,z0=0,n=12):
    bot=[(r0*math.cos(2*math.pi*i/n),r0*math.sin(2*math.pi*i/n),z0) for i in range(n)]
    top=[(r1*math.cos(2*math.pi*i/n),r1*math.sin(2*math.pi*i/n),z0+h) for i in range(n)]
    m.face(bot,out=(0,0,-1));m.face(top,out=(0,0,1))
    for i in range(n):
        j=(i+1)%n;p=[bot[i],bot[j],top[j],top[i]];m.face(p,[(i/n,1),((i+1)/n,1),((i+1)/n,0),(i/n,0)],out=(mean(p)[0],mean(p)[1],0))
fruit=Mesh('OrangeFruit','OrangeFruit.png');ico(fruit,(0,0,.62),(.72,.72,.62),1)
# Put the actual lowest vertex at the attachment origin.
miny=min(p[1] for p in fruit.p);fruit.p=[(x,y-miny,z) for x,y,z in fruit.p];fruit_top=max(p[1] for p in fruit.p)
stem=Mesh('OrangeStem','OrangeStem.png');cone(stem,.065,.045,.19,fruit_top-.035,6)
leaf=Mesh('OrangeLeaf','OrangeLeaf.png');ico(leaf,(.29,0,fruit_top+.13),(.36,.14,.045),0,math.radians(15))
hat=Mesh('PartyHatCone','PartyHatTexture.png');cone(hat,.88,.045,2.0,n=12)
pom=Mesh('PartyHatPomPom','PartyHatPomPom.png');ico(pom,(0,0,2.10),(.22,.22,.22),0)

# Binary glTF 2.0 exporter: UVs, flat normals, embedded preview PNGs, named meshes and one root.
def export(name,meshes):
    data=bytearray();views=[];access=[];mats=[];images=[];textures=[];gmeshes=[]
    def view(buf,target=None):
        while len(data)%4:data.append(0)
        off=len(data);data.extend(buf);v={'buffer':0,'byteOffset':off,'byteLength':len(buf)}
        if target:v['target']=target
        views.append(v);return len(views)-1
    def attr(vals,typ):
        flat=[x for v in vals for x in v];idx=view(struct.pack('<'+'f'*len(flat),*flat),34962);a={'bufferView':idx,'componentType':5126,'count':len(vals),'type':typ}
        if typ=='VEC3':a.update(min=[min(v[i] for v in vals) for i in range(3)],max=[max(v[i] for v in vals) for i in range(3)])
        access.append(a);return len(access)-1
    for m in meshes:
        i=len(mats);images.append({'name':m.tex,'bufferView':view((TEXTURES/m.tex).read_bytes()),'mimeType':'image/png'});textures.append({'source':i,'sampler':0});mats.append({'name':m.name+'Material','pbrMetallicRoughness':{'baseColorTexture':{'index':i},'metallicFactor':0,'roughnessFactor':m.rough}})
        gmeshes.append({'name':m.name,'primitives':[{'attributes':{'POSITION':attr(m.p,'VEC3'),'NORMAL':attr(m.n,'VEC3'),'TEXCOORD_0':attr(m.uv,'VEC2')},'material':i,'mode':4}]})
    while len(data)%4:data.append(0)
    doc={'asset':{'version':'2.0','generator':'Mewii accessory generator (AI-assisted)'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':name+'Root','children':list(range(1,len(meshes)+1))}]+[{'name':m.name,'mesh':i} for i,m in enumerate(meshes)],'meshes':gmeshes,'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
    js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4);out=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(data))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
    (MODELS/(name+'.glb')).write_bytes(out)
    pts=[p for m in meshes for p in m.p];print(name,'triangles',sum(len(m.p)//3 for m in meshes),'GLB bounds',[(round(min(p[i] for p in pts),4),round(max(p[i] for p in pts),4)) for i in range(3)])

for name,meshes in [('sunglasses',[frame,lens]),('partyHat',[hat,pom]),('orange',[fruit,stem,leaf])]:export(name,meshes)

# If run from Blender's Text Editor or background Python, save each as an editable .blend.
# This intentionally uses new empty scenes and never opens or changes the reference cat.
if __name__=='__main__':
    try:import bpy
    except ImportError:bpy=None
    if bpy:
        for name in ['sunglasses','partyHat','orange']:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            bpy.ops.import_scene.gltf(filepath=str(MODELS/(name+'.glb')))
            bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(name+'.blend')))
