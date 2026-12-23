/* API nhúng khung cảnh vào game Babylon.js.
   var env = NTS.createEnvironment(scene, { map: 'rach-dua-ben-tre', leg: 1, camera: camera });
   mỗi khung hình: env.update(dt, s, y)   — s, y là toạ độ sông của xuồng (m) */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS, P = NTS.Kit.prototype;

  /** Dựng vật cản theo dữ liệu Map v0.9 của đoạn sông. cfg.obstacles[type] = false để tắt một loại */
  P.placeObstacles = function () {
    var k = this, pick = this.cfg.obstacles || {}, R = this.river;
    R.features.forEach(function (f) { if (f.type === 'rest' || pick[f.type] === false || (f.type === 'narrow' && pick.narrow == null)) return; k.addObstacle(f.type, 0, f); });
    if (R.level && pick.rest !== false) R.level.sections.forEach(function (z) { if (z.kind !== 'segment' && z.start > R.from - 40 && z.start < R.to + 60) k.addObstacle('rest', 0, { type: 'rest', s: z.start, end: z.end, side: 'left', params: { kind: z.kind } }); });
  };
  P._cull = function () {
    var o = this.boatNode.position, sh = this.shadow.getShadowMap().renderList, mr = this.mirror && this.mirror.renderList; sh.length = 0; if (mr) { mr.length = 0; mr.push(this.skyMesh); }
    var self = this; (this.obs || []).forEach(function (n) { var m = n.metadata, d = m.s - self.boatS; n.setEnabled(d < 170 && d + (m.len || 0) > -45); });
    (this._statics || []).forEach(function (m) { var c = m.getBoundingInfo().boundingSphere, d = B.Vector3.Distance(c.centerWorld, o) - c.radiusWorld; m.setEnabled(d < (m._ntsSmall ? 60 : 165)); }); // vật nhỏ chỉ vẽ gần
    this._casters = this._casters.filter(function (m) { return !m.isDisposed(); }); this._casters.forEach(function (m) { if (!m.isEnabled()) return; var c = m.getBoundingInfo().boundingSphere, d = B.Vector3.Distance(c.centerWorld, o) - c.radiusWorld; if (m._ntsSmall) return; if (d < 38) sh.push(m); if (mr && d < 60) mr.push(m); });
  };
  P._sun = function (h) { this.sun.position.copyFrom(this.boatNode.position).subtractInPlace(this.sun.direction.scale(85)); this.sun.position.addInPlace(new B.Vector3(Math.sin(h) * 14, 0, Math.cos(h) * 14)); };

  NTS.createEnvironment = function (scene, opt) {
    var def = NTS.maps[opt.map]; if (!def) throw new Error('Chưa nạp map ' + opt.map); var leg = opt.leg || 1; if (!def.legs[leg]) throw new Error('Map ' + opt.map + ' không có chặng ' + leg);
    var cfg = def.config(leg); cfg.scene = scene; cfg.camera = opt.camera; if (opt.obstacles) cfg.obstacles = Object.assign({}, cfg.obstacles, opt.obstacles);
    var k = new NTS.Kit(cfg); if (cfg.build) cfg.build(k); k.placeObstacles(); k._flush(); k._mergeStatic(); k.boatNode = { position: new B.Vector3() }; k.boatS = def.legs[leg].start; var cull = 9;
    return {
      kit: k, river: k.river, leg: def.legs[leg],
      /** toạ độ sông (s, y) → Vector3 thế giới; h là độ cao trên mặt nước */
      toWorld: function (s, y, h) { return k.river.at(s, y, h || 0); },
      heading: function (s) { return k.river.path(s).a; },
      /** thêm mesh của game vào bóng đổ và phản chiếu nước */
      addCaster: function (node) { k.cast(node); },
      update: function (dt, s, y) {
        k.time += dt; k.boatS = s; k.boatNode.position.copyFrom(k.river.at(s, y || 0, 0)); if ((cull += dt) > 0.4) { cull = 0; k._cull(); }
        for (var i = 0; i < k.ticks.length; i++) k.ticks[i](k.time, dt); k._sun(k.river.path(s + 5).a);
        if (k.holes.length > 2) k.holes.sort(function (a, b) { return Math.abs(a.s - s - 12) - Math.abs(b.s - s - 12); });
      }
    };
  };
})(window);
