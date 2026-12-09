/* RUN TO PRAY — main.js
   Boots three.js, wires input (keyboard + swipe gestures), runs the game loop,
   owns the state machine (ready / running / lost) and the follow camera. */
(function (RTP) {
  'use strict';
  var C = RTP.CONFIG;
  var UI = RTP.UI;
  var T = null;

  var scene, camera, renderer, clock, sun;
  var player, world, rewards = null;
  var shieldMesh = null, magnetRing = null, lastSerial = 0;
  var skyU = null, levelIndex = 0, unlocked = 0;
  var showcase = { x: 0, y: 1.2, z: -3.2 };
  var fill = null;
  var state = {
    mode: 'ready', distance: 0, best: 0, dashReady: true,
    coinsRun: 0, bank: 0,
    powers: { magnet: 0, shield: 0, speed: 0, multiplier: 0 }
  };
  var shake = 0, shakeT = 0, lastActionAt = 0;
  var camShake = { x: 0, y: 0 };

  function init() {
    T = window.THREE;
    RTP.setTHREE(T);
    RTP.setTHREEWorld(T);
    RTP.setTHREERewards(T);
    if (RTP.setTHREECharacters) RTP.setTHREECharacters(T);

    var canvas = document.getElementById('scene');
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, C.maxPixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    scene = new T.Scene();
    scene.fog = new T.Fog(RTP.COLORS.fog, C.fogNear, C.fogFar);

    camera = new T.PerspectiveCamera(60, 1, 0.1, 400);
    camera.position.set(0, C.cameraHeight, C.cameraBack);

    // sky dome
    skyU = { top: { value: new T.Color(RTP.COLORS.skyTop) }, bottom: { value: new T.Color(RTP.COLORS.skyBottom) } };
    var sky = new T.Mesh(new T.SphereGeometry(260, 20, 14), new T.ShaderMaterial({
      uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; float t = clamp(pow(max(h,0.0),0.55),0.0,1.0); gl_FragColor = vec4(mix(bottom, top, t), 1.0); }',
      side: T.BackSide, depthWrite: false, fog: false
    }));
    scene.add(sky);

    scene.add(new T.HemisphereLight(0xffe9c6, 0xa8896a, 0.95));
    sun = new T.DirectionalLight(0xffd7a3, 1.0);
    sun.position.set(-16, 12, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -6;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    scene.add(sun.target);

    // fill light used only by the character showcase (the sun sits behind them)
    fill = new T.DirectionalLight(0xfff2de, 0);
    fill.position.set(2.5, 3.2, -6);
    scene.add(fill);

    var savedChar = 'yusuf';
    try { savedChar = localStorage.getItem('rtp-char') || 'yusuf'; } catch (e) { savedChar = 'yusuf'; }
    player = new RTP.Player(scene, savedChar);
    initDust();

    // The alley needs its brick / plaster / paving textures, so the city is built
    // only once they arrive. Until then the loop just renders the sunrise sky.
    initPowerFx();
    UI.readyState(false);
    RTP.loadWorldTextures(function () {
      if (world) return;
      buildLevel(0);
      UI.showReady();
      UI.readyState(true);
    });

    UI.init();
    try { state.best = parseInt(localStorage.getItem('rtp-best'), 10) || 0; } catch (e) { state.best = 0; }
    try { state.bank = parseInt(localStorage.getItem('rtp-coins'), 10) || 0; } catch (e) { state.bank = 0; }
    try { unlocked = parseInt(localStorage.getItem('rtp-unlocked'), 10) || 0; } catch (e) { unlocked = 0; }
    UI.setBest(state.best);
    UI.setScore(0);

    document.getElementById('startBtn').addEventListener('click', start);
    if (document.getElementById('levelsBtn')) document.getElementById('levelsBtn').addEventListener('click', function () {
      UI.hideCards();
      UI.buildLevels(RTP.LEVELS, unlocked, pickLevel);
      UI.showLevels(true);
    });
    if (document.getElementById('charsBtn')) document.getElementById('charsBtn').addEventListener('click', function () {
      UI.hideCards();
      UI.buildChars(RTP.CHARACTERS, player.key, pickCharacter);
      UI.showChars(true);
    });
    if (document.getElementById('closeChars')) document.getElementById('closeChars').addEventListener('click', function () { UI.showChars(false); UI.showReady(); });
    if (document.getElementById('closeLevels')) document.getElementById('closeLevels').addEventListener('click', function () { UI.showLevels(false); UI.showReady(); });
    if (document.getElementById('nextBtn')) document.getElementById('nextBtn').addEventListener('click', function () {
      if (levelIndex + 1 < RTP.LEVELS.length) { buildLevel(levelIndex + 1); start(); }
      else { UI.showReady(); }
    });
    if (document.getElementById('againBtn')) document.getElementById('againBtn').addEventListener('click', start);
    document.getElementById('retryBtn').addEventListener('click', start);
    var dashBtn = document.getElementById('dashBtn');
    if (dashBtn) {
      dashBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); doDash(); });
    }

    bindInput();
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });
    clock = new T.Clock();
    requestAnimationFrame(frame);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ---------------- actions ---------------- */
  function guard() {
    var now = performance.now();
    if (now - lastActionAt < 90) return false;   // blocks two moves in the same instant
    lastActionAt = now;
    return true;
  }

  function moveLeft() { if (state.mode !== 'running' || !guard()) return; player.changeLane(-1); }
  function moveRight() { if (state.mode !== 'running' || !guard()) return; player.changeLane(1); }
  function doJump() { if (state.mode !== 'running' || !guard()) return; player.jump(); }
  function doSlide() { if (state.mode !== 'running' || !guard()) return; player.slide(); }
  function doDash() {
    if (state.mode !== 'running') return;
    if (player.dash()) { shake = Math.max(shake, 0.25); }
  }

  /* ---------------- input ---------------- */
  var touch = { id: null, x: 0, y: 0, t: 0, done: false };

  function bindInput() {
    window.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'ArrowLeft': case 'a': case 'A': moveLeft(); e.preventDefault(); break;
        case 'ArrowRight': case 'd': case 'D': moveRight(); e.preventDefault(); break;
        case 'ArrowUp': case 'w': case 'W': case ' ': doJump(); e.preventDefault(); break;
        case 'ArrowDown': case 's': case 'S': doSlide(); e.preventDefault(); break;
        case 'Shift': doDash(); break;
        case 'Enter': if (state.mode !== 'running') start(); break;
      }
    });

    var canvas = document.getElementById('scene');
    canvas.addEventListener('pointerdown', function (e) {
      if (touch.id !== null) return;
      touch.id = e.pointerId; touch.x = e.clientX; touch.y = e.clientY; touch.t = performance.now(); touch.done = false;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerId !== touch.id || touch.done) return;
      var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
      var th = UI.sensitivity || C.swipeThreshold;
      if (Math.abs(dx) < th && Math.abs(dy) < th) return;
      touch.done = true;
      if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) moveRight(); else moveLeft(); }
      else { if (dy < 0) doJump(); else doSlide(); }
    });
    function endTouch(e) {
      if (e.pointerId !== touch.id) return;
      touch.id = null;
    }
    canvas.addEventListener('pointerup', endTouch);
    canvas.addEventListener('pointercancel', endTouch);
  }

  /* ---------------- levels ---------------- */
  function applyLook(L) {
    if (skyU) {
      skyU.top.value.setHex(L.skyTop);
      skyU.bottom.value.setHex(L.skyBottom);
    }
    if (scene.fog) scene.fog.color.setHex(L.fog);
  }

  function buildLevel(idx) {
    var L = RTP.LEVELS[idx] || RTP.LEVELS[0];
    levelIndex = idx;
    if (world) scene.remove(world.group);
    if (rewards) scene.remove(rewards.group);
    world = new RTP.World(scene, L);
    rewards = new RTP.Rewards(scene, world);
    applyLook(L);
    lastSerial = 0;
    state.mode = 'ready';
    state.distance = 0;
    UI.setScore(0);
    UI.setPower(null, 0);
    player.reset();
    UI.hideCards();
    UI.showReady();
  }

  function pickCharacter(key) {
    player.setCharacter(key);
    try { localStorage.setItem('rtp-char', key); } catch (e) {}
    UI.showChars(false);
    UI.showReady();
  }

  function pickLevel(i) {
    buildLevel(i);
    UI.showLevels(false);
    start();
  }

  function win() {
    if (state.mode !== 'running') return;
    state.mode = 'won';
    var L = RTP.LEVELS[levelIndex];
    if (levelIndex + 1 > unlocked) {
      unlocked = Math.min(RTP.LEVELS.length - 1, levelIndex + 1);
      try { localStorage.setItem('rtp-unlocked', String(unlocked)); } catch (e) {}
    }
    try { localStorage.setItem('rtp-coins', String(state.bank)); } catch (e2) {}
    if (L && L.arrival) {
      UI.showVictory('وصلت المسجد', 'الحمد لله. المسجد قدامك — ادخل صلّي. الدرجة هنا مش نقاط.', 'art/level6.jpg');
    } else {
      UI.showVictory('خلصت المستوى', (L ? L.name : '') + ' — ' + Math.floor(world.distance) + ' متر. المستوى اللي بعده فتح.',
        'art/level' + (levelIndex + 1) + '.jpg');
    }
  }

  /* ---------------- powers ---------------- */
  function initPowerFx() {
    shieldMesh = new T.Mesh(new T.SphereGeometry(0.95, 16, 12),
      new T.MeshBasicMaterial({ color: 0x74e08a, transparent: true, opacity: 0.22, depthWrite: false }));
    shieldMesh.visible = false;
    scene.add(shieldMesh);

    magnetRing = new T.Mesh(new T.TorusGeometry(0.78, 0.05, 6, 22),
      new T.MeshBasicMaterial({ color: 0x39c0ff, transparent: true, opacity: 0.8 }));
    magnetRing.rotation.x = Math.PI / 2;
    magnetRing.visible = false;
    scene.add(magnetRing);
  }

  function onPickup(e) {
    if (e.type === 'coin') {
      var add = state.powers.multiplier > 0 ? 2 : 1;
      state.coinsRun += add;
      state.bank += add;
      UI.setCoins(state.coinsRun);
    } else if (e.type === 'power') {
      state.powers[e.key] = e.dur;
      UI.setPower(e.label, 1);
    }
  }

  function tickPowers(dt) {
    var label = '', frac = 0;
    for (var k in state.powers) {
      if (state.powers[k] > 0) {
        state.powers[k] = Math.max(0, state.powers[k] - dt);
        var f = state.powers[k] / RTP.POWERS[k].dur;
        if (f > frac) { frac = f; label = RTP.POWERS[k].label; }
      }
    }
    UI.setPower(label || null, frac);
    if (shieldMesh) {
      shieldMesh.visible = state.powers.shield > 0;
      shieldMesh.position.set(player.x, 0.95 + player.y, 0);
    }
    if (magnetRing) {
      magnetRing.visible = state.powers.magnet > 0;
      magnetRing.position.set(player.x, 0.1, 0.1);
      magnetRing.rotation.z += dt * 2;
    }
  }

  /* ---------------- state ---------------- */
  function start() {
    if (!world) return;
    if (fill) fill.intensity = 0;
    state.mode = 'running';
    state.distance = 0;
    state.coinsRun = 0;
    for (var k in state.powers) state.powers[k] = 0;
    lastSerial = 0;
    player.reset();
    world.reset();
    if (rewards) rewards.reset();
    UI.hideCards();
    UI.setScore(0);
    UI.setCoins(0);
    UI.setPower(null, 0);
    UI.setSpeedLines(false);
  }

  function lose(obstacle) {
    if (state.mode !== 'running') return;

    // the shield eats one hit and shoves the obstacle aside
    if (state.powers.shield > 0) {
      state.powers.shield = 0;
      if (obstacle) { obstacle.active = false; obstacle.mesh.visible = false; }
      shake = Math.max(shake, 0.5);
      UI.flash();
      burst(player.x, 1.0);
      return;
    }

    state.mode = 'lost';
    shake = 1;
    UI.flash();
    if (player.stumble) player.stumble();
    burst(player.x, 1.0);
    var best = Math.max(state.best, Math.floor(world.distance));
    if (best > state.best) {
      state.best = best;
      try { localStorage.setItem('rtp-best', String(best)); } catch (e) {}
    }
    UI.setBest(state.best);
    try { localStorage.setItem('rtp-coins', String(state.bank)); } catch (e2) {}
    var reason = 'خبطت في عائق.';
    if (obstacle && obstacle.kind === 'jump') reason = 'كان لازم تنط.';
    else if (obstacle && obstacle.kind === 'slide') reason = 'كان لازم تزحلق.';
    else if (obstacle) reason = 'خبطت في عائق — كان لازم تغيّر الحارة.';
    UI.showLose('خبطت', reason + ' وصلت ' + Math.floor(world.distance) + ' متر.');
  }

  /* ---------------- collision dust ---------------- */
  var dust = null;

  function initDust() {
    var n = 90;
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    dust = new T.Points(geo, new T.PointsMaterial({
      color: 0xd9c6a5, size: 0.17, transparent: true, opacity: 0.9, depthWrite: false
    }));
    dust.frustumCulled = false;
    dust.visible = false;
    dust.userData = { vel: new Float32Array(n * 3), life: 0, n: n };
    scene.add(dust);
  }

  function burst(x, y) {
    if (!dust) return;
    var d = dust.userData, p = dust.geometry.attributes.position.array;
    for (var i = 0; i < d.n; i++) {
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = 0.4;
      d.vel[i * 3] = (Math.random() - 0.5) * 4.5;
      d.vel[i * 3 + 1] = 1 + Math.random() * 3.5;
      d.vel[i * 3 + 2] = (Math.random() - 0.5) * 2.5 + 1.5;
    }
    d.life = 1;
    dust.geometry.attributes.position.needsUpdate = true;
    dust.visible = true;
  }

  function updateDust(dt) {
    if (!dust || !dust.visible) return;
    var d = dust.userData, p = dust.geometry.attributes.position.array;
    d.life -= dt * 1.1;
    if (d.life <= 0) { dust.visible = false; return; }
    for (var i = 0; i < d.n; i++) {
      d.vel[i * 3 + 1] -= 9 * dt;
      p[i * 3] += d.vel[i * 3] * dt;
      p[i * 3 + 1] += d.vel[i * 3 + 1] * dt;
      p[i * 3 + 2] += d.vel[i * 3 + 2] * dt;
      if (p[i * 3 + 1] < 0.05) { p[i * 3 + 1] = 0.05; d.vel[i * 3 + 1] *= -0.25; d.vel[i * 3] *= 0.7; }
    }
    dust.material.opacity = Math.max(0, d.life) * 0.9;
    dust.geometry.attributes.position.needsUpdate = true;
  }

  /* ---------------- loop ---------------- */
  var fpsAcc = 0, fpsFrames = 0;

  function frame() {
    requestAnimationFrame(frame);
    var dt = Math.min(clock.getDelta(), 0.05);

    if (!world) { renderer.render(scene, camera); return; }

    if (state.mode === 'showcase') {
      player.update(dt);
      camera.position.set(showcase.x, showcase.y, showcase.z);
      camera.lookAt(0, 1.02, 0);
      renderer.render(scene, camera);
      return;
    }

    if (state.mode === 'running') {
      var L = world.level || {};
      var len = L.length || 900;
      var s0 = L.startSpeed || C.startSpeed;
      var s1 = L.maxSpeed || C.maxSpeed;
      var k = Math.min(1, world.distance / len);
      player.speed = s0 + (s1 - s0) * k;
      if (player.dashT > 0) player.speed += C.dashSpeedBonus;
      if (state.powers.speed > 0) player.speed *= 1.3;
      player.distance = world.distance;
      world.update(dt, player.speed);

      if (rewards) {
        if (world.lastSpawn && world.lastSpawn.serial !== lastSerial && !(world.level && world.level.noCoins)) {
          lastSerial = world.lastSpawn.serial;
          rewards.spawnLine(world.lastSpawn.free, C.spawnStartZ, 5);
          if (lastSerial % 4 === 0) rewards.spawnPower(world.lastSpawn.free, C.spawnStartZ - 14);
        }
        rewards.update(dt, player.speed, player, state.powers.magnet > 0, onPickup);
      }
      var hit = world.collide(player);
      if (hit) lose(hit);
      if (state.mode === 'running' && world.distance >= (world.level.length || 1e9)) win();
    }
    player.update(dt);
    updateDust(dt);
    if (rewards) tickPowers(dt);

    // camera: chase from behind with a little lag and cinematic shake
    var targetX = player.x * 0.55;
    var targetY = C.cameraHeight + player.y * 0.35;
    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * C.cameraLag);
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * C.cameraLag);
    camera.position.z = C.cameraBack;

    shakeT += dt;
    var base = Math.sin(shakeT * 0.7) * 0.03;
    if (shake > 0) {
      shake = Math.max(0, shake - dt * 1.6);
      camShake.x = (Math.random() - 0.5) * shake * 0.5;
      camShake.y = (Math.random() - 0.5) * shake * 0.35;
    } else {
      camShake.x *= 0.9; camShake.y *= 0.9;
    }
    camera.position.x += camShake.x;
    camera.position.y += camShake.y + base;
    camera.lookAt(player.x * 0.7, 1.25 + player.y * 0.4, -C.cameraLookAhead);

    if (state.mode === 'running') {
      UI.setScore(world.distance);
      UI.setSpeedLines(player.speed > C.startSpeed + 6);
    }
    UI.dashState(player.dashCd <= 0);

    // fps counter (updated twice a second)
    fpsAcc += dt; fpsFrames++;
    if (fpsAcc >= 0.5) {
      UI.setFps(Math.round(fpsFrames / fpsAcc));
      fpsAcc = 0; fpsFrames = 0;
    }

    renderer.render(scene, camera);
  }

  /* ---------------- test / debug API ---------------- */
  window.__rtp = {
    state: function () {
      return {
        mode: state.mode,
        lane: player.lane, x: +player.x.toFixed(2), y: +player.y.toFixed(2),
        speed: +player.speed.toFixed(2), distance: Math.floor(world.distance),
        sliding: player.sliding, onGround: player.onGround,
        dashCd: +player.dashCd.toFixed(2),
        coins: state.coinsRun, bank: state.bank,
        powers: { magnet: +state.powers.magnet.toFixed(1), shield: +state.powers.shield.toFixed(1),
                  speed: +state.powers.speed.toFixed(1), multiplier: +state.powers.multiplier.toFixed(1) },
        obstacles: world.obstacles.filter(function (o) { return o.active; }).length,
        fps: document.getElementById('fps').textContent
      };
    },
    start: start,
    retry: start,
    left: moveLeft,
    right: moveRight,
    jump: doJump,
    slide: doSlide,
    dash: doDash,
    sensitivity: function (v) { if (v) { UI.sensitivity = v; } return UI.sensitivity; },
    forceObstacle: function (type, lane) {
      var o = world._free(type);
      if (!o) return null;
      o.active = true;
      o.x = type === 'full' ? 0 : C.lanes[lane === undefined ? 1 : lane];
      o.z = -6;
      o.mesh.position.set(o.x, 0, o.z);
      o.mesh.visible = true;
      return { type: type, x: o.x, z: o.z };
    },
    obstacles: function () {
      return world.obstacles.filter(function (o) { return o.active; })
        .map(function (o) { return { type: o.type, x: +o.x.toFixed(2), z: +o.z.toFixed(1) }; });
    },
    spawnNow: function () {
      if (!world) return null;
      var p = world.spawnPattern();
      return p.map(function (x) { return x.type + '@' + x.lane; });
    },
    ready: function () { return !!world; },
    levels: function () { return RTP.LEVELS.map(function (l) { return l.name; }); },
    gotoLevel: function (i) { buildLevel(i); return levelIndex; },
    skipTo: function (m) { if (world) world.distance = m; return world ? world.distance : 0; },
    showcase: function (key, pose, camX, camY, camZ) {
      player.setCharacter(key);
      state.mode = 'showcase';
      player.forcePose = pose || 'idle';
      showcase.x = camX === undefined ? 0 : camX;
      showcase.y = camY === undefined ? 1.2 : camY;
      showcase.z = camZ === undefined ? -3.2 : camZ;
      if (fill) fill.intensity = 0.8;
      UI.hideCards();
      return player.key;
    },
    exitShowcase: function () { state.mode = 'ready'; player.forcePose = null; if (fill) fill.intensity = 0; UI.showReady(); return true; },
    character: function () { return player.key; },
    currentLevel: function () { return { index: levelIndex, name: RTP.LEVELS[levelIndex].name, unlocked: unlocked }; },
    spawnCoins: function (lane) { if (rewards) rewards.spawnLine(lane === undefined ? player.lane : lane, -9, 6); return true; },
    spawnPower: function (lane) { if (rewards) return rewards.spawnPower(lane === undefined ? player.lane : lane, -9); return null; },
    coinsInfo: function () {
      if (!rewards) return [];
      return rewards.coins.filter(function (c) { return c.active; })
        .map(function (c) { return { x: +c.x.toFixed(2), z: +c.z.toFixed(1) }; });
    },
    givePower: function (k) { state.powers[k] = RTP.POWERS[k].dur; return state.powers[k]; }
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(init, 0);
  else window.addEventListener('DOMContentLoaded', init);
})(window.RTP);
