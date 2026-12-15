/* ============================================================
 *  ui.js : 界面调度 / 顶栏 / 交互 / 弹窗
 *  各页签的面板渲染在 js/ui_panels.js；创建角色流程在 js/ui_create.js
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core, IT = G.items, B = G.battle, W = G.world;
  const UI = (G.ui = {});

  /** 面板头图（宗门大殿 / 天骄榜 / 世界妖魔战场 / 坊市摊位 / 洞府），图挂了就整块隐藏 */
  const banner = (file, text) =>
    `<div class="panel-banner"><img src="assets/${file}" alt="" onerror="this.parentNode.style.display='none'" /><span>${text}</span></div>`;
  UI.banner = banner;   // 供 ui_panels.js 使用

  UI.TABS = [
    { id: 'char', name: '角色', bg: 'bg_main.png' },
    { id: 'cultivate', name: '修炼', bg: 'bg_cave.png' },
    { id: 'explore', name: '历练', bg: 'bg_battle.png' },
    { id: 'bag', name: '背包', bg: 'bg_cave.png' },
    { id: 'equip', name: '装备', bg: 'bg_ruins.png' },
    { id: 'alchemy', name: '丹道', bg: 'bg_cave.png' },
    { id: 'skill', name: '功法', bg: 'bg_sect.png' },
    { id: 'sect', name: '宗门', bg: 'bg_sect.png' },
    { id: 'home', name: '洞府', bg: 'bg_farm.png' },
    { id: 'pet', name: '灵兽', bg: 'bg_farm.png' },
    { id: 'event', name: '奇遇', bg: 'bg_ruins.png' },
    { id: 'quest', name: '道途', bg: 'bg_tribulation.png' },
    { id: 'ach', name: '成就', bg: 'bg_sect.png' },
    { id: 'rebirth', name: '轮回', bg: 'bg_tribulation.png' },
    { id: 'shop', name: '坊市', bg: 'bg_market.png' },
    { id: 'set', name: '设置', bg: 'bg_main.png' }
  ];
  UI.cur = 'cultivate';
  let dirtyAll = true;
  // 优化：战斗击杀驱动的全量重绘合并节流（最小间隔 0.28s 按累计 dt 计）；
  // 玩家点击交互（UI.act 路径）走 dirtyAll，仍在下一帧立即渲染。
  let killPending = false, killAcc = 0;
  const KILL_RENDER_MIN = 0.28;

  // 任何键位变化都请求一次整页重绘；'battle' 例外——战斗每回合都会调用它，
  // 若触发重绘会打断点击与滚动，这部分交给 updateBars 逐帧就地刷新。
  // src === 'kill' 表示来自战斗击杀/刷怪链路的重绘请求，合并节流。
  UI.dirty = function (k, src) {
    if (!k || k === 'all') {
      if (src === 'kill') { killPending = true; return; }
      dirtyAll = true; return;
    }
    if (k !== 'battle') dirtyAll = true;
  };
  UI.setTab = function (id) {
    UI.cur = id;
    dirtyAll = true;
    const t = UI.TABS.find((x) => x.id === id);
    const bg = U.$('#bg');
    if (bg && t) bg.style.backgroundImage = `url(assets/${t.bg})`;
  };

  /* ================= 顶部 ================= */
  // 优化：顶栏/进度条降频——值变化才写 DOM，页面标题限 1Hz
  const topCache = {};
  function setText(sel, v) {
    if (topCache[sel] === v) return;
    topCache[sel] = v;
    const el = U.$(sel);
    if (el) el.textContent = v;
  }
  UI.renderTop = function () {
    const st = G.state, s = C.stats();
    setText('#tbName', st.hero.name);
    const realm = D.levelName(st.hero.level);
    if (topCache.realm !== realm) {
      topCache.realm = realm;
      const r = U.$('#tbRealm');
      if (r) {
        r.textContent = realm;
        r.style.color = D.realmColor(st.hero.level);
        r.style.borderColor = D.realmColor(st.hero.level);
      }
    }
    const t = C.title();
    const titleHtml = (t ? art('title', t.id, 'title-badge') : '') + (t ? t.name : '');
    if (topCache.titleHtml !== titleHtml) {
      topCache.titleHtml = titleHtml;
      const tt = U.$('#tbTitle');
      if (tt) tt.innerHTML = titleHtml;
    }
    // 页面标题限 1Hz（原每帧重写）
    const docTitle = `${st.hero.name}·${realm} - 凡人修仙录`;
    const nowMs = U.now();
    if (topCache.docTitle !== docTitle && nowMs - (topCache.docTitleAt || 0) >= 1000) {
      topCache.docTitle = docTitle;
      topCache.docTitleAt = nowMs;
      document.title = docTitle;
    }
    // 记录历史最高战力（原由 stats() 副作用写入，stats() 已改为纯函数；挪到渲染路径）
    if (s.power > (st.stats.maxPower || 0)) st.stats.maxPower = s.power;
    setText('#tbStone', U.fmt(st.res.stone));
    setText('#tbPower', U.fmt(s.power));
    setText('#tbRate', U.fmt(C.qiRate()));
    setText('#tbContrib', U.fmt(st.sect.contrib || 0));
    setText('#tbFate', st.rebirth.count + '转/' + st.rebirth.points + '点');
    setText('#tbTime', U.fmtClock(st.playTime));
  };

  UI.updateBars = function () {
    const st = G.state, s = C.stats();
    const need = C.needExp(st.hero.level);
    setBar('#barHp', st.hero.hp / s.hpMax, '#txtHp', U.fmt(Math.max(0, Math.floor(st.hero.hp))) + '/' + U.fmt(s.hpMax));
    setBar('#barMp', st.hero.mp / s.mpMax, '#txtMp', U.fmt(Math.floor(st.hero.mp)) + '/' + U.fmt(s.mpMax));
    setBar('#barExp', st.hero.exp / need, '#txtExp', U.fmt(Math.floor(st.hero.exp)) + '/' + U.fmt(need));
    const bt = st.battle;
    if (bt && bt.e) {
      const p = U.clamp(bt.ehp / bt.e.hpMax, 0, 1);
      setBar('#barMob', p, '#txtMob', U.fmt(Math.max(0, Math.floor(bt.ehp))) + '/' + U.fmt(bt.e.hpMax));
    }
  };
  // 优化：进度条值变化才写 DOM；宽度量化到 0.1%，避免亚像素级重写
  const barCache = {};
  function setBar(sel, p, txtSel, txt) {
    const w = (Math.round(U.clamp(p, 0, 1) * 1000) / 10) + '%';
    if (barCache[sel] !== w) {
      barCache[sel] = w;
      const el = U.$(sel);
      if (el) el.style.width = w;
    }
    if (barCache[txtSel] !== txt) {
      barCache[txtSel] = txt;
      const t = U.$(txtSel);
      if (t) t.textContent = txt;
    }
  }

  /* ================= 面板 ================= */
  UI.renderPanel = function () {
    const p = U.$('#panel');
    if (!p) return;
    const keep = p.scrollTop;
    const f = UI['render_' + UI.cur];
    p.innerHTML = f ? f() : '<div class="p">建设中…</div>';
    if (keep) p.scrollTop = keep;   // #panel 可滚动，重绘后必须复位，否则列表一直弹回顶部
  };

  UI.renderTabs = function () {
    U.$('#tabs').innerHTML = UI.TABS.map((t) =>
      `<button class="tab ${t.id === UI.cur ? 'on' : ''}" data-a="tab" data-id="${t.id}">${t.name}${t.id === 'event' && G.state.event.cur ? '<i class="dot"></i>' : ''}</button>`
    ).join('');
  };

  /* ---------- 战力明细 ---------- */
  UI.showPowerDetail = function () {
    const st = G.state, s = C.stats();
    const rows = [
      ['基础（境界）', C.baseStats(st.hero.level).atk],
      ['灵根', C.root().name + ' ×' + C.root().atk],
      ['体质', C.body().name + ' ×' + C.body().atk],
      ['已穿装备', Object.keys(st.equip).length + ' 件'],
      ['套装加成', s.setN >= 2 ? `${s.setName}×${s.setN}：攻 +${(s.setAtk * 100).toFixed(0)}%` : '无'],
      ['功法加成', Object.keys(st.skills.learned).length + ' 门'],
      ['宗门', st.sect.id ? C.sect().name + ' · ' + D.SECT_RANKS[st.sect.rank].name : '无'],
      ['护山大阵', C.buildingLv('hushan') + ' 级'],
      ['灵兽', W.activePet() ? D.PETS.find((p) => p.id === W.activePet().id).name : '无'],
      ['转生加成', st.rebirth.count + ' 次（攻 +' + st.rebirth.bonus.atk * 10 + '%）'],
      ['丹毒 / 心魔', (s.danshu || 0).toFixed(0) + ' / ' + (s.xinmo || 0).toFixed(0)],
      ['境界压制', '见修炼页']
    ];
    UI.modal('战力构成明细', `
      <div class="kv"><span>总战力</span><b class="c-gold">${U.fmt(s.power)}</b></div>
      <div class="kv"><span>攻击</span><b>${U.fmt(s.atk)}</b></div>
      <div class="kv"><span>生命</span><b>${U.fmt(s.hpMax)}</b></div>
      <div class="kv"><span>防御</span><b>${U.fmt(s.def)}（减伤 ${U.fmtPct(s.def / (s.def + s.defScale))}）</b></div>
      <div class="kv"><span>暴击 / 暴伤</span><b>${U.fmtPct(s.crit)} / ${U.fmtPct(s.critd)}</b></div>
      <hr/>
      ${rows.map((r) => `<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}
      <button class="btn opt" data-a="closemodal">关闭</button>`);
  };

  UI.bagFilter = 'all';

  /* ================= 主渲染 ================= */
  UI.render = function () {
    if (!G.state) return;
    UI.renderTabs();
    UI.renderTop();
    UI.renderPanel();
    UI.updateBars();
  };

  /* 指针按下期间不重建面板：
     mousedown 与 mouseup 之间若把按钮从 DOM 里换掉，click 事件根本不会触发
     —— 这就是「历练开始后点停止没反应」的根因。 */
  let pointerAt = 0;
  try {
    document.addEventListener('pointerdown', () => { pointerAt = performance.now(); }, true);
    document.addEventListener('pointerup', () => { pointerAt = 0; }, true);
    document.addEventListener('pointercancel', () => { pointerAt = 0; }, true);
    window.addEventListener('blur', () => { pointerAt = 0; });
    document.addEventListener('pointerleave', () => { pointerAt = 0; });
  } catch (e) { /* 无头环境无 DOM 事件，忽略 */ }
  function pointerBusy() { return pointerAt > 0 && (performance.now() - pointerAt) < 4000; }

  /** 只有「无事件驱动的倒计时」页面才需要定时重绘；
   *  explore/pet/rebirth 的刷新由击杀、升级等真实事件触发，避免战斗中反复重建 DOM。
   *  char 页有 buff 倒计时，同样需要低频（0.5s）定时重绘。 */
  const TIMED_TABS = ['char', 'cultivate', 'home', 'event'];

  UI.tick = function (dt) {
    if (!G.state) return;
    UI.updateBars();
    UI.renderTop();
    // 击杀节流的 pending 请求按累计 dt 升级为正式重绘（合并高频击杀重绘）
    if (killPending) {
      killAcc += dt;
      if (killAcc >= KILL_RENDER_MIN) { killPending = false; killAcc = 0; dirtyAll = true; }
    } else killAcc = 0;
    UI._acc = (UI._acc || 0) + dt;
    if (dirtyAll) {
      if (pointerBusy()) return;            // 等这次点击走完再重绘
      dirtyAll = false;
      killPending = false; killAcc = 0;     // 本次正式重绘已覆盖击杀 pending
      UI._acc = 0;
      UI.render();
      return;
    }
    if (UI._acc > 0.5 && TIMED_TABS.indexOf(UI.cur) >= 0) {
      UI._acc = 0;
      UI.render();
    }
  };

  /* ================= 日志栏折叠 ================= */
  /** 按 flags.logFold 同步 body.logfold 类与折叠按钮文案（进游戏/切主题后也要重放） */
  UI.applyLogFold = function () {
    const v = !!(G.state && G.state.flags && G.state.flags.logFold);
    const cls = document.body.classList;
    if (v) cls.add('logfold'); else cls.remove('logfold');
    const b = U.$('#btnLogFold');
    if (b) b.textContent = v ? '展开' : '收起';
  };

  /* ================= 动作分发 ================= */
  UI.act = function (a, el) {
    const st = G.state;
    const id = el.getAttribute('data-id');
    // 注意：列表类元素统一使用 data-i 传下标，data-id 用于字符串主键
    const idx = el.getAttribute('data-i');
    switch (a) {
      case 'tab': UI.setTab(id); UI.render(); break;
      case 'meditate': G.main.meditate(); break;
      case 'useqingxin': {
        const k = IT.findPillKey('p_qingxin');
        if (!k) { U.toast('没有清心丹，可在丹道炼制', 'bad'); break; }
        IT.usePill(k);
        break;
      }
      case 'break': C.doBreak(true); UI.dirty('all'); break;
      // 区域 / 目标的选择只改「选中项」；是否开打由「开始历练」按钮决定。
      // 若当前正在挂机，切换目标后继续打新目标，不会中断挂机。
      case 'area': {
        const ni = U.clamp(+idx, 0, B.maxArea());
        if (ni !== st.area.idx) { st.area.idx = ni; st.area.mob = 0; }   // 只有换区才重置目标
        st.area.boss = false;
        if (st.area.autoFight) B.start(st.area.idx, st.area.mob, false);
        UI.dirty('all'); break;
      }
      case 'mob': {
        st.area.mob = U.clamp(+idx, 0, D.AREAS[st.area.idx].mobs.length - 1);
        st.area.boss = false;
        if (st.area.autoFight) B.start(st.area.idx, st.area.mob, false);
        UI.dirty('all'); break;
      }
      case 'boss': {
        st.area.boss = true;
        if (st.area.autoFight) B.start(st.area.idx, st.area.mob, true);
        UI.dirty('all'); break;
      }
      case 'fight':
        if (st.area.autoFight) { B.stop(); U.log('你收起法器，停止历练。', 'sys'); }
        else B.start(st.area.idx, st.area.mob, st.area.boss);
        UI.dirty('all'); break;
      case 'secret': B.startSecret(+(el.getAttribute('data-v') || 0)); UI.dirty('all'); break;
      case 'sweep': B.sweep(+(el.getAttribute('data-v') || 10)); break;
      case 'speed': st.flags.battleSpeed = +(el.getAttribute('data-v') || 1); UI.dirty('all'); break;
      case 'tactic': st.flags.tactic = el.getAttribute('data-v'); UI.dirty('all'); break;
      case 'wbhit': W.hitWorldBoss(); break;
      case 'use': IT.usePill(el.getAttribute('data-k')); break;
      case 'craft': IT.craft(el.getAttribute('data-r'), +(el.getAttribute('data-n') || 1)); break;
      case 'compose': W.composeBook(); break;
      case 'equip': IT.equip(el.getAttribute('data-uid')); break;
      case 'unequip': IT.unequip(el.getAttribute('data-slot')); break;
      case 'enh': IT.enhance(el.getAttribute('data-uid')); break;
      case 'reroll': IT.reroll(el.getAttribute('data-uid')); break;
      case 'lockafx': IT.toggleLock(el.getAttribute('data-uid'), +el.getAttribute('data-i')); break;
      case 'punch': IT.punch(el.getAttribute('data-uid')); break;
      case 'unsock': IT.removeGem(el.getAttribute('data-uid'), +el.getAttribute('data-i')); break;
      case 'insock': {
        const uid = el.getAttribute('data-uid');
        const opts = Object.keys(IT.GEMS).map((g) =>
          `<button class="btn opt" data-a="doinlay" data-uid="${uid}" data-gem="${g}">${ico(D.ITEMS[g].icon)} ${D.ITEMS[g].name}（拥有 ${IT.count(g)}）— ${D.ITEMS[g].desc}</button>`).join('');
        UI.modal('选择镶嵌的灵玉', opts + '<button class="btn opt" data-a="closemodal">取消</button>');
        break;
      }
      case 'doinlay': IT.inlay(el.getAttribute('data-uid'), el.getAttribute('data-gem')); UI.closeModal(); break;
      case 'dismantle': IT.dismantle(el.getAttribute('data-uid')); break;
      case 'dismantleJunk': IT.dismantleJunk(); break;
      case 'selleq': IT.sellEquip(el.getAttribute('data-uid')); break;
      case 'sellAllBad': {
        let n = 0, sum = 0;
        st.storage = st.storage.filter((it) => {
          if (it.q === 0 && it.enh === 0) { sum += IT.sellPrice(it); n++; return false; }
          return true;
        });
        C.addStone(sum);
        U.log(`批量出售 ${n} 件凡品装备，获得灵石 ${U.fmt(sum)}`, 'item');
        UI.dirty('all'); break;
      }
      case 'upskill': W.upSkill(id); break;
      case 'cultivate': W.cultivate(); break;
      case 'toggleActive': W.toggleActive(id); break;
      case 'join': W.joinSect(id); break;
      case 'leave': W.leaveSect(); break;
      case 'submittask': W.submitTask(+idx); break;
      case 'promote': W.promote(); break;
      case 'salary': W.claimSalary(); break;
      case 'sectbuy': W.sectBuy(+idx); break;
      case 'sectwar': W.sectWar(+idx); break;
      case 'slot': {
        const r = G.stateMod.setSlot(el.getAttribute('data-v'));
        if (r === 'loaded') { U.toast('已切换到该槽位', 'good'); G.main.afterLoad(); }
        else if (r === 'copy') U.toast('已复制到新槽位', 'good');
        UI.dirty('all');
        break;
      }
      case 'build': W.upgradeBuilding(id); break;
      case 'speedbuild': W.speedBuilding(id); break;
      case 'plant': {
        const seeds = D.SEEDS.filter((s) => IT.has(s.id, 1));
        if (!seeds.length) { U.toast('没有可种植的种子（可用对应灵草代替）', 'bad'); break; }
        G.ui.modal('选择要种植的灵药', seeds.map((s) =>
          `<button class="btn opt" data-a="doplant" data-i="${el.getAttribute('data-i')}" data-seed="${s.id}">${D.ITEMS[s.id].name}（${U.fmtTime(s.time)}）</button>`).join('') +
          `<div class="dim">提示：使用背包中的灵草作为种子</div>`);
        break;
      }
      case 'doplant': W.plant(+el.getAttribute('data-i'), el.getAttribute('data-seed')); G.ui.closeModal(); break;
      case 'plantseed': {
        const idx = st.farm.plots.findIndex((p) => !p.seed);
        if (idx < 0) { U.toast('没有空地，请先升级灵田', 'bad'); break; }
        W.plant(idx, id); break;
      }
      case 'harvest': W.harvest(+idx); break;
      case 'harvestAll': W.harvestAll(); break;
      case 'plantAll': W.plantAll(); break;
      case 'rerollTasks': W.rerollTasks(); break;
      case 'equipBest': IT.equipBest(); break;
      case 'rival': W.challengeRival(+idx); break;
      case 'setpet': W.setActivePet(+idx); break;
      case 'feedpet': W.feedPet(); break;
      case 'evchoose': W.chooseEvent(+idx); break;
      case 'fate': W.spendFate(el.getAttribute('data-t')); break;
      case 'rebirth':
        G.ui.modal('确认渡劫轮回？',
          `<div class="dim">你将失去当前境界，换取 <b class="c-gold">${C.rebirthGain()}</b> 点天命（保留装备、物品、洞府、宗门、成就与灵兽）。</div>
           <button class="btn primary opt" data-a="dorebirth">确认轮回</button>
           <button class="btn opt" data-a="closemodal">再想想</button>`);
        break;
      case 'dorebirth': C.doRebirth(); G.ui.closeModal(); break;
      case 'buy': IT.buy(D.SHOP[+idx]); break;
      case 'buy10': IT.buy(D.SHOP[+idx], 10); break;
      case 'sellmat': IT.sellMat(id, st.bag[id] || 0); break;
      case 'sellJunk': {
        const pv = IT.junkPreview();
        if (!pv.cnt) { U.toast('没有可清理的材料', 'bad'); break; }
        const lines = pv.list.slice(0, 12).map(([id2, n]) => `${D.ITEMS[id2].name} ×${n}`).join('、');
        G.ui.modal('确认清理低级材料？',
          `<div class="dim">将出售 ${pv.cnt} 件材料，获得灵石 <b class="c-gold">${U.fmt(pv.total)}</b>。<br/>
           灵玉、功法残卷与灵石碎片（洞府建材）不会被清理。</div>
           <div class="dim" style="margin:6px 0">${lines}${pv.list.length > 12 ? ' …' : ''}</div>
           <button class="btn primary opt" data-a="doselljunk">确认清理</button>
           <button class="btn opt" data-a="closemodal">取消</button>`);
        break;
      }
      case 'doselljunk': IT.sellAllJunk(); G.ui.closeModal(); break;
      case 'bagfilter': UI.bagFilter = el.getAttribute('data-v'); UI.dirty('all'); break;
      case 'logfilter': {
        const box = U.$('#logBox');
        if (box) box.setAttribute('data-f', el.getAttribute('data-v') || '');
        break;
      }
      // 日志栏折叠：只改展示状态，不触碰日志本身
      case 'logfold': {
        st.flags.logFold = !st.flags.logFold;
        UI.applyLogFold();
        break;
      }
      case 'enh10': IT.enhanceTo(el.getAttribute('data-uid'), 10); break;
      case 'powerdetail': UI.showPowerDetail(); break;
      case 'theme': {
        const v = el.getAttribute('data-v') || '';
        document.body.className = v;   // 注意：直接覆盖 className 会丢掉 logfold，下面补回
        if (G.state) { G.state.flags.theme = v; }
        UI.applyLogFold();
        UI.dirty('all');
        break;
      }
      case 'sign': W.sign(); break;
      case 'save': G.stateMod.save(); U.toast('已存档', 'good'); break;
      case 'export': {
        const t = G.stateMod.export();
        const ta = U.$('#saveText');
        if (ta) ta.value = t;
        U.copyText(t);
        break;
      }
      case 'import': {
        const ta = U.$('#saveText');
        if (ta && ta.value.trim()) {
          if (G.stateMod.import(ta.value)) { U.toast('导入成功', 'good'); UI.dirty('all'); G.main.afterLoad(); }
        } else U.toast('请先粘贴存档字符串', 'bad');
        break;
      }
      case 'reset':
        G.ui.modal('确认删除存档？', `<div class="dim">此操作不可恢复！</div>
          <button class="btn danger opt" data-a="doreset">确认删除</button>
          <button class="btn opt" data-a="closemodal">取消</button>`);
        break;
      case 'doreset':
        G.stateMod.reset(); G.ui.closeModal(); location.reload(); break;
      case 'closemodal': G.ui.closeModal(); break;
    }
    // 任何点击交互后统一失效一次属性缓存，兜底事件链路里的状态变更
    C.invalidateStats();
  };

  /* ================= 弹窗 ================= */
  UI.modal = function (title, html) {
    U.$('#modalBox').innerHTML = `<div class="modal-title">${title}</div><div class="modal-body">${html}</div>`;
    U.$('#modalWrap').style.display = 'flex';
  };
  UI.closeModal = function () {
    U.$('#modalWrap').style.display = 'none';
  };
})();
