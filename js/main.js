/* RUN TO PRAY — main.js
   Boots three.js, wires input (keyboard + swipe gestures), runs the game loop,
   owns the state machine (ready / running / lost) and the follow camera. */
(function (RTP) {
  'use strict';
  var C = RTP.CONFIG;
  var UI = RTP.UI;
  var A = RTP.Audio;
  var T = null;

  var scene, camera, renderer, clock, sun;
  var player, world, rewards = null;
  var shieldMesh = null, magnetRing = null, lastSerial = 0;
  var skyU = null, levelIndex = 0, unlocked = 0;
  var showcase = { x: 0, y: 1.2, z: -3.2 };
  var fill = null;
  var state = {
    mode: 'ready', distance: 0, best: 0, dashReady: true,
    coinsRun: 0, bank: 0, hearts: 0,
    powers: { magnet: 0, shield: 0, speed: 0, multiplier: 0 }
  };

  // local progress: only what the player did in the game
  var stats = { runs: 0, coins: 0, hearts: 0, wins: 0, best: 0 };
  var owned = {};
  var SHOP = [
    { id: 'shield', name: 'بداية بدرع', desc: 'تبدأ كل جري وفيه درع بيحميك من خبطة واحدة', price: 300 },
    { id: 'magnet', name: 'مغناطيس أطول', desc: 'المغناطيس بيفضل شغال ٣ ثواني زيادة', price: 250 },
    { id: 'dash', name: 'انطلاقة أسرع', desc: 'الانطلاقة بترجع أسرع بـ ٣٠٪', price: 200 }
  ];
  var ACH = [
    { id: 'run500', name: '٥٠٠ متر', desc: 'اجري ٥٠٠ متر في جري واحد', goal: 500 },
    { id: 'run1000', name: 'كيلومتر', desc: 'اجري ١٠٠٠ متر في جري واحد', goal: 1000 },
    { id: 'coins50', name: '٥٠ عملة', desc: 'اجمع ٥٠ عملة', goal: 50 },
    { id: 'hearts5', name: '٥ أذكار', desc: 'التقط ٥ قلوب ذكر', goal: 5 },
    { id: 'wins1', name: 'أول مسجد', desc: 'اوصل المسجد مرة', goal: 1 },
    { id: 'level3', name: 'تالت حارة', desc: 'افتح المستوى التالت', goal: 2 }
  ];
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
    if (A) { A.init(); UI.syncAudio(); }
    loadProgress();
    try { state.best = parseInt(localStorage.getItem('rtp-best'), 10) || 0; } catch (e) { state.best = 0; }
    try { state.bank = parseInt(localStorage.getItem('rtp-coins'), 10) || 0; } catch (e) { state.bank = 0; }
    try { unlocked = parseInt(localStorage.getItem('rtp-unlocked'), 10) || 0; } catch (e) { unlocked = 0; }
    UI.setBest(state.best);
    UI.setScore(0);
    UI.setHearts(0);
    UI.onSettingsToggle = settingsFreeze;

    wireButtons();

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

  /* ---------------- progress, shop, achievements ---------------- */
  function loadProgress() {
    try {
      var s = JSON.parse(localStorage.getItem('rtp-stats') || '{}');
      for (var k in stats) if (typeof s[k] === 'number') stats[k] = s[k];
    } catch (e) {}
    try {
      var o = JSON.parse(localStorage.getItem('rtp-owned') || '[]');
      for (var i = 0; i < o.length; i++) owned[o[i]] = true;
    } catch (e2) {}
  }

  function saveProgress() {
    try { localStorage.setItem('rtp-stats', JSON.stringify(stats)); } catch (e) {}
    try { localStorage.setItem('rtp-coins', String(state.bank)); } catch (e2) {}
  }

  function saveOwned() {
    var list = [];
    for (var k in owned) if (owned[k]) list.push(k);
    try { localStorage.setItem('rtp-owned', JSON.stringify(list)); } catch (e) {}
  }

  function wireButtons() {
    var pb = document.getElementById('pauseBtn');
    if (pb) pb.addEventListener('click', function () { pauseGame(); });
    var rb = document.getElementById('resumeBtn');
    if (rb) rb.addEventListener('click', function () { resumeGame(); });
    var pr = document.getElementById('pauseRestartBtn');
    if (pr) pr.addEventListener('click', function () { UI.showPause(false); start(); });
    var ps = document.getElementById('pauseSettingsBtn');
    if (ps) ps.addEventListener('click', function () { UI.toggleSettings(true); });
    var pm = document.getElementById('pauseMenuBtn');
    if (pm) pm.addEventListener('click', function () { backToMenu(); });
    var sb = document.getElementById('shopBtn');
    if (sb) sb.addEventListener('click', function () { openShop(); });
    var cs = document.getElementById('closeShop');
    if (cs) cs.addEventListener('click', function () { UI.showShop(false); UI.showReady(); });
    var ab = document.getElementById('achBtn');
    if (ab) ab.addEventListener('click', function () { openAch(); });
    var ca = document.getElementById('closeAch');
    if (ca) ca.addEventListener('click', function () { UI.showAch(false); UI.showReady(); });
    // audio only starts after a real gesture
    window.addEventListener('pointerdown', function () { if (A) A.unlock(); }, { once: true });
    window.addEventListener('keydown', function () { if (A) A.unlock(); }, { once: true });
  }

  // opening the settings mid-run freezes the game; closing them resumes it
  var settingsPaused = false;
  function settingsFreeze(on) {
    if (on) {
      if (state.mode === 'running') { state.mode = 'paused'; settingsPaused = true; UI.pauseState(false); }
    } else if (settingsPaused) {
      settingsPaused = false;
      if (state.mode === 'paused') { state.mode = 'running'; UI.pauseState(true); }
    }
  }

  function pauseGame() {
    if (state.mode !== 'running') return;
    state.mode = 'paused';
    UI.showPause(true);
    UI.pauseState(false);
    if (A) A.ui();
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    UI.showPause(false);
    state.mode = 'running';
    UI.pauseState(true);
    if (A) A.ui();
  }

  function backToMenu() {
    UI.showPause(false);
    if (world) world.reset();
    if (rewards) rewards.reset();
    state.mode = 'ready';
    state.distance = 0;
    state.hearts = 0;
    UI.setHearts(0);
    UI.setScore(0);
    UI.setPower(null, 0);
    player.reset();
    saveProgress();
    UI.showReady();
  }

  function openShop() {
    UI.hideCards();
    UI.buildShop(SHOP.map(function (it) {
      return { id: it.id, name: it.name, desc: it.desc, price: it.price, owned: !!owned[it.id] };
    }), state.bank, buyItem);
    UI.showShop(true);
    if (A) A.ui();
  }

  function buyItem(id) {
    var it = null;
    for (var i = 0; i < SHOP.length; i++) if (SHOP[i].id === id) it = SHOP[i];
    if (!it || owned[id] || state.bank < it.price) { if (A) A.ui(); return false; }
    state.bank -= it.price;
    owned[id] = true;
    saveOwned();
    saveProgress();
    if (A) A.power();
    openShop();
    return true;
  }

  function achRows() {
    var rows = [];
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i], val = 0, done = false;
      if (a.id === 'run500' || a.id === 'run1000') { val = stats.best; done = stats.best >= a.goal; }
      else if (a.id === 'coins50') { val = stats.coins; done = stats.coins >= a.goal; }
      else if (a.id === 'hearts5') { val = stats.hearts; done = stats.hearts >= a.goal; }
      else if (a.id === 'wins1') { val = stats.wins; done = stats.wins >= a.goal; }
      else if (a.id === 'level3') { val = unlocked; done = unlocked >= a.goal; }
      rows.push({ name: a.name, desc: a.desc, done: done, prog: done ? 'تم' : Math.min(val, a.goal) + '/' + a.goal });
    }
    return rows;
  }

  function openAch() {
    UI.hideCards();
    UI.buildAch(achRows());
    UI.showAch(true);
    if (A) A.ui();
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

  function moveLeft() { if (state.mode !== 'running' || !guard()) return; player.changeLane(-1); if (A) A.noise(0.09, 0.05, 1200, 700, 1.2); }
  function moveRight() { if (state.mode !== 'running' || !guard()) return; player.changeLane(1); if (A) A.noise(0.09, 0.05, 1200, 700, 1.2); }
  function doJump() { if (state.mode !== 'running' || !guard()) return; player.jump(); if (A) A.jump(); }
  function doSlide() { if (state.mode !== 'running' || !guard()) return; player.slide(); if (A) A.slide(); }
  function doDash() {
    if (state.mode !== 'running') return;
    if (player.dash()) { shake = Math.max(shake, 0.25); if (owned.dash) player.dashCd = C.dashCooldown * 0.7; if (A) A.dash(); }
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
        case 'Escape': case 'p': case 'P':
          if (state.mode === 'running') pauseGame();
          else if (state.mode === 'paused') resumeGame();
          break;
        case 'Enter': if (state.mode !== 'running' && state.mode !== 'paused') start(); break;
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
    stats.wins += 1;
    stats.best = Math.max(stats.best, Math.floor(world.distance));
    saveProgress();
    if (A) A.win();
    UI.pauseState(false);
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
      stats.coins += add;
      UI.setCoins(state.coinsRun);
      if (A) A.coin();
    } else if (e.type === 'heart') {
      state.hearts += 1;
      stats.hearts += 1;
      UI.setHearts(state.hearts);
      if (A) A.voice();          // the user's own istighfar recording
      burst(player.x, 1.1);
    } else if (e.type === 'power') {
      var extra = (e.key === 'magnet' && owned.magnet) ? 3 : 0;
      state.powers[e.key] = e.dur + extra;
      UI.setPower(e.label, 1);
      if (A) A.power();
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
    if (A) A.unlock();
    if (fill) fill.intensity = 0;
    state.mode = 'running';
    state.distance = 0;
    state.coinsRun = 0;
    state.hearts = 0;
    stats.runs += 1;
    for (var k in state.powers) state.powers[k] = 0;
    if (owned.shield) state.powers.shield = RTP.POWERS.shield.dur;
    player.dashCd = 0;
    UI.setHearts(0);
    lastSerial = 0;
    player.reset();
    world.reset();
    if (rewards) rewards.reset();
    UI.hideCards();
    UI.setScore(0);
    UI.setCoins(0);
    UI.setPower(null, 0);
    UI.setSpeedLines(false);
    UI.pauseState(true);
    saveProgress();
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
    if (A) A.hit();
    if (player.stumble) player.stumble();
    burst(player.x, 1.0);
    var best = Math.max(state.best, Math.floor(world.distance));
    if (best > state.best) {
      state.best = best;
      try { localStorage.setItem('rtp-best', String(best)); } catch (e) {}
    }
    UI.setBest(state.best);
    stats.best = Math.max(stats.best, best);
    saveProgress();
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
  var fpsAcc = 0, fpsFrames = 0, stepAcc = 0;

  function frame() {
    requestAnimationFrame(frame);
    var dt = Math.min(clock.getDelta(), 0.05);

    if (!world) { renderer.render(scene, camera); return; }

    if (state.mode === 'paused') { renderer.render(scene, camera); return; }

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

      // footsteps: quiet, paced by how fast the runner is going
      stepAcc += dt * Math.max(0.7, player.speed / (C.startSpeed || 11));
      if (stepAcc > 0.34) { stepAcc = 0; if (A && player.onGround && !player.sliding) A.step(); }

      if (rewards) {
        if (world.lastSpawn && world.lastSpawn.serial !== lastSerial && !(world.level && world.level.noCoins)) {
          lastSerial = world.lastSpawn.serial;
          rewards.spawnLine(world.lastSpawn.free, C.spawnStartZ, 5);
          if (lastSerial % 4 === 0) rewards.spawnPower(world.lastSpawn.free, C.spawnStartZ - 14);
          if (lastSerial % 3 === 0 && rewards.spawnHeart) rewards.spawnHeart((world.lastSpawn.free + 1) % 3, C.spawnStartZ - 26);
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
    givePower: function (k) { state.powers[k] = RTP.POWERS[k].dur; return state.powers[k]; },
    pause: function () { pauseGame(); return state.mode; },
    resume: function () { resumeGame(); return state.mode; },
    hearts: function () { return state.hearts; },
    audio: function () { return A ? A.state() : null; },
    shop: function () { return SHOP.map(function (it) { return { id: it.id, price: it.price, owned: !!owned[it.id] }; }); },
    buy: function (id) { return buyItem(id); },
    setBank: function (n) { state.bank = n; saveProgress(); return state.bank; },
    achievements: function () { return achRows(); },
    stats: function () { return stats; },
    heartInfo: function () { return rewards ? rewards.hearts.map(function (h) { return { a: h.active, x: +h.x.toFixed(2), z: +h.z.toFixed(1) }; }) : []; },
    spawnHeart: function (lane) { return rewards ? rewards.spawnHeart(lane === undefined ? player.lane : lane, -9) : null; }
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(init, 0);
  else window.addEventListener('DOMContentLoaded', init);
})(window.RTP);
