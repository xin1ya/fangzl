/* ============================================================
 *  world.js : 宗门 / 洞府 / 灵田 / 灵兽 / 奇遇 / 成就 / 天命
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core, IT = G.items;
  const W = (G.world = {});

  /* ================= 功法 ================= */
  W.skillNeed = (lv) => Math.floor(60 * Math.pow(1.35, lv - 1));
  G.skillExp = function (id, n) {
    const st = G.state;
    const s = st.skills.learned[id];
    if (!s) return;
    s.exp += n * C.stats().skillExp;
    let guard = 0;
    while (s.exp >= W.skillNeed(s.lv) && guard++ < 50) {
      s.exp -= W.skillNeed(s.lv);
      s.lv++;
      C.invalidateStats();   // 功法升级，属性缓存失效
      if (s.lv > (st.stats.skillLvMax || 0)) st.stats.skillLvMax = s.lv;
      U.log(`<b class="c-good">功法精进：</b>${D.SKILL_MAP[id].name} 提升至 ${s.lv} 级`, 'good');
    }
    G.world.checkAch();
  };

  W.learnSkill = function (id) {
    const st = G.state;
    if (st.skills.learned[id]) return false;
    st.skills.learned[id] = { lv: 1, exp: 0 };
    C.invalidateStats();   // 新习功法，属性缓存失效
    const sk = D.SKILL_MAP[id];
    if (sk.type === 'active' && st.skills.actives.length < 4) st.skills.actives.push(id);
    U.log(`<b class="c-gold">习得功法：</b>${sk.name} —— ${sk.desc}`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
    return true;
  };
  W.toggleActive = function (id) {
    const st = G.state;
    const sk = D.SKILL_MAP[id];
    if (!sk || sk.type !== 'active') return;
    const i = st.skills.actives.indexOf(id);
    if (i >= 0) st.skills.actives.splice(i, 1);
    else if (st.skills.actives.length < 4) st.skills.actives.push(id);
    else { U.toast('最多装配 4 个主动功法', 'bad'); return; }
    G.ui && G.ui.dirty('all');
  };
  W.upSkill = function (id) {
    const st = G.state;
    const s = st.skills.learned[id];
    if (!s) return;
    const cost = Math.floor(300 * Math.pow(1.55, s.lv));
    if (!C.costStone(cost)) { U.toast('灵石不足', 'bad'); return; }
    s.lv++;
    if (s.lv > (st.stats.skillLvMax || 0)) st.stats.skillLvMax = s.lv;
    C.invalidateStats();   // 功法参悟升级，属性缓存失效
    U.log(`消耗灵石 ${U.fmt(cost)} 参悟 ${D.SKILL_MAP[id].name}，提升至 ${s.lv} 级`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };
  /** 闭关参悟：消耗悟道茶与灵石，为已学功法灌注大量熟练 */
  W.cultivate = function () {
    const st = G.state;
    const cost = Math.floor(2000 * Math.pow(1.55, st.hero.level * 0.25));
    if (!IT.has('tea', 1)) { U.toast('参悟需要 悟道茶 ×1（坊市/灵田/宗门获取）', 'bad'); return; }
    if (!C.costStone(cost)) { U.toast('灵石不足（需 ' + U.fmt(cost) + '）', 'bad'); return; }
    IT.remove('tea', 1);
    const ids = Object.keys(st.skills.learned);
    if (!ids.length) { U.toast('尚未习得任何功法', 'bad'); return; }
    ids.sort((a, b) => st.skills.learned[a].lv - st.skills.learned[b].lv);
    let n = 0;
    for (let i = 0; i < Math.min(3, ids.length); i++) {
      G.skillExp(ids[i], W.skillNeed(st.skills.learned[ids[i]].lv) * 0.3);
      n++;
    }
    W.addActive(8);
    U.log(`<b class="c-good">闭关参悟</b>：消耗灵石 ${U.fmt(cost)} 与悟道茶，${n} 门功法熟练大增`, 'good');
    G.ui && G.ui.dirty('all');
  };

  /** 残卷合成随机功法 */
  W.composeBook = function () {
    const st = G.state;
    if (!(IT.has('book1', 1) && IT.has('book2', 1) && IT.has('book3', 1))) {
      U.toast('需要上、中、下三卷残卷', 'bad'); return false;
    }
    IT.remove('book1', 1); IT.remove('book2', 1); IT.remove('book3', 1);
    const pool = D.SKILLS.filter((s) => !st.skills.learned[s.id]);
    if (!pool.length) { U.toast('已习得所有功法', 'bad'); return false; }
    const sk = U.pick(pool);
    W.learnSkill(sk.id);
    U.toast('合成成功：' + sk.name, 'good');
    G.ui && G.ui.dirty('all');
    return true;
  };

  /* ================= 宗门 ================= */
  W.joinSect = function (id) {
    const st = G.state;
    if (st.sect.id) { U.toast('你已加入宗门，需先叛出', 'bad'); return; }
    st.sect.id = id;
    st.sect.rank = 0;
    st.sect.contrib = 0;
    st.sect.joined = U.now();
    C.invalidateStats();   // 加入宗门（宗门加成生效），属性缓存失效
    W.rollSectTasks();
    U.log(`你拜入 <b>${D.SECTS.find((s) => s.id === id).name}</b>，从此有了靠山。`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };
  W.leaveSect = function () {
    const st = G.state;
    if (!st.sect.id) return;
    U.log(`你叛出 <b>${C.sect().name}</b>，声名狼藉，贡献清零。`, 'bad');
    st.sect.id = null; st.sect.rank = 0; st.sect.contrib = 0; st.sect.tasks = [];
    C.invalidateStats();   // 叛出宗门（宗门加成移除），属性缓存失效
    G.ui && G.ui.dirty('all');
  };
  W.rollSectTasks = function () {
    const st = G.state;
    const area = st.area.idx;
    // 贡献收入随区域线性成长，与晋升需求曲线匹配（原为固定值，后期晋升寸步难行）
    const cg = (base) => Math.floor(base * (1 + area * 0.6));
    const types = [
      { t: 'kill', need: 15 + area * 8, rwd: { contrib: cg(30 + area * 20), stone: 300 * Math.pow(2.1, area) } },
      { t: 'mat', id: U.pick(['grass1', 'grass2', 'grass3', 'drop1', 'drop2', 'ore1']), need: 3 + Math.floor(area / 2), rwd: { contrib: cg(40 + area * 25), stone: 400 * Math.pow(2.1, area) } },
      { t: 'stone', need: Math.floor(500 * Math.pow(2.2, area)), rwd: { contrib: cg(50 + area * 30), stone: 200 * Math.pow(2.1, area) } },
      { t: 'boss', need: 1 + Math.floor(area / 4), rwd: { contrib: cg(80 + area * 45), stone: 900 * Math.pow(2.1, area) } }
    ];
    const shuffled = types.slice().sort(() => Math.random() - 0.5);
    st.sect.tasks = [];
    for (let i = 0; i < 3; i++) {
      const t = shuffled[i];
      st.sect.tasks.push({ t: t.t, id: t.id, need: t.need, cur: 0, rwd: t.rwd, done: false });
    }
    st.sect.taskDay = new Date().toDateString();
  };
  W.taskProgress = function (type, n) {
    const st = G.state;
    if (!st.sect.id || !st.sect.tasks) return;
    for (const t of st.sect.tasks) {
      if (t.done || t.t !== type) continue;
      t.cur = Math.min(t.need, t.cur + n);
    }
  };
  /** 任务当前进度：击杀/首领看累计值，缴纳/捐献直接读实时持有量 */
  W.taskCur = function (t) {
    const st = G.state;
    if (t.t === 'mat') return Math.min(t.need, IT.count(t.id));
    if (t.t === 'stone') return Math.min(t.need, Math.floor(st.res.stone));
    return Math.min(t.need, t.cur || 0);
  };
  W.submitTask = function (i) {
    const st = G.state;
    const t = st.sect.tasks && st.sect.tasks[i];
    if (!t || t.done) return;
    if (W.taskCur(t) < t.need) { U.toast('任务尚未完成', 'bad'); return; }
    if (t.t === 'mat' && !IT.remove(t.id, t.need)) { U.toast('材料不足', 'bad'); return; }
    if (t.t === 'stone' && !C.costStone(t.need)) { U.toast('灵石不足', 'bad'); return; }
    t.cur = t.need;
    t.done = true;
    st.sect.contrib += t.rwd.contrib;
    C.addStone(t.rwd.stone);
    U.log(`<b class="c-good">宗门任务完成！</b>贡献 +${t.rwd.contrib}，灵石 +${U.fmt(t.rwd.stone)}`, 'good');
    G.ui && G.ui.dirty('all');
  };
  W.promote = function () {
    const st = G.state;
    if (!st.sect.id) return;
    const next = D.SECT_RANKS[st.sect.rank + 1];
    if (!next) { U.toast('已至最高职位', 'bad'); return; }
    if (st.sect.contrib < next.need) { U.toast('贡献不足，还需 ' + U.fmt(next.need - st.sect.contrib), 'bad'); return; }
    st.sect.contrib -= next.need;
    st.sect.rank++;
    C.invalidateStats();   // 晋升职位（宗门加成系数变化），属性缓存失效
    U.log(`<b class="c-gold">【晋升】</b>你成为 ${C.sect().name} 的 <b>${next.name}</b>！`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };
  W.claimSalary = function () {
    const st = G.state;
    if (!st.sect.id) return;
    const today = new Date().toDateString();
    if (st.daily.salary === today) { U.toast('今日俸禄已领', 'bad'); return; }
    const s = D.SECT_RANKS[st.sect.rank].salary * Math.pow(2.2, st.area.idx);
    st.daily.salary = today;
    C.addStone(s);
    U.log(`领取宗门俸禄，获得灵石 ${U.fmt(s)}`, 'good');
    G.ui && G.ui.dirty('all');
  };
  W.SECT_SHOP = [
    { item: 'book1', cost: 300, num: 1 }, { item: 'book2', cost: 900, num: 1 }, { item: 'book3', cost: 2000, num: 1 },
    { item: 'key1', cost: 600, num: 1 }, { item: 'tea', cost: 800, num: 1 },
    { item: 'p_wudao#2', cost: 500, num: 1 }, { item: 'p_pojing#2', cost: 700, num: 1 },
    { item: 'p_xisui#1', cost: 1200, num: 1 }, { item: 'pet_egg', cost: 2000, num: 1 },
    // 灵玉：给宗门贡献一个长期用途（与坊市互补：贡献更便宜，但需要时间积累）
    { item: 'gem_atk', cost: 600, num: 1 }, { item: 'gem_hp', cost: 600, num: 1 },
    { item: 'gem_def', cost: 600, num: 1 }, { item: 'gem_crit', cost: 1500, num: 1 }
  ];
  W.sectBuy = function (i) {
    const st = G.state;
    const e = W.SECT_SHOP[i];
    if (st.sect.contrib < e.cost) { U.toast('宗门贡献不足', 'bad'); return; }
    st.sect.contrib -= e.cost;
    if (e.item === 'pet_egg') W.addPet(U.pick(D.PETS).id);
    else IT.add(e.item, e.num);
    U.log(`宗门兑换：${IT.plainName(e.item)} ×${e.num}`, 'item');
    G.ui && G.ui.dirty('all');
  };

  /* ================= 宗门大比 ================= */
  W.WAR_NAMES = ['同门弟子', '内门翘楚', '真传师兄', '执事长老', '首席大师兄'];
  W.WAR_IMGS = ['war_1.png', 'war_2.png', 'war_3.png', 'war_4.png', 'war_5.png'];
  W.warInfo = function () {
    const st = G.state;
    const today = new Date().toDateString();
    if (!st.sect.war || st.sect.war.day !== today) st.sect.war = { day: today, count: 0, win: 0, score: 0 };
    return st.sect.war;
  };
  W.sectWar = function (i) {
    const st = G.state;
    if (!st.sect.id) { U.toast('需先加入宗门', 'bad'); return; }
    const war = W.warInfo();
    if (war.count >= 5) { U.toast('今日大比次数已用尽（5/5）', 'bad'); return; }
    war.count++;
    W.addActive(4);
    const s = C.stats();
    const rp = Math.floor(s.power * (0.65 + i * 0.22));
    const name = W.WAR_NAMES[U.clamp(i, 0, W.WAR_NAMES.length - 1)];
    const chance = U.clamp(0.5 + (s.power - rp) / (s.power + rp) * 1.6, 0.05, 0.95);
    if (U.chance(chance)) {
      war.win++;
      war.score += (i + 1) * 10;
      const contrib = Math.floor((40 + i * 30) * (1 + st.sect.rank * 0.5));
      const stone = Math.floor(s.power * 1.2 * s.stone);
      st.sect.contrib += contrib;
      C.addStone(stone);
      U.log(`<b class="c-gold">【宗门大比】</b>你击败 <b>${name}</b>！贡献 +${contrib}，灵石 +${U.fmt(stone)}`, 'gold');
      U.toast('大比获胜！', 'good');
    } else {
      st.hero.hp = Math.max(1, s.hpMax * 0.35);
      U.log(`<b class="c-bad">【宗门大比】</b>你惜败于 ${name}，负伤退场。`, 'bad');
      U.toast('大比失利', 'bad');
    }
    G.ui && G.ui.dirty('all');
  };

  /* ================= 洞府建筑 ================= */
  W.buildCost = (b, lv) => Math.floor(b.cost[0] * Math.pow(b.cost[1], lv));
  W.buildTime = (b, lv) => Math.floor(b.time[0] * Math.pow(b.time[1], lv));
  W.buildMat = (b, lv) => ({ id: b.mat, n: 1 + Math.floor(lv / 2) });

  W.upgradeBuilding = function (id) {
    const st = G.state;
    const b = D.BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    const cur = st.home.buildings[id] || { lv: 0, finishAt: 0 };
    if (cur.lv >= b.max) { U.toast('已达最高等级', 'bad'); return; }
    if (cur.finishAt > U.now()) { U.toast('正在建造中', 'bad'); return; }
    const cost = W.buildCost(b, cur.lv);
    const mat = W.buildMat(b, cur.lv);
    if (!IT.has(mat.id, mat.n)) { U.toast('缺少建造材料：' + D.ITEMS[mat.id].name + '×' + mat.n, 'bad'); return; }
    if (!C.costStone(cost)) { U.toast('灵石不足', 'bad'); return; }
    IT.remove(mat.id, mat.n);
    const t = W.buildTime(b, cur.lv);
    st.home.buildings[id] = { lv: cur.lv, finishAt: U.now() + t * 1000 };
    U.log(`${b.name} 开始建造，预计 ${U.fmtTime(t)} 后完成`, 'sys');
    G.ui && G.ui.dirty('home');
  };
  W.speedBuilding = function (id) {
    const st = G.state;
    const cur = st.home.buildings[id];
    if (!cur || cur.finishAt <= U.now()) return;
    const left = Math.max(1, Math.ceil((cur.finishAt - U.now()) / 1000));
    const cost = Math.ceil(left * (4 + 2 * cur.lv) * 1.5);
    if (!C.costStone(cost)) { U.toast('灵石不足（需 ' + U.fmt(cost) + '）', 'bad'); return; }
    cur.finishAt = U.now();
    G.ui && G.ui.dirty('home');
  };
  W.updateBuildings = function () {
    const st = G.state;
    let changed = false;
    for (const id in st.home.buildings) {
      const b = st.home.buildings[id];
      if (b.finishAt > 0 && b.finishAt <= U.now()) {
        b.lv++;
        C.invalidateStats();   // 建筑建成升级，属性缓存失效
        b.finishAt = 0;
        const bd = D.BUILDINGS.find((x) => x.id === id);
        U.log(`<b class="c-good">【洞府】</b>${bd.name} 建成，当前 ${b.lv} 级`, 'good');
        changed = true;
      }
    }
    if (changed) G.ui && G.ui.dirty('home');
  };
  W.stoneRate = function () {
    const lv = C.buildingLv('lingshi');
    if (lv <= 0) return 0;
    return 3 * Math.pow(lv, 1.5) * Math.pow(1.4, G.state.area.idx) * C.stats().stone;
  };

  /* ================= 灵田 ================= */
  W.plotCount = () => 1 + C.buildingLv('lintian');
  W.plant = function (i, seedId) {
    const st = G.state;
    const s = D.SEEDS.find((x) => x.id === seedId);
    if (!s) return;
    if (!IT.has(seedId, 1)) { U.toast('没有种子（可用对应灵草种植）', 'bad'); return; }
    IT.remove(seedId, 1);
    const speed = 1 + 0.12 * C.buildingLv('lintian');
    while (st.farm.plots.length <= i) st.farm.plots.push({ seed: null, readyAt: 0 });
    st.farm.plots[i] = { seed: seedId, readyAt: U.now() + (s.time / speed) * 1000 };
    G.ui && G.ui.dirty('home');
  };
  W.harvest = function (i) {
    const st = G.state;
    const p = st.farm.plots[i];
    if (!p || !p.seed || p.readyAt > U.now()) return;
    const s = D.SEEDS.find((x) => x.id === p.seed);
    const n = U.rndInt(s.min, s.max) * (1 + Math.floor(C.buildingLv('danfang') / 5));
    IT.add(s.out, n);
    st.stats.harvest++;
    p.seed = null; p.readyAt = 0;
    W.addActive(2);
    U.log(`灵田收获 ${D.ITEMS[s.out].name} ×${n}`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('home');
  };
  /** 一键在所有空地种上持有量最多的灵药 */
  W.plantAll = function () {
    const st = G.state;
    const cands = D.SEEDS.filter((s) => IT.has(s.id, 1)).sort((a, b) => IT.count(b.id) - IT.count(a.id));
    if (!cands.length) { U.toast('没有可种植的灵草（背包中需有对应灵草）', 'bad'); return; }
    let n = 0;
    for (let i = 0; i < W.plotCount(); i++) {
      const p = st.farm.plots[i];
      if (p && p.seed) continue;
      if (!IT.has(cands[0].id, 1)) break;
      W.plant(i, cands[0].id);
      n++;
    }
    if (n) U.log(`在 ${n} 块灵田种下 ${D.ITEMS[cands[0].id].name}`, 'good');
    else U.toast('没有空地', 'bad');
  };

  /** 手动刷新宗门任务 */
  W.rerollTasks = function () {
    const st = G.state;
    if (!st.sect.id) return;
    if (st.sect.contrib < 200) { U.toast('需要 200 贡献', 'bad'); return; }
    st.sect.contrib -= 200;
    W.rollSectTasks();
    U.log('消耗 200 贡献刷新了宗门任务。', 'sys');
    G.ui && G.ui.dirty('all');
  };

  W.harvestAll = function () {
    const st = G.state;
    let c = 0;
    for (let i = 0; i < st.farm.plots.length; i++) {
      const p = st.farm.plots[i];
      if (p && p.seed && p.readyAt <= U.now()) { W.harvest(i); c++; }
    }
    if (!c) U.toast('暂无可收获的灵田', 'bad');
  };

  /* ================= 灵兽 ================= */
  W.addPet = function (id) {
    const st = G.state;
    const ex = st.pet.list.find((p) => p.id === id);
    if (ex) {
      W.petExp(W.petNeed(ex.lv) * 0.5);
      U.log(`获得灵兽精魄，${D.PETS.find((p) => p.id === id).name} 经验提升`, 'good');
      return;
    }
    st.pet.list.push({ id, lv: 1, exp: 0, stage: 0, skills: [] });
    C.invalidateStats();   // 新灵兽出战，属性缓存失效
    if (st.pet.active < 0) st.pet.active = 0;
    U.log(`<b class="c-gold">获得灵兽：</b>${D.PETS.find((p) => p.id === id).name}`, 'good');
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };
  W.activePet = function () {
    const st = G.state;
    if (st.pet.active < 0) return null;
    return st.pet.list[st.pet.active] || null;
  };
  W.setActivePet = function (i) {
    G.state.pet.active = i;
    C.invalidateStats();   // 切换出战灵兽，属性缓存失效
    G.ui && G.ui.dirty('all');
  };
  W.petNeed = (lv) => Math.floor(80 * Math.pow(1.32, lv - 1));
  W.petExp = function (n) {
    const st = G.state;
    const p = W.activePet();
    if (!p) return;
    p.exp += n * C.stats().petExp;
    let guard = 0;
    while (p.exp >= W.petNeed(p.lv) && guard++ < 100) {
      p.exp -= W.petNeed(p.lv);
      p.lv++;
      C.invalidateStats();   // 灵兽升级/进阶/悟技，属性缓存失效
      const stage = Math.min(D.PET_STAGES.length - 1, Math.floor(p.lv / 10));
      if (stage > p.stage) {
        p.stage = stage;
        U.log(`<b class="c-gold">灵兽进阶：</b>${D.PETS.find((x) => x.id === p.id).name} 进入【${D.PET_STAGES[stage]}】期！`, 'good');
      }
      // 每 8 级领悟一个天赋技
      if (!p.skills) p.skills = [];
      if (p.lv % 8 === 0 && p.skills.length < D.PET_SKILLS.length) {
        const pool = D.PET_SKILLS.filter((s) => p.skills.indexOf(s.id) < 0);
        if (pool.length) {
          const sk = U.pick(pool);
          p.skills.push(sk.id);
          U.log(`<b class="c-gold">灵兽悟技：</b>${D.PETS.find((x) => x.id === p.id).name} 领悟天赋【${sk.name}】！`, 'good');
        }
      }
    }
    G.world.checkAch();
    G.ui && G.ui.dirty('pet');
  };
  W.feedPet = function () {
    const p = W.activePet();
    if (!p) { U.toast('尚未拥有出战灵兽', 'bad'); return; }
    const cost = 200 * Math.pow(1.5, p.lv);
    if (!IT.has('drop2', 2)) { U.toast('喂养需要 兽皮×2', 'bad'); return; }
    if (!C.costStone(cost)) { U.toast('灵石不足', 'bad'); return; }
    IT.remove('drop2', 2);
    W.petExp(W.petNeed(p.lv) * 0.35);
    U.log(`喂养灵兽，${D.PETS.find((x) => x.id === p.id).name} 经验提升`, 'good');
  };

  /* ================= 奇遇 ================= */
  W.rollEvent = function () {
    const st = G.state;
    const ev = U.pick(D.EVENTS);
    st.event.cur = ev.id;
    st.event.area = st.area.idx;   // 修复：记录触发时所在区域，奖励按触发区域结算（防切高区作答放大收益）
    // 修复：下一场奇遇的计时改为「本次被处理后」起算（见 chooseEvent），触发时不再预排
    // （next 不在此处预排；旧档兼容：若 next 缺失，W.update 的 <= now 判断会立即允许下一场）
    U.log('<b class="c-gold">【奇遇】</b>' + ev.text, 'gold');
    U.toast('触发奇遇！请在「奇遇」页做出抉择', 'gold');
    G.ui && G.ui.dirty('event');
  };
  W.chooseEvent = function (i) {
    const st = G.state;
    const ev = D.EVENTS.find((e) => e.id === st.event.cur);
    if (!ev) return;
    const o = ev.opts[i];
    if (!o) return;
    const s = C.stats();
    // 修复：奖励基数按「事件触发时」所在区域结算（rollEvent 已记录 area；旧档/测试直设 cur 时退回当前区域）
    const evArea = (st.event.area === undefined || st.event.area === null) ? st.area.idx : st.event.area;
    const base = 100 * Math.pow(2.2, evArea);

    // —— 先结算所有代价（材料 / 灵石），不足则整条抉择作废，避免"空手领奖励"
    const costItems = [];
    if (o.item && o.item[1] < 0) costItems.push(o.item);
    if (o.res && o.res.item && o.res.item[1] < 0) costItems.push(o.res.item);
    for (const c of costItems) {
      if (IT.count(c[0]) < -c[1]) { U.toast('材料不足：' + D.ITEMS[c[0]].name + '×' + (-c[1]), 'bad'); return; }
    }
    let stoneCost = 0;
    if (o.stone && o.stone < 0) stoneCost += Math.floor(base * -o.stone);
    if (o.res && o.res.stone && o.res.stone < 0) stoneCost += Math.floor(base * -o.res.stone);
    if (stoneCost > 0 && st.res.stone < stoneCost) { U.toast('灵石不足（需 ' + U.fmt(stoneCost) + '）', 'bad'); return; }
    for (const c of costItems) IT.remove(c[0], -c[1]);
    if (stoneCost > 0) { C.costStone(stoneCost); U.log(`花费灵石 ${U.fmt(stoneCost)}`, 'sys'); }

    if (o.res) {
      if (o.res.exp) C.addExp(C.needExp(st.hero.level) * o.res.exp);
      if (o.res.hp) st.hero.hp = U.clamp(st.hero.hp + s.hpMax * o.res.hp, 1, s.hpMax);
      if (o.res.log) U.log(o.res.log, 'gold');
    }
    // 部分奇遇把修为奖励写在顶层 exp（e12/e14），此前被静默丢弃
    if (o.exp) {
      const g = C.needExp(st.hero.level) * o.exp;
      C.addExp(g);
      U.log('修为 +' + U.fmt(g), 'good');
    }
    if (o.stone && o.stone > 0) {
      const g = Math.floor(base * o.stone); C.addStone(g); U.log(`获得灵石 ${U.fmt(g)}`, 'good');
    }
    // 奖励物品（代价已在前面扣除）
    const grants = [];
    if (o.item && o.item[1] > 0) grants.push(o.item);
    if (o.res && o.res.item && o.res.item[1] > 0) grants.push(o.res.item);
    for (const g of grants) { IT.add(g[0], g[1]); U.log(`获得 ${D.ITEMS[g[0]].name} ×${g[1]}`, 'item'); }
    if (o.pill) { IT.add(o.pill[0] + '#' + o.pill[1], 1); U.log(`获得 ${IT.plainName(o.pill[0] + '#' + o.pill[1])}`, 'item'); }
    if (o.luck) { st.hero.luck += o.luck; U.log(`气运 ${o.luck > 0 ? '+' : ''}${o.luck}`, o.luck > 0 ? 'good' : 'bad'); }
    if (o.evil) {
      st.hero.xinmo = Math.min(100, (st.hero.xinmo || 0) + 3);
      U.log('你心生魔念，心魔 +3（心魔过高会降低突破成功率与战力，可服清心丹或打坐静心）。', 'bad');
    }
    if (o.alchemy) IT.alchExp(o.alchemy);
    if (o.gem) { const g = U.pick(['gem_atk', 'gem_hp', 'gem_def', 'gem_crit']); IT.add(g, o.gem); U.log(`获得 ${D.ITEMS[g].name} ×${o.gem}`, 'item'); }
    if (o.pet) W.addPet(U.pick(D.PETS).id);
    if (o.perm) {
      const f = Math.pow(1.4, st.hero.level * 0.25);
      st.hero.perm.atk += 20 * f; st.hero.perm.hp += 200 * f;
      U.log('你的肉身得到淬炼（永久属性提升）', 'good');
    }
    if (o.skillExp) {
      const ids = Object.keys(st.skills.learned);
      if (ids.length) G.skillExp(U.pick(ids), o.skillExp);
    }
    if (o.random === 'bag') {
      const r = Math.random();
      if (r < 0.4) { const g = Math.floor(base * 4); C.addStone(g); U.log(`储物袋中竟是灵石 ${U.fmt(g)}！`, 'good'); }
      else if (r < 0.75) { const it = IT.rollEquip(st.hero.level + 2, 1); IT.addEquip(it); U.log(`储物袋中是一件【${D.QUALITY[it.q].name}】${it.name}！`, 'good'); }
      else { IT.add(U.pick(['book1', 'book2', 'book3']), 1); U.log('储物袋中是一本功法残卷！', 'good'); }
    }
    if (!o.res || !o.res.log) U.log('你选择了：' + o.t, 'sys');
    st.stats.event++;
    W.addActive(5);
    st.event.cur = null;
    // 修复：下一场奇遇从「本次处理完」起算 120~260 秒（原在触发时预排，拖延作答会立即再刷）
    st.event.next = U.now() + U.rndInt(120, 260) * 1000;
    C.invalidateStats();   // 奇遇结算可能改动气运/永久属性/心魔，属性缓存失效
    G.world.checkAch();
    G.ui && G.ui.dirty('all');
  };

  /* ================= 成就 ================= */
  W.achValue = function (key) {
    const st = G.state;
    switch (key) {
      case 'level': return st.hero.level;
      case 'sect': return st.sect.id ? 1 : 0;
      case 'sectRank': return st.sect.rank;
      case 'pet': return st.pet.list.length;
      case 'petStage': return st.pet.list.reduce((m, p) => Math.max(m, p.stage), 0);
      case 'rebirth': return st.rebirth.count;
      case 'area': return (st.area.unlocked || 1) - 1;
      case 'skill': return Object.keys(st.skills.learned).length;
      case 'skillLv': return st.stats.skillLvMax || 0;
      case 'online': return Math.floor(st.playTime);
      case 'enhance': return st.stats.enhanceMax || 0;
      case 'quest': return W.questCount();
      case 'gem': return W.gemCount();
      case 'petSkill': return st.pet.list.reduce((m, p) => Math.max(m, (p.skills || []).length), 0);
      default: return st.stats[key] || 0;
    }
  };
  W.checkAch = function () {
    const st = G.state;
    let got = false;
    for (const a of D.ACHIEVEMENTS) {
      if (st.ach.done[a.id]) continue;
      if (W.achValue(a.key) >= a.goal) {
        st.ach.done[a.id] = 1;
        C.invalidateStats();   // 新成就达成（奖励影响属性），缓存失效
        if (a.reward.stone) C.addStone(a.reward.stone);
        U.log(`<b class="c-gold">【成就达成】</b>${a.name} —— ${a.desc}`, 'gold');
        U.toast('成就达成：' + a.name, 'gold');
        got = true;
      }
    }
    if (got) G.ui && G.ui.dirty('all');
  };
  W.achCount = () => Object.keys(G.state.ach.done).length;
  /** 已镶嵌灵玉总数 */
  W.gemCount = function () {
    const st = G.state;
    let n = 0;
    const scan = (it) => { if (it && it.sockets) for (const g of it.sockets) if (g) n++; };
    for (const s in st.equip) scan(st.equip[s]);
    for (const it of st.storage) scan(it);
    return n;
  };

  /* ================= 天命（转生加点） ================= */
  W.FATE_TYPES = [
    { id: 'qi', name: '修炼天赋', desc: '每点 +10% 修炼速度' },
    { id: 'atk', name: '攻伐天赋', desc: '每点 +10% 攻击' },
    { id: 'hp', name: '长寿天赋', desc: '每点 +10% 生命' },
    { id: 'stone', name: '财运天赋', desc: '每点 +20% 灵石获取' },
    { id: 'exp', name: '悟道天赋', desc: '每点 +10% 修为获取' }
  ];
  W.spendFate = function (type) {
    const st = G.state;
    if (st.rebirth.points <= 0) { U.toast('没有可用的天命点', 'bad'); return; }
    st.rebirth.points--;
    st.rebirth.bonus[type] = (st.rebirth.bonus[type] || 0) + 1;
    C.invalidateStats();   // 天命加点，属性缓存失效
    U.log(`天命点分配至【${W.FATE_TYPES.find((f) => f.id === type).name}】`, 'good');
    G.ui && G.ui.dirty('all');
  };

  /* ================= 每日签到 ================= */
  W.sign = function () {
    const st = G.state;
    const today = new Date().toDateString();
    if (st.daily.sign === today) { U.toast('今日已签到', 'bad'); return; }
    st.daily.sign = today;
    st.daily.signDay = (st.daily.signDay || 0) + 1;
    const day = st.daily.signDay;
    const s = 500 * Math.pow(2.1, st.area.idx) * (1 + day * 0.2);
    C.addStone(s);
    const bonus = [['grass2', 3], ['p_juqi#1', 2], ['stone1', 5], ['p_wudao#1', 1], ['key1', 1], ['book1', 1], ['tea', 1]];
    const b = bonus[(day - 1) % bonus.length];
    IT.add(b[0], b[1]);
    U.log(`<b class="c-good">签到成功（第 ${day} 天）</b>：灵石 ${U.fmt(s)} + ${IT.plainName(b[0])}×${b[1]}`, 'good');
    G.ui && G.ui.dirty('all');
  };

  /* ================= 每日活跃度 ================= */
  W.ACTIVE_GOALS = [
    { need: 100, rwd: { stone: 3000, extra: ['p_juqi#1', 2] } },
    { need: 300, rwd: { stone: 20000, extra: ['key1', 1] } },
    { need: 800, rwd: { stone: 150000, extra: ['talis_atk#0', 2] } },
    { need: 2000, rwd: { stone: 800000, extra: ['book2', 1] } }
  ];
  W.addActive = function (n) {
    const st = G.state;
    if (!st.daily) st.daily = { sign: 0, signDay: 0, active: 0, activeGot: {}, worldBoss: 0 };
    st.daily.active += n;
    for (let i = 0; i < W.ACTIVE_GOALS.length; i++) {
      const g = W.ACTIVE_GOALS[i];
      if (st.daily.active >= g.need && !st.daily.activeGot[i]) {
        st.daily.activeGot[i] = 1;
        C.addStone(g.rwd.stone);
        if (g.rwd.extra) IT.add(g.rwd.extra[0], g.rwd.extra[1]);
        U.log(`<b class="c-gold">【活跃度 ${g.need}】</b>灵石 +${U.fmt(g.rwd.stone)}${g.rwd.extra ? '，' + IT.plainName(g.rwd.extra[0]) + '×' + g.rwd.extra[1] : ''}`, 'good');
        U.toast('达成每日活跃度 ' + g.need, 'good');
      }
    }
  };

  /* ================= 世界 Boss ================= */
  W.WB_NAMES = ['噬天魔猿', '九幽冥凤', '太古苍龙', '混沌凶神'];
  W.WB_IMGS = ['wb_sky_ape.png', 'wb_ninehell_phoenix.png', 'wb_primordial_dragon.png', 'wb_chaos_god.png'];
  W.worldBossInfo = function () {
    const st = G.state;
    const today = new Date().toDateString();
    if (!st.worldBoss || st.worldBoss.day !== today) {
      // 血量以"历史最高战力"为基准：每日 5 次挑战、单次约 0.9~1.6 倍战力，
      // 5 倍基准可保证正常练度下当日内可击杀（原为 60 倍，永远打不死）
      const maxPower = Math.max(3000, st.stats.maxPower || 3000);
      const max = Math.floor(maxPower * 5);
      st.worldBoss = { day: today, hp: max, max, hits: 0, killed: false, idx: (st.rebirth.count) % W.WB_NAMES.length };
    }
    return st.worldBoss;
  };
  W.hitWorldBoss = function () {
    const st = G.state;
    const wb = W.worldBossInfo();
    if (wb.killed) { U.toast('今日的世界妖魔已被斩杀', 'bad'); return; }
    if (st.daily.worldBoss >= 5) { U.toast('今日挑战次数已用尽（5/5）', 'bad'); return; }
    st.daily.worldBoss++;
    W.addActive(6);
    const s = C.stats();
    const dmg = Math.floor(s.power * U.rnd(0.9, 1.6));
    wb.hp = Math.max(0, wb.hp - dmg);
    wb.hits++;
    let extra = '';
    if (wb.hp <= 0 && !wb.killed) {
      wb.killed = true;
      st.stats.worldBoss = (st.stats.worldBoss || 0) + 1;
      const rw = Math.floor(s.power * 40 * s.stone);
      C.addStone(rw);
      C.addExp(C.needExp(st.hero.level) * 0.4);      // 原为 1.2，等于白送 1.2 级
      IT.add('key1', 2);
      IT.add(U.pick(['book1', 'book2', 'book3']), 1);
      extra = ` <b class="c-gold">最后一击！</b>灵石 +${U.fmt(rw)}，秘境钥匙×2`;
      U.log(`<b class="c-gold">【世界妖魔】</b>你斩杀了 ${W.WB_NAMES[wb.idx]}！${extra}`, 'gold');
      U.toast('世界妖魔伏诛！', 'gold');
      G.fx && G.fx.breakthrough && G.fx.breakthrough();
    } else {
      U.log(`你对 ${W.WB_NAMES[wb.idx]} 造成 <b>${U.fmt(dmg)}</b> 点伤害（剩余 ${U.fmtPct(wb.hp / wb.max)}）`, 'kill');
    }
    G.ui && G.ui.dirty('all');
  };

  /* ================= 主线道途 ================= */
  W.QUESTS = [
    { id: 1, desc: '初窥仙途：达到筑基初期', check: (st) => st.hero.level >= 4, rwd: { stone: 2000 } },
    { id: 2, desc: '凝聚金丹：达到金丹初期', check: (st) => st.hero.level >= 8, rwd: { stone: 20000, item: ['p_wudao#2', 2] } },
    { id: 3, desc: '斩妖除魔：击杀 200 只妖兽', check: (st) => st.stats.kill >= 200, rwd: { stone: 15000 } },
    { id: 4, desc: '拜入宗门：加入任意宗门', check: (st) => !!st.sect.id, rwd: { stone: 10000 } },
    { id: 5, desc: '元婴出窍：达到元婴初期', check: (st) => st.hero.level >= 12, rwd: { stone: 200000, item: ['key1', 2] } },
    { id: 6, desc: '丹道初成：炼制 30 枚丹药', check: (st) => st.stats.alchemy >= 30, rwd: { stone: 80000 } },
    { id: 7, desc: '神兵利器：强化任意装备至 +8', check: (st) => (st.stats.enhanceMax || 0) >= 8, rwd: { stone: 150000 } },
    { id: 8, desc: '化神显威：达到化神初期', check: (st) => st.hero.level >= 16, rwd: { stone: 1.5e6, item: ['talis_atk#0', 3] } },
    { id: 9, desc: '灵兽相伴：获得一只灵兽', check: (st) => st.pet.list.length >= 1, rwd: { stone: 300000 } },
    { id: 10, desc: '踏遍山河：解锁第 6 片区域', check: (st) => (st.area.unlocked || 1) >= 6, rwd: { stone: 800000 } },
    { id: 11, desc: '天骄扬名：击败 3 位天骄', check: (st) => Object.keys(st.rivals ? st.rivals.beaten : {}).length >= 3, rwd: { stone: 3e6, item: ['book3', 1] } },
    { id: 12, desc: '半步登仙：达到大乘初期', check: (st) => st.hero.level >= 28, rwd: { stone: 2e7 } },
    { id: 13, desc: '洞府兴盛：任意建筑升至 10 级', check: (st) => Object.keys(st.home.buildings).some((k) => st.home.buildings[k].lv >= 10), rwd: { stone: 1.2e7 } },
    { id: 14, desc: '渡劫飞升：完成一次轮回', check: (st) => st.rebirth.count >= 1, rwd: { stone: 5e7, item: ['p_jindan#2', 1] } },
    { id: 15, desc: '道祖之境：达到道祖圆满', check: (st) => st.hero.level >= D.MAX_LEVEL, rwd: { stone: 5e8 } }
  ];
  W.checkQuest = function () {
    const st = G.state;
    if (!st.quest) st.quest = { done: {} };
    for (const q of W.QUESTS) {
      if (st.quest.done[q.id]) continue;
      if (q.check(st)) {
        st.quest.done[q.id] = 1;
        C.addStone(q.rwd.stone);
        if (q.rwd.item) IT.add(q.rwd.item[0], q.rwd.item[1]);
        U.log(`<b class="c-gold">【道途·${q.id}】</b>${q.desc} 完成！灵石 +${U.fmt(q.rwd.stone)}${q.rwd.item ? '，' + IT.plainName(q.rwd.item[0]) + '×' + q.rwd.item[1] : ''}`, 'gold');
        U.toast('道途目标达成：' + q.desc, 'gold');
        G.ui && G.ui.dirty('all');
      }
    }
  };
  W.questCount = () => Object.keys((G.state.quest || {}).done || {}).length;

  /* ================= 天骄榜 ================= */
  W.RIVAL_NAMES = ['剑痴·李寒山', '丹尊·苏若雪', '刀皇·燕十三', '魔君·殷无咎', '雷帝·姜太虚', '幽冥子·鬼无常', '天机子·玄玑', '剑仙·叶孤鸿'];
  W.RIVAL_IMGS = ['rival_li_hanshan.png', 'rival_su_ruoxue.png', 'rival_yan_shisan.png', 'rival_yin_wujiu.png', 'rival_jiang_taixu.png', 'rival_gui_wuchang.png', 'rival_xuanji.png', 'rival_ye_guhong.png'];
  W.rivalPower = function (i) {
    const base = Math.max(2000, G.state.stats.maxPower || 2000);
    return Math.floor(base * (0.55 + i * 0.42));
  };
  W.challengeRival = function (i) {
    const st = G.state;
    if (!st.rivals) st.rivals = { beaten: {}, cd: 0 };
    if (st.rivals.cd > U.now()) { U.toast('气势未复，还需 ' + U.fmtTime((st.rivals.cd - U.now()) / 1000), 'bad'); return; }
    st.rivals.cd = U.now() + 60000;
    W.addActive(5);
    const s = C.stats();
    const rp = W.rivalPower(i);
    const name = W.RIVAL_NAMES[i];
    const chance = U.clamp(0.5 + (s.power - rp) / (s.power + rp) * 1.6, 0.05, 0.95);
    if (U.chance(chance)) {
      const stone = Math.floor(rp * 1.6 * s.stone);
      const exp = C.needExp(st.hero.level) * 0.12;   // 原为 0.6，等于每次白送 0.6 级
      C.addStone(stone);
      C.addExp(exp);
      const first = !st.rivals.beaten[i];
      st.rivals.beaten[i] = 1;
      U.log(`<b class="c-gold">【天骄榜】</b>你力挫 <b>${name}</b>！灵石 +${U.fmt(stone)}，修为 +${U.fmt(exp)}${first ? '（首次击败！）' : ''}`, 'gold');
      U.toast('击败天骄 ' + name, 'gold');
    } else {
      st.hero.hp = Math.max(1, C.stats().hpMax * 0.2);
      U.log(`<b class="c-bad">【天骄榜】</b>你败于 <b>${name}</b> 之手，负伤而归。`, 'bad');
      U.toast('挑战失败', 'bad');
    }
    G.ui && G.ui.dirty('all');
  };

  /* ================= 每帧推进 ================= */
  /** 自动补种（灵田空地自动种下持有最多的灵草） */
  W.autoPlantTick = function () {
    const st = G.state;
    if (!st.flags.autoPlant) return;
    const empty = [];
    for (let i = 0; i < W.plotCount(); i++) {
      const p = st.farm.plots[i];
      if (!p || !p.seed) empty.push(i);
    }
    if (!empty.length) return;
    const cands = D.SEEDS.filter((s) => IT.has(s.id, 1)).sort((a, b) => IT.count(b.id) - IT.count(a.id));
    if (!cands.length) return;
    W.plant(empty[0], cands[0].id);
  };

  W.update = function (dt) {
    const st = G.state;
    W.updateBuildings();
    W.autoPlantTick();
    W._qAcc = (W._qAcc || 0) + dt;
    if (W._qAcc > 1) { W._qAcc = 0; W.checkQuest(); }
    if (st.event.next <= U.now() && !st.event.cur) W.rollEvent();
  };
})();
