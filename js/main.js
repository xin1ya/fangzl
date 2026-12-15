/* ============================================================
 *  main.js : 初始化 / 主循环 / 离线收益 / 事件绑定
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core, B = G.battle, W = G.world, UI = G.ui;
  const M = (G.main = {});

  let last = 0, saveAcc = 0;

  /* ================= 创建角色界面 =================
     流程实现在 js/ui_create.js（赐道号 → 测灵动画 → 定结果） */
  M.initCreate = function () {
    if (UI.createInit) UI.createInit();
  };

  /* ================= 进入游戏 ================= */
  M.enterGame = function (loaded) {
    U.$('#createScreen').style.display = 'none';
    U.$('#app').style.display = 'flex';
    U.clearLog();
    if (loaded) {
      M.afterLoad();
    } else {
      U.log('大道三千，殊途同归。愿你道途坦荡。', 'sys');
    }
    // 修复：音效开关持久化——从存档恢复到运行时
    if (G.fx) G.fx.sound = !!(G.state.flags && G.state.flags.sound);
    B.maxArea();
    if (G.state && G.state.flags && G.state.flags.theme) document.body.className = G.state.flags.theme;
    UI.applyLogFold();   // 恢复日志栏折叠态（theme 覆盖过 body.className，需在其后重放）
    UI.setTab('cultivate');
    UI.render();
    last = performance.now();
    requestAnimationFrame(M.loop);
  };

  M.afterLoad = function () {
    const st = G.state;
    // 修复：音效开关持久化——读档后恢复到运行时
    if (G.fx) G.fx.sound = !!(st.flags && st.flags.sound);
    for (const l of st.log.slice(-60)) {
      const box = U.$('#logBox');
      if (!box) break;
      const div = document.createElement('div');
      div.className = 'log-line ' + (l.c || '');
      div.innerHTML = l.m;
      box.appendChild(div);
    }
    M.offline();
    st.log = [];
  };

  /* ================= 离线收益 ================= */
  M.offline = function () {
    const st = G.state;
    const now = U.now();
    let dt = (now - (st.lastTick || now)) / 1000;
    st.lastTick = now;
    if (dt < 60) return;
    const cap = 8 * 3600;
    const raw = dt;
    dt = Math.min(dt, cap);
    const eff = 0.5;

    const s = C.stats();
    const expGain = C.qiRate() * dt * eff;
    const stoneMine = W.stoneRate() * dt;

    let kill = 0, fightExp = 0, fightStone = 0;
    if (st.area.autoFight && st.battle && st.battle.e) {
      const e = st.battle.e;
      // 修复：离线回合耗时曾硬编码 0.6 秒，未计入战斗档位/加速开关；统一用 B.roundSec() 口径
      const roundSec = B.roundSec();
      const pDps = s.atk * (1 - U.clamp(e.def / (e.def + e.defScale), 0, 0.85)) / roundSec;
      const mDps = e.atk * (1 - U.clamp(s.def / (s.def + s.defScale), 0, 0.85)) / roundSec;
      const ttk = e.hpMax / Math.max(1, pDps);
      if (mDps * ttk < s.hpMax * 0.7) {
        kill = Math.floor(dt / ttk);
        fightExp = kill * e.exp * 0.5;
        fightStone = kill * e.stone * 0.5;
      }
    }

    C.addExp(expGain + fightExp);
    C.addStone(stoneMine + fightStone);
    if (kill > 0) {
      st.stats.kill += kill;
      W.taskProgress('kill', kill);
      // 离线掉落（简化）
      const n = Math.min(200, Math.floor(kill * 0.4));
      if (n > 0) {
        const gi = U.clamp(Math.floor(st.area.idx / 1.5), 0, 9);
        G.items.add('grass' + U.clamp(gi + 1, 1, 10), n);
        G.items.add(U.pick(['drop1', 'drop2', 'drop3', 'drop4']), Math.floor(n / 2));
      }
    }

    const msg = `<div class="offline">
      <div class="of-title">闭关归来</div>
      <div class="dim">你神游太虚 ${U.fmtTime(raw)}${raw > cap ? '（离线收益最多结算 8 小时）' : ''}</div>
      <div class="kv"><span>修为增长</span><b class="c-good">+${U.fmt(expGain + fightExp)}</b></div>
      ${kill > 0 ? `<div class="kv"><span>挂机击杀</span><b>${U.fmt(kill)} 只</b></div>` : ''}
      <div class="kv"><span>灵石收入</span><b class="c-gold">+${U.fmt(stoneMine + fightStone)}</b></div>
      <button class="btn primary opt" data-a="closemodal">知道了</button>
    </div>`;
    setTimeout(() => UI.modal('离线结算', msg), 200);
  };

  /* ================= 打坐 ================= */
  M.meditate = function () {
    const st = G.state;
    const now = U.now();
    if (st.flags.meditateCd && st.flags.meditateCd > now) {
      U.toast('心神未复，还需 ' + U.fmtTime((st.flags.meditateCd - now) / 1000), 'bad');
      return;
    }
    st.flags.meditateCd = now + 60000;
    // 不与更强的聚灵符/悟道丹叠加：取效果更强的一方，避免打坐把高级 buff 顶掉
    const cur = st.buffs.qi;
    if (!cur || cur.t <= 0 || cur.pct <= 0.5) st.buffs.qi = { pct: 0.5, t: 20 };
    else U.toast('已有更强的修炼增益，打坐仅作静心', 'info');
    const before = st.hero.xinmo || 0;
    st.hero.xinmo = Math.max(0, before - 8);
    st.hero.danshu = Math.max(0, (st.hero.danshu || 0) - 5);
    C.invalidateStats();   // 打坐改动 buff/丹毒/心魔，属性缓存失效
    U.log('你盘膝而坐，五心朝天，灵气如潮水般涌入体内（20 秒内修炼速度 +50%）。', 'good');
    if (before > 0) U.log(`静心打坐，心魔 -${Math.min(8, before)}，丹毒 -5`, 'good');
    U.toast('进入打坐状态，修炼速度 +50%', 'good');
    UI.dirty('all');
  };

  /* ================= 主循环 ================= */
  M.loop = function (ts) {
    requestAnimationFrame(M.loop);
    if (!G.state) return;
    const st = G.state;
    let dt = (ts - last) / 1000;
    last = ts;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 1.0);

    // 帧级失效：每帧开头作废旧属性缓存，本帧内 stats() 只全量重算一次
    C.invalidateStats();

    st.playTime += dt;
    st.lastTick = U.now();

    // 修为
    C.addExp(C.qiRate() * dt);
    // buff
    C.tickBuffs(dt);
    // 自动维持悟道 buff
    if (st.flags.autoPill && !(st.buffs.qi && st.buffs.qi.t > 0)) {
      const k = G.items.findPillKey('p_wudao', true);
      if (k) G.items.usePill(k, true);
    }
    // 灵石矿
    const sr = W.stoneRate();
    if (sr > 0) C.addStone(sr * dt);
    // 战斗
    B.update(dt);
    // 世界
    W.update(dt);

    // 生命/法力回复
    const s = C.stats();
    if (!st.area.autoFight || !st.battle) {
      st.hero.hp = Math.min(s.hpMax, st.hero.hp + s.hpMax * (0.02 + s.regen) * dt);
      st.hero.mp = Math.min(s.mpMax, st.hero.mp + s.mpMax * 0.05 * dt);
    }

    // 丹毒自然消解
    if (st.hero.danshu > 0) st.hero.danshu = Math.max(0, st.hero.danshu - 0.02 * dt);

    // 每日检查
    G.stateMod.dailyCheck();

    // 自动存档
    saveAcc += dt;
    if (saveAcc > 15) { saveAcc = 0; G.stateMod.save(); }

    UI.tick(dt);
  };

  /* ================= 事件绑定 ================= */
  function bind() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-a]');
      if (!t) return;
      if (t.tagName === 'INPUT') return;
      e.preventDefault();
      if (!G.state && t.getAttribute('data-a') !== 'closemodal') return;
      UI.act(t.getAttribute('data-a'), t);
    });
    document.addEventListener('change', (e) => {
      const t = e.target.closest('[data-a]');
      if (!t) return;
      const a = t.getAttribute('data-a');
      if (a === 'flag' && G.state) {
        G.state.flags[t.getAttribute('data-k')] = t.checked;
        UI.dirty('all');
      }
      if (a === 'healAt' && G.state) { G.state.flags.healAt = +t.value; UI.dirty('all'); }
      if (a === 'sellQuality' && G.state) { G.state.flags.sellQuality = +t.value; UI.dirty('all'); }
      if (a === 'sound') {   // 修复：音效开关写入存档标志，刷新后由 enterGame/afterLoad 恢复
        G.fx.sound = t.checked;
        if (G.state) G.state.flags.sound = t.checked;
      }
    });
    document.addEventListener('click', (e) => {
      if (e.target.id === 'modalWrap') UI.closeModal();
    });
    // 快捷键：空格=打坐 B=突破 F=历练开关 E=一键最佳装备
    document.addEventListener('keydown', (e) => {
      if (!G.state) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') { e.preventDefault(); M.meditate(); }
      else if (e.key === 'b' || e.key === 'B') { C.doBreak(true); UI.dirty('all'); }
      else if (e.key === 'f' || e.key === 'F') {
        if (G.state.area.autoFight) B.stop(); else B.start(G.state.area.idx, G.state.area.mob, G.state.area.boss);
        UI.dirty('all');
      }
      else if (e.key === 'e' || e.key === 'E') G.items.equipBest();
    });
    const cl = U.$('#btnClearLog');
    if (cl) cl.onclick = U.clearLog;
    window.addEventListener('beforeunload', () => { if (G.state) G.stateMod.save(); });
    document.addEventListener('visibilitychange', () => { if (G.state) G.stateMod.save(); });
  }

  /* ================= 启动 ================= */
  window.addEventListener('DOMContentLoaded', function () {
    U.$('#bg').style.backgroundImage = 'url(assets/bg_main.png)';
    M.initCreate();
    bind();
  });
})();
