"""Check Blender transforms against the shared source. Run after build_house.py in Blender."""
import csv,json,struct
from pathlib import Path
import sys
folder=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
house=json.loads(Path('case/house.json').read_text())
with (folder/'house.glb').open('rb') as f:
    magic,version,size,length,kind=struct.unpack('<4sIII4s',f.read(20))
    assert magic==b'glTF' and version==2 and kind==b'JSON'
    doc=json.loads(f.read(length))
nodes={o['extras']['element']:o for o in doc['nodes'] if 'mesh' in o}
assert len(nodes)==len(house['solids'])
worst=0
with (folder/'registration.csv').open('w') as out:
    csvout=csv.writer(out)
    csvout.writerow(['id','part','export_max_error_mm','historical_plan_residual_mm','historical_registration'])
    for i,(level,label,x,y,z,w,d,h,mat) in enumerate(house['solids']):
        node=nodes[i]
        authored=[x+w/2,house['base'][level]+z+h/2,-y-d/2,w,h,d]
        recovered=node['translation']+node.get('scale',[1,1,1])
        err=max(abs(a-b) for a,b in zip(authored,recovered))*1000
        assert err<1,(i,err)
        worst=max(worst,err)
        csvout.writerow([i,label,f'{err:.6f}','','unregistered'])
print(f'{len(nodes)} transforms checked. Maximum discrepancy {worst:.6f} mm')
(folder/'zones.json').write_text(json.dumps({k:v for k,v in house.items() if k not in ('solids','palette')},indent=2))
