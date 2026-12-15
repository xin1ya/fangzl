/* 核验所有修复标记是否确实落盘（防止编辑器缓冲回写导致静默回滚） */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(R, 'js', f), 'utf8');

const checks = [
  ['ui.js', 'UI.act 读取 data-i 下标', /const idx = el\.getAttribute\('data-i'\)/],
  ['ui.js', 'area 用 idx', /case 'area':[\s\S]{0,80}U\.clamp\(\+idx/],
  ['ui.js', 'mob 用 idx', /case 'mob': \{[\s\S]{0,80}st\.area\.mob = U\.clamp\(\+idx/],
  ['ui.js', 'submittask 用 idx', /case 'submittask': W\.submitTask\(\+idx\)/],
  ['ui.js', 'sectbuy 用 idx', /case 'sectbuy': W\.sectBuy\(\+idx\)/],
  ['ui.js', 'sectwar 用 idx', /case 'sectwar': W\.sectWar\(\+idx\)/],
  ['ui.js', 'harvest 用 idx', /case 'harvest': W\.harvest\(\+idx\)/],
  ['ui.js', 'rival 用 idx', /case 'rival': W\.challengeRival\(\+idx\)/],
  ['ui.js', 'setpet 用 idx', /case 'setpet': W\.setActivePet\(\+idx\)/],
  ['ui.js', 'evchoose 用 idx', /case 'evchoose': W\.chooseEvent\(\+idx\)/],
  ['ui.js', 'buy 用 idx', /case 'buy': IT\.buy\(D\.SHOP\[\+idx\]\)/],
  ['ui.js', 'buy10 用 idx', /case 'buy10': IT\.buy\(D\.SHOP\[\+idx\], 10\)/],
  ['ui_panels.js', '宗门任务用实时进度', /const cur = W\.taskCur\(t\)/],
  ['ui_panels.js', '挂机估算用真实回合耗时', /const roundSec = B\.roundSec\(\)/],
  ['ui_panels.js', '秘境波数不再硬编码', /bt\.waves \|\| 10/],
  ['ui_panels.js', '音效开关可触发', /id="setSound" data-a="sound"/],
  ['ui.js', '一键清理需二次确认', /data-a="doselljunk"/],

  ['battle.js', 'spawn 保留连杀', /B\.spawn = function \(keepStreak\)/],
  ['battle.js', 'spawn 强制普通模式', /mode: 'normal', wave: 0/],
  ['battle.js', '刷怪保留连杀数', /streak: keepStreak \?/],
  ['battle.js', '加速开关生效', /f\.fastBattle \? 2 : 1/],
  ['battle.js', '自动服药只吃最低品疗伤丹', /findPillKey\('p_liao', true\)/],
  ['battle.js', '首领推进宗门任务', /taskProgress\('boss', e\.boss \? 1 : 0\)/],
  ['battle.js', '扫荡推进首领任务', /taskProgress\('boss', n\)/],
  ['battle.js', '秘境战败中断', /秘境挑战中断/],
  ['battle.js', '战败重置连杀', /bt\.streak = 0;[\s\S]{0,120}\/\/ 秘境中战败/],
  ['battle.js', '受伤不再清零连杀', /^(?![\s\S]*bt\.streak = 0;\s+\/\/ 受伤中断连杀)[\s\S]*$/],
  ['battle.js', '秘境日志用配置波数', /将连续迎战 \$\{d\.waves\} 波/],
  ['battle.js', '扫荡触发成就检查', /扫荡完成 ×\$\{n\}[\s\S]{0,120}checkAch/],

  ['core.js', '转生先记录旧境界', /const oldLevel = st\.hero\.level/],
  ['core.js', '修为加成不再重复计算', /^(?![\s\S]*mul\.exp \*= 1 \+ rb\.exp)[\s\S]*$/],
  ['ui.js', '写入历史最高战力', /st\.stats\.maxPower = s\.power/],

  ['items.js', '仓库淘汰逻辑抽出', /IT\.trimStorage = function/],
  ['items.js', '换下装备回仓库', /if \(cur\) st\.storage\.push\(cur\)/],
  ['items.js', '最佳装备按战力排序', /all\.sort\(\(a, b\) => IT\.equipPower\(b\) - IT\.equipPower\(a\)\)/],
  ['items.js', '自动服药只累积 35% 丹毒', /silent \? 0\.35 : 1/],
  ['items.js', '清理预览', /IT\.junkPreview = function/],

  ['world.js', '任务实时进度', /W\.taskCur = function/],
  ['world.js', '世界妖魔血量可击杀', /const max = Math\.floor\(maxPower \* 5\)/],
  ['world.js', '奇遇代价预校验', /let stoneCost = 0/],
  ['world.js', '奇遇材料不足即作废', /材料不足：' \+ D\.ITEMS\[c\[0\]\]\.name/],

  ['state.js', '开局满血满法力', /st\.hero\.hp = s0\.hpMax/],
  ['state.js', '旧档功法 id 迁移', /const idFix = \{ 'p_jin gang'/],
  ['state.js', '每日俸禄字段补全', /salary: 0/],

  ['data.js', '金刚不坏功 id 去空格', /id: 'p_jingang'/],
  ['data.js', '长生经 id 去空格', /id: 'p_changsheng'/],

  ['main.js', '打坐不顶掉更强 buff', /cur\.pct <= 0\.5/],
  ['main.js', '音效开关处理', /a === 'sound'/],

  ['data.js', '宗门晋升需求下调', /name: '宗主', need: 300000/],
  ['world.js', '宗门贡献随区域成长', /const cg = \(base\) => Math\.floor\(base \* \(1 \+ area \* 0\.6\)\)/],
  ['state.js', 'flags 默认值补全', /autoEquip: false, autoPlant: false, riskBreak: false, theme: ''/],
  ['ui_panels.js', '奇遇页失效事件防御', /if \(!ev\) \{ st\.event\.cur = null/],

  // —— 第二轮：历练停不下来 / 境界增长过快
  ['ui.js', 'keyed dirty 真正触发重绘', /if \(k !== 'battle'\) dirtyAll = true;/],
  ['ui.js', '重绘不再打断点击', /function pointerBusy\(\)/],
  ['ui.js', '指针按下期间跳过重绘', /if \(pointerBusy\(\)\) return;/],
  ['ui.js', '只给倒计时页留定时重绘（角色页 buff 倒计时也纳入）', /const TIMED_TABS = \['char', 'cultivate', 'home', 'event'\];/],
  ['ui.js', '重绘后保留滚动位置', /if \(keep\) p\.scrollTop = keep;/],
  ['battle.js', '换怪时立即重绘战斗界面', /dirty\('all', keepStreak \? 'kill' : undefined\)/],
  ['core.js', '功法加成改为组内加算', /const skAdd = \{ qi: 0, atk: 0, def: 0, hp: 0, mp: 0, spd: 0 \};/],
  ['core.js', '加算后一次性应用', /mul\.qi \*= 1 \+ skAdd\.qi;/],
  ['core.js', '功法等级系数设上限', /C\.SKILL_FACTOR_CAP = 2\.0;/],
  ['data.js', '境界曲线 200×1.72^lv', /200 \* Math\.pow\(1\.72, lv\)/],
  ['data.js', '聚气丹修为降档', /id: 'p_juqi'[\s\S]{0,120}pct: 0\.15/],
  ['data.js', '奇遇修为奖励降档', /res: \{ exp: 0\.3, log: '你一剑斩杀毒蛇/],
  ['world.js', '奇遇顶层 exp 生效', /if \(o\.exp\) \{/],
  ['world.js', '天骄榜修为降档', /\* 0\.12;   \/\/ 原为 0\.6/],
  ['world.js', '世界妖魔修为降档', /\* 0\.4\);      \/\/ 原为 1\.2/],
  ['data.js', '连杀成就奖励降档', /id: 'a_streak'[\s\S]{0,120}stone: 5e4/],
  ['data.js', '世界妖魔成就奖励降档', /id: 'a_wb1'[\s\S]{0,120}stone: 2e5/],
  ['ui.js', '指针保护窗口放宽到 4 秒', /pointerAt\) < 4000/],

  // —— 第四轮：区域/目标选择不误开战
  ['ui.js', '点区域不再强制重置目标', /if \(ni !== st\.area\.idx\) \{ st\.area\.idx = ni; st\.area\.mob = 0; \}/],
  ['ui.js', '区域点击不误开战', /case 'area': \{[\s\S]{0,220}if \(st\.area\.autoFight\) B\.start/],
  ['ui.js', '妖兽点击不误开战', /case 'mob': \{[\s\S]{0,200}if \(st\.area\.autoFight\) B\.start/],
  ['ui.js', '首领点击不误开战', /case 'boss': \{[\s\S]{0,120}if \(st\.area\.autoFight\) B\.start/],
  ['ui_panels.js', '停止状态提示已选中目标', /已选中：<b>\$\{A\.name\}<\/b>/],
  // —— 第五轮：灵玉（镶嵌）来源补全
  ['data.js', '坊市上架 4 种灵玉', /\{ item: 'gem_atk', price: 8000, num: 1 \}/],
  ['world.js', '宗门兑换上架灵玉', /\{ item: 'gem_crit', cost: 1500, num: 1 \}/],
  ['battle.js', '首领掉落灵玉', /if \(e\.boss && U\.chance\(\(0\.12 \+ st\.area\.idx \* 0\.01\) \* luck\)\)/],
  ['items.js', '分解神品额外产出灵玉', /if \(it\.q >= 5\) IT\.add\(U\.pick\(\['gem_atk'/],

  // —— 第六轮：布局改造（侧栏移除→角色页 / 日志栏折叠 / 素材放大）
  ['ui.js', '角色页签位于 TABS 首位', /\{ id: 'char', name: '角色', bg: 'bg_main\.png' \},/],
  ['ui.js', '侧栏渲染调用已移除', /^(?![\s\S]*UI\.renderSide)[\s\S]*$/],
  ['ui_panels.js', '角色页渲染函数落盘', /UI\.render_char = function/],
  ['ui_panels.js', '历练页区域横幅', /banner\(A\.img, A\.name\)/],
  ['ui_panels.js', '战场 buff 图标条', /class="battle-buffs"/],
  ['ui.js', '日志折叠动作', /case 'logfold': \{/],
  ['ui.js', '折叠状态同步函数', /UI\.applyLogFold = function/],
  ['main.js', '进游戏恢复日志折叠态', /UI\.applyLogFold\(\);/],
  ['state.js', 'logFold 默认值补全', /logFold: false/],
  ['util.js', '折叠态头部显示最新日志', /#logLast/],
];

let bad = 0;
for (const [f, name, re] of checks) {
  const s = read(f);
  const hit = re.test(s);
  if (!hit) { bad++; console.log('  \u2717 ' + f + ' :: ' + name); }
}
console.log(bad === 0 ? `\n全部 ${checks.length} 项修复标记均已落盘 \u2713` : `\n有 ${bad} 项未落盘`);
process.exit(bad ? 1 : 0);
