/* ============================================================
 *  ui_create.js : 创建角色流程
 *  阶段一 赐道号 → 阶段二 测灵（灵根 / 体质 / 出身 依次开牌，配旁白）
 *          → 阶段三 定结果（单项可换 / 整体重抽 / 开启仙途）
 *  抽卡动画：卡背入场 → 洗牌换图（setInterval）→ 定格揭示 → 分级特效
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data;
  const UI = G.ui;
  const art = window.art;
  const C = (G.create = G.create || {});

  const SURNAME = ['李', '王', '张', '刘', '陈', '杨', '赵', '周', '吴', '徐', '孙', '马', '朱', '胡', '林', '何', '高', '罗', '叶', '苏'];
  const GIVEN = ['无尘', '长风', '青玄', '墨白', '云舟', '寒山', '知微', '问天', '玄机', '若虚', '归尘', '清羽', '子墨', '流云', '听雪', '沧溟', '星河', '忘川', '扶摇', '北辰'];
  const randName = () => U.pick(SURNAME) + U.pick(GIVEN);

  /* 旁白（开牌前 / 开牌后） */
  const NARR = {
    root: { wait: '气海翻涌，五感渐明……且看此子灵根如何。', hit: (r) => `灵根既定：【${r.name}】——${r.desc}` },
    body: { wait: '筋骨齐鸣，气血如潮……再观此子肉身根骨。', hit: (b) => `体质已成：【${b.name}】——${b.desc}` },
    bg: { wait: '往事如烟，命数初显……最后定其出身气运。', hit: (b) => `出身已定：【${b.name}】——${b.desc}` },
  };

  const pick = { root: null, body: null, bg: null };
  C.pick = pick;

  /* ---------- 稀有度体系 ---------- */
  const TIER_C = ['#8b9bb0', '#7ee081', '#6ab7ff', '#c07dff', '#ffd76a'];
  const TIER_N = ['凡', '良', '稀', '绝', '传说'];
  /** 按权重在池内降序排名：越稀有 tier 越高（0 凡 / 1 良 / 2 稀 / 3 绝 / 4 传说） */
  function tierOf(pool, item) {
    if (!pool || !pool.length || !item) return 0;
    const sorted = pool.slice().sort((a, b) => b.w - a.w);
    let rank = sorted.indexOf(item);
    if (rank < 0) rank = 0;
    const frac = pool.length > 1 ? rank / (pool.length - 1) : 0;
    return frac <= 0.2 ? 0 : frac <= 0.45 ? 1 : frac <= 0.7 ? 2 : frac <= 0.9 ? 3 : 4;
  }
  C.tierOf = tierOf;

  const POOLS = { root: () => D.ROOTS, body: () => D.BODIES, bg: () => D.BACKGROUNDS };
  const ART_KIND = { root: 'root', body: 'body', bg: 'origin' };
  const KIND_LABEL = { root: '灵根', body: '体质', bg: '出身' };

  /* ---------- 定时器登记（重抽前统一清理，防止叠加） ---------- */
  const timers = { t: [], i: [] };
  let typingTimer = null;
  function T(fn, ms) { const id = setTimeout(fn, ms); timers.t.push(id); return id; }
  function I(fn, ms) {
    if (typeof setInterval !== 'function') return 0;
    const id = setInterval(fn, ms); timers.i.push(id); return id;
  }
  function clearTimers() {
    timers.t.forEach((id) => { if (typeof clearTimeout === 'function') clearTimeout(id); });
    timers.i.forEach((id) => { if (typeof clearInterval === 'function') clearInterval(id); });
    timers.t = []; timers.i = [];
    if (typingTimer) { if (typeof clearTimeout === 'function') clearTimeout(typingTimer); typingTimer = null; }
  }

  /** 打字机旁白（无定时器环境下直接整段显示） */
  function say(text) {
    const box = U.$('#crNarration');
    if (!box) return;
    if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
    if (!text) { box.innerHTML = ''; return; }
    if (typeof box.dataset === 'undefined') { box.innerHTML = text; return; }
    box.innerHTML = '';
    let i = 0;
    const step = () => {
      box.textContent = text.slice(0, ++i);
      if (i < text.length) typingTimer = setTimeout(step, 28);
      else typingTimer = null;
    };
    step();
    // 兜底：极端情况下立刻显示全文
    setTimeout(() => { if (box.textContent !== text) box.textContent = text; }, text.length * 30 + 60);
  }

  const $ = (id) => U.$('#' + id);

  function show(id, on) {
    const el = $(id);
    if (el) el.style.display = on ? 'block' : 'none';
  }
  function stage(name) {
    show('crStageName', name === 'name');
    show('crStageGacha', name === 'gacha');
    show('crStageResult', name === 'result');
    C.stage = name;
  }

  /* ---------- 卡片渲染（竖版） ---------- */
  function card(kind, o, extra, ribbon) {
    const notes = {
      root: `修炼 ×${o.qi} · 攻击 ×${o.atk} · 突破 ${o.break >= 0 ? '+' : ''}${(o.break * 100).toFixed(0)}%`,
      body: `生命 ×${o.hp} · 攻击 ×${o.atk} · 防御 ×${o.def}${o.crit ? ' · 暴击 +' + (o.crit * 100).toFixed(0) + '%' : ''}`,
      bg: o.desc,
    };
    const t = tierOf(POOLS[kind](), o);
    return `<div class="gacha-card ${kind} tier${t}${extra ? ' ' + extra : ''}" style="--tier-c:${TIER_C[t]}">
      ${ribbon ? `<div class="gc-tier">${TIER_N[t]}</div>` : ''}
      <div class="gc-face">${art(ART_KIND[kind], o.id, 'gc-img')}</div>
      <div class="gc-main">
        <div class="gc-name">${o.name}</div>
        <div class="gc-note">${notes[kind] || ''}</div>
      </div>
    </div>`;
  }

  /** 卡背：径向光晕 + 双灵环 + 卦象（三横，纯 CSS 绘制） */
  function backFace() {
    return `<div class="gc-face"><div class="gc-back">
      <i class="gc-ring r1"></i><i class="gc-ring r2"></i>
      <span class="gc-gua"><i></i><i></i><i></i></span>
    </div></div>`;
  }
  /** 洗牌面：候选意象图快速轮换 + 抖动 + 灵环 */
  function shuffleFace(kind) {
    const pool = POOLS[kind]();
    const src = G.icons && G.icons.artSrc ? G.icons.artSrc(ART_KIND[kind], pool[0].id) : null;
    const img = src ? `<img class="gs-img" src="${src}" alt="">` : '';
    return `<div class="gc-face"><div class="gc-shuffle">${img}
      <i class="gc-ring r1"></i><i class="gc-ring r2"></i>
    </div></div>`;
  }

  function renderSlots(activeKind) {
    const slots = {
      root: $('slotRoot'), body: $('slotBody'), bg: $('slotBg'),
    };
    ['root', 'body', 'bg'].forEach((k) => {
      const el = slots[k];
      if (!el) return;
      if (k === activeKind) {
        el.innerHTML = `<div class="gacha-card pending rolling ${k}">${shuffleFace(k)}
          <div class="gc-main"><div class="gc-name dim">${KIND_LABEL[k]}</div>
          <div class="gc-note dim">测灵中…</div></div>
        </div>`;
      } else if (!pick[k]) {
        el.innerHTML = `<div class="gacha-card pending ${k}">${backFace()}
          <div class="gc-main"><div class="gc-name dim">${KIND_LABEL[k]}</div>
          <div class="gc-note dim">静待天机</div></div>
        </div>`;
      } else {
        el.innerHTML = card(k, pick[k], 'reveal');
      }
    });
  }

  /* ---------- 分级特效 ---------- */
  function tierFx(slotEl, tier) {
    if (tier >= 3) {
      const fl = $('crFlash');
      if (fl && fl.classList) {
        fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
        T(() => { fl.classList.remove('go'); }, 700);
      }
    }
    if (tier >= 4 && slotEl && typeof slotEl.querySelector === 'function'
        && typeof document !== 'undefined' && document.createElement) {
      const c = slotEl.querySelector('.gacha-card');
      if (c && c.appendChild) {
        for (let i = 0; i < 8; i++) {
          const s = document.createElement('i');
          s.className = 'spark s' + i;
          c.appendChild(s);
          T(() => { if (s && s.remove) s.remove(); }, 900);
        }
      }
    }
  }

  /* ---------- 测灵流程 ---------- */
  function rollOne(kind, done) {
    pick[kind] = kind === 'bg' ? U.weighted(D.BACKGROUNDS)
      : kind === 'root' ? U.weighted(D.ROOTS) : U.weighted(D.BODIES);
    renderSlots(kind);
    say(NARR[kind].wait);
    const pool = POOLS[kind]();
    const slotEl = $(kind === 'root' ? 'slotRoot' : kind === 'body' ? 'slotBody' : 'slotBg');
    // 洗牌换图：setInterval 轮换候选池意象图（无定时器环境自动跳过）
    let si = 0;
    I(() => {
      si++;
      if (!slotEl || typeof slotEl.querySelector !== 'function') return;
      const img = slotEl.querySelector('.gs-img');
      if (!img) return;
      const src = G.icons && G.icons.artSrc ? G.icons.artSrc(ART_KIND[kind], pool[si % pool.length].id) : null;
      if (src) img.src = src;
    }, 90);
    T(() => {
      // 定格揭示：停洗牌 → 结果卡 → 重触发翻转动画
      timers.i.forEach((id) => { if (typeof clearInterval === 'function') clearInterval(id); });
      timers.i = [];
      renderSlots(null);
      if (slotEl) {
        const c = slotEl.querySelector && slotEl.querySelector('.gacha-card');
        if (c && c.classList) { c.classList.remove('reveal'); void c.offsetWidth; c.classList.add('reveal'); }
      }
      tierFx(slotEl, tierOf(pool, pick[kind]));
      say(NARR[kind].hit(pick[kind]));
      if (done) done();
    }, 1300);
  }

  /** 预热三池全部意象图，避免洗牌时首帧空白 */
  function preload() {
    if (typeof Image !== 'function' || !G.icons || !G.icons.artSrc) return;
    ['root', 'body', 'bg'].forEach((k) => POOLS[k]().forEach((o) => {
      const src = G.icons.artSrc(ART_KIND[k], o.id);
      if (src) { const im = new Image(); im.src = src; }
    }));
  }

  function startGacha(after) {
    clearTimers();
    pick.root = null; pick.body = null; pick.bg = null;
    preload();
    stage('gacha');
    renderSlots('root');
    say('引气入体，静心凝神——测灵开始。');
    T(() => rollOne('root', () => {
      T(() => rollOne('body', () => {
        T(() => rollOne('bg', () => {
          T(() => { stage('result'); renderResult(); }, 700);
        }), 600);
      }), 600);
    }), 600);
    if (after) after();
  }

  function renderResult() {
    const box = $('crResultCards');
    if (!box) return;
    box.innerHTML =
      `<div class="gc-wrap" style="--d:0ms">${card('root', pick.root, 'deal with-reroll', true)}
        <button class="btn tiny" data-cr="reroll" data-k="root">换</button></div>
       <div class="gc-wrap" style="--d:150ms">${card('body', pick.body, 'deal with-reroll', true)}
        <button class="btn tiny" data-cr="reroll" data-k="body">换</button></div>
       <div class="gc-wrap" style="--d:300ms">${card('bg', pick.bg, 'deal', true)}</div>`;
  }

  /* ---------- 对外 ---------- */
  C.init = function () {
    $('inName').value = randName();
    stage('name');

    $('btnRerollName').onclick = () => ($('inName').value = randName());
    $('btnBeginTest').onclick = () => startGacha();
    $('btnRerollAll').onclick = () => { say(''); startGacha(); };
    $('btnConfirmCreate').onclick = () => {
      if (!pick.root || !pick.body || !pick.bg) { startGacha(); return; }
      const name = ($('inName').value || '').trim() || randName();
      G.stateMod.create(name, pick.root.id, pick.body.id, pick.bg.id);
      G.main.enterGame();
    };

    // 结果区：单项重抽
    const res = $('crStageResult');
    if (res) {
      res.addEventListener('click', (e) => {
        const t = e.target.closest('[data-cr="reroll"]');
        if (!t) return;
        const k = t.getAttribute('data-k');
        if (k === 'root' || k === 'body') {
          clearTimers();
          stage('gacha');
          renderSlots(k);
          rollOne(k, () => { T(() => { stage('result'); renderResult(); }, 650); });
        }
      });
    }

    // 存档续玩
    G.stateMod.loadSlot();
    if (G.stateMod.has()) {
      const info = G.stateMod.slotInfo(G.stateMod.slot);
      const btn = $('btnContinue');
      if (btn) {
        btn.style.display = 'inline-block';
        if (info) btn.textContent = `继续修行（${info.name}·${D.levelName(info.level)}·槽${G.stateMod.slot.slice(-1)}）`;
        btn.onclick = () => { if (G.stateMod.load()) G.main.enterGame(true); else U.toast('没有可用存档', 'bad'); };
      }
    }
  };

  G.ui.createInit = C.init;
})();
