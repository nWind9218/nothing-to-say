/**
 * Phản ứng một chiều của vật nổi. Mỗi cụm được xấp xỉ bằng các đĩa
 * [x, z, bán kính] trong hệ trục của gốc cảnh. Vật dạt theo pháp tuyến
 * mạn xuồng, tách trước khi mũi chạm và khép lại sau khi đuôi qua.
 * Không ghi vào trạng thái lượt chơi, kể cả lúc đang phát lại.
 */
const { sin, cos, max, min, abs, hypot, exp } = Math;
const halfLength = 2.75, halfWidth = .55;

export function floatContact(boat, root, discs, previous = 0) {
  const a = root.rotation.y, dx = boat.x - root.position.x, dy = boat.y + root.position.z;
  const bx = dx * cos(a) + dy * sin(a), bz = dx * sin(a) - dy * cos(a);
  const heading = boat.yaw + Math.PI / 2 - a, c = cos(heading), s = sin(heading);
  let left = 0, right = 0, lu = 0, ru = 0, fullLeft = 0, fullRight = 0;
  for (const [x, z, r] of discs) {
    const u = (x - bx) * s + (z - bz) * c, v = (x - bx) * c - (z - bz) * s;
    const room = halfWidth + r + .12;
    // Xét cả cụm trước khi chọn mạn, tránh đẩy vịt mẹ sang một phía
    // rồi giật mạnh ngược lại khi mũi xuồng tới hai vịt con.
    fullLeft = max(fullLeft, room - v);
    fullRight = max(fullRight, room + v);
    const ramp = 1.6 + min(1, max(0, abs(v) - .4)) * .8;
    const gap = abs(u) - halfLength - r;
    if (gap > ramp) continue;
    const t = 1 - max(0, gap) / ramp, wake = t * t * (3 - 2 * t);
    const edge = Math.sign(u) * max(0, abs(u) - r);
    if ((room - v) * wake > left) { left = (room - v) * wake; lu = edge; }
    if ((room + v) * wake > right) { right = (room + v) * wake; ru = edge; }
  }
  // Giữ cùng phía khi tâm vật lắc qua đường giữa xuồng. Thả khi
  // ra khỏi vùng tiếp xúc để vật trở về vị trí trôi ban đầu.
  // Nếu xuồng tạt ngang qua vị trí gốc, chờ qua hết chiều dài thân
  // mới cho vật quay về. Đổi phía sớm sẽ kéo vật xuyên ngang lòng xuồng.
  const side = previous && (previous > 0 ? left : right) > 0 ? previous :
    min(left, right) <= 0 ? 0 : fullLeft <= fullRight ? 1 : -1;
  const d = side > 0 ? left : side < 0 ? -right : 0;
  const u = side > 0 ? lu : ru;
  return { x: d * c, z: -d * s, side, u };
}

// Tần số riêng, tỷ lệ giảm chấn, độ nhún. Bè trôi lâu hơn phao neo.
const FLOATS = { raft: [4.8, .74, .09], softGate: [7, .63, .16],
  hyacinth: [5.4, .77, .12], net: [8, .72, .06] };

/** Bộ nhớ chỉ của một cụm nổi. Chạy theo đồng hồ mô phỏng để dừng lúc
 * tạm dừng và bỏ vận tốc cũ khi tua lại hoặc chuyển cảnh. */
export function floatMotion(kind) {
  const [w, damping, bob] = FLOATS[kind];
  let x = 0, z = 0, vx = 0, vz = 0, side = 0, last, hit = -Infinity, power = 0;
  let previousX, previousY, anchorX, anchorZ, previousSize = 0, touching = false;
  return (boat, root, discs, impact) => {
    const time = boat.tick / 60;
    const dt = time - last;
    const travel = hypot(boat.x - previousX, boat.y - previousY);
    const [ax, az] = discs[0];
    const reset = !Number.isFinite(dt) || dt < 0 || dt > .5 || travel > 3 ||
      hypot(ax - anchorX, az - anchorZ) > 3;
    const target = floatContact(boat, root, discs, reset ? 0 : side);
    const size = hypot(target.x, target.z);
    const contact = size >= .08 && abs(target.u) < halfLength + .25;
    if (reset) {
      x = target.x; z = target.z; vx = vz = 0;
      hit = -Infinity;
    } else if (dt > 0) {
      // Lò xo giảm chấn đưa vật về vị trí trôi. Giữ bước đủ ngắn kể
      // cả khi bên nhận chỉ vẽ được 15 khung/giây.
      const steps = Math.ceil(dt * 120), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        vx += h * (w * w * (target.x - x) - 2 * damping * w * vx);
        vz += h * (w * w * (target.z - z) - 2 * damping * w * vz);
        x += vx * h; z += vz * h;
      }
      if (size) {
        const nx = target.x / size, nz = target.z / size;
        const gap = size - (x * nx + z * nz);
        if (gap > 0) {
          // Ràng buộc một chiều tại mạn, không sửa vận tốc xuồng.
          x += gap * nx; z += gap * nz;
          const kick = max(0, min(2.5, .55 * gap / dt) - (vx * nx + vz * nz));
          vx += kick * nx; vz += kick * nz;
        }
        if (contact && !touching && time - hit > .55) {
          hit = time;
          power = min(1, .32 + .13 * travel / dt + .08 * max(0, size - previousSize) / dt);
          const c = cos(boat.yaw), s = sin(boat.yaw);
          impact?.(boat.x + target.u * c - target.side * .73 * s,
            boat.y + target.u * s + target.side * .73 * c, power);
        }
      } else if (hypot(x, z) < .001 && hypot(vx, vz) < .006) x = z = vx = vz = 0;
    }
    last = time; previousX = boat.x; previousY = boat.y;
    touching = contact || (!reset && touching && !!target.side);
    anchorX = ax; anchorZ = az;
    side = target.side; previousSize = size;
    const age = time - hit;
    const lift = age < 2 ? power * bob * exp(-2.6 * age) * sin(2 * w * age) : 0;
    return { x, z, lift, roll: side * lift * .85 };
  };
}

// Dây, phao và cọc của cùng một mép lưới phải võng cùng nhau. Các lưới
// được dựng trong hệ trục gốc, chỉ nhóm phao có thêm độ nhún thẳng đứng.
export function flexNet(o, impact) {
  let meshes, moved = false;
  const apply = floatMotion('net');
  return boat => {
    if (!boat) return;
    const along = boat.s - o.f.s;
    if (!moved && (along < -6 || along > o.len + 6 || abs(boat.n) < 1)) return;
    const edge = boat.n < 0 ? 1 : -1;
    const [x, , z] = o.at(max(0, min(o.len, along)), 3.43 * edge, 0);
    const shift = apply(boat, o.root, [[x, z, .47]], impact);
    const active = !!(shift.x || shift.z || shift.lift);
    if (!active && !moved) return;
    if (!meshes) meshes = o.root.getChildMeshes(false).map(mesh => {
      const base = Float32Array.from(mesh.getVerticesData('position'));
      const points = base.slice();
      mesh.setVerticesData('position', points, true);
      return { mesh, base, points };
    });
    for (const { mesh, base, points } of meshes) {
      for (let j = 0; j < base.length; j += 3) {
        const d2 = (base[j] - x) ** 2 + (base[j + 2] - z) ** 2;
        const t = min(1, max(0, (36 - d2) / 24)), weight = t * t * (3 - 2 * t);
        points[j] = base[j] + shift.x * weight;
        points[j + 1] = base[j + 1] + shift.lift * weight;
        points[j + 2] = base[j + 2] + shift.z * weight;
      }
      mesh.updateVerticesData('position', points, true);
    }
    moved = active;
  };
}

// Bốn nguồn sóng cục bộ gần nhất. Chỉ lưu thời gian và tọa độ game,
// để các ô mặt nước ở hai bên đường nối cùng nhìn thấy một gợn.
export function waterImpulses() {
  const waves = [];
  let time;
  function reset() { waves.length = 0; time = undefined; }
  function advance(t) {
    if (t < time || t - time > .5) reset();
    time = t;
    while (waves.length && time - waves[0].start >= 1.65) waves.shift();
  }
  function hit(x, y, power, flow = [0, 0]) {
    if (!Number.isFinite(time + x + y + power) || power <= 0) return;
    const recent = waves.find(q => time - q.start < .15 && hypot(q.x - x, q.y - y) < .55);
    if (recent) { recent.power = max(recent.power, power); return; }
    if (waves.length === 4) waves.shift();
    waves.push({ x, y, start: time, power, flow });
  }
  return { advance, reset, hit, waves, get time() { return time; } };
}

/** Gợn lan từ điểm chạm. Lưới nước nâng nhẹ ở đỉnh sóng, bọt và
 * bóng rãnh tính theo từng điểm ảnh ngay cả khi ô lưới thưa 2 m. */
export function waterContact(B, material) {
  const water = waterImpulses();
  const names = ['uImpact0', 'uImpact1', 'uImpact2', 'uImpact3'];
  const uniforms = 'uniform vec4 ' + names.join(',') + ';';
  class ContactWater extends B.MaterialPluginBase {
    constructor() {
      super(material, 'NtsContactWater', 210, {});
      this._enable(true);
    }
    getClassName() { return 'NtsContactWater'; }
    getUniforms() {
      return { ubo: names.map(name => ({ name, size: 4, type: 'vec4' })), vertex: uniforms, fragment: uniforms };
    }
    bindForSubMesh(buffer) {
      names.forEach((name, i) => {
        const wave = water.waves[i];
        if (!wave) return buffer.updateFloat4(name, 0, 0, 0, 0);
        const t = water.time - wave.start;
        buffer.updateFloat4(name, wave.x + t * wave.flow[0] * .55, -wave.y - t * wave.flow[1] * .55, t, wave.power);
      });
    }
    getCustomCode(stage) {
      // xy = tâm, z = tuổi, w = cường độ. Nhánh sớm để không tính
      // căn bậc hai và pha trên cả sông khi không có va chạm.
      const code = `
        vec2 ntsRipple(vec2 p, vec4 q) {
          if (q.w <= 0.) return vec2(0.);
          vec2 d = p - q.xy;
          if (dot(d,d) > 16.) return vec2(0.);
          float r = length(d), t = q.z;
          float uneven = sin(d.x * 6. - t * 3.) * sin(d.y * 9. + t * 2.);
          r += .045 * uneven;
          float l = r - .16 - (1.45 + .7 * q.w) * t;
          float fade = q.w * smoothstep(0., .065, t) * (1. - smoothstep(.35, 1.65, t))
            * (.38 + .62 * smoothstep(-.85,-.18, uneven));
          return fade * vec2(1. - smoothstep(.0, .64, abs(l)),
            .72 * (1. - smoothstep(.016, .124, abs(l)))
            - .30 * (1. - smoothstep(.0, .16, abs(l + .15)))
            + .41 * (1. - smoothstep(.0, .09, abs(l + .35))));
        }
      `;
      const sum = p => names.map(name => 'ntsRipple(' + p + ', ' + name + ')').join('+');
      if (stage === 'vertex') return {
        CUSTOM_VERTEX_DEFINITIONS: code,
        CUSTOM_VERTEX_UPDATE_POSITION: `positionUpdated.y += .052 * min(1.3, (${sum('positionUpdated.xz')}).x);`,
      };
      return {
        CUSTOM_FRAGMENT_DEFINITIONS: code,
        CUSTOM_FRAGMENT_BEFORE_FOG: `{
          float crest = (${sum('vPositionW.xz')}).y;
          color.rgb = mix(color.rgb, vec3(.84, 1., .98), clamp(crest, 0., .94));
          color.rgb *= 1. + max(-.38, min(0., crest));
        }`,
      };
    }
  }
  new ContactWater();
  return water;
}
