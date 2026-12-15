const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Static reachability check only. It queries the DEV collision hook; it does
// not simulate keyboard movement or replace the herb-1 browser E2E.
const viteUrl = process.env.VITE_URL || 'http://127.0.0.1:5177/';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9337;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qingyun-m3-paths-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader',
  '--use-gl=angle', '--use-angle=swiftshader',
  `--remote-debugging-port=${port}`, '--remote-allow-origins=*',
  `--user-data-dir=${profile}`, viteUrl,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

async function main() {
  let target;
  for (let i = 0; i < 100; i++) {
    try {
      const pages = await json(`http://127.0.0.1:${port}/json/list`);
      target = pages.find((page) => page.type === 'page' && page.url.includes(new URL(viteUrl).host));
      if (target) break;
    } catch {}
    await sleep(100);
  }
  if (!target) throw new Error(`Chrome CDP page did not start for ${viteUrl}`);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(1200);
  const expression = `(() => {
    const debug = window.__qingyunDebug;
    if (!debug) return { error: 'debug hook missing' };
    const targets = [
      ['herb-1', -14, 28], ['herb-2', 16, 39], ['herb-3', 27, 23],
      ['herb-4', -25, 49], ['herb-5', 7, 55], ['herb-6', -36, 17],
    ];
    const bounds = { minX: -80, maxX: 80, minZ: -90, maxZ: 79 };
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    function findPath(sx, sz, tx, tz, radius) {
      const key = (x,z) => x + ',' + z;
      const nodes = [[sx,sz]];
      const parents = new Map([[key(sx,sz), null]]);
      let end = null;
      for (let head=0; head<nodes.length; head++) {
        const [x,z] = nodes[head];
        if (Math.hypot(x-tx,z-tz) <= radius) { end=[x,z]; break; }
        for (const [dx,dz] of dirs) {
          const nx=x+dx, nz=z+dz, k=key(nx,nz);
          if (nx<bounds.minX || nx>bounds.maxX || nz<bounds.minZ || nz>bounds.maxZ || parents.has(k) || debug.isBlocked(nx,nz)) continue;
          parents.set(k,key(x,z)); nodes.push([nx,nz]);
        }
      }
      if (!end) return null;
      const path=[]; let k=key(...end);
      while (k) { const [x,z]=k.split(',').map(Number); path.push([x,z]); k=parents.get(k); }
      path.reverse();
      const turns=[]; let last=null;
      for (let i=1;i<path.length;i++) {
        const d=[path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]];
        if (last && (d[0]!==last[0] || d[1]!==last[1])) turns.push(path[i-1]);
        last=d;
      }
      if (path.length>1) turns.push(path[path.length-1]);
      return { path, turns };
    }
    return targets.map(([id,x,z]) => {
      const out=findPath(0,-56,x,z,5.0);
      if (!out) return { id, reachable:false };
      const end=out.path[out.path.length-1];
      const back=findPath(end[0],end[1],0,-56,3.0);
      return {
        id, reachable:true, interactionDistance:+Math.hypot(end[0]-x,end[1]-z).toFixed(2),
        outboundCells:out.path.length-1, outboundWaypoints:out.turns.length,
        returnCells:back?back.path.length-1:null, returnWaypoints:back?back.turns.length:null,
        crossesBridge:out.path.some(([px,pz])=>debug.isOnBridge(px,pz)),
        avoidsBlockedCells:out.path.every(([px,pz])=>!debug.isBlocked(px,pz)) && (!back || back.path.every(([px,pz])=>!debug.isBlocked(px,pz))),
      };
    });
  })()`;
  const evaluated = await send('Runtime.evaluate', { expression, returnByValue: true });
  const results = evaluated.result?.value;
  if (!results || results.error) throw new Error(JSON.stringify(results));
  console.log(JSON.stringify(results, null, 2));
  if (results.some((route) => !route.reachable || !route.returnCells || !route.crossesBridge || !route.avoidsBlockedCells)) process.exitCode = 2;
  ws.close();
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => {
  chrome.kill();
  if (process.platform === 'win32' && chrome.pid) {
    spawnSync('taskkill.exe', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  await new Promise((resolve) => {
    if (chrome.exitCode !== null) return resolve();
    const timer = setTimeout(resolve, 5000);
    chrome.once('exit', () => { clearTimeout(timer); resolve(); });
  });
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 500 }); }
  catch (error) { console.warn(`Temporary Chrome profile cleanup deferred: ${error.code}`); }
});
