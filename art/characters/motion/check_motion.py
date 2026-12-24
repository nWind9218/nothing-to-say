"""Check a reopened .blend against its capture, including the oar and motor links."""
from pathlib import Path
import sys
import json
import gzip
import bpy
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parent))
import inspection

work=Path(sys.argv[sys.argv.index('--')+1])
root=Path(__file__).resolve().parents[1]
shots=json.loads((work/'takes.json').read_text(encoding='utf8'))['shots']
frames=[(i,f,s) for i,shot in enumerate(shots) for f,s in enumerate(shot['frames'])]
n=np.load(work/'river.npz')
index={tuple(key):j for j,key in enumerate(n['ids'])}
data=n['data']
scene=bpy.context.scene
pilot='boat' in frames[0][2]
assert len(frames)==len(data)==scene.frame_end
assert len(shots)==len(scene.timeline_markers) and scene.render.fps==30
with gzip.open(root/'play'/'trio.bin.gz','rb') as binary:
    meta=json.loads(binary.read(int.from_bytes(binary.read(4),'little')))


def point(role,name,p):
    return (data[:,index[role,name]]@[*p,1])[:,:3]


def near(a,b):
    error=np.linalg.norm(a-b,axis=1)
    assert np.max(error)<.0001,(np.argmax(error),np.max(error))


# The steering linkage cannot teleport when a specific hand pose is hidden.
near(point('P2','prop|Tay ga mẫu',(.39,0,0)),point('stage','link',(0,0,0)))
near(point('stage','link',(0,0,1)),point('stage','motor',(4.85,-.39,1.25)))
near(point('stage','motor',(6.181,0,1.2)),point('stage','shaft',(6.181,0,1.2)))
near(point('stage','shaft',(6.439,0,-.29)),point('stage','screw',(6.439,0,-.29)))

# When steering and changing throttle at once, the grip is still part of
# the motor. Check every mixed frame, including the first frame after a cut.
changing=np.array([any(o['clip'] in ('P2.throttle','P2.ease') for o in s['P2']['overlays'])
                   for _,_,s in frames])
assert changing.any()
palm=sum(point(r,k,meta['anchors']['P2']['Hand.L']) for r,k in index
         if r=='P2' and k.startswith('Hand.L|'))
near(palm[changing], point('P2','prop|Tay ga mẫu',(0,0,0))[changing])
assert not data[changing,index['P2','prop|Giật máy mẫu'],3,3].any()
print('Steering and throttle',int(changing.sum()),'frames')

# Check the two grasps in hull space. No rods or portable handholds may
# follow the guest. The separate bow-rope action is outside these shots.
if not pilot:
    import gunwale
    assert not any(('stage',k) in index for k in ('supportL','supportR'))
    assert not data[:,index['NPC','prop|Mép mạn mẫu'],3,3].any()
    inverse=np.linalg.inv(data[:,index['stage','stern']])
    for shot,stations,late in ((1,(-.345,.84),139/60+.49),(3,(4.32,5.52),44/60+.87)):
        scope=np.array([i==shot for i,_,_ in frames])
        for key in ('Dây mẫu','Ghế mẫu'):
            assert not data[scope,index['NPC','prop|'+key],3,3].any(),(shot,key)
        held=np.array([i==shot and f/30>=late and s['NPC']['state'] in ('grip','climb')
                       and s['NPC']['climb']<=2.055 for i,f,s in frames])
        climb=np.array([s['NPC']['climb'] for _,_,s in frames])[held]
        assert len(climb)>80 and max(climb)>2
        planted=[]
        for side,station,end in zip('LR',stations,(-.345,.84)):
            key='Hand.'+side
            m=data[held,index['NPC',key+'|Nắm.'+side]]
            assert np.all(m[:,3,3]==1)
            x,y,z,_=(inverse[held]@m@[*meta['anchors']['NPC'][key],1.]).T
            u=np.abs(x)/6.05
            edge=-1.21*(1-np.where(x<0,.954,.50)*u**3.6)
            rise=np.where(x<0,.77,.34)*u**4
            lift=z-(.55+rise+.077)
            clearance=np.array([gunwale.outside(v) for v in x])
            assert np.max(np.abs(y-edge-.073+clearance))<1e-4
            assert np.all((y-edge>-.065)&(y-edge<.08))
            assert lift.min()>-1e-4 and lift.max()<.221
            assert np.max(np.abs(x[climb==0]-station))<1e-4
            assert np.max(np.abs(x[climb>=1.65]-end))<1e-4
            if shot==1:
                assert np.max(np.abs(x-end))<1e-4
            else:
                assert np.max(np.diff(x))<1e-4 and lift.max()>.12
            planted.append((np.abs(lift)<1e-4)&(np.abs(np.diff(x,prepend=x[0]))<1e-4))
        assert np.all(planted[0]|planted[1])
        assert np.all(np.asarray(planted)[:,(climb==0)|(climb>=1.70)])
        print('Gunwale',shot,len(climb),'frames, at least one hand fixed')

# Test the palm against the shaft throughout every power/reverse stroke.
rowing=np.array([s['P1']['clip'] in ('P1.row','P1.reverse') for _,_,s in frames])
shaft=data[rowing,index['P1','prop|Chèo mẫu']]
assert len(shaft)>0 and np.all(shaft[:,3,3]==1)
for side in 'LR':
    bone='Hand.'+side
    palm=sum(data[rowing,j] for (r,k),j in index.items() if r=='P1' and k.split('|')[0]==bone)
    local=np.linalg.inv(shaft)@palm@[*meta['anchors']['P1'][bone],1]
    assert np.max(np.abs(local[:,:2]))<1e-4
    assert np.min(local[:,2])>-1.68 and np.max(local[:,2])<.861
    print('Oar',side,len(shaft),float(local[:,2].min()),float(local[:,2].max()))

# Read back Blender's actual dependency graph at key beats and shot boundaries.
probes={0,len(frames)-1}
for marker in scene.timeline_markers:
    probes.update([max(0,marker.frame-2),marker.frame-1])
probes.update([18,38,127,169,214,287,461,468,656,907,919,943] if pilot
              else [27,105,245,295,305,342,410,422,440,505,627,754,763,790,819,842,852,
                    930,966,1203,1260,1440,1635,1658])
maximum=0.
for f in sorted(probes):
    scene.frame_set(f+1)
    i,local,state=frames[f]
    cameras=[(scene.camera,n['cameras'][f],n['widths'][f])]
    if pilot:
        close=bpy.data.objects['Cận cảnh • máy và mái chèo']
        cameras.append((close,*inspection.camera(i,local/30,state['boat']['yaw'])))
    for obj,matrix,lens in cameras:
        maximum=max(maximum,np.max(abs(matrix-np.array(obj.matrix_world))),abs(lens-obj.data.ortho_scale))
    for role in ('P1','NPC','P2'):
        rig=bpy.data.objects[role+' | Rig']
        for bone in rig.pose.bones:
            j=index.get((role,bone.name))
            if j is None and bone.name.startswith('Hand.'):
                variants=[k for (r,track),k in index.items() if r==role and
                          track.startswith(bone.name+'|') and data[f,k,3,3]]
                assert len(variants)==1,(f,role,bone.name,variants)
                j=variants[0]
            if j is None: continue
            matrix=rig.matrix_world@bone.matrix@bone.bone.matrix_local.inverted()
            maximum=max(maximum,np.max(abs(np.array(matrix)-data[f,j])))
        for prop in rig.children:
            key='prop|'+prop.name.split(' · ')[-1]
            j=index.get((role,key))
            if j is None or prop.hide_render: continue
            assert data[f,j,3,3],(f,key)
            maximum=max(maximum,np.max(abs(np.array(prop.matrix_world)-data[f,j])))
    for name in ('bow','stern','rock','motor','shaft','screw','link'):
        matrix=bpy.data.objects['Phần • '+name].matrix_world
        maximum=max(maximum,np.max(abs(np.array(matrix)-data[f,index['stage',name]])))
print('Frames',len(frames),'readback',len(probes),'max difference',maximum)
assert maximum<.001
