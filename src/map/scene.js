/* Procedural Babylon.js 3D map scene (v0.9 · ultra-narrow 14m/10m river, random bend push & domino combos). Illustrative route preview; tab-5 gameplay physics is not simulated here. */
(function (root) {
  'use strict';
  var BYPASS_R = 12, BYPASS_THETA = 54 * Math.PI / 180;
  var BYPASS_SIN = Math.sin(BYPASS_THETA), BYPASS_COS = Math.cos(BYPASS_THETA), BYPASS_TAN = Math.tan(BYPASS_THETA);
  var BYPASS_S1 = BYPASS_R * BYPASS_SIN; // 9.7082 m
  var BYPASS_Y1 = BYPASS_R * (1 - BYPASS_COS); // 4.9466 m
  var BYPASS_LS = 4.5; // straight tangent middle segment sized for narrow 15–18 m river
  var BYPASS_S2 = BYPASS_S1 + BYPASS_LS; // 14.2082 m
  var BYPASS_Y2 = BYPASS_Y1 + BYPASS_LS * BYPASS_TAN; // 11.1403 m
  var BYPASS_S3 = BYPASS_S2 + BYPASS_S1; // 23.9164 m
  var BYPASS_H = BYPASS_Y2 + BYPASS_Y1; // 16.0869 m

  function viNum(n, d) {
    return Number(n).toLocaleString('vi-VN', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0}).replace(/-/g, '−');
  }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function MapScene(canvas, opts) {
    this.canvas = canvas; this.opts = opts || {}; this.engine = null; this.scene = null;
    this.camera = null; this.level = null; this.levelRoot = null; this.featureMeshes = {};
    this.position = 0; this.playing = false; this.speed = 1; this.mode = 'top'; this.route = 'main';
    this.overlay = {routes:true, buffers:false, labels:true, currents:true, weather:true};
    this._materials = {}; this._transients = []; this._animated = [];
    this._lastFrame = 0; this._labelSeq = 0; this._lastLabelLOD = null;
    this._pointerDown = false; this._onResize = null;
    this._boot();
  }
  var B = function(){ return root.BABYLON; };

  MapScene.prototype._boot = function () {
    var bab = B(); if (!bab || !this.canvas) return;
    this.engine = new bab.Engine(this.canvas, true, {preserveDrawingBuffer:true, stencil:true});
    this.scene = new bab.Scene(this.engine);
    this.scene.clearColor = new bab.Color4(0.07, 0.13, 0.15, 1);
    this.camera = new bab.ArcRotateCamera('mapCamera', -Math.PI/2.2, 0.09, 780, bab.Vector3.Zero(), this.scene);
    this.camera.attachControl(this.canvas, true);
    this.camera.lowerRadiusLimit = 16; this.camera.upperRadiusLimit = 15000;
    this.camera.wheelPrecision = 35; this.camera.panningSensibility = 70;
    var hemi = new bab.HemisphericLight('sun', new bab.Vector3(0.1, 1, 0.2), this.scene); hemi.intensity = 0.88;
    var sun = new bab.DirectionalLight('warmSun', new bab.Vector3(-0.3, -1, 0.2), this.scene); sun.intensity = 1.0;
    this.scene.onPointerObservable.add(function(info){
      if (info.type === bab.PointerEventTypes.POINTERDOWN) this._pointerDown = true;
      else if (info.type === bab.PointerEventTypes.POINTERUP) this._pointerDown = false;
      this._pick(info);
    }.bind(this));
    this.engine.runRenderLoop(function(){
      var now = performance.now(), dt = this._lastFrame ? Math.min(0.1, (now - this._lastFrame) / 1000) : 0;
      this._lastFrame = now;
      if (this.playing && this.level) {
        this.position = Math.min(this.level.length, this.position + 3.3 * dt * this.speed);
        if (this.position >= this.level.length) this.playing = false;
        if (this.opts.onProgress) this.opts.onProgress(this.position);
      }
      this._updateBoat(dt);
      this._animate();
      var lod = this.camera.radius < 360;
      if (lod !== this._lastLabelLOD) { this._lastLabelLOD = lod; this._applyOverlay(); }
      this.scene.render();
    }.bind(this));
    this._onResize = this.resize.bind(this);
    root.addEventListener('resize', this._onResize);
    this.resize();
  };

  MapScene.prototype._mat = function(name, color, emissive, alpha) {
    if (this._materials[name]) return this._materials[name];
    var b = B(), m = new b.StandardMaterial('m_' + name, this.scene);
    m.diffuseColor = b.Color3.FromHexString(color);
    m.specularColor = new b.Color3(0.08, 0.1, 0.12);
    if (emissive) m.emissiveColor = b.Color3.FromHexString(emissive);
    if (alpha !== undefined) { m.alpha = alpha; m.transparencyMode = b.Material.MATERIAL_ALPHABLEND; }
    this._materials[name] = m;
    return m;
  };

  MapScene.prototype._path = function(s) {
    var bends = this._sortedBends || ((this.level && this.level.bends) || []), x = 0, z = 0, a = 0, prev = 0;
    for (var i = 0; i < bends.length; i++) {
      var q = bends[i]; if (s <= q.start) break;
      var straight = q.start - prev;
      x += Math.sin(a) * straight; z += Math.cos(a) * straight;
      var len = Math.min(s, q.end) - q.start, sign = q.direction === 'left' ? -1 : 1, da = sign * len / q.radius;
      x += (q.radius / sign) * (Math.cos(a) - Math.cos(a + da));
      z += (q.radius / sign) * (Math.sin(a + da) - Math.sin(a));
      a += da; prev = Math.min(s, q.end);
      if (s <= q.end) return {x:x, z:z, a:a};
    }
    var rem = s - prev;
    return {x: x + Math.sin(a) * rem, z: z + Math.cos(a) * rem, a: a};
  };

  MapScene.prototype._curvatureAt = function(s) {
    var bends = this._sortedBends || [];
    for (var i = 0; i < bends.length; i++) {
      var q = bends[i];
      if (s >= q.start && s <= q.end) return {radius: q.radius, concaveSide: q.direction === 'left' ? 1 : -1};
    }
    return null;
  };

  MapScene.prototype._v = function(s, y, h) {
    var p = this._path(s), b = B();
    return new b.Vector3(p.x - y * Math.cos(p.a), h, p.z + y * Math.sin(p.a));
  };

  MapScene.prototype._primitive = function(mesh, mat, feature) {
    mesh.material = mat;
    if (this.levelRoot) mesh.parent = this.levelRoot;
    if (feature) {
      mesh.metadata = {featureId: feature.id, feature: feature};
      if (!this.featureMeshes[feature.id]) this.featureMeshes[feature.id] = mesh;
    }
    return mesh;
  };

  MapScene.prototype._box = function(name, pos, scale, mat, feature) {
    var m = B().MeshBuilder.CreateBox(name, {width:scale[0], height:scale[1], depth:scale[2]}, this.scene);
    m.position = pos;
    return this._primitive(m, mat, feature);
  };

  MapScene.prototype._cyl = function(name, pos, diam, height, mat, feature) {
    var m = B().MeshBuilder.CreateCylinder(name, {diameter:diam, height:height, tessellation:10}, this.scene);
    m.position = pos;
    return this._primitive(m, mat, feature);
  };

  MapScene.prototype._band = function(name, a, e, left, right, height, mat, feature) {
    var b = B(), n = Math.max(2, Math.ceil((e - a) / 2)), L = [], R = [];
    for (var i = 0; i <= n; i++) {
      var s = a + (e - a) * i / n;
      var l = typeof left === 'function' ? left(s) : left;
      var r = typeof right === 'function' ? right(s) : right;
      L.push(this._v(s, l, height)); R.push(this._v(s, r, height));
    }
    var m = b.MeshBuilder.CreateRibbon(name, {pathArray:[L, R], sideOrientation:b.Mesh.DOUBLESIDE}, this.scene);
    return this._primitive(m, mat, feature);
  };

  MapScene.prototype._label = function(text, pos, feature) {
    var b = B(), id = ++this._labelSeq;
    var p = b.MeshBuilder.CreatePlane('label_' + id, {width:Math.max(7, Math.min(34, text.length * 0.32)), height:1.65}, this.scene);
    p.position = pos; p.billboardMode = b.Mesh.BILLBOARDMODE_ALL;
    var dt = new b.DynamicTexture('dt_' + id, {width:768, height:120}, this.scene, true);
    dt.hasAlpha = true;
    dt.drawText(text, 14, 77, 'bold 29px Arial', '#f5f4de', 'transparent', true);
    var mm = new b.StandardMaterial('lm_' + id, this.scene);
    mm.diffuseTexture = dt; mm.emissiveColor = new b.Color3(0.82, 0.82, 0.82); mm.backFaceCulling = false;
    this._primitive(p, mm, feature);
    p.metadata = Object.assign({}, p.metadata || {}, {overlay:'labels'});
    this._transients.push(mm, dt);
    return p;
  };

  // Smoothstep-tapered river width supporting narrow strong-current pinch chutes (10–10.5 m), open pockets (16–17 m), and R16 vortex scour pools (17 m).
  MapScene.prototype._widthAt = function(s) {
    var base = this.level.width, minW = base, maxW = base;
    (this.level.features || []).forEach(function(f){
      if (f.type !== 'narrow') return;
      var target = f.width || (f.params && f.params.width) || 18;
      var taper = (f.params && f.params.taper) || 10;
      var u = 0;
      if (s >= f.s && s <= f.end) u = 1;
      else if (s >= f.s - taper && s < f.s) {
        var t = (s - (f.s - taper)) / taper; u = t * t * (3 - 2 * t);
      } else if (s > f.end && s <= f.end + taper) {
        var t2 = 1 - (s - f.end) / taper; u = t2 * t2 * (3 - 2 * t2);
      }
      if (u > 0) {
        var val = base + (target - base) * u;
        if (target < base) minW = Math.min(minW, val);
        else if (target > base) maxW = Math.max(maxW, val);
      }
    });
    return minW + maxW - base;
  };

  // Exact C1 smooth R=12m bypass curve (two R=12 arcs theta=54deg + straight tangent middle + flat apex).
  // Bounded slope |dy/ds| <= tan(54deg) = 1.376 everywhere; zero singularities; exact R_min = 12.0 m.
  MapScene.prototype._bypassEval = function(f, s) {
    var a = f.params.branchStart, e = f.params.branchEnd, span = e - a;
    var sign = f.mirror === 'left-right' ? 1 : -1;
    var rawT = Math.max(0, Math.min(span, s - a));
    var mirrored = rawT > span / 2;
    var t = mirrored ? (span - rawT) : rawT;
    var y = 0, dy = 0;
    if (t <= BYPASS_S1) {
      var sq = Math.sqrt(Math.max(1e-6, BYPASS_R * BYPASS_R - t * t));
      y = BYPASS_R - sq; dy = t / sq;
    } else if (t <= BYPASS_S2) {
      y = BYPASS_Y1 + (t - BYPASS_S1) * BYPASS_TAN; dy = BYPASS_TAN;
    } else if (t <= BYPASS_S3) {
      var u = BYPASS_S3 - t, sq2 = Math.sqrt(Math.max(1e-6, BYPASS_R * BYPASS_R - u * u));
      y = BYPASS_H - (BYPASS_R - sq2); dy = u / sq2;
    } else {
      y = BYPASS_H; dy = 0;
    }
    return {y: sign * y, slope: sign * (mirrored ? -dy : dy)};
  };
  MapScene.prototype._bypassY = function(f, s) { return this._bypassEval(f, s).y; };
  MapScene.prototype._bypassSlope = function(f, s) { return this._bypassEval(f, s).slope; };

  MapScene.prototype._branchExpansion = function(s, side) {
    var ex = 0;
    (this.level.features || []).forEach(function(f){
      if (f.type !== 'gate' || !f.params) return;
      var sign = f.mirror === 'left-right' ? 1 : -1, a = f.params.branchStart, e = f.params.branchEnd;
      if (sign === side && s >= a - 4 && s <= e + 4) {
        var h = this._widthAt(s) / 2, bw = f.params.branchWidth || 6;
        var ss = Math.max(a, Math.min(e, s)), ev = this._bypassEval(f, ss);
        var halfLat = (bw / 2) * Math.sqrt(1 + ev.slope * ev.slope) + 1.5;
        ex = Math.max(ex, Math.max(0, Math.abs(ev.y) + halfLat - h));
      }
    }.bind(this));
    return ex;
  };

  MapScene.prototype._makeRiver = function(){
    var b = B(), n = Math.max(8, Math.ceil(this.level.length / 2));
    var shallowEdge = this.level.shallowEdge || 1.5;
    var waterL = [], waterR = [], shInL = [], shInR = [], sandL = [], sandR = [], bankL = [], bankR = [];
    for (var i = 0; i <= n; i++) {
      var s = this.level.length * i / n, w = this._widthAt(s) / 2;
      var exL = this._branchExpansion(s, 1), exR = this._branchExpansion(s, -1);
      var curv = this._curvatureAt(s);
      // Clamp concave-side sand/bank strictly inside center of curvature (offset <= R - 1.2) so inner banks never fold!
      var wL = w + exL, wR = w + exR;
      var sL = wL + 4.5, sR = wR + 4.5, bL = wL + 11.0, bR = wR + 11.0;
      if (curv) {
        var maxOuter = Math.max(w + 1.5, curv.radius - 1.2);
        var maxSand = Math.max(w + 0.6, Math.min(maxOuter - 1.2, curv.radius - 2.4));
        if (curv.concaveSide === 1) { sL = Math.min(sL, maxSand); bL = Math.min(bL, maxOuter); }
        else { sR = Math.min(sR, maxSand); bR = Math.min(bR, maxOuter); }
      }
      // Continuous shallow pale-brown sand grounding shelf along both river shores (blends smoothly at bypass mouths).
      var shL = Math.max(0.5, w - shallowEdge * Math.max(0, 1 - exL / 2.0));
      var shR = Math.max(0.5, w - shallowEdge * Math.max(0, 1 - exR / 2.0));
      waterL.push(this._v(s, wL, 0.05)); waterR.push(this._v(s, -wR, 0.05));
      shInL.push(this._v(s, shL, 0.08)); shInR.push(this._v(s, -shR, 0.08));
      sandL.push(this._v(s, sL, 0.06)); sandR.push(this._v(s, -sR, 0.06));
      bankL.push(this._v(s, bL, 0.78)); bankR.push(this._v(s, -bR, 0.78));
    }
    var mk = function(name, paths, mat){
      var m = b.MeshBuilder.CreateRibbon(name, {pathArray:paths, closeArray:false, closePath:false, sideOrientation:b.Mesh.DOUBLESIDE}, this.scene);
      return this._primitive(m, mat, null);
    }.bind(this);
    mk('riverSurface', [waterL, waterR], this._mat('water', '#155b84', '#0a2740', 0.95));
    mk('leftShallow', [waterL, shInL], this._mat('shallowShelf', '#c7a762', '#5b451e', 0.68));
    mk('rightShallow', [shInR, waterR], this._mat('shallowShelf', '#c7a762', '#5b451e', 0.68));
    mk('leftSand', [sandL, waterL], this._mat('sand', '#d6a95e'));
    mk('rightSand', [waterR, sandR], this._mat('sand', '#d6a95e'));
    mk('leftBank', [bankL, sandL], this._mat('bank', '#315d45'));
    mk('rightBank', [sandR, bankR], this._mat('bank', '#315d45'));

    // Low-poly trees along outer banks; skip concave spots where tree would cross center of curvature!
    for (var j = 35; j < this.level.length; j += 37) {
      var curvT = this._curvatureAt(j);
      for (var side = -1; side <= 1; side += 2) {
        var distOut = this._widthAt(j) / 2 + this._branchExpansion(j, side) + 9.2 + ((j / 37) % 3);
        if (curvT && curvT.concaveSide === side && distOut >= curvT.radius - 2.0) continue;
        var yy = side * distOut;
        this._cyl('palmTrunk', this._v(j, yy, 1.4), 0.52, 2.8, this._mat('trunk', '#886b43'));
        var canopy = b.MeshBuilder.CreateSphere('palmCrown', {diameter:5.2, segments:6}, this.scene);
        canopy.position = this._v(j, yy, 3.4); canopy.scaling.y = 0.55;
        this._primitive(canopy, this._mat('leaf' + (j % 3), ['#567d54', '#638c5c', '#739c62'][j % 3]), null);
      }
    }
  };

  // Exact 5.50 m x 1.10 m boat centered at z=0, flush on water surface (h=0.24), tapered bow.
  MapScene.prototype._boat = function(){
    var b = B(), rootNode = new b.TransformNode('boatRoot', this.scene);
    rootNode.parent = this.levelRoot; rootNode.position = this._v(0, 0, 0.24); this.boatRoot = rootNode;
    var hull = b.MeshBuilder.CreateBox('boatHull', {width:1.1, height:0.38, depth:4.3}, this.scene);
    hull.position.z = -0.60; hull.parent = rootNode; hull.material = this._mat('boat', '#d16c39');
    var bow = b.MeshBuilder.CreateCylinder('boatBow', {diameterTop:0, diameterBottom:1.1, height:1.2, tessellation:6}, this.scene);
    bow.rotation.x = Math.PI / 2; bow.scaling.z = 0.35; bow.position.z = 2.15;
    bow.parent = rootNode; bow.material = this._mat('boat', '#d16c39');
    var wake = b.MeshBuilder.CreateLines('boatWake', {points:[new b.Vector3(-0.9, -0.15, -4.6), new b.Vector3(0, -0.15, -2.75), new b.Vector3(0.9, -0.15, -4.6)]}, this.scene);
    wake.color = new b.Color3(0.84, 0.96, 0.98); wake.parent = rootNode; wake.isPickable = false;
    var people = [[-0.24, 0, 1.45, 'nav'], [0.24, 0, -1.65, 'eng'], [0, 0, -0.15, 'guest']];
    people.forEach(function(q){
      var body = b.MeshBuilder.CreateCylinder('person_' + q[3], {diameter:0.42, height:0.82, tessellation:8}, this.scene);
      body.position = new b.Vector3(q[0], 0.56, q[2]); body.parent = rootNode;
      body.material = this._mat(q[3], q[3] === 'guest' ? '#efc45c' : q[3] === 'nav' ? '#7fd0e3' : '#e98b52');
      var head = b.MeshBuilder.CreateSphere('head_' + q[3], {diameter:0.38, segments:8}, this.scene);
      head.position = new b.Vector3(q[0], 1.14, q[2]); head.parent = rootNode; head.material = this._mat('skin', '#d99a70');
    }, this);
    var paddle = b.MeshBuilder.CreateBox('paddle', {width:0.08, height:0.08, depth:2.2}, this.scene);
    paddle.position = new b.Vector3(-0.7, 0.62, 1.4); paddle.rotation.x = 0.6;
    paddle.parent = rootNode; paddle.material = this._mat('paddle', '#e3bd73');
  };

  MapScene.prototype._flowArrows = function(f, reverse) {
    var b = B(), a = f.s, e = f.end || a + 16;
    for (var s = a + 4; s < e - 2; s += 9) {
      for (var y = -this._widthAt(s) / 4; y <= this._widthAt(s) / 4; y += this._widthAt(s) / 4) {
        var dir = reverse ? -1 : 1;
        var pts = [this._v(s - dir * 1.8, y - 0.9, 0.23), this._v(s, y, 0.23), this._v(s - dir * 1.8, y + 0.9, 0.23)];
        var line = b.MeshBuilder.CreateLines(f.id + '_arrow', {points:pts}, this.scene);
        line.color = reverse ? new b.Color3(0.95, 0.89, 0.63) : new b.Color3(0.78, 1, 1);
        line.parent = this.levelRoot; line.isPickable = false; line.metadata = {overlay:'currents'};
      }
    }
  };

  // Angled cross-push flow chevrons for random outer-bend currents & shoal cross-currents pushing boats onto sandbars!
  MapScene.prototype._lateralArrows = function(f, latSign, isBendPush) {
    var b = B(), a = f.s, e = f.end || a + 28;
    for (var s = a + 4; s < e - 2; s += 8) {
      var hw = Math.max(2.2, this._widthAt(s) * 0.30);
      var y0 = -latSign * hw, y1 = latSign * hw;
      var pts = [this._v(s - 1.2, y0, 0.24), this._v(s + 1.4, y1, 0.24), this._v(s - 0.2, y1 - latSign * 1.3, 0.24)];
      var line = b.MeshBuilder.CreateLines(f.id + '_lat_' + Math.round(s), {points:pts}, this.scene);
      line.color = isBendPush ? new b.Color3(0.99, 0.66, 0.25) : new b.Color3(0.96, 0.83, 0.42);
      line.parent = this.levelRoot; line.isPickable = false; line.metadata = {overlay:'currents'};
    }
  };

  MapScene.prototype._duck = function(f, s, y) {
    var b = B(), ang = this._path(s).a;
    var g = new b.TransformNode(f.id + '_duck_' + Math.round(s * 10), this.scene);
    g.parent = this.levelRoot; g.position = this._v(s, y, 0.35); g.rotation.y = ang;
    var body = b.MeshBuilder.CreateSphere(f.id + '_body', {diameter:0.85, segments:8}, this.scene);
    body.scaling = new b.Vector3(0.7, 0.5, 1); this._primitive(body, this._mat('duckBody', '#f4e7be'), f); body.parent = g;
    var head = b.MeshBuilder.CreateSphere(f.id + '_head', {diameter:0.43, segments:8}, this.scene);
    head.position = new b.Vector3(0, 0.3, 0.35); this._primitive(head, this._mat('duckHead', '#6b9c71'), f); head.parent = g;
    var beak = b.MeshBuilder.CreateCylinder(f.id + '_beak', {diameterTop:0, diameterBottom:0.2, height:0.32, tessellation:5}, this.scene);
    beak.position = new b.Vector3(0, 0.26, 0.7); beak.rotation.x = Math.PI / 2; this._primitive(beak, this._mat('beak', '#d99948'), f); beak.parent = g;
  };

  MapScene.prototype._buffalo = function(f) {
    var b = B(), s = f.s, y = f.y || 0, ang = this._path(s).a, mat = this._mat('buffalo', '#292f31');
    var group = new b.TransformNode(f.id + '_motion', this.scene);
    group.parent = this.levelRoot; group.position = this._v(s, y, 0); group.rotation.y = ang;
    var body = b.MeshBuilder.CreateSphere(f.id + '_body', {diameter:2.6, segments:10}, this.scene);
    body.position = new b.Vector3(0, 0.42, 0); body.scaling = new b.Vector3(0.72, 0.45, 1.35);
    this._primitive(body, mat, f); body.parent = group;
    var head = b.MeshBuilder.CreateSphere(f.id + '_head', {diameter:1.1, segments:8}, this.scene);
    head.position = new b.Vector3(0, 0.44, 1.45); head.scaling.y = 0.7;
    this._primitive(head, mat, f); head.parent = group;
    [-0.62, 0.62].forEach(function(d, ix){
      var horn = b.MeshBuilder.CreateCylinder(f.id + '_horn' + ix, {diameterTop:0.05, diameterBottom:0.22, height:1.05, tessellation:7}, this.scene);
      horn.position = new b.Vector3(-d, 0.92, 1.45); horn.rotation.z = d > 0 ? 0.45 : -0.45;
      this._primitive(horn, this._mat('horn', '#e1d3aa'), f); horn.parent = group;
    }, this);
    var bubbleNode = new b.TransformNode(f.id + '_bubbles', this.scene);
    bubbleNode.parent = this.levelRoot; bubbleNode.position = this._v(s, y, 0.16);
    for (var i = 0; i < 4; i++) {
      var bb = this._cyl(f.id + '_bubble' + i, new b.Vector3((i - 1.5) * 0.65, 0, (i % 2 ? 0.6 : -0.6)), 0.34, 0.12, this._mat('foam', '#e6f5f0', '#b7ded2'), f);
      bb.parent = bubbleNode;
    }
    this._animated.push({kind:'buffalo', node:group, bubbles:bubbleNode, phase:f.phase || 0});
  };

  MapScene.prototype._vortex = function(f) {
    var b = B(), s = f.s, y = f.y || 0, center = this._v(s, y, 0);
    var circle = function(r, a, h){ return new b.Vector3(center.x + Math.sin(a) * r, h, center.z + Math.cos(a) * r); };
    // Funnel cleanly above riverSurface (0.05) so water never slices through the core; dark deep core disk at 0.075.
    var shape = [new b.Vector3(0.05, 0.08, 0), new b.Vector3(1.5, 0.10, 0), new b.Vector3(5, 0.17, 0), new b.Vector3(10, 0.25, 0)];
    var mesh = b.MeshBuilder.CreateLathe(f.id + '_funnel', {shape:shape, sideOrientation:b.Mesh.DOUBLESIDE, tessellation:40}, this.scene);
    mesh.position = center.clone();
    this._primitive(mesh, this._mat('vortex', '#173848', '#2d8b96', 0.86), f);
    this._cyl(f.id + '_core', new b.Vector3(center.x, 0.11, center.z), 3.0, 0.04, this._mat('vortexCore', '#091a24', '#163f52'), f);
    // Hazard boundary rings r10/r5/r1.5 strictly +0.04 above funnel; ALWAYS visible as hazard geometry (not hidden by currents toggle).
    [[10, 0.29, new b.Color3(0.56, 0.92, 0.92)], [5, 0.22, new b.Color3(0.91, 0.35, 0.30)], [1.5, 0.15, new b.Color3(1, 0.85, 0.45)]].forEach(function(cfg){
      var r = cfg[0], h = cfg[1], pts = [];
      for (var i = 0; i <= 48; i++) pts.push(circle(r, i * Math.PI * 2 / 48, h));
      var line = b.MeshBuilder.CreateLines(f.id + '_ring' + r, {points:pts}, this.scene);
      line.color = cfg[2]; line.parent = this.levelRoot; line.isPickable = false;
    }, this);
    for (var j = 0; j < 3; j++) {
      var spiral = [];
      for (var t = 0; t < 32; t++) {
        var rr = 9.2 - t * 0.24, theta = t * 0.42 + j * 2 * Math.PI / 3;
        spiral.push(new b.Vector3(Math.sin(theta) * rr, 0.33, Math.cos(theta) * rr));
      }
      var sl = b.MeshBuilder.CreateLines(f.id + '_spiral' + j, {points:spiral}, this.scene);
      sl.position = center.clone(); sl.color = new b.Color3(0.91, 0.97, 0.88);
      sl.parent = this.levelRoot; sl.isPickable = false; sl.metadata = {overlay:'currents'};
      this._animated.push({kind:'vortex', node:sl, base:sl.rotation.y});
    }
    this._label('XOÁY · hút 10 m / kẹt 5 m / lõi 1,5 m', this._v(s, y, 2.7), f);
  };

  MapScene.prototype._beacon = function(id, pos, feature) {
    // Small coral-red hazard beacon matching legend swatch #e7594d
    var cap = B().MeshBuilder.CreateSphere(id + '_beacon', {diameter:0.75, segments:8}, this.scene);
    cap.position = pos;
    this._primitive(cap, this._mat('dangerBeacon', '#e7594d', '#7c2119'), feature);
    return cap;
  };

  MapScene.prototype._feature = function(f) {
    var b = B(), s = f.s || 0, y = f.y || 0, mid = (s + (f.end == null ? s : f.end)) / 2, mat;
    if (f.type === 'gate' || f.type === 'softGate') {
      if (f.type === 'softGate') {
        var fw = f.width || 4, yy = f.y || 0;
        this._cyl(f.id + '_left', this._v(s, yy + fw / 2, 0.55), 0.55, 1.1, this._mat('buoy', '#edc345'), f);
        this._cyl(f.id + '_right', this._v(s, yy - fw / 2, 0.55), 0.55, 1.1, this._mat('buoy', '#edc345'), f);
      } else {
        var half = this._widthAt(s) / 2, open = (f.params && f.params.width) || 3, first = f.mirror === 'left-right' ? 3 : -3;
        var bw = (f.params && f.params.branchWidth) || 6;
        mat = this._mat('gate', '#6e7a86');
        for (var row = 0; row < 2; row++) {
          var zz = s + row * 12, center = row === 0 ? first : -first, low = center - open / 2, high = center + open / 2;
          var segments = [[-half, low], [high, half]];
          segments.forEach(function(seg, ix){
            var span = seg[1] - seg[0];
            if (span > 0) {
              var cy = (seg[0] + seg[1]) / 2;
              var wall = this._box(f.id + '_row' + row + '_' + ix, this._v(zz, cy, 1.15), [span, 2.3, 1.35], mat, f);
              wall.rotation.y = this._path(zz).a;
            }
          }.bind(this));
          // Buoys flush OUTSIDE 3.0 m clear opening (center ± 1.78 m) with coral-red hazard tops!
          this._cyl(f.id + '_openingA' + row, this._v(zz, low - 0.28, 0.55), 0.52, 1.1, this._mat('gatebuoy', '#f4d36c'), f);
          this._cyl(f.id + '_openingB' + row, this._v(zz, high + 0.28, 0.55), 0.52, 1.1, this._mat('gatebuoy', '#f4d36c'), f);
          if (row === 0) this._beacon(f.id + '_b0', this._v(zz, low - 0.28, 1.35), f);
        }
        // True perpendicular-normal offset C1 R12 bypass ribbon (>=6.0 m uniform width) + separating island
        var a = f.params.branchStart, bEnd = f.params.branchEnd, branchSide = f.mirror === 'left-right' ? 1 : -1;
        var inner = [], outer = [], islandA = [], islandB = [];
        for (var t = 0; t <= 72; t++) {
          var ss = a + (bEnd - a) * t / 72, h = this._widthAt(ss) / 2;
          var ev = this._bypassEval(f, ss), cy2 = ev.y, sl = ev.slope;
          var normLen = Math.sqrt(1 + sl * sl);
          // True perpendicular half-width (bw/2 + 0.4 margin) in (s, y) space: normal = (-sl, 1) / normLen
          var hw = bw / 2 + 0.4, dsN = -sl / normLen * hw, dyN = (1 / normLen) * hw;
          var sInner = Math.max(0, Math.min(this.level.length, ss + (branchSide > 0 ? -dsN : dsN)));
          var yInner = cy2 - branchSide * dyN;
          var sOuter = Math.max(0, Math.min(this.level.length, ss + (branchSide > 0 ? dsN : -dsN)));
          var yOuter = cy2 + branchSide * dyN;
          inner.push(this._v(sInner, yInner, 0.11));
          outer.push(this._v(sOuter, yOuter, 0.11));
          // True lateral inner water edge at longitudinal station ss: |cy2| - hw * sqrt(1 + sl^2) => 0 m island overlap on ramps!
          var trueInnerAtSS = Math.abs(cy2) - hw * normLen;
          var isOuter = branchSide * Math.max(h, trueInnerAtSS - 0.2);
          islandA.push(this._v(ss, branchSide * h, 0.18));
          islandB.push(this._v(ss, isOuter, 0.18));
        }
        var branch = b.MeshBuilder.CreateRibbon(f.id + '_bypassWater', {pathArray:[inner, outer], sideOrientation:b.Mesh.DOUBLESIDE}, this.scene);
        this._primitive(branch, this._mat('bypass', '#208a9d', '#0d5669', 0.93), f);
        var island = b.MeshBuilder.CreateRibbon(f.id + '_island', {pathArray:[islandA, islandB], sideOrientation:b.Mesh.DOUBLESIDE}, this.scene);
        this._primitive(island, this._mat('island', '#7d9d67'), f);
        this._label('NHÁNH VÒNG · ≥6 m', this._v(s + 5, branchSide * (half + 8.5), 2.7), f);
      }
    } else if (f.type === 'rock') {
      // Babylon type 1 (octahedron) circumradius = size * sqrt(2) => divide by sqrt(2) for exact f.radius!
      var rad = f.radius || 1.1;
      mat = this._mat('rock', '#59666e');
      var rm = b.MeshBuilder.CreatePolyhedron(f.id, {type:1, size:rad / Math.SQRT2}, this.scene);
      rm.position = this._v(s, y, 0.28); rm.scaling.y = 0.85;
      this._primitive(rm, mat, f);
      this._cyl(f.id + '_foam', this._v(s, y, 0.14), rad * 2.35, 0.04, this._mat('foam', '#e6f2ed', '#9fc0b8'), null);
      this._beacon(f.id, this._v(s, y, rad * 0.95 + 0.45), f);
    } else if (f.type === 'shoal') {
      var shore = f.side === 'left' ? 1 : -1, depth = (f.params && f.params.intrusion) || 5;
      this._band(f.id, s, f.end || s + 30, function(q){ return shore * (this._widthAt(q) / 2); }.bind(this), function(q){ return shore * (this._widthAt(q) / 2 - depth); }.bind(this), 0.18, this._mat('shoal', '#d6b76a'), f);
    } else if (f.type === 'rapid') {
      this._band(f.id, s, f.end || s + 16, function(q){ return this._widthAt(q) * 0.35; }.bind(this), function(q){ return -this._widthAt(q) * 0.35; }.bind(this), 0.12, this._mat('rapid', '#56a2a5', '#1b6066', 0.65), f);
      this._flowArrows(f, true);
      this._label('GHỀNH −3,6 m/s', this._v(mid, 0, 1.8), f);
    } else if (f.type === 'boost') {
      this._band(f.id, s, f.end || s + 30, function(q){ return this._widthAt(q) * 0.36; }.bind(this), function(q){ return -this._widthAt(q) * 0.36; }.bind(this), 0.11, this._mat('boost', '#44c4d7', '#2ac8d0', 0.45), f);
      this._flowArrows(f, false);
      this._label('LUỒNG XUÔI +3,0 m/s', this._v(mid, 0, 2.0), f);
    } else if (f.type === 'ducks') {
      var dCnt = (f.params && f.params.count) || 6;
      var dStep = (f.params && f.params.flockWidth) ? Math.max(0.55, (f.params.flockWidth - 0.6) / Math.max(1, dCnt - 1)) : 0.65;
      for (var d = 0; d < dCnt; d++) {
        var ds = s + (f.end ? ((d + 0.5) / dCnt) * (f.end - s) : d * 1.5), dy = y + (d - (dCnt - 1) / 2) * dStep;
        this._duck(f, ds, dy);
      }
      this._label('ĐÀN VỊT · ' + dCnt + ' con', this._v(mid, y, 2.4), f);
    } else if (f.type === 'buffalo') {
      this._buffalo(f);
      this._beacon(f.id, this._v(s, y, 1.75), f);
      this._label('TRÂU · 4 s nổi / 3 s lặn', this._v(s, y, 2.6), f);
    } else if (f.type === 'pipe') {
      var setback = (f.params && f.params.shoreSetback != null) ? f.params.shoreSetback : 0.5;
      var py = f.y != null ? f.y : (f.side === 'left' ? 1 : -1) * (this._widthAt(s) / 2 - setback);
      var pmouth = this._cyl(f.id + '_pipe', this._v(s, py, 1.1), 1.8, 1.5, this._mat('pipe', '#69707a'), f);
      pmouth.rotation.z = Math.PI / 2; pmouth.rotation.y = this._path(s).a;
      this._cyl(f.id + '_dirty', this._v(s, py, 0.11), 8, 0.04, this._mat('dirty', '#ad9c63', '#67562a', 0.65), f);
      var pushZone = this._cyl(f.id + '_push', this._v(s, py, 0.09), 12, 0.03, this._mat('pipePush', '#4f99a3', '#1e5a66', 0.28), f);
      pushZone.metadata.overlay = 'currents';
      this._beacon(f.id, this._v(s, py, 2.15), f);
      this._label('ỐNG XẢ · bẩn r4 / đẩy r6', this._v(s, py, 2.8), f);
    } else if (f.type === 'vortex') {
      this._vortex(f);
    } else if (f.type === 'log') {
      // Animated transverse drifting log (12 s cycle) with wake line matching exact sweep + red direction flag
      var lAmp = (f.params && f.params.sweepHalf) || 1.2;
      var lNode = new b.TransformNode(f.id + '_motion', this.scene);
      lNode.parent = this.levelRoot; lNode.position = this._v(s, y, 0.28); lNode.rotation.y = this._path(s).a;
      var lMesh = this._box(f.id, new b.Vector3(0, 0, 0), [5.5, 0.5, 1.4], this._mat('log', '#684f38'), f);
      lMesh.parent = lNode;
      var lPole = this._cyl(f.id + '_flagpole', new b.Vector3(0, 1.1, 0), 0.1, 1.8, this._mat('flagpost', '#6a563a'), f);
      lPole.parent = lNode;
      var lFlag = this._box(f.id + '_redflag', new b.Vector3(0.55, 1.7, 0), [1.1, 0.55, 0.08], this._mat('dangerBeacon', '#e7594d', '#7c2119'), f);
      lFlag.parent = lNode;
      var lWake = b.MeshBuilder.CreateLines(f.id + '_wake', {points:[this._v(s, y - lAmp - 2.75, 0.15), this._v(s, y + lAmp + 2.75, 0.15)]}, this.scene);
      lWake.color = new b.Color3(0.9, 0.96, 0.98); lWake.parent = this.levelRoot; lWake.isPickable = false;
      this._animated.push({kind:'log', node:lNode, s:s, baseY:y, amp:lAmp, period:(f.params && f.params.period) || 12});
    } else if (f.type === 'raft') {
      var rf = this._box(f.id, this._v(s, y, 0.28), [1.6, 0.4, 5.5], this._mat('raft', '#ad824c'), f);
      rf.rotation.y = this._path(s).a;
    } else if (f.type === 'rain') {
      var rb = this._band(f.id, s, f.end || s + 60, function(q){ return this._widthAt(q) * 0.46; }.bind(this), function(q){ return -this._widthAt(q) * 0.46; }.bind(this), 2.7, this._mat('rain', '#6b7694', '#404d80', 0.2), f);
      rb.metadata.overlay = 'weather';
      for (var rs = s + 6; rs < (f.end || s + 60); rs += 11) {
        var rSpan = Math.max(3.5, this._widthAt(rs) * 0.30);
        for (var ry = -rSpan; ry <= rSpan + 0.1; ry += rSpan) {
          var rline = b.MeshBuilder.CreateLines(f.id + '_drop_' + rs + '_' + Math.round(ry), {points:[this._v(rs, ry, 3.3), this._v(rs + 0.6, ry - 0.5, 0.4)]}, this.scene);
          rline.color = new b.Color3(0.72, 0.82, 0.96); rline.parent = this.levelRoot; rline.isPickable = false; rline.metadata = {overlay:'weather'};
        }
      }
      this._label('MƯA · mờ nền 60%', this._v(mid, 0, 3.4), f);
    } else if (f.type === 'wind') {
      var wdir = f.params && f.params.direction === 'left' ? 1 : -1;
      for (var ws = s + 6; ws < (f.end || s + 50); ws += 11) {
        var wh = this._widthAt(ws) * 0.35;
        var wpts = [this._v(ws, -wdir * wh, 1.35), this._v(ws, wdir * wh, 1.35), this._v(ws - 0.9, wdir * (wh - 1.3), 1.35)];
        var wline = b.MeshBuilder.CreateLines(f.id + '_gust_' + ws, {points:wpts}, this.scene);
        wline.color = new b.Color3(0.88, 0.98, 1); wline.parent = this.levelRoot; wline.isPickable = false; wline.metadata = {overlay:'weather'};
      }
      var wpole = this._cyl(f.id + '_windpole', this._v(mid, -wdir * (this._widthAt(mid) / 2 + 2), 2.2), 0.14, 4.4, this._mat('flagpost', '#6a563a'), f);
      wpole.metadata.overlay = 'weather';
      var wflag = this._box(f.id + '_windflag', this._v(mid, -wdir * (this._widthAt(mid) / 2 + 1.2), 3.8), [1.7, 0.6, 0.08], this._mat('windFlag', '#f3a94b'), f);
      wflag.rotation.y = this._path(mid).a; wflag.metadata.overlay = 'weather';
      this._label('GIÓ · ' + viNum((f.params && f.params.forceN) || 80, 0) + ' N', this._v(mid, y, 2.3), f);
    } else if (f.type === 'current') {
      var isBendPush = f.params && f.params.role === 'bendPush';
      var curr = this._band(f.id, s, f.end || s + 30, function(q){ return this._widthAt(q) * 0.42; }.bind(this), function(q){ return -this._widthAt(q) * 0.42; }.bind(this), 0.12, isBendPush ? this._mat('bendPush', '#c97b36', '#6b3a12', 0.30) : this._mat('current', '#2f95a2', '#13505c', 0.22), f);
      curr.metadata.overlay = 'currents';
      var lon = (f.params && f.params.longitudinal) || 0, lat = (f.params && f.params.lateral) || 0;
      if (lon !== 0) this._flowArrows(f, lon < 0);
      if (lat !== 0) this._lateralArrows(f, lat > 0 ? 1 : -1, isBendPush);
      var clabel = isBendPush ? ('DÒNG CUA ĐẨY BỜ ' + viNum(Math.abs(lat), 1) + ' m/s') : (lon !== 0 ? ('DÒNG ' + viNum(lon, 1) + ' m/s') : ('DÒNG XIÊN ' + viNum(Math.abs(lat), 1) + ' m/s'));
      this._label(clabel, this._v(mid, y, 1.9), f);
    } else if (f.type === 'waves') {
      var wv = this._band(f.id, s, f.end || s + 40, function(q){ return this._widthAt(q) * 0.42; }.bind(this), function(q){ return -this._widthAt(q) * 0.42; }.bind(this), 0.14, this._mat('waves', '#b8d6de', '#7aa9bb', 0.26), f);
      wv.metadata.overlay = 'weather';
      for (var wvs = s + 6; wvs < (f.end || s + 40); wvs += 10) {
        var wvh = this._widthAt(wvs) * 0.36;
        var crest = b.MeshBuilder.CreateLines(f.id + '_crest_' + wvs, {points:[this._v(wvs, -wvh, 0.25), this._v(wvs + 1.2, 0, 0.35), this._v(wvs, wvh, 0.25)]}, this.scene);
        crest.color = new b.Color3(0.88, 0.96, 0.99); crest.parent = this.levelRoot; crest.isPickable = false; crest.metadata = {overlay:'weather'};
      }
      this._label('SÓNG · chỉ hình & tiếng', this._v(mid, 0, 2.0), f);
    } else if (f.type === 'hyacinth' || f.type === 'net') {
      var count = Math.max(6, Math.ceil(((f.end || s + 24) - s) / 8));
      for (var n = 0; n < count; n++) {
        var ss2 = s + (n + 0.5) * ((f.end || s + 24) - s) / count;
        if (f.type === 'net') {
          [-3.0, 3.0].forEach(function(lane){ this._cyl(f.id + n + '_' + lane, this._v(ss2, lane, 0.2), 0.5, 0.1, this._mat('net', '#f5f0bb'), f); }, this);
        } else {
          this._cyl(f.id + n, this._v(ss2, y + (n % 2 ? 1.4 : -1.4), 0.2), 0.65, 0.1, this._mat('hyacinth', '#537b50'), f);
        }
      }
    } else if (f.type === 'narrow') {
      var nw = (f.params && f.params.width) || f.width || 17;
      var role = f.params && f.params.role;
      var nTxt = role === 'vortexPool' ? ('VŨNG XOÁY R16 · ' + viNum(nw, 0) + ' m') : (role === 'openPocket' || role === 'introPocket') ? ('ĐOẠN MỞ · ' + viNum(nw, 1) + ' m') : ('EO HẸP DÒNG XIẾT · ' + viNum(nw, 1) + ' m');
      this._label(nTxt, this._v(mid, 0, 2.2), f);
    }
    if (f.description && ['rock', 'shoal', 'log', 'raft'].indexOf(f.type) >= 0) this._label(f.name, this._v(s, y, 3.2), f);
  };

  MapScene.prototype._gateY = function(f, s) {
    var sign = f.mirror === 'left-right' ? 1 : -1;
    if (s <= f.s + 2.2) return 3 * sign;
    if (s < f.s + 9.8) { var t = (s - f.s - 2.2) / 7.6, u = t * t * (3 - 2 * t); return sign * (3 - 6 * u); }
    if (s <= f.s + 12) return -3 * sign;
    if (s <= f.s + 37) { var v = (s - f.s - 12) / 25, u2 = v * v * (3 - 2 * v); return -3 * sign * (1 - u2); }
    return 0;
  };

  // Conformal curved dock ribbon (0 m protrusion into river on curved bends!) + properly rotated green flags
  MapScene.prototype._station = function(sec) {
    var s = sec.start;
    this._band('dock_' + s, s + 4, s + 26, function(q){ return this._widthAt(q) / 2 + 0.35; }.bind(this), function(q){ return this._widthAt(q) / 2 + 3.2; }.bind(this), 0.42, this._mat('dock', '#8e6542'), null);
    var w = this._widthAt(s + 3) / 2, ang = this._path(s + 3).a;
    [-w + 1, w - 1].forEach(function(y){
      this._cyl('greenFlag', this._v(s + 3, y, 3.6), 0.15, 6.8, this._mat('flagpost', '#6a563a'));
      var cloth = this._box('greenFlagcloth', this._v(s + 3, y, 6.0), [1.8, 0.9, 0.08], this._mat('flag', '#2abb78'));
      cloth.rotation.y = ang;
      for (var z = 0; z < 4; z++) this._cyl('yellowBuoy', this._v(s + 4 + z * 7, y, 0.55), 0.42, 0.55, this._mat('buoy', '#edc345'));
    }, this);
    this._label(sec.kind === 'start' ? 'BẾN ĐI' : sec.kind === 'finish' ? 'BẾN ĐẾN · dừng 2 s' : 'TRẠM NGHỈ · dừng 2 s · Giận −25', this._v(s + 12, w + 5, 4.0), null);
  };

  MapScene.prototype._buffer = function(sec) {
    var b = B(), a = sec.start - 40, e = sec.start; if (a < 0) return;
    var left = [], right = [];
    for (var i = 0; i <= 10; i++) {
      var s = a + (e - a) * i / 10, h = this._widthAt(s) / 2;
      left.push(this._v(s, h, 0.14)); right.push(this._v(s, -h, 0.14));
    }
    var m = b.MeshBuilder.CreateRibbon('buffer_' + sec.start, {pathArray:[left, right], sideOrientation:b.Mesh.DOUBLESIDE}, this.scene);
    this._primitive(m, this._mat('buffer', '#dc9b67', '#6b3f2b', 0.34), null);
    m.metadata = {overlay:'buffers'};
  };

  MapScene.prototype._warning = function(f) {
    var supported = ['gate', 'rock', 'shoal', 'rapid', 'boost', 'ducks', 'buffalo', 'pipe', 'log', 'vortex'];
    var d = f.params && f.params.warningDistance;
    if (supported.indexOf(f.type) < 0 || !d) return;
    var edge = f.type === 'rock' ? (f.radius || 1.2) : f.type === 'buffalo' ? 1.4 : f.type === 'vortex' ? 10 : f.type === 'pipe' ? 6 : f.type === 'log' ? 2.75 : f.type === 'ducks' ? 1.5 : f.type === 'gate' ? 0.7 : 0;
    var s = f.s - d - 2.75 - edge;
    if (s < 0) return;
    var b = B(), w = this._widthAt(s) / 2, pts = [this._v(s, w, 0.28), this._v(s, -w, 0.28)];
    var line = b.MeshBuilder.CreateLines('warning_' + f.id, {points:pts}, this.scene);
    line.color = new b.Color3(1, 0.7, 0.35); line.parent = this.levelRoot;
    line.metadata = {overlay:'buffers'}; line.isPickable = false;
    var tag = this._label('BÁO TRƯỚC ' + d + ' m (từ mũi)', this._v(s, w + 3, 2.5), f);
    if (tag && tag.metadata) { tag.metadata.overlay = 'buffers'; tag.metadata.lodLabel = true; }
  };

  MapScene.prototype._clear = function(){
    if (this.levelRoot) this.levelRoot.dispose();
    this._transients.forEach(function(a){ a.dispose(); });
    this._transients = []; this._animated = [];
    this.levelRoot = new (B().TransformNode)('levelRoot', this.scene);
    this.featureMeshes = {};
  };

  MapScene.prototype._animate = function(){
    var t = performance.now() / 1000;
    this._animated.forEach(function(a){
      if (a.kind === 'buffalo') {
        var phase = (t + a.phase) % 7;
        // Surfaced [0..4): y=0; submerging [4..4.35): lerp 0->-1.55; submerged [4.35..6.65): y=-1.55; resurfacing [6.65..7): lerp -1.55->0
        var h = 0;
        if (phase >= 4 && phase < 4.35) h = -1.55 * ((phase - 4) / 0.35);
        else if (phase >= 4.35 && phase < 6.65) h = -1.55;
        else if (phase >= 6.65) h = -1.55 * (1 - (phase - 6.65) / 0.35);
        a.node.position.y = h;
        // Warning bubbles visible ONLY during the 1.5 s pre-resurface window (phase >= 5.5)
        if (a.bubbles) {
          var showB = phase >= 5.5;
          a.bubbles.setEnabled(showB);
          if (showB) a.bubbles.scaling.y = 0.8 + 0.5 * Math.abs(Math.sin(t * 7));
        }
      } else if (a.kind === 'vortex') {
        a.node.rotation.y = a.base + t * 0.45;
      } else if (a.kind === 'log') {
        var ly = a.baseY + Math.sin(t * Math.PI * 2 / a.period) * a.amp;
        a.node.position = this._v(a.s, ly, 0.28);
      }
    }.bind(this));
  };

  // Continuous, jump-free route anchor generator for BOTH main and bypass routes!
  MapScene.prototype._routeAnchors = function(includeGates) {
    var anchors = [{s:0, y:0, priority:0}, {s:this.level.length, y:0, priority:0}];
    var lastSide = 1, features = this.level.features || [];
    var gates = features.filter(function(f){ return f.type === 'gate'; });
    var inGateZone = function(ss){ return gates.some(function(g){ return ss >= g.params.branchStart - 6 && ss <= g.params.branchEnd + 6; }); };

    features.forEach(function(f){
      var mid = (f.s + (f.end == null ? f.s : f.end)) / 2, w = this._widthAt(mid) / 2, desired = null;
      var hard = ['ducks', 'log', 'vortex', 'buffalo', 'rock', 'pipe', 'shoal'];
      if (hard.indexOf(f.type) >= 0) {
        var fy = f.y;
        if (f.type === 'pipe') {
          var pSetback = (f.params && f.params.shoreSetback != null) ? f.params.shoreSetback : 0.5;
          fy = (f.side === 'left' ? 1 : -1) * (w - pSetback);
        }
        if (f.type === 'shoal') fy = (f.side === 'left' ? 1 : -1) * (w - ((f.params && f.params.intrusion) || 5.5) / 2);
        if (fy == null || Math.abs(fy) < 0.8) {
          var nextGate = gates.filter(function(g){ return g.s > f.s && g.s - f.s < 75; }).sort(function(a, b){ return a.s - b.s; })[0];
          var duckLat = Math.min(w - 2.3, 4.0);
          if (nextGate) desired = (nextGate.mirror === 'left-right' ? 1 : -1) * duckLat;
          else { lastSide = -lastSide; desired = lastSide * duckLat; }
        } else if (f.type === 'rock') {
          desired = -Math.sign(fy) * Math.min(w - 2.3, 2.7);
        } else if (f.type === 'buffalo') {
          desired = -Math.sign(fy) * Math.min(w - 2.5, 2.7);
        } else if (f.type === 'ducks') {
          desired = -Math.sign(fy) * Math.min(w - 2.6, 3.4);
        } else if (f.type === 'shoal') {
          var sDepth = (f.params && f.params.intrusion) || 4.8;
          desired = -Math.sign(fy) * (sDepth / 2); // exact dead-center of clear water opposite shoal!
        } else if (f.type === 'pipe') {
          desired = -Math.sign(fy) * Math.min(w - 2.6, 2.2);
        } else {
          desired = -Math.sign(fy) * Math.min(w - 2.5, 2.8);
        }
        if (f.type === 'vortex') desired = -Math.sign(fy || 1) * Math.min(w - 2.5, 5.5); // dead-center of 6 m outer lane in 17 m pool!
        if (f.type === 'log') {
          var sgnL = Math.sign(fy || 1);
          var sweep = ((f.params && f.params.sweepHalf) || 0.8) + 2.75;
          var inEdge = Math.abs(fy || 0) - sweep;
          desired = -sgnL * Math.min(w - 2.1, (w - inEdge) / 2); // exact dead-center of permanent opposite escape lane!
        }
      }
      if (f.type === 'pipe' || f.type === 'shoal') {
        var partner = features.find(function(h){ return h !== f && (h.type === 'pipe' || h.type === 'shoal') && h.type !== f.type && Math.abs(h.s - f.s) <= 20 && h.side !== f.side; });
        if (partner) {
          var pipeF = f.type === 'pipe' ? f : partner, shoalF = f.type === 'shoal' ? f : partner;
          var pSide = pipeF.side === 'left' ? 1 : -1;
          var pEdge = pSide * (w - ((pipeF.params && pipeF.params.shoreSetback != null) ? pipeF.params.shoreSetback : 0.5) - 4);
          var shEdge = -pSide * (w - ((shoalF.params && shoalF.params.intrusion) || 5));
          desired = (pEdge + shEdge) / 2; // exact dead-center of the 6–8 m clean slot between dirty r4 and opposite shoal!
        }
      }
      if (f.type === 'softGate') desired = f.y || 0;
      if (desired !== null) {
        var lead = f.type === 'vortex' ? 24 : f.type === 'ducks' ? 20 : f.type === 'log' ? 20 : 18;
        var tail = f.type === 'ducks' ? 3 : 2;
        var sStart = Math.max(0, f.s - lead), sEnd = Math.min(this.level.length, (f.end || f.s) + tail), sOut = Math.min(this.level.length, (f.end || f.s) + lead);
        if (!inGateZone(sStart)) anchors.push({s:sStart, y:0, priority:1});
        if (f.type === 'softGate') anchors.push({s:f.s, y:desired, priority:5});
        else anchors.push({s:Math.max(0, f.s - 2), y:desired, priority:5}, {s:sEnd, y:desired, priority:5});
        if (!inGateZone(sOut)) anchors.push({s:sOut, y:0, priority:1});
      }
    }.bind(this));

    // Always anchor smooth return to y=0 at EVERY gate's branchStart and branchEnd so bypass NEVER teleports!
    gates.forEach(function(g){
      var sign = g.mirror === 'left-right' ? 1 : -1;
      if (includeGates) {
        anchors.push(
          {s:g.params.branchStart, y:0, priority:7},
          {s:g.s - 10, y:3 * sign, priority:8},
          {s:g.s, y:3 * sign, priority:9},
          {s:g.s + 12, y:-3 * sign, priority:9},
          {s:g.params.branchEnd, y:0, priority:7}
        );
      } else {
        anchors.push(
          {s:g.params.branchStart, y:0, priority:9},
          {s:g.params.branchEnd, y:0, priority:9}
        );
      }
    });

    anchors.sort(function(a, b){ return a.s - b.s || b.priority - a.priority; });
    var dedup = [];
    for (var i = 0; i < anchors.length; i++) {
      if (dedup.length === 0 || Math.abs(anchors[i].s - dedup[dedup.length - 1].s) > 0.5) dedup.push(anchors[i]);
      else if (anchors[i].priority > dedup[dedup.length - 1].priority) dedup[dedup.length - 1] = anchors[i];
    }
    // Remove any low-priority y=0 return anchor sitting within 15 m of a high-priority anchor so transitions stay smooth (|dy/ds| <= 1.4)!
    var highAnchors = dedup.filter(function(a){ return a.priority >= 5; });
    var smooth = dedup.filter(function(cur){
      if (cur.priority > 1) return true;
      return !highAnchors.some(function(h){ return Math.abs(h.s - cur.s) < 15 && Math.abs(h.y - cur.y) > 2; });
    });
    return smooth;
  };

  MapScene.prototype._interpolatedY = function(anchors, s) {
    if (!anchors || !anchors.length) return 0;
    for (var i = 1; i < anchors.length; i++) {
      var hi = anchors[i], lo = anchors[i - 1];
      if (s <= hi.s) {
        var t = Math.max(0, Math.min(1, (s - lo.s) / (hi.s - lo.s || 1)));
        var u = t * t * (3 - 2 * t);
        return lo.y + (hi.y - lo.y) * u;
      }
    }
    return 0;
  };

  // Unified single adaptive-step route polyline (<=1 m around gates/bypasses, 2.5 m elsewhere; zero diverging duplicate lines!)
  MapScene.prototype._drawFullRoutes = function(){
    var b = B(), gates = (this.level.features || []).filter(function(f){ return f.type === 'gate'; });
    ['main', 'bypass'].forEach(function(route){
      var pts = [], s = 0;
      while (s <= this.level.length) {
        pts.push(this._v(s, this._routeY(s, route), route === 'main' ? 0.28 : 0.32));
        if (s >= this.level.length) break;
        var nearGate = gates.some(function(g){ return s >= g.params.branchStart - 12 && s <= g.params.branchEnd + 12; });
        s = Math.min(this.level.length, s + (nearGate ? 1 : 2.5));
      }
      var line = b.MeshBuilder.CreateLines('fullRoute_' + route, {points:pts}, this.scene);
      line.color = route === 'main' ? new b.Color3(0.99, 0.72, 0.30) : new b.Color3(0.31, 0.92, 0.82);
      line.parent = this.levelRoot; line.isPickable = false; line.metadata = {overlay:'routes'};
    }, this);
  };

  MapScene.prototype.loadLevel = function(level) {
    if (!level || !this.scene) return;
    this.level = level;
    this._sortedBends = (level.bends || []).slice().sort(function(a, b){ return a.start - b.start; });
    this.position = 0; this.playing = false;
    this._clear();
    this._anchorsMain = this._routeAnchors(true);
    this._anchorsBypass = this._routeAnchors(false);
    this._makeRiver();
    (level.sections || []).forEach(function(s){
      if (s.kind === 'rest' || s.kind === 'start' || s.kind === 'finish') this._station(s);
      if (s.kind === 'rest' || s.kind === 'finish') this._buffer(s);
    }, this);
    (level.features || []).forEach(function(f){ this._feature(f); this._warning(f); }.bind(this));
    this._drawFullRoutes();
    this._boat();
    this._fit();
    this._applyOverlay();
    if (this.opts.onReady) this.opts.onReady(this.getState());
  };

  MapScene.prototype._fit = function(){
    if (!this.level) return;
    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (var s = 0; s <= this.level.length; s += 8) {
      var p = this._path(s);
      minX = Math.min(minX, p.x - 25); maxX = Math.max(maxX, p.x + 25);
      minZ = Math.min(minZ, p.z - 25); maxZ = Math.max(maxZ, p.z + 25);
    }
    var b = B(), cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, dx = maxX - minX, dz = maxZ - minZ, diag = Math.sqrt(dx * dx + dz * dz);
    var aspect = (this.canvas && this.canvas.clientWidth && this.canvas.clientHeight) ? this.canvas.clientWidth / this.canvas.clientHeight : 1.6;
    this.camera.setTarget(new b.Vector3(cx, 0, cz));
    this.camera.alpha = -0.66;
    this.camera.beta = this.mode === 'top' ? 0.09 : 0.34;
    this.camera.radius = Math.max(140, diag * (aspect < 1.2 ? 1.52 : 1.32));
  };

  MapScene.prototype._pick = function(info) {
    if (info.type !== B().PointerEventTypes.POINTERPICK || !info.pickInfo || !info.pickInfo.pickedMesh) return;
    var md = info.pickInfo.pickedMesh.metadata;
    if (md && md.feature) {
      if (this.opts.onSelect) this.opts.onSelect(md.feature);
      else this.focusFeature(md.feature.id);
    }
  };

  MapScene.prototype.focusFeature = function(id) {
    if (!this.level) return;
    var f = (this.level.features || []).find(function(q){ return q.id === id; });
    if (!f) return;
    var mid = (f.s + (f.end == null ? f.s : f.end)) / 2, yy = f.y || 0;
    if (f.type === 'pipe') yy = (f.side === 'left' ? 1 : -1) * (this._widthAt(mid) / 2 - ((f.params && f.params.shoreSetback != null) ? f.params.shoreSetback : 0.4));
    this.camera.setTarget(this._v(mid, yy, 0));
    this.camera.radius = (f.type === 'boost' || f.type === 'ducks' || f.type === 'rain' || f.type === 'wind') ? 135 : f.type === 'gate' ? 88 : 72;
    this.camera.beta = 0.68;
    this._applyOverlay();
  };

  MapScene.prototype._routeY = function(s, route) {
    route = route || this.route;
    var y = this._interpolatedY(route === 'bypass' ? this._anchorsBypass : this._anchorsMain, s);
    (this.level.features || []).forEach(function(f){
      if (f.type !== 'gate') return;
      if (route === 'bypass' && s >= f.params.branchStart && s <= f.params.branchEnd) y = this._bypassY(f, s);
      else if (route === 'main' && s >= f.s && s <= f.s + 37) y = this._gateY(f, s);
    }.bind(this));
    return y;
  };

  MapScene.prototype._updateBoat = function(dt) {
    if (!this.boatRoot || !this.level) return;
    var s = this.position, y = this._routeY(s);
    var p0 = this._v(Math.max(0, s - 0.15), this._routeY(Math.max(0, s - 0.15)), 0);
    var p1 = this._v(Math.min(this.level.length, s + 0.15), this._routeY(Math.min(this.level.length, s + 0.15)), 0);
    var bob = this.playing ? Math.sin(performance.now() / 280) * 0.03 : 0;
    this.boatRoot.position = this._v(s, y, 0.24 + bob);
    this.boatRoot.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    if (this.mode === 'follow') {
      this.camera.setTarget(this._v(Math.min(this.level.length, s + 24), y, 0));
      if (!this._pointerDown) {
        var targetAlpha = -this.boatRoot.rotation.y - Math.PI / 2;
        var diff = wrapAngle(targetAlpha - this.camera.alpha);
        this.camera.alpha += diff * Math.min(1, (dt || 0.05) * 4.5);
      }
    }
  };

  MapScene.prototype.setMode = function(mode) {
    this.mode = mode || 'overview';
    if (this.mode === 'follow') {
      this._updateBoat(0);
      var heading = this.boatRoot ? this.boatRoot.rotation.y : 0;
      this.camera.alpha = -heading - Math.PI / 2;
      this.camera.radius = 72; this.camera.beta = 0.82;
      this._applyOverlay();
    } else {
      this._fit(); this._applyOverlay();
    }
  };

  MapScene.prototype.setPosition = function(s) {
    this.position = Math.max(0, Math.min(this.level ? this.level.length : 0, +s || 0));
    this.playing = false;
    this._updateBoat(0);
  };
  MapScene.prototype.setPlaying = function(v) { this.playing = !!v; };
  MapScene.prototype.setSpeed = function(v) { this.speed = Math.max(0.1, Math.min(30, +v || 1)); };
  MapScene.prototype.setRoute = function(v) { this.route = v === 'bypass' ? 'bypass' : 'main'; this._updateBoat(0); };

  MapScene.prototype._applyOverlay = function(){
    if (!this.scene) return;
    var near = this.camera.radius < 360;
    this.scene.meshes.forEach(function(m){
      var md = m.metadata, key = md && md.overlay;
      if (key && key in this.overlay) {
        m.setEnabled(this.overlay[key] && (key !== 'labels' || near) && (!md.lodLabel || near));
      }
    }.bind(this));
  };

  MapScene.prototype.setOverlay = function(name, v) {
    if (name in this.overlay) { this.overlay[name] = !!v; this._applyOverlay(); }
  };

  MapScene.prototype.resize = function() { if (this.engine) this.engine.resize(); };

  MapScene.prototype.getState = function() {
    return {levelId:this.level && this.level.id || null, position:this.position, mode:this.mode, playing:this.playing, speed:this.speed, route:this.route, meshCount:this.scene ? this.scene.meshes.length : 0};
  };

  MapScene.prototype.dispose = function() {
    if (this._onResize) { root.removeEventListener('resize', this._onResize); this._onResize = null; }
    if (this.engine) this.engine.dispose();
  };

  root.MapScene = MapScene;
})(window);
