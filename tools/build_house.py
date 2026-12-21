"""Run with Python to refresh the shared geometry, or Blender to export the scene."""
import json, os, sys, math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
rooms=[]; solids=[]; portals=[]
heights=[2.6924,2.54]
def room(key,name,x,y,X,Y):
    assert X>x and Y>y
    rooms.append([level,key,name,x,y,X,Y])
def box(name,x,y,z,w,d,h,mat='wood'):
    assert min(w,d,h)>0,(name,w,d,h)
    solids.append([level,name,*[round(v,5) for v in (x,y,z,w,d,h)],mat])
def wall(axis,c,a,b,*holes):
    # Hole tuple is start, end, key, zones, sill, head
    def piece(name,l,r,z,h,t,mat):
        if r-l<.001 or h<.001:return
        xy=(l,c-t/2,r-l,t) if axis=='x' else (c-t/2,l,t,r-l)
        box(name,*xy[:2],z,*xy[2:],h,mat)
    def segment(l,r):
        piece('Plaster',l,r,0,H,.13,'plaster')
        piece('Skirting',l,r,0,.15,.166,'trim')
        piece('Cornice',l,r,H-.12,.12,.174,'trim')
    for l,r,k,u,v,*detail in holes:
        assert l>=a and r<=b and l<r,k
        segment(a,l)
        sill,head=detail or [0,2.1]
        portals.append([level,k,u,v,axis,c,l,r,sill,head])
        piece('Lintel',l,r,head,H-head,.13,'plaster')
        piece('Casing',l-.06,r+.06,head,.09,.19,'trim')
        for j in [l-.06,r]:piece('Jamb',j,j+.06,sill,head-sill,.19,'trim')
        if sill:
            piece('Wall',l,r,0,sill,.13,'plaster')
            piece('Sill',l-.045,r+.045,sill-.06,.07,.26,'trim')
            piece('Sash',l,r,(sill+head)/2,.04,.08,'trim')
            piece('Mullion',(l+r)/2-.02,(l+r)/2+.02,sill,head-sill,.06,'trim')
        elif k.startswith('Locked'):
            piece(k,l,r,0,head,.055,'wood')
        a=r
    segment(a,b)
def win(a,u):return (a,a+.88,'Window '+u+str(a),u,'out',.78,2.21)
def furniture(x,y,w,d,h,name='Table'):
    box(name,x,y,h-.075,w,d,.075)
    for i in [x+.04,x+w-.1]:
        for j in [y+.04,y+d-.1]:box(name,i,j,0,.06,.06,h-.075)
def dining(x,y):
    furniture(x,y,1.6,.96,.76)
    for i in [x+.15,x+1]:
        for j,s in [(y-.48,0),(y+1,.39)]:
            furniture(i,j,.44,.44,.46,'Chair')
            box('Chair',i,j+s,.46,.44,.05,.45)
def bed(x,y,name):
    box(name,x,y,.25,1.55,2.0066,.15,'wood')
    box(name,x,y,.4,1.55,2.0066,.23,'linen')
    box(name,x+.1,y+1.48,.63,1.35,.4,.12,'pillow')
    box(name,x,y+1.97,.25,1.55,.06,.74)
    for i in [x,x+1.47]:
        for j in [y,y+1.92]:box('Bed post',i,j,0,.08,.08,.69)
for level,H in enumerate(heights):
    if not level:
        room('par','Parlour',0,0,4.9,4.6)
        room('hall','Front hall',4.9,0,8.4,4.6)
        room('din','Dining room',0,4.6,3.65,10.5)
        room('sit','Sitting room',3.65,4.6,8.4,9.1)
        room('kit','Kitchen',3.65,9.1,8.4,14.4)
        room('rear','Back entry',0,10.5,3.65,12.6)
        room('sink','Sink',0,12.6,1.6,14.4)
        room('pan','Pantry',1.6,12.6,3.65,14.4)
        box('Floor',0,0,-.18,8.4,14.4,.18,'floor')
        wall('x',0,0,8.4,win(1,'par'),win(3,'par'),(5.9,7,'Front','hall','out'))
        wall('x',4.6,0,8.4,(3.85,4.74,'Parlour','par','sit'),(5.15,5.98,'Hall','hall','sit'),(7.17,8,'Stair door','hall','sit'))
        wall('y',4.9,0,4.6,(1.1,2,'Entry','par','hall'))
        wall('y',3.65,4.6,14.4,(5.15,6.11,'Dining','din','sit'),(9.52,10.34,'Kitchen','din','kit'),(11.46,12.42,'Back','rear','kit'),(13.02,13.96,'Pantry','pan','kit'))
        wall('x',9.1,3.65,8.4,(3.95,4.84,'Passage','sit','kit'))
        wall('x',10.5,0,3.65)
        wall('x',12.6,0,3.65,(.54,1.36,'Sink','rear','sink'))
        wall('y',1.6,12.6,14.4)
        wall('y',0,0,14.4,win(1.6,'par'),win(5.1,'din'),win(9.2,'din'),(11.52,12.42,'Side','rear','out'),win(13,'sink'))
        wall('y',8.4,0,14.4,win(5.35,'sit'),win(7.45,'sit'),win(11,'kit'),win(12.8,'kit'))
        wall('x',14.4,0,8.4,win(2.1,'pan'),win(5.6,'kit'))
        box('Sofa',3.75,6.14,.11,.6858,2.159,.3472,'sofa')
        box('Sofa',3.75,6.14,.45,.13,2.159,.45,'sofa')
        for y in [6.14,7.9688]:box('Sofa',3.75,y,.45,.6858,.3302,.2612,'sofa')
        dining(1.02,7);furniture(5.45,6.55,.85,.85,.7);furniture(5.1,11.6,1.8,.91,.8)
        furniture(.46,.45,1.6,.69,.72);furniture(2,2,.97,.83,.71)
        box('Basin',.15,13.66,0,1.22,.61,.86,'linen')
        for i in range(16):
            box('Front tread',7.19,1.24+.205*i,0,1.12,.205,(i+1)*2.9/16,'stair')
            box('Rear tread',.21+.205*i,10.59,0,.205,.84,(i+1)*2.9/16,'stair')
    else:
        room('guest','Guest room',0,0,4.9,4.6)
        room('landing','Landing',4.9,2.07,8.4,4.6)
        room('clothes','Clothes room',4.9,0,8.4,2.07)
        room('emma','Emma’s room',0,4.6,3.65,7.7)
        room('liz','Lizzie’s room',3.65,4.6,8.4,9.1)
        room('dress','Dressing room',0,7.7,3.65,10.5)
        room('master','Parents’ room',3.65,9.1,8.4,14.4)
        room('back','Rear landing',0,10.5,3.65,12.6)
        room('wash','Wash room',0,12.6,1.6,14.4)
        room('store','Storage',1.6,12.6,3.65,14.4)
        for x,y,w,d in [(0,0,8.4,2.07),(0,2.07,7.14,2.53),(0,4.6,8.4,5.9),(3.65,10.5,4.75,1),(0,11.5,8.4,2.9)]:
            box('Floor',x,y,-.2076,w,d,.2076,'floor')
        wall('x',0,0,8.4,win(1,'guest'),win(3,'guest'),win(5.84,'clothes'))
        wall('y',0,0,14.4,win(1.6,'guest'),win(5.1,'emma'),win(9.2,'dress'),win(11.52,'back'),win(13,'wash'))
        wall('y',8.4,0,14.4,win(2.5,'landing'),win(5.35,'liz'),win(7.45,'liz'),win(11,'master'),win(12.8,'master'))
        wall('x',14.4,0,8.4,win(2.1,'store'),win(5.6,'master'))
        wall('y',4.9,0,4.6,(2.76,3.66,'Guest','guest','landing'))
        wall('x',2.07,4.9,8.4,(5.12,6.02,'Clothes','landing','clothes'))
        wall('x',4.6,0,8.4,(3.91,4.77,'Locked guest','guest','liz'),(5.2,6.09,'Bedroom','landing','liz'))
        wall('y',3.65,4.6,14.4,(5.12,5.95,'Emma','emma','liz'),(9.51,10.36,'Dressing','dress','master'),(11.53,12.41,'Landing','back','master'),(13,13.84,'Store','store','master'))
        wall('x',7.7,0,3.65);wall('x',9.1,3.65,8.4,(7.25,8.12,'Locked master','liz','master'))
        wall('x',10.5,0,3.65);wall('x',12.6,0,3.65,(.54,1.36,'Wash','back','wash'));wall('y',1.6,12.6,14.4)
        bed(1.55,2.12,'Guest bed');bed(5.18,5.52,'Bed');bed(5.2,10.5,'Bed');bed(1.84,5.44,'Bed')
        box('Bureau',.0764,3.2,0,.61,1.21,1.06)
        box('Desk',3.84,4.68,0,.96,.44,.81)
        box('Landing rail',7.08,2.1,.78,.06,1.57,.06,'trim')
        for j in range(6):box('Baluster',7.08,2.1+j*.30,0,.04,.04,.78,'trim')
    box('Chimney',5,9.12,0,2.2,1.02,H,'brick')
    box('Fireplace',5.21,8.82,0,1.78,.2,1.16,'brick')
    box('Hearth',5.55,8.78,0,1.1,.06,.83,'iron')
    box('Mantel',5.06,8.7,1.16,2.07,.38,.1)
    box('Cupboard',7.25,9.19,0,1.03,.93,H,'wood')
    box('Closet',1.87,4.18,0,1.59,.34,H,'trim')
    box('Flue',2.21,.07,0,.49,.42,H,'brick')
# Partial contexts deliberately outside the analysis graph.
for level,label,z in [(-1,'Cellar',2.18),(2,'Attic',2.1),(3,'Yard',.1)]:
    if level==3:
        box('Lot',-4,-3,-.25,16,27,.1,'ground')
        box('Barn envelope',.4,18,-.15,5.2,4.7,4.5,'shell')
        box('Street',-4,-5,-.25,16,2,.1,'iron')
        box('Cellar porch',3.4,14.4,-.14,1.65,1.92,.15,'wood')
        box('Side steps',-1.12,11.1,-.13,1,1.7,.13,'wood')
    else:
        box(label,0,0,-.16,8.4,14.4,.16,'shell')
        for y in [0,14.4]:box(label,0,y,0,8.4,.1,z,'shell')
        for x in [0,8.4]:box(label,x,0,0,.1,14.4,z,'shell')
palette=dict(floor='cfba9e',plaster='f6f2e9',trim='91745b',wood='895c42',sofa='405b55',pillow='faf7ef',linen='c6c5b6',brick='9d8171',iron='403c39',stair='af8861',shell='b9b7b1',ground='b7baac')
base=[0,2.9,5.7,0,-2.36]
data=dict(rooms=rooms,solids=solids,portals=portals,palette=palette,base=base,heights=heights,scale='schematic',north=None)
Path('case/house.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
if 'bpy' not in sys.modules:sys.exit()
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
materials={}
for key,rgb in palette.items():
    m=bpy.data.materials.new(key)
    m.diffuse_color=tuple((c/255)**2.2 for c in bytes.fromhex(rgb))+(1,)
    materials[key]=m
collections=[]
for name in ['Ground','Upper','Attic proxy','Site proxy','Cellar proxy']:
    col=bpy.data.collections.new(name)
    sc.collection.children.link(col)
    collections.append(col)
for i,(l,name,x,y,z,w,d,h,mat) in enumerate(solids):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x+w/2,y+d/2,z+h/2+base[l]))
    obj=bpy.context.object
    obj.name=f'{i:03} {name}'
    obj['element']=i
    obj['status']='Schematic'
    obj.dimensions=(w,d,h)
    obj.data.materials.append(materials[mat])
    obj.users_collection[0].objects.unlink(obj)
    collections[l].objects.link(obj)
for l,k,u,v,axis,c,a,b,s,t in portals:
    obj=bpy.data.objects.new(k,None)
    collections[l].objects.link(obj)
    obj.location=(*( (a,c) if axis=='x' else (c,a) ),base[l]+s)
    obj.empty_display_size=.08
    obj['connects']=u+' / '+v
    obj['aperture']=b-a
bpy.ops.object.select_all(action='DESELECT')
out=Path('dist').absolute()
out.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Borden.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'house.glb'),export_extras=True)
for o in sc.objects:o.select_set(o.type=='MESH' and o.name.split(' ',1)[1] not in ['Skirting','Cornice','Casing'])
bpy.ops.export_scene.gltf(filepath=str(out/'collision.glb'),use_selection=True,export_extras=True)
