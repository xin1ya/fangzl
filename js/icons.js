/* ============================================================
 *  icons.js : 图标层（emoji 字面量 -> 美术素材）
 *  数据里只存「图标键」，渲染统一走 ico(键)：
 *    <img class="ico" src="assets/ic_<键>.png">，图片加载失败自动回退兜底字符
 *  键的构成：物品/丹药/符箓=物品 id；装备=slot_<id>；建筑=bld_<id>；顶栏=res_<x>；UI=ui_<x>
 *  兜底字符一律用 \u 转义写入，源码里不出现 emoji（test/scan-emoji.js 依赖这一点）
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const DIR = 'assets/';

  const EMOJI = {
    bld_cangjing: '\u{1F4DA}',
    bld_danfang: '\u{1F525}',
    bld_hushan: '\u{1F6E1}\uFE0F',
    bld_juling: '\u{1F52F}',
    bld_lingshi: '\u{1F4A0}',
    bld_lintian: '\u{1F33E}',
    bld_shouyuan: '\u{1F3E1}',
    bld_wudao: '\u262F\uFE0F',
    book1: '\u{1F4D5}',
    book2: '\u{1F4D7}',
    book3: '\u{1F4D8}',
    drop1: '\u{1F534}',
    drop2: '\u{1F7EB}',
    drop3: '\u{1F9B4}',
    drop4: '\u{1F4A7}',
    drop5: '\u{1F47B}',
    drop6: '\u2728',
    gem_atk: '\u{1F53A}',
    gem_crit: '\u{1F7E1}',
    gem_def: '\u{1F7E9}',
    gem_hp: '\u{1F535}',
    grass1: '\u{1F33F}',
    grass10: '\u{1F300}',
    grass2: '\u{1F331}',
    grass3: '\u{1F338}',
    grass4: '\u{1F340}',
    grass5: '\u2734\uFE0F',
    grass6: '\u2744\uFE0F',
    grass7: '\u{1F56F}\uFE0F',
    grass8: '\u{1FAB7}',
    grass9: '\u{1F33A}',
    key1: '\u{1F5DD}\uFE0F',
    ore1: '\u{1FAA8}',
    ore2: '\u2699\uFE0F',
    ore3: '\u{1F31F}',
    ore4: '\u{1F48E}',
    ore5: '\u{1F52E}',
    p_baoji: '\u{1F4A5}',
    p_cuiti: '\u{1F4AA}',
    p_huiling: '\u{1F499}',
    p_huti: '\u{1F6E1}\uFE0F',
    p_jindan: '\u{1F3F5}\uFE0F',
    p_juqi: '\u{1F48A}',
    p_liao: '\u2764\uFE0F',
    p_pojing: '\u{1F7E1}',
    p_qingxin: '\u{1F9D8}',
    p_wudao: '\u{1F9E0}',
    p_xisui: '\u{1FAC0}',
    res_contrib: '\u{1F4DC}',
    res_fate: '\u262F\uFE0F',
    res_power: '\u2694\uFE0F',
    res_qi: '\u{1F52E}',
    res_stone: '\u{1F4A0}',
    res_time: '\u23F1',
    slot_arm: '\u{1F9E4}',
    slot_body: '\u{1F94B}',
    slot_boot: '\u{1F97E}',
    slot_head: '\u{1FA96}',
    slot_neck: '\u{1F4FF}',
    slot_ring: '\u{1F48D}',
    slot_talis: '\u{1F3B4}',
    slot_weapon: '\u2694\uFE0F',
    stone1: '\u{1F7E3}',
    talis_atk: '\u{1F525}',
    talis_crit: '\u26A1',
    talis_def: '\u{1F6E1}\uFE0F',
    talis_qi: '\u{1F300}',
    tea: '\u{1F375}',
    token1: '\u{1F4DC}',
    ui_check: '\u2713',
    ui_circle: '\u25CB',
    ui_down: '\u2193',
    ui_grow: '\u{1F331}',
    ui_lock: '\u{1F512}',
    ui_plus: '\uFF0B',
    ui_star: '\u2726',
    ui_trophy: '\u{1F3C6}',
    ui_unknown: '\u2753',
    ui_up: '\u2191',
    ui_vs: '\u2694',
    ui_warn: '\u26A0'
  };

  const keyOf = (k) => (k && EMOJI[k] !== undefined ? k : 'ui_unknown');
  const src = (k) => DIR + 'ic_' + keyOf(k) + '.png';

  /** 生成 <img> 图标；cls 可追加类名（如 'lg'） */
  function ico(k, cls) {
    const key = keyOf(k);
    return '<img class="ico' + (cls ? ' ' + cls : '') + '" src="' + src(key) + '"' +
      ' alt="" data-k="' + key + '" data-e="' + EMOJI[key] + '"' +
      ' onerror="G.icons.fail(this)">';
  }

  /** 图片挂了：换成兜底字符，保证界面不空 */
  function fail(img) {
    if (typeof document === 'undefined') return;   // 无 DOM 环境（headless 测试）
    const s = document.createElement('span');
    s.className = img.className.replace(/\bico\b/, 'ico-fb');
    s.textContent = img.dataset.e || '';
    if (img.parentNode) img.parentNode.replaceChild(s, img);
  }

  /* ---- 界面层素材：kind + key -> assets/xxx.png（这些文件名不带 ic_ 前缀） ----
     root/body/origin/skill/shentong/pskill/event/ach/sect/rank/title/quest/
     fate/buff/secret/plot/frame/socket/rebirth/home */
  const ART_PREFIX = {
    root: 'root_', body: 'body_', origin: 'origin_', skill: 'skill_', shentong: '',
    pskill: 'pskill_', event: 'event_', ach: 'ach_', sect: 'sect_', rank: 'rank_',
    title: 'title_', quest: 'quest_', fate: 'fate_', buff: 'buff_', secret: 'secret_',
    plot: 'plot_', frame: 'frame_', socket: 'socket_', rebirth: 'rebirth_',
    home: '', alchemy: 'alchemy_',
  };
  /** art('skill','s_jianqi') -> assets/skill_s_jianqi.png */
  function artSrc(kind, key) {
    const p = ART_PREFIX[kind];
    if (p === undefined) return null;
    return DIR + p + key + '.png';
  }
  /** 生成界面素材 <img>；文件不存在时整块隐藏，不留破图 */
  function art(kind, key, cls) {
    const src = artSrc(kind, key);
    if (!src) return '';
    return '<img class="art ' + kind + (cls ? ' ' + cls : '') + '" src="' + src + '" alt=""' +
      ' onerror="this.style.display=\'none\'">';
  }

  G.icons = { ico, art, artSrc, fail, src, EMOJI, keys: Object.keys(EMOJI) };
  window.ico = ico;   // 渲染层直接调 ico('grass1')，省得到处写 G.icons.ico
  window.art = art;   // 界面素材：art('skill', id)

  // 静态 HTML 里的 <img class="ico">（如顶栏）也要有兜底：
  // 若在 icons.js 加载前就 404 了，这里补一次扫描
  function scan() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const list = document.querySelectorAll('img.ico[data-k]');
    for (let i = 0; i < list.length; i++) {
      const img = list[i];
      if (!img.addEventListener) continue;
      if (img.complete && img.naturalWidth === 0) fail(img);
      else img.addEventListener('error', () => fail(img));
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
    else scan();
  }
})();
