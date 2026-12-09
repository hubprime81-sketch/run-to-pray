/* RUN TO PRAY — ui.js
   HUD, cards, settings (swipe sensitivity) and the on-screen dash button. */
(function (RTP) {
  'use strict';

  var el = {};
  var hintTimer = 0;

  function $(id) { return document.getElementById(id); }

  var UI = {
    init: function () {
      el = {
        score: $('score'), best: $('best'), fps: $('fps'),
        ready: $('readyCard'), lose: $('loseCard'),
        loseTitle: $('loseTitle'), loseText: $('loseText'),
        start: $('startBtn'), retry: $('retryBtn'),
        speedlines: $('speedlines'), flash: $('flash'),
        dash: $('dashBtn'), settings: $('settingsBtn'),
        panel: $('settingsPanel'), sens: $('sensRange'), sensVal: $('sensVal'),
        closeSettings: $('closeSettings'),
        coins: $('coins'), powerChip: $('powerChip'), powerName: $('powerName'), powerBar: $('powerBar'),
        levels: $('levelCard'), levelList: $('levelList'), levelsBtn: $('levelsBtn'), closeLevels: $('closeLevels'),
        win: $('winCard'), winTitle: $('winTitle'), winText: $('winText'),
        nextBtn: $('nextBtn'), againBtn: $('againBtn'),
        chars: $('charCard'), charList: $('charList'), charsBtn: $('charsBtn'), closeChars: $('closeChars')
      };
      var saved = 34;
      try { saved = parseInt(localStorage.getItem('rtp-sensitivity'), 10) || 34; } catch (e) {}
      if (el.sens) { el.sens.value = saved; }
      if (el.sensVal) el.sensVal.textContent = saved;
      this.sensitivity = saved;
      if (el.sens) {
        el.sens.addEventListener('input', function () {
          UI.sensitivity = parseInt(el.sens.value, 10);
          el.sensVal.textContent = UI.sensitivity;
          try { localStorage.setItem('rtp-sensitivity', String(UI.sensitivity)); } catch (e) {}
        });
      }
      if (el.settings) el.settings.addEventListener('click', function () { UI.toggleSettings(true); });
      if (el.closeSettings) el.closeSettings.addEventListener('click', function () { UI.toggleSettings(false); });
    },

    toggleSettings: function (on) {
      if (!el.panel) return;
      el.panel.classList.toggle('show', !!on);
    },

    setScore: function (m) { if (el.score) el.score.textContent = String(Math.floor(m)); },
    setBest: function (m) { if (el.best) el.best.textContent = String(Math.floor(m)); },
    setFps: function (v) { if (el.fps) el.fps.textContent = String(v); },

    setCoins: function (n) { if (el.coins) el.coins.textContent = String(n); },

    setPower: function (label, frac) {
      if (!el.powerChip) return;
      if (!label) { el.powerChip.classList.remove('show'); return; }
      el.powerChip.classList.add('show');
      if (el.powerName) el.powerName.textContent = label;
      if (el.powerBar) el.powerBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, frac)).toFixed(3) + ')';
    },

    setSpeedLines: function (on) {
      if (el.speedlines) el.speedlines.style.opacity = on ? '0.5' : '0';
    },

    flash: function () {
      if (!el.flash) return;
      el.flash.classList.remove('on');
      void el.flash.offsetWidth;
      el.flash.classList.add('on');
    },

    showReady: function () {
      if (el.ready) el.ready.classList.add('show');
      if (el.lose) el.lose.classList.remove('show');
      if (el.win) el.win.classList.remove('show');
    },
    hideCards: function () {
      if (el.ready) el.ready.classList.remove('show');
      if (el.lose) el.lose.classList.remove('show');
      if (el.win) el.win.classList.remove('show');
      if (el.levels) el.levels.classList.remove('show');
      if (el.chars) el.chars.classList.remove('show');
    },

    showLevels: function (on) { if (el.levels) el.levels.classList.toggle('show', !!on); },
    showChars: function (on) { if (el.chars) el.chars.classList.toggle('show', !!on); },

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

    showVictory: function (title, text, art) {
      if (el.winTitle) el.winTitle.textContent = title;
      if (el.winText) el.winText.textContent = text;
      if (el.win && art) el.win.style.backgroundImage = "url('" + art + "')";
      if (el.win) el.win.classList.add('show');
    },

    readyState: function (on) {
      if (el.start) { el.start.disabled = !on; el.start.textContent = on ? 'ابدأ الجري' : 'بنجهز الحارة…'; }
    },

    showLose: function (title, text) {
      if (el.loseTitle) el.loseTitle.textContent = title || 'خبطت';
      if (el.loseText) el.loseText.textContent = text || 'جرّب تاني.';
      if (el.lose) el.lose.classList.add('show');
    },

    dashState: function (ready) {
      if (el.dash) el.dash.classList.toggle('cooling', !ready);
    }
  };

  RTP.UI = UI;
})(window.RTP);
