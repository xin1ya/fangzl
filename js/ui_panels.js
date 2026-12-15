/* ============================================================
 *  ui_panels.js : 各页签面板渲染（从 ui.js 拆出，便于分模块维护）
 *  公共调度 / 顶栏 / 交互 / 弹窗仍在 ui.js
 *  依赖：util / data / core / items / battle / world / icons(ico, art)
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const U = G.util, D = G.data, C = G.core, IT = G.items, B = G.battle, W = G.world;
  const UI = G.ui;
  const banner = UI.banner;
  const ico = window.ico, art = window.art;

  /* ================= 角色 =================
     原左侧栏（人物属性 / 状态 buff / 快捷操作）整体迁入此页，
     并补上头卡与天命三卡，让创建时的抽卡素材在局内放大展示 */
  UI.render_char = function () {
    const st = G.state, s = C.stats();
    const need = C.needExp(st.hero.level);
    const t = C.title();
    const rt = C.root(), bd = C.body(), bgd = C.bg();
    const rc = D.realmColor(st.hero.level);

    /* 天命三卡：加成简述与创建页抽卡卡（ui_create.js notes）同一口径 */
    const fateCard = (kind, o, label, note, extra) => `<div class="card char-fate">
        ${art(kind, o.id, 'char-art')}
        <div class="cf-label">${label}</div>
        <div class="cf-name">${o.name}</div>
        <div class="cf-note">${note}</div>
        ${extra ? `<div class="cf-desc dim">${extra}</div>` : ''}
      </div>`;
    const bgMod = bgd.mod;
    const fateHtml =
      fateCard('root', rt, '灵根',
        `修炼 ×${rt.qi} · 攻击 ×${rt.atk} · 突破 ${rt.break >= 0 ? '+' : ''}${(rt.break * 100).toFixed(0)}%`, rt.desc) +
      fateCard('body', bd, '体质',
        `生命 ×${bd.hp} · 攻击 ×${bd.atk} · 防御 ×${bd.def}${bd.crit ? ' · 暴击 +' + (bd.crit * 100).toFixed(0) + '%' : ''}`, bd.desc) +
      fateCard('origin', bgd, '出身', bgd.desc,
        `修炼 ×${bgMod.qi} · 攻击 ×${bgMod.atk} · 灵石 ×${bgMod.stone} · 气运 +${bgMod.luck}`);

    /* 属性面板：原左侧栏的 17 行属性，分「基础 / 战斗 / 修行」三组 */
    const kvRows = (list) => list.map((r) => `<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    const base = [
      ['生命', U.fmt(s.hpMax)], ['法力', U.fmt(s.mpMax)], ['攻击', U.fmt(s.atk)],
      ['防御', U.fmt(s.def) + ' (' + U.fmtPct(s.def / (s.def + s.defScale)) + ')'],
      ['速度', s.spd.toFixed(2)]
    ];
    const combat = [
      ['暴击', U.fmtPct(s.crit)], ['暴伤', U.fmtPct(s.critd)],
      ['闪避', U.fmtPct(s.dodge)], ['吸血', U.fmtPct(s.lifesteal)],
      ['套装', s.setN >= 2 ? `${s.setName}×${s.setN}` : '未成套']
    ];
    const train = [
      ['修炼', '×' + s.qi.toFixed(2)], ['灵石', '×' + s.stone.toFixed(2)],
      ['气运', s.luck.toFixed(0)], ['心境', st.hero.insight], ['悟性', s.insight],
      ['丹毒', (s.danshu || 0).toFixed(0) + (s.danshu >= 50 ? ' ' + ico('ui_warn') : '')],
      ['心魔', (s.xinmo || 0).toFixed(0) + (s.xinmo >= 30 ? ' ' + ico('ui_warn') : '')]
    ];

    /* 状态 buff（原左侧栏状态区，chip 横排；倒计时靠 TIMED_TABS 低频重绘） */
    let bf = '';
    for (const k in st.buffs) {
      bf += `<span class="buff">${art('buff', k, 'buff-ico')}【${C.buffName(k)}】+${U.fmtPct(st.buffs[k].pct)} · ${U.fmtTime(st.buffs[k].t)}</span>`;
    }

    return `<div class="p">
      <div class="card char-hero">
        <img src="assets/hero.png" class="char-img" alt="" />
        <div class="char-main">
          <div class="cul-name">${U.esc(st.hero.name)}
            <span class="realm-tag" style="color:${rc};border-color:${rc}">${D.levelName(st.hero.level)}</span>
            ${t ? `<span class="title-tag">${art('title', t.id, 'title-badge')}${t.name}</span>` : ''}
          </div>
          <div class="char-meta">本命五行 <b style="color:${D.ELEM_COLOR[st.hero.elem] || '#fff'}">${st.hero.elem}</b> · 轮回 <b>${st.rebirth.count}</b> 次 · 击杀 <b>${U.fmt(st.stats.kill)}</b>（首领 ${st.stats.boss}） · 在线 <b>${U.fmtClock(st.playTime)}</b></div>
          <div class="three-col char-vitals">
            <div class="kv"><span>生命</span><b>${U.fmt(Math.max(0, Math.floor(st.hero.hp)))} / ${U.fmt(s.hpMax)}</b></div>
            <div class="kv"><span>法力</span><b>${U.fmt(Math.floor(st.hero.mp))} / ${U.fmt(s.mpMax)}</b></div>
            <div class="kv"><span>修为</span><b>${U.fmt(Math.floor(st.hero.exp))} / ${U.fmt(need)}</b></div>
          </div>
        </div>
      </div>

      <div class="card-t">天命</div>
      <div class="three-col">${fateHtml}</div>

      <div class="card-t">属性面板</div>
      <div class="three-col">
        <div class="card"><div class="card-t">基础</div>${kvRows(base)}</div>
        <div class="card"><div class="card-t">战斗</div>${kvRows(combat)}</div>
        <div class="card"><div class="card-t">修行</div>${kvRows(train)}</div>
      </div>

      <div class="card">
        <div class="card-t">状态</div>
        <div class="char-buffs">${bf || '<span class="dim">无状态</span>'}</div>
      </div>

      <div class="card">
        <div class="card-t">快捷操作</div>
        <div class="row-btns">
          <button class="btn tiny" data-a="powerdetail">战力明细</button>
          <button class="btn tiny" data-a="meditate">打坐（20秒×1.5倍）</button>
          <button class="btn tiny" data-a="sign">每日签到</button>
          <button class="btn tiny" data-a="harvestAll">灵田一键收获</button>
          <button class="btn tiny" data-a="sellJunk">一键清理材料</button>
        </div>
      </div>
    </div>`;
  };

  UI.render_cultivate = function () {
    const st = G.state, s = C.stats();
    const need = C.needExp(st.hero.level);
    const pct = U.clamp(st.hero.exp / need, 0, 1);
    const rate = C.breakRate();
    const realmIdx = D.realmOf(st.hero.level);
    const inRealm = st.hero.level % 4;
    const qi = C.qiRate();
    const eta = qi > 0 ? (need - st.hero.exp) / qi : 0;

    return `<div class="p">
      <div class="cul-hero">
        <img src="assets/hero.png" class="cul-img" />
        <div class="cul-main">
          <div class="cul-name">${U.esc(st.hero.name)} <span class="realm-tag" style="color:${D.realmColor(st.hero.level)};border-color:${D.realmColor(st.hero.level)}">${D.levelName(st.hero.level)}</span></div>
          <div class="cul-desc">${D.REALMS[realmIdx].desc}</div>
          <div class="realm-dots">${[0, 1, 2, 3].map((i) => `<span class="rd ${i <= inRealm ? 'on' : ''}"></span>`).join('')}</div>
          <div class="bar exp big"><div class="bar-fill" style="width:${pct * 100}%"></div><span>${U.fmt(Math.floor(st.hero.exp))} / ${U.fmt(need)}</span></div>
          <div class="cul-meta">修炼速度 <b class="c-good">${U.fmt(qi)}</b> 修为/秒 · 预计 <b>${U.fmtTime(eta)}</b> 后圆满 · 道行 <b>${st.hero.level + 1}/${D.MAX_LEVEL + 1}</b>（${(((st.hero.level + 1) / (D.MAX_LEVEL + 1)) * 100).toFixed(1)}%）${st.hero.level % 4 === 3 ? ' · <b class="c-bad">大境界关口，突破更难</b>' : ''}</div>
        </div>
      </div>

      <div class="row-btns">
        <button class="btn primary" data-a="break" ${st.hero.exp < need ? 'disabled' : ''}>突 破（成功率 ${U.fmtPct(rate)}）</button>
        <button class="btn" data-a="meditate">打坐吐纳（20秒 ×1.5）</button>
        <label class="chk"><input type="checkbox" data-a="flag" data-k="autoBreak" ${st.flags.autoBreak ? 'checked' : ''}/> 自动突破</label>
        <label class="chk"><input type="checkbox" data-a="flag" data-k="autoPill" ${st.flags.autoPill ? 'checked' : ''}/> 自动服丹</label>
        <label class="chk"><input type="checkbox" data-a="flag" data-k="riskBreak" ${st.flags.riskBreak ? 'checked' : ''}/> 低概率也冲</label>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-t">修炼加成明细</div>
          <div class="kv"><span>灵根</span><b>${C.root().name}（×${C.root().qi}）</b></div>
          <div class="kv"><span>出身</span><b>${C.bg().name}（×${C.bg().mod.qi}）</b></div>
          <div class="kv"><span>聚灵大阵</span><b>${C.buildingLv('juling')} 级（+${(C.buildingLv('juling') * 18)}%）</b></div>
          <div class="kv"><span>功法加成</span><b>×${(s.qi / (C.root().qi * C.bg().mod.qi * (1 + C.buildingLv('juling') * 0.18) * (1 + st.hero.perm.root))).toFixed(2)}</b></div>
          <div class="kv"><span>丹药根骨</span><b>+${(st.hero.perm.root * 100).toFixed(0)}%</b></div>
          <div class="kv"><span>天命·修炼</span><b>+${st.rebirth.bonus.qi * 10}%</b></div>
          <div class="kv"><span>总倍率</span><b class="c-good">×${s.qi.toFixed(2)}</b></div>
        </div>
        <div class="card">
          <div class="card-t">突破成功率构成</div>
          <div class="kv"><span>基础</span><b>60%</b></div>
          <div class="kv"><span>灵根修正</span><b>${C.root().break >= 0 ? '+' : ''}${(C.root().break * 100).toFixed(0)}%</b></div>
          <div class="kv"><span>心境</span><b>+${(st.hero.insight * 0.4).toFixed(1)}%（${st.hero.insight}）</b></div>
          <div class="kv"><span>悟道台</span><b>+${(s.insight * 0.6).toFixed(1)}%（${s.insight}）</b></div>
          <div class="kv"><span>大境界惩罚</span><b class="c-bad">${st.hero.level % 4 === 3 ? '-12%' : '0%'}</b></div>
          <div class="kv"><span>破境丹</span><b class="c-good">${st.buffs.break ? '+' + U.fmtPct(st.buffs.break.pct) : '无'}</b></div>
          <div class="kv"><span>最终</span><b class="c-gold">${U.fmtPct(rate)}</b></div>
        </div>
      </div>
      ${st.hero.level >= D.MAX_LEVEL ? '<div class="tip-gold">你已臻至道祖圆满，可前往「轮回」渡劫重生。</div>' : UI.renderNextPreview()}
      <div class="card">
        <div class="card-t">道心状态</div>
        <div class="kv"><span>丹毒</span><b class="${s.danshu >= 50 ? 'c-bad' : 'c-good'}">${(s.danshu || 0).toFixed(0)} / 100（${s.danshu >= 50 ? '药效已打折' : '正常'}）</b></div>
        <div class="kv"><span>心魔</span><b class="${s.xinmo >= 30 ? 'c-bad' : 'c-good'}">${(s.xinmo || 0).toFixed(0)} / 100（${s.xinmo >= 30 ? '突破将遭心魔劫' : '清净'}）</b></div>
        <div class="dim">服用丹药会累积丹毒（降低药效）；战败与邪恶抉择会滋生心魔（降低突破成功率与战力）。<br/>可服 <b>清心丹</b> 或 <b>打坐</b> 净化，丹毒也会随时间缓慢消解。</div>
        <div class="row-btns">
          <button class="btn tiny" data-a="meditate">打坐静心（-8 心魔）</button>
          <button class="btn tiny" data-a="useqingxin">服用清心丹（${IT.count('p_qingxin#0') + IT.count('p_qingxin#1') + IT.count('p_qingxin#2') + IT.count('p_qingxin#3') + IT.count('p_qingxin#4')}）</button>
        </div>
      </div>
      <div class="two-col">
        <div class="card">
          <div class="card-t">本命五行</div>
          <div class="elem-box"><span class="elem" style="color:${D.ELEM_COLOR[st.hero.elem] || '#fff'};border-color:${D.ELEM_COLOR[st.hero.elem] || '#fff'}">${st.hero.elem}</span>
            <div class="dim">相克：${D.BEATS[st.hero.elem] ? st.hero.elem + ' 克 ' + D.BEATS[st.hero.elem] + '（+15% 伤害）' : '变异/混沌属性，对五行均有优势'}</div>
            <div class="dim">当前区域妖兽属性：<b style="color:${D.ELEM_COLOR[D.AREA_ELEM[st.area.idx]]}">${D.AREA_ELEM[st.area.idx]}</b> · 你的伤害修正 <b class="${D.elemBonus(st.hero.elem, D.AREA_ELEM[st.area.idx]) >= 0 ? 'c-good' : 'c-bad'}">${(D.elemBonus(st.hero.elem, D.AREA_ELEM[st.area.idx]) * 100).toFixed(0)}%</b></div>
          </div>
          <div class="kv"><span>境界压制</span><b class="${(st.hero.level - (st.area.idx * 4 + 2)) >= 0 ? 'c-good' : 'c-bad'}">${(U.clamp((st.hero.level - (st.area.idx * 4 + 2)) * 0.02, -0.15, 0.30) * 100).toFixed(0)}%</b></div>
        </div>
        <div class="card">
          <div class="card-t">神通（境界解锁）</div>
          ${D.SHENTONG.map((s2) => {
      const on = st.hero.level >= s2.lv;
      return `<div class="kv ${on ? '' : 'dim'}"><span>${art('shentong', s2.id, 'st-ico')}${on ? ico('ui_star') : ico('ui_lock')} ${s2.name}</span><b>${on ? s2.desc : D.levelName(s2.lv) + ' 解锁'}</b></div>`;
    }).join('')}
        </div>
      </div>
    </div>`;
  };

  UI.renderNextPreview = function () {
    const st = G.state;
    const a = C.baseStats(st.hero.level), b = C.baseStats(st.hero.level + 1);
    return `<div class="card">
      <div class="card-t">突破至 ${D.levelName(st.hero.level + 1)} 的提升（基础值）</div>
      <div class="kv"><span>生命</span><b class="c-good">+${U.fmt(b.hp - a.hp)}</b></div>
      <div class="kv"><span>法力</span><b class="c-good">+${U.fmt(b.mp - a.mp)}</b></div>
      <div class="kv"><span>攻击</span><b class="c-good">+${U.fmt(b.atk - a.atk)}</b></div>
      <div class="kv"><span>防御</span><b class="c-good">+${U.fmt(b.def - a.def)}</b></div>
    </div>`;
  };

  UI.render_explore = function () {
    const st = G.state, s = C.stats();
    const maxA = B.maxArea();
    let areaHtml = '';
    for (let i = 0; i < D.AREAS.length; i++) {
      const A = D.AREAS[i];
      const lock = i > maxA;
      const rec = B.recommendPower(i);
      const ok = s.power >= rec;
      const bossDone = st.area.bossDown && st.area.bossDown[i] ? '<span class="tag-ok">首领✓</span>' : '';
      areaHtml += `<div class="area-item ${st.area.idx === i ? 'on' : ''} ${lock ? 'lock' : ''}" data-a="area" data-i="${i}">
        <div class="ai-name">${i + 1}. ${A.name} ${bossDone} ${lock ? '<span class="tag-lock">未解锁</span>' : (ok ? '<span class="tag-ok">可碾压</span>' : '<span class="tag-hard">艰险</span>')}</div>
        <div class="ai-desc">${lock ? '<span class="c-bad">' + B.lockReason(i) + '</span>' : A.desc}</div>
        <div class="ai-rec">推荐战力 ${U.fmt(rec)} · 你的战力 ${U.fmt(s.power)}</div>
      </div>`;
    }

    const A = D.AREAS[st.area.idx];
    let mobHtml = '';
    for (let i = 0; i < A.mobs.length; i++) {
      const m = A.mobs[i];
      const on = st.area.mob === i && !st.area.boss;
      mobHtml += `<div class="mob-item ${on ? 'on' : ''}" data-a="mob" data-i="${i}">
        <img src="assets/${m[1]}" /><div class="mi-n">${m[0]}</div><div class="mi-t">普通</div></div>`;
    }
    mobHtml += `<div class="mob-item boss ${st.area.boss ? 'on' : ''}" data-a="boss">
      <img src="assets/${A.boss[1]}" /><div class="mi-n">${A.boss[0]}</div><div class="mi-t">首领</div></div>`;

    // 挂机收益估算（回合耗时与 B.update 的实际速度保持一致）
    const target = (st.battle && st.battle.e) ? st.battle.e : B.mobOf(st.area.idx, st.area.mob, st.area.boss);
    const roundSec = B.roundSec();   // 挂机估算与战斗实际回合耗时同一口径
    const red = U.clamp(target.def / (target.def + target.defScale), 0, 0.85);
    const dps = Math.max(1, s.atk * (1 - red)) / roundSec;
    const ttk = target.hpMax / dps + roundSec;
    const perMin = 60 / Math.max(0.2, ttk);
    const mDps = target.atk * (1 - U.clamp(s.def / (s.def + s.defScale), 0, 0.85)) / roundSec;
    const canSurvive = mDps * ttk < s.hpMax * 0.95;
    const est = `<div class="est">
      <div>预计击杀耗时 <b>${ttk.toFixed(1)}s</b> · 每分钟约 <b>${perMin.toFixed(1)}</b> 只</div>
      <div>挂机每分钟：修为 <b class="c-good">+${U.fmt(target.exp * perMin)}</b> · 灵石 <b class="c-gold">+${U.fmt(target.stone * perMin * s.stone)}</b></div>
      <div class="${canSurvive ? 'c-good' : 'c-bad'}">${canSurvive ? '当前战力足以持续挂机' : '警告：战力不足，可能战败！请强化装备或提升境界'}</div>
    </div>`;

    const bt = st.battle;
    let battle = '';
    if (bt && bt.e) {
      const p = U.clamp(bt.ehp / bt.e.hpMax, 0, 1);
      // 战场 buff 条：历练页也能看到激活 buff（图标 + 剩余秒）；无 buff 不渲染
      const bks = Object.keys(st.buffs || {}).filter((k) => st.buffs[k] && st.buffs[k].t > 0);
      const bstrip = bks.length
        ? `<div class="battle-buffs">${bks.map((k) => `<span class="buff">${art('buff', k, 'buff-ico')}${U.fmtTime(st.buffs[k].t)}</span>`).join('')}</div>`
        : '';
      battle = `<div class="battle-stage">
        <div class="bs-left">
          <img id="heroAvatarImg" src="assets/hero.png" class="hero-p" />
          <div class="bs-name">${U.esc(st.hero.name)}</div>
          <div class="bar hp"><div class="bar-fill" style="width:${U.clamp(st.hero.hp / s.hpMax, 0, 1) * 100}%"></div><span>${U.fmt(Math.floor(st.hero.hp))}/${U.fmt(s.hpMax)}</span></div>
        </div>
        <div class="bs-vs">${ico('ui_vs')}</div>
        <div class="bs-right">
          <img id="mobImg" src="assets/${bt.e.img}" class="mob-p" />
          <div class="bs-name">${bt.e.name}${bt.mode === 'secret' ? '（第' + (bt.wave + 1) + '/' + (bt.waves || 10) + '波）' : ''}</div>
          <div class="bar mob"><div id="barMob" class="bar-fill" style="width:${p * 100}%"></div><span id="txtMob">${U.fmt(Math.floor(bt.ehp))}/${U.fmt(bt.e.hpMax)}</span></div>
          <div class="bs-info">攻 ${U.fmt(bt.e.atk)} · 防 ${U.fmt(bt.e.def)} · 经验 ${U.fmt(bt.e.exp)} · 灵石 ${U.fmt(bt.e.stone)}</div>
          ${bstrip}
        </div>
      </div>`;
    } else {
      battle = `<div class="empty">已选中：<b>${A.name}</b> · <b>${st.area.boss ? A.boss[0] : A.mobs[st.area.mob][0]}</b>。点击「开始历练」开始自动挂机。</div>`;
    }

    return `<div class="p">
      <div class="explore-top">
        <div class="area-list">${areaHtml}</div>
        <div class="explore-right">
          ${banner(A.img, A.name)}
          <div class="mob-list">${mobHtml}</div>
          <div class="row-btns">
            <button class="btn ${st.area.autoFight ? 'danger' : 'primary'}" data-a="fight">${st.area.autoFight ? '停止历练' : '开始历练'}</button>
            <span class="dim">战斗速度</span>
            ${[1, 2, 3].map((v) => `<button class="btn tiny ${(st.flags.battleSpeed || 1) === v ? 'primary' : ''}" data-a="speed" data-v="${v}">${v}×</button>`).join('')}
            <span class="dim">战术</span>
            ${[['safe', '保守'], ['normal', '均衡'], ['aggro', '激进']].map((t) => `<button class="btn tiny ${(st.flags.tactic || 'normal') === t[0] ? 'primary' : ''}" data-a="tactic" data-v="${t[0]}">${t[1]}</button>`).join('')}
          </div>
          <div class="row-btns">
            <span class="dim">秘境</span>
            ${B.SECRET_DIFF.map((d, i) => `${art('secret', ['normal','elite','hell'][i], 'secret-ico')}<button class="btn tiny" data-a="secret" data-v="${i}">${d.name}（钥匙×${d.cost}）</button>`).join('')}
            <span class="dim">拥有钥匙 ${IT.count('key1')}</span>
          </div>
          <div class="row-btns">
            <button class="btn tiny" data-a="equipBest">一键穿最佳装备</button>
            ${B.canSweep() ? `<button class="btn tiny" data-a="sweep" data-v="10">扫荡 ×10</button>
            <button class="btn tiny" data-a="sweep" data-v="50">扫荡 ×50</button>` : '<span class="dim">战力达推荐值 2 倍后可扫荡</span>'}
            <span class="dim">连杀 ${st.battle ? (st.battle.streak || 0) : 0}（最高 ${st.stats.killStreakMax || 0}）</span>
          </div>
          ${est}
          ${UI.renderSkillCd()}
          ${battle}
          ${UI.renderRivals()}
        </div>
      </div>
    </div>`;
  };

  UI.renderSkillCd = function () {
    const st = G.state;
    const bt = st.battle;
    if (!st.skills.actives.length) return '';
    const html = st.skills.actives.map((id) => {
      const sk = D.SKILL_MAP[id];
      if (!sk) return '';
      const lv = (st.skills.learned[id] || { lv: 1 }).lv;
      const cd = bt && bt.cd ? (bt.cd[id] || 0) : 0;
      const cost = sk.cost * (1 + 0.15 * (lv - 1));
      const ready = cd <= 0 && st.hero.mp >= cost;
      return `<span class="sk-cd ${ready ? 'ready' : ''}">${sk.name}<i>Lv${lv}</i>${cd > 0 ? '<b>' + cd + '</b>' : (st.hero.mp < cost ? '<b>法力不足</b>' : '<b>就绪</b>')}</span>`;
    }).join('');
    const mp = C.stats().mpMax;
    return `<div class="sk-cd-box">${html}<span class="dim">法力 ${U.fmt(Math.floor(st.hero.mp))}/${U.fmt(mp)}</span></div>`;
  };

  UI.renderRivals = function () {
    const st = G.state;
    if (!st.rivals) st.rivals = { beaten: {}, cd: 0 };
    let html = '';
    for (let i = 0; i < W.RIVAL_NAMES.length; i++) {
      const rp = W.rivalPower(i);
      const beaten = !!st.rivals.beaten[i];
      const s = C.stats();
      const chance = U.clamp(0.5 + (s.power - rp) / (s.power + rp) * 1.6, 0.05, 0.95);
      html += `<div class="rival ${beaten ? 'beaten' : ''}">
        <img class="rv-pic" src="assets/${W.RIVAL_IMGS[i]}" alt="" onerror="this.style.display='none'" />
        <div class="rv-n">${i + 1}. ${W.RIVAL_NAMES[i]} ${beaten ? ico('ui_trophy') : ''}</div>
        <div class="rv-p">战力 ${U.fmt(rp)} · 胜率 ${U.fmtPct(chance)}</div>
        <button class="btn tiny" data-a="rival" data-i="${i}">挑战</button>
      </div>`;
    }
    const cd = Math.max(0, (st.rivals.cd - U.now()) / 1000);
    return banner('bg_rival_board.png', '天骄榜') +
      `<div class="card-t">天骄榜（每分钟可挑战一次${cd > 0 ? ' · 冷却 ' + U.fmtTime(cd) : ''}）</div>
      <div class="rival-grid">${html}</div>`;
  };

  UI.render_bag = function () {
    const st = G.state;
    const f = UI.bagFilter || 'all';
    const isTalis = (k) => k.indexOf('talis') === 0;
    const keys = Object.keys(st.bag).filter((k) => {
      if (st.bag[k] <= 0) return false;
      const it = D.ITEMS[k.split('#')[0]];
      if (!it) return false;
      if (f === 'all') return true;
      if (f === 'pill') return it.type === 'pill' && !isTalis(k);
      if (f === 'talis') return isTalis(k);
      if (f === 'herb') return it.sub === 'herb';
      if (f === 'mat') return it.type === 'mat' && it.sub !== 'herb' && it.sub !== 'gem';
      if (f === 'gem') return it.sub === 'gem';
      if (f === 'book') return !!String(it.sub).startsWith('frag') || it.type === 'book';
      return true;
    });
    keys.sort((a, b) => {
      const ia = D.ITEMS[a.split('#')[0]], ib = D.ITEMS[b.split('#')[0]];
      if (!ia || !ib) return 0;
      if (ia.type !== ib.type) return ia.type === 'pill' ? -1 : 1;
      return ia.lv - ib.lv;
    });
    if (!keys.length) return `<div class="p"><div class="empty">背包空空如也，去历练或炼丹吧。</div></div>`;
    let html = '';
    for (const k of keys) {
      const id = k.split('#')[0];
      const it = D.ITEMS[id];
      if (!it) continue;
      const isPill = it.type === 'pill';
      const qColor = k.split('#')[1] !== undefined ? D.PILL_Q[+k.split('#')[1]].color : '#cfd8e3';
      html += `<div class="bag-item" style="border-color:${qColor}">
        <div class="bi-ico">${ico(it.icon)}</div>
        <div class="bi-main">
          <div class="bi-name">${IT.name(k)} <span class="bi-num">×${st.bag[k]}</span></div>
          <div class="bi-desc">${it.desc || ''}</div>
        </div>
        <div class="bi-act">
          ${isPill ? `<button class="btn tiny primary" data-a="use" data-k="${k}">服用</button>` : ''}
          ${it.sub === 'frag' ? `<button class="btn tiny" data-a="compose">合成功法</button>` : ''}
          ${it.type === 'mat' ? `<button class="btn tiny" data-a="sellmat" data-id="${id}">出售</button>` : ''}
          ${it.type === 'mat' && it.sub === 'herb' ? `<button class="btn tiny" data-a="plantseed" data-id="${id}">种植</button>` : ''}
        </div>
      </div>`;
    }
    const filters = [['all', '全部'], ['pill', '丹药'], ['talis', '符箓'], ['herb', '灵草'], ['mat', '材料'], ['gem', '灵玉'], ['book', '残卷']];
    return `<div class="p">
      <div class="row-btns">
        ${filters.map((x) => `<button class="btn tiny ${f === x[0] ? 'primary' : ''}" data-a="bagfilter" data-v="${x[0]}">${x[1]}</button>`).join('')}
        <span class="dim">共 ${keys.length} 种物品</span>
        <button class="btn tiny" data-a="sellJunk">一键清理低级材料</button>
      </div>
      <div class="bag-grid">${html || '<div class="empty">该分类没有物品</div>'}</div>
    </div>`;
  };

  function equipCard(it, equipped) {
    const v = C.equipBase(it);
    const q = D.QUALITY[it.q];
    let diff = '';
    if (!equipped) {
      const cur = G.state.equip[it.slot];
      const d = IT.equipPower(it) - (cur ? IT.equipPower(cur) : 0);
      diff = `<span class="${d >= 0 ? 'c-good' : 'c-bad'}">${d >= 0 ? '↑' : '↓'}${U.fmt(Math.abs(d))}</span>`;
    } else diff = '<span class="dim">已装备</span>';
    return `<div class="eq-card" style="border-color:${q.color}">${art('frame', 'q' + it.q, 'eqc-frame')}
      <div class="eqc-head"><b style="color:${q.color}">【${q.name}】${it.name}</b><span class="eqc-lv">${it.lv}阶${it.enh ? ' +' + it.enh : ''} ${diff}</span></div>
      <div class="eqc-stats">
        <span>攻 ${U.fmt(v.atk)}</span><span>防 ${U.fmt(v.def)}</span><span>血 ${U.fmt(v.hp)}</span>
      </div>
      <div class="eqc-afx">${(it.afx || []).map((a, i) => `<i class="afx ${it.lock === i ? 'locked' : ''}" data-a="lockafx" data-uid="${it.uid}" data-i="${i}" title="点击锁定/解锁该词缀">${IT.afxText(a)}${it.lock === i ? ' ' + ico('ui_lock') : ''}</i>`).join('')}</div>
      <div class="eqc-sock">灵孔：${(it.sockets || []).map((g, i) => g
        ? `<i class="sock has" data-a="unsock" data-uid="${it.uid}" data-i="${i}" title="点击取下">${ico(D.ITEMS[g].icon)}</i>`
        : `<i class="sock" data-a="insock" data-uid="${it.uid}" data-i="${i}" title="点击镶嵌">＋</i>`).join('') || '<span class="dim">未开孔</span>'}</div>
      <div class="eqc-act">
        ${equipped ? `<button class="btn tiny" data-a="unequip" data-slot="${it.slot}">卸下</button>` : `<button class="btn tiny primary" data-a="equip" data-uid="${it.uid}">装备</button>`}
        ${(it.sockets || []).length < IT.MAX_SOCKET ? `<button class="btn tiny" data-a="punch" data-uid="${it.uid}">打孔（${U.fmt(IT.punchCost(it))}）</button>` : ''}
        ${!equipped ? `<button class="btn tiny" data-a="dismantle" data-uid="${it.uid}">分解</button>` : ''}
        <button class="btn tiny" data-a="enh" data-uid="${it.uid}">强化（${U.fmt(IT.enhCost(it))}灵石+${D.ITEMS[IT.enhOre(it).id].name}×${IT.enhOre(it).n}，${U.fmtPct(IT.enhRate(it))}）</button>
        ${it.enh < 10 ? `<button class="btn tiny" data-a="enh10" data-uid="${it.uid}">强化至+10</button>` : ''}
        <button class="btn tiny" data-a="reroll" data-uid="${it.uid}">洗练（${U.fmt(IT.rerollCost(it))}灵石）</button>
        <button class="btn tiny danger" data-a="selleq" data-uid="${it.uid}">出售 ${U.fmt(IT.sellPrice(it))}</button>
      </div>
    </div>`;
  }

  UI.render_equip = function () {
    const st = G.state;
    let worn = '';
    for (const sl of D.SLOTS) {
      const it = st.equip[sl.id];
      worn += it ? equipCard(it, true)
        : `<div class="eq-card empty"><div class="eqc-head"><b>${ico(sl.icon)} ${sl.name}</b></div><div class="dim">未装备</div></div>`;
    }
    const store = st.storage.slice().sort((a, b) => (b.q - a.q) || (b.lv - a.lv));
    const s = C.stats();
    const setTip = s.setN >= 2
      ? `<div class="tip-gold">套装生效：<b>${s.setName}</b> ×${s.setN} —— 攻击 +${(s.setAtk * 100).toFixed(0)}%${s.setHp ? '，生命 +' + (s.setHp * 100).toFixed(0) + '%' : ''}${s.setCrit ? '，暴击 +' + (s.setCrit * 100).toFixed(0) + '%' : ''}</div>`
      : '<div class="dim">集齐 2 件以上同名前缀装备即可激活套装加成（如「太虚·法宝」「太虚·道袍」）。</div>';
    return `<div class="p">
      ${setTip}
      <div class="card-t">已装备</div>
      <div class="eq-grid">${worn}</div>
      <div class="row-btns">
        <div class="card-t">仓库（${store.length}）</div>
        <label class="chk"><input type="checkbox" data-a="flag" data-k="autoSell" ${st.flags.autoSell ? 'checked' : ''}/> 自动出售低级凡品</label>
        <button class="btn tiny" data-a="sellAllBad">批量出售凡品</button>
        <button class="btn tiny" data-a="equipBest">一键穿最佳装备</button>
        <button class="btn tiny" data-a="dismantleJunk">批量分解（按设置品质）</button>
      </div>
      <div class="eq-grid">${store.slice(0, 60).map((it) => equipCard(it, false)).join('') || '<div class="empty">仓库为空</div>'}</div>
    </div>`;
  };

  UI.render_alchemy = function () {
    const st = G.state;
    const need = IT.alchNeed(st.craft.alchLv);
    let html = '';
    for (const r of D.RECIPES) {
      const out = D.ITEMS[r.out];
      const ok = IT.canCraft(r);
      const rate = IT.craftRate(r);
      const mats = r.mats.map((m) => {
        const have = IT.count(m[0]);
        return `<span class="${have >= m[1] ? 'c-good' : 'c-bad'}">${D.ITEMS[m[0]].name} ${have}/${m[1]}</span>`;
      }).join(' ＋ ');
      html += `<div class="rec-card">
        <div class="rc-head"><b>${ico(out.icon)} ${out.name}</b><span class="dim">需炼丹术 ${r.lv} 级</span></div>
        <div class="rc-desc">${out.desc}</div>
        <div class="rc-mat">${mats}</div>
        <div class="rc-act">
          <span class="dim">成功率 ${U.fmtPct(rate)}</span>
          <button class="btn tiny" data-a="craft" data-r="${r.id}" data-n="1" ${ok ? '' : 'disabled'}>炼制</button>
          <button class="btn tiny" data-a="craft" data-r="${r.id}" data-n="10" ${ok ? '' : 'disabled'}>炼制×10</button>
        </div>
      </div>`;
    }
    return `<div class="p">
      <div class="alch-head card">
        ${art('alchemy', 'furnace', 'furnace')}<div class="ah-main"><div>炼丹术 <b class="c-gold">${st.craft.alchLv}</b> 级 · 熟练度 ${U.fmt(Math.floor(st.craft.alchExp))}/${U.fmt(need)}</div>
        <div class="bar exp"><div class="bar-fill" style="width:${U.clamp(st.craft.alchExp / need, 0, 1) * 100}%"></div></div>
        <div class="dim">炼丹房 ${C.buildingLv('danfang')} 级：成功率 +${(C.buildingLv('danfang') * 4)}%，产量 +${Math.floor(C.buildingLv('danfang') / 5) * 100}%（灵田）</div></div>
      </div>
      <div class="rec-grid">${html}</div>
    </div>`;
  };

  UI.render_skill = function () {
    const st = G.state;
    const act = [], pas = [];
    for (const sk of D.SKILLS) {
      const s = st.skills.learned[sk.id];
      const learned = !!s;
      const card = `<div class="sk-card ${learned ? '' : 'lock'}">
        ${art('skill', sk.id, 'sk-ico')}<div class="sk-head"><b>${sk.name}</b><span class="dim">${sk.type === 'active' ? '主动' : '被动'} · ${sk.lv}阶</span></div>
        <div class="sk-desc">${sk.desc}</div>
        ${learned ? `<div class="sk-lv">等级 ${s.lv} · 熟练 ${U.fmt(Math.floor(s.exp))}/${U.fmt(W.skillNeed(s.lv))}</div>
          <div class="sk-act">
            <button class="btn tiny" data-a="upskill" data-id="${sk.id}">参悟（${U.fmt(Math.floor(300 * Math.pow(1.55, s.lv)))}灵石）</button>
            ${sk.type === 'active' ? `<button class="btn tiny ${st.skills.actives.indexOf(sk.id) >= 0 ? 'primary' : ''}" data-a="toggleActive" data-id="${sk.id}">${st.skills.actives.indexOf(sk.id) >= 0 ? '已装配' : '装配'}</button>` : ''}
          </div>` : '<div class="sk-act"><span class="dim">尚未习得（残卷合成 / 奇遇获得）</span></div>'}
      </div>`;
      (sk.type === 'active' ? act : pas).push(card);
    }
    return `<div class="p">
      <div class="row-btns">
        <button class="btn" data-a="compose">残卷合成随机功法（上/中/下各一）</button>
        <button class="btn" data-a="cultivate">闭关参悟（悟道茶×1 + ${U.fmt(Math.floor(2000 * Math.pow(1.55, st.hero.level * 0.25)))} 灵石）</button>
        <span class="dim">已装配主动：${st.skills.actives.map((i) => D.SKILL_MAP[i].name).join('、') || '无'} · 悟道茶 ${IT.count('tea')}</span>
      </div>
      <div class="card-t">主动功法（最多装配 4）</div>
      <div class="sk-grid">${act.join('')}</div>
      <div class="card-t">被动心法</div>
      <div class="sk-grid">${pas.join('')}</div>
    </div>`;
  };

  UI.render_sect = function () {
    const st = G.state;
    if (!st.sect.id) {
      let list = '';
      for (const s of D.SECTS) {
        const mods = Object.keys(s.mod).map((k) => `${k}+`).join(' ');
        list += `<div class="sect-card">
          ${art('sect', s.id, 'sect-emblem')}<div class="sc-name">${s.name}</div>
          <div class="sc-desc">${s.desc}</div>
          <div class="sc-mod">${mods}</div>
          <button class="btn tiny primary" data-a="join" data-id="${s.id}">加入</button>
        </div>`;
      }
      return `<div class="p"><div class="empty">你尚未拜入任何宗门。加入宗门可接取任务、领取俸禄、兑换资源。</div><div class="sect-grid">${list}</div></div>`;
    }
    const sect = C.sect();
    const s = C.stats();
    const rank = D.SECT_RANKS[st.sect.rank];
    const war = W.warInfo();
    const next = D.SECT_RANKS[st.sect.rank + 1];
    let tasks = '';
    st.sect.tasks.forEach((t, i) => {
      const label = { kill: '击杀妖兽', mat: '缴纳 ' + (t.id ? D.ITEMS[t.id].name : ''), stone: '捐献灵石', boss: '击败首领' }[t.t];
      const cur = W.taskCur(t);
      tasks += `<div class="task ${t.done ? 'done' : ''}">
        <div class="tk-n">${label} ${U.fmt(cur)}/${U.fmt(t.need)}</div>
        <div class="tk-r">贡献 +${t.rwd.contrib} · 灵石 +${U.fmt(t.rwd.stone)}</div>
        <button class="btn tiny" data-a="submittask" data-i="${i}" ${t.done || cur < t.need ? 'disabled' : ''}>${t.done ? '已完成' : '交付'}</button>
      </div>`;
    });
    let shop = '';
    W.SECT_SHOP.forEach((e, i) => {
      shop += `<div class="shop-item">
        <div>${ico(IT.iconOf(e.item))} ${IT.plainName(e.item)} ×${e.num}</div>
        <button class="btn tiny" data-a="sectbuy" data-i="${i}">${e.cost} 贡献</button>
      </div>`;
    });
    return `<div class="p">
      ${banner('bg_sect_hall.png', sect.name)}
      <div class="card">
        <div class="card-t">${sect.name} · <b class="c-gold">${rank.name}</b></div>
        <div class="kv"><span>宗门贡献</span><b>${U.fmt(st.sect.contrib || 0)}</b></div>
        <div class="kv"><span>${art('rank', Math.min(D.SECT_RANKS.indexOf(rank) + 2, 6), 'rank-ico')}下一职位</span><b>${next ? next.name + '（需 ' + U.fmt(next.need) + ' 贡献）' : '已至巅峰'}</b></div>
        <div class="kv"><span>修炼加成</span><b>×${rank.mod.toFixed(2)}</b></div>
        <div class="row-btns">
          <button class="btn" data-a="promote">晋升职位</button>
          <button class="btn" data-a="salary">领取俸禄（${U.fmt(rank.salary * Math.pow(2.2, st.area.idx))}）</button>
          <button class="btn" data-a="rerollTasks">刷新任务（200贡献）</button>
          <button class="btn danger" data-a="leave">叛出宗门</button>
        </div>
      </div>
      <div class="two-col">
        <div class="card"><div class="card-t">今日宗门任务</div>${tasks}</div>
        <div class="card"><div class="card-t">宗门兑换</div><div class="shop-grid">${shop}</div></div>
      </div>
      <div class="card">
        <div class="card-t">宗门大比（每日 5 次 · 今日 ${war.count}/5 · 胜 ${war.win} · 积分 ${war.score}）</div>
        <div class="rival-grid">
          ${W.WAR_NAMES.map((n, i) => {
      const rp = Math.floor(s.power * (0.65 + i * 0.22));
      const chance = U.clamp(0.5 + (s.power - rp) / (s.power + rp) * 1.6, 0.05, 0.95);
      return `<div class="rival"><img class="rv-pic" src="assets/${W.WAR_IMGS[i]}" alt="" onerror="this.style.display='none'" /><div class="rv-n">${n}</div>
              <div class="rv-p">战力 ${U.fmt(rp)} · 胜率 ${U.fmtPct(chance)}</div>
              <button class="btn tiny" data-a="sectwar" data-i="${i}">挑战</button></div>`;
    }).join('')}
        </div>
      </div>
    </div>`;
  };

  UI.render_home = function () {
    const st = G.state;
    let builds = '';
    for (const b of D.BUILDINGS) {
      const cur = st.home.buildings[b.id] || { lv: 0, finishAt: 0 };
      const building = cur.finishAt > U.now();
      const cost = W.buildCost(b, cur.lv);
      const mat = W.buildMat(b, cur.lv);
      const tm = W.buildTime(b, cur.lv);
      builds += `<div class="build-card">
        <div class="bc-head"><b>${ico(b.icon)} ${b.name}</b><span class="dim">${cur.lv}/${b.max} 级</span></div>
        <div class="bc-desc">${b.desc}</div>
        ${building
          ? `<div class="bc-building">建造中… 剩余 ${U.fmtTime((cur.finishAt - U.now()) / 1000)} <button class="btn tiny" data-a="speedbuild" data-id="${b.id}">加速（${U.fmt(Math.ceil(Math.ceil((cur.finishAt - U.now()) / 1000) * (4 + 2 * cur.lv) * 1.5))}灵石）</button></div>`
          : `<div class="bc-cost">消耗：${U.fmt(cost)} 灵石 + ${D.ITEMS[mat.id].name}×${mat.n} · 耗时 ${U.fmtTime(tm)}</div>
             <button class="btn tiny primary" data-a="build" data-id="${b.id}" ${cur.lv >= b.max ? 'disabled' : ''}>${cur.lv >= b.max ? '已满级' : '建造 / 升级'}</button>`}
      </div>`;
    }
    let plots = '';
    const n = W.plotCount();
    for (let i = 0; i < n; i++) {
      const p = st.farm.plots[i] || { seed: null, readyAt: 0 };
      if (p.seed) {
        const ready = p.readyAt <= U.now();
        plots += `<div class="plot ${ready ? 'ready' : ''}" data-a="harvest" data-i="${i}">
          <div class="plot-ico">${art('plot', ready ? 'ripe' : 'grow', 'plot-art')}</div>
          <div class="plot-n">${D.ITEMS[p.seed].name}</div>
          <div class="plot-t">${ready ? '可收获' : U.fmtTime((p.readyAt - U.now()) / 1000)}</div>
        </div>`;
      } else {
        plots += `<div class="plot empty" data-a="plant" data-i="${i}"><div class="plot-ico">${art('plot', 'empty', 'plot-art')}</div><div class="plot-n">空地</div><div class="plot-t">点击种植</div></div>`;
      }
    }
    return `<div class="p">
      ${banner('bg_home.png', '洞府')}<div class="card-t">洞府建筑（升级需消耗时间与材料）</div>
      <div class="build-grid">${builds}</div>
      <div class="card-t">灵田（${n} 块 · 灵石矿脉每秒产出 ${U.fmt(W.stoneRate())}）</div>
      <div class="plot-grid">${plots}</div>
      <div class="row-btns">
        <button class="btn tiny" data-a="harvestAll">一键收获</button>
        <button class="btn tiny" data-a="plantAll">一键种植</button>
        <label class="chk"><input type="checkbox" data-a="flag" data-k="autoPlant" ${st.flags.autoPlant ? 'checked' : ''}/> 自动补种</label>
      </div>
    </div>`;
  };

  UI.render_pet = function () {
    const st = G.state;
    let list = '';
    st.pet.list.forEach((p, i) => {
      const pd = D.PETS.find((x) => x.id === p.id);
      const on = st.pet.active === i;
      const pf = 1 + 0.35 * p.lv + 0.6 * p.stage;
      const mods = Object.keys(pd.mod).map((k) => `${{ atk: '攻击', hp: '生命', def: '防御', spd: '速度', crit: '暴击', lifesteal: '吸血' }[k] || k} +${(pd.mod[k] * pf * 100).toFixed(1)}%`).join('，');
      const sk = (p.skills || []).map((sid) => {
        const s2 = D.PET_SKILLS.find((x) => x.id === sid);
        return s2 ? `<i class="pskill">${art('pskill', s2.id, 'ps-ico')}${s2.name}</i>` : '';
      }).join('');
      list += `<div class="pet-card ${on ? 'on' : ''}">
        <img src="assets/${pd.img}" />
        <div class="pc-main">
          <div class="pc-name">${pd.name} <span class="dim">Lv.${p.lv} · ${D.PET_STAGES[p.stage]}</span></div>
          <div class="pc-mod">${mods}</div>
          ${sk ? `<div class="pc-skill">天赋：${sk}</div>` : ''}
          <div class="bar exp"><div class="bar-fill" style="width:${U.clamp(p.exp / W.petNeed(p.lv), 0, 1) * 100}%"></div><span>${U.fmt(Math.floor(p.exp))}/${U.fmt(W.petNeed(p.lv))}</span></div>
        </div>
        <div class="pc-act">
          <button class="btn tiny ${on ? 'primary' : ''}" data-a="setpet" data-i="${i}">${on ? '出战中' : '出战'}</button>
        </div>
      </div>`;
    });
    const ap = W.activePet();
    return `<div class="p">
      <div class="card">
        <div class="card-t">灵兽（击败区域首领有几率获得灵兽蛋）</div>
        ${list || '<div class="empty">尚未获得灵兽</div>'}
        ${ap ? `<div class="row-btns"><button class="btn tiny" data-a="feedpet">喂养（兽皮×2 + ${U.fmt(Math.floor(200 * Math.pow(1.5, ap.lv)))}灵石）</button></div>` : ''}
      </div>
    </div>`;
  };

  UI.render_event = function () {
    const st = G.state;
    if (!st.event.cur) {
      const wait = Math.max(0, (st.event.next - U.now()) / 1000);
      return `<div class="p"><div class="empty">机缘未至… 预计 ${U.fmtTime(wait)} 后遇到新的奇遇。<br/>（累计经历奇遇 ${st.stats.event} 次）</div></div>`;
    }
    const ev = D.EVENTS.find((e) => e.id === st.event.cur);
    if (!ev) { st.event.cur = null; return '<div class="p"><div class="empty">机缘未至…</div></div>'; }
    return `<div class="p">
      <div class="event-card">
        ${art('event', ev.id, 'ev-art')}<div class="ev-text">${ev.text}</div>
        <div class="ev-opts">${ev.opts.map((o, i) => `<button class="btn opt" data-a="evchoose" data-i="${i}">${o.t}</button>`).join('')}</div>
      </div>
    </div>`;
  };

  UI.render_quest = function () {
    const st = G.state;
    // 主线
    let qs = '';
    for (const q of W.QUESTS) {
      const done = st.quest && st.quest.done[q.id];
      qs += `<div class="quest ${done ? 'done' : ''}">
        <div class="q-n">${art('quest', String(q.id).padStart(2, '0'), 'quest-seal')}${done ? '✔' : '○'} 第 ${q.id} 章 · ${q.desc}</div>
        <div class="q-r">奖励：灵石 ${U.fmt(q.rwd.stone)}${q.rwd.item ? ' · ' + IT.plainName(q.rwd.item[0]) + '×' + q.rwd.item[1] : ''}</div>
      </div>`;
    }
    // 活跃度
    const act = st.daily.active || 0;
    let ag = '';
    W.ACTIVE_GOALS.forEach((g, i) => {
      const got = st.daily.activeGot && st.daily.activeGot[i];
      ag += `<div class="ag ${got ? 'done' : ''}">
        <div>${g.need} 点：灵石 ${U.fmt(g.rwd.stone)}${g.rwd.extra ? ' · ' + IT.plainName(g.rwd.extra[0]) + '×' + g.rwd.extra[1] : ''}</div>
        <div class="bar exp"><div class="bar-fill" style="width:${U.clamp(act / g.need, 0, 1) * 100}%"></div><span>${Math.floor(act)}/${g.need}${got ? ' 已领' : ''}</span></div>
      </div>`;
    });
    // 世界 Boss
    const wb = W.worldBossInfo();
    const wbName = W.WB_NAMES[wb.idx];
    return `<div class="p">
      ${banner('bg_worldboss.png', '世界妖魔')}
      <div class="card">
        <div class="card-t">世界妖魔（每日刷新，限挑战 5 次）</div>
        <img class="wb-pic" src="assets/${W.WB_IMGS[wb.idx]}" alt="" onerror="this.style.display='none'" />
        <div class="wb-name">${wbName} ${wb.killed ? '<span class="c-good">已被斩杀</span>' : ''}</div>
        <div class="bar hp big"><div class="bar-fill" style="width:${(wb.hp / wb.max) * 100}%"></div><span>${U.fmt(wb.hp)} / ${U.fmt(wb.max)}</span></div>
        <div class="dim">今日已挑战 ${st.daily.worldBoss || 0}/5 次 · 累计挑战 ${wb.hits} 次</div>
        <div class="row-btns"><button class="btn primary" data-a="wbhit" ${wb.killed ? 'disabled' : ''}>出 手 攻 击</button></div>
        <div class="dim">击杀可获得大量灵石、修为、秘境钥匙与功法残卷。</div>
      </div>
      <div class="two-col">
        <div class="card">
          <div class="card-t">道途主线（${W.questCount()}/${W.QUESTS.length}）</div>
          ${qs}
        </div>
        <div class="card">
          <div class="card-t">今日活跃度（${Math.floor(act)} 点）</div>
          <div class="dim">击杀、炼丹、强化、秘境、挑战天骄等都会累计活跃度。</div>
          ${ag}
        </div>
      </div>
    </div>`;
  };

  UI.render_ach = function () {
    const st = G.state;
    let html = '';
    for (const a of D.ACHIEVEMENTS) {
      const done = !!st.ach.done[a.id];
      const cur = W.achValue(a.key);
      const prog = U.clamp(cur / a.goal, 0, 1);
      const rw = [];
      if (a.reward.stone) rw.push('灵石×' + U.fmt(a.reward.stone));
      if (a.reward.atk) rw.push('攻击+' + (a.reward.atk * 100).toFixed(0) + '%');
      if (a.reward.hp) rw.push('生命+' + (a.reward.hp * 100).toFixed(0) + '%');
      if (a.reward.qi) rw.push('修炼+' + (a.reward.qi * 100).toFixed(0) + '%');
      if (a.reward.stoneGain) rw.push('灵石+' + (a.reward.stoneGain * 100).toFixed(0) + '%');
      if (a.reward.crit) rw.push('暴击+' + (a.reward.crit * 100).toFixed(0) + '%');   // 修复：暴击奖励此前只在数据里、界面不展示
      if (a.reward.luck) rw.push('气运+' + a.reward.luck);
      if (a.reward.alchemy) rw.push('炼丹+' + a.reward.alchemy);
      html += `<div class="ach-card ${done ? 'done' : ''}">
        <div class="ac-n">${art('ach', a.id, 'ach-badge')}${done ? ico('ui_trophy') : ico('ui_lock')} ${a.name}</div>
        <div class="ac-d">${a.desc}</div>
        <div class="bar exp"><div class="bar-fill" style="width:${prog * 100}%"></div><span>${U.fmt(Math.floor(cur))}/${U.fmt(a.goal)}</span></div>
        <div class="ac-r">${rw.join(' · ')}</div>
      </div>`;
    }
    return `<div class="p"><div class="card-t">成就（${W.achCount()}/${D.ACHIEVEMENTS.length}）</div><div class="ach-grid">${html}</div></div>`;
  };

  UI.render_rebirth = function () {
    const st = G.state;
    const can = C.canRebirth();
    const gain = C.rebirthGain();
    let fate = '';
    for (const f of W.FATE_TYPES) {
      fate += `<div class="fate-card">
        <div class="fc-n">${art('fate', f.id, 'fate-ico')}${f.name} <b class="c-gold">${st.rebirth.bonus[f.id] || 0}</b></div>
        <div class="fc-d">${f.desc}</div>
        <button class="btn tiny" data-a="fate" data-t="${f.id}" ${st.rebirth.points > 0 ? '' : 'disabled'}>+1 点</button>
      </div>`;
    }
    return `<div class="p">
      <div class="card rebirth-card">
        ${art('rebirth', 'wheel', 'rebirth-wheel')}<div class="card-t">渡劫轮回</div>
        <div class="dim">当修为达到 <b>渡劫初期（${D.levelName(C.REBIRTH_LEVEL)}）</b> 后，可选择引动天劫、褪去凡胎，将毕生修为化为「天命」。</div>
        <div class="kv"><span>当前境界</span><b style="color:${D.realmColor(st.hero.level)}">${D.levelName(st.hero.level)}</b></div>
        <div class="kv"><span>已轮回</span><b>${st.rebirth.count} 次</b></div>
        <div class="kv"><span>本次可得天命</span><b class="c-gold">${gain} 点</b></div>
        <div class="kv"><span>可用天命</span><b class="c-gold">${st.rebirth.points} 点</b></div>
        <div class="dim">轮回后：境界重置为炼气初期，保留装备、物品、洞府、宗门、成就与灵兽。</div>
        <button class="btn primary big" data-a="rebirth" ${can ? '' : 'disabled'}>${can ? '引 动 天 劫 · 轮 回' : '尚未达到渡劫初期'}</button>
      </div>
      <div class="card-t">天命加点</div>
      <div class="fate-grid">${fate}</div>
    </div>`;
  };

  UI.render_shop = function () {
    let html = '';
    D.SHOP.forEach((e, i) => {
      const key = e.item + (e.q !== undefined ? '#' + e.q : '');
      html += `<div class="shop-item">
        <div class="si-i">${ico(IT.iconOf(key))} ${IT.name(key)} ×${e.num}</div>
        <div class="si-p">${ico('res_stone')} ${U.fmt(e.price)}</div>
        <button class="btn tiny" data-a="buy" data-i="${i}">购买</button>
        <button class="btn tiny" data-a="buy10" data-i="${i}">×10</button>
      </div>`;
    });
    return `<div class="p">
      ${banner('bg_shop_stall.png', '坊市')}
      <div class="card-t">坊市（每日刷新价格不变）</div>
      <div class="shop-grid">${html}</div>
      <div class="card-t">出售材料（背包中的灵草与矿石）</div>
      <div class="shop-grid">
        ${Object.keys(G.state.bag).filter((k) => { const it = D.ITEMS[k.split('#')[0]]; return it && it.type === 'mat'; }).map((k) => {
      const it = D.ITEMS[k.split('#')[0]];
      return `<div class="shop-item"><div class="si-i">${ico(it.icon)} ${IT.plainName(k)} ×${G.state.bag[k]}</div>
            <button class="btn tiny" data-a="sellmat" data-id="${k.split('#')[0]}">出售（${U.fmt(Math.floor(it.price * 0.4 * G.state.bag[k]))}）</button></div>`;
    }).join('') || '<div class="empty">无材料</div>'}
      </div>
    </div>`;
  };

  UI.render_set = function () {
    const st = G.state;
    return `<div class="p">
      <div class="card">
        <div class="card-t">游戏设置 <span class="dim">（v1.0）</span></div>
        <div class="dim" style="margin-bottom:6px">快捷键：<b>空格</b> 打坐 · <b>B</b> 突破 · <b>F</b> 历练开关 · <b>E</b> 一键穿最佳装备</div>
        <div class="row-btns">
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoBreak" ${st.flags.autoBreak ? 'checked' : ''}/> 自动突破</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoPill" ${st.flags.autoPill ? 'checked' : ''}/> 自动服丹</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoSell" ${st.flags.autoSell ? 'checked' : ''}/> 自动出售低级装备</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="fastBattle" ${st.flags.fastBattle ? 'checked' : ''}/> 战斗加速</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoTalis" ${st.flags.autoTalis ? 'checked' : ''}/> 战斗自动用符箓</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoEquip" ${st.flags.autoEquip ? 'checked' : ''}/> 自动穿戴更强装备</label>
          <label class="chk"><input type="checkbox" data-a="flag" data-k="autoPlant" ${st.flags.autoPlant ? 'checked' : ''}/> 灵田自动补种</label>
          <label class="chk"><input type="checkbox" id="setSound" data-a="sound" ${st.flags.sound ? 'checked' : ''}/> 音效</label>
        </div>
        <div class="kv"><span>自动服药阈值</span><b>${st.flags.healAt || 35}%</b></div>
        <input type="range" min="10" max="90" step="5" value="${st.flags.healAt || 35}" data-a="healAt" style="width:100%" />
        <div class="dim">生命低于该比例时自动服用疗伤丹（战术会额外修正此值）。</div>
        <div class="kv"><span>自动出售品质</span><b>${D.QUALITY[st.flags.sellQuality || 0].name}及以下</b></div>
        <input type="range" min="0" max="4" step="1" value="${st.flags.sellQuality || 0}" data-a="sellQuality" style="width:100%" />
      </div>
      <div class="card">
        <div class="card-t">外观主题</div>
        <div class="row-btns">
          ${[['', '默认·玄墨金'], ['theme-jade', '青玉'], ['theme-gold', '鎏金'], ['theme-ink', '水墨']].map((t) =>
    `<button class="btn tiny ${(document.body.className || '') === t[0] ? 'primary' : ''}" data-a="theme" data-v="${t[0]}">${t[1]}</button>`).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-t">存档槽位</div>
        <div class="row-btns">
          ${['slot1', 'slot2', 'slot3'].map((n, i) => {
      const info = G.stateMod.slotInfo(n);
      const on = G.stateMod.slot === n;
      return `<button class="btn tiny ${on ? 'primary' : ''}" data-a="slot" data-v="${n}">槽位${i + 1}${on ? '（当前）' : ''}${info ? '：' + info.name + '·' + D.levelName(info.level) : '：空'}</button>`;
    }).join('')}
        </div>
        <div class="dim">切换槽位会自动保存当前进度；切到空槽位会把当前进度复制过去。</div>
      </div>
      <div class="card">
        <div class="card-t">存档管理</div>
        <div class="row-btns">
          <button class="btn tiny" data-a="save">立即存档</button>
          <button class="btn tiny" data-a="export">导出存档</button>
          <button class="btn tiny" data-a="import">导入存档</button>
          <button class="btn tiny danger" data-a="reset">删除存档并重置</button>
        </div>
        <textarea id="saveText" class="save-text" placeholder="导出的存档字符串会出现在这里；导入时把字符串粘贴进来再点导入"></textarea>
      </div>
      <div class="card">
        <div class="card-t">统计</div>
        <div class="kv"><span>游戏时长</span><b>${U.fmtTime(st.playTime)}</b></div>
        <div class="kv"><span>击杀妖兽</span><b>${U.fmt(st.stats.kill)}</b></div>
        <div class="kv"><span>击败首领</span><b>${U.fmt(st.stats.boss)}</b></div>
        <div class="kv"><span>战败次数</span><b>${U.fmt(st.stats.death)}</b></div>
        <div class="kv"><span>炼丹次数</span><b>${U.fmt(st.stats.alchemy)}</b></div>
        <div class="kv"><span>累计灵石</span><b>${U.fmt(st.res.stoneTotal)}</b></div>
        <div class="kv"><span>最高境界</span><b>${D.levelName(st.stats.maxLevel)}</b></div>
      </div>
      <div class="card">
        <div class="card-t">玩法指引</div>
        <div class="guide">
          1. <b>修炼</b>：挂机自动累积修为，满了点「突破」；大境界突破更困难，可服破境丹。<br/>
          2. <b>历练</b>：选区域与怪物自动战斗，掉落灵石、材料、装备与残卷；首领必掉好东西。<br/>
          3. <b>装备</b>：8 个部位，强化与洗练大幅提升战力；品质越高越好。<br/>
          4. <b>丹道</b>：采集灵草炼丹，永久丹药可永久提升根骨与属性。<br/>
          5. <b>宗门</b>：每日任务换贡献，晋升职位获俸禄与修炼加成。<br/>
          6. <b>洞府</b>：聚灵阵加速修炼，灵田种灵草，灵石矿产灵石。<br/>
          7. <b>轮回</b>：渡劫后可转生，获得天命点永久强化（保留装备与建筑）。
        </div>
      </div>
    </div>`;
  };
})();
