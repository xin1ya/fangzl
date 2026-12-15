/* ============================================================
 *  battle.js : 自动战斗 / 挂机历练 / 掉落 / 秘境
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core;
  const B = (G.battle = {});

  const TICK = 0.6; // 每回合秒数

  /* ---------- 怪物属性生成 ---------- */
  B.mobOf = function (areaIdx, mobIdx, boss) {
    const A = D.AREAS[areaIdx];
    const base = areaIdx * 4;
    const refAtk = 15 * Math.pow(1.72, base);
    const refDef = 300 * Math.pow(1.62, base);
    const m = boss ? 2.2 : mobIdx;
    const nm = boss ? A.boss : A.mobs[mobIdx];
    return {
      name: nm[0], img: nm[1],
      hpMax: Math.floor(refAtk * (boss ? 30 : 5 + m * 2.6)),
      atk: refAtk * (boss ? 0.85 : 0.26 + m * 0.10),
      def: refDef * (boss ? 1.3 : 0.45 + m * 0.2),
      defScale: C.defScale(base + 2),
      exp: D.needExp(base) * (boss ? 0.10 : 0.010 + m * 0.005),
      stone: 40 * Math.pow(2.35, areaIdx) * (boss ? 12 : 1 + m * 0.6),
      area: areaIdx, mob: mobIdx, boss: !!boss
    };
  };

  B.recommendPower = function (areaIdx) {
    const b = C.baseStats(areaIdx * 4);
    return Math.floor(b.atk * 12 + b.def * 4 + b.hp * 0.6);
  };

  /** 解锁到第 N 区：需境界达到 + 已击败前一区首领 */
  B.maxArea = function () {
    const st = G.state;
    if (!st.area.bossDown) st.area.bossDown = {};
    let unl = 1;
    for (let i = 1; i < D.AREAS.length; i++) {
      if (st.hero.level >= i * 4 && st.area.bossDown[i - 1]) unl = i + 1;
      else break;
    }
    st.area.unlocked = Math.max(st.area.unlocked || 1, unl);
    return st.area.unlocked - 1;
  };
  /** 尚未解锁的原因 */
  B.lockReason = function (i) {
    const st = G.state;
    if (!st.area.bossDown) st.area.bossDown = {};
    if (st.hero.level < i * 4) return '需修为达到 ' + D.levelName(i * 4);
    if (!st.area.bossDown[i - 1]) return '需击败【' + D.AREAS[i - 1].boss[0] + '】';
    return '';
  };

  /* ---------- 战斗控制 ---------- */
  B.start = function (areaIdx, mobIdx, boss) {
    const st = G.state;
    if (areaIdx > B.maxArea()) {
      U.toast('该区域尚未解锁', 'bad');
      return;
    }
    st.area.idx = areaIdx; st.area.mob = mobIdx; st.area.boss = !!boss;
    B.spawn();
    U.log(`你进入 <b>${D.AREAS[areaIdx].name}</b>，开始历练。`, 'sys');
  };

  B.spawn = function (keepStreak) {
    const st = G.state;
    const mob = B.mobOf(st.area.idx, st.area.mob, st.area.boss);
    st.battle = {
      e: mob, ehp: mob.hpMax, acc: 0, cd: {}, stun: 0,
      round: 0, hitTaken: 0, dmgDone: 0,
      mode: 'normal', wave: 0,
      // 同一片区域连续刷怪时保留连杀数，否则连杀永远停在 1
      streak: keepStreak ? ((st.battle && st.battle.streak) || 0) : 0,
      dead: false, respawn: 0
    };
    st.area.autoFight = true;
    // 优化：同区连续刷怪的换怪重绘与击杀节流合并；手动开怪/换区仍立即重绘
    G.ui && G.ui.dirty('all', keepStreak ? 'kill' : undefined);
  };

  B.stop = function () {
    const st = G.state;
    st.area.autoFight = false;
    st.battle = null;
    G.ui && G.ui.dirty('all');
  };

  /* ---------- 伤害计算 ---------- */
  function calcDmg(atk, def, defScale, crit, critd) {
    const red = U.clamp(def / (def + defScale), 0, 0.85);
    let d = atk * (1 - red);
    let isCrit = false;
    if (Math.random() < crit) { d *= critd; isCrit = true; }
    d *= U.rnd(0.9, 1.1);
    return { d: Math.max(1, Math.floor(d)), crit: isCrit };
  }

  /** 每回合实际秒数：档位按钮 × 加速开关（离线结算与挂机估算统一用此口径） */
  B.roundSec = function () {
    const f = G.state.flags;
    return TICK / ((f.battleSpeed || 1) * (f.fastBattle ? 2 : 1));
  };

  /* ---------- 每帧推进 ---------- */
  B.update = function (dt) {
    const st = G.state;
    if (!st.area.autoFight || !st.battle) return;
    const bt = st.battle;
    if (bt.dead) {
      bt.respawn -= dt;
      if (bt.respawn <= 0) {
        if (bt.mode === 'secret') B.secretNext(); else B.spawn(true);
      }
      return;
    }
    // 战斗速度：档位按钮 × 加速开关（此前 fastBattle 开关对实际战斗完全无效）
    const speed = B.roundSec();
    bt.acc += dt;
    let guard = 0;
    while (bt.acc >= speed && guard++ < 12) {
      bt.acc -= speed;
      B.round();
      if (bt.dead) break;
    }
  };

  B.round = function () {
    const st = G.state, bt = st.battle;
    if (!bt || bt.dead) return;
    const s = C.stats();
    bt.round++;

    // 危险时自动服丹（阈值可由战术/滑块调整）
    // 注意：只吃疗伤丹——九转金丹是永久属性丹，误吃既治不了伤还会白白消耗
    const tactic = st.flags.tactic || 'normal';
    const healAt = (st.flags.healAt || 35) / 100 * (tactic === 'safe' ? 1.4 : tactic === 'aggro' ? 0.55 : 1);
    if (st.flags.autoPill && st.hero.hp < s.hpMax * Math.min(0.9, healAt)) {
      const key = G.items.findPillKey('p_liao', true);
      if (key) G.items.usePill(key, true);
    }
    // 自动使用符箓（攻击/暴击）
    if (st.flags.autoTalis && st.hero.level >= 8) {
      const ta = G.items.findPillKey('talis_atk', true);
      if (ta) G.items.usePill(ta, true);
      const tc = G.items.findPillKey('talis_crit', true);
      if (tc) G.items.usePill(tc, true);
    }

    // 玩家出手
    let mult = 1, used = null, stunAdd = 0;
    const acts = st.skills.actives.map((id) => D.SKILL_MAP[id]).filter((x) => x && x.type === 'active');
    acts.sort((a, b) => b.dmg - a.dmg);
    for (const sk of acts) {
      const cdKey = sk.id;
      const cdLeft = bt.cd[cdKey] || 0;
      if (cdLeft > 0) { bt.cd[cdKey] = cdLeft - 1; continue; }
      const sklv = (st.skills.learned[sk.id] || { lv: 1 }).lv;
      const cost = sk.cost * (1 + 0.15 * (sklv - 1));
      if (st.hero.mp < cost) continue;
      st.hero.mp -= cost;
      bt.cd[cdKey] = sk.cd;
      mult = sk.dmg * (0.7 + 0.3 * C.skillFactor(sklv));
      used = sk;
      if (sk.stun) stunAdd = sk.stun;
      G.skillExp(sk.id, 1);
      break;
    }
    // 境界压制 + 五行克制 + 杀意
    const mobLv = st.area.idx * 4 + 2;
    const supp = U.clamp((st.hero.level - mobLv) * 0.02, -0.15, 0.30);
    const eb = D.elemBonus(st.hero.elem, D.AREA_ELEM[st.area.idx] || '土');
    const streakB = Math.min(0.20, (bt.streak || 0) * 0.02);
    // 神通·剑心通明：每 8 回合必暴击
    const forceCrit = st.hero.level >= 8 && bt.round % 8 === 0;
    const r1 = calcDmg(s.atk * mult * (1 + supp) * (1 + eb) * (1 + streakB), bt.e.def, bt.e.defScale,
      forceCrit ? 1 : s.crit, s.critd);
    bt.ehp -= r1.d; bt.dmgDone += r1.d;
    st.stats.dmg = (st.stats.dmg || 0) + r1.d;
    // 神通·大道无形：附加 12% 真实伤害
    if (st.hero.level >= 48) {
      const td = Math.floor(r1.d * 0.12);
      bt.ehp -= td; st.stats.dmg += td;
    }
    G.fx && G.fx.hitEnemy(r1.d, r1.crit, used ? used.name : null);

    if (s.lifesteal > 0) {
      const heal = Math.floor(r1.d * s.lifesteal);
      st.hero.hp = Math.min(s.hpMax, st.hero.hp + heal);
    }

    if (bt.ehp <= 0) { B.win(); return; }

    // 怪物出手（可能被眩晕）
    if (stunAdd > 0 && U.chance(0.7)) {
      bt.stun = stunAdd;
      G.fx && G.fx.hitEnemy(0, false, '冰冻！');
    }
    if (bt.stun > 0) {
      bt.stun--;
    } else {
      // 神通·五行遁术：8% 完全闪避
      if (st.hero.level >= 24 && U.chance(0.08)) {
        G.fx && G.fx.hitPlayer(0, false);
        U.floatAt(U.$('#heroAvatarImg') || U.$('.hero-avatar'), '闪避', 'gold', 0, 0);
      } else {
        let d2 = calcDmg(bt.e.atk, s.def, s.defScale, 0.05, 1.5).d;
        // 神通·真元护体：残血减伤 30%
        if (st.hero.level >= 16 && st.hero.hp < s.hpMax * 0.3) d2 = Math.floor(d2 * 0.7);
        st.hero.hp -= d2;
        bt.hitTaken += d2;
        G.fx && G.fx.hitPlayer(d2, false);
        if (st.hero.hp <= 0) { B.lose(); return; }
      }
    }

    // 回复
    if (s.regen > 0) st.hero.hp = Math.min(s.hpMax, st.hero.hp + s.hpMax * s.regen);
    st.hero.mp = Math.min(s.mpMax, st.hero.mp + s.mpMax * 0.03);
    G.ui && G.ui.dirty('battle');
  };

  /* ---------- 胜负 ---------- */
  B.win = function () {
    const st = G.state, bt = st.battle;
    const e = bt.e;
    st.stats.kill++;
    if (e.boss) st.stats.boss++;

    const s = C.stats();
    C.addExp(e.exp * s.exp);
    const stone = e.stone * s.stone;
    C.addStone(stone);
    G.fx && G.fx.kill(U.fmt(stone));

    // 连杀 / 神通·阴阳轮转
    bt.streak = (bt.streak || 0) + 1;
    if (bt.streak > (st.stats.killStreakMax || 0)) st.stats.killStreakMax = bt.streak;
    if (st.hero.level >= 40) st.hero.hp = Math.min(s.hpMax, st.hero.hp + s.hpMax * 0.12);
    G.world.addActive(e.boss ? 12 : 1);

    // 掉落
    const drops = [];
    const luck = 1 + s.luck * 0.02;
    // 灵草
    if (U.chance(0.45 * luck)) {
      const gi = U.clamp(Math.floor(st.area.idx / 1.5) + U.rndInt(0, 1), 0, 9);
      const id = 'grass' + U.clamp(gi + 1, 1, 10);
      const n = U.rndInt(1, 2);
      G.items.add(id, n); drops.push(D.ITEMS[id].name + '×' + n);
    }
    // 矿石（本阶或低一阶）
    if (U.chance(0.25 * luck)) {
      const base = U.clamp(Math.floor(st.area.idx / 3), 0, 4);
      const idx = U.chance(0.55) ? base : Math.max(0, base - 1);
      const id = ['ore1', 'ore2', 'ore3', 'ore4', 'ore5'][idx];
      G.items.add(id, U.rndInt(1, 2)); drops.push(D.ITEMS[id].name);
    }
    // 灵石碎片（洞府建造材料，全区域掉落）
    if (U.chance(0.3 * luck)) {
      const n = U.rndInt(1, 2 + Math.floor(st.area.idx / 4));
      G.items.add('stone1', n); drops.push(D.ITEMS.stone1.name + '×' + n);
    }
    // 妖兽材料
    if (U.chance(0.35 * luck)) {
      const pool = ['drop1', 'drop2', 'drop3', 'drop4', 'drop5', 'drop6'];
      const id = pool[U.clamp(Math.floor(st.area.idx / 2.5), 0, pool.length - 1)];
      G.items.add(id, U.rndInt(1, 3)); drops.push(D.ITEMS[id].name);
    }
    // 装备
    const eqChance = (e.boss ? 0.7 : 0.10) * luck;
    if (U.chance(eqChance)) {
      const it = G.items.rollEquip(st.area.idx * 4 + (e.boss ? 2 : 0), e.boss ? 1 : 0);
      G.items.addEquip(it);
      drops.push(`【${D.QUALITY[it.q].name}】${it.name}`);
    }
    // 功法残卷
    if (U.chance((e.boss ? 0.20 : 0.025) * luck)) {
      const id = U.pick(['book1', 'book2', 'book3']);
      G.items.add(id, 1); drops.push(D.ITEMS[id].name);
    }
    // 秘境钥匙
    if (e.boss && U.chance(0.35 * luck)) {
      G.items.add('key1', 1); drops.push(D.ITEMS.key1.name);
    }
    // 灵兽蛋
    if (e.boss && U.chance(0.10 * luck)) {
      const p = U.pick(D.PETS);
      G.world.addPet(p.id);
      drops.push('灵兽蛋·' + p.name);
    }
    // 灵玉：镶嵌系统来源之一，首领专属，区域越深概率越高
    if (e.boss && U.chance((0.12 + st.area.idx * 0.01) * luck)) {
      const g = U.pick(['gem_atk', 'gem_hp', 'gem_def', 'gem_crit']);
      G.items.add(g, 1); drops.push(D.ITEMS[g].name);
    }
    // 宗门任务进度 / 灵兽经验
    G.world.taskProgress('kill', 1);
    G.world.petExp(e.exp * 0.05 * (e.boss ? 4 : 1));

    if (e.boss) {
      if (!st.area.bossDown) st.area.bossDown = {};
      st.area.bossDown[st.area.idx] = (st.area.bossDown[st.area.idx] || 0) + 1;
      const before = st.area.unlocked || 1;
      B.maxArea();
      if ((st.area.unlocked || 1) > before) {
        U.log(`<b class="c-gold">【新区域解锁】</b>${D.AREAS[st.area.unlocked - 1].name} 已向你敞开！`, 'gold');
      }
      U.log(`<b class="c-gold">【击败首领】</b>${e.name} 被你斩于道下！修为 +${U.fmt(e.exp)}，灵石 +${U.fmt(stone)}`, 'good');
      U.toast('击败首领 ' + e.name + '！', 'good');
      st.area.boss = false;
    } else if (st.stats.kill % 10 === 0) {
      U.log(`斩杀 ${e.name}（累计 ${st.stats.kill} 只）修为 +${U.fmt(e.exp)} 灵石 +${U.fmt(stone)}${drops.length ? '，掉落：' + drops.join('、') : ''}`, 'kill');
    }
    if (drops.length && e.boss) U.log('战利品：' + drops.join('、'), 'item');

    G.world.taskProgress('boss', e.boss ? 1 : 0);
    G.world.checkAch();
    bt.dead = true;
    bt.respawn = 0.5 / (st.flags.battleSpeed || 1);

    // 秘境推进
    if (bt.mode === 'secret') {
      bt.wave++;
      if (bt.wave >= (bt.waves || 10)) { B.secretReward(); return; }
    }
    // 优化：击杀驱动的全量重绘走合并节流（高速挂机时每秒多次整页重建是热点）
    G.ui && G.ui.dirty('all', 'kill');
  };

  B.lose = function () {
    const st = G.state, bt = st.battle;
    st.stats.death++;
    st.hero.xinmo = Math.min(100, (st.hero.xinmo || 0) + 4);
    const s = C.stats();
    st.hero.hp = Math.max(1, Math.floor(s.hpMax * 0.3));
    st.hero.mp = s.mpMax;
    const loseExp = C.needExp(st.hero.level) * 0.05;
    st.hero.exp = Math.max(0, st.hero.exp - loseExp);
    bt.streak = 0;
    C.invalidateStats();   // 战败心魔上升（影响属性阈值），缓存失效
    // 秘境中战败即视为挑战失败并中断，避免"无限送死刷秘境"
    if (bt.mode === 'secret') {
      const d = B.SECRET_DIFF[bt.diff || 0];
      const reached = bt.wave || 0;
      st.battle = null;
      st.area.autoFight = false;
      U.log(`<b class="c-bad">【秘境失败】</b>你在第 ${reached + 1} 波被 ${bt.e.name} 击退，${d.name}秘境挑战中断，钥匙不予返还。`, 'bad');
      U.toast('秘境挑战失败', 'bad');
      G.world.checkAch();
      G.ui && G.ui.dirty('all');
      return;
    }
    bt.dead = true;
    bt.respawn = 3;
    const rec = B.recommendPower(st.area.idx);
    const tip = s.power < rec ? '（战力低于本区推荐值，建议强化装备、提升境界或换回低级区域）' : '（可尝试首领以外的目标，或提升装备强化等级）';
    U.log(`<b class="c-bad">【重伤】</b>你被 ${bt.e.name} 击败，损失部分修为，原地调息 3 秒。${tip}`, 'bad');
    U.toast('战败！正在调息…', 'bad');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };

  /* ---------- 扫荡（碾压区域快速结算） ---------- */
  B.canSweep = function () {
    const st = G.state, s = C.stats();
    return s.power >= B.recommendPower(st.area.idx) * 2;
  };
  B.sweep = function (n) {
    const st = G.state;
    if (!B.canSweep()) { U.toast('战力需达到推荐值的 2 倍才能扫荡', 'bad'); return; }
    if (st.flags.sweepCd && st.flags.sweepCd > U.now()) {
      U.toast('扫荡冷却中：' + U.fmtTime((st.flags.sweepCd - U.now()) / 1000), 'bad'); return;
    }
    st.flags.sweepCd = U.now() + 10000;
    const s = C.stats();
    const boss = st.area.boss;
    const mob = B.mobOf(st.area.idx, st.area.mob, boss);
    let exp = 0, stone = 0, herb = 0, ore = 0, drop = 0, eq = 0, keys = 0;
    for (let i = 0; i < n; i++) {
      exp += mob.exp; stone += mob.stone;
      if (U.chance(0.45)) herb += U.rndInt(1, 2);
      if (U.chance(0.25)) ore += U.rndInt(1, 2);
      if (U.chance(0.35)) drop += U.rndInt(1, 3);
      if (U.chance(boss ? 0.7 : 0.10)) eq++;
      if (boss && U.chance(0.35)) keys++;
    }
    C.addExp(exp * 0.9 * s.exp);
    C.addStone(stone * s.stone);
    st.stats.kill += n;
    st.stats.sweep = (st.stats.sweep || 0) + n;
    if (boss) {
      st.stats.boss += n;
      G.world.taskProgress('boss', n);
      if (!st.area.bossDown) st.area.bossDown = {};
      st.area.bossDown[st.area.idx] = (st.area.bossDown[st.area.idx] || 0) + n;
      const before = st.area.unlocked || 1;
      B.maxArea();
      if ((st.area.unlocked || 1) > before) {
        U.log(`<b class="c-gold">【新区域解锁】</b>${D.AREAS[st.area.unlocked - 1].name} 已向你敞开！`, 'gold');
      }
    }
    if (herb) G.items.add('grass' + U.clamp(U.clamp(Math.floor(st.area.idx / 1.5), 0, 9) + 1, 1, 10), herb);
    if (ore) G.items.add(['ore1', 'ore2', 'ore3', 'ore4', 'ore5'][U.clamp(Math.floor(st.area.idx / 3), 0, 4)], ore);
    if (drop) G.items.add(U.pick(['drop1', 'drop2', 'drop3', 'drop4']), drop);
    for (let i = 0; i < Math.min(10, eq); i++) G.items.addEquip(G.items.rollEquip(st.area.idx * 4 + (boss ? 2 : 0), boss ? 1 : 0));
    if (keys) G.items.add('key1', keys);
    G.world.taskProgress('kill', n);
    G.world.petExp(mob.exp * 0.05 * n);
    G.world.addActive(Math.min(20, Math.ceil(n / 5)));
    U.log(`<b class="c-gold">【扫荡 ×${n}】</b>${D.AREAS[st.area.idx].name} · ${mob.name}：修为 +${U.fmt(exp * s.exp)}，灵石 +${U.fmt(stone * s.stone)}${eq ? '，装备 ×' + eq : ''}${keys ? '，秘境钥匙 ×' + keys : ''}`, 'good');
    U.toast(`扫荡完成 ×${n}`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };

  /* ---------- 秘境 ---------- */
  B.SECRET_DIFF = [
    { name: '普通', cost: 1, mul: 1.0, waves: 10 },
    { name: '精英', cost: 2, mul: 2.6, waves: 10 },
    { name: '地狱', cost: 3, mul: 6.5, waves: 12 }
  ];
  B.startSecret = function (diff) {
    const st = G.state;
    const d = B.SECRET_DIFF[diff || 0];
    if (!G.items.has('key1', d.cost)) { U.toast('需要 ' + d.cost + ' 枚秘境钥匙', 'bad'); return; }
    G.items.remove('key1', d.cost);
    st.battle = { e: null, wave: 0, mode: 'secret', diff: diff || 0, waves: d.waves, acc: 0, cd: {}, stun: 0, round: 0, dead: true, respawn: 0, streak: 0 };
    st.area.autoFight = true;
    U.log(`你消耗 ${d.cost} 枚秘境钥匙，踏入【${d.name}】秘境，将连续迎战 ${d.waves} 波妖魔！`, 'gold');
    B.secretNext();
  };
  B.secretNext = function () {
    const st = G.state;
    const d = B.SECRET_DIFF[st.battle.diff || 0];
    const idx = U.clamp(st.area.idx + 1, 0, D.AREAS.length - 1);
    const mob = B.mobOf(idx, U.rndInt(0, 2), false);
    mob.hpMax = Math.floor(mob.hpMax * 1.3 * d.mul);
    mob.atk *= 1 + (d.mul - 1) * 0.5;
    mob.exp *= 1.5 * d.mul; mob.stone *= 1.5 * d.mul;
    mob.name = '【' + d.name + '】秘境妖魔·' + mob.name;
    st.battle.e = mob;
    st.battle.ehp = mob.hpMax;
    st.battle.dead = false;
    G.ui && G.ui.dirty('all', 'kill');   // 优化：秘境波次推进与击杀节流合并
  };
  B.secretReward = function () {
    const st = G.state;
    const diff = st.battle ? (st.battle.diff || 0) : 0;
    st.battle = null;
    st.area.autoFight = false;
    const s = C.stats();
    const d = B.SECRET_DIFF[diff];
    const stone = 500 * Math.pow(2.5, st.area.idx) * s.stone * d.mul;
    C.addStone(stone);
    for (let i = 0; i <= diff; i++) {
      G.items.addEquip(G.items.rollEquip(st.area.idx * 4 + 3, 2 + diff));
    }
    G.items.add(U.pick(['book1', 'book2', 'book3']), 1 + diff);
    if (diff >= 2) G.items.add('tea', 2);
    G.world.addActive(15 + diff * 10);
    U.log(`<b class="c-gold">【${d.name}秘境通关】</b>获得灵石 ${U.fmt(stone)}、${diff + 1} 件高阶装备与功法残卷 ×${1 + diff}！`, 'good');
    U.toast('秘境通关！', 'good');
    G.ui && G.ui.dirty('all');
  };
})();
