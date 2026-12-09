/* RUN TO PRAY — ui.js
   HUD, every card (ready / lose / win / pause / levels / characters / shop /
   achievements), the settings panel and the on-screen dash button. */
(function (RTP) {
  'use strict';

  var el = {};

  function $(id) { return document.getElementById(id); }

  var UI = {
    init: function () {
      el = {
        score: $('score'), best: $('best'), fps: $('fps'), hearts: $('hearts'),
        ready: $('readyCard'), lose: $('loseCard'), pause: $('pauseCard'),
        loseTitle: $('loseTitle'), loseText: $('loseText'),
        start: $('startBtn'), retry: $('retryBtn'),
        speedlines: $('speedlines'), flash: $('flash'),
        dash: $('dashBtn'), settings: $('settingsBtn'), pauseBtn: $('pauseBtn'),
        panel: $('settingsPanel'), sens: $('sensRange'), sensVal: $('sensVal'),
        closeSettings: $('closeSettings'),
        sfxRange: $('sfxRange'), sfxVal: $('sfxVal'),
        musicRange: $('musicRange'), musicVal: $('musicVal'), musicToggle: $('musicToggle'),
        coins: $('coins'), powerChip: $('powerChip'), powerName: $('powerName'), powerBar: $('powerBar'),
        levels: $('levelCard'), levelList: $('levelList'), levelsBtn: $('levelsBtn'), closeLevels: $('closeLevels'),
        win: $('winCard'), winTitle: $('winTitle'), winText: $('winText'),
        nextBtn: $('nextBtn'), againBtn: $('againBtn'),
        chars: $('charCard'), charList: $('charList'), charsBtn: $('charsBtn'), closeChars: $('closeChars'),
        shop: $('shopCard'), shopList: $('shopList'), shopBtn: $('shopBtn'), closeShop: $('closeShop'),
        ach: $('achCard'), achList: $('achList'), achBtn: $('achBtn'), closeAch: $('closeAch'),
        resumeBtn: $('resumeBtn'), pauseRestart: $('pauseRestartBtn'),
        pauseSettings: $('pauseSettingsBtn'), pauseMenu: $('pauseMenuBtn')
      };
      var saved = 34;
      try { saved = parseInt(localStorage.getItem('rtp-sensitivity'), 10) || 34; } catch (e) {}
      if (el.sens) el.sens.value = saved;
      if (el.sensVal) el.sensVal.textContent = saved;
      this.sensitivity = saved;
      if (el.sens) {
        el.sens.addEventListener('input', function () {
          UI.sensitivity = parseInt(el.sens.value, 10);
          el.sensVal.textContent = UI.sensitivity;
          try { localStorage.setItem('rtp-sensitivity', String(UI.sensitivity)); } catch (e) {}
        });
      }
      this.bindAudio();
      if (el.settings) el.settings.addEventListener('click', function () { UI.toggleSettings(true); });
      if (el.closeSettings) el.closeSettings.addEventListener('click', function () { UI.toggleSettings(false); });
    },

    /* ---------------- audio controls ---------------- */
    bindAudio: function () {
      var A = RTP.Audio;
      if (!A) return;
      if (el.sfxRange) {
        el.sfxRange.value = Math.round(A.sfxVol * 100);
        el.sfxVal.textContent = el.sfxRange.value;
        el.sfxRange.addEventListener('input', function () {
          A.setSfx(parseInt(el.sfxRange.value, 10) / 100);
          el.sfxVal.textContent = el.sfxRange.value;
        });
        el.sfxRange.addEventListener('change', function () { A.ui(); });
      }
      if (el.musicRange) {
        el.musicRange.value = Math.round(A.musicVol * 100);
        el.musicVal.textContent = el.musicRange.value;
        el.musicRange.addEventListener('input', function () {
          A.setMusicVol(parseInt(el.musicRange.value, 10) / 100);
          el.musicVal.textContent = el.musicRange.value;
        });
      }
      if (el.musicToggle) {
        el.musicToggle.checked = !!A.musicOn;
        el.musicToggle.addEventListener('change', function () {
          A.setMusicOn(el.musicToggle.checked);
        });
      }
    },

    syncAudio: function () {
      var A = RTP.Audio;
      if (!A) return;
      if (el.sfxRange) { el.sfxRange.value = Math.round(A.sfxVol * 100); el.sfxVal.textContent = el.sfxRange.value; }
      if (el.musicRange) { el.musicRange.value = Math.round(A.musicVol * 100); el.musicVal.textContent = el.musicRange.value; }
      if (el.musicToggle) el.musicToggle.checked = !!A.musicOn;
    },

    toggleSettings: function (on) {
      if (!el.panel) return;
      el.panel.classList.toggle('show', !!on);
      if (this.onSettingsToggle) this.onSettingsToggle(!!on);
    },

    /* ---------------- HUD ---------------- */
    setScore: function (m) { if (el.score) el.score.textContent = String(Math.floor(m)); },
    setBest: function (m) { if (el.best) el.best.textContent = String(Math.floor(m)); },
    setFps: function (v) { if (el.fps) el.fps.textContent = String(v); },
    setCoins: function (n) { if (el.coins) el.coins.textContent = String(n); },
    setHearts: function (n) { if (el.hearts) el.hearts.textContent = String(n); },

    setPower: function (label, frac) {
      if (!el.powerChip) return;
      if (!label) { el.powerChip.classList.remove('show'); return; }
      el.powerChip.classList.add('show');
      if (el.powerName) el.powerName.textContent = label;
      if (el.powerBar) el.powerBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, frac)).toFixed(3) + ')';
    },

    setSpeedLines: function (on) { if (el.speedlines) el.speedlines.style.opacity = on ? '0.5' : '0'; },

    flash: function () {
      if (!el.flash) return;
      el.flash.classList.remove('on');
      void el.flash.offsetWidth;
      el.flash.classList.add('on');
    },

    /* ---------------- cards ---------------- */
    showReady: function () {
      this.hideCards();
      if (el.ready) el.ready.classList.add('show');
      this.pauseState(false);
    },
    hideCards: function () {
      ['ready', 'lose', 'win', 'levels', 'chars', 'pause', 'shop', 'ach'].forEach(function (k) {
        if (el[k]) el[k].classList.remove('show');
      });
    },
    showLevels: function (on) { if (el.levels) el.levels.classList.toggle('show', !!on); },
    showChars: function (on) { if (el.chars) el.chars.classList.toggle('show', !!on); },
    showShop: function (on) { if (el.shop) el.shop.classList.toggle('show', !!on); },
    showAch: function (on) { if (el.ach) el.ach.classList.toggle('show', !!on); },
    showPause: function (on) { if (el.pause) el.pause.classList.toggle('show', !!on); },
    pauseState: function (running) { if (el.pauseBtn) el.pauseBtn.classList.toggle('hidden', !running); },

    showVictory: function (title, text, art) {
      if (el.winTitle) el.winTitle.textContent = title;
      if (el.winText) el.winText.textContent = text;
      if (el.win && art) el.win.style.backgroundImage = "url('" + art + "')";
      if (el.win) el.win.classList.add('show');
      this.pauseState(false);
    },

    showLose: function (title, text) {
      if (el.loseTitle) el.loseTitle.textContent = title || 'خبطت';
      if (el.loseText) el.loseText.textContent = text || 'جرّب تاني.';
      if (el.lose) el.lose.classList.add('show');
      this.pauseState(false);
    },

    readyState: function (on) {
      if (el.start) { el.start.disabled = !on; el.start.textContent = on ? 'ابدأ الجري' : 'بنجهز الحارة…'; }
    },

    dashState: function (ready) { if (el.dash) el.dash.classList.toggle('cooling', !ready); },

    /* ---------------- lists ---------------- */
    buildChars: function (list, current, onPick) {
      if (!el.charList) return;
      el.charList.innerHTML = '';
      list.forEach(function (c) {
        var b = document.createElement('button');
        b.className = 'lvBtn artChar' + (c.key === current ? ' picked' : '');
        b.style.backgroundImage = "url('art/" + c.key + ".jpg')";
        b.innerHTML = '<i class="lvScrim"></i><b>' + (c.key === current ? '✓' : '•') + '</b>' +
          '<span>' + c.name + '<i class="cnote">' + c.note + '</i></span>';
        b.addEventListener('click', function () { onPick(c.key); });
        el.charList.appendChild(b);
      });
    },

    buildLevels: function (levels, unlocked, onPick) {
      if (!el.levelList) return;
      el.levelList.innerHTML = '';
      levels.forEach(function (lv, i) {
        var b = document.createElement('button');
        b.className = 'lvBtn artLv' + (i > unlocked ? ' locked' : '');
        b.style.backgroundImage = "url('art/level" + (i + 1) + ".jpg')";
        b.innerHTML = '<i class="lvScrim"></i><b>' + (i + 1) + '</b>' +
          '<span>' + lv.name + '<i class="cnote">' + (lv.sub || '') + '</i></span>' +
          (i > unlocked ? '<i class="lock">🔒</i>' : '');
        if (i > unlocked) b.disabled = true;
        else b.addEventListener('click', function () { onPick(i); });
        el.levelList.appendChild(b);
      });
    },

    buildShop: function (items, bank, onBuy) {
      if (!el.shopList) return;
      el.shopList.innerHTML = '';
      var head = document.createElement('div');
      head.className = 'shopBank';
      head.innerHTML = 'معاك <b>' + bank + '</b> عملة';
      el.shopList.appendChild(head);
      items.forEach(function (it) {
        var row = document.createElement('div');
        row.className = 'row' + (it.owned ? ' owned' : '');
        var buy = it.owned
          ? '<i class="tag">معاك</i>'
          : '<button class="buy" data-id="' + it.id + '">' + it.price + '</button>';
        row.innerHTML = '<div class="rowTxt"><b>' + it.name + '</b><i class="cnote">' + it.desc + '</i></div>' + buy;
        var btn = row.querySelector('button.buy');
        if (btn) {
          if (bank < it.price) { btn.disabled = true; btn.classList.add('poor'); }
          btn.addEventListener('click', function () { onBuy(it.id); });
        }
        el.shopList.appendChild(row);
      });
    },

    buildAch: function (items) {
      if (!el.achList) return;
      el.achList.innerHTML = '';
      items.forEach(function (it) {
        var row = document.createElement('div');
        row.className = 'row ach' + (it.done ? ' done' : '');
        row.innerHTML = '<div class="rowTxt"><b>' + (it.done ? '✓ ' : '🔒 ') + it.name +
          '</b><i class="cnote">' + it.desc + '</i></div>' +
          '<i class="tag">' + it.prog + '</i>';
        el.achList.appendChild(row);
      });
    }
  };

  RTP.UI = UI;
})(window.RTP);
