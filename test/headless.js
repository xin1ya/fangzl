/* ============================================================
 *  test/headless.js : 无头逻辑回归测试
 *  用最小 DOM 桩加载全部游戏脚本，驱动核心系统并断言修复生效。
 *  运行： node test/headless.js
 * ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

/* ---------------- 最小 DOM 桩 ---------------- */
class FakeEl {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = [];
    this.style = {};
    this._attrs = {};
    this._html = '';
    this.textContent = '';
    this.className = '';
    this.value = '';
    this.checked = false;
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.offsetWidth = 100;
    this.classList = {
      _s: new Set(),
      add: (c) => this.classList._s.add(c),
      remove: (c) => this.classList._s.delete(c),
      contains: (c) => this.classList._s.has(c),
      toggle: (c) => (this.classList._s.has(c) ? this.classList._s.delete(c) : this.classList._s.add(c)),
    };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; }
  remove() {}
  setAttribute(k, v) { this._attrs[k] = String(v); }
  getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; }
  addEventListener() {}
  removeEventListener() {}
  closest() { return null; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 }; }
  select() {}
}

const elCache = {};
function getEl(sel) {
  if (!elCache[sel]) elCache[sel] = new FakeEl('div');
  return elCache[sel];
}

const store = {};
const localStorage = {
  get length() { return Object.keys(store).length; },
  key: (i) => Object.keys(store)[i],
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

const sandbox = {
  console,
  Math, Date, JSON, Object, Array, String, Number, Boolean, Error, isNaN, isFinite,
  parseInt, parseFloat, encodeURIComponent, decodeURIComponent, unescape, escape,
  Set, Map, Promise, RegExp, Infinity, NaN,
  localStorage,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => 1,
  setTimeout: (fn) => { try { fn(); } catch (e) { /* 忽略延时回调异常 */ } return 0; },
  clearTimeout: () => {},
  document: {
    body: new FakeEl('body'),
    title: '',
    querySelector: getEl,
    querySelectorAll: () => [],
    createElement: (t) => new FakeEl(t),
    addEventListener: () => {},
    removeEventListener: () => {},
  },
  addEventListener: () => {},
  removeEventListener: () => {},
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

['util.js', 'icons.js', 'data.js', 'state.js', 'core.js', 'items.js', 'battle.js', 'world.js', 'fx.js',
  'ui.js', 'ui_panels.js', 'ui_create.js', 'main.js']
  .forEach((f) => {
    const code = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
    vm.runInContext(code, sandbox, { filename: 'js/' + f });
  });

const G = sandbox.G;
const { util: U, data: D, core: C, items: IT, battle: B, world: W, ui: UI } = G;

/* ---------------- 断言工具 ---------------- */
let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  \u2713 ' + name); }
  else { fail++; failures.push(name + (extra ? '  → ' + extra : '')); console.log('  \u2717 ' + name + (extra ? '  → ' + extra : '')); }
}
function section(t) { console.log('\n== ' + t + ' =='); }
function el(a, i, extra) {
  const e = new FakeEl('div');
  e.setAttribute('data-a', a);
  if (i !== undefined && i !== null) e.setAttribute('data-i', String(i));
  for (const k in (extra || {})) e.setAttribute(k, extra[k]);
  return e;
}
function withRandom(v, fn) {
  const orig = Math.random;
  Math.random = () => v;
  try { fn(); } finally { Math.random = orig; }
}

section('0. 启动路径（模拟真实开机）');
{
  let bootErr = null;
  try {
    G.main.initCreate();                                        // 绑定创建角色界面
    G.stateMod.create('启动测试', 'wuling', 'fanti', 'shancun');
    G.main.enterGame(false);                                    // 进入主界面并启动主循环
  } catch (e) { bootErr = e.message + ' @ ' + String(e.stack || '').split('\n')[1]; }
  ok('initCreate + enterGame 启动路径无异常', !bootErr, bootErr);
  ok('主循环已注册 requestAnimationFrame', typeof G.main.loop === 'function');
  ok('启动后默认停留在修炼页', G.ui.cur === 'cultivate');
}

/* ---------------- 建号 ---------------- */
G.stateMod.loadSlot();
G.stateMod.create('测试道友', 'wuling', 'fanti', 'shancun');
const st = G.state;

section('1. 开局状态');
ok('开局气血为满值（原为 0，一进战斗即重伤）', st.hero.hp > 0 && st.hero.hp === C.stats().hpMax, 'hp=' + st.hero.hp);
ok('开局法力为满值', st.hero.mp > 0, 'mp=' + st.hero.mp);
ok('历史最高战力已写入（原恒为 0）', (st.stats.maxPower || 0) > 0, 'maxPower=' + st.stats.maxPower);
ok('初始功法 id 无空格', Object.keys(st.skills.learned).every((k) => !/\s/.test(k)));
ok('初始主动/被动功法已装配', st.skills.actives.length === 1 && !!st.skills.passive);

section('2. 战斗与连杀');
B.start(0, 0, false);
ok('战斗已创建且为普通模式', !!st.battle && st.battle.mode === 'normal');
st.bag['p_liao#1'] = 999;
for (let i = 0; i < 6000; i++) { B.update(0.05); if (st.battle && st.battle.streak >= 5) break; }
ok('战斗可持续推进且能击杀', st.stats.kill > 0, 'kill=' + st.stats.kill);
ok('连杀可累积（原每次刷新都被重置为 1）', (st.stats.killStreakMax || 0) >= 2, 'maxStreak=' + st.stats.killStreakMax);
ok('击杀获得修为与灵石', st.hero.exp > 0 && st.res.stone > 0);

section('3. 区域 / 怪物 / 坊市 索引绑定');
st.hero.level = 12; st.stats.maxLevel = 12;
st.area.bossDown[0] = 1; st.area.bossDown[1] = 1;   // 解锁到第 3 区
B.maxArea();
ok('第 3 区已解锁（前置条件）', B.maxArea() >= 2, 'maxArea=' + B.maxArea());
UI.act('area', el('area', 1));
ok('点击第 2 区确实切到第 2 区（原恒为第 1 区）', st.area.idx === 1, 'idx=' + st.area.idx);
UI.act('mob', el('mob', 2));
ok('点击第 3 只怪确实切到第 3 只（原恒为第 1 只）', st.area.mob === 2, 'mob=' + st.area.mob);
st.res.stone = 1e9;
const beforeBag = JSON.stringify(st.bag);
UI.act('buy', el('buy', 3));
ok('坊市购买第 4 项生效（原恒买第 1 项）',
  (st.bag[D.SHOP[3].item] || 0) > 0 && JSON.stringify(st.bag) !== beforeBag,
  'item=' + D.SHOP[3].item + ' count=' + st.bag[D.SHOP[3].item]);

section('4. 宗门任务');
W.joinSect('qingyun');
ok('加入宗门并生成 3 条任务', st.sect.tasks.length === 3);
st.sect.tasks = [
  { t: 'mat', id: 'grass1', need: 3, cur: 0, rwd: { contrib: 50, stone: 500 }, done: false },
  { t: 'stone', need: 100, cur: 0, rwd: { contrib: 50, stone: 500 }, done: false },
  { t: 'boss', need: 1, cur: 0, rwd: { contrib: 50, stone: 500 }, done: false },
];
IT.add('grass1', 5);
ok('缴纳类任务进度按实时持有量计算', W.taskCur(st.sect.tasks[0]) === 3, 'cur=' + W.taskCur(st.sect.tasks[0]));
const grassBefore = IT.count('grass1');
const contribBefore = st.sect.contrib;
UI.act('submittask', el('submittask', 0));
ok('缴纳材料任务可交付（原永远无法完成）', st.sect.tasks[0].done === true && st.sect.contrib > contribBefore);
ok('交付后材料按需扣除', IT.count('grass1') === grassBefore - 3, 'before=' + grassBefore + ' after=' + IT.count('grass1'));
st.res.stone = 1000;
UI.act('submittask', el('submittask', 1));
ok('捐献灵石任务可交付（原永远无法完成）', st.sect.tasks[1].done === true);
st.sect.tasks[2].cur = 1;
UI.act('submittask', el('submittask', 2));
ok('击败首领任务可交付', st.sect.tasks[2].done === true);
st.sect.tasks = [{ t: 'boss', need: 2, cur: 0, rwd: { contrib: 50, stone: 500 }, done: false }];
st.hero.level = 20;
B.start(0, 0, true);
for (let i = 0; i < 6000 && !st.stats.boss; i++) B.update(0.05);
ok('击败区域首领推进 boss 类任务（原进度永不增长）', st.sect.tasks[0].cur >= 1, 'cur=' + st.sect.tasks[0].cur);

section('5. 奇遇：代价校验');
function fireEvent(evId, optIdx) { st.event.cur = evId; W.chooseEvent(optIdx); }
st.hero.level = 5;
delete st.bag['grass3']; delete st.bag['ore2'];
delete st.bag['p_wudao#3'];
fireEvent('e7', 0);
ok('材料不足时抉择作废，不发放丹药（原为免费领奖）', (st.bag['p_wudao#3'] || 0) === 0, 'p_wudao#3=' + st.bag['p_wudao#3']);
IT.add('grass3', 4);
fireEvent('e7', 0);
ok('材料充足时可正常换取丹药', (st.bag['p_wudao#3'] || 0) === 1);
ok('换取后材料被正确扣除', IT.count('grass3') === 0, 'grass3=' + IT.count('grass3'));
st.res.stone = 0;
const bagBefore2 = JSON.stringify(st.bag);
fireEvent('e5', 0);
ok('灵石不足时"买下储物袋"不发放奖励（原为白嫖）', JSON.stringify(st.bag) === bagBefore2);

section('6. 装备：自动穿戴与仓库');
st.flags.autoEquip = true;
st.storage = []; st.equip = {};
const itA = IT.rollEquip(10, 0); itA.slot = 'weapon'; itA.q = 1; itA.afx = [];
const itB = IT.rollEquip(20, 0); itB.slot = 'weapon'; itB.q = 5; itB.afx = [];
IT.addEquip(itA);
IT.addEquip(itB);
ok('自动穿戴会替换更强装备', st.equip.weapon && st.equip.weapon.uid === itB.uid);
ok('被替换的旧装备回到仓库而非被销毁（原会静默丢失）', st.storage.some((x) => x.uid === itA.uid));
ok('仓库不会因自动穿戴而丢件', st.storage.length === 1, 'storage=' + st.storage.length);

section('7. 一键穿最佳装备');
st.flags.autoEquip = false;
st.equip = {}; st.storage = [];
const w1 = IT.rollEquip(30, 0); w1.slot = 'weapon'; w1.q = 1; w1.enh = 0;
const w2 = IT.rollEquip(30, 0); w2.slot = 'weapon'; w2.q = 2; w2.enh = 0;
st.storage.push(w1, w2);
IT.equipBest();
ok('一键穿最佳装备选中战力更高者', st.equip.weapon && st.equip.weapon.uid === w2.uid,
  'q=' + (st.equip.weapon && st.equip.weapon.q));

section('8. 世界妖魔');
st.hero.level = 20;
st.stats.maxPower = 0;
C.stats();
st.worldBoss = null;
st.daily.worldBoss = 0;
const wb = W.worldBossInfo();
const power = C.stats().power;
ok('血量与历史最高战力挂钩（原基准恒为 3000 且 ×60）',
  wb.max > 0 && wb.max <= Math.floor(power * 6.25), 'hp=' + wb.max + ' 平均5击伤害=' + Math.floor(power * 6.25));
withRandom(0.999, () => { for (let i = 0; i < 5 && !wb.killed; i++) W.hitWorldBoss(); });
ok('5 次挑战内可斩杀世界妖魔（原永远打不死）', wb.killed === true, 'hp=' + wb.hp + '/' + wb.max);

section('9. 秘境');
IT.add('key1', 3);
B.startSecret(0);
ok('秘境以秘境模式开启', st.battle && st.battle.mode === 'secret');
ok('秘境波数取自难度配置（原日志硬编码 10 波）', st.battle.waves === B.SECRET_DIFF[0].waves);
st.battle.e = B.mobOf(0, 0, false);
st.battle.e.name = '秘境试炼傀儡';
st.battle.e.hpMax = 1e18; st.battle.ehp = 1e18;   // 打不死
st.battle.e.atk = 1e15;                            // 一击必杀玩家
st.hero.hp = 10;
B.round();
ok('秘境中战败会中断秘境（原可无限送死刷奖励）', st.battle === null && st.area.autoFight === false);

section('10. 转生');
st.hero.level = C.REBIRTH_LEVEL + 3;
st.hero.exp = 0;
st.hero.insight = 0;
const lvBefore = st.hero.level;
C.doRebirth();
ok('转生后境界归零', st.hero.level === 0);
ok('转生心境加成按转生前境界结算（原恒为 0）', st.hero.insight === Math.floor(lvBefore * 0.2),
  'insight=' + st.hero.insight + ' 期望=' + Math.floor(lvBefore * 0.2));
ok('转生获得天命点', st.rebirth.count === 1 && st.rebirth.points > 0);
ok('转生后气血回满', st.hero.hp === C.stats().hpMax);

section('11. 修为加成不重复计算');
st.flags.autoBreak = false;                 // 关闭自动突破，避免干扰测量
st.hero.level = 30;                         // 该境界单级需求远大于 1000
st.rebirth.bonus.exp = 0;
st.hero.exp = 0; C.addExp(1000);
const base = st.hero.exp;
st.rebirth.bonus.exp = 5;                   // 应为 +50%
st.hero.exp = 0; C.addExp(1000);
const boosted = st.hero.exp;
ok('天命·悟道每点 +10% 只结算一次（原被乘两次）',
  Math.abs(boosted - base * 1.5) < 1e-6, 'base=' + base + ' boosted=' + boosted + ' 期望=' + base * 1.5);
st.rebirth.bonus.exp = 0;
st.flags.autoBreak = true;

section('12. 一键清理材料');
st.hero.level = 40;
st.bag = {};
IT.add('grass1', 100); IT.add('ore1', 100); IT.add('drop1', 100);
IT.add('stone1', 50); IT.add('gem_atk', 3); IT.add('book1', 2);
const pv = IT.junkPreview();
const stoneBefore = st.res.stone;
UI.act('doselljunk', el('doselljunk'));
ok('清理低级材料保留了灵石碎片（洞府建材）', IT.count('stone1') === 50, 'stone1=' + IT.count('stone1'));
ok('清理低级材料保留了灵玉', IT.count('gem_atk') === 3);
ok('清理低级材料保留了功法残卷', IT.count('book1') === 2);
ok('低级材料被清理并换成灵石', IT.count('grass1') === 0 && IT.count('ore1') === 0 && st.res.stone > stoneBefore,
  '预览 ' + pv.cnt + ' 件 / ' + pv.total + ' 灵石');

section('13. 自动服药不消耗永久属性丹');
st.hero.level = 12;
st.area.bossDown[1] = 1;
B.maxArea();
st.bag = {};
st.bag['p_liao#1'] = 20;
st.bag['p_jindan#2'] = 1;                   // 永久属性丹，绝不应被自动战斗吃掉
st.area.mob = 0; st.area.boss = false;
st.flags.autoPill = true;
st.flags.tactic = 'normal';
st.flags.healAt = 90;
B.start(2, 0, false);
ok('测试区已进入战斗（前置条件）', !!st.battle);
st.hero.hp = C.stats().hpMax * 0.1;         // 残血，必定触发自动服药
B.round();
ok('残血时自动服用疗伤丹', IT.count('p_liao#1') < 20, 'p_liao=' + IT.count('p_liao#1'));
st.hero.hp = C.stats().hpMax * 0.1;
B.round();
ok('自动战斗未误食永久属性丹（九转金丹）', IT.count('p_jindan#2') === 1, 'p_jindan=' + IT.count('p_jindan#2'));

section('14. 长时间挂机稳定性');
st.hero.level = 12; st.area.idx = 2; st.area.mob = 0; st.area.boss = false;
st.bag['p_liao#1'] = 999;
B.start(2, 0, false);
const killBefore = st.stats.kill;
let frames = 0, err = null;
for (let i = 0; i < 20000; i++) {
  try { B.update(0.05); W.update(0.05); } catch (e) { err = e; break; }
  frames++;
}
ok('2 万帧挂机推进无异常', frames === 20000, err && err.message);
ok('挂机确实在持续击杀', st.stats.kill > killBefore, 'kill ' + killBefore + ' → ' + st.stats.kill);
ok('数值未出现 NaN/Infinity', isFinite(st.hero.hp) && isFinite(st.hero.exp) && isFinite(st.res.stone));
ok('自动服丹未把丹毒顶满（原挂机必满）', (st.hero.danshu || 0) < 100, 'danshu=' + (st.hero.danshu || 0).toFixed(1));
ok('存档体积未失控', JSON.stringify(st).length < 4e6, 'bytes=' + JSON.stringify(st).length);

section('17. 全页面渲染冒烟');
{
  ok('页签共 16 个且首位为「角色」页', UI.TABS.length === 16 && UI.TABS[0].id === 'char',
    'tabs=' + UI.TABS.length + ' first=' + (UI.TABS[0] && UI.TABS[0].id));
  let rendered = 0, renderErr = null;
  for (const t of UI.TABS) {
    try { UI.setTab(t.id); UI.render(); rendered++; }
    catch (e) { renderErr = t.id + ': ' + e.message; break; }
  }
  ok('全部 ' + UI.TABS.length + ' 个页签渲染无异常', rendered === UI.TABS.length, renderErr);
  ok('面板渲染结果非空', U.$('#panel').innerHTML.length > 200);

  // 角色页（原侧栏内容迁入 + 天命三卡）
  const charHtml = UI.render_char();
  ok('角色页包含快捷操作按钮（打坐 / 签到）',
    charHtml.indexOf('data-a="meditate"') >= 0 && charHtml.indexOf('data-a="sign"') >= 0);
  ok('角色页包含天命「灵根」与属性行「暴击」',
    charHtml.indexOf('灵根') >= 0 && charHtml.indexOf('暴击') >= 0);
}

section('18. 宗门成长可达性');
{
  const perDay = (area, rank) => {
    st.area.idx = area;
    st.sect.rank = rank;
    W.rollSectTasks();
    let tasks = 0;
    for (const t of st.sect.tasks) tasks += t.rwd.contrib;
    let war = 0;
    for (let i = 0; i < 5; i++) war += Math.floor((40 + i * 30) * (1 + rank * 0.5));
    return { tasks, war, total: tasks + war };
  };
  const mid = perDay(5, 2);
  const late = perDay(10, 4);
  const top = D.SECT_RANKS[D.SECT_RANKS.length - 1];
  ok('贡献收入随区域提升（原为固定值）', late.tasks > mid.tasks * 2,
    'area5=' + mid.tasks + ' area10=' + late.tasks);
  ok('晋升需求单调递增', D.SECT_RANKS.every((r, i) => i === 0 || r.need > D.SECT_RANKS[i - 1].need));
  const days = top.need / late.total;
  ok('终阶职位在合理周期内可达（< 120 天）', days < 120,
    top.name + ' 需 ' + Math.round(days) + ' 天（日贡献 ' + late.total + '）');
}

section('15. 存档往返');
G.stateMod.save();
const exported = G.stateMod.export();
ok('可导出存档', typeof exported === 'string' && exported.length > 0);
const snapshotLevel = st.hero.level;
G.stateMod.load();
ok('可重新读取存档', !!G.state && G.state.hero.level === snapshotLevel);

section('16. 数据表一致性');
ok('每个区域都有五行属性映射', D.AREAS.length === D.AREA_ELEM.length);
ok('功法 id 无空格', D.SKILLS.every((s) => !/\s/.test(s.id)));
ok('所有丹方产物都存在', D.RECIPES.every((r) => !!D.ITEMS[r.out]));
ok('所有丹方材料都存在', D.RECIPES.every((r) => r.mats.every((m) => !!D.ITEMS[m[0]])));
ok('坊市条目商品都存在', D.SHOP.every((e) => !!D.ITEMS[e.item]));
ok('宗门兑换商品都存在', W.SECT_SHOP.every((e) => e.item === 'pet_egg' || !!D.ITEMS[e.item.split('#')[0]]));
ok('成就 key 都有取值来源', D.ACHIEVEMENTS.every((a) => W.achValue(a.key) !== undefined));
ok('每个区域怪物贴图文件存在', D.AREAS.every((A) =>
  A.mobs.every((m) => fs.existsSync(path.join(ROOT, 'assets', m[1]))) && fs.existsSync(path.join(ROOT, 'assets', A.boss[1]))));
ok('灵兽贴图文件存在', D.PETS.every((p) => fs.existsSync(path.join(ROOT, 'assets', p.img))));

section('19. 重绘机制（点击不被重建打断）');
{
  const realRender = UI.render;
  let renders = 0;
  UI.render = function () { renders++; return realRender.apply(this, arguments); };
  const tick = (dt) => UI.tick(dt);
  // setTab / dirty 会留下 dirtyAll 标记，测量前先排空一次
  const settle = (tab) => { UI.setTab(tab); realRender(); tick(0.016); renders = 0; };

  settle('explore');
  UI.dirty('battle');
  tick(0.016);
  ok('战斗中每回合的 dirty(battle) 不再重建面板（原每 0.5s 重建一次，会吃掉点击）', renders === 0, 'renders=' + renders);

  tick(0.7);
  ok('历练页不再定时整页重绘（改由击杀/换怪事件驱动）', renders === 0, 'renders=' + renders);

  UI.dirty('bag');
  tick(0.016);
  ok('dirty(bag) 能触发重绘（原 dirtySet 只写不读，等于死代码）', renders === 1, 'renders=' + renders);

  renders = 0;
  UI.dirty('hero');
  tick(0.016);
  ok('dirty(hero) 能触发重绘（突破后按钮状态需更新）', renders === 1, 'renders=' + renders);

  settle('home');
  tick(0.7);
  ok('洞府页保留定时刷新（建造/灵田倒计时）', renders === 1, 'renders=' + renders);

  settle('ach');
  tick(0.7);
  ok('静态页不做无意义重绘', renders === 0, 'renders=' + renders);

  settle('home');
  U.$('#panel').scrollTop = 180;
  UI.dirty('all');
  tick(0.016);
  ok('#panel 重绘后保留滚动位置（原每次重绘都弹回顶部）', U.$('#panel').scrollTop === 180,
    'scrollTop=' + U.$('#panel').scrollTop);

  UI.render = realRender;
}

section('20. 境界节奏（防止再次失控）');
{
  // 固定随机数，让突破判定可复现（否则突破失败次数会造成抖动）
  const rnd = Math.random;
  Math.random = () => 0.42;
  const scen = {
    '首周目': () => {},
    '中期': (s2) => {
      s2.home.buildings.juling = { lv: 10, finishAt: 0 };
      ['p_tuna', 'p_yinling', 'p_daoyun'].forEach((id) => { s2.skills.learned[id] = { lv: 5, exp: 0 }; });
      s2.sect.id = 'qingyun'; s2.sect.rank = 2;
    },
    '后期': (s2) => {
      s2.home.buildings.juling = { lv: 25, finishAt: 0 };
      D.SKILLS.filter((k) => k.type === 'passive').forEach((k) => { s2.skills.learned[k.id] = { lv: 10, exp: 0 }; });
      s2.sect.id = 'qingyun'; s2.sect.rank = 5;
      s2.rebirth.bonus.qi = 20;
      ['a_lv20', 'a_lv30', 'a_lv40'].forEach((id) => { s2.ach.done[id] = 1; });
    },
  };
  const measured = {};
  for (const name in scen) {
    G.stateMod.create('节奏', 'wuling', 'fanti', 'shancun');
    const s2 = G.state;
    s2.flags.autoBreak = true; s2.flags.autoPill = false;
    scen[name](s2);
    s2.hero.level = 0; s2.hero.exp = 0;
    C.invalidateStats();   // 场景直接改写状态（绕过写入点），手动失效属性缓存
    let t = 0, l32 = 0, l55 = 0;
    while (s2.hero.level < 55 && t < 400 * 3600) {
      t += 5;
      C.addExp(C.qiRate() * 5);
      C.tickBuffs(5);
      if (!l32 && s2.hero.level >= 32) l32 = t;
      if (s2.hero.level >= 55) { l55 = t; break; }
    }
    measured[name] = { qi: C.stats().qi, l32, l55 };
  }
  Math.random = rnd;

  const h = (v) => (v / 3600).toFixed(2) + 'h';
  const q = measured;
  ok('首周目 渡劫时间落在 1.2~6 小时', q['首周目'].l32 >= 1.2 * 3600 && q['首周目'].l32 <= 6 * 3600, h(q['首周目'].l32));
  ok('中期练度 渡劫时间落在 8~60 分钟（原 8 分钟，几乎瞬通）',
    q['中期'].l32 >= 8 * 60 && q['中期'].l32 <= 60 * 60, (q['中期'].l32 / 60).toFixed(1) + '分');
  ok('后期练度 道祖时间不少于 3 分钟（原 8 秒，完全失控）',
    q['后期'].l55 >= 3 * 60, (q['后期'].l55 / 60).toFixed(1) + '分');
  ok('后期修炼倍率不超过 3000 倍（原约 2.8 万倍）', q['后期'].qi <= 3000, 'qi×' + q['后期'].qi.toFixed(0));
}

section('21. 功法加成口径');
{
  G.stateMod.create('功法', 'wuling', 'fanti', 'shancun');
  const s3 = G.state;
  const before = C.stats().qi;
  ['p_tuna', 'p_yinling', 'p_daoyun', 'p_taixu', 'p_hundun'].forEach((id) => { s3.skills.learned[id] = { lv: 10, exp: 0 }; });
  C.invalidateStats();   // 直接改写功法列表（绕过写入点），手动失效属性缓存
  const after = C.stats().qi;
  ok('多门同类被动功法为「组内加算」（原逐门相乘，叠满可达 60 倍以上）',
    after / before < 30, '倍率 ×' + (after / before).toFixed(1));
  ok('功法等级系数设有上限', C.skillFactor(99) <= 2.0 + 1e-9, 'f(99)=' + C.skillFactor(99));
  ok('功法等级仍能提升加成（不是一刀切废掉）', C.skillFactor(5) > C.skillFactor(1), 'f(5)=' + C.skillFactor(5).toFixed(2));
}

section('22. 修为奖励口径');
{
  const allExp = [];
  D.EVENTS.forEach((e) => e.opts.forEach((o) => {
    if (o.res && o.res.exp) allExp.push(o.res.exp);
    if (o.exp) allExp.push(o.exp);
  }));
  const mx = Math.max.apply(null, allExp);
  ok('奇遇单次修为奖励不超过 0.5 级（原最高 2.5 级，等于白送）', mx <= 0.5, 'max=' + mx + ' 级');

  // e12/e14 的修为写在顶层 exp，此前被静默丢弃
  G.stateMod.create('奇遇', 'wuling', 'fanti', 'shancun');
  const s4 = G.state;
  s4.flags.autoBreak = false;
  s4.hero.level = 20;
  s4.hero.exp = 0;
  s4.hero.hp = C.stats().hpMax;
  s4.event.cur = 'e12';
  W.chooseEvent(0);
  ok('奇遇顶层 exp 奖励已生效（e12/e14 原本奖励被丢弃）', s4.hero.exp > 0, 'exp=' + Math.floor(s4.hero.exp));
}

section('23. 区域/目标选择不应误开战');
{
  G.stateMod.create('选择', 'wuling', 'fanti', 'shancun');
  const s5 = G.state;
  s5.hero.level = 20; s5.stats.maxLevel = 20;
  s5.area.bossDown[0] = 1; s5.area.bossDown[1] = 1;
  B.maxArea();
  UI.setTab('explore');

  // 先在 2 区挂机，然后停下来
  s5.area.idx = 1; s5.area.mob = 2; s5.area.boss = false;
  B.start(1, 2, false);
  ok('前置：已在 2 区挂机', s5.area.autoFight === true && s5.area.idx === 1 && s5.area.mob === 2);
  UI.act('fight', el('fight'));
  ok('点击停止后确实停止', s5.area.autoFight === false && s5.battle === null);

  // 停止状态下点击"当前所在区域"——不应开战，也不应重置目标
  UI.act('area', el('area', 1));
  ok('停止状态下点当前区域不会自动开战（原会立刻开打）', s5.area.autoFight === false, 'autoFight=' + s5.area.autoFight);
  ok('点当前区域不会把目标重置为第 1 只妖兽（原会强制归零）', s5.area.mob === 2, 'mob=' + s5.area.mob);

  // 停止状态下点击别的区域——只切换选中
  UI.act('area', el('area', 0));
  ok('停止状态下点其它区域只切换选中、不开战', s5.area.autoFight === false && s5.area.idx === 0,
    'autoFight=' + s5.area.autoFight + ' idx=' + s5.area.idx);

  // 停止状态下点击妖兽/首领——只选中
  UI.act('mob', el('mob', 2));
  ok('停止状态下点妖兽只选中、不开战', s5.area.autoFight === false && s5.area.mob === 2, 'mob=' + s5.area.mob);
  UI.act('boss', el('boss'));
  ok('停止状态下点首领只选中、不开战', s5.area.autoFight === false && s5.area.boss === true);

  // 挂机中切换目标：应保持挂机并改打新目标
  B.start(s5.area.idx, s5.area.mob, true);
  UI.act('mob', el('mob', 1));
  ok('挂机中切妖兽：保持挂机且改打新目标', s5.area.autoFight === true && s5.area.mob === 1 && s5.area.boss === false,
    'autoFight=' + s5.area.autoFight + ' mob=' + s5.area.mob + ' boss=' + s5.area.boss);
  ok('挂机中切目标后战斗对象指向新目标', s5.battle && s5.battle.e && s5.battle.e.mob === 1,
    'e.mob=' + (s5.battle && s5.battle.e ? s5.battle.e.mob : 'null'));

  UI.act('area', el('area', 1));
  ok('挂机中换区：保持挂机且目标重置为该区第 1 只', s5.area.autoFight === true && s5.area.idx === 1 && s5.area.mob === 0,
    'idx=' + s5.area.idx + ' mob=' + s5.area.mob);
  ok('挂机中换区后战斗对象同步', s5.battle && s5.battle.e && s5.battle.e.area === 1);

  UI.act('fight', el('fight'));
  ok('再次停止正常', s5.area.autoFight === false && s5.battle === null);

  // 停止状态下的提示文案要说明"已选中什么"
  const html = UI.render_explore();
  ok('停止状态提示已选中目标（不再让人以为点了没反应）', /已选中/.test(html));
}

/* ---------------- 24. 灵玉（镶嵌）来源可达性 ---------------- */
section('24. 灵玉（镶嵌）来源可达性');
{
  const GEM_KEYS = ['gem_atk', 'gem_hp', 'gem_def', 'gem_crit'];
  const gemTotal = () => GEM_KEYS.reduce((n, k) => n + IT.count(k), 0);
  const shopGems = D.SHOP.filter((e) => GEM_KEYS.indexOf(e.item) >= 0);
  const sectGems = W.SECT_SHOP.filter((e) => GEM_KEYS.indexOf(e.item) >= 0);

  ok('坊市在售 4 种灵玉', shopGems.length === 4, 'got ' + shopGems.length);
  ok('宗门兑换在售 4 种灵玉', sectGems.length === 4, 'got ' + sectGems.length);
  ok('灵玉价格与打孔成本同量级（5k~30k）', shopGems.every((e) => e.price >= 5000 && e.price <= 30000));

  const st = G.state;
  C.addStone(1e7);
  const stone0 = st.res.stone;
  const before = IT.count('gem_atk');
  IT.buy(D.SHOP.find((e) => e.item === 'gem_atk'), 1);
  ok('坊市可实际购入灵玉并扣费', IT.count('gem_atk') === before + 1 && st.res.stone < stone0,
    'count ' + before + '→' + IT.count('gem_atk') + ' stone ' + stone0 + '→' + st.res.stone);

  const g0 = gemTotal();
  const eq = IT.rollEquip(30, 0);
  eq.q = 5; eq.uid = 'gem_test_eq';
  st.storage.push(eq);
  IT.dismantle('gem_test_eq');
  ok('分解神品装备产出 2 颗灵玉', gemTotal() - g0 === 2, 'got ' + (gemTotal() - g0));

  const achGem = D.ACHIEVEMENTS.find((a) => a.id === 'a_gem');
  ok('灵玉成就门槛 9 颗且来源可达', !!achGem && achGem.goal === 9 && shopGems.length > 0);
}

/* ---------------- 25. 成就 crit/luck 奖励（修复静默丢弃） ---------------- */
section('25. 成就 crit/luck 奖励');
{
  G.stateMod.create('成就', 'wuling', 'fanti', 'shancun');
  const s7 = G.state;
  const crit0 = C.stats().crit;
  s7.stats.killStreakMax = 30;                      // 达成 a_streak 条件
  W.checkAch();
  ok('完成 a_streak 后暴击 +0.02（原被静默丢弃）', Math.abs(C.stats().crit - crit0 - 0.02) < 1e-9,
    'crit ' + crit0 + ' → ' + C.stats().crit);
  const luck0 = C.stats().luck;
  s7.stats.event = 20;                              // 达成 a_event1 条件
  W.checkAch();
  ok('完成 a_event1 后气运 +3（原被静默丢弃）', Math.abs(C.stats().luck - luck0 - 3) < 1e-9,
    'luck ' + luck0 + ' → ' + C.stats().luck);
  ok('成就界面同步展示暴击奖励（UI 与实际一致）', /暴击\+2%/.test(UI.render_ach()));
}

/* ---------------- 26. 奇遇：计时基准与跨区域结算（修复） ---------------- */
section('26. 奇遇计时与跨区域结算');
{
  G.stateMod.create('奇遇2', 'wuling', 'fanti', 'shancun');
  const s8 = G.state;
  // 注意保持 level 0：升级类成就（a_lv10 等）会在 checkAch 时发放灵石，干扰增益测量
  s8.area.idx = 0;
  s8.event.cur = null;
  s8.event.next = 0;                                // 立即可触发
  const t0 = U.now();
  W.rollEvent();
  ok('触发奇遇时不再预排下一场计时', s8.event.next <= t0, 'next-t0=' + (s8.event.next - t0) + 'ms');
  ok('触发时记录所在区域（用于结算）', s8.event.area === 0, 'area=' + s8.event.area);
  // 拖延作答并切到高区：奖励仍按触发时区域（0 区）结算
  s8.event.cur = 'e14';                             // e14 选项0：灵石 +2.0×base，无代价
  s8.area.idx = 5;                                  // 作答时已切到高区
  const stone0 = s8.res.stone;
  W.chooseEvent(0);
  const gain = s8.res.stone - stone0;
  const expect = Math.floor(100 * Math.pow(2.2, 0) * 2.0);   // 按 0 区 = 200
  ok('切高区作答奖励仍按触发区域结算（修复跨区放大）', gain === expect,
    'gain=' + gain + ' 期望=' + expect + '（若按 5 区则为 ' + Math.floor(100 * Math.pow(2.2, 5) * 2.0) + '）');
  ok('作答后下一场奇遇从处理时起算 120~260 秒',
    s8.event.next >= t0 + 120000 - 50 && s8.event.next <= U.now() + 260000 + 1000,
    'next-t0=' + ((s8.event.next - t0) / 1000).toFixed(1) + 's');
  ok('奇遇处理完毕后清空当前事件', s8.event.cur === null);
}

/* ---------------- 27. 离线结算回合耗时口径（修复） ---------------- */
section('27. 离线结算回合耗时');
{
  const runOffline = (speed, fast) => {
    G.stateMod.create('离线', 'wuling', 'fanti', 'shancun');
    const s9 = G.state;
    s9.hero.level = 20;
    s9.flags.battleSpeed = speed;
    s9.flags.fastBattle = fast;
    s9.area.bossDown[0] = 1;
    B.maxArea();
    B.start(1, 0, false);
    C.invalidateStats();                      // 直接改境界（绕过写入点），手动失效缓存
    s9.lastTick = U.now() - 3600e3;                 // 离线 1 小时
    const k0 = s9.stats.kill;
    G.main.offline();
    return s9.stats.kill - k0;
  };
  const kSlow = runOffline(1, false);
  const kFast = runOffline(2, true);                // 回合速度 ×4
  ok('离线结算计入战斗档位与加速（原硬编码 0.6s/回合）', kFast > kSlow * 2,
    '1×: ' + kSlow + ' 杀 → 4×: ' + kFast + ' 杀');
}

/* ---------------- 28. 音效开关持久化（修复） ---------------- */
section('28. 音效开关持久化');
{
  G.stateMod.create('音效', 'wuling', 'fanti', 'shancun');
  G.state.flags.sound = true;                       // change 事件里 a==='sound' 分支写入的位置
  G.fx.sound = true;
  G.stateMod.save();
  G.fx.sound = false;                               // 模拟刷新后运行时丢失
  G.stateMod.load();
  G.main.afterLoad();
  ok('存档往返后音效开关保持开启', G.fx.sound === true && G.state.flags.sound === true);
  ok('设置页勾选状态从存档读取', /id="setSound"[^>]*checked/.test(UI.render_set()));
  G.state.flags.sound = false;
  G.stateMod.save();
  G.fx.sound = true;                                // 模拟脏运行时
  G.stateMod.load();
  G.main.afterLoad();
  ok('存档往返后音效关闭状态同样保持', G.fx.sound === false && !G.state.flags.sound);
}

/* ---------------- 29. 属性缓存：新鲜度与去重 ---------------- */
section('29. 属性缓存');
{
  G.stateMod.create('缓存', 'wuling', 'fanti', 'shancun');
  const sb = G.state;
  const r1 = C.stats();
  const r2 = C.stats();
  ok('同一生成内 stats() 复用同一结果（每帧只全量算一次）', r1 === r2);
  const eq = IT.rollEquip(40, 3); eq.slot = 'weapon'; eq.q = 6; eq.afx = [];
  sb.storage.push(eq);
  IT.equip(eq.uid);
  const r3 = C.stats();
  ok('变更装备后 stats() 立即反映新值（缓存不读 stale）', r3 !== r1 && r3.atk > r1.atk,
    'atk ' + r1.atk + ' → ' + r3.atk);
  C.invalidateStats();
  const r4 = C.stats();
  ok('无变更的失效重算数值不变（stats 为纯函数）', r4 !== r3 && r4.atk === r3.atk && r4.power === r3.power);
}

/* ---------------- 30. 击杀重绘合并节流 ---------------- */
section('30. 击杀重绘合并节流');
{
  const realRender = UI.render;
  let renders = 0;
  UI.render = function () { renders++; return realRender.apply(this, arguments); };
  const tick = (dt) => UI.tick(dt);
  const settle = (tab) => { UI.setTab(tab); realRender(); tick(0.016); renders = 0; };

  settle('explore');
  UI.dirty('all', 'kill'); UI.dirty('all', 'kill'); UI.dirty('all', 'kill');
  tick(0.016);
  ok('连续多次击杀全量重绘请求被合并（一帧内只留一份）', renders === 0, 'renders=' + renders);
  tick(0.30);
  ok('节流窗口后合并为一次重绘', renders === 1, 'renders=' + renders);
  UI.dirty('all', 'kill');
  tick(0.016);
  ok('节流窗口内新的击杀请求仍被压住', renders === 1, 'renders=' + renders);
  UI.dirty('all');                                  // 玩家交互路径（UI.act 同款）
  tick(0.016);
  ok('玩家交互的全量重绘不受节流影响（下一帧立即渲染）', renders === 2, 'renders=' + renders);
  UI.render = realRender;
}

/* ---------------- 31. 日志栏折叠 ---------------- */
section('31. 日志栏折叠');
{
  const bodyEl = sandbox.document.body;
  ok('默认不折叠', !G.state.flags.logFold && !bodyEl.classList.contains('logfold'));
  UI.act('logfold', el('logfold'));
  ok('logfold 动作切换 flags.logFold', G.state.flags.logFold === true);
  ok('body class 与折叠状态同步', bodyEl.classList.contains('logfold') === true);
  ok('折叠按钮文案变为「展开」', U.$('#btnLogFold').textContent === '展开',
    'text=' + U.$('#btnLogFold').textContent);
  U.log('折叠态最新一条日志同步到头部条', 'sys');
  ok('折叠态头部显示最新日志纯文本（去标签）', U.$('#logLast').textContent.indexOf('折叠态最新一条日志') === 0,
    'last=' + U.$('#logLast').textContent);
  UI.act('logfold', el('logfold'));
  ok('再次切换恢复展开且 class 移除', G.state.flags.logFold === false && !bodyEl.classList.contains('logfold'));
  ok('展开按钮文案回到「收起」', U.$('#btnLogFold').textContent === '收起');
  // 存档往返后折叠态仍持久化（flags 默认值补全）
  G.state.flags.logFold = true;
  G.stateMod.save();
  G.stateMod.load();
  ok('存档往返后 logFold 保持', G.state.flags.logFold === true);
  G.state.flags.logFold = false;
}

/* ---------------- 32. 测灵抽卡·稀有度分级 ---------------- */
section('32. 测灵抽卡·稀有度分级');
{
  ok('G.create.tierOf 已暴露', typeof G.create.tierOf === 'function');
  const t = G.create.tierOf;
  ok('五灵根（最高权重）为凡品 tier0', t(D.ROOTS, D.ROOTS.find((r) => r.id === 'wuling')) === 0);
  ok('混沌灵根（最低权重）为传说 tier4', t(D.ROOTS, D.ROOTS.find((r) => r.id === 'hundun')) === 4);
  ok('凡体为凡品 tier0', t(D.BODIES, D.BODIES.find((b) => b.id === 'fanti')) === 0);
  ok('混沌道胎为传说 tier4', t(D.BODIES, D.BODIES.find((b) => b.id === 'hundunti')) === 4);
}

/* ---------------- 汇总 ---------------- */
console.log('\n' + '='.repeat(52));
console.log(`通过 ${pass} 项，失败 ${fail} 项`);
if (fail) { console.log('\n失败项：'); failures.forEach((f) => console.log('  - ' + f)); }
console.log('='.repeat(52));
process.exit(fail ? 1 : 0);
