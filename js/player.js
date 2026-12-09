/* RUN TO PRAY — player.js
   Builds the runner (modest Egyptian clothing) and owns his movement state:
   lane, lane glide, jump arc, slide timer, dash and the run/slide/jump animation. */
(function (RTP) {
  'use strict';
  var T = null;
  var C = RTP.CONFIG;

  function setTHREE(THREE) { T = THREE; }

  function capsule(mat, r, len) { return new T.Mesh(new T.CapsuleGeometry(r, len, 4, 10), mat); }

  function buildRunner() {
    var col = RTP.COLORS.player;
    var skin = new T.MeshStandardMaterial({ color: col.skin, roughness: 0.65 });
    var tunic = new T.MeshStandardMaterial({ color: col.tunic, roughness: 0.9 });
    var pants = new T.MeshStandardMaterial({ color: col.pants, roughness: 0.9 });
    var shoe = new T.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.6 });
    var capM = new T.MeshStandardMaterial({ color: col.cap, roughness: 0.85 });

    var root = new T.Group();
    var body = new T.Group();
    root.add(body);

    var torso = new T.Mesh(new T.CylinderGeometry(0.15, 0.13, 0.44, 12), tunic);
    torso.position.y = 1.06; torso.castShadow = true; body.add(torso);

    var skirt = new T.Mesh(new T.CylinderGeometry(0.135, 0.2, 0.34, 12, 1, true), tunic);
    skirt.position.y = 0.72; skirt.castShadow = true; body.add(skirt);

    var neck = new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 0.08, 10), skin);
    neck.position.y = 1.31; body.add(neck);

    var head = new T.Mesh(new T.SphereGeometry(0.115, 16, 12), skin);
    head.scale.set(1, 1.1, 0.98); head.position.y = 1.43; head.castShadow = true; body.add(head);

    var cap = new T.Mesh(new T.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), capM);
    cap.position.y = 1.46; body.add(cap);

    function joint(parent, x, y) { var g = new T.Group(); g.position.set(x, y, 0); parent.add(g); return g; }

    function arm(sx) {
      var sh = joint(body, sx * 0.17, 1.24);
      var up = capsule(tunic, 0.045, 0.16); up.position.y = -0.1; up.castShadow = true; sh.add(up);
      var el = joint(sh, 0, -0.2);
      var fore = capsule(skin, 0.038, 0.15); fore.position.y = -0.09; fore.castShadow = true; el.add(fore);
      var hand = new T.Mesh(new T.SphereGeometry(0.042, 8, 8), skin);
      hand.position.y = -0.18; el.add(hand);
      return { sh: sh, el: el };
    }
    function leg(sx) {
      var hip = joint(body, sx * 0.075, 0.74);
      var thigh = capsule(pants, 0.06, 0.2); thigh.position.y = -0.13; thigh.castShadow = true; hip.add(thigh);
      var knee = joint(hip, 0, -0.28);
      var shin = capsule(pants, 0.047, 0.18); shin.position.y = -0.11; shin.castShadow = true; knee.add(shin);
      var foot = new T.Mesh(new T.BoxGeometry(0.085, 0.055, 0.19), shoe);
      foot.position.set(0, -0.25, 0.03); foot.castShadow = true; knee.add(foot);
      return { hip: hip, knee: knee };
    }
    var aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);

    var shadow = new T.Mesh(new T.CircleGeometry(0.42, 18),
      new T.MeshBasicMaterial({ color: 0x2a2118, transparent: true, opacity: 0.28 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);

    return {
      root: root, body: body, shadow: shadow,
      armL: aL.sh, armR: aR.sh, elbowL: aL.el, elbowR: aR.el,
      legL: lL.hip, legR: lR.hip, kneeL: lL.knee, kneeR: lR.knee
    };
  }

  function Player(scene, key) {
    this.scene = scene;
    this.key = key || 'yusuf';
    this.rig = RTP.buildCharacter ? RTP.buildCharacter(this.key) : buildRunner();
    scene.add(this.rig.root);
    this.reset();
  }

  Player.prototype.setCharacter = function (key) {
    if (!RTP.buildCharacter || key === this.key) return false;
    this.scene.remove(this.rig.root);
    this.key = key;
    this.rig = RTP.buildCharacter(key);
    this.scene.add(this.rig.root);
    this.reset();
    return true;
  };

  Player.prototype.reset = function () {
    this.lane = 1;
    this.x = C.lanes[1];
    this.targetX = this.x;
    this.y = 0;
    this.vy = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideT = 0;
    this.animT = 0;
    this.speed = C.startSpeed;
    this.distance = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.stumbleT = 0;
    this.rig.root.position.set(this.x, 0, 0);
    this.rig.root.rotation.set(0, 0, 0);
  };

  Player.prototype.changeLane = function (dir) {
    var next = this.lane + dir;
    if (next < 0 || next >= C.lanes.length) return false;
    this.lane = next;
    this.targetX = C.lanes[next];
    return true;
  };

  Player.prototype.jump = function () {
    if (!this.onGround || this.sliding) return false;
    this.vy = C.jumpVelocity;
    this.onGround = false;
    return true;
  };

  Player.prototype.slide = function () {
    if (this.sliding || !this.onGround) return false;
    this.sliding = true;
    this.slideT = C.slideDuration;
    return true;
  };

  Player.prototype.dash = function () {
    if (this.dashCd > 0) return false;
    this.dashT = C.dashDuration;
    this.dashCd = C.dashCooldown;
    return true;
  };

  Player.prototype.height = function () { return this.sliding ? C.slideHeight : C.playerHeight; };

  Player.prototype.stumble = function () {
    this.stumbleT = 0.55;
    this.sliding = false;
    this.slideT = 0;
    this.vy = 1.2;
    this.onGround = false;
  };

  Player.prototype.update = function (dt) {
    var dx = this.targetX - this.x;
    var step = C.laneChangeSpeed * dt;
    if (Math.abs(dx) <= step) this.x = this.targetX;
    else this.x += Math.sign(dx) * step;

    if (!this.onGround) {
      this.vy -= C.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.onGround = true; }
    }

    if (this.sliding) {
      this.slideT -= dt;
      if (this.slideT <= 0) { this.sliding = false; this.slideT = 0; }
    }

    if (this.dashT > 0) this.dashT -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.stumbleT > 0) this.stumbleT -= dt;

    this.animate(dt);
  };

  Player.prototype.animate = function (dt) {
    var r = this.rig;

    if (this.forcePose === 'idle') {
      this.animT += dt * 1.6;
      var b0 = Math.sin(this.animT) * 0.02;
      r.root.position.set(this.x, this.y + b0 * 0.4, 0);
      r.shadow.position.y = 0.02;
      r.body.position.y = b0;
      r.body.rotation.x = 0.02;
      r.body.rotation.z = 0;
      r.legL.rotation.x = 0.02; r.legR.rotation.x = -0.02;
      r.kneeL.rotation.x = 0.05; r.kneeR.rotation.x = 0.05;
      r.armL.rotation.x = 0.08 + b0; r.armR.rotation.x = 0.08 - b0;
      r.armL.rotation.z = 0.06; r.armR.rotation.z = -0.06;
      r.elbowL.rotation.x = -0.18; r.elbowR.rotation.x = -0.18;
      return;
    }

    if (this.forcePose === 'run') {
      this.animT += dt * 12;
      r.root.position.set(this.x, this.y, 0);
      r.shadow.position.y = 0.02 - this.y;
      r.shadow.material.opacity = 0.3;
      var sr = Math.sin(this.animT), ampR = 0.95;
      r.body.position.y = Math.abs(Math.cos(this.animT)) * 0.035;
      r.body.rotation.x = 0.16;
      r.body.rotation.z = 0;
      r.legL.rotation.x = sr * ampR;
      r.legR.rotation.x = -sr * ampR;
      r.kneeL.rotation.x = Math.max(0, -sr) * 1.1;
      r.kneeR.rotation.x = Math.max(0, sr) * 1.1;
      r.armL.rotation.x = -sr * 0.9;
      r.armR.rotation.x = sr * 0.9;
      r.armL.rotation.z = 0.05; r.armR.rotation.z = -0.05;
      r.elbowL.rotation.x = -0.7; r.elbowR.rotation.x = -0.7;
      return;
    }

    var k = Math.min(1, this.speed / C.maxSpeed);
    this.animT += dt * (6 + k * 8);

    r.root.position.set(this.x, this.y, 0);
    r.shadow.position.y = 0.02 - this.y;
    r.shadow.material.opacity = 0.3 / (1 + this.y * 1.4);
    r.body.rotation.z = 0;

    if (this.stumbleT > 0) {
      var s2 = Math.max(0, this.stumbleT / 0.55);
      r.body.rotation.z = 0.5 * s2;
      r.body.rotation.x = -0.35 * s2;
      r.legL.rotation.x = -0.9 * s2; r.legR.rotation.x = 0.5 * s2;
      r.kneeL.rotation.x = 0.7 * s2; r.kneeR.rotation.x = 0.3 * s2;
      r.armL.rotation.x = -2.2 * s2; r.armR.rotation.x = -2.0 * s2;
      r.elbowL.rotation.x = -0.4; r.elbowR.rotation.x = -0.4;
      return;
    }

    if (this.sliding) {
      r.body.rotation.x = -1.15;
      r.body.position.y = 0.12;
      r.legL.rotation.x = -1.2; r.legR.rotation.x = -0.5;
      r.kneeL.rotation.x = 0.9; r.kneeR.rotation.x = 0.4;
      r.armL.rotation.x = 1.2; r.armR.rotation.x = 1.0;
      r.elbowL.rotation.x = -0.3; r.elbowR.rotation.x = -0.3;
      return;
    }
    r.body.position.y = 0;
    if (!this.onGround) {
      r.body.rotation.x = 0.12;
      r.legL.rotation.x = -0.7; r.legR.rotation.x = 0.35;
      r.kneeL.rotation.x = 0.95; r.kneeR.rotation.x = 0.35;
      r.armL.rotation.x = -1.5; r.armR.rotation.x = -1.3;
      r.elbowL.rotation.x = -0.6; r.elbowR.rotation.x = -0.5;
      return;
    }
    var s = Math.sin(this.animT), amp = 0.55 + k * 0.45;
    r.body.rotation.x = 0.06 + k * 0.1;
    r.legL.rotation.x = s * amp;
    r.legR.rotation.x = -s * amp;
    r.kneeL.rotation.x = Math.max(0, -s) * (0.4 + k * 0.7);
    r.kneeR.rotation.x = Math.max(0, s) * (0.4 + k * 0.7);
    r.armL.rotation.x = -s * (0.5 + k * 0.5);
    r.armR.rotation.x = s * (0.5 + k * 0.5);
    r.elbowL.rotation.x = -0.55; r.elbowR.rotation.x = -0.55;
  };

  RTP.setTHREE = setTHREE;
  RTP.Player = Player;
})(window.RTP);
