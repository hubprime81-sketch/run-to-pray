/* RUN TO PRAY — audio.js
   Every sound is generated with the Web Audio API, so there are no audio files
   to download and nothing licensed. The one recorded voice is the user's own
   istighfar recording (snd/istighfar.mp3) that plays on a dhikr heart pickup,
   and it is mixed louder than the effects on purpose.
   Volume sliders + a music on/off switch are stored locally. */
(function (RTP) {
  'use strict';

  var ctx = null, master = null, sfxBus = null, musicBus = null;
  var musicNodes = null, musicTimer = 0;
  var voiceEl = null, voiceReady = false;
  var stepFlip = 0;

  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }

  var A = {
    // 0..1 settings, restored from localStorage by init()
    sfxVol: 0.7,
    musicVol: 0.3,
    musicOn: true,
    ready: false,

    init: function () {
      try {
        this.sfxVol = Math.min(1, Math.max(0, num(localStorage.getItem('rtp-vol-sfx'), 70) / 100));
        this.musicVol = Math.min(1, Math.max(0, num(localStorage.getItem('rtp-vol-music'), 30) / 100));
        this.musicOn = localStorage.getItem('rtp-music') !== '0';
      } catch (e) {}
      this.ready = true;
    },

    // browsers only allow audio after a real gesture
    unlock: function () {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { ctx = null; return null; }
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxVol;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = this.musicOn ? this.musicVol : 0;
      musicBus.connect(master);
      if (this.musicOn) this.startMusic();
      return ctx;
    },

    setSfx: function (v) {
      this.sfxVol = Math.min(1, Math.max(0, v));
      if (sfxBus) sfxBus.gain.value = this.sfxVol;
      try { localStorage.setItem('rtp-vol-sfx', String(Math.round(this.sfxVol * 100))); } catch (e) {}
    },

    setMusicVol: function (v) {
      this.musicVol = Math.min(1, Math.max(0, v));
      if (musicBus) musicBus.gain.value = this.musicOn ? this.musicVol : 0;
      try { localStorage.setItem('rtp-vol-music', String(Math.round(this.musicVol * 100))); } catch (e) {}
    },

    setMusicOn: function (on) {
      this.musicOn = !!on;
      if (musicBus) musicBus.gain.value = this.musicOn ? this.musicVol : 0;
      if (this.musicOn) this.startMusic(); else this.stopMusic();
      try { localStorage.setItem('rtp-music', this.musicOn ? '1' : '0'); } catch (e) {}
    },

    /* ---------- generated effects ---------- */
    tone: function (freq, dur, type, gain, glideTo, bus) {
      if (!ctx) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, glideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.2), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(bus || sfxBus || master);
      o.start(t); o.stop(t + dur + 0.02);
    },

    noise: function (dur, gain, freqFrom, freqTo, q) {
      if (!ctx) return;
      var t = ctx.currentTime;
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = q || 1.1;
      bp.frequency.setValueAtTime(freqFrom || 900, t);
      if (freqTo) bp.frequency.exponentialRampToValueAtTime(Math.max(80, freqTo), t + dur);
      var g = ctx.createGain();
      g.gain.value = gain || 0.18;
      src.connect(bp); bp.connect(g); g.connect(sfxBus || master);
      src.start(t);
    },

    step: function () {
      if (!ctx) return;
      stepFlip = 1 - stepFlip;
      this.noise(0.075, 0.085, stepFlip ? 1500 : 1200, 520, 0.9);
    },
    jump: function () { this.tone(300, 0.16, 'sine', 0.16, 620); },
    land: function () { this.tone(150, 0.1, 'sine', 0.13, 90); this.noise(0.08, 0.07, 700, 300, 1); },
    slide: function () { this.noise(0.32, 0.14, 1400, 320, 0.7); },
    dash: function () { this.tone(220, 0.22, 'sawtooth', 0.1, 700); },
    coin: function () { this.tone(980, 0.07, 'triangle', 0.13); this.tone(1460, 0.1, 'triangle', 0.1); },
    power: function () { this.tone(520, 0.1, 'triangle', 0.13); this.tone(700, 0.1, 'triangle', 0.12); this.tone(1040, 0.16, 'triangle', 0.11); },
    hit: function () { this.tone(180, 0.3, 'sawtooth', 0.2, 60); this.noise(0.22, 0.16, 500, 140, 0.8); },
    ui: function () { this.tone(660, 0.06, 'sine', 0.09); },
    win: function () { this.tone(523, 0.16, 'sine', 0.13); this.tone(659, 0.16, 'sine', 0.12); this.tone(784, 0.22, 'sine', 0.12); this.tone(1046, 0.3, 'sine', 0.1); },

    /* the recorded istighfar: deliberately the loudest thing in the mix */
    voice: function () {
      if (!voiceEl) {
        voiceEl = new Audio('snd/istighfar.mp3');
        voiceEl.preload = 'auto';
        voiceEl.addEventListener('canplaythrough', function () { voiceReady = true; });
      }
      try {
        voiceEl.pause();
        voiceEl.currentTime = 0;
        voiceEl.volume = Math.min(1, 0.55 + this.sfxVol * 0.45);
        var p = voiceEl.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    },

    /* ---------- soft generated music ---------- */
    startMusic: function () {
      if (!ctx || musicNodes) return;
      var t = ctx.currentTime;
      var pad = ctx.createGain();
      pad.gain.value = 0.0001;
      pad.gain.linearRampToValueAtTime(0.5, t + 2.5);
      var filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 900;
      pad.connect(filt); filt.connect(musicBus);

      var freqs = [196, 246.94, 293.66, 392];  // G minor-ish, calm
      var oscs = [];
      for (var i = 0; i < freqs.length; i++) {
        var o = ctx.createOscillator();
        o.type = i % 2 ? 'sine' : 'triangle';
        o.frequency.value = freqs[i];
        o.detune.value = (i - 1.5) * 4;
        var g = ctx.createGain();
        g.gain.value = i === 3 ? 0.05 : 0.12;
        o.connect(g); g.connect(pad);
        o.start(t);
        oscs.push(o);
      }
      var lfo = ctx.createOscillator();
      var lfoG = ctx.createGain();
      lfo.frequency.value = 0.07;
      lfoG.gain.value = 0.12;
      lfo.connect(lfoG); lfoG.connect(pad.gain);
      lfo.start(t);
      musicNodes = { pad: pad, oscs: oscs, lfo: lfo };

      // a sparse pluck every few seconds keeps it from sounding like a drone
      var self = this;
      musicTimer = setInterval(function () {
        if (!ctx || !self.musicOn) return;
        var scale = [523.25, 587.33, 698.46, 783.99, 880];
        var f = scale[Math.floor(Math.random() * scale.length)];
        self.tone(f, 0.9, 'sine', 0.05, null, musicBus);
      }, 4200);
    },

    stopMusic: function () {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
      if (!musicNodes) return;
      try {
        musicNodes.pad.gain.cancelScheduledValues(ctx.currentTime);
        musicNodes.pad.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
        var oscs = musicNodes.oscs, lfo = musicNodes.lfo;
        setTimeout(function () {
          oscs.forEach(function (o) { try { o.stop(); } catch (e) {} });
          try { lfo.stop(); } catch (e) {}
        }, 1200);
      } catch (e) {}
      musicNodes = null;
    },

    state: function () {
      return { ctx: !!ctx, sfx: this.sfxVol, music: this.musicVol, musicOn: this.musicOn, voiceReady: voiceReady };
    }
  };

  RTP.Audio = A;
})(window.RTP);
