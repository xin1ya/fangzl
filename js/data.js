/* ============================================================
 *  data.js : 全部静态配置数据
 *  境界 / 灵根 / 体质 / 出身 / 地图 / 物品 / 丹方 / 功法 / 宗门
 *  洞府建筑 / 灵兽 / 奇遇 / 成就 / 商店
 * ============================================================ */
(function () {
  const G = (window.G = window.G || {});
  const D = (G.data = {});

  /* =============== 境界 =============== */
  D.STAGES = ['初期', '中期', '后期', '圆满'];
  D.REALMS = [
    { name: '炼气', color: '#8fd3ff', desc: '引气入体，初窥仙途' },
    { name: '筑基', color: '#9be7a0', desc: '灵气化液，道基初成' },
    { name: '金丹', color: '#ffd76a', desc: '结丹于腹，寿元大增' },
    { name: '元婴', color: '#ffb0e0', desc: '婴成于顶，神魂不灭' },
    { name: '化神', color: '#c8a8ff', desc: '神游太虚，一念千里' },
    { name: '炼虚', color: '#8ad6ff', desc: '炼虚合道，法相天地' },
    { name: '合体', color: '#7ff0d0', desc: '天人合一，法随身动' },
    { name: '大乘', color: '#ff9f7a', desc: '大乘之境，半步登仙' },
    { name: '渡劫', color: '#ff7a7a', desc: '天劫加身，生死一线' },
    { name: '真仙', color: '#ffe98a', desc: '褪去凡胎，位列仙班' },
    { name: '金仙', color: '#ffe0b0', desc: '金身不坏，万法不侵' },
    { name: '太乙', color: '#d9ffe0', desc: '太乙道果，超脱轮回' },
    { name: '大罗', color: '#b8e6ff', desc: '大罗无极，一念生灭' },
    { name: '道祖', color: '#ffffff', desc: '合道成祖，万劫不磨' }
  ];
  D.MAX_LEVEL = D.REALMS.length * 4 - 1; // 55

  D.levelName = function (lv) {
    const r = Math.floor(lv / 4), s = lv % 4;
    const R = D.REALMS[Math.min(r, D.REALMS.length - 1)];
    return R.name + D.STAGES[s];
  };
  D.realmOf = (lv) => Math.min(Math.floor(lv / 4), D.REALMS.length - 1);
  D.realmColor = (lv) => D.REALMS[D.realmOf(lv)].color;

  /** 升级所需修为（每级 ×1.72）
   *  与 qiRate 的 ×1.48 形成 1.162 的比值：每级耗时约 ×1.162，
   *  保证「等级越高越慢」，不会被功法/洞府/宗门等修炼倍率反超。 */
  D.needExp = function (lv) {
    return Math.floor(200 * Math.pow(1.72, lv));
  };

  /* =============== 灵根 =============== */
  D.ROOTS = [
    { id: 'wuling', name: '五灵根（伪灵根）', w: 30, qi: 1.00, atk: 1.00, hp: 1.10, break: 0.05, luck: 0, desc: '五行驳杂，进境缓慢，但根基扎实，突破稳固。' },
    { id: 'siling', name: '四灵根', w: 22, qi: 1.15, atk: 1.05, hp: 1.05, break: 0.03, luck: 0, desc: '略有驳杂，修炼速度尚可。' },
    { id: 'sanling', name: '三灵根', w: 18, qi: 1.35, atk: 1.12, hp: 1.00, break: 0.02, luck: 0, desc: '资质中上，宗门常见。' },
    { id: 'shuangling', name: '双灵根', w: 14, qi: 1.60, atk: 1.25, hp: 1.00, break: 0, luck: 2, desc: '天资不俗，被视作宗门种子。' },
    { id: 'bianyi', name: '变异灵根（风雷冰暗）', w: 9, qi: 1.95, atk: 1.45, hp: 1.00, break: 0, luck: 4, desc: '罕见变种，术法威力惊人。' },
    { id: 'tianling', name: '天灵根（单系）', w: 5, qi: 2.30, atk: 1.60, hp: 1.05, break: -0.02, luck: 5, desc: '万中无一，修行一日千里。' },
    { id: 'hundun', name: '混沌灵根', w: 1.2, qi: 3.00, atk: 2.00, hp: 1.25, break: 0.08, luck: 12, desc: '传说之姿，万法皆通。' }
  ];

  /* =============== 体质 =============== */
  D.BODIES = [
    { id: 'fanti', name: '凡体', w: 34, hp: 1.00, atk: 1.00, def: 1.00, crit: 0, desc: '寻常凡人之躯。' },
    { id: 'lingti', name: '灵体', w: 24, hp: 1.25, atk: 1.05, def: 1.10, crit: 0, desc: '经脉通畅，灵气亲和。' },
    { id: 'daoti', name: '道体', w: 16, hp: 1.60, atk: 1.15, def: 1.25, crit: 0.03, desc: '天生道胎，万法易修。' },
    { id: 'xianti', name: '仙体', w: 10, hp: 2.20, atk: 1.30, def: 1.45, crit: 0.05, desc: '仙骨天成，肉身极强。' },
    { id: 'jianxin', name: '剑心通明', w: 7, hp: 1.10, atk: 1.55, def: 1.00, crit: 0.15, desc: '剑道奇才，攻击与暴击卓绝。' },
    { id: 'xuanyin', name: '玄阴之体', w: 5, hp: 1.30, atk: 1.20, def: 1.30, crit: 0.05, desc: '阴气浓郁，术法绵长。' },
    { id: 'jiuyang', name: '九阳之体', w: 3, hp: 1.80, atk: 1.45, def: 1.20, crit: 0.08, desc: '阳气冲天，刚猛无俦。' },
    { id: 'hundunti', name: '混沌道胎', w: 1, hp: 2.80, atk: 1.80, def: 1.70, crit: 0.10, desc: '传说体质，肉身成圣之基。' }
  ];

  /* =============== 出身 =============== */
  D.BACKGROUNDS = [
    { id: 'shancun', name: '山村少年', w: 30, desc: '出身贫寒，心性坚韧。', mod: { qi: 1.05, atk: 1.0, stone: 1.0, luck: 0 } },
    { id: 'shijia', name: '没落世家', w: 20, desc: '家道中落，尚存薄产。', mod: { qi: 1.0, atk: 1.05, stone: 1.5, luck: 2, startStone: 2000 } },
    { id: 'yigu', name: '宗门遗孤', w: 16, desc: '宗门被灭，继承残存功法。', mod: { qi: 1.05, atk: 1.05, stone: 1.0, luck: 3, startBook: 1 } },
    { id: 'chuanCheng', name: '上古传承', w: 8, desc: '偶得先祖记忆，悟性惊人。', mod: { qi: 1.15, atk: 1.10, stone: 1.0, luck: 8, startSkill: 1 } },
    { id: 'sanxiu', name: '散修孤儿', w: 18, desc: '自幼漂泊，求学若渴。', mod: { qi: 1.15, atk: 1.0, stone: 1.0, luck: 1 } },
    { id: 'shanggu', name: '坊市商贾', w: 8, desc: '家财万贯，商贾之道。', mod: { qi: 1.0, atk: 0.95, stone: 2.0, luck: 4, startStone: 8000 } }
  ];

  /* =============== 五行 / 神通 =============== */
  D.ELEMENTS = ['金', '木', '水', '火', '土'];
  D.VARIANT_ELEMS = ['风', '雷', '冰', '暗'];
  /** 五行相克：金克木 木克土 土克水 水克火 火克金 */
  D.BEATS = { 金: '木', 木: '土', 土: '水', 水: '火', 火: '金' };
  D.elemBonus = function (atk, def) {
    if (!atk || !def) return 0;
    if (atk === '混沌') return 0.10;
    if (D.VARIANT_ELEMS.indexOf(atk) >= 0) return 0.05;
    if (D.BEATS[atk] === def) return 0.15;
    if (D.BEATS[def] === atk) return -0.08;
    return 0;
  };
  D.ELEM_COLOR = { 金: '#ffd76a', 木: '#7ee081', 水: '#6ab7ff', 火: '#ff6b6b', 土: '#c9a227', 风: '#b8f0d0', 雷: '#c07dff', 冰: '#8ad6ff', 暗: '#9b8cff', 混沌: '#ffffff' };
  /** 各区域妖兽五行属性 */
  D.AREA_ELEM = ['木', '木', '土', '土', '木', '水', '火', '水', '金', '土', '金', '金', '火', '混沌'];
  /** 神通（境界解锁的被动大招） */
  D.SHENTONG = [
    { lv: 8, id: 'st1', name: '剑心通明', desc: '每 8 回合必定暴击一次' },
    { lv: 16, id: 'st2', name: '真元护体', desc: '生命低于 30% 时受到伤害减少 30%' },
    { lv: 24, id: 'st3', name: '五行遁术', desc: '8% 概率完全闪避攻击' },
    { lv: 32, id: 'st4', name: '法相天地', desc: '攻击 +25%' },
    { lv: 40, id: 'st5', name: '阴阳轮转', desc: '击杀后回复 12% 生命' },
    { lv: 48, id: 'st6', name: '大道无形', desc: '每次攻击附加 12% 真实伤害' }
  ];

  /* =============== 地图 / 怪物 =============== */
  D.AREAS = [
    { name: '青云山脚', desc: '凡俗与修真界的交界，妖兽孱弱。', img: 'bg_area01_qingyun.png', mobs: [['青云狼', 'mob_qingyun_wolf.png'], ['山野灵兔', 'mob_spirit_rabbit.png'], ['灰毛山魈', 'mob_grey_mandrill.png']], boss: ['啸月狼王', 'boss_howling_wolf.png'] },
    { name: '幽篁竹海', desc: '翠竹遮天，毒瘴弥漫。', img: 'bg_area02_bamboo.png', mobs: [['竹叶青蛇', 'mob_bamboo_viper.png'], ['灵明石猴', 'mob_stone_macaque.png'], ['毒瘴血蛙', 'mob_poison_frog.png']], boss: ['竹海灵蟒', 'boss_bamboo_python.png'] },
    { name: '落霞谷', desc: '落日熔金，散修聚集之地。', img: 'bg_area03_sunset.png', mobs: [['落霞雀', 'mob_glow_finch.png'], ['赤眼野猪', 'mob_red_boar.png'], ['沙盗散修', 'mob_sand_rogue.png']], boss: ['落霞剑客', 'boss_sunset_swordsman.png'] },
    { name: '黑风岭', desc: '盗匪横行，妖兽出没。', img: 'bg_area04_blackwind.png', mobs: [['黑风盗', 'mob_blackwind_bandit.png'], ['铁背苍熊', 'mob_ironback_bear.png'], ['噬金鼠', 'mob_goldrat.png']], boss: ['黑风寨主', 'boss_blackwind_chief.png'] },
    { name: '万兽山脉', desc: '群兽盘踞，弱肉强食。', img: 'bg_area05_beastrange.png', mobs: [['斑斓猛虎', 'mob_tiger.png'], ['石甲巨兽', 'mob_stone_beast.png'], ['青翼鹰', 'mob_cyan_eagle.png']], boss: ['万兽之王', 'boss_beast_king.png'] },
    { name: '幽冥渊', desc: '阴气冲天，鬼物横行。', img: 'bg_area06_abyss.png', mobs: [['孤魂野鬼', 'mob_wandering_ghost.png'], ['白骨战将', 'mob_bone_general.png'], ['鬼面蛛', 'mob_ghostface_spider.png']], boss: ['幽冥鬼修', 'boss_nether_cultivator.png'] },
    { name: '赤炎火域', desc: '地火喷涌，赤地千里。', img: 'bg_area07_flamefield.png', mobs: [['火焰蜥', 'mob_flame_lizard.png'], ['岩浆巨兽', 'mob_magma_beast.png'], ['三足火鸦', 'mob_threefoot_crow.png']], boss: ['赤炎蛟龙', 'boss_flame_dragon.png'] },
    { name: '北溟冰原', desc: '万里冰封，寒风如刀。', img: 'bg_area08_iceplain.png', mobs: [['冰原狼', 'mob_ice_wolf.png'], ['霜甲犀', 'mob_frost_rhino.png'], ['雪魅', 'mob_snow_wraith.png']], boss: ['北溟冰凤', 'boss_ice_phoenix.png'] },
    { name: '天雷泽', desc: '雷霆万钧，九霄落雷。', img: 'bg_area09_thundermarsh.png', mobs: [['雷纹鳗', 'mob_thunder_eel.png'], ['雷鹰', 'mob_thunder_eagle.png'], ['磁暴石灵', 'mob_magnet_golem.png']], boss: ['天雷兽王', 'boss_thunder_king.png'] },
    { name: '无尽荒漠', desc: '黄沙万里，古魔埋骨。', img: 'bg_area10_desert.png', mobs: [['沙蝎', 'mob_sand_scorpion.png'], ['噬沙巨虫', 'mob_sand_worm.png'], ['沙匪首领', 'mob_desert_chief.png']], boss: ['荒漠古魔', 'boss_desert_demon.png'] },
    { name: '太虚星空', desc: '星河倒悬，虚空乱流。', img: 'bg_area11_starvoid.png', mobs: [['星兽', 'mob_star_beast.png'], ['陨星魔', 'mob_meteor_demon.png'], ['虚空游魂', 'mob_void_wisp.png']], boss: ['太虚古鲸', 'boss_void_whale.png'] },
    { name: '上古仙域', desc: '仙宫遗迹，大道残痕。', img: 'bg_area12_immortalruins.png', mobs: [['仙灵侍', 'mob_immortal_servant.png'], ['古仙残魂', 'mob_ancient_soul.png'], ['金翅大鹏', 'mob_golden_roc.png']], boss: ['远古仙将', 'boss_ancient_general.png'] },
    { name: '九天仙界', desc: '天庭所在，仙气盎然。', img: 'bg_area13_heaven.png', mobs: [['天庭天兵', 'mob_heaven_soldier.png'], ['仙宫灵兽', 'mob_palace_beast.png'], ['星宿神将', 'mob_star_general.png']], boss: ['九天仙尊', 'boss_heaven_lord.png'] },
    { name: '混沌虚空', desc: '万物归墟，大道尽头。', img: 'bg_area14_chaosvoid.png', mobs: [['混沌凶兽', 'mob_chaos_beast.png'], ['虚无之影', 'mob_void_shadow.png'], ['大道残影', 'mob_dao_echo.png']], boss: ['混沌魔神', 'boss_chaos_god.png'] }
  ];

  /* =============== 物品 =============== */
  // type: mat(材料) pill(丹药) equip(装备) book(功法) pet(灵兽蛋) special
  const I = (id, name, type, icon, lv, price, extra) => Object.assign({ id, name, type, icon, lv: lv || 1, price: price || 10 }, extra || {});
  D.ITEMS = {};
  const addItem = (o) => (D.ITEMS[o.id] = o);

  // —— 灵草灵矿（材料）
  [
    ['grass1', '凝露草', 'grass1', 1, 12], ['grass2', '赤阳参', 'grass2', 2, 30], ['grass3', '幽谷兰', 'grass3', 3, 70],
    ['grass4', '龙血藤', 'grass4', 4, 160], ['grass5', '星尘花', 'grass5', 5, 380], ['grass6', '玄冰髓', 'grass6', 6, 900],
    ['grass7', '九幽冥草', 'grass7', 7, 2100], ['grass8', '紫府青莲', 'grass8', 8, 5000], ['grass9', '太虚心荷', 'grass9', 9, 12000],
    ['grass10', '混沌母气', 'grass10', 10, 30000]
  ].forEach(([id, name, icon, lv, price]) => addItem(I(id, name, 'mat', icon, lv, price, { sub: 'herb', desc: '炼丹主材' })));

  [
    ['ore1', '玄铁', 'ore1', 1, 15], ['ore2', '精金', 'ore2', 3, 60], ['ore3', '星陨铁', 'ore3', 5, 320],
    ['ore4', '虚空晶', 'ore4', 7, 1500], ['ore5', '混沌石', 'ore5', 9, 8000]
  ].forEach(([id, name, icon, lv, price]) => addItem(I(id, name, 'mat', icon, lv, price, { sub: 'ore', desc: '炼器材料' })));

  // —— 灵玉（可镶嵌进装备孔位）
  [
    ['gem_atk', '攻击灵玉', 'gem_atk', 3, 600, { sub: 'gem', desc: '镶嵌后攻击 +12%' }],
    ['gem_hp', '生命灵玉', 'gem_hp', 3, 600, { sub: 'gem', desc: '镶嵌后生命 +15%' }],
    ['gem_def', '防御灵玉', 'gem_def', 3, 600, { sub: 'gem', desc: '镶嵌后防御 +14%' }],
    ['gem_crit', '暴击灵玉', 'gem_crit', 5, 1800, { sub: 'gem', desc: '镶嵌后暴击率 +3%' }]
  ].forEach(([id, name, icon, lv, price, ex]) => addItem(I(id, name, 'mat', icon, lv, price, ex)));

  [
    ['drop1', '妖丹', 'drop1', 1, 20], ['drop2', '兽皮', 'drop2', 1, 8], ['drop3', '兽骨', 'drop3', 1, 8],
    ['drop4', '妖血', 'drop4', 2, 25], ['drop5', '魂晶', 'drop5', 5, 200], ['drop6', '仙灵碎片', 'drop6', 8, 2000]
  ].forEach(([id, name, icon, lv, price]) => addItem(I(id, name, 'mat', icon, lv, price, { sub: 'drop', desc: '击杀妖兽掉落' })));

  [
    ['stone1', '灵石碎片', 'stone1', 1, 25, { desc: '可兑换灵石' }],
    ['key1', '秘境钥匙', 'key1', 3, 300, { desc: '开启秘境之用' }],
    ['token1', '宗门令', 'token1', 2, 200, { desc: '宗门贡献凭证' }],   // TODO: 历史遗留字段，存档兼容保留
    ['book1', '功法残卷·上', 'book1', 2, 400, { sub: 'frag', desc: '集齐上中下可合成随机功法' }],
    ['book2', '功法残卷·中', 'book2', 4, 800, { sub: 'frag', desc: '集齐上中下可合成随机功法' }],
    ['book3', '功法残卷·下', 'book3', 6, 1600, { sub: 'frag', desc: '集齐上中下可合成随机功法' }],
    ['tea', '悟道茶', 'tea', 5, 1200, { desc: '饮用后获得顿悟' }]
  ].forEach(([id, name, icon, lv, price, ex]) => addItem(I(id, name, 'mat', icon, lv, price, ex)));

  // —— 丹药
  D.PILL_DEFS = [
    { id: 'p_juqi', name: '聚气丹', icon: 'p_juqi', lv: 1, desc: '服下后立刻获得修为', use: { kind: 'exp', pct: 0.15 } },
    { id: 'p_liao', name: '疗伤丹', icon: 'p_liao', lv: 1, desc: '瞬间恢复大量气血', use: { kind: 'hp', pct: 0.6 } },
    { id: 'p_huiling', name: '回灵丹', icon: 'p_huiling', lv: 1, desc: '瞬间恢复大量法力', use: { kind: 'mp', pct: 0.7 } },
    { id: 'p_cuiti', name: '淬体丹', icon: 'p_cuiti', lv: 2, desc: '永久提升少量攻击与气血', use: { kind: 'perm', atk: 12, hp: 120 } },
    { id: 'p_pojing', name: '破境丹', icon: 'p_pojing', lv: 3, desc: '下一次突破成功率大幅提升', use: { kind: 'buff', buff: 'break', pct: 0.35, dur: 120 } },
    { id: 'p_wudao', name: '悟道丹', icon: 'p_wudao', lv: 3, desc: '一段时间内修炼速度提升', use: { kind: 'buff', buff: 'qi', pct: 0.8, dur: 180 } },
    { id: 'p_xisui', name: '洗髓丹', icon: 'p_xisui', lv: 4, desc: '永久提升根骨（修炼速度）', use: { kind: 'perm', root: 0.04 } },
    { id: 'p_huti', name: '护体丹', icon: 'p_huti', lv: 2, desc: '一段时间内防御提升', use: { kind: 'buff', buff: 'def', pct: 0.5, dur: 120 } },
    { id: 'p_baoji', name: '暴怒丹', icon: 'p_baoji', lv: 4, desc: '一段时间内暴击率提升', use: { kind: 'buff', buff: 'crit', pct: 0.25, dur: 120 } },
    { id: 'p_jindan', name: '九转金丹', icon: 'p_jindan', lv: 8, desc: '逆天改命，永久大幅提升全属性', use: { kind: 'perm', atk: 200, hp: 2000, root: 0.1 } },
    { id: 'p_qingxin', name: '清心丹', icon: 'p_qingxin', lv: 2, desc: '清除 40 点丹毒并安抚 10 点心魔', use: { kind: 'cleanse', danshu: 40, xinmo: 10 } }
  ];
  D.PILL_DEFS.forEach((p) => {
    addItem(I(p.id, p.name, 'pill', p.icon, p.lv, 60 * p.lv, { desc: p.desc, use: p.use }));
  });
  D.PILL_MAP = {};
  D.PILL_DEFS.forEach((p) => (D.PILL_MAP[p.id] = p));

  // —— 符箓（战斗辅助消耗品，复用丹药品质与 buff 机制）
  const TALIS = {
    talis_atk: { name: '烈焰符', icon: 'talis_atk', lv: 3, price: 900, desc: '使用后 60 秒攻击 +30%', use: { kind: 'buff', buff: 'atk', pct: 0.30, dur: 60 } },
    talis_def: { name: '金刚符', icon: 'talis_def', lv: 3, price: 900, desc: '使用后 60 秒防御 +40%', use: { kind: 'buff', buff: 'def', pct: 0.40, dur: 60 } },
    talis_qi: { name: '聚灵符', icon: 'talis_qi', lv: 4, price: 1500, desc: '使用后 120 秒修炼速度 +60%', use: { kind: 'buff', buff: 'qi', pct: 0.60, dur: 120 } },
    talis_crit: { name: '破煞符', icon: 'talis_crit', lv: 5, price: 2000, desc: '使用后 60 秒暴击率 +20%', use: { kind: 'buff', buff: 'crit', pct: 0.20, dur: 60 } }
  };
  for (const id in TALIS) {
    const t = TALIS[id];
    addItem(I(id, t.name, 'pill', t.icon, t.lv, t.price, { sub: 'talis', desc: t.desc, use: t.use }));
    D.PILL_DEFS.push({ id, name: t.name, icon: t.icon, lv: t.lv, desc: t.desc, use: t.use });
    D.PILL_MAP[id] = { id, name: t.name, icon: t.icon, lv: t.lv, desc: t.desc, use: t.use };
  }

  // 丹药品级
  D.PILL_Q = [
    { name: '下品', mult: 0.65, color: '#9aa4b2' },
    { name: '中品', mult: 1.0, color: '#7ee081' },
    { name: '上品', mult: 1.5, color: '#6ab7ff' },
    { name: '极品', mult: 2.2, color: '#c07dff' },
    { name: '仙品', mult: 3.2, color: '#ffb340' }
  ];

  /* =============== 丹方 =============== */
  D.RECIPES = [
    { id: 'r_juqi', out: 'p_juqi', lv: 1, exp: 6, mats: [['grass1', 3], ['drop1', 1]] },
    { id: 'r_liao', out: 'p_liao', lv: 1, exp: 6, mats: [['grass1', 2], ['drop2', 2]] },
    { id: 'r_huiling', out: 'p_huiling', lv: 2, exp: 10, mats: [['grass2', 2], ['drop3', 2]] },
    { id: 'r_cuiti', out: 'p_cuiti', lv: 3, exp: 18, mats: [['grass2', 4], ['ore1', 3], ['drop1', 2]] },
    { id: 'r_pojing', out: 'p_pojing', lv: 4, exp: 30, mats: [['grass3', 4], ['drop4', 2], ['ore2', 2]] },
    { id: 'r_wudao', out: 'p_wudao', lv: 5, exp: 42, mats: [['grass3', 5], ['grass4', 2], ['tea', 1]] },
    { id: 'r_huti', out: 'p_huti', lv: 4, exp: 26, mats: [['grass3', 3], ['ore2', 2]] },
    { id: 'r_xisui', out: 'p_xisui', lv: 6, exp: 70, mats: [['grass4', 5], ['grass5', 2], ['drop4', 3]] },
    { id: 'r_baoji', out: 'p_baoji', lv: 6, exp: 66, mats: [['grass5', 4], ['ore3', 2], ['drop1', 4]] },
    { id: 'r_jindan', out: 'p_jindan', lv: 9, exp: 260, mats: [['grass7', 5], ['grass8', 4], ['grass9', 3], ['ore4', 3], ['drop5', 4]] },
    { id: 'r_qingxin', out: 'p_qingxin', lv: 3, exp: 22, mats: [['grass2', 3], ['drop3', 2]] }
  ];

  /* =============== 装备 =============== */
  D.SLOTS = [
    { id: 'weapon', name: '法宝', icon: 'slot_weapon', main: 'atk' },
    { id: 'head', name: '头盔', icon: 'slot_head', main: 'def' },
    { id: 'body', name: '道袍', icon: 'slot_body', main: 'hp' },
    { id: 'arm', name: '护腕', icon: 'slot_arm', main: 'atk' },
    { id: 'boot', name: '云靴', icon: 'slot_boot', main: 'def' },
    { id: 'neck', name: '项链', icon: 'slot_neck', main: 'hp' },
    { id: 'ring', name: '戒指', icon: 'slot_ring', main: 'atk' },
    { id: 'talis', name: '护符', icon: 'slot_talis', main: 'hp' }
  ];
  D.SLOT_MAP = {};
  D.SLOTS.forEach((s) => (D.SLOT_MAP[s.id] = s));

  D.QUALITY = [
    { name: '凡品', mult: 1.0, color: '#b9c2cc', extra: 0 },
    { name: '灵品', mult: 1.7, color: '#7ee081', extra: 1 },
    { name: '宝品', mult: 2.7, color: '#6ab7ff', extra: 2 },
    { name: '仙品', mult: 4.3, color: '#c07dff', extra: 3 },
    { name: '神品', mult: 6.8, color: '#ff9a3c', extra: 4 },
    { name: '道品', mult: 11, color: '#ff5f6d', extra: 5 },
    { name: '混沌', mult: 18, color: '#ffe66d', extra: 6 }
  ];
  D.EQUIP_PREFIX = ['青云', '玄铁', '落霞', '幽冥', '赤炎', '玄冰', '太虚', '九天', '混沌', '无情', '流火', '碎星', '镇岳', '长生'];
  /** 同名套装件数加成（索引 = 件数） */
  D.SET_BONUS = [
    { n: 0 }, { n: 1 }, { n: 2, atk: 0.06 }, { n: 3, atk: 0.10, hp: 0.05 },
    { n: 4, atk: 0.16, hp: 0.10 }, { n: 5, atk: 0.22, hp: 0.15, crit: 0.03 },
    { n: 6, atk: 0.30, hp: 0.20, crit: 0.05 }, { n: 7, atk: 0.40, hp: 0.28, crit: 0.07 },
    { n: 8, atk: 0.55, hp: 0.40, crit: 0.10 }
  ];

  /* =============== 功法 / 技能 =============== */
  D.SKILLS = [
    // 主动
    { id: 's_jianqi', name: '基础剑诀', type: 'active', lv: 1, cost: 8, cd: 3, dmg: 1.6, desc: '凝聚剑气斩击，造成 160% 攻击伤害' },
    { id: 's_huoyan', name: '三昧真火', type: 'active', lv: 2, cost: 18, cd: 5, dmg: 2.4, desc: '喷吐真火，造成 240% 攻击伤害' },
    { id: 's_leiyin', name: '掌心雷', type: 'active', lv: 3, cost: 30, cd: 6, dmg: 3.2, desc: '引动天雷，造成 320% 攻击伤害' },
    { id: 's_bingfeng', name: '玄冰封印', type: 'active', lv: 4, cost: 40, cd: 8, dmg: 3.0, stun: 2, desc: '冻结敌人，造成伤害并使其停顿' },
    { id: 's_wanfo', name: '万剑归宗', type: 'active', lv: 5, cost: 70, cd: 10, dmg: 5.0, desc: '万剑齐发，造成 500% 攻击伤害' },
    { id: 's_fanxu', name: '返虚神光', type: 'active', lv: 7, cost: 120, cd: 12, dmg: 7.5, desc: '返虚之力，造成 750% 攻击伤害' },
    { id: 's_kaitian', name: '开天斧法', type: 'active', lv: 9, cost: 200, cd: 14, dmg: 11, desc: '开天辟地，造成 1100% 攻击伤害' },
    { id: 's_hundun', name: '混沌劫光', type: 'active', lv: 11, cost: 400, cd: 16, dmg: 18, desc: '混沌之力，造成 1800% 攻击伤害' },
    // 被动
    { id: 'p_tuna', name: '太上吐纳诀', type: 'passive', lv: 1, mod: { qi: 1.25 }, desc: '修炼速度 +25%' },
    { id: 'p_jingang', name: '金刚不坏功', type: 'passive', lv: 2, mod: { def: 1.3, hp: 1.15 }, desc: '防御 +30%，气血 +15%' },
    { id: 'p_xingyi', name: '星移步法', type: 'passive', lv: 2, mod: { spd: 1.25, dodge: 0.05 }, desc: '速度 +25%，闪避 +5%' },
    { id: 'p_jiansha', name: '杀伐剑意', type: 'passive', lv: 3, mod: { atk: 1.35 }, desc: '攻击 +35%' },
    { id: 'p_wuxin', name: '无心诀', type: 'passive', lv: 4, mod: { crit: 0.1, critd: 0.4 }, desc: '暴击 +10%，暴伤 +40%' },
    { id: 'p_changsheng', name: '长生经', type: 'passive', lv: 5, mod: { hp: 1.5, regen: 0.02 }, desc: '气血 +50%，每秒回复 2%' },
    { id: 'p_yinling', name: '引灵秘术', type: 'passive', lv: 5, mod: { qi: 1.5 }, desc: '修炼速度 +50%' },
    { id: 'p_daoyun', name: '道韵天成', type: 'passive', lv: 7, mod: { qi: 1.6, atk: 1.2, luck: 5 }, desc: '修炼 +60%，攻击 +20%，气运 +5' },
    { id: 'p_taixu', name: '太虚纳灵诀', type: 'passive', lv: 8, mod: { qi: 2.0, mp: 1.5 }, desc: '修炼 +100%，法力 +50%' },
    { id: 'p_hundun', name: '混沌大道', type: 'passive', lv: 11, mod: { atk: 2.0, def: 1.8, hp: 2.0, qi: 2.5 }, desc: '全属性巨幅提升' }
  ];
  D.SKILL_MAP = {};
  D.SKILLS.forEach((s) => (D.SKILL_MAP[s.id] = s));

  /* =============== 宗门 =============== */
  D.SECTS = [
    { id: 'qingyun', name: '青云宗', desc: '正道领袖，功法中正平和。', mod: { qi: 1.2, atk: 1.1 } },
    { id: 'wanjian', name: '万剑阁', desc: '剑修圣地，攻伐无双。', mod: { atk: 1.4, crit: 0.08 } },
    { id: 'danding', name: '丹鼎宗', desc: '炼丹正宗，丹道通神。', mod: { alchemy: 1.5, hp: 1.2 } },
    { id: 'tianji', name: '天机阁', desc: '推演天机，气运绵长。', mod: { luck: 8, qi: 1.3 } },
    { id: 'youming', name: '幽冥殿', desc: '魔道巨擘，狠辣诡谲。', mod: { atk: 1.3, lifesteal: 0.08 } }
  ];
  // need = 晋升所需累计贡献；与「贡献收入随区域成长」配套调整，保证各阶段职位可及
  D.SECT_RANKS = [
    { name: '外门弟子', need: 0, salary: 200, mod: 1.0 },
    { name: '内门弟子', need: 1200, salary: 800, mod: 1.15 },
    { name: '真传弟子', need: 6000, salary: 3000, mod: 1.35 },
    { name: '长老', need: 30000, salary: 12000, mod: 1.7 },
    { name: '副宗主', need: 120000, salary: 50000, mod: 2.2 },
    { name: '宗主', need: 300000, salary: 200000, mod: 3.0 }
  ];

  /* =============== 洞府建筑 =============== */
  D.BUILDINGS = [
    { id: 'juling', name: '聚灵大阵', icon: 'bld_juling', desc: '每级提升 18% 修炼速度', max: 30, cost: [800, 2.0], time: [20, 1.28], mat: 'stone1' },
    { id: 'lintian', name: '灵田', icon: 'bld_lintian', desc: '每级解锁一块灵田并加速生长', max: 8, cost: [600, 2.2], time: [30, 1.3], mat: 'stone1' },
    { id: 'danfang', name: '炼丹房', icon: 'bld_danfang', desc: '每级提升 4% 炼丹成功率与 6% 产量', max: 25, cost: [1200, 2.1], time: [40, 1.3], mat: 'stone1' },
    { id: 'cangjing', name: '藏经阁', icon: 'bld_cangjing', desc: '每级提升 10% 功法熟练获取', max: 20, cost: [1500, 2.2], time: [45, 1.3], mat: 'stone1' },
    { id: 'lingshi', name: '灵石矿脉', icon: 'bld_lingshi', desc: '每级每秒产出灵石', max: 30, cost: [1000, 2.05], time: [30, 1.28], mat: 'stone1' },
    { id: 'shouyuan', name: '灵兽园', icon: 'bld_shouyuan', desc: '每级提升 12% 灵兽经验获取', max: 20, cost: [1400, 2.15], time: [40, 1.3], mat: 'stone1' },
    { id: 'hushan', name: '护山大阵', icon: 'bld_hushan', desc: '每级提升 6% 生命与 4% 防御', max: 25, cost: [1800, 2.1], time: [45, 1.3], mat: 'stone1' },
    { id: 'wudao', name: '悟道台', icon: 'bld_wudao', desc: '每级提升 1 点悟性，增强突破成功率', max: 20, cost: [2500, 2.2], time: [60, 1.32], mat: 'stone1' }
  ];

  /* =============== 灵田种子 =============== */
  D.SEEDS = [
    { id: 'grass1', name: '凝露草种子', time: 120, out: 'grass1', min: 1, max: 3 },
    { id: 'grass2', name: '赤阳参种子', time: 240, out: 'grass2', min: 1, max: 3 },
    { id: 'grass3', name: '幽谷兰种子', time: 420, out: 'grass3', min: 1, max: 2 },
    { id: 'grass4', name: '龙血藤种子', time: 700, out: 'grass4', min: 1, max: 2 },
    { id: 'tea', name: '悟道茶树苗', time: 900, out: 'tea', min: 1, max: 1 }
  ];

  /* =============== 灵兽 =============== */
  D.PETS = [
    { id: 'pet_fox', name: '九尾白狐', img: 'pet_fox.png', mod: { atk: 0.10, crit: 0.03 }, grow: 1.0, desc: '灵动狡黠，擅助攻击与暴击' },
    { id: 'pet_wolf', name: '青云天狼', img: 'pet_wolf.png', mod: { atk: 0.14, spd: 0.08 }, grow: 1.05, desc: '凶悍迅捷，提升攻击与速度' },
    { id: 'pet_dragon', name: '赤炎蛟', img: 'pet_dragon.png', mod: { atk: 0.18, def: 0.06 }, grow: 1.12, desc: '火焰血脉，攻守兼备' },
    { id: 'pet_ghost', name: '幽冥鬼侍', img: 'pet_ghost.png', mod: { atk: 0.16, lifesteal: 0.03 }, grow: 1.15, desc: '吸魂夺魄，附带吸血' },
    { id: 'pet_turtle', name: '玄龟', img: 'pet_turtle.png', mod: { hp: 0.22, def: 0.12 }, grow: 1.08, desc: '皮糙肉厚，大幅提升生存' }
  ];
  D.PET_STAGES = ['幼崽', '成长', '成熟', '化形', '通灵', '化神'];
  /** 灵兽天赋技（等级达标自动领悟） */
  D.PET_SKILLS = [
    { id: 'ps1', name: '噬咬', mod: { atk: 0.06 } },
    { id: 'ps2', name: '护主', mod: { hp: 0.10 } },
    { id: 'ps3', name: '疾风', mod: { spd: 0.12, dodge: 0.02 } },
    { id: 'ps4', name: '狂暴', mod: { crit: 0.04 } },
    { id: 'ps5', name: '吸髓', mod: { lifesteal: 0.03 } },
    { id: 'ps6', name: '坚甲', mod: { def: 0.09 } }
  ];

  /* =============== 奇遇 =============== */
  D.EVENTS = [
    {
      id: 'e1', text: '你在山涧旁发现一株灵草，正欲采摘，一条毒蛇窜出！',
      opts: [
        { t: '拔剑斩蛇', res: { exp: 0.3, log: '你一剑斩杀毒蛇，采得灵草。' }, item: ['grass1', 3] },
        { t: '退避三舍', res: { log: '你谨慎退去，虽无收获但保得平安。' } },
        { t: '徒手擒蛇', res: { hp: -0.3, log: '你被毒蛇咬伤，却也将其制服。' }, item: ['drop4', 2] }
      ]
    },
    {
      id: 'e2', text: '一位垂死的老修士倒在路边，攥着一本残旧的书册。',
      opts: [
        { t: '出手相救', res: { log: '老修士感激不尽，将功法残卷赠予你后溘然长逝。' }, item: ['book1', 1], luck: 3 },
        { t: '趁火打劫', res: { log: '你夺走了他的储物袋，心魔渐生。' }, stone: 2.0, luck: -5, evil: 1 },
        { t: '视而不见', res: { log: '你默默离开，心中略有不安。' }, luck: -1 }
      ]
    },
    {
      id: 'e3', text: '山洞深处传来灵气波动，似有宝物，却也危机四伏。',
      opts: [
        { t: '深入探索', res: { log: '你破开禁制，获得大量灵石！' }, stone: 3.5, hp: -0.5 },
        { t: '在外守候', res: { log: '你在外静候半日，拾得些许遗漏之物。' }, stone: 1.0 },
        { t: '标记后离开', res: { log: '你记下方位，待实力足够再来。' }, item: ['key1', 1] }
      ]
    },
    {
      id: 'e4', text: '天降甘霖，灵气异常浓郁，正是修炼的绝佳时机。',
      opts: [
        { t: '就地打坐', res: { exp: 0.5, log: '你运转功法，修为大涨！' } },
        { t: '收集灵液', res: { log: '你收集了满满一瓶灵液。' }, item: ['grass2', 5] }
      ]
    },
    {
      id: 'e5', text: '一名散修向你兜售来路不明的储物袋，索价不菲。',
      opts: [
        { t: '买下', res: { stone: -1.5, log: '你打开储物袋，里面居然是……' }, random: 'bag' },
        { t: '拒绝', res: { log: '你摇头走开。' } }
      ]
    },
    {
      id: 'e6', text: '雷云翻滚，天劫正在酝酿——有修士在此渡劫！',
      opts: [
        { t: '观摩渡劫', res: { exp: 0.35, log: '你从天劫中窥得一丝大道韵味。' }, luck: 2 },
        { t: '趁机渔利', res: { log: '你捡到了渡劫失败的遗物。' }, item: ['drop1', 5], luck: -3, evil: 1 },
        { t: '远远避开', res: { log: '天劫无情，你明智地离开了。' } }
      ]
    },
    {
      id: 'e7', text: '你在坊市中遇到一位炼丹宗师，他正为缺少材料发愁。',
      opts: [
        { t: '赠予材料', res: { item: ['grass3', -4], log: '宗师大喜，回赠你一枚极品丹药。' }, pill: ['p_wudao', 3] },
        { t: '虚心求教', res: { log: '你得到指点，炼丹之术精进。' }, alchemy: 20 }
      ]
    },
    {
      id: 'e8', text: '古碑之上刻有前人感悟，字迹斑驳。',
      opts: [
        { t: '参悟', res: { exp: 0.25, log: '你若有所悟，修为精进。' }, skillExp: 60 },
        { t: '拓印碑文', res: { log: '你拓下碑文，可换些灵石。' }, item: ['book2', 1] }
      ]
    },
    {
      id: 'e9', text: '一位铸剑大师正在寻找趁手的材料，愿以重金相酬。',
      opts: [
        { t: '献上精金', res: { log: '大师十分满意，回赠你一枚灵玉。' }, item: ['ore2', -3], gem: 1 },
        { t: '自荐为徒', res: { log: '你习得一门炼器心得，灵石大增。' }, stone: 2.5 }
      ]
    },
    {
      id: 'e10', text: '灵药园中灵气浓郁，园主却愁眉不展：灵药正被妖虫啃食。',
      opts: [
        { t: '出手除虫', res: { hp: -0.2, log: '你驱散妖虫，园主赠你大量灵草。' }, item: ['grass3', 6], luck: 2 },
        { t: '炼制驱虫丹', res: { log: '你以丹道解决虫害，炼丹术精进。' }, alchemy: 40, item: ['grass2', 4] }
      ]
    },
    {
      id: 'e11', text: '你在一处古洞中发现一枚尚未孵化的灵兽蛋，蛋壳上灵纹流转。',
      opts: [
        { t: '带走灵兽蛋', res: { log: '灵兽蛋认你为主，静静孵化。' }, pet: 1 },
        { t: '换取灵石', res: { log: '你将灵兽蛋卖给坊市商人。' }, stone: 3.0, luck: -3 }
      ]
    },
    {
      id: 'e12', text: '魔道修士设下血阵屠村，你恰好路过。',
      opts: [
        { t: '拔剑除魔', res: { hp: -0.4, log: '你血战一场，虽负伤却救下村民，天道酬勤。' }, exp: 0.35, luck: 5 },
        { t: '袖手旁观', res: { log: '你转身离去，道心蒙尘。' }, stone: 1.5, evil: 1 },
        { t: '加入血阵', res: { log: '你借血阵淬炼肉身，魔念缠身。' }, perm: 1, evil: 1 }
      ]
    },
    {
      id: 'e13', text: '天降流星，落地处灵气冲天，各方修士蜂拥而至。',
      opts: [
        { t: '抢占先机', res: { log: '你夺得星陨铁，实力大增！' }, item: ['ore3', 5], hp: -0.3 },
        { t: '静观其变', res: { log: '你等众人散去后拾得残料。' }, item: ['ore2', 3] },
        { t: '推演天机', res: { log: '你推演出流星来历，气运提升。' }, luck: 4, skillExp: 40 }
      ]
    },
    {
      id: 'e14', text: '一位老友邀你共探上古洞府，约定五五分成。',
      opts: [
        { t: '欣然同往', res: { log: '二人合力破阵，各有所得。' }, item: ['key1', 2], stone: 2.0 },
        { t: '独吞宝物', res: { log: '你暗算老友独吞所得，道心有亏。' }, stone: 5.0, evil: 1, item: ['book3', 1] },
        { t: '婉拒邀请', res: { log: '你闭关苦修，心境澄明。' }, exp: 0.2 }
      ]
    }
  ];

  /* =============== 成就 =============== */
  D.ACHIEVEMENTS = [
    { id: 'a_kill1', name: '初露锋芒', desc: '击杀 10 只妖兽', goal: 10, key: 'kill', reward: { stone: 500 } },
    { id: 'a_kill2', name: '斩妖除魔', desc: '击杀 500 只妖兽', goal: 500, key: 'kill', reward: { stone: 8000, atk: 0.03 } },
    { id: 'a_kill3', name: '血染苍穹', desc: '击杀 20000 只妖兽', goal: 20000, key: 'kill', reward: { stone: 500000, atk: 0.08 } },
    { id: 'a_boss1', name: '初斩强敌', desc: '击败 1 位区域首领', goal: 1, key: 'boss', reward: { stone: 1500 } },
    { id: 'a_boss2', name: '威震一方', desc: '击败 30 位区域首领', goal: 30, key: 'boss', reward: { stone: 60000, hp: 0.05 } },
    { id: 'a_lv10', name: '筑基大成', desc: '修为达到筑基期', goal: 4, key: 'level', reward: { stone: 2000 } },
    { id: 'a_lv20', name: '金丹结成', desc: '修为达到金丹期', goal: 8, key: 'level', reward: { stone: 20000, qi: 0.1 } },
    { id: 'a_lv30', name: '元婴出窍', desc: '修为达到元婴期', goal: 12, key: 'level', reward: { stone: 200000, qi: 0.15 } },
    { id: 'a_lv40', name: '化神显威', desc: '修为达到化神期', goal: 16, key: 'level', reward: { stone: 2000000, qi: 0.2 } },
    { id: 'a_lv50', name: '半步登仙', desc: '修为达到大乘期', goal: 28, key: 'level', reward: { stone: 2e8, qi: 0.3 } },
    { id: 'a_lv56', name: '道祖之境', desc: '修为达到道祖圆满', goal: 55, key: 'level', reward: { stone: 1e10, atk: 0.5 } },
    { id: 'a_pill1', name: '初识丹道', desc: '炼制 10 枚丹药', goal: 10, key: 'alchemy', reward: { stone: 1000 } },
    { id: 'a_pill2', name: '丹道小成', desc: '炼制 200 枚丹药', goal: 200, key: 'alchemy', reward: { stone: 30000, alchemy: 1 } },
    { id: 'a_stone1', name: '小有身家', desc: '累计获得 100000 灵石', goal: 1e5, key: 'stoneTotal', reward: { stone: 5000 } },
    { id: 'a_stone2', name: '富甲一方', desc: '累计获得 1e8 灵石', goal: 1e8, key: 'stoneTotal', reward: { stone: 5e6, stoneGain: 0.1 } },
    { id: 'a_equip1', name: '神兵在手', desc: '获得一件仙品及以上装备', goal: 1, key: 'goodEquip', reward: { stone: 20000 } },
    { id: 'a_enh1', name: '千锤百炼', desc: '将任意装备强化至 +10', goal: 10, key: 'enhance', reward: { stone: 50000, atk: 0.05 } },
    { id: 'a_sect1', name: '拜入宗门', desc: '加入一个宗门', goal: 1, key: 'sect', reward: { stone: 3000 } },
    { id: 'a_sect2', name: '位极人臣', desc: '晋升至长老之位', goal: 3, key: 'sectRank', reward: { stone: 500000, qi: 0.2 } },
    { id: 'a_pet1', name: '灵兽契约', desc: '获得第一只灵兽', goal: 1, key: 'pet', reward: { stone: 5000 } },
    { id: 'a_pet2', name: '兽王之友', desc: '将灵兽培养至化形期', goal: 3, key: 'petStage', reward: { stone: 200000, atk: 0.06 } },
    { id: 'a_event1', name: '机缘不断', desc: '经历 20 次奇遇', goal: 20, key: 'event', reward: { stone: 20000, luck: 3 } },
    { id: 'a_rebirth1', name: '轮回重生', desc: '完成第一次转生', goal: 1, key: 'rebirth', reward: { stone: 1e6, qi: 0.5 } },
    { id: 'a_farm1', name: '灵田丰收', desc: '收获 50 次灵田', goal: 50, key: 'harvest', reward: { stone: 10000 } },
    { id: 'a_skill1', name: '博闻强识', desc: '学会 5 种功法', goal: 5, key: 'skill', reward: { stone: 20000 } },
    { id: 'a_skill2', name: '功参造化', desc: '将任意功法修炼至 10 级', goal: 10, key: 'skillLv', reward: { stone: 100000, atk: 0.05 } },
    { id: 'a_area5', name: '踏遍山河', desc: '解锁第 6 片区域', goal: 5, key: 'area', reward: { stone: 50000 } },
    { id: 'a_area13', name: '登临九天', desc: '解锁第 13 片区域', goal: 12, key: 'area', reward: { stone: 5e7, qi: 0.25 } },
    { id: 'a_online', name: '一心向道', desc: '累计在线 1 小时', goal: 3600, key: 'online', reward: { stone: 5000 } },
    { id: 'a_die', name: '九死一生', desc: '战败 10 次', goal: 10, key: 'death', reward: { stone: 3000, hp: 0.05 } },
    { id: 'a_sw1', name: '横扫千军', desc: '扫荡 100 只妖兽', goal: 100, key: 'sweep', reward: { stone: 200000 } },
    { id: 'a_sw2', name: '所向披靡', desc: '扫荡 5000 只妖兽', goal: 5000, key: 'sweep', reward: { stone: 5e7, atk: 0.06 } },
    { id: 'a_wb1', name: '妖魔克星', desc: '参与斩杀世界妖魔', goal: 1, key: 'worldBoss', reward: { stone: 2e5 } },
    { id: 'a_wb2', name: '斩妖专业户', desc: '斩杀 10 只世界妖魔', goal: 10, key: 'worldBoss', reward: { stone: 5e7, stoneGain: 0.15 } },
    { id: 'a_dmg1', name: '力拔山河', desc: '累计造成 1 亿伤害', goal: 1e8, key: 'dmg', reward: { stone: 50000, atk: 0.03 } },
    { id: 'a_dmg2', name: '毁天灭地', desc: '累计造成 1e16 伤害', goal: 1e16, key: 'dmg', reward: { stone: 5e8, atk: 0.12 } },
    { id: 'a_streak', name: '连斩不绝', desc: '达成 30 连杀', goal: 30, key: 'killStreakMax', reward: { stone: 5e4, crit: 0.02 } },
    { id: 'a_refine', name: '千锤百炼·极', desc: '累计强化 500 次', goal: 500, key: 'refine', reward: { stone: 2e7 } },
    { id: 'a_quest', name: '道途坦荡', desc: '完成 10 个道途目标', goal: 10, key: 'quest', reward: { stone: 1.5e7, qi: 0.15 } },
    { id: 'a_petskill', name: '兽王觉醒', desc: '让灵兽领悟 3 个天赋技', goal: 3, key: 'petSkill', reward: { stone: 1e7, atk: 0.05 } },
    { id: 'a_gem', name: '灵玉满堂', desc: '镶嵌 9 颗灵玉', goal: 9, key: 'gem', reward: { stone: 8e6 } },
    { id: 'a_elem', name: '五行俱全', desc: '境界达到渡劫期', goal: 32, key: 'level', reward: { stone: 3e7, qi: 0.2 } },
    { id: 'a_talis', name: '符箓大师', desc: '使用 50 张符箓', goal: 50, key: 'talis', reward: { stone: 1e7 } },
    { id: 'a_event50', name: '机缘深厚', desc: '经历 50 次奇遇', goal: 50, key: 'event', reward: { stone: 3e7, luck: 5 } }
  ];

  /* =============== 商店（坊市） =============== */
  D.SHOP = [
    { item: 'grass1', price: 60, num: 5 }, { item: 'grass2', price: 180, num: 5 },
    { item: 'grass3', price: 480, num: 5 }, { item: 'grass4', price: 1200, num: 3 },
    { item: 'ore1', price: 90, num: 5 }, { item: 'ore2', price: 400, num: 3 },
    { item: 'ore3', price: 2200, num: 2 }, { item: 'ore4', price: 9000, num: 2 },
    { item: 'ore5', price: 50000, num: 1 }, { item: 'stone1', price: 60, num: 10 },
    { item: 'p_liao', price: 200, num: 5, q: 1 }, { item: 'p_huiling', price: 260, num: 5, q: 1 },
    { item: 'p_juqi', price: 400, num: 3, q: 1 }, { item: 'p_wudao', price: 3000, num: 1, q: 2 },
    { item: 'p_pojing', price: 5000, num: 1, q: 2 },
    { item: 'book1', price: 2000, num: 1 }, { item: 'tea', price: 4000, num: 1 },
    { item: 'key1', price: 6000, num: 1 },
    { item: 'talis_atk', price: 2200, num: 1, q: 0 }, { item: 'talis_def', price: 2200, num: 1, q: 0 },
    { item: 'talis_qi', price: 3600, num: 1, q: 0 }, { item: 'talis_crit', price: 4800, num: 1, q: 0 },
    // 灵玉：镶嵌系统的稳定来源。需求上限 = 8 部位 × 3 孔 = 24 颗，固定价不会导致经济失控
    { item: 'gem_atk', price: 8000, num: 1 }, { item: 'gem_hp', price: 8000, num: 1 },
    { item: 'gem_def', price: 8000, num: 1 }, { item: 'gem_crit', price: 20000, num: 1 }
  ];

  /* =============== 称号 =============== */
  D.TITLES = [
    { id: 't1', name: '初入仙途', need: { level: 0 }, mod: {} },
    { id: 't2', name: '筑基修士', need: { level: 4 }, mod: { qi: 0.05 } },
    { id: 't3', name: '金丹真人', need: { level: 8 }, mod: { qi: 0.1, atk: 0.05 } },
    { id: 't4', name: '元婴老怪', need: { level: 12 }, mod: { qi: 0.15, atk: 0.1 } },
    { id: 't5', name: '化神大能', need: { level: 16 }, mod: { qi: 0.2, atk: 0.15 } },
    { id: 't6', name: '炼虚尊者', need: { level: 20 }, mod: { qi: 0.3, atk: 0.2 } },
    { id: 't7', name: '合体道君', need: { level: 24 }, mod: { qi: 0.4, atk: 0.25 } },
    { id: 't8', name: '大乘老祖', need: { level: 28 }, mod: { qi: 0.5, atk: 0.3 } },
    { id: 't9', name: '渡劫仙尊', need: { level: 32 }, mod: { qi: 0.7, atk: 0.4 } },
    { id: 't10', name: '万古道祖', need: { level: 52 }, mod: { qi: 1.5, atk: 0.8 } }
  ];
})();
