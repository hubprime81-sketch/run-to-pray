/* RUN TO PRAY — world.js
   Egyptian alley level: road, shops, signs, lamps, traffic, people, obstacle pool,
   fairness-checked spawning and collision. The runner stays at z = 0 and the world
   streams toward the camera, so long runs never grow the scene graph. */
(function (RTP) {
  'use strict';
  var T = null;
  var C = RTP.CONFIG;
  var TEX = {};

  function setTHREE(THREE) { T = THREE; }

  /* ---------------- textures ---------------- */
  function laneTexture() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#4a4744'; x.fillRect(0, 0, 128, 256);
    for (var i = 0; i < 140; i++) {
      x.fillStyle = 'rgba(0,0,0,' + (0.05 + Math.random() * 0.14).toFixed(2) + ')';
      x.fillRect(Math.random() * 128, Math.random() * 256, 3, 3);
    }
    x.fillStyle = '#efe4c4';
    x.fillRect(0, 0, 4, 256);                 // lane divider at the tile edge
    x.fillRect(58, 24, 5, 96);                // centre dash
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(3, 24);
    return t;
  }

  function signTexture(text, bg, fg) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 96;
    var x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 256, 96);
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
    x.fillStyle = fg;
    x.font = 'bold 40px Tahoma, "Segoe UI", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
    x.fillText(text, 128, 50);
    var t = new T.CanvasTexture(c);
    return t;
  }

  var SHOP_NAMES = [
    ['بقالة الحاج سيد', '#1f6f54', '#f7f3e4'],
    ['مخبز أبو خالد', '#8a3b2f', '#fdf0d5'],
    ['ورشة نجارة', '#2b4b7d', '#eef3ff'],
    ['كافيه النور', '#4a2f5e', '#f6e9ff'],
    ['عطارة الرحمة', '#7a5a12', '#fff4cf'],
    ['جزارة الأسمر', '#5c1f1f', '#ffe6e0'],
    ['صيدلية المدينة', '#0f5a63', '#e6fbff'],
    ['حداد وأدوات', '#3d3d3d', '#ffe9a8']
  ];

  /* A hand-drawn Egyptian facade: brick courses or plaster, window grid, shutters
     and sills. Cheap to draw once and far richer than a tiled photo. */
  function facadeTexture(variant, brick) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = brick ? (variant ? '#c8a684' : '#d3b394') : (variant ? '#e7d8bd' : '#ded0b4');
    x.fillRect(0, 0, 256, 256);

    if (brick) {
      for (var row = 0; row < 32; row++) {
        var y = row * 8;
        x.fillStyle = 'rgba(90,60,40,0.16)'; x.fillRect(0, y, 256, 1);
        var off = (row % 2) ? 8 : 0;
        for (var col = 0; col < 17; col++) x.fillRect(col * 16 + off, y, 1, 8);
      }
      for (var i = 0; i < 110; i++) {
        x.fillStyle = 'rgba(150,110,80,' + (0.05 + Math.random() * 0.09).toFixed(3) + ')';
        x.fillRect(Math.floor(Math.random() * 16) * 16, Math.floor(Math.random() * 32) * 8, 16, 8);
      }
    } else {
      for (var j = 0; j < 70; j++) {
        x.fillStyle = 'rgba(150,130,100,' + (0.04 + Math.random() * 0.07).toFixed(3) + ')';
        x.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 46, 10 + Math.random() * 26);
      }
    }

    var cols = 3, rows = 4;
    for (var r = 0; r < rows; r++) {
      for (var ci = 0; ci < cols; ci++) {
        var ww = 32, wh = 38;
        var wx = 24 + ci * 74 + ((r + variant) % 2 ? 7 : 0);
        var wy = 16 + r * 60;
        x.fillStyle = '#8b7a5f'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        var g = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, '#2f4157'); g.addColorStop(0.55, '#4d6a85'); g.addColorStop(1, '#7e9ab0');
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
        if ((r + ci + variant) % 3 === 0) {
          x.fillStyle = (r % 2) ? '#2f6f54' : '#8a4a34';
          x.fillRect(wx, wy, ww, wh);
          x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 1;
          for (var k = 4; k < wh; k += 5) {
            x.beginPath(); x.moveTo(wx, wy + k); x.lineTo(wx + ww, wy + k); x.stroke();
          }
        }
        x.fillStyle = '#b9a686'; x.fillRect(wx - 4, wy + wh + 2, ww + 8, 4);
        // iron balcony rail on some windows
        if ((r * 3 + ci) % 4 === 1) {
          x.fillStyle = 'rgba(60,60,60,.55)';
          x.fillRect(wx - 6, wy + wh - 2, ww + 12, 3);
          for (var b2 = 0; b2 < ww + 12; b2 += 6) x.fillRect(wx - 6 + b2, wy + wh - 12, 2, 12);
        }
      }
    }
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  function loadTextures(done) {
    var loader = new T.TextureLoader();
    var files = { brick: 'tex/brick.jpg', plaster: 'tex/plaster.jpg', paving: 'tex/paving.jpg' };
    var keys = Object.keys(files), left = keys.length;
    keys.forEach(function (k) {
      loader.load(files[k], function (t) {
        t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; TEX[k] = t;
        if (--left === 0) done();
      }, undefined, function () { if (--left === 0) done(); });
    });
  }

  function cloneTex(key, rx, ry) {
    if (!TEX[key]) return null;
    var t = TEX[key].clone(); t.needsUpdate = true;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
    return t;
  }

  /* ---------------- obstacle meshes ---------------- */
  function mat(color, rough) { return new T.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.8 : rough }); }

  function makeBarrier() {
    var g = new T.Group();
    var bar = new T.Mesh(new T.BoxGeometry(1.85, 0.42, 0.22), mat(RTP.COLORS.obstacles.low, 0.7));
    bar.position.y = 0.6; bar.castShadow = true; g.add(bar);
    var stripe = new T.Mesh(new T.BoxGeometry(1.86, 0.1, 0.24), mat(0xf6f1e2, 0.7));
    stripe.position.y = 0.6; g.add(stripe);
    [-0.8, 0.8].forEach(function (sx) {
      var leg = new T.Mesh(new T.BoxGeometry(0.12, 0.4, 0.12), mat(0x3a3a3a));
      leg.position.set(sx, 0.2, 0); g.add(leg);
    });
    return g;
  }

  function makeBeam() {
    var g = new T.Group();
    var beam = new T.Mesh(new T.BoxGeometry(1.9, 0.5, 0.32), mat(RTP.COLORS.obstacles.high, 0.8));
    beam.position.y = 1.6; beam.castShadow = true; g.add(beam);
    var sign = new T.Mesh(new T.BoxGeometry(1.5, 0.24, 0.06), mat(0xf3ead6, 0.7));
    sign.position.set(0, 1.6, 0.18); g.add(sign);
    [-1.03, 1.03].forEach(function (sx) {
      var post = new T.Mesh(new T.BoxGeometry(0.1, 1.9, 0.1), mat(0x4a4a4a));
      post.position.set(sx, 0.95, 0); g.add(post);
    });
    return g;
  }

  function makeCrates() {
    var g = new T.Group();
    var base = new T.Mesh(new T.BoxGeometry(1.85, 0.8, 0.9), mat(0x9c6b3f, 0.9));
    base.position.y = 0.4; base.castShadow = true; g.add(base);
    var top = new T.Mesh(new T.BoxGeometry(1.5, 0.7, 0.8), mat(0xb07c4a, 0.9));
    top.position.y = 1.15; top.castShadow = true; g.add(top);
    return g;
  }

  function makeHole() {
    var g = new T.Group();
    var rim = new T.Mesh(new T.CylinderGeometry(1.0, 1.05, 0.16, 18, 1, true), mat(0x6d5637, 0.95));
    rim.position.y = 0.08; g.add(rim);
    var dark = new T.Mesh(new T.CircleGeometry(0.98, 18), new T.MeshBasicMaterial({ color: 0x0b0805 }));
    dark.rotation.x = -Math.PI / 2; dark.position.y = 0.02; g.add(dark);
    var lip = new T.Mesh(new T.TorusGeometry(1.0, 0.07, 6, 20), mat(0x8a6a44, 0.95));
    lip.rotation.x = -Math.PI / 2; lip.position.y = 0.14; g.add(lip);
    return g;
  }

  function makePuddle() {
    var g = new T.Group();
    var p = new T.Mesh(new T.CircleGeometry(1.0, 20),
      new T.MeshStandardMaterial({ color: 0x5d7f92, roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.85 }));
    p.rotation.x = -Math.PI / 2; p.position.y = 0.03; p.scale.set(1.1, 0.75, 1); g.add(p);
    return g;
  }

  function makeStairs() {
    var g = new T.Group();
    for (var i = 0; i < 3; i++) {
      var s = new T.Mesh(new T.BoxGeometry(1.85, 0.28, 0.5), mat(0xc9bda6, 0.95));
      s.position.set(0, 0.14 + i * 0.28, 0.5 - i * 0.5);
      s.castShadow = true; s.receiveShadow = true; g.add(s);
    }
    return g;
  }

  function makeCarObstacle(color) {
    var g = new T.Group();
    var body = new T.Mesh(new T.BoxGeometry(1.8, 0.7, 3.6), mat(color, 0.5));
    body.position.y = 0.62; body.castShadow = true; g.add(body);
    var cabin = new T.Mesh(new T.BoxGeometry(1.62, 0.55, 1.7), mat(0x2b3d55, 0.25));
    cabin.position.set(0, 1.18, -0.15); g.add(cabin);
    var wm = mat(0x14161a, 0.8);
    [[-0.85, 1.15], [0.85, 1.15], [-0.85, -1.15], [0.85, -1.15]].forEach(function (w) {
      var tyre = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.22, 12), wm);
      tyre.rotation.z = Math.PI / 2; tyre.position.set(w[0], 0.32, w[1]); g.add(tyre);
    });
    return g;
  }

  function makeBike() {
    var g = new T.Group();
    var body = new T.Mesh(new T.BoxGeometry(0.5, 0.45, 1.7), mat(0x1f3b57, 0.5));
    body.position.y = 0.65; body.castShadow = true; g.add(body);
    var rider = new T.Mesh(new T.CapsuleGeometry(0.22, 0.5, 4, 8), mat(0xe4d8c2, 0.9));
    rider.position.set(0, 1.1, 0.05); g.add(rider);
    var head = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), mat(0xd9a878, 0.7));
    head.position.set(0, 1.55, 0.05); g.add(head);
    [[0, 0.75], [0, -0.75]].forEach(function (w) {
      var tyre = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.12, 12), mat(0x14161a, 0.8));
      tyre.rotation.z = Math.PI / 2; tyre.position.set(w[0], 0.33, w[1]); g.add(tyre);
    });
    return g;
  }

  function makePedestrian(shirt) {
    var g = new T.Group();
    var body = new T.Mesh(new T.CapsuleGeometry(0.24, 0.5, 4, 8), mat(shirt, 0.9));
    body.position.y = 0.95; body.castShadow = true; g.add(body);
    var head = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), mat(0xd9a878, 0.7));
    head.position.y = 1.5; g.add(head);
    var legs = new T.Mesh(new T.BoxGeometry(0.3, 0.6, 0.24), mat(0x2f3a52, 0.9));
    legs.position.y = 0.35; g.add(legs);
    return g;
  }

  function makeGate() {
    var g = new T.Group();
    [-1, 1].forEach(function (sx) {
      var post = new T.Mesh(new T.BoxGeometry(0.18, 2.1, 0.18), mat(0x8a6a44, 0.9));
      post.position.set(sx * 1.15, 1.05, 0); post.castShadow = true; g.add(post);
    });
    var top = new T.Mesh(new T.BoxGeometry(2.5, 0.18, 0.18), mat(0x8a6a44, 0.9));
    top.position.y = 2.05; g.add(top);
    return g;
  }

  /* ---------------- world ---------------- */
  function World(scene, level) {
    this.scene = scene;
    this.level = level || (RTP.LEVELS && RTP.LEVELS[0]) || {};
    var L = this.level;
    this.group = new T.Group();
    scene.add(this.group);
    this.obstacles = [];
    this.buildings = [];
    this.props = [];
    this.people = [];
    this.traffic = [];
    this.distance = 0;
    this.nextSpawn = 30;
    this.patternIndex = 0;
    this.spawnSerial = 0;
    this.lastSpawn = null;
    this._buildRoad();
    this._buildPool();
    this._buildCity();
    this.reset();
  }

  World.prototype._buildRoad = function () {
    var L = this.level || {};
    var tex = laneTexture();
    this.roadTex = tex;
    var road = new T.Mesh(new T.PlaneGeometry(7.4, 300),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -130);
    road.receiveShadow = true;
    this.group.add(road);

    var sand = new T.Mesh(new T.PlaneGeometry(160, 300), mat(L.ground || RTP.COLORS.sand, 1));
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(0, -0.05, -130);
    sand.receiveShadow = true;
    this.group.add(sand);

    [-1, 1].forEach(function (sx) {
      var pav = cloneTex('paving', 3, 60);
      var walk = new T.Mesh(new T.BoxGeometry(3.2, 0.16, 300),
        pav ? new T.MeshStandardMaterial({ map: pav, roughness: 0.95 }) : mat(L.walk || RTP.COLORS.curb, 0.95));
      walk.position.set(sx * 5.2, 0.06, -130);
      walk.receiveShadow = true;
      this.group.add(walk);

      var curb = new T.Mesh(new T.BoxGeometry(0.22, 0.24, 300), mat(0xd8ccb2, 0.9));
      curb.position.set(sx * 3.66, 0.1, -130);
      curb.receiveShadow = true;
      this.group.add(curb);
    }, this);
  };

  World.prototype._buildPool = function () {
    var makers = {
      barrier: makeBarrier, beam: makeBeam, crates: makeCrates,
      hole: makeHole, puddle: makePuddle, stairs: makeStairs,
      car: function () { return makeCarObstacle(0x2f6f8f); },
      bike: makeBike
    };
    var meta = {
      barrier: { kind: 'jump', halfW: 0.95 },
      beam: { kind: 'slide', halfW: 0.95 },
      crates: { kind: 'dodge', halfW: 0.95 },
      hole: { kind: 'jump', halfW: 1.0 },
      puddle: { kind: 'jump', halfW: 1.0 },
      stairs: { kind: 'jump', halfW: 0.95 },
      car: { kind: 'dodge', halfW: 0.95, moving: true },
      bike: { kind: 'dodge', halfW: 0.6, moving: true }
    };
    for (var type in makers) {
      for (var i = 0; i < 5; i++) {
        var m = makers[type]();
        m.visible = false;
        this.group.add(m);
        this.obstacles.push({
          type: type, mesh: m, z: 0, x: 0, active: false,
          kind: meta[type].kind, halfW: meta[type].halfW, moving: !!meta[type].moving,
          drift: 0
        });
      }
    }
  };

  World.prototype._buildCity = function () {
    var self = this;
    var L = this.level || {};
    var plain = mat(0xdcc7a6, 0.95);

    var variants = [facadeTexture(0, true), facadeTexture(1, true), facadeTexture(0, false), facadeTexture(1, false)];

    function facadeMat(w, h, useBrick) {
      var pool = useBrick ? [variants[0], variants[1]] : [variants[2], variants[3]];
      var t = pool[Math.floor(Math.random() * 2)].clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(Math.max(1, Math.round(w / 7)), Math.max(1, Math.round(h / 10)));
      return new T.MeshStandardMaterial({ map: t, roughness: 0.95 });
    }

    for (var i = 0; i < 16; i++) {
      var h = (L.hMin || 8) + Math.random() * ((L.hMax || 21) - (L.hMin || 8));
      var w = 6 + Math.random() * 5;
      var d = 6 + Math.random() * 6;
      var side = i % 2 === 0 ? -1 : 1;
      var brickChance = (L.brick === undefined ? 0.6 : L.brick);
      var b = new T.Mesh(new T.BoxGeometry(w, h, d), facadeMat(w, h, Math.random() < brickChance));
      b.position.set(side * ((L.xMin || 9.5) + Math.random() * ((L.xMax || 19.5) - (L.xMin || 9.5))), h / 2, -18 - i * 13);
      b.receiveShadow = true; b.castShadow = true;
      this.group.add(b);
      this.buildings.push({ mesh: b, side: side, w: w, h: h, d: d });

      // shopfront: awning + Arabic sign, facing the road
      if (L.props && L.props.shops && i % 2 === 0) {
        var shop = new T.Group();
        var awning = new T.Mesh(new T.BoxGeometry(0.2, 0.1, 3.4), mat([0xb8452f, 0x1f6f54, 0x2b4b7d, 0x7a5a12][i % 4], 0.8));
        awning.position.set(side * (w / 2 + 0.55), 2.35, 0);
        awning.rotation.z = side * 0.18; shop.add(awning);
        var name = SHOP_NAMES[(i / 2) % SHOP_NAMES.length];
        var sign = new T.Mesh(new T.PlaneGeometry(2.6, 0.9),
          new T.MeshBasicMaterial({ map: signTexture(name[0], name[1], name[2]) }));
        sign.position.set(side * (w / 2 + 0.06), 3.0, 0);
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        shop.add(sign);
        var door = new T.Mesh(new T.BoxGeometry(0.1, 2.0, 1.6), mat(0x26303f, 0.6));
        door.position.set(side * (w / 2 + 0.05), 1.0, 0);
        shop.add(door);
        shop.position.set(b.position.x, 0, b.position.z);
        this.group.add(shop);
        this.props.push({ mesh: shop, offset: -18 - i * 13, span: 208 });
      }
    }

    // street lamps
    for (var l = 0; l < ((L.props && L.props.lamps === false) ? 0 : 10); l++) {
      var lamp = new T.Group();
      var pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 4.2, 8), mat(0x4b4b4b, 0.7));
      pole.position.y = 2.1; lamp.add(pole);
      var head = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshBasicMaterial({ color: 0xfff0c0 }));
      head.position.y = 4.25; lamp.add(head);
      lamp.position.set((l % 2 ? 1 : -1) * 4.9, 0, -12 - l * 15);
      this.group.add(lamp);
      this.props.push({ mesh: lamp, offset: -12 - l * 15, span: 150 });
    }

    // parked cars and bikes on the sides
    for (var v = 0; v < ((L.props && L.props.cars === false) ? 0 : 8); v++) {
      var isBike = v % 3 === 0;
      var veh = isBike ? makeBike() : makeCarObstacle([0x8a3b3b, 0xd9d5cc, 0x2f7d5e, 0x33363c][v % 4]);
      var vx = (v % 2 ? 1 : -1) * 5.6;
      veh.position.set(vx, 0, -16 - v * 17);
      veh.rotation.y = v % 2 ? Math.PI / 2 : -Math.PI / 2;
      this.group.add(veh);
      this.props.push({ mesh: veh, offset: -16 - v * 17, span: 136 });
    }

    // pedestrians on the sidewalks
    var shirts = [0x2b4b7d, 0x8a3b2f, 0x1f6f54, 0x4a2f5e, 0x7a5a12];
    for (var p = 0; p < ((L.props && L.props.people === false) ? 0 : 8); p++) {
      var ped = makePedestrian(shirts[p % shirts.length]);
      var px = (p % 2 ? 1 : -1) * (5.2 + Math.random() * 0.8);
      ped.position.set(px, 0, -14 - p * 18);
      this.group.add(ped);
      this.people.push({ mesh: ped, dir: p % 2 ? 1 : -1, speed: 1.2 + Math.random() * 0.8, z0: -14 - p * 18 });
    }

    // trees (park level)
    if (L.props && L.props.trees) {
      for (var tr = 0; tr < 10; tr++) {
        var tree = new T.Group();
        var trunk = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 2.6, 8), mat(0x6b4a2c, 0.95));
        trunk.position.y = 1.3; tree.add(trunk);
        var crown = new T.Mesh(new T.SphereGeometry(1.7, 12, 10), mat(0x4f7d3a, 0.95));
        crown.position.y = 3.4; crown.castShadow = true; tree.add(crown);
        var crown2 = new T.Mesh(new T.SphereGeometry(1.2, 10, 8), mat(0x5e8f45, 0.95));
        crown2.position.set(0.7, 4.2, 0.4); tree.add(crown2);
        tree.position.set((tr % 2 ? 1 : -1) * (5.6 + Math.random() * 0.8), 0, -14 - tr * 16);
        this.group.add(tree);
        this.props.push({ mesh: tree, offset: -14 - tr * 16, span: 160 });
      }
    }

    // market stalls (souk level)
    if (L.props && L.props.stalls) {
      for (var st = 0; st < 10; st++) {
        var stall = new T.Group();
        var table = new T.Mesh(new T.BoxGeometry(2.4, 0.18, 1.6), mat(0x8a6a45, 0.9));
        table.position.y = 0.9; stall.add(table);
        var canopy = new T.Mesh(new T.BoxGeometry(2.7, 0.12, 2.0),
          mat([0xb8452f, 0x1f6f54, 0x2b4b7d, 0xd8a12a][st % 4], 0.85));
        canopy.position.y = 2.35; canopy.castShadow = true; stall.add(canopy);
        [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].forEach(function (leg) {
          var p2 = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.3, 6), mat(0x5a4632, 0.9));
          p2.position.set(leg[0], 1.15, leg[1]); stall.add(p2);
        });
        for (var bx = 0; bx < 4; bx++) {
          var crate = new T.Mesh(new T.BoxGeometry(0.5, 0.35, 0.5), mat(0xc9a26b, 0.95));
          crate.position.set(-0.8 + bx * 0.55, 1.2, 0.1); stall.add(crate);
        }
        stall.position.set((st % 2 ? 1 : -1) * (4.6 + Math.random() * 0.5), 0, -12 - st * 14);
        this.group.add(stall);
        this.props.push({ mesh: stall, offset: -12 - st * 14, span: 140 });
      }
    }

    // stone arches across the old alley
    if (L.props && L.props.arches) {
      for (var ar = 0; ar < 6; ar++) {
        var arch = new T.Group();
        var ring = new T.Mesh(new T.TorusGeometry(3.9, 0.42, 8, 16, Math.PI), mat(0xc2ab89, 0.95));
        ring.position.y = 3.6; ring.castShadow = true; arch.add(ring);
        [[-3.9, 0], [3.9, 0]].forEach(function (pp2) {
          var pil = new T.Mesh(new T.BoxGeometry(0.8, 3.6, 0.9), mat(0xc2ab89, 0.95));
          pil.position.set(pp2[0], 1.8, 0); arch.add(pil);
        });
        arch.position.set(0, 0, -30 - ar * 34);
        this.group.add(arch);
        this.props.push({ mesh: arch, offset: -30 - ar * 34, span: 204 });
      }
    }

    // mosque at the end of the alley — the destination. Its materials ignore the
    // fog so it always reads as a landmark on the sunrise horizon.
    var mosque = new T.Group();
    var mStone = new T.MeshStandardMaterial({ color: 0xe4cfae, roughness: 0.9, fog: false });
    var mDark = new T.MeshStandardMaterial({ color: 0xcbb28c, roughness: 0.9, fog: false });
    var mGold = new T.MeshStandardMaterial({ color: 0xd9b25e, roughness: 0.45, metalness: 0.35, fog: false });

    var hall = new T.Mesh(new T.BoxGeometry(24, 11, 12), mStone);
    hall.position.y = 5.5; mosque.add(hall);

    var bigDome = new T.Mesh(new T.SphereGeometry(7, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mStone);
    bigDome.position.y = 11; bigDome.scale.y = 1.15; mosque.add(bigDome);
    var finial = new T.Mesh(new T.ConeGeometry(0.5, 2.2, 10), mGold);
    finial.position.y = 19.6; mosque.add(finial);

    [-13, 13].forEach(function (mx) {
      var shaft = new T.Mesh(new T.CylinderGeometry(1.5, 1.9, 24, 14), mStone);
      shaft.position.set(mx, 12, 0); mosque.add(shaft);
      var balcony = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 0.7, 14), mDark);
      balcony.position.set(mx, 21, 0); mosque.add(balcony);
      var cap = new T.Mesh(new T.SphereGeometry(1.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mDark);
      cap.position.set(mx, 25.5, 0); mosque.add(cap);
      var tip = new T.Mesh(new T.ConeGeometry(0.35, 2.6, 8), mGold);
      tip.position.set(mx, 28.4, 0); mosque.add(tip);
    });

    var arch = new T.Mesh(new T.BoxGeometry(6.4, 8.4, 1), mDark);
    arch.position.set(0, 4.2, 6.2); mosque.add(arch);
    var doorLight = new T.Mesh(new T.PlaneGeometry(4.4, 5.6),
      new T.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
    doorLight.position.set(0, 3.2, 6.8); mosque.add(doorLight);

    mosque.position.set(0, 0, -118);
    this.group.add(mosque);
  };

  World.prototype.reset = function () {
    this.distance = 0;
    this.nextSpawn = 30;
    this.patternIndex = 0;
    for (var i = 0; i < this.obstacles.length; i++) {
      this.obstacles[i].active = false;
      this.obstacles[i].mesh.visible = false;
    }
    for (var b = 0; b < this.buildings.length; b++) this.buildings[b].mesh.position.z = -18 - b * 13;
    for (var p = 0; p < this.props.length; p++) this.props[p].mesh.position.z = this.props[p].offset;
    for (var q = 0; q < this.people.length; q++) this.people[q].mesh.position.z = this.people[q].z0;
  };

  World.prototype._free = function (type) {
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (!o.active && o.type === type) return o;
    }
    return null;
  };

  /* ---------- fairness-aware spawning ----------
     A pattern is a list of {type, lane}. We only accept it when at least one lane
     stays clear of hard blockers, and when two "dodge" rows never stack closer
     than the player can react (pattern gap) — so nothing impossible can appear. */
  var PATTERNS = [
    [{ type: 'barrier', lane: 1 }],
    [{ type: 'beam', lane: 1 }],
    [{ type: 'crates', lane: 0 }],
    [{ type: 'crates', lane: 2 }],
    [{ type: 'hole', lane: 1 }],
    [{ type: 'puddle', lane: 0 }],
    [{ type: 'stairs', lane: 2 }],
    [{ type: 'barrier', lane: 0 }, { type: 'barrier', lane: 2 }],
    [{ type: 'crates', lane: 0 }, { type: 'crates', lane: 1 }],
    [{ type: 'crates', lane: 1 }, { type: 'crates', lane: 2 }],
    [{ type: 'beam', lane: 0 }, { type: 'beam', lane: 1 }],
    [{ type: 'car', lane: 0 }],
    [{ type: 'car', lane: 2 }],
    [{ type: 'bike', lane: 1 }],
    [{ type: 'barrier', lane: 1 }, { type: 'hole', lane: 0 }]
  ];

  World.prototype.isFair = function (pattern, lastLane) {
    var blocked = [false, false, false];
    var jump = [false, false, false];
    var slide = [false, false, false];
    pattern.forEach(function (p) {
      if (p.type === 'crates' || p.type === 'car' || p.type === 'bike') blocked[p.lane] = true;
      if (p.type === 'barrier' || p.type === 'hole' || p.type === 'puddle' || p.type === 'stairs') jump[p.lane] = true;
      if (p.type === 'beam') slide[p.lane] = true;
    });
    for (var i = 0; i < 3; i++) if (!blocked[i]) return true;   // a lane with no hard blocker
    return false;
  };

  World.prototype.spawnPattern = function () {
    if (this.level && this.level.noObstacles) {
      this.lastSpawn = { serial: ++this.spawnSerial, free: 1 };
      return [];
    }
    var self = this;
    var tries = 0, pattern = null;
    while (tries++ < 8) {
      var cand = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
      if (this.isFair(cand, null)) { pattern = cand; break; }
    }
    if (!pattern) pattern = PATTERNS[0];

    // which lane stays clear of hard blockers — coins go there
    var freeLane = 1;
    for (var l = 0; l < 3; l++) {
      var blockedHere = false;
      for (var pi = 0; pi < pattern.length; pi++) {
        var pp = pattern[pi];
        if (pp.lane === l && (pp.type === 'crates' || pp.type === 'car' || pp.type === 'bike')) blockedHere = true;
      }
      if (!blockedHere) { freeLane = l; break; }
    }
    this.lastSpawn = { serial: ++this.spawnSerial, free: freeLane };

    pattern.forEach(function (p) {
      var o = self._free(p.type);
      if (!o) return;
      o.active = true;
      o.x = C.lanes[p.lane];
      o.z = C.spawnStartZ - Math.random() * 4;
      o.drift = 0;
      o.mesh.position.set(o.x, 0, o.z);
      o.mesh.visible = true;
    });
    this.patternIndex++;
    return pattern;
  };

  World.prototype.update = function (dt, speed) {
    var move = speed * dt;
    this.distance += move;
    if (this.roadTex) this.roadTex.offset.y = (this.roadTex.offset.y - move * 0.045) % 1;

    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (!o.active) continue;
      o.z += move;
      if (o.moving) {
        // moving obstacles slide across lanes, but never leave the road
        o.drift += dt * 0.6;
        o.mesh.position.x = o.x + Math.sin(o.drift) * 0.25;
      }
      o.mesh.position.z = o.z;
      if (o.z > C.despawnZ) { o.active = false; o.mesh.visible = false; }
    }

    this.nextSpawn -= move;
    if (this.nextSpawn <= 0) {
      this.spawnPattern();
      var gs = this.level && this.level.gapScale ? this.level.gapScale : 1;
      this.nextSpawn = (C.patternMinGap + Math.random() * (C.patternMaxGap - C.patternMinGap)) * gs;
    }

    for (i = 0; i < this.buildings.length; i++) {
      var b = this.buildings[i];
      b.mesh.position.z += move;
      if (b.mesh.position.z > 28) b.mesh.position.z -= 13 * this.buildings.length;
    }
    for (i = 0; i < this.props.length; i++) {
      var pr = this.props[i];
      pr.mesh.position.z += move;
      if (pr.mesh.position.z > 26) pr.mesh.position.z -= pr.span || 150;
    }
    for (i = 0; i < this.people.length; i++) {
      var pe = this.people[i];
      pe.mesh.position.z += move;
      pe.mesh.position.x += pe.dir * pe.speed * dt * 0.35;
      if (pe.mesh.position.x > 6.4 || pe.mesh.position.x < -6.4) pe.dir *= -1;
      pe.mesh.rotation.y = pe.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (pe.mesh.position.z > 26) pe.mesh.position.z -= 18 * 8;
    }
  };

  World.prototype.collide = function (player) {
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (!o.active) continue;
      if (Math.abs(o.z) > 1.15) continue;
      var ox = o.moving ? o.mesh.position.x : o.x;
      if (Math.abs(ox - player.x) > o.halfW + 0.35) continue;
      if (o.kind === 'jump') {
        if (player.y < C.jumpClearHeight) return o;
      } else if (o.kind === 'slide') {
        if (!player.sliding) return o;
      } else {
        return o;
      }
    }
    return null;
  };

  RTP.setTHREEWorld = setTHREE;
  RTP.loadWorldTextures = loadTextures;
  RTP.World = World;
})(window.RTP);
