// Đối chiếu GLB giao cho Babylon với bảng đạo cụ trong src/game/CONTRACT.md.
// Chạy bằng node --test scripts/game/test-spec-props.mjs, không cần WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const models = [
  'duck','buffalo','rock','log','gate-pier','station','palm','banana','reed',
  'stilt-house','shop-boat','pipe','hyacinth','raft','buoy',
];
const small = new Set(['palm','banana','reed']);
const radius = { duck:.15, buffalo:1.4, rock:1 };
const length = { log:[5.5,1.4], 'gate-pier':[1,1.35], station:[6] };
const near = (a,b) => assert.ok(Math.abs(a-b) < .001, a+' m, cần '+b+' m');

// Hai bộ dựng của dự án dùng các luồng Float32 riêng và chỉ số Uint16.
function openGLB(name) {
  const bin = readFileSync(new URL('../../art/props/glb/'+name+'.glb', import.meta.url));
  assert.equal(bin.toString('ascii',0,4),'glTF');
  assert.equal(bin.readUInt32LE(4),2);
  assert.equal(bin.readUInt32LE(8),bin.length);
  const end = 20 + bin.readUInt32LE(12);
  assert.equal(bin.toString('ascii',16,20),'JSON');
  const doc = JSON.parse(bin.toString('utf8',20,end));
  assert.equal(bin.readUInt32LE(end),bin.length-end-8);
  assert.equal(bin.readUInt32LE(end+4),0x004e4942);
  assert.equal(doc.buffers.length,1);
  assert.equal(doc.buffers[0].byteLength,bin.length-end-8);
  assert.ok(!doc.buffers[0].uri && !doc.textures?.length && !doc.images?.length);
  function stream(id, indices=false) {
    const a = doc.accessors[id], v = doc.bufferViews[a.bufferView];
    assert.equal(a.componentType,indices ? 5123 : 5126);
    assert.equal(a.type,indices ? 'SCALAR' : 'VEC3');
    const bytes = bin.byteOffset+end+8+(v.byteOffset??0)+(a.byteOffset??0);
    assert.ok(!v.byteStride && v.buffer===0);
    const array = indices ? new Uint16Array(bin.buffer,bytes,a.count) : new Float32Array(bin.buffer,bytes,3*a.count);
    assert.ok(array.byteLength+(a.byteOffset??0) <= v.byteLength);
    assert.ok(bytes+array.byteLength <= bin.byteOffset+bin.length);
    return array;
  }
  return { doc,stream };
}

for (const name of models) test('GLB · '+name+' · lưới, mặt nước, kích thước và khớp', () => {
  const { doc,stream } = openGLB(name);
  assert.ok(doc.meshes.length>=1 && doc.meshes.length<=3);
  const lo=[Infinity,Infinity,Infinity], hi=lo.map(n=>-n);
  const parents = new Map(), names = new Map();
  let triangles=0, r=0;
  function walk(index, offset, parent) {
    const node = doc.nodes[index];
    assert.ok(!parents.has(index),'Nút xuất hiện ở hai nhánh');
    parents.set(index,parent);
    names.set(node.name,node);
    assert.ok(!node.matrix && !node.scale && !node.rotation,'Tư thế gốc phải giữ trục của lưới');
    const pos = offset.map((x,k)=>x+(node.translation?.[k]??0));
    for (const p of doc.meshes[node.mesh].primitives) {
      assert.equal(p.mode??4,4);
      const xyz=stream(p.attributes.POSITION);
      const normal=stream(p.attributes.NORMAL);
      const color=stream(p.attributes.COLOR_0);
      const indices=stream(p.indices,true);
      assert.equal(xyz.length,normal.length);
      assert.equal(color.length,xyz.length);
      assert.ok(color.every(v=>v>=0 && v<=1));
      assert.ok(indices.length%3===0 && indices.every(k=>3*k<xyz.length));
      // Tính cả cánh hoặc tai thứ hai khi cùng dùng một lưới.
      triangles += indices.length/3;
      for (let i=0;i<xyz.length;i+=3) {
        for (let j=0;j<3;j++) {
          const v=pos[j]+xyz[i+j];
          lo[j]=Math.min(lo[j],v);
          hi[j]=Math.max(hi[j],v);
        }
        r=Math.max(r,Math.hypot(xyz[i]+pos[0],xyz[i+2]+pos[2]));
      }
      for (let i=0;i<indices.length;i+=3) {
        const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2];
        const x=xyz[b]-xyz[a], y=xyz[b+1]-xyz[a+1], z=xyz[b+2]-xyz[a+2];
        const u=xyz[c]-xyz[a], v=xyz[c+1]-xyz[a+1], w=xyz[c+2]-xyz[a+2];
        const nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u;
        const area=Math.hypot(nx,ny,nz);
        assert.ok(area>1e-12,'Mặt suy biến');
        for (const k of [a,b,c])
          assert.ok(nx*normal[k]+ny*normal[k+1]+nz*normal[k+2] > area*.99,'Pháp tuyến ngược');
      }
    }
    for (const i of node.children??[]) walk(i,pos,node.name);
  }
  for (const root of doc.scenes[doc.scene].nodes) walk(root,[0,0,0],null);
  assert.equal(parents.size,doc.nodes.length);
  assert.ok(lo[1]<=0 && hi[1]>0,'Sai mặt nước');
  assert.ok(triangles>0 && triangles<=(small.has(name)?400:1500),triangles+' tam giác');
  if (name in radius) near(r,radius[name]);
  if (name==='rock') near(hi[1],.7);
  if (name in length) length[name].forEach((d,i)=>{
    near(lo[2*i],-d/2);
    near(hi[2*i],d/2);
  });
  if (name==='duck' || name==='buffalo') {
    const duck=name==='duck', limb=duck?'wing':'ear';
    assert.equal(parents.get(doc.nodes.indexOf(names.get('body'))),null);
    const head=names.get('head');
    assert.equal(parents.get(doc.nodes.indexOf(head)),'body');
    assert.ok(head.translation[2]<0,'Đầu phải hướng về −Z');
    for (const side of ['L','R']) {
      const part=names.get(limb+side);
      assert.equal(parents.get(doc.nodes.indexOf(part)),duck?'body':'head');
      assert.ok(part.translation[0]*(side==='L'?-1:1)>0);
    }
  }
});
