/**
 * Đặt cả đội lên xuồng trong Babylon.js.
 *
 *   const crew = createCrew({ P1, NPC, P2, boat });   // kết quả ImportMeshAsync
 *   crew.root.position ...                            // trò chơi đặt xuồng
 *   crew.pose(state, clock, cut, crash, stage);       // mỗi khung hình
 *
 * Chỗ ngồi, điểm bám và nối tay do `animator` trong play/scene.mjs tính, cùng
 * một bộ với Bến tập. Tệp này chỉ chuyển dữ liệu GLB sang dạng nó cần, rồi
 * đưa kết quả lên lưới Babylon. Đơn vị trong xuồng là 1/2,2 m, trục Z lên,
 * mũi xuồng hướng -X. `crew.root` đã đổi sang mét và trục Y lên.
 */
import { animator } from '../play/scene.mjs';
import { LOOP } from './trio-babylon.mjs';

export const ROLES = ['P1', 'NPC', 'P2'];
export const UNIT = 1 / 2.2;
const FPS = 60;

/** 'Nét · Vui | Head' trong GLB là 'Head|Nét · Vui' trong animator. */
function trackOf(name) {
  const [label, bone] = name.split(' | ');
  return (bone ?? 'prop') + '|' + label;
}

export function createCrew(files) {
  const { Matrix, Quaternion, Vector3, TransformNode } = globalThis.BABYLON;
  const scene = files.boat.meshes[0].getScene();
  const root = new TransformNode('crew', scene);
  root.scaling.setAll(UNIT);
  const meshes = [], clips = {}, anchors = {}, apply = [], drawn = [];

  const rigid = (mesh, item, space) => {
    mesh.parent = space;
    mesh.rotationQuaternion ??= Quaternion.Identity();
    apply.push(() => {
      const v = item.pose, on = v[7] !== 0;
      mesh.setEnabled(on);
      if (!on) return;
      mesh.position.set(v[0], v[1], v[2]);
      mesh.rotationQuaternion.set(v[3], v[4], v[5], v[6]);
      mesh.scaling.set(v[7], v[8], v[9]);
    });
  };

  for (const role of ROLES) {
    const { meshes: got, transformNodes, animationGroups, skeletons } = files[role];
    const bones = skeletons[0].bones;
    const space = [...transformNodes, ...got].find(n => n.name === role);
    got[0].parent = root;

    // Tư thế gốc lấy từ bind matrix, vì node có thể đang đứng ở một clip nào đó.
    const joints = bones.map(b => {
      const inverse = b.getAbsoluteInverseBindMatrix().clone();
      return { name: b.name, node: b.getTransformNode(), up: b.getParent()?.name, inverse, rest: Matrix.Invert(inverse) };
    });
    const rest = Object.fromEntries(joints.map(j => [j.name, j.rest]));
    anchors[role] = Object.fromEntries(joints.map(j => [j.name, j.rest.getTranslation().asArray()]));
    const switches = got.filter(m => m.getTotalVertices() && !m.skeleton);

    for (const group of animationGroups) {
      group.stop();
      const by = new Map();
      for (const { animation, target } of group.targetedAnimations) {
        if (!by.has(target)) by.set(target, {});
        by.get(target)[animation.targetProperty] = animation;
      }
      const all = [...by.values()].flatMap(t => Object.values(t)).flatMap(a => a.getKeys().map(k => k.frame));
      const frames = [...new Set(all)].sort((a, b) => a - b).filter((f, i, l) => !i || f - l[i - 1] > 1e-3);
      const tracks = {};
      const row = (key, i, p, q, s) =>
        (tracks[key] ??= new Float32Array(frames.length * 10)).set([...p, ...q, ...s], 10 * i);
      frames.forEach((f, i) => {
        const value = (node, path) => by.get(node)[path].evaluate(f);
        const world = {}, p = new Vector3(), q = new Quaternion();
        for (const { name, node, up, inverse } of joints) {
          const local = Matrix.Compose(Vector3.One(), value(node, 'rotationQuaternion'), value(node, 'position'));
          world[name] = up ? local.multiply(world[up]) : local;
          inverse.multiply(world[name]).decompose(undefined, q, p);
          row(name, i, p.asArray(), q.asArray(), [1, 1, 1]);
        }
        for (const mesh of switches) {
          const bone = mesh.name.split(' | ')[1], key = trackOf(mesh.name);
          // Công tắc là STEP: lấy đúng khóa gần nhất phía trước.
          const s = by.get(mesh).scaling.getKeys().findLast(k => k.frame <= f + 1e-3).value.asArray();
          if (bone) {
            const from = tracks[bone].subarray(10 * i, 10 * i + 7);
            row(key, i, from.subarray(0, 3), from.subarray(3), s);
          } else row(key, i, value(mesh, 'position').asArray(), value(mesh, 'rotationQuaternion').asArray(), s);
        }
      });
      clips[group.name] = { times: frames.map(f => f / FPS), duration: frames.at(-1) / FPS,
        loop: LOOP.has(group.name), tracks };
    }
    animationGroups.forEach(g => g.dispose());

    // Công tắc: chuyển lưới từ không gian xương về không gian nhân vật.
    for (const mesh of switches) {
      const bone = mesh.name.split(' | ')[1];
      if (bone) mesh.bakeTransformIntoVertices(rest[bone]);
      mesh.refreshBoundingInfo();
      const item = { role, track: trackOf(mesh.name) };
      meshes.push(item);
      rigid(mesh, item, space);
    }
    // Thân: kết quả của animator đã là ma trận da, nên xương phẳng và bind = I.
    const body = got.find(m => m.skeleton);
    body.parent = space;
    body.position.setAll(0);
    body.rotationQuaternion = Quaternion.Identity();
    body.scaling.setAll(1);
    const pieces = bones.map(b => ({ role, track: b.name }));
    meshes.push(...pieces);
    bones.forEach(b => b.linkTransformNode(null));
    [...bones].reverse().forEach(b => b.setParent(null, false));
    bones.forEach(b => b.updateMatrix(Matrix.Identity()));
    const m = new Matrix(), s = new Vector3(), q = new Quaternion(), p = new Vector3();
    apply.push(() => bones.forEach((bone, i) => {
      const v = pieces[i].pose;
      s.set(v[7], v[8], v[9]); q.set(v[3], v[4], v[5], v[6]); p.set(v[0], v[1], v[2]);
      Matrix.ComposeToRef(s, q, p, m);
      bone.updateMatrix(m, false, true);
    }));
    drawn.push(body, ...switches);
  }

  const hull = files.boat.meshes.filter(m => m.getTotalVertices());
  const space = [...files.boat.transformNodes, ...files.boat.meshes].find(n => n.name === 'boat');
  files.boat.meshes[0].parent = root;
  for (const mesh of hull) {
    const item = { role: 'stage', track: mesh.name };
    meshes.push(item);
    rigid(mesh, item, space);
  }
  drawn.push(...hull);
  // Anh Khoa treo dây là hình soi gương, nên mặt lưới đổi chiều.
  // Màu đỉnh có kênh alpha luôn bằng 1, không cần vẽ như vật trong suốt.
  for (const mesh of drawn) {
    mesh.material.backFaceCulling = false;
    mesh.hasVertexAlpha = false;
    // Khung bao đổi theo tư thế, cắt theo khung cũ sẽ làm mất mặt hoặc tay.
    mesh.alwaysSelectAsActiveMesh = true;
  }

  const act = animator({ meshes, clips, anchors });
  const track = (role, name) => meshes.find(m => m.role === role && m.track === name).pose;
  return {
    root, clips, anchors, meshes: drawn, track,
    pose(state, clock, cut = false, crash = null, stage = null) {
      const contact = act(state, clock, cut, crash, stage);
      for (const f of apply) f();
      return contact;
    },
    /** Biên dịch sẵn mọi nét mặt và bàn tay, để lần đổi đầu tiên không bị khuyết. */
    async warm() {
      for (const mesh of drawn) mesh.setEnabled(true);
      await scene.whenReadyAsync();
    },
    /** Vị trí khớp (đơn vị xuồng, Z lên) sau lần pose() gần nhất. */
    joint(role, name) {
      const v = track(role, name);
      const m = Matrix.Compose(new Vector3(v[7], v[8], v[9]), new Quaternion(v[3], v[4], v[5], v[6]), new Vector3(v[0], v[1], v[2]));
      return Vector3.TransformCoordinates(Vector3.FromArray(anchors[role][name]), m).asArray();
    },
    /** Tâm khuôn mặt và hướng nhìn, trong không gian xuồng. */
    face(role) {
      const v = track(role, 'Head'), q = new Quaternion(v[3], v[4], v[5], v[6]);
      const up = new Vector3(0, 0, .5).applyRotationQuaternion(q).asArray();
      return { center: this.joint(role, 'Head').map((x, i) => x + up[i]),
        forward: new Vector3(0, -1, 0).applyRotationQuaternion(q).asArray() };
    },
  };
}
