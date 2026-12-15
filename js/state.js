/* ============================================================
 *  state.js : 游戏状态与存档
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data;
  const S = (G.stateMod = {});

  const VERSION = 1;

  S.VERSION = VERSION;

  /** 创建一个全新的存档 */
  S.create = function (name, rootId, bodyId, bgId) {
    const root = D.ROOTS.find((r) => r.id === rootId) || D.ROOTS[0];
    const body = D.BODIES.find((b) => b.id === bodyId) || D.BODIES[0];
    const bg = D.BACKGROUNDS.find((b) => b.id === bgId) || D.BACKGROUNDS[0];

    const st = {
      v: VERSION,
      createdAt: U.now(),
      lastTick: U.now(),
      playTime: 0,
      hero: {
        name: name || '无名',
        root: root.id,
        body: body.id,
        bg: bg.id,
        level: 0,
        exp: 0,
        hp: 0, mp: 0,
        perm: { atk: 0, hp: 0, def: 0, root: 0 }, // 丹药永久加成
        insight: 0,   // 心境（突破失败积累）
        luck: 0,      // 额外气运
        elem: '金',   // 本命五行
        danshu: 0,    // 丹毒
        xinmo: 0      // 心魔
      },
      res: { stone: 0, stoneTotal: 0, contrib: 0, fate: 0 },   // TODO: contrib/fate 为历史遗留字段，存档兼容保留
      bag: {},                 // {key: count}  丹药 key = id#q
      equip: {},               // slot -> item
      storage: [],             // 装备仓库
      craft: { alchLv: 1, alchExp: 0 },
      skills: { learned: {}, actives: [], passive: null },   // TODO: passive 为历史遗留字段，存档兼容保留
      sect: { id: null, rank: 0, contrib: 0, tasks: [], taskDay: 0, joined: 0 },
      home: { buildings: {} },          // id -> {lv, finishAt}
      farm: { plots: [] },              // {seed, readyAt}
      pet: { list: [], active: -1 },
      area: { idx: 0, mob: 0, autoFight: false, boss: false, kills: 0, unlocked: 1, bossDown: {} },
      ach: { done: {} },
      rebirth: { count: 0, points: 0, bonus: { qi: 0, atk: 0, hp: 0, stone: 0, exp: 0 } },
      rivals: { beaten: {}, cd: 0 },
      buffs: {},                        // {qi:{t,pct}, ...}
      flags: {
        autoBreak: true, autoPill: true, autoSell: false, autoFight: false,   // TODO: flags.autoFight 为历史遗留字段（实际用 area.autoFight），存档兼容保留
        fastBattle: false, battleSpeed: 1, tactic: 'normal', healAt: 35,
        autoTalis: false, sellQuality: 0,
        autoEquip: false, autoPlant: false, riskBreak: false, theme: '',
        logFold: false,  // 日志栏折叠态（持久化，进游戏时由 enterGame 恢复 body.logfold）
        sound: false     // 音效开关（持久化，刷新后由 enterGame/afterLoad 恢复到 G.fx.sound）
      },
      stats: {
        kill: 0, boss: 0, death: 0, alchemy: 0, harvest: 0, event: 0,
        online: 0, maxLevel: 0, maxPower: 0, enhanceMax: 0, goodEquip: 0, skillLvMax: 0,
        dmg: 0, sweep: 0, killStreakMax: 0, worldBoss: 0, refine: 0, daily: 0
      },
      daily: { sign: 0, signDay: 0, salary: 0, active: 0, activeGot: {}, worldBoss: 0 },
      battle: null,
      event: { next: U.now() + 60000, cur: null },
      log: [],
      day: new Date().toDateString()
    };

    // 本命五行
    st.hero.elem = root.id === 'hundun' ? '混沌'
      : (root.id === 'bianyi' ? U.pick(D.VARIANT_ELEMS) : U.pick(D.ELEMENTS));

    // 出生赠送
    st.res.stone = 500 + (bg.mod.startStone || 0);
    st.res.stoneTotal = st.res.stone;
    st.bag['p_liao#1'] = 5;
    st.bag['p_juqi#1'] = 3;

    // 初始功法
    st.skills.learned['s_jianqi'] = { lv: 1, exp: 0 };
    st.skills.actives = ['s_jianqi'];
    st.skills.learned['p_tuna'] = { lv: 1, exp: 0 };
    st.skills.passive = 'p_tuna';
    if (bg.mod.startSkill) {
      const extra = ['p_wuxin', 'p_jiansha', 'p_xingyi'];
      const id = U.pick(extra);
      st.skills.learned[id] = { lv: 1, exp: 0 };
    }
    if (bg.mod.startBook) st.bag['book1'] = (st.bag['book1'] || 0) + 2;

    // 洞府初始
    st.home.buildings['juling'] = { lv: 1, finishAt: 0 };
    st.home.buildings['lintian'] = { lv: 1, finishAt: 0 };
    st.farm.plots = [{ seed: null, readyAt: 0 }];

    G.state = st;
    if (G.core) G.core.invalidateStats();   // 存档整体替换，属性缓存失效
    // 功法最高等级写入点（原由 stats() 副作用维护，stats() 已改为纯函数）
    st.stats.skillLvMax = Object.keys(st.skills.learned).reduce((m, id) => Math.max(m, st.skills.learned[id].lv), st.stats.skillLvMax || 0);
    // 初始化满血满法力（否则开局 0 血，一进战斗即判定重伤）
    if (G.core) {
      const s0 = G.core.stats();
      st.hero.hp = s0.hpMax;
      st.hero.mp = s0.mpMax;
      st.stats.maxPower = s0.power;
    }
    U.log(`道友 <b>${U.esc(st.hero.name)}</b> 踏入仙途，灵根：<b>${root.name}</b>，体质：<b>${body.name}</b>`, 'good');
    U.log('提示：先在「修炼」页打坐积累修为，修为满后突破境界。', 'sys');
    return st;
  };

  /** 补全旧存档缺失字段 */
  S.migrate = function (st) {
    const def = {
      v: VERSION, res: { stone: 0, stoneTotal: 0, contrib: 0, fate: 0 },   // TODO: contrib/fate 为历史遗留字段，存档兼容保留
      bag: {}, equip: {}, storage: [],
      skills: { learned: {}, actives: [], passive: null },   // TODO: passive 为历史遗留字段，存档兼容保留
      sect: { id: null, rank: 0, contrib: 0, tasks: [], taskDay: 0, joined: 0 },
      home: { buildings: {} }, farm: { plots: [] },
      pet: { list: [], active: -1 },
      area: { idx: 0, mob: 0, autoFight: false, boss: false, kills: 0, unlocked: 1, bossDown: {} },
      ach: { done: {} }, rebirth: { count: 0, points: 0, bonus: { qi: 0, atk: 0, hp: 0, stone: 0, exp: 0 } },
      craft: { alchLv: 1, alchExp: 0 },
      buffs: {}, rivals: { beaten: {}, cd: 0 }, flags: { autoBreak: true, autoPill: true, autoSell: false, autoFight: false, fastBattle: false, sound: false, logFold: false },   // TODO: flags.autoFight 为历史遗留字段，存档兼容保留
      stats: { kill: 0, boss: 0, death: 0, alchemy: 0, harvest: 0, event: 0, online: 0, maxLevel: 0, maxPower: 0, enhanceMax: 0, goodEquip: 0, skillLvMax: 0 },
      event: { next: 0, cur: null }, log: [], playTime: 0,
      day: new Date().toDateString(),
      daily: { sign: 0, signDay: 0, salary: 0, active: 0, activeGot: {}, worldBoss: 0 },
      worldBoss: null, quest: { done: {} }
    };
    const merge = (t, s) => {
      for (const k in s) {
        if (t[k] === undefined || t[k] === null) t[k] = U.deepClone(s[k]);
        else if (typeof s[k] === 'object' && !Array.isArray(s[k]) && typeof t[k] === 'object' && !Array.isArray(t[k])) merge(t[k], s[k]);
      }
    };
    merge(st, def);
    if (!st.hero.perm) st.hero.perm = { atk: 0, hp: 0, def: 0, root: 0 };
    // 旧档兼容：历史版本功法 id 中混入过空格（p_jin gang / p_chang sheng）
    const idFix = { 'p_jin gang': 'p_jingang', 'p_chang sheng': 'p_changsheng' };
    if (st.skills && st.skills.learned) {
      for (const oldId in idFix) {
        if (st.skills.learned[oldId]) {
          if (!st.skills.learned[idFix[oldId]]) st.skills.learned[idFix[oldId]] = st.skills.learned[oldId];
          delete st.skills.learned[oldId];
        }
      }
      if (st.skills.passive && idFix[st.skills.passive]) st.skills.passive = idFix[st.skills.passive];
      if (st.skills.actives) st.skills.actives = st.skills.actives.map((x) => idFix[x] || x);
    }
    st.v = VERSION;
    if (G.core) {
      G.core.invalidateStats();   // 存档迁移后属性缓存失效
      // 功法最高等级写入点（原由 stats() 副作用维护，stats() 已改为纯函数）
      if (st.skills && st.skills.learned) {
        st.stats.skillLvMax = Object.keys(st.skills.learned).reduce((m, id) => Math.max(m, st.skills.learned[id].lv || 0), st.stats.skillLvMax || 0);
      }
    }
    return st;
  };

  /** 清理非法数值（NaN / Infinity），避免存档损坏 */
  S.sanitize = function (o, depth) {
    depth = depth || 0;
    if (depth > 8 || o === null || typeof o !== 'object') return o;
    for (const k in o) {
      const v = o[k];
      if (typeof v === 'number') {
        if (!isFinite(v)) o[k] = 0;
      } else if (v && typeof v === 'object') {
        S.sanitize(v, depth + 1);
      }
    }
    return o;
  };

  /** 当前存档槽位（slot1~slot3） */
  S.slot = 'slot1';
  S.loadSlot = function () {
    const s = U.loadFrom('_cur');
    S.slot = s || 'slot1';
    // 旧版本存档迁移（原 main → slot1）
    if (!U.loadFrom('slot1') && U.loadFrom('main')) U.saveTo('slot1', U.loadFrom('main'));
    return S.slot;
  };
  S.setSlot = function (name) {
    if (G.state) S.save();
    S.slot = name;
    U.saveTo('_cur', name);
    if (!S.load()) {
      if (G.state) { S.save(); return 'copy'; }
      return 'empty';
    }
    return 'loaded';
  };
  S.slotInfo = function (name) {
    const d = U.loadFrom(name);
    if (!d || !d.hero) return null;
    return { name: d.hero.name, level: d.hero.level, time: d.lastTick };
  };

  S.save = function () {
    if (!G.state) return;
    G.state.lastTick = U.now();
    const data = U.deepClone(G.state);
    data.log = [];
    S.sanitize(data);
    U.saveTo(S.slot, data);
  };
  S.load = function () {
    const d = U.loadFrom(S.slot);
    if (!d) return null;
    try {
      G.state = S.migrate(d);
      return G.state;
    } catch (e) {
      console.error(e);
      return null;
    }
  };
  S.has = function () {
    return !!U.loadFrom(S.slot);
  };
  S.reset = function () {
    U.removeSave(S.slot);
    G.state = null;
  };

  S.export = function () {
    if (!G.state) return '';
    const d = U.deepClone(G.state);
    d.log = [];
    return btoa(unescape(encodeURIComponent(JSON.stringify(d))));
  };
  S.import = function (txt) {
    try {
      const json = decodeURIComponent(escape(atob(txt.trim())));
      const d = JSON.parse(json);
      if (!d.hero) throw new Error('数据无效');
      G.state = S.migrate(d);
      S.save();
      return true;
    } catch (e) {
      U.toast('导入失败：' + e.message, 'bad');
      return false;
    }
  };

  /** 每日重置 */
  S.dailyCheck = function () {
    const st = G.state;
    const today = new Date().toDateString();
    if (st.day !== today) {
      st.day = today;
      st.daily.active = 0;
      st.daily.activeGot = {};
      st.daily.worldBoss = 0;
      st.worldBoss = null;
      if (st.sect.id) G.world.rollSectTasks();
      U.log('新的一天开始了：宗门任务、每日活跃与世界妖魔均已刷新。', 'sys');
    }
  };
})();
