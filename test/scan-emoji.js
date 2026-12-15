/* ============================================================
 *  scan-emoji.js : emoji 审计工具（只读，不修改任何文件）
 *  用法：node test/scan-emoji.js
 *  退出码：0 = 干净；1 = 仍有 emoji 残留（可接进 CI / 提交前检查）
 * ============================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TARGETS = ['index.html', 'css/style.css',
  ...fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f),
  ...fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.js') && f !== 'scan-emoji.js').map((f) => 'test/' + f)];

/* 禁用清单：彩色 emoji + 变体选择符 + emoji 箭头 + 几何图形
   放过 ↑ ← → ↓ ✓ ✗ 等排版符号（注释、日志、测试输出里在用） */
const RE = new RegExp(
  '[\\u{1F000}-\\u{1FAFF}\\u{1F1E6}-\\u{1F1FF}' +   // 图形 emoji 与国旗
  '\\u{2600}-\\u{27BF}' +                            // 杂项符号（☯⚔⚡⚠✦✓✔✴❄❤➕❓）
  '\\u{2B00}-\\u{2BFF}\\u{23E9}-\\u{23FA}' +         // 补充箭头 / 媒体控制（⏱）
  '\\u{2194}-\\u{21FF}\\u{25A0}-\\u{25FF}' +         // emoji 箭头 / 几何图形（○）
  '\\u{FE0F}\\u{200D}]', 'u');
/* 白名单：这些排版符号允许保留（如要一并禁掉，删掉即可） */
const ALLOW = /[\u2190-\u2193\u2713\u2714\u25CB\u2726\u2795\u2717]/u;

const hits = [];
let total = 0;
const byFile = {};

for (const rel of TARGETS) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  txt.split(/\r?\n/).forEach((line, i) => {
    const chars = [...line];
    for (let k = 0; k < chars.length; k++) {
      const c = chars[k];
      if (c === '\uFE0F' || c === '\u200D') continue;
      if (!RE.test(c)) continue;
      if (ALLOW.test(c) && !(chars[k + 1] === '\uFE0F')) continue;
      let glyph = c;
      if (chars[k + 1] === '\uFE0F') glyph += '\uFE0F';
      hits.push({ file: rel, line: i + 1, glyph: glyph, code: 'U+' + c.codePointAt(0).toString(16).toUpperCase() });
      total++;
      byFile[rel] = (byFile[rel] || 0) + 1;
    }
  });
}

// favicon 的 data-URI 里可能藏着 URL 编码的 emoji
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const uriHit = /%EF%B8%8F/i.test(html);

if (!hits.length && !uriHit) {
  console.log('\u2713 emoji 审计通过：源码中已无 emoji 残留');
  process.exit(0);
}
console.log('\u2717 发现 emoji 残留 ' + total + ' 处：\n');
const grouped = {};
hits.forEach((h) => { (grouped[h.glyph] = grouped[h.glyph] || []).push(h); });
Object.keys(grouped).forEach((g) => {
  const list = grouped[g];
  console.log('  ' + g + '  ' + list[0].code + '  ×' + list.length + '  ' +
    list.slice(0, 5).map((h) => h.file + ':' + h.line).join(', ') + (list.length > 5 ? ' …' : ''));
});
if (uriHit) console.log('  [index.html] favicon 的 data-URI 仍在使用 emoji（%EF%B8%8F）');
console.log('\n按文件：' + JSON.stringify(byFile));
process.exit(1);
