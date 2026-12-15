/* 境界节奏参数扫描（细档）：选定最终 needExp / qiRate 曲线 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

class FakeEl {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase(); this.children = []; this.style = {};
    this._attrs = {}; this._html = ''; this.textContent = ''; this.value = ''; this.checked = false;
    this.scrollTop = 0; this.scrollHeight = 0; this.offsetWidth = 100;
    this.classList = { _s: new Set(), add: (c) => this.classList._s.add(c), remove: (c) => this.classList._s.delete(c), contains: (c) => this.classList._s.has(c) };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; }
  remove() {} setAttribute(k, v) { this._attrs[k] = String(v); }
  getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; }
  addEventListener() {} removeEventListener() {} closest() { return null; }
  querySelector() { return null; } querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 20 }; } select() {}
}
const cache = {}; const getEl = (s) => cache[s] || (cache[s] = new FakeEl('div'));
const store = {};
const localStorage = { get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i],
  getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const sandbox = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, isNaN, isFinite,
  parseInt, parseFloat, encodeURIComponent, decodeURIComponent, Set, Map, Promise, RegExp, localStorage,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  performance: { now: () => Date.now() }, requestAnimationFrame: () => 1, setTimeout: (f) => { try { f(); } catch (e) {} return 0; },
  document: { body: new FakeEl('body'), querySelector: getEl, querySelectorAll: () => [], createElement: (t) => new FakeEl(t), addEventListener() {} },
  addEventListener() {} };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
['util.js','icons.js','data.js','state.js','core.js','items.js','battle.js','world.js','fx.js',
 'ui.js','ui_panels.js','ui_create.js','main.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), sandbox, { filename: f }));

const G = sandbox.G, { util: U, data: D, core: C } = G;

const SCEN = {
  '首周目': () => {},
  '中期': (s) => {
    s.home.buildings.juling = { lv: 10, finishAt: 0 };
    ['p_tuna', 'p_yinling', 'p_daoyun'].forEach((id) => { s.skills.learned[id] = { lv: 5, exp: 0 }; });
    s.sect.id = 'qingyun'; s.sect.rank = 2;
  },
  '后期': (s) => {
    s.home.buildings.juling = { lv: 25, finishAt: 0 };
    D.SKILLS.filter((k) => k.type === 'passive').forEach((k) => { s.skills.learned[k.id] = { lv: 10, exp: 0 }; });
    s.sect.id = 'qingyun'; s.sect.rank = 5;
    s.rebirth.bonus.qi = 20;
    ['a_lv20', 'a_lv30', 'a_lv40'].forEach((id) => { s.ach.done[id] = 1; });
  },
};

function run(p, q, A, B) {
  D.needExp = (lv) => Math.floor(A * Math.pow(p, lv));
  C.qiRate = function () { return B * Math.pow(q, G.state.hero.level) * C.stats().qi; };
  const res = {};
  for (const name in SCEN) {
    G.stateMod.create('扫', 'wuling', 'fanti', 'shancun');
    const s = G.state;
    s.flags.autoBreak = true; s.flags.autoPill = false;
    SCEN[name](s);
    s.hero.level = 0; s.hero.exp = 0;
    C.invalidateStats();   // 场景直接改写状态（绕过写入点），手动失效属性缓存
    let t = 0, hit32 = 0, hit55 = 0;
    while (s.hero.level < 55 && t < 4000 * 3600) {
      t += 1;
      C.addExp(C.qiRate() * 1);
      C.tickBuffs(1);
      if (!hit32 && s.hero.level >= 32) hit32 = t;
      if (s.hero.level >= 55) { hit55 = t; break; }
    }
    res[name] = { qi: C.stats().qi, l32: hit32, l55: hit55 };
  }
  return res;
}

const fmtH = (s) => (s === 0 ? '未达成' : s < 3600 ? (s / 60).toFixed(0) + '分' : (s / 3600).toFixed(1) + '时');
const targets = { '首周目': [1.5 * 3600, 3.5 * 3600], '中期': [20 * 60, 50 * 60], '后期': [45 * 60, 130 * 60] };

console.log('目标区间：首周目渡劫 1.5~3.5 时 | 中期渡劫 20~50 分 | 后期道祖 45~130 分\n');
const rows = [];
for (const p of [1.70, 1.72, 1.74, 1.76, 1.78]) {
  const r = run(p, 1.48, 150, 6);
  const score = ['首周目', '中期'].filter((k) => r[k].l32 >= targets[k][0] && r[k].l32 <= targets[k][1]).length
    + (r['后期'].l55 >= targets['后期'][0] && r['后期'].l55 <= targets['后期'][1] ? 1 : 0);
  rows.push({ p, r, score });
  console.log(`p=${p}  比值=${(p / 1.48).toFixed(4)}  达标 ${score}/3`);
  for (const k in r) console.log(`   ${k}：qi×${r[k].qi.toFixed(0)}  渡劫 ${fmtH(r[k].l32)}  道祖 ${fmtH(r[k].l55)}`);
  console.log();
}
const best = rows.slice().sort((a, b) => b.score - a.score)[0];
console.log('推荐：p = ' + best.p + '（达标 ' + best.score + '/3）');
