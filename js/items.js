/* ============================================================
 *  items.js : 背包 / 装备 / 丹药 / 炼丹 / 强化 / 坊市
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core;
  const IT = (G.items = {});

  let uidSeq = 1;
  const AFX_POOL = ['atkP', 'hpP', 'defP', 'crit', 'critd', 'dodge', 'lifesteal', 'luck'];
  function rollAfx(q, bonusSlots) {
    const qd = D.QUALITY[q];
    const arr = [];
    const n = qd.extra + bonusSlots + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const k = U.pick(AFX_POOL);
      let v;
      if (k === 'atkP' || k === 'hpP' || k === 'defP') v = U.rnd(0.04, 0.17) * (1 + q * 0.25);
      else if (k === 'crit') v = U.rnd(0.01, 0.055) * (1 + q * 0.2);
      else if (k === 'critd') v = U.rnd(0.05, 0.28) * (1 + q * 0.2);
      else if (k === 'dodge') v = U.rnd(0.005, 0.032);
      else if (k === 'lifesteal') v = U.rnd(0.005, 0.028);
      else v = U.rndInt(1, 5);
      arr.push({ k, v });
    }
    return arr;
  }
  IT.AFX_LABEL = {
    atkP: '攻击', hpP: '生命', defP: '防御', crit: '暴击率',
    critd: '暴伤', dodge: '闪避', lifesteal: '吸血', luck: '气运'
  };
  IT.afxText = function (a) {
    const v = a.k === 'luck' ? '+' + Math.round(a.v) : (a.k === 'crit' || a.k === 'critd' || a.k === 'dodge' || a.k === 'lifesteal' ? '+' + (a.v * 100).toFixed(1) + '%' : '+' + (a.v * 100).toFixed(1) + '%');
    return IT.AFX_LABEL[a.k] + ' ' + v;
  };

  /* ================= 背包 ================= */
  IT.add = function (id, n) {
    const st = G.state;
    n = n || 1;
    st.bag[id] = (st.bag[id] || 0) + n;
    G.ui && G.ui.dirty('bag');
    return st.bag[id];
  };
  IT.remove = function (id, n) {
    const st = G.state;
    n = n || 1;
    if ((st.bag[id] || 0) < n) return false;
    st.bag[id] -= n;
    if (st.bag[id] <= 0) delete st.bag[id];
    G.ui && G.ui.dirty('bag');
    return true;
  };
  IT.has = (id, n) => (G.state.bag[id] || 0) >= (n || 1);
  IT.count = (id) => G.state.bag[id] || 0;
  IT.plainName = function (key) {
    const p = key.split('#');
    const it = D.ITEMS[p[0]];
    if (!it) return key;
    return (p[1] !== undefined ? D.PILL_Q[+p[1]].name : '') + it.name;
  };
  IT.name = function (key) {
    const p = key.split('#');
    const it = D.ITEMS[p[0]];
    if (!it) return key;
    if (p[1] !== undefined) return `<span style="color:${D.PILL_Q[+p[1]].color}">${D.PILL_Q[+p[1]].name}</span>${it.name}`;
    return it.name;
  };
  IT.iconOf = function (key) {
    const it = D.ITEMS[key.split('#')[0]];
    return it ? it.icon : 'ui_unknown';
  };

  /* ================= 装备 ================= */
  IT.rollEquip = function (level, qBonus) {
    level = Math.max(0, Math.floor(level));
    const slot = U.pick(D.SLOTS);
    const prefix = U.pick(D.EQUIP_PREFIX);
    const r = Math.random() + (qBonus || 0) * 0.22 + level * 0.002;
    let q = 0;
    if (r > 1.35) q = 6; else if (r > 1.15) q = 5; else if (r > 0.98) q = 4;
    else if (r > 0.82) q = 3; else if (r > 0.62) q = 2; else if (r > 0.34) q = 1;
    q = U.clamp(q + U.rndInt(-1, 1) + (qBonus || 0), 0, D.QUALITY.length - 1);
    const it = {
      uid: 'e' + (uidSeq++) + '_' + Math.floor(Math.random() * 1e6),
      slot: slot.id, name: prefix + '·' + slot.name, pre: prefix,
      q, lv: level, enh: 0, afx: rollAfx(q, 0), sockets: []
    };
    return it;
  };

  IT.addEquip = function (item) {
    const st = G.state;
    if (st.flags.autoSell && item.q <= (st.flags.sellQuality || 0) && item.lv < st.hero.level - 6) {
      C.addStone(IT.sellPrice(item));
      return;
    }
    // 自动穿戴更强装备：换下的旧装备必须回仓库，否则会被静默销毁
    if (st.flags.autoEquip) {
      const cur = st.equip[item.slot];
      if (!cur || IT.equipPower(item) > IT.equipPower(cur)) {
        st.equip[item.slot] = item;
        C.invalidateStats();   // 自动穿戴换装，属性缓存失效
        if (cur) st.storage.push(cur);
        if (item.q >= 4) {
          st.stats.goodEquip++;
          G.world.checkAch();
          U.log(`<b class="c-gold">自动装备：</b>【${D.QUALITY[item.q].name}】${item.name}`, 'item');
        }
        IT.trimStorage();
        G.ui && G.ui.dirty('bag');
        return;
      }
    }
    st.storage.push(item);
    IT.trimStorage();
    if (item.q >= 4) {
      st.stats.goodEquip++;
      G.world.checkAch();
      U.log(`<b class="c-gold">获得稀有装备：</b>【${D.QUALITY[item.q].name}】${item.name}`, 'item');
    }
    G.ui && G.ui.dirty('bag');
  };

  /** 仓库超限时淘汰最差的一件（品质 → 阶数 → 强化） */
  IT.trimStorage = function () {
    const st = G.state;
    while (st.storage.length > 240) {
      let worst = 0;
      for (let i = 1; i < st.storage.length; i++) {
        const a = st.storage[i], b = st.storage[worst];
        if (a.q < b.q || (a.q === b.q && a.lv < b.lv) || (a.q === b.q && a.lv === b.lv && a.enh < b.enh)) worst = i;
      }
      st.storage.splice(worst, 1);
    }
  };

  IT.sellPrice = function (item) {
    return Math.floor(60 * Math.pow(1.55, item.lv) * D.QUALITY[item.q].mult * (1 + item.enh * 0.1));
  };
  /** 装备战力贡献，用于横向比较 */
  IT.equipPower = function (item) {
    if (!item) return 0;
    const v = C.equipBase(item);
    return Math.floor(v.atk * 12 + v.def * 4 + v.hp * 0.6);
  };
  IT.findEquip = function (uid) {
    const st = G.state;
    let it = st.storage.find((x) => x.uid === uid);
    if (it) return it;
    for (const s in st.equip) if (st.equip[s] && st.equip[s].uid === uid) return st.equip[s];
    return null;
  };

  IT.equip = function (uid) {
    const st = G.state;
    const idx = st.storage.findIndex((x) => x.uid === uid);
    if (idx < 0) return;
    const it = st.storage[idx];
    const old = st.equip[it.slot];
    st.storage.splice(idx, 1);
    st.equip[it.slot] = it;
    if (old) st.storage.push(old);
    C.invalidateStats();   // 穿戴装备，属性缓存失效
    U.log(`装备上 <b>【${D.QUALITY[it.q].name}】${it.name}</b>`, 'item');
    G.ui && G.ui.dirty('all');
  };
  IT.unequip = function (slot) {
    const st = G.state;
    const it = st.equip[slot];
    if (!it) return;
    st.storage.push(it);
    delete st.equip[slot];
    C.invalidateStats();   // 卸下装备，属性缓存失效
    G.ui && G.ui.dirty('all');
  };

  /** 一键穿戴各部位最优装备（按实际战力贡献而非仅品质排序） */
  IT.equipBest = function () {
    const st = G.state;
    let n = 0;
    for (const sl of D.SLOTS) {
      const cur = st.equip[sl.id];
      const all = st.storage.filter((x) => x.slot === sl.id).concat(cur ? [cur] : []);
      if (!all.length) continue;
      all.sort((a, b) => IT.equipPower(b) - IT.equipPower(a));
      const best = all[0];
      if (!cur || best.uid !== cur.uid) { IT.equip(best.uid); n++; }
    }
    IT.trimStorage();
    U.toast(n > 0 ? `已更换 ${n} 件装备` : '当前已是最佳配置', n > 0 ? 'good' : 'info');
  };

  /* ================= 灵玉镶嵌 ================= */
  IT.GEMS = {
    gem_atk: { k: 'atkP', v: 0.12 },
    gem_hp: { k: 'hpP', v: 0.15 },
    gem_def: { k: 'defP', v: 0.14 },
    gem_crit: { k: 'crit', v: 0.03 }
  };
  IT.MAX_SOCKET = 3;
  IT.punchCost = (item) => Math.floor(800 * Math.pow(1.6, (item.sockets || []).length) * (1 + item.lv * 0.2));
  IT.punch = function (uid) {
    const it = IT.findEquip(uid);
    if (!it) return;
    if (!it.sockets) it.sockets = [];
    if (it.sockets.length >= IT.MAX_SOCKET) { U.toast('已达最大孔数（3）', 'bad'); return; }
    const cost = IT.punchCost(it);
    const ore = ['ore1', 'ore2', 'ore3', 'ore4', 'ore5'][U.clamp(Math.floor(it.lv / 12), 0, 4)];
    if (!IT.has('stone1', 3)) { U.toast('打孔需要 灵石碎片×3', 'bad'); return; }
    if (!IT.has(ore, 2)) { U.toast('打孔需要 ' + D.ITEMS[ore].name + '×2', 'bad'); return; }
    if (!C.costStone(cost)) { U.toast('灵石不足', 'bad'); return; }
    IT.remove('stone1', 3); IT.remove(ore, 2);
    it.sockets.push(null);
    U.log(`${it.name} 成功开凿第 ${it.sockets.length} 个灵孔`, 'good');
    G.ui && G.ui.dirty('all');
  };
  IT.inlay = function (uid, gemId) {
    const it = IT.findEquip(uid);
    if (!it || !it.sockets) return;
    const idx = it.sockets.indexOf(null);
    if (idx < 0) { U.toast('没有空余的灵孔，请先打孔', 'bad'); return; }
    if (!IT.has(gemId, 1)) { U.toast('没有该灵玉', 'bad'); return; }
    IT.remove(gemId, 1);
    it.sockets[idx] = gemId;
    C.invalidateStats();   // 镶嵌灵玉，属性缓存失效
    U.log(`<b class="c-good">镶嵌成功：</b>${it.name} 嵌入 ${D.ITEMS[gemId].name}`, 'good');
    G.ui && G.ui.dirty('all');
  };
  IT.removeGem = function (uid, idx) {
    const it = IT.findEquip(uid);
    if (!it || !it.sockets || !it.sockets[idx]) return;
    const g = it.sockets[idx];
    it.sockets[idx] = null;
    C.invalidateStats();   // 取下灵玉，属性缓存失效
    IT.add(g, 1);
    U.log(`取下 ${D.ITEMS[g].name}`, 'item');
    G.ui && G.ui.dirty('all');
  };

  /* ================= 装备分解 ================= */
  IT.dismantle = function (uid) {
    const st = G.state;
    const idx = st.storage.findIndex((x) => x.uid === uid);
    if (idx < 0) { U.toast('只能分解仓库中的装备', 'bad'); return; }
    const it = st.storage[idx];
    st.storage.splice(idx, 1);
    const ore = ['ore1', 'ore2', 'ore3', 'ore4', 'ore5'][U.clamp(Math.floor(it.lv / 12), 0, 4)];
    const n = 1 + Math.floor(it.q * 0.8) + Math.floor(it.enh / 2);
    IT.add(ore, n);
    IT.add('stone1', 2 + it.q);
    // 灵玉：宝品（q≥3）起必得 1 颗，神品以上（q≥5）再 +1
    if (it.q >= 3) IT.add(U.pick(['gem_atk', 'gem_hp', 'gem_def', 'gem_crit']), 1);
    if (it.q >= 5) IT.add(U.pick(['gem_atk', 'gem_hp', 'gem_def', 'gem_crit']), 1);
    U.log(`分解【${D.QUALITY[it.q].name}】${it.name}，获得 ${D.ITEMS[ore].name}×${n}、灵石碎片×${2 + it.q}`, 'item');
    G.world.addActive(2);
    G.ui && G.ui.dirty('all');
  };
  IT.dismantleJunk = function () {
    const st = G.state;
    const maxQ = st.flags.sellQuality || 0;
    const targets = st.storage.filter((x) => x.q <= maxQ && x.enh === 0);
    if (!targets.length) { U.toast('没有可分解的装备', 'bad'); return; }
    for (const it of targets.slice(0, 60)) IT.dismantle(it.uid);
    U.toast(`分解了 ${Math.min(60, targets.length)} 件装备`, 'good');
  };

  IT.enhCost = (item) => Math.floor(150 * Math.pow(1.45, item.enh) * (1 + item.lv * 0.3));
  IT.enhRate = (item) => U.clamp(0.95 - item.enh * 0.035, 0.2, 0.95);
  IT.enhOre = (item) => ({
    id: ['ore1', 'ore2', 'ore3', 'ore4', 'ore5'][U.clamp(Math.floor(item.lv / 12), 0, 4)],
    n: 1 + Math.floor(item.enh / 3)
  });
  IT.enhance = function (uid) {
    const st = G.state;
    const it = IT.findEquip(uid);
    if (!it) return;
    if (it.enh >= 20) { U.toast('已达最高强化等级 +20', 'bad'); return; }
    const cost = IT.enhCost(it);
    const ore = IT.enhOre(it);
    if (!IT.has(ore.id, ore.n)) { U.toast('缺少强化材料：' + D.ITEMS[ore.id].name + '×' + ore.n, 'bad'); return; }
    if (!C.costStone(cost)) { U.toast('灵石不足', 'bad'); return; }
    IT.remove(ore.id, ore.n);
    st.stats.refine = (st.stats.refine || 0) + 1;
    if (U.chance(IT.enhRate(it))) {
      it.enh++;
      C.invalidateStats();   // 强化成功，属性缓存失效
      U.log(`<b class="c-good">强化成功！</b>${it.name} → +${it.enh}`, 'good');
      if (it.enh > (st.stats.enhanceMax || 0)) st.stats.enhanceMax = it.enh;
      G.world.checkAch();
      G.world.addActive(3);
    } else {
      U.log(`<b class="c-bad">强化失败</b>，材料损毁，装备无损。`, 'bad');
    }
    G.ui && G.ui.dirty('all');
  };

  /** 连续强化至目标等级（资源不足则停止） */
  IT.enhanceTo = function (uid, target) {
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const it = IT.findEquip(uid);
      if (!it || it.enh >= target || it.enh >= 20) break;
      const ore = IT.enhOre(it);
      if (!IT.has(ore.id, ore.n) || G.state.res.stone < IT.enhCost(it)) break;
      const before = it.enh;
      IT.enhance(uid);
      if (it.enh > before) n++;
    }
    if (n > 0) U.toast(`强化成功 ${n} 次`, 'good');
    else U.toast('资源不足或已达上限', 'bad');
  };

  IT.rerollCost = (item) => Math.floor(400 * Math.pow(1.5, item.lv * 0.25) * D.QUALITY[item.q].mult);
  /** 切换词缀锁定 */
  IT.toggleLock = function (uid, i) {
    const it = IT.findEquip(uid);
    if (!it) return;
    it.lock = (it.lock === i) ? -1 : i;
    G.ui && G.ui.dirty('all');
  };
  IT.reroll = function (uid) {
    const st = G.state;
    const it = IT.findEquip(uid);
    if (!it) return;
    if (!IT.has('stone1', 2)) { U.toast('洗练需要 灵石碎片 ×2', 'bad'); return; }
    if (!C.costStone(IT.rerollCost(it))) { U.toast('灵石不足', 'bad'); return; }
    IT.remove('stone1', 2);
    const locked = it.lock >= 0 && it.afx && it.afx[it.lock] ? it.afx[it.lock] : null;
    it.afx = rollAfx(it.q, 0);
    C.invalidateStats();   // 洗练刷新词缀，属性缓存失效
    if (locked) {
      if (it.afx.length <= it.lock) it.afx.push(locked);
      else it.afx[it.lock] = locked;
    }
    U.log(`${it.name} 洗练完成，词缀已刷新${locked ? '（已保留锁定词缀）' : ''}。`, 'item');
    G.ui && G.ui.dirty('all');
  };

  IT.sellEquip = function (uid) {
    const st = G.state;
    const idx = st.storage.findIndex((x) => x.uid === uid);
    let it = null;
    if (idx >= 0) { it = st.storage[idx]; st.storage.splice(idx, 1); }
    else {
      for (const s in st.equip) if (st.equip[s] && st.equip[s].uid === uid) { it = st.equip[s]; delete st.equip[s]; break; }
      C.invalidateStats();   // 出售的是已穿装备，属性缓存失效
    }
    if (!it) return;
    const p = IT.sellPrice(it);
    C.addStone(p);
    U.log(`出售【${D.QUALITY[it.q].name}】${it.name}，获得灵石 ${U.fmt(p)}`, 'item');
    G.ui && G.ui.dirty('all');
  };

  /* ================= 丹药 ================= */
  IT.findPillKey = function (id, lowest) {
    const st = G.state;
    let best = null, bq = lowest ? 99 : -1;
    for (const k in st.bag) {
      const p = k.split('#');
      if (p[0] === id && (lowest ? +p[1] < bq : +p[1] > bq)) { best = k; bq = +p[1]; }
    }
    return best;
  };
  IT.hasPill = (id) => !!IT.findPillKey(id);

  IT.usePill = function (key, silent) {
    const st = G.state;
    if (!key || !st.bag[key]) return false;
    const p = key.split('#');
    const def = D.PILL_MAP[p[0]];
    if (!def) return false;
    // 丹毒会降低药效（最高 -50%）
    const ds = st.hero.danshu || 0;
    const qm = D.PILL_Q[+p[1] || 0].mult * (1 - Math.min(0.5, ds / 200));
    const s = C.stats();
    const use = def.use;
    const nm = IT.plainName(key);
    if (use.kind === 'exp') {
      const g = C.needExp(st.hero.level) * use.pct * qm;
      C.addExp(g);
      if (!silent) U.log(`服用 ${nm}，修为 +${U.fmt(g)}`, 'good');
    } else if (use.kind === 'hp') {
      st.hero.hp = Math.min(s.hpMax, st.hero.hp + s.hpMax * use.pct * qm);
      if (!silent) U.log(`服用 ${nm}，气血大幅恢复`, 'good');
    } else if (use.kind === 'mp') {
      st.hero.mp = Math.min(s.mpMax, st.hero.mp + s.mpMax * use.pct * qm);
      if (!silent) U.log(`服用 ${nm}，法力大幅恢复`, 'good');
    } else if (use.kind === 'perm') {
      const f = Math.pow(1.4, st.hero.level * 0.25);
      if (use.atk) st.hero.perm.atk += use.atk * qm * f;
      if (use.hp) st.hero.perm.hp += use.hp * qm * f;
      if (use.def) st.hero.perm.def += use.def * qm * f;
      if (use.root) st.hero.perm.root += use.root * qm;
      if (!silent) U.log(`服用 ${nm}，体质与根骨永久提升！`, 'good');
    } else if (use.kind === 'buff') {
      st.buffs[use.buff] = { pct: use.pct * qm, t: use.dur };
      if (!silent) U.log(`服用 ${nm}，获得【${C.buffName(use.buff)}】${U.fmtTime(use.dur)}`, 'good');
    } else if (use.kind === 'cleanse') {
      if (use.danshu) st.hero.danshu = Math.max(0, (st.hero.danshu || 0) - use.danshu * qm);
      if (use.xinmo) st.hero.xinmo = Math.max(0, (st.hero.xinmo || 0) - use.xinmo * qm);
      if (!silent) U.log(`服用 ${nm}，丹毒与心魔得到净化`, 'good');
    }
    if (key.indexOf('talis') === 0) st.stats.talis = (st.stats.talis || 0) + 1;
    IT.remove(key, 1);
    C.invalidateStats();   // 丹药/符箓可能改动永久属性、buff 或丹毒，属性缓存失效
    // 丹药累积丹毒（符箓与净化类除外）；自动服用（silent）只计 35%，避免挂机把自己吃成药渣
    if (def.id !== 'talis_atk' && use.kind !== 'cleanse' && !key.startsWith('talis')) {
      const add = (p[0] === 'p_jindan' ? 3 : 1) * (silent ? 0.35 : 1);
      st.hero.danshu = Math.min(100, (st.hero.danshu || 0) + add);
    }
    G.ui && G.ui.dirty('all');
    return true;
  };

  /* ================= 炼丹 ================= */
  IT.alchNeed = (lv) => Math.floor(100 * Math.pow(1.45, lv - 1));
  IT.alchExp = function (n) {
    const st = G.state;
    st.craft.alchExp += n;
    let up = 0;
    while (st.craft.alchExp >= IT.alchNeed(st.craft.alchLv)) {
      st.craft.alchExp -= IT.alchNeed(st.craft.alchLv);
      st.craft.alchLv++;
      up++;
    }
    if (up) U.log(`<b class="c-gold">炼丹术提升至 ${st.craft.alchLv} 级！</b>`, 'good');
  };
  IT.canCraft = function (r) {
    const st = G.state;
    if (st.craft.alchLv < r.lv) return false;
    for (const m of r.mats) if (IT.count(m[0]) < m[1]) return false;
    return true;
  };
  IT.craftRate = function (r) {
    const st = G.state;
    const s = C.stats();
    return U.clamp(0.45 + st.craft.alchLv * 0.02 + C.buildingLv('danfang') * 0.04 + (s.alch - 1) * 0.5, 0.15, 0.98);
  };
  IT.craft = function (rid, times) {
    const st = G.state;
    const r = D.RECIPES.find((x) => x.id === rid);
    if (!r) return;
    times = times || 1;
    let done = 0;
    for (let i = 0; i < times; i++) {
      if (st.craft.alchLv < r.lv) { U.toast('炼丹术不足（需 ' + r.lv + ' 级）', 'bad'); break; }
      let ok = true;
      for (const m of r.mats) if (IT.count(m[0]) < m[1]) { ok = false; U.toast('材料不足：' + D.ITEMS[m[0]].name, 'bad'); break; }
      if (!ok) break;
      for (const m of r.mats) IT.remove(m[0], m[1]);
      if (U.chance(IT.craftRate(r))) {
        let q = 0;
        const roll = Math.random() + st.craft.alchLv * 0.015 + C.buildingLv('danfang') * 0.02 + C.stats().luck * 0.002;
        if (roll > 1.25) q = 4; else if (roll > 1.0) q = 3; else if (roll > 0.78) q = 2; else if (roll > 0.4) q = 1;
        const bonus = U.chance(0.06 + C.buildingLv('danfang') * 0.02) ? 1 : 0;
        IT.add(r.out + '#' + q, 1 + bonus);
        IT.alchExp(r.exp);
        st.stats.alchemy++;
        G.world.addActive(2);
        done++;
      } else {
        U.log('炼丹失败，材料化为灰烬。', 'bad');
        IT.alchExp(Math.floor(r.exp * 0.3));
      }
    }
    if (done > 0) U.log(`<b class="c-good">炼制成功：</b>${D.ITEMS[r.out].name} ×${done}`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };

  /* ================= 坊市 ================= */
  IT.buy = function (entry, times) {
    times = times || 1;
    const key = entry.item + (entry.q !== undefined ? '#' + entry.q : '');
    if (!C.costStone(entry.price * times)) { U.toast('灵石不足', 'bad'); return; }
    IT.add(key, entry.num * times);
    U.log(`坊市购入 ${IT.plainName(key)} ×${entry.num * times}，花费灵石 ${U.fmt(entry.price * times)}`, 'item');
    G.ui && G.ui.dirty('all');
  };
  IT.sellMat = function (id, n) {
    const it = D.ITEMS[id];
    if (!it) return;
    if (!IT.remove(id, n)) return;
    const p = Math.floor(it.price * 0.4 * n);
    C.addStone(p);
    U.log(`出售 ${it.name} ×${n}，获得灵石 ${U.fmt(p)}`, 'item');
    G.ui && G.ui.dirty('all');
  };
  /** 待清理材料预览（灵石碎片是洞府建造材料，不参与一键清理） */
  IT.junkPreview = function () {
    const st = G.state;
    const out = [];
    let total = 0, cnt = 0;
    for (const k in st.bag) {
      const id = k.split('#')[0];
      const it = D.ITEMS[id];
      if (!it || it.type !== 'mat') continue;
      if (id === 'stone1' || it.sub === 'gem' || it.sub === 'frag') continue;
      if (!(id.startsWith('drop') || id.startsWith('grass') || id.startsWith('ore'))) continue;
      if (it.lv >= Math.max(1, st.hero.level / 6)) continue;
      out.push([id, st.bag[k]]);
      total += Math.floor(it.price * 0.4 * st.bag[k]);
      cnt += st.bag[k];
    }
    return { list: out, total, cnt };
  };
  IT.sellAllJunk = function () {
    const st = G.state;
    const pv = IT.junkPreview();
    if (!pv.cnt) { U.toast('没有可清理的材料', 'bad'); return; }
    for (const [id] of pv.list) delete st.bag[id];
    C.addStone(pv.total);
    U.log(`一键清理 ${pv.cnt} 件低级材料，获得灵石 ${U.fmt(pv.total)}`, 'item');
    G.ui && G.ui.dirty('all');
  };
})();
