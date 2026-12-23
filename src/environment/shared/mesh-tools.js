/* Dùng chung: gộp khối tĩnh theo vật liệu (gopKhoi) và cờ vải (coVai). Nạp trước obstacles/*. */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS;
  var bake = NTS.gopKhoi = function (k, parent, fn) {
    var g = k.group(null), n = k.group(parent), by = {}; fn(g); g.computeWorldMatrix(true);
    g.getChildMeshes(false).forEach(function (m) {
      if (!m.getTotalVertices()) return; m.computeWorldMatrix(true); if (!m.getVerticesData('uv')) m.setVerticesData('uv', new Float32Array(m.getTotalVertices() * 2));
      ['color', 'uv2', 'tangent'].forEach(function (a) { if (m.isVerticesDataPresent(a)) m.removeVerticesData(a); }); (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m);
    });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = B.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.parent = n; m.isPickable = false; m.receiveShadows = true; });
    g.dispose(); return n;
  };
  var flag = NTS.coVai = function (k, parent, pos, color, dx, wh) {
    var L = wh[0], H = wh[1], n = k.group(parent, pos), a = [], b = [], i; for (i = 0; i <= 8; i++) { var t = i / 8, z = 0.1 * Math.sin(t * 6) * t; a.push([dx * L * t, H / 2 * (1 - t * 0.82), z]); b.push([dx * L * t, -H / 2 * (1 - t * 0.82), z]); }
    k.ribbon(n, color, [a, b], { mat: { double: true, glow: 0.28, flat: true } }); var ph = k.rand() * 6;
    return function (t) { n.rotation.y = 0.32 * Math.sin(t * 2.6 + ph); n.rotation.z = 0.07 * Math.sin(t * 4.1 + ph); };
  };
})(window);
