/* ============================================================
 *  fx.js : 战斗打击感 / 飘字 / 突破特效 / 音效
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util;
  const F = (G.fx = {});

  F.hitEnemy = function (dmg, crit, skillName) {
    const el = U.$('#mobImg');
    if (el) {
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
      if (dmg > 0) U.floatAt(el, '-' + U.fmt(dmg), crit ? 'crit' : 'dmg', 0, 0);
      if (skillName) U.floatAt(el, skillName, 'skill', 0, -50);
    }
    if (crit) { flash('#hitFlash'); F.sndCrit(); }
    else if (dmg > 0) F.sndHit();
  };

  F.hitPlayer = function (dmg, crit) {
    const el = U.$('#heroAvatarImg') || U.$('.hero-avatar');
    if (el && dmg > 0) U.floatAt(el, '-' + U.fmt(dmg), 'taken', 0, 10);
    const bar = U.$('#barHp');
    if (bar) {
      bar.classList.remove('pulse');
      void bar.offsetWidth;
      bar.classList.add('pulse');
    }
  };

  F.kill = function (stone) {
    const el = U.$('#mobImg');
    if (el) {
      el.classList.add('die');
      setTimeout(() => el.classList.remove('die'), 400);
      if (stone) U.floatAt(el, '灵石+' + stone, 'gold', 0, -30);
    }
  };

  F.breakthrough = function () {
    flash('#breakFlash', 900);
    const el = U.$('#app');
    if (el) {
      el.classList.remove('bt-flash');
      void el.offsetWidth;
      el.classList.add('bt-flash');
    }
  };

  function flash(sel, dur) {
    const el = U.$(sel);
    if (!el) return;
    el.style.opacity = '1';
    setTimeout(() => { el.style.opacity = '0'; }, dur || 220);
  }
  F.flash = flash;

  /* ---------- 简易音效（WebAudio，可关闭） ----------
     开关持久化在 state.flags.sound（见 main.js change 事件与 enterGame/afterLoad） */
  let actx = null;
  F.sound = false;
  F.beep = function (freq, dur, type, vol) {
    if (!F.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq || 440;
      g.gain.value = (vol === undefined ? 0.06 : vol);
      o.connect(g); g.connect(actx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (dur || 0.12));
      o.stop(actx.currentTime + (dur || 0.12));
    } catch (e) { }
  };
  F.sndHit = () => F.beep(220, 0.06, 'square', 0.03);
  F.sndCrit = () => F.beep(880, 0.1, 'triangle', 0.05);
  F.sndUp = () => { F.beep(523, 0.12, 'sine', 0.05); setTimeout(() => F.beep(784, 0.18, 'sine', 0.05), 110); };
})();
