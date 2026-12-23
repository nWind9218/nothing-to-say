/* Dùng chung: hiệu ứng mặt nước cho current, wind, waves, rain. Nạp trước obstacles/*. */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS, U = NTS.util, hex = U.hex, lerp = U.lerp, smooth = U.smooth, clamp = U.clamp;
  class NearFade extends B.MaterialPluginBase {
    constructor(m) { super(m, 'NtsNear', 210, { NTSNEAR: false }); this._enable(true); }
    getClassName() { return 'NtsNearPlugin'; }
    prepareDefines(d) { d.NTSNEAR = true; }
    getCustomCode(t) { return t === 'fragment' ? { CUSTOM_FRAGMENT_UPDATE_ALPHA: 'alpha *= smoothstep(5.5, 14.0, distance(vEyePosition.xyz, vPositionW));' } : null; }
  }

  /* ---------- NTS.fx ---------- */
  var fx = NTS.fx = {
    /** kho theo từng cảnh: texture, vật liệu, khối gộp chỉ tạo một lần */
    once: function (k, key, make) { var c = k._fx = k._fx || {}; return c[key] || (c[key] = make()); },
    glow: function (k) { return k.T.decalGlow || 0.95; },
    /** texture lặp, vẽ nét trắng trên nền trong; phía TRÊN canvas = chiều +v */
    tex: function (k, name, w, h, draw) { return fx.once(k, 't:' + name, function () { var t = k.canvasTex(w, h, function (c) { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#fff'; draw(c, w, h); }, true); t.wrapU = t.wrapV = 1; t.anisotropicFilteringLevel = 8; return t; }); },
    /** vật liệu không ăn sáng: màu + độ trong lấy từ texture (không viền đen) */
    flat: function (k, name, color, tex, alpha, z) {
      return fx.once(k, 'm:' + name, function () {
        var m = new B.StandardMaterial('fx-' + name, k.scene); m.disableLighting = true; m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.emissiveColor = hex(color).scale(fx.glow(k));
        if (tex) m.opacityTexture = tex; m.alpha = alpha == null ? 1 : Math.min(alpha, 0.999); m.backFaceCulling = false; if (z !== 0) m.zOffset = z || -3; else new NearFade(m); k.waterMesh.alphaIndex = 0; return m;
      });
    },
    /** vật liệu đất nặn đọc màu theo đỉnh / theo bản sao */
    clay: function (k, glow) { return fx.once(k, 'clay' + (glow || 0), function () { var m = new B.StandardMaterial('fx-clay', k.scene), g = glow || 0.16; m.diffuseColor = B.Color3.White(); m.emissiveColor = new B.Color3(g, g, g); m.specularColor = new B.Color3(0.08, 0.08, 0.08); m.backFaceCulling = false; m.twoSidedLighting = true; m.maxSimultaneousLights = 6; return m; }); },
    /** bảng tra (ds, y) → toạ độ cục bộ, khỏi tính lại khúc cua mỗi khung */
    lane: function (o, a, b) {
      var X = [], Z = [], A = [], H = [], n = Math.ceil(b - a) + 1; for (var i = 0; i <= n; i++) { var p = o.at(a + i, 0, 0); X.push(p[0]); Z.push(p[2]); A.push(o.yaw(a + i)); H.push(o.half(a + i)); }
      var out = { x: 0, z: 0, a: 0, half: 0 };
      return function (ds, y) { var u = clamp(ds - a, 0, n - 0.001), i = Math.floor(u), f = u - i, an = lerp(A[i], A[i + 1], f); out.a = an; out.half = lerp(H[i], H[i + 1], f); y = y || 0; out.x = lerp(X[i], X[i + 1], f) - y * Math.cos(an); out.z = lerp(Z[i], Z[i + 1], f) + y * Math.sin(an); return out; };
    },
    /** dải bám sông (1 lượt vẽ). c: {from,to,y0(half),y1(half),cols,step,h|h(ds,q),uv(ds,y,q),alpha(ds,q)} — q: 0..1 ngang dải */
    strip: function (k, o, mat, c) {
      var pos = [], uv = [], col = [], nor = [], ind = [], C = c.cols || 6, n = Math.ceil((c.to - c.from) / (c.step || 1.5));
      for (var j = 0; j <= n; j++) { var ds = lerp(c.from, c.to, j / n), hf = o.half(ds), a = c.y0(hf), b = c.y1(hf); for (var i = 0; i <= C; i++) { var q = i / C, y = lerp(a, b, q), p = o.at(ds, y, typeof c.h === 'function' ? c.h(ds, q) : c.h == null ? 0.11 : c.h), t = c.uv(ds, y, q); pos.push(p[0], p[1], p[2]); uv.push(t[0], t[1]); nor.push(0, 1, 0); col.push(1, 1, 1, c.alpha ? c.alpha(ds, q) : 1); if (i < C && j < n) { var e = j * (C + 1) + i; ind.push(e, e + 1, e + C + 1, e + 1, e + C + 2, e + C + 1); } } }
      return fx.mesh(k, o, mat, pos, ind, col, uv, nor);
    },
    mesh: function (k, o, mat, pos, ind, col, uv, nor) {
      var m = new B.Mesh('fx', k.scene), v = new B.VertexData(); v.positions = pos; v.indices = ind; v.colors = col; v.uvs = uv || new Array(pos.length / 3 * 2).fill(0); if (!nor) { nor = []; B.VertexData.ComputeNormals(pos, ind, nor); } v.normals = nor; v.applyToMesh(m, false);
      m.material = mat; m.hasVertexAlpha = !!(mat && mat.disableLighting); m.isPickable = false; m._noCast = true; if (o) m.parent = o.root; else m.setEnabled(false); return m;
    },
    /** gộp cụm khối đất nặn thành MỘT mesh tô màu theo đỉnh */
    bake: function (k, name, build, glow) {
      return fx.once(k, 'b:' + name, function () {
        var r = k.group(null); build(r); r.computeWorldMatrix(true); var ms = r.getChildMeshes(false).filter(function (m) { return m.getTotalVertices() > 0; });
        ms.forEach(function (m) { m.computeWorldMatrix(true); var c = m.material.diffuseColor, n = m.getTotalVertices(), a = new Float32Array(n * 4); for (var i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } m.setVerticesData('color', a); if (!m.getVerticesData('uv')) m.setVerticesData('uv', new Float32Array(n * 2)); });
        var g = B.Mesh.MergeMeshes(ms, true, true); g.material = fx.clay(k, glow); g.isPickable = false; g.setEnabled(false); r.dispose(); return g;
      });
    },
    /** đàn n bản sao của src (1 lượt vẽ). set(i, x,h,z, yaw, pitch, roll, sx,sy,sz), tint(i,'#hex'|null,alpha), done() */
    swarm: function (k, o, src, n, opt) {
      opt = opt || {}; var m = src.clone('fx'), M = new Float32Array(n * 16), C = opt.color ? new Float32Array(n * 4).fill(1) : null, q = new B.Quaternion(), s = new B.Vector3(), p = new B.Vector3(), T = new B.Matrix(), first = true;
      m.makeGeometryUnique(); m.parent = o.root; m.setEnabled(true); m._noCast = !opt.cast; m.hasVertexAlpha = src.hasVertexAlpha; m.alwaysSelectAsActiveMesh = true; m.receiveShadows = !!opt.cast;
      m.thinInstanceSetBuffer('matrix', M, 16, false); if (C) m.thinInstanceSetBuffer('color', C, 4, false);
      return {
        mesh: m, n: n,
        set: function (i, x, h, z, yaw, pitch, roll, sx, sy, sz) { B.Quaternion.RotationYawPitchRollToRef(yaw || 0, pitch || 0, roll || 0, q); s.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz); p.set(x, h, z); B.Matrix.ComposeToRef(s, q, p, T); T.copyToArray(M, i * 16); },
        tint: function (i, c, a) { if (c) { var h = fx.once(k, 'c:' + c, function () { return hex(c); }); C[i * 4] = h.r; C[i * 4 + 1] = h.g; C[i * 4 + 2] = h.b; } C[i * 4 + 3] = a == null ? 1 : a; },
        done: function () { m.thinInstanceBufferUpdated('matrix'); if (C) m.thinInstanceBufferUpdated('color'); if (first) { first = false; m.thinInstanceRefreshBoundingInfo(true); } }
      };
    },
    /** tấm phẳng dùng cho đàn vệt: nằm ngang, dài theo +z (đầu trước), hoặc đứng theo +x */
    quad: function (k, name, mat, w, l, up) { return fx.once(k, 'q:' + name, function () { var a = w / 2, b = l / 2; return up ? fx.mesh(k, null, mat, [-b, -a, 0, b, -a, 0, b, a, 0, -b, a, 0], [0, 1, 2, 0, 2, 3], new Array(16).fill(1), [0, 0, 1, 0, 1, 1, 0, 1]) : fx.mesh(k, null, mat, [-a, 0, -b, a, 0, -b, a, 0, b, -a, 0, b], [0, 1, 2, 0, 2, 3], new Array(16).fill(1), [0, 0, 1, 0, 1, 1, 0, 1]); }); },
    /** near(x,h,z) → 0 khi sát máy quay, 1 khi xa; gọi lại fx.near mỗi khung */
    near: function (k, o, a, b) { var c = k.camera.position, r = o.root.position, s = Math.sin(o.root.rotation.y), n = Math.cos(o.root.rotation.y), dx = c.x - r.x, dz = c.z - r.z, X = dx * n - dz * s, Z = dx * s + dz * n; return function (x, h, z) { return smooth(a, b, Math.hypot(x - X, h - c.y, z - Z)); }; },
    ends: function (ds, len, f) { return smooth(-f, f * 0.4, ds) * (1 - smooth(len - f * 0.4, len + f, ds)); },
    fract: function (v) { return v - Math.floor(v); }
  };
})(window);
