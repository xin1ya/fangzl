/* ============================================================
 *  core.js : 属性计算 / 修为 / 突破 / 战力 / 资源
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data;
  const C = (G.core = {});

  /* ---------- 基础成长曲线 ---------- */
  C.baseStats = function (lv) {
    return {
      hp: 120 * Math.pow(1.78, lv),
      mp: 60 * Math.pow(1.62, lv),
      atk: 15 * Math.pow(1.72, lv),
      def: 300 * Math.pow(1.62, lv),
      spd: 1 + lv * 0.05
    };
  };
  /** 减伤系数分母（随等级成长，保证减伤比例稳定） */
  C.defScale = (lv) => 1000 * Math.pow(1.62, lv);

  C.root = () => D.ROOTS.find((r) => r.id === G.state.hero.root) || D.ROOTS[0];
  C.body = () => D.BODIES.find((b) => b.id === G.state.hero.body) || D.BODIES[0];
  C.bg = () => D.BACKGROUNDS.find((b) => b.id === G.state.hero.bg) || D.BACKGROUNDS[0];
  C.sect = () => D.SECTS.find((s) => s.id === G.state.sect.id) || null;
  C.buildingLv = (id) => {
    const b = G.state.home.buildings[id];
    return b ? b.lv : 0;
  };

  /* ---------- 主动技能等级加成系数 ----------
   * 上限 2.0：原为无上限，20 级功法会把加成放大到 4 倍，
   * 与「组内相乘」叠加后会把数值推到失控。 */
  C.SKILL_FACTOR_CAP = 2.0;
  C.skillFactor = (lv) => Math.min(C.SKILL_FACTOR_CAP, 1 + 0.16 * (lv - 1));

  /* ---------- 装备属性 ---------- */
  C.equipBase = function (item) {
    const q = D.QUALITY[item.q];
    const lv = item.lv;
    const m = q.mult;
    const out = { atk: 0, def: 0, hp: 0, mp: 0 };
    const main = D.SLOT_MAP[item.slot].main;
    const vals = {
      atk: 4 * Math.pow(1.72, lv) * m,
      def: 80 * Math.pow(1.62, lv) * m,
      hp: 60 * Math.pow(1.78, lv) * m
    };
    out[main] += vals[main];
    // 副属性：主属性的一半，随机分配
    const others = ['atk', 'def', 'hp'].filter((k) => k !== main);
    for (const k of others) out[k] += vals[k] * 0.35;
    // 强化
    const em = 1 + 0.11 * (item.enh || 0);
    out.atk *= em; out.def *= em; out.hp *= em;
    // 词缀
    if (item.afx) {
      for (const a of item.afx) {
        if (a.k === 'atkP') out.atk *= 1 + a.v;
        else if (a.k === 'hpP') out.hp *= 1 + a.v;
        else if (a.k === 'defP') out.def *= 1 + a.v;
      }
    }
    // 灵玉镶嵌
    const GEMS = G.items && G.items.GEMS;
    if (GEMS && item.sockets) {
      for (const g of item.sockets) {
        const gm = GEMS[g];
        if (!gm) continue;
        if (gm.k === 'atkP') out.atk *= 1 + gm.v;
        else if (gm.k === 'hpP') out.hp *= 1 + gm.v;
        else if (gm.k === 'defP') out.def *= 1 + gm.v;
      }
    }
    return out;
  };

  /* ---------- 全属性汇总 ----------
   * 帧级生成缓存：stats() 是 60fps 主循环的稳定热点（每帧 qiRate/stoneRate/
   * regen/updateBars/renderTop 各调一次）。缓存按「生成号」失效：
   *   - 主循环每帧开头统一 invalidateStats()（帧级自动失效，兜底所有写入）；
   *   - 所有会改变属性的写入点（装备/功法/丹药/buff/突破/轮回/宗门/建筑/
   *     灵兽/成就/天命/奇遇等）同步调 invalidateStats()，保证同帧内变更后
   *     的下一次 stats() 立即拿到新值；
   *   - UI.act 事件处理器末尾统一失效一次，兜底点击链路。
   * stats() 必须是纯函数：skillLvMax / maxPower 的副作用写入已挪到
   * 状态变更点（升级/建档/迁移）与渲染路径（renderTop）。 */
  let statsGen = 0, statsCacheGen = -1, statsCacheVal = null;
  let achCacheKey = null, achRewards = [];
  C.invalidateStats = function () { statsGen++; };
  C.stats = function () {
    if (statsCacheVal && statsCacheGen === statsGen) return statsCacheVal;
    const st = G.state;
    const lv = st.hero.level;
    const b = C.baseStats(lv);
    const root = C.root(), body = C.body(), bg = C.bg();

    // 乘区
    const mul = { hp: 1, mp: 1, atk: 1, def: 1, spd: 1, qi: 1, stone: 1, exp: 1, alch: 1, drop: 1, skillExp: 1, petExp: 1 };
    // 加区
    const add = { crit: 0.03, critd: 1.5, dodge: 0.02, lifesteal: 0, regen: 0, luck: 0, insight: 0, flatAtk: 0, flatHp: 0, flatDef: 0 };

    // 灵根 / 体质 / 出身
    mul.qi *= root.qi * bg.mod.qi;
    mul.atk *= root.atk * body.atk * bg.mod.atk;
    mul.hp *= root.hp * body.hp;
    mul.def *= body.def;
    add.crit += body.crit;
    add.luck += root.luck + bg.mod.luck + (st.hero.luck || 0);

    // 丹药永久
    add.flatAtk += st.hero.perm.atk;
    add.flatHp += st.hero.perm.hp;
    add.flatDef += st.hero.perm.def;
    mul.qi *= 1 + st.hero.perm.root;

    // 装备
    let eqAtk = 0, eqHp = 0, eqDef = 0;
    for (const slot in st.equip) {
      const it = st.equip[slot];
      if (!it) continue;
      const v = C.equipBase(it);
      eqAtk += v.atk; eqHp += v.hp; eqDef += v.def;
      if (it.afx) for (const a of it.afx) {
        if (a.k === 'crit') add.crit += a.v;
        else if (a.k === 'critd') add.critd += a.v;
        else if (a.k === 'dodge') add.dodge += a.v;
        else if (a.k === 'lifesteal') add.lifesteal += a.v;
        else if (a.k === 'luck') add.luck += a.v;
      }
      if (it.sockets && G.items && G.items.GEMS) {
        for (const g of it.sockets) {
          const gm = G.items.GEMS[g];
          if (gm && gm.k === 'crit') add.crit += gm.v;
        }
      }
    }
    add.flatAtk += eqAtk; add.flatHp += eqHp; add.flatDef += eqDef;

    // 功法（被动 + 已学主动提供少量加成）
    // 同类加成在「功法组」内加算后再一次性应用。原为逐门相乘，
    // 5 门修炼功法叠满可把修炼速度放大上百倍，是「境界增长过快」的根因。
    const skAdd = { qi: 0, atk: 0, def: 0, hp: 0, mp: 0, spd: 0 };
    let activeAtk = 0;
    for (const id in st.skills.learned) {
      const sk = D.SKILL_MAP[id];
      if (!sk) continue;
      const s = st.skills.learned[id];
      const f = C.skillFactor(s.lv);
      if (sk.type === 'passive' && sk.mod) {
        for (const k in sk.mod) {
          const raw = sk.mod[k];
          if (skAdd[k] !== undefined) skAdd[k] += (raw - 1) * f;
          else if (k === 'crit') add.crit += raw * f;
          else if (k === 'critd') add.critd += raw * f;
          else if (k === 'dodge') add.dodge += raw * f;
          else if (k === 'regen') add.regen += raw * f;
          else if (k === 'luck') add.luck += raw * f;
        }
      } else if (sk.type === 'active') {
        activeAtk += 0.02 * f;   // 每门主动功法略增攻击
      }
    }
    mul.qi *= 1 + skAdd.qi;
    mul.atk *= 1 + skAdd.atk + activeAtk;
    mul.def *= 1 + skAdd.def;
    mul.hp *= 1 + skAdd.hp;
    mul.mp *= 1 + skAdd.mp;
    mul.spd *= 1 + skAdd.spd;

    // 宗门 + 职位
    const sect = C.sect();
    if (sect) {
      const rankMod = D.SECT_RANKS[st.sect.rank].mod;
      if (sect.mod.qi) mul.qi *= 1 + (sect.mod.qi - 1) * rankMod;
      if (sect.mod.atk) mul.atk *= 1 + (sect.mod.atk - 1) * rankMod;
      if (sect.mod.hp) mul.hp *= 1 + (sect.mod.hp - 1) * rankMod;
      if (sect.mod.crit) add.crit += sect.mod.crit * rankMod;
      if (sect.mod.luck) add.luck += sect.mod.luck;
      if (sect.mod.lifesteal) add.lifesteal += sect.mod.lifesteal;
      if (sect.mod.alchemy) mul.alch *= sect.mod.alchemy;
    }

    // 洞府建筑
    mul.qi *= 1 + 0.18 * C.buildingLv('juling');
    mul.hp *= 1 + 0.06 * C.buildingLv('hushan');
    mul.def *= 1 + 0.04 * C.buildingLv('hushan');
    mul.alch *= 1 + 0.04 * C.buildingLv('danfang');
    mul.skillExp *= 1 + 0.10 * C.buildingLv('cangjing');
    mul.petExp *= 1 + 0.12 * C.buildingLv('shouyuan');
    add.insight += C.buildingLv('wudao');

    // 灵兽
    const pet = G.world ? G.world.activePet() : null;
    if (pet) {
      const pd = D.PETS.find((p) => p.id === pet.id);
      if (pd) {
        const pf = 1 + 0.35 * pet.lv + 0.6 * pet.stage;
        const applyPet = (mod) => {
          for (const k in mod) {
            if (k === 'atk') mul.atk *= 1 + mod.atk * pf;
            else if (k === 'hp') mul.hp *= 1 + mod.hp * pf;
            else if (k === 'def') mul.def *= 1 + mod.def * pf;
            else if (k === 'spd') mul.spd *= 1 + mod.spd * pf;
            else if (k === 'crit') add.crit += mod.crit * pf;
            else if (k === 'lifesteal') add.lifesteal += mod.lifesteal * pf;
            else if (k === 'dodge') add.dodge += mod.dodge * pf;
          }
        };
        applyPet(pd.mod);
        // 灵兽天赋技
        if (pet.skills) for (const sid of pet.skills) {
          const sk = D.PET_SKILLS.find((x) => x.id === sid);
          if (sk) applyPet(sk.mod);
        }
      }
    }

    // 成就（按「已完成集合」缓存奖励列表，集合不变则不重扫 43 条成就表；
    // 应用顺序与旧版一致：逐条相乘/相加，保证数值结果完全不变）
    const achKey = Object.keys(st.ach.done).join('|');
    if (achKey !== achCacheKey) {
      achCacheKey = achKey;
      achRewards = [];
      for (const id in st.ach.done) {
        const a = D.ACHIEVEMENTS.find((x) => x.id === id);
        if (a && a.reward) achRewards.push(a.reward);
      }
    }
    for (const r of achRewards) {
      if (r.qi) mul.qi *= 1 + r.qi;
      if (r.atk) mul.atk *= 1 + r.atk;
      if (r.hp) mul.hp *= 1 + r.hp;
      if (r.stoneGain) mul.stone *= 1 + r.stoneGain;
      if (r.alchemy) mul.alch *= 1 + r.alchemy;
      // 修复：成就 crit/luck 奖励曾静默丢弃（a_streak 暴击、a_event1/a_event50 气运）
      if (r.crit) add.crit += r.crit;
      if (r.luck) add.luck += r.luck;
    }

    // 转生加成（修为获取的转生加成统一在 addExp 中结算，避免重复计算）
    const rb = st.rebirth.bonus;
    mul.qi *= 1 + rb.qi * 0.10;
    mul.atk *= 1 + rb.atk * 0.10;
    mul.hp *= 1 + rb.hp * 0.10;
    mul.stone *= 1 + rb.stone * 0.20;

    // buff
    const bf = st.buffs;
    if (bf.qi && bf.qi.t > 0) mul.qi *= 1 + bf.qi.pct;
    if (bf.def && bf.def.t > 0) mul.def *= 1 + bf.def.pct;
    if (bf.atk && bf.atk.t > 0) mul.atk *= 1 + bf.atk.pct;
    if (bf.crit && bf.crit.t > 0) add.crit += bf.crit.pct;

    // 神通·法相天地（32 层）
    if (st.hero.level >= 32) mul.atk *= 1.25;

    // 同名套装加成
    let setName = '', setN = 0;
    const preCnt = {};
    for (const slot in st.equip) {
      const it = st.equip[slot];
      if (!it) continue;
      const pre = it.pre || String(it.name || '').split('·')[0];
      preCnt[pre] = (preCnt[pre] || 0) + 1;
      if (preCnt[pre] > setN) { setN = preCnt[pre]; setName = pre; }
    }
    const setB = D.SET_BONUS[U.clamp(setN, 0, 8)] || { n: 0 };
    if (setB.atk) mul.atk *= 1 + setB.atk;
    if (setB.hp) mul.hp *= 1 + setB.hp;
    if (setB.crit) add.crit += setB.crit;

    // 丹毒 / 心魔
    const ds = st.hero.danshu || 0;
    const xm = st.hero.xinmo || 0;
    if (ds >= 80) mul.qi *= 0.90;
    if (ds >= 50) mul.hp *= 0.95;
    if (xm >= 60) mul.atk *= 0.95;
    if (xm >= 40) mul.def *= 0.92;

    // 称号
    const title = C.title();
    if (title && title.mod) {
      if (title.mod.qi) mul.qi *= 1 + title.mod.qi;
      if (title.mod.atk) mul.atk *= 1 + title.mod.atk;
    }

    const out = {
      hpMax: Math.floor((b.hp + add.flatHp) * mul.hp),
      mpMax: Math.floor((b.mp) * mul.mp),
      atk: Math.floor((b.atk + add.flatAtk) * mul.atk),
      def: Math.floor((b.def + add.flatDef) * mul.def),
      spd: b.spd * mul.spd,
      crit: Math.min(0.85, add.crit),
      critd: add.critd,
      dodge: Math.min(0.5, add.dodge),
      lifesteal: Math.min(0.6, add.lifesteal),
      regen: add.regen,
      luck: add.luck,
      insight: add.insight,
      qi: mul.qi,
      stone: mul.stone,
      exp: mul.exp,
      alch: mul.alch,
      drop: mul.drop,
      skillExp: mul.skillExp,
      petExp: mul.petExp,
      defScale: C.defScale(lv),
      level: lv,
      setName: setName, setN: setN,
      setAtk: setB.atk || 0, setHp: setB.hp || 0, setCrit: setB.crit || 0,
      danshu: ds, xinmo: st.hero.xinmo || 0
    };
    out.power = Math.floor(out.atk * 12 + out.def * 4 + out.hpMax * 0.6 + out.crit * 20000 + out.hpMax * out.crit * 2);
    statsCacheGen = statsGen;
    statsCacheVal = out;
    return out;
  };

  C.title = function () {
    const st = G.state;
    let best = null;
    for (const t of D.TITLES) {
      if (st.hero.level >= t.need.level) best = t;
    }
    return best;
  };

  /* ---------- 修为 ---------- */
  C.needExp = (lv) => D.needExp(lv);
  /** 每秒修为 */
  C.qiRate = function () {
    const s = C.stats();
    return 6 * Math.pow(1.48, G.state.hero.level) * s.qi;
  };

  C.addExp = function (n, silent) {
    const st = G.state;
    st.hero.exp += n * (1 + st.rebirth.bonus.exp * 0.10);
    if (st.hero.level < D.MAX_LEVEL && st.hero.exp >= C.needExp(st.hero.level)) {
      if (st.flags.autoBreak) C.autoBreak();
    }
  };

  /* ---------- 突破 ---------- */
  C.breakRate = function () {
    const st = G.state;
    const s = C.stats();
    let r = 0.60 + C.root().break + st.hero.insight * 0.004 + s.insight * 0.006;
    if (st.hero.level % 4 === 3) r -= 0.12;      // 大境界更难过
    r -= st.hero.level * 0.0015;
    r -= Math.min(0.20, (st.hero.xinmo || 0) * 0.003);   // 心魔劫
    if (st.buffs.break && st.buffs.break.t > 0) r += st.buffs.break.pct;
    return U.clamp(r, 0.08, 0.98);
  };

  C.canBreak = function () {
    const st = G.state;
    return st.hero.level < D.MAX_LEVEL && st.hero.exp >= C.needExp(st.hero.level);
  };

  C.autoBreak = function () {
    const st = G.state;
    if (!C.canBreak()) return;
    let guard = 0;
    while (C.canBreak() && guard++ < 30) {
      let r = C.breakRate();
      const need = C.needExp(st.hero.level);
      // 自动服破境丹
      if (st.flags.autoPill && r < 0.85 && G.items && G.items.hasPill('p_pojing')) {
        G.items.usePill(G.items.findPillKey('p_pojing'), true);
        r = C.breakRate();
      }
      // 成功率过低时先蓄力；攒够 2 倍修为后仍会强行尝试，避免永久卡死
      if (r < 0.5 && !st.flags.riskBreak && st.hero.exp < need * 2) break;
      if (!C.doBreak(true)) break;   // 失败则本帧停止，等待后续修为
    }
  };

  /** 执行一次突破，返回是否成功 */
  C.doBreak = function (manual) {
    const st = G.state;
    if (st.hero.level >= D.MAX_LEVEL) {
      if (manual) U.toast('已是道祖圆满，无法再突破', 'bad');
      return false;
    }
    const need = C.needExp(st.hero.level);
    if (st.hero.exp < need) {
      if (manual) U.toast('修为不足，还需 ' + U.fmt(need - st.hero.exp) + ' 修为', 'bad');
      return false;
    }
    const r = C.breakRate();
    st.hero.exp -= need;
    const big = st.hero.level % 4 === 3;
    if (manual && r < 0.4) {
      U.log('<b class="c-bad">警告：成功率不足四成，强行突破有较大风险！</b>', 'bad');
    }
    if (U.chance(r)) {
      st.hero.level++;
      C.invalidateStats();   // 境界提升，属性缓存失效
      const s = C.stats();
      st.hero.hp = s.hpMax;
      st.hero.mp = s.mpMax;
      if (st.hero.level > st.stats.maxLevel) st.stats.maxLevel = st.hero.level;
      G.world && G.world.checkAch();
      if (big) {
        U.log(`<b class="c-gold">【突破成功】</b>你一举踏入 <b>${D.levelName(st.hero.level)}</b>！天地灵气为之奔涌！`, 'good');
        U.toast('突破成功：' + D.levelName(st.hero.level), 'good');
        G.fx && G.fx.breakthrough && G.fx.breakthrough();
        G.fx && G.fx.sndUp && G.fx.sndUp();
      } else {
        U.log(`修为精进，迈入 <b>${D.levelName(st.hero.level)}</b>`, 'good');
      }
      G.ui && G.ui.dirty('hero');
      return true;
    } else {
      st.hero.insight += 1;
      U.log(`<b class="c-bad">【突破失败】</b>灵气溃散，损失部分修为，但心境有所提升（+1 心境）。`, 'bad');
      G.ui && G.ui.dirty('hero');
      return false;
    }
  };

  /* ---------- 资源 ---------- */
  C.addStone = function (n) {
    const st = G.state;
    if (n <= 0) return;
    st.res.stone += n;
    st.res.stoneTotal += n;
    G.world && G.world.checkAch();
  };
  C.costStone = function (n) {
    const st = G.state;
    if (st.res.stone < n) return false;
    st.res.stone -= n;
    return true;
  };

  /* ---------- buff 倒计时 ---------- */
  C.tickBuffs = function (dt) {
    const st = G.state;
    for (const k in st.buffs) {
      st.buffs[k].t -= dt;
      if (st.buffs[k].t <= 0) {
        delete st.buffs[k];
        C.invalidateStats();   // buff 到期移除，属性缓存失效
        U.log(`【${C.buffName(k)}】效果结束`, 'sys');
      }
    }
  };
  C.buffName = function (k) {
    return { qi: '悟道', def: '护体', crit: '暴怒', break: '破境', atk: '烈焰' }[k] || k;
  };

  /* ---------- 转生 ---------- */
  C.REBIRTH_LEVEL = 32; // 渡劫初期
  C.canRebirth = function () {
    const st = G.state;
    return st.hero.level >= C.REBIRTH_LEVEL;
  };
  C.rebirthGain = function () {
    const st = G.state;
    const over = st.hero.level - C.REBIRTH_LEVEL + 1;
    return Math.max(1, Math.floor(1 + over * 0.8 + st.rebirth.count * 0.5));
  };
  C.doRebirth = function () {
    const st = G.state;
    if (!C.canRebirth()) {
      U.toast('需达到渡劫初期方可轮回', 'bad');
      return false;
    }
    const gain = C.rebirthGain();
    const oldLevel = st.hero.level;                 // 先记录旧境界，归零后再取会恒为 0
    st.rebirth.count++;
    st.rebirth.points += gain;
    st.hero.level = 0;
    st.hero.exp = 0;
    st.hero.insight += Math.floor(oldLevel * 0.2);  // 每次轮回沉淀心境，越后期轮回收益越高
    C.invalidateStats();   // 轮回归零，属性缓存失效
    const s = C.stats();
    st.hero.hp = s.hpMax;
    st.hero.mp = s.mpMax;
    U.log(`<b class="c-gold">【轮回重生】</b>你渡过天劫，褪去凡胎，获得 <b>${gain}</b> 点天命！`, 'good');
    U.toast('轮回成功，获得 ' + gain + ' 天命点', 'good');
    G.fx && G.fx.breakthrough && G.fx.breakthrough();
    G.world && G.world.checkAch();
    G.ui && G.ui.dirty('all');
    return true;
  };
})();
