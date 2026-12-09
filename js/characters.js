/* RUN TO PRAY — characters.js
   Yusuf and Maryam, built from primitives so they cost nothing to download and
   run on phones. Same joint layout as the player rig (shoulders, elbows, hips,
   knees) so one animation set drives both. Honest limit: this is a stylized
   low-poly character, not a scanned or rigged commercial model. */
(function (RTP) {
  'use strict';
  var T = null;

  function setTHREE(THREE) { T = THREE; }

  function M(color, rough, metal) {
    return new T.MeshStandardMaterial({
      color: color, roughness: rough === undefined ? 0.85 : rough,
      metalness: metal || 0
    });
  }

  function mesh(geo, mat, x, y, z) {
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    return m;
  }

  /* one face for both characters — the hijab/hair sits on top of it */
  function buildHead(skinM, opts) {
    var head = new T.Group();

    var skull = mesh(new T.SphereGeometry(0.118, 18, 14), skinM, 0, 0, 0);
    skull.scale.set(0.95, 1.12, 0.98);
    head.add(skull);

    // jaw, a touch narrower than the skull
    var jaw = mesh(new T.SphereGeometry(0.088, 14, 10), skinM, 0, -0.072, 0.012);
    jaw.scale.set(0.95, 0.85, 0.95);
    head.add(jaw);

    var earM = skinM;
    [-1, 1].forEach(function (s) {
      var ear = mesh(new T.SphereGeometry(0.026, 8, 6), earM, s * 0.108, -0.005, 0);
      ear.scale.set(0.55, 1, 0.8);
      head.add(ear);
    });

    // eyes: white + iris + lid shadow
    var white = M(0xf7f4ee, 0.5);
    var iris = M(0x2b2118, 0.35);
    [-1, 1].forEach(function (s) {
      var e = mesh(new T.SphereGeometry(0.023, 10, 8), white, s * 0.044, 0.012, 0.098);
      e.scale.set(1, 0.82, 0.6);
      head.add(e);
      var p = mesh(new T.SphereGeometry(0.0115, 8, 6), iris, s * 0.045, 0.011, 0.112);
      head.add(p);
    });

    // brows
    var browM = M(opts.browColor || 0x2a1d14, 0.7);
    [-1, 1].forEach(function (s) {
      var b = mesh(new T.BoxGeometry(0.042, 0.009, 0.012), browM, s * 0.045, 0.055, 0.104);
      b.rotation.z = s * 0.12;
      head.add(b);
    });

    // nose
    var nose = mesh(new T.ConeGeometry(0.019, 0.05, 8), skinM, 0, -0.012, 0.116);
    nose.rotation.x = Math.PI * 0.52;
    head.add(nose);

    // mouth
    var mouth = mesh(new T.BoxGeometry(0.042, 0.008, 0.01), M(0x8d5a4e, 0.6), 0, -0.058, 0.108);
    head.add(mouth);

    if (opts.beard) {
      var beardM = M(opts.beardColor || 0x241a12, 0.9);
      var beard = mesh(new T.SphereGeometry(0.093, 14, 10), beardM, 0, -0.078, 0.028);
      beard.scale.set(0.98, 0.82, 0.9);
      head.add(beard);
      var moustache = mesh(new T.BoxGeometry(0.05, 0.011, 0.014), beardM, 0, -0.043, 0.108);
      head.add(moustache);
    }
    return head;
  }

  function buildYusuf() {
    var skin = M(0xd9a878, 0.72);
    var robe = M(0xd8cfbd, 0.96);
    var robeShade = M(0xd2c9b6, 0.94);
    var pants = M(0x35415c, 0.9);
    var capM = M(0xf3efe4, 0.95);
    var shoe = M(0x5b4433, 0.75);

    var root = new T.Group();
    var body = new T.Group();
    var facing = new T.Group();
    facing.rotation.y = Math.PI;
    root.add(facing);
    facing.add(body);

    // torso
    var chest = mesh(new T.CylinderGeometry(0.15, 0.175, 0.42, 14), robe, 0, 1.12, 0);
    body.add(chest);
    var shoulders = mesh(new T.SphereGeometry(0.175, 14, 10), robe, 0, 1.3, 0);
    shoulders.scale.set(1, 0.45, 0.82);
    body.add(shoulders);

    // jalabiya, mid-calf so the legs read while he runs
    var skirt = mesh(new T.CylinderGeometry(0.163, 0.232, 0.52, 16, 1, true), robe, 0, 0.78, 0);
    body.add(skirt);
    var hem = mesh(new T.TorusGeometry(0.232, 0.013, 6, 20), robeShade, 0, 0.53, 0);
    hem.rotation.x = Math.PI / 2;
    body.add(hem);

    var collar = mesh(new T.TorusGeometry(0.055, 0.014, 6, 16), robeShade, 0, 1.325, 0.015);
    collar.rotation.x = Math.PI / 2;
    body.add(collar);
    var placket = mesh(new T.BoxGeometry(0.028, 0.22, 0.01), robeShade, 0, 1.16, 0.163);
    body.add(placket);
    var belt = mesh(new T.TorusGeometry(0.178, 0.014, 6, 20), M(0x8a7350, 0.8), 0, 0.96, 0);
    belt.rotation.x = Math.PI / 2;
    body.add(belt);

    var neck = mesh(new T.CylinderGeometry(0.042, 0.05, 0.08, 10), skin, 0, 1.38, 0);
    body.add(neck);

    var head = buildHead(skin, { beard: true, browColor: 0x2a1d14 });
    head.position.set(0, 1.49, 0);
    body.add(head);

    var cap = mesh(new T.SphereGeometry(0.121, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.36), capM, 0, 1.5, 0);
    body.add(cap);
    var capRim = mesh(new T.TorusGeometry(0.107, 0.011, 6, 18), M(0xe4dccb, 0.95), 0, 1.517, 0);
    capRim.rotation.x = Math.PI / 2;
    body.add(capRim);

    function joint(parent, x, y) { var g = new T.Group(); g.position.set(x, y, 0); parent.add(g); return g; }

    function arm(sx) {
      var sh = joint(body, sx * 0.185, 1.29);
      var deltoid = mesh(new T.SphereGeometry(0.056, 10, 8), robe, 0, -0.01, 0);
      deltoid.scale.set(1, 0.9, 0.9);
      sh.add(deltoid);
      var sleeve = mesh(new T.CylinderGeometry(0.055, 0.043, 0.26, 10), robe, 0, -0.14, 0);
      sh.add(sleeve);
      var el = joint(sh, 0, -0.26);
      var fore = mesh(new T.CylinderGeometry(0.036, 0.032, 0.22, 10), skin, 0, -0.11, 0);
      el.add(fore);
      var hand = mesh(new T.SphereGeometry(0.038, 10, 8), skin, 0, -0.235, 0.004);
      hand.scale.set(0.85, 1.05, 0.7);
      el.add(hand);
      return { sh: sh, el: el };
    }

    function leg(sx) {
      var hip = joint(body, sx * 0.072, 0.86);
      var thigh = mesh(new T.CylinderGeometry(0.055, 0.048, 0.34, 10), pants, 0, -0.17, 0);
      hip.add(thigh);
      var knee = joint(hip, 0, -0.34);
      var shin = mesh(new T.CylinderGeometry(0.045, 0.038, 0.32, 10), pants, 0, -0.16, 0);
      knee.add(shin);
      var foot = mesh(new T.BoxGeometry(0.082, 0.05, 0.19), shoe, 0, -0.33, 0.032);
      knee.add(foot);
      return { hip: hip, knee: knee };
    }

    var aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);

    var shadow = new T.Mesh(new T.CircleGeometry(0.38, 18),
      new T.MeshBasicMaterial({ color: 0x2a2118, transparent: true, opacity: 0.28 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);

    return {
      root: root, body: body, shadow: shadow, head: head,
      armL: aL.sh, armR: aR.sh, elbowL: aL.el, elbowR: aR.el,
      legL: lL.hip, legR: lR.hip, kneeL: lL.knee, kneeR: lR.knee
    };
  }

  function buildMaryam() {
    var skin = M(0xdcae80, 0.72);
    var dress = M(0x2f7d78, 0.9);
    var dressShade = M(0x276b66, 0.9);
    var hijab = M(0xb8566f, 0.92);
    var hijabShade = M(0xa44a61, 0.92);
    var shoe = M(0x4a3a33, 0.8);

    var root = new T.Group();
    var body = new T.Group();
    var facing = new T.Group();
    facing.rotation.y = Math.PI;
    root.add(facing);
    facing.add(body);

    var chest = mesh(new T.CylinderGeometry(0.135, 0.165, 0.4, 14), dress, 0, 1.11, 0);
    body.add(chest);
    var shoulders = mesh(new T.SphereGeometry(0.155, 14, 10), dress, 0, 1.29, 0);
    shoulders.scale.set(1, 0.4, 0.86);
    body.add(shoulders);

    var skirt = mesh(new T.CylinderGeometry(0.152, 0.24, 0.58, 18, 1, true), dress, 0, 0.75, 0);
    body.add(skirt);
    var hem = mesh(new T.TorusGeometry(0.24, 0.014, 6, 22), dressShade, 0, 0.46, 0);
    hem.rotation.x = Math.PI / 2;
    body.add(hem);
    var waist = mesh(new T.TorusGeometry(0.172, 0.013, 6, 20), dressShade, 0, 0.94, 0);
    waist.rotation.x = Math.PI / 2;
    body.add(waist);

    var neck = mesh(new T.CylinderGeometry(0.038, 0.044, 0.07, 10), skin, 0, 1.37, 0);
    body.add(neck);

    var head = buildHead(skin, { browColor: 0x2b1f16 });
    head.position.set(0, 1.48, 0);
    body.add(head);

    // hijab: cap hugging the head, a band at the brow, and a drape that sits on
    // the shoulders without swallowing the arms
    var cap = mesh(new T.SphereGeometry(0.127, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hijab, 0, 1.487, -0.006);
    cap.scale.set(1, 1.06, 1.03);
    body.add(cap);
    var band = mesh(new T.TorusGeometry(0.116, 0.015, 8, 20), hijabShade, 0, 1.535, 0);
    band.rotation.x = Math.PI / 2;
    body.add(band);
    var drape = mesh(new T.CylinderGeometry(0.128, 0.175, 0.26, 14, 1, true), hijab, 0, 1.27, -0.028);
    body.add(drape);
    var drapeBack = mesh(new T.BoxGeometry(0.2, 0.24, 0.05), hijabShade, 0, 1.28, -0.1);
    drapeBack.rotation.x = -0.1;
    body.add(drapeBack);

    function joint(parent, x, y) { var g = new T.Group(); g.position.set(x, y, 0); parent.add(g); return g; }

    function arm(sx) {
      var sh = joint(body, sx * 0.175, 1.27);
      var deltoid = mesh(new T.SphereGeometry(0.052, 10, 8), dress, 0, -0.01, 0);
      deltoid.scale.set(1, 0.9, 0.9);
      sh.add(deltoid);
      var sleeve = mesh(new T.CylinderGeometry(0.05, 0.041, 0.26, 10), dress, 0, -0.14, 0);
      sh.add(sleeve);
      var el = joint(sh, 0, -0.26);
      var fore = mesh(new T.CylinderGeometry(0.036, 0.031, 0.22, 10), dress, 0, -0.11, 0);
      el.add(fore);
      var cuff = mesh(new T.TorusGeometry(0.033, 0.009, 6, 12), dressShade, 0, -0.213, 0);
      cuff.rotation.x = Math.PI / 2;
      el.add(cuff);
      var hand = mesh(new T.SphereGeometry(0.034, 10, 8), skin, 0, -0.233, 0.004);
      hand.scale.set(0.85, 1.05, 0.7);
      el.add(hand);
      return { sh: sh, el: el };
    }

    function leg(sx) {
      var hip = joint(body, sx * 0.068, 0.84);
      var thigh = mesh(new T.CylinderGeometry(0.05, 0.044, 0.32, 10), M(0x2a3b4a, 0.9), 0, -0.16, 0);
      hip.add(thigh);
      var knee = joint(hip, 0, -0.32);
      var shin = mesh(new T.CylinderGeometry(0.04, 0.034, 0.3, 10), M(0x2a3b4a, 0.9), 0, -0.15, 0);
      knee.add(shin);
      var foot = mesh(new T.BoxGeometry(0.078, 0.046, 0.18), shoe, 0, -0.31, 0.03);
      knee.add(foot);
      return { hip: hip, knee: knee };
    }

    var aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);

    var shadow = new T.Mesh(new T.CircleGeometry(0.38, 18),
      new T.MeshBasicMaterial({ color: 0x2a2118, transparent: true, opacity: 0.28 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);

    return {
      root: root, body: body, shadow: shadow, head: head,
      armL: aL.sh, armR: aR.sh, elbowL: aL.el, elbowR: aR.el,
      legL: lL.hip, legR: lR.hip, kneeL: lL.knee, kneeR: lR.knee
    };
  }

  var BUILDERS = { yusuf: buildYusuf, maryam: buildMaryam };

  RTP.setTHREECharacters = setTHREE;
  RTP.CHARACTERS = [
    { key: 'yusuf', name: 'يوسف', note: 'شاب بالجلباب والطاقية' },
    { key: 'maryam', name: 'مريم', note: 'بنت بالحجاب واللبس المحتشم' }
  ];
  RTP.buildCharacter = function (key) {
    var b = BUILDERS[key] || buildYusuf;
    return b();
  };
})(window.RTP);
