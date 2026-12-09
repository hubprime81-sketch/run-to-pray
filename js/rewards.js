/* RUN TO PRAY — rewards.js
   Coins along the road and the four timed powers (magnet, shield, speed,
   multiplier). Everything is pooled: a long run never grows the scene graph.
   Rewards come only from running well — nothing here touches prayer. */
(function (RTP) {
  'use strict';
  var T = null;
  var C = RTP.CONFIG;

  var POWERS = {
    magnet:     { dur: 8,  color: 0x39c0ff, label: 'مغناطيس' },
    shield:     { dur: 10, color: 0x74e08a, label: 'درع' },
    speed:      { dur: 6,  color: 0xffa83d, label: 'سرعة' },
    multiplier: { dur: 10, color: 0xffd54a, label: 'مضاعف' }
  };

  var COIN_N = 48, POWER_N = 4, HEART_N = 3;

  function setTHREE(THREE) { T = THREE; }

  function coinMesh() {
    var m = new T.Mesh(new T.TorusGeometry(0.17, 0.06, 6, 14),
      new T.MeshStandardMaterial({ color: 0xf6c445, metalness: 0.75, roughness: 0.3,
        emissive: 0x8a5f00, emissiveIntensity: 0.35 }));
    m.rotation.x = Math.PI / 2;
    return m;
  }

  function powerMesh(color) {
    var g = new T.Group();
    var core = new T.Mesh(new T.OctahedronGeometry(0.28, 0),
      new T.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.55,
        metalness: 0.3, roughness: 0.35 }));
    g.add(core);
    var halo = new T.Mesh(new T.TorusGeometry(0.42, 0.035, 6, 18),
      new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.8 }));
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
    g.userData = { core: core, halo: halo };
    return g;
  }

  // a dhikr heart: the one pickup that plays the user's own istighfar recording
  function heartMesh() {
    var g = new T.Group();
    var core = new T.Mesh(new T.IcosahedronGeometry(0.3, 0),
      new T.MeshStandardMaterial({ color: 0xff8fb1, emissive: 0xd6336b, emissiveIntensity: 0.7,
        metalness: 0.2, roughness: 0.4 }));
    g.add(core);
    var halo = new T.Mesh(new T.TorusGeometry(0.46, 0.03, 6, 20),
      new T.MeshBasicMaterial({ color: 0xffd6e4, transparent: true, opacity: 0.85 }));
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
    g.userData = { core: core, halo: halo };
    return g;
  }

  function Rewards(scene, world) {
    this.scene = scene;
    this.world = world;
    this.group = new T.Group();
    scene.add(this.group);

    this.coins = [];
    for (var i = 0; i < COIN_N; i++) {
      var m = coinMesh();
      m.visible = false;
      this.group.add(m);
      this.coins.push({ mesh: m, active: false, x: 0, z: 0, spin: Math.random() * 6 });
    }

    this.powers = [];
    var keys = Object.keys(POWERS);
    for (var j = 0; j < POWER_N; j++) {
      var g2 = powerMesh(POWERS[keys[j % keys.length]].color);
      g2.visible = false;
      this.group.add(g2);
      this.powers.push({ mesh: g2, active: false, x: 0, z: 0, key: keys[j % keys.length] });
    }

    this.hearts = [];
    for (var k = 0; k < HEART_N; k++) {
      var hm = heartMesh();
      hm.visible = false;
      this.group.add(hm);
      this.hearts.push({ mesh: hm, active: false, x: 0, z: 0, spin: 0 });
    }

    this.t = 0;
    this.reset();
  }

  Rewards.prototype.reset = function () {
    for (var i = 0; i < this.coins.length; i++) { this.coins[i].active = false; this.coins[i].mesh.visible = false; }
    for (var j = 0; j < this.powers.length; j++) { this.powers[j].active = false; this.powers[j].mesh.visible = false; }
    for (var k = 0; k < this.hearts.length; k++) { this.hearts[k].active = false; this.hearts[k].mesh.visible = false; }
  };

  Rewards.prototype._freeCoin = function () {
    for (var i = 0; i < this.coins.length; i++) if (!this.coins[i].active) return this.coins[i];
    return null;
  };

  Rewards.prototype._freePower = function (key) {
    for (var i = 0; i < this.powers.length; i++) {
      if (!this.powers[i].active && (!key || this.powers[i].key === key)) return this.powers[i];
    }
    return null;
  };

  /* a line of coins in one lane, ahead of the runner */
  Rewards.prototype.spawnLine = function (lane, zStart, count) {
    var x = C.lanes[lane];
    for (var i = 0; i < count; i++) {
      var c = this._freeCoin();
      if (!c) return;
      c.active = true;
      c.x = x;
      c.z = zStart - i * 2.6;
      c.mesh.position.set(c.x, 0.75, c.z);
      c.mesh.visible = true;
    }
  };

  Rewards.prototype.spawnPower = function (lane, z) {
    var keys = Object.keys(POWERS);
    var key = keys[Math.floor(Math.random() * keys.length)];
    var p = this._freePower(key);
    if (!p) return null;
    p.active = true;
    p.key = key;
    p.x = C.lanes[lane];
    p.z = z;
    p.mesh.position.set(p.x, 0.95, p.z);
    p.mesh.visible = true;
    p.mesh.children[0].material.color.setHex(POWERS[key].color);
    p.mesh.children[0].material.emissive.setHex(POWERS[key].color);
    p.mesh.children[1].material.color.setHex(POWERS[key].color);
    return key;
  };

  Rewards.prototype._freeHeart = function () {
    for (var i = 0; i < this.hearts.length; i++) if (!this.hearts[i].active) return this.hearts[i];
    return null;
  };

  Rewards.prototype.spawnHeart = function (lane, z) {
    var h = this._freeHeart();
    if (!h) return null;
    h.active = true;
    h.x = C.lanes[lane];
    h.z = z;
    h.mesh.position.set(h.x, 1.0, h.z);
    h.mesh.visible = true;
    return true;
  };

  /* cb({type:'coin'|'power'|'heart', value, key}) */
  Rewards.prototype.update = function (dt, speed, player, magnet, cb) {
    var move = speed * dt;
    this.t += dt;
    var i, c, p;

    for (i = 0; i < this.coins.length; i++) {
      c = this.coins[i];
      if (!c.active) continue;
      c.spin += dt * 5;
      c.mesh.rotation.z = c.spin;
      c.z += move;
      if (magnet && Math.abs(c.z) < 7 && Math.abs(c.x - player.x) < 4.5) {
        // the magnet drags coins to the runner
        c.x += (player.x - c.x) * Math.min(1, dt * 6);
        c.z += (0 - c.z) * Math.min(1, dt * 3.2);
        c.mesh.position.y = 0.75 + (1.0 - 0.75) * 0.0;
      }
      c.mesh.position.x = c.x;
      c.mesh.position.z = c.z;
      if (Math.abs(c.z) < 1.1 && Math.abs(c.x - player.x) < 0.95 && player.y < 1.9) {
        c.active = false; c.mesh.visible = false;
        if (cb) cb({ type: 'coin', value: 1 });
        continue;
      }
      if (c.z > C.despawnZ) { c.active = false; c.mesh.visible = false; }
    }

    for (i = 0; i < this.powers.length; i++) {
      p = this.powers[i];
      if (!p.active) continue;
      p.z += move;
      p.mesh.position.z = p.z;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.children[1].rotation.z += dt * 2.2;
      if (Math.abs(p.z) < 1.2 && Math.abs(p.x - player.x) < 1.05 && player.y < 2.0) {
        p.active = false; p.mesh.visible = false;
        if (cb) cb({ type: 'power', key: p.key, dur: POWERS[p.key].dur, label: POWERS[p.key].label });
        continue;
      }
      if (p.z > C.despawnZ) { p.active = false; p.mesh.visible = false; }
    }

    for (i = 0; i < this.hearts.length; i++) {
      var h = this.hearts[i];
      if (!h.active) continue;
      h.spin += dt * 2.4;
      h.z += move;
      h.mesh.position.z = h.z;
      h.mesh.rotation.y += dt * 1.6;
      h.mesh.position.y = 1.0 + Math.sin(this.t * 3 + i) * 0.08;
      if (Math.abs(h.z) < 1.2 && Math.abs(h.x - player.x) < 1.05 && player.y < 2.0) {
        h.active = false; h.mesh.visible = false;
        if (cb) cb({ type: 'heart' });
        continue;
      }
      if (h.z > C.despawnZ) { h.active = false; h.mesh.visible = false; }
    }
  };

  RTP.setTHREERewards = setTHREE;
  RTP.Rewards = Rewards;
  RTP.POWERS = POWERS;
})(window.RTP);
