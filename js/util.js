/* ============================================================
 *  凡人修仙传 - 放置类修仙游戏
 *  util.js : 通用工具函数（随机数 / 数值格式化 / DOM / 日志 / 提示）
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = (G.util = {});

  /* ---------------- 随机 ---------------- */
  U.rnd = (a, b) => a + Math.random() * (b - a);
  U.rndInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  /** 按权重抽取：list = [{w:数值, ...}] */
  U.weighted = function (list) {
    let total = 0;
    for (const it of list) total += (it.w || 1);
    let r = Math.random() * total;
    for (const it of list) {
      r -= (it.w || 1);
      if (r <= 0) return it;
    }
    return list[list.length - 1];
  };

  /* ---------------- 数值格式化 ---------------- */
  const UNITS = ['', '万', '亿', '兆', '京', '垓', '秭', '穰', '沟', '涧', '正', '载', '极', '恒河沙', '阿僧祗'];
  U.fmt = function (n) {
    if (n === null || n === undefined || isNaN(n)) return '0';
    const neg = n < 0;
    n = Math.abs(Number(n));
    if (n === Infinity) return '∞';
    if (n < 1) return (neg ? '-' : '') + (n === 0 ? '0' : n.toPrecision(2));
    if (n < 10000) {
      let s = n < 10 ? n.toFixed(n % 1 === 0 ? 0 : 1) : String(Math.floor(n));
      return (neg ? '-' : '') + s;
    }
    let k = 0;
    let m = n;
    while (m >= 10000 && k < UNITS.length - 1) {
      m /= 10000;
      k++;
    }
    if (m >= 10000) return (neg ? '-' : '') + n.toExponential(2).replace('e+', 'e');
    let s = m < 100 ? m.toFixed(2) : m < 1000 ? m.toFixed(1) : String(Math.floor(m));
    if (s.endsWith('.00')) s = s.slice(0, -3);
    else if (s.endsWith('.0')) s = s.slice(0, -2);
    return (neg ? '-' : '') + s + UNITS[k];
  };
  /** 带单位的完整写法（用于战力等） */
  U.fmtPct = (n, d) => (n * 100).toFixed(d === undefined ? 1 : d) + '%';

  U.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (d > 0) return `${d}天${h}时${m}分`;
    if (h > 0) return `${h}时${m}分${s}秒`;
    if (m > 0) return `${m}分${s}秒`;
    return `${s}秒`;
  };
  U.fmtClock = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (x) => String(x).padStart(2, '0');
    return h > 0 ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
  };

  /* ---------------- DOM ---------------- */
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** 事件委托 */
  U.on = function (evt, sel, fn) {
    document.addEventListener(evt, function (e) {
      const t = e.target.closest(sel);
      if (t) fn.call(t, e, t);
    });
  };

  /* ---------------- 日志 ---------------- */
  const LOG_MAX = 220;
  U.log = function (msg, cls) {
    const S = G.state;
    if (S) {
      S.log.push({ t: Date.now(), m: msg, c: cls || '' });
      if (S.log.length > LOG_MAX) S.log.splice(0, S.log.length - LOG_MAX);
    }
    const box = U.$('#logBox');
    if (box) {
      const div = document.createElement('div');
      div.className = 'log-line ' + (cls || '');
      const d = new Date();
      div.innerHTML = `<span class="log-t">${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}</span>${msg}`;
      box.appendChild(div);
      while (box.children.length > 120) box.removeChild(box.firstChild);
      box.scrollTop = box.scrollHeight;
    }
    // 日志栏折叠态：头部条同步显示最新一条日志的纯文本（截断 60 字）
    const last = U.$('#logLast');
    if (last) {
      const plain = String(msg).replace(/<[^>]*>/g, '');
      last.textContent = plain.length > 60 ? plain.slice(0, 60) + '…' : plain;
    }
  };
  U.clearLog = function () {
    const box = U.$('#logBox');
    if (box) box.innerHTML = '';
    const last = U.$('#logLast');
    if (last) last.textContent = '';
    if (G.state) G.state.log = [];
  };

  /* ---------------- 浮动提示 ---------------- */
  U.toast = function (msg, type) {
    const box = U.$('#toastBox');
    if (!box) return;
    const d = document.createElement('div');
    d.className = 'toast ' + (type || 'info');
    d.innerHTML = msg;
    box.appendChild(d);
    setTimeout(() => {
      d.classList.add('out');
      setTimeout(() => d.remove(), 400);
    }, 2100);
  };

  /** 飘字（战斗伤害等） */
  U.float = function (x, y, text, cls) {
    const layer = U.$('#floatLayer');
    if (!layer) return;
    const d = document.createElement('div');
    d.className = 'float-num ' + (cls || '');
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  };

  /** 以某元素为锚点的飘字 */
  U.floatAt = function (el, text, cls, dx, dy) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    U.float(r.left + r.width / 2 + (dx || 0) + U.rnd(-14, 14), r.top + r.height / 3 + (dy || 0), text, cls);
  };

  /* ---------------- 存储 ---------------- */
  const KEY = 'xiuxian_idle_save_v1';
  U.saveTo = function (name, data) {
    try {
      localStorage.setItem(KEY + '_' + name, JSON.stringify(data));
      return true;
    } catch (e) {
      U.toast('存档失败：' + e.message, 'bad');
      return false;
    }
  };
  U.loadFrom = function (name) {
    try {
      const s = localStorage.getItem(KEY + '_' + name);
      return s ? JSON.parse(s) : null;
    } catch (e) {
      return null;
    }
  };
  U.removeSave = function (name) {
    try { localStorage.removeItem(KEY + '_' + name); } catch (e) { }
  };
  U.SAVE_KEY = KEY;
  U.listSaves = function () {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(KEY + '_') === 0) out.push(k.slice(KEY.length + 1));
      }
    } catch (e) { }
    return out;
  };

  /* ---------------- 其它 ---------------- */
  U.now = () => Date.now();
  U.deepClone = (o) => JSON.parse(JSON.stringify(o));
  U.copyText = function (txt) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      U.toast('已复制到剪贴板', 'good');
    } catch (e) {
      U.toast('复制失败', 'bad');
    }
  };
})();
