/* Xoáy môi trường. Tốc độ và các bán kính lấy từ chính con sông đang chơi. */
(function () {
  'use strict';
  const B = BABYLON;
  const vertex = `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    uniform vec4 flow;   // chiều quay, tốc độ đỉnh, lực hút (m/s), cấp
    uniform vec4 radii;  // ngoài, kẹt, lõi, đỉnh tốc độ (m)
    uniform float time;
    varying vec2 local;
    varying float shore;
    varying vec4 drift;
    varying vec3 wave;

    // Lần theo mặt nước ngược về hai thời điểm xen kẽ, tránh xoắn dãn kết cấu mãi.
    vec2 source(float age, float a, float r, float omega, float sink) {
      float origin = max(.01, r + age * sink);
      float angle = a - age * omega + 2.4 * log(1. + origin);
      return vec2(cos(angle),sin(angle)) * origin;
    }
    void main() {
      local = position.xz;
      shore = uv.x;
      float r = length(local);
      float a = r < .001 ? 0. : atan(local.y,local.x) * flow.x;
      float fade = 1. - smoothstep(radii.x-2., radii.x, r);
      float peak = radii.w;
      float omega = flow.y * peak * fade / max(peak*peak,r*r);
      float sink = flow.z * fade;
      float first = mod(time,3.) - 1.5;
      float second = mod(time+1.5,3.) - 1.5;
      drift = vec4(source(first,a,r,omega,sink),source(second,a,r,omega,sink));
      // Gợn mặt nước nghiêng dần về tâm. Ngoài phễu, mép lưới nổi trên sóng sông.
      float phi = a + 2.1 * log(1.+r) - time * flow.y / peak * .45;
      float crest = sin(phi*3. + .6*sin(phi*2. + .7*r));
      float lift = smoothstep(0.,1.,r) * (1. - smoothstep(peak,radii.y,r));
      vec3 p = position;
      p.y += lift * (.023 * flow.y) * (crest + .34*sin(7.*phi+r));
      wave = vec3(crest, sin(phi*5. + .8*r), smoothstep(0.,1.5,abs(first)));
      gl_Position = worldViewProjection * vec4(p,1.);
    }
  `;

  const fragment = `
    precision highp float;
    uniform vec4 flow, radii;
    uniform vec3 river, foam, accent;
    varying vec2 local;
    varying float shore;
    varying vec4 drift;
    varying vec3 wave;

    float hash(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
      q += dot(q,q.yzx + 33.33);
      return fract((q.x+q.y)*q.z);
    }
    float water(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    vec2 ripple(vec2 p) {
      float roll = water(p*1.1);
      return vec2(roll, water(p*4.8+roll*1.4));
    }
    void main() {
      float r = length(local);
      vec2 n = mix(ripple(drift.xy),ripple(drift.zw),wave.z) - .5;
      float deep = 1.-smoothstep(0.,radii.y,r);
      float trap = step(1.5,flow.w) * (1.-smoothstep(radii.y-.35,radii.y,r));
      float core = step(2.5,flow.w) * (1.-smoothstep(radii.z-.35,radii.z,r));
      float boost = (1.-step(1.5,flow.w)) * (1.-smoothstep(7.6,8.,r));
      float motion = .5 + .5*wave.x + n.x*.46 + n.y*.16;
      float crest = smoothstep(.72,1.18,motion + .12*wave.y);
      float shine = smoothstep(.89,1.08,motion + n.y*.58 + wave.y*.15);
      float froth = smoothstep(.15,.49,n.x*.6+n.y*.94) * (.23+.77*motion);
      vec3 color = mix(river,vec3(.024,.19,.235),trap*(.29+.63*deep));
      color = mix(color,vec3(.09,.82,.72),boost*.63);
      color += vec3(.06,.18,.19) * (n.x+.6*n.y+.55*wave.y);
      color += vec3(.08,.24,.25) * crest;
      // Bọt chỉ đổi sang màu cờ khi vào vùng kẹt.
      color = mix(color,accent, trap * (.06+.61*crest));
      float spray = clamp(shine*.72+froth*.83,0.,1.)*smoothstep(.12,.88,r);
      color = mix(color,mix(foam,accent,trap*(.12-.17*n.y)),spray*(1.-boost*.28));
      // Trong lõi, bọt sáng vẫn trôi theo nước tới điểm sâu nhất.
      float lip = smoothstep(0.,radii.z,r);
      vec3 eye = mix(vec3(.015,.035,.076),accent,lip*(.62+.32*crest+.21*n.x));
      float flecks = smoothstep(.18,.5, n.y+.32*wave.y);
      color = mix(color,mix(eye,foam,(spray*.65+flecks*.22)*sqrt(lip)),core);
      // Hòa dần vào màu nước và bóng cây trên sông.
      float edge = smoothstep(radii.y,radii.x,r);
      float alpha = shore * (1. - edge) * (1. - edge*(.5-.45*crest));
      gl_FragColor = vec4(color,alpha);
    }
  `;

  // Một mặt liền. Từ cấp II trở lên, khoét nước phẳng để thấy lòng phễu thật.
  function surface(k, o, world) {
    const p = o.params, tier = p.tier || 1, w = k.T.water;
    const radius = o.f.radius || 10, trap = p.trapRadius || 5, core = p.coreRadius || 1.5, peak = p.peakRadius || 3;
    const turn = p.turn || Math.sign(o.y) || 1;
    const speed = p.maxSwirl ?? 1.35, suction = p.suctionSpeed ?? 0;
    const depth = [0, 0, .58, 1.28, 1.78][tier];
    const center = o.at(0, o.y, 0), mesh = new B.Mesh('vortex-water', k.scene);
    mesh.parent = k.group(o.root, center);
    mesh.isPickable = false;
    mesh.alphaIndex = 1; // Sau mặt sông, trước chỉ hướng và tầm chống chèo.
    mesh._noCast = true;
    if (depth) o.hole(0, o.y, trap - .12);

    const sectors = 96, bands = 60;
    const vd = new B.VertexData(), positions = [], indices = [], uvs = [];
    for (let j = 0; j <= bands; j++) {
      const r = radius * j / bands;
      const h = 2 * w.waves + .018 - depth * Math.pow(Math.max(0, 1 - r / trap), 1.6);
      for (let i = 0; i < (j ? sectors : 1); i++) {
        const a = i * 2 * Math.PI / sectors, x = r * Math.cos(a), z = r * Math.sin(a);
        const [wx, wz] = world(center[0] + x, center[2] + z);
        const bank = NTS.util.smooth(.3, 1.3, -k.edge(wx, wz));
        positions.push(x, h < 0 ? Math.max(h, k.ground(wx, wz) + .06) : h, z);
        uvs.push(bank, 0);
        if (!j) continue;
        const here = 1 + (j - 1) * sectors, b = here + i, c = here + (i + 1) % sectors;
        if (j === 1) indices.push(0, b, c);
        else indices.push(b - sectors, b, c, b - sectors, c, c - sectors);
      }
    }
    vd.positions = positions; vd.indices = indices; vd.uvs = uvs;
    vd.applyToMesh(mesh);
    const material = new B.ShaderMaterial('vx', k.scene, { vertexSource: vertex, fragmentSource: fragment }, {
      attributes: ['position', 'uv'],
      uniforms: ['worldViewProjection', 'time', 'flow', 'radii', 'river', 'foam', 'accent'],
      needAlphaBlending: true
    });
    material.backFaceCulling = false;
    material.setVector4('flow', new B.Vector4(turn, speed, suction, tier));
    material.setVector4('radii', new B.Vector4(radius, trap, core, peak));
    material.setColor3('river', NTS.util.hex(w.deep));
    material.setColor3('foam', NTS.util.hex(w.foam));
    material.setColor3('accent', NTS.util.hex(flags[tier]));
    material.setFloat('time', 0);
    mesh.material = material;
    return material;
  }

  const flags = ['', '#8dfff2', '#ffd240', '#ff892d', '#ff392d'];
  function flag(k, o, world) {
    const side = Math.sign(o.y) || 1, ds = -6;
    const pos = o.at(ds, side * (o.half(ds) + .7), 0);
    pos[1] = k.ground(...world(pos[0], pos[2]));
    const pole = k.group(o.root, pos);
    k.tube(pole, '#c79a55', [[0, -.4, 0], [.05, 1.4, 0], [0, 3, 0]], .065);
    k.ball(pole, '#f2c14e', [0, 3.05, 0], .11, { seg: 8 });
    const cloth = k.group(pole, [0, 2.92, 0]), top = [], bottom = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, z = .11 * Math.sin(7 * u), dy = .05 * Math.sin(6 * u);
      top.push([1.25 * u, -.1 - .42 * u + dy, z]);
      bottom.push([1.25 * u, -.95 + .43 * u + dy, z]);
    }
    k.ribbon(cloth, flags[o.params.tier], [top, bottom], { mat: { double: true, glow: .2 } });
    return cloth;
  }

  NTS.registerObstacle('vortex', {
    boatBack: 15, boatY: 4.5,
    variants: [{
      name: 'Nét cọ tranh dân gian',
      note: 'Mặt nước xoáy theo vận tốc dòng chảy. Bọt đổi màu trong vùng kẹt, lõi sẫm ở cấp III và IV.',
      build(k, o) {
        const angle = o.root.rotation.y, cs = Math.cos(angle), sn = Math.sin(angle), base = o.root.position;
        const world = (x, z) => [base.x + x * cs + z * sn, base.z - x * sn + z * cs];
        const water = surface(k, o, world);
        const cloth = o.params.tier > 1 ? flag(k, o, world) : null;
        if (!cloth) {
          for (const ds of [-2, -.7]) {
            const points = [o.at(ds, o.y - 1, .18), o.at(ds + .72, o.y, .18), o.at(ds, o.y + 1, .18)];
            k.tube(o.root, '#f4ffe7', points, .1, { mat: { glow: .6 }, smooth: false });
          }
        }
        return t => {
          water.setFloat('time', t);
          if (cloth) cloth.rotation.y = (o.y > 0 ? 0 : Math.PI) + .22 * Math.sin(t * 2.3);
        };
      }
    }]
  });
})();
