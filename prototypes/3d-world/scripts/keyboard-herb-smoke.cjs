const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Headless Chrome E2E for one real keyboard-driven harvest/return route.
// Requires the Vite dev server and the development-only read-only state probe.
const viteUrl = process.env.VITE_URL || 'http://127.0.0.1:5177/';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const targetId = process.argv[2] || 'herb-2';
const targets = {
  'herb-1': [-14, 28], 'herb-2': [16, 39], 'herb-3': [27, 23],
  'herb-4': [-25, 49], 'herb-5': [7, 55], 'herb-6': [-36, 17],
};
if (!targets[targetId]) throw new Error(`Unknown herb id: ${targetId}`);

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qingyun-herb-e2e-'));
const port = 9338;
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
  let runtimeExceptions = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') runtimeExceptions++;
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
  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Runtime evaluation failed');
    return response.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(1000);

  const [tx, tz] = targets[targetId];
  const planExpr = `(function(){
    const debug=window.__qingyunDebug;
    if(!debug) return {error:'dev debug probe missing'};
    function route(sx,sz,tx,tz,radius){
      const dirs=[[1,0],[-1,0],[0,1],[0,-1]], key=(x,z)=>x+','+z;
      const queue=[[sx,sz]], parent=new Map([[key(sx,sz),null]]); let end=null;
      for(let h=0;h<queue.length;h++){
        const [x,z]=queue[h];
        if(Math.hypot(x-tx,z-tz)<=radius){end=[x,z];break;}
        for(const [dx,dz] of dirs){const nx=x+dx,nz=z+dz,k=key(nx,nz);
          if(nx< -80||nx>80||nz< -90||nz>79||parent.has(k)||debug.isBlocked(nx,nz))continue;
          parent.set(k,key(x,z));queue.push([nx,nz]);
        }
      }
      if(!end)return null;
      const cells=[];let k=key(end[0],end[1]);
      while(k){const [x,z]=k.split(',').map(Number);cells.push([x,z]);k=parent.get(k);} cells.reverse();
      const turns=[];let last=null;
      for(let i=1;i<cells.length;i++){const d=[cells[i][0]-cells[i-1][0],cells[i][1]-cells[i-1][1]];
        if(last&&(d[0]!==last[0]||d[1]!==last[1]))turns.push(cells[i-1]);last=d;}
      if(cells.length>1)turns.push(cells[cells.length-1]);
      return {cells,turns};
    }
    const out=route(0,-56,${tx},${tz},5.0);
    return out?{cells:out.cells.length-1,turns:out.turns,end:out.cells[out.cells.length-1]}:{error:'no outbound path'};
  })()`;
  const outbound = await evaluate(planExpr);
  if (!outbound || outbound.error) throw new Error(JSON.stringify(outbound));

  const dispatchKey = async (type, code) => {
    const definitions = {
      KeyW: { key: 'w', windowsVirtualKeyCode: 87 }, KeyA: { key: 'a', windowsVirtualKeyCode: 65 },
      KeyS: { key: 's', windowsVirtualKeyCode: 83 }, KeyD: { key: 'd', windowsVirtualKeyCode: 68 },
      ShiftLeft: { key: 'Shift', windowsVirtualKeyCode: 16 }, KeyE: { key: 'e', windowsVirtualKeyCode: 69 },
    };
    const key = definitions[code];
    await send('Input.dispatchKeyEvent', { type, code, key: key.key, windowsVirtualKeyCode: key.windowsVirtualKeyCode });
  };
  const readState = () => evaluate('window.__qingyunDebug.getState()');
  const movementCode = (delta, positive) => delta > 0 ? positive : positive === 'KeyD' ? 'KeyA' : 'KeyS';
  async function moveTo(x, z) {
    for (let tick = 0; tick < 220; tick++) {
      const state = await readState();
      const dx = x - state.player.x, dz = z - state.player.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 0.42) return;
      const keys = [];
      if (Math.abs(dx) > 0.22) keys.push(dx > 0 ? 'KeyD' : 'KeyA');
      if (Math.abs(dz) > 0.22) keys.push(dz > 0 ? 'KeyW' : 'KeyS');
      await Promise.all(keys.map((code) => dispatchKey('keyDown', code)));
      await sleep(Math.max(35, Math.min(130, (distance / 7.2) * 1000)));
      await Promise.all(keys.map((code) => dispatchKey('keyUp', code)));
    }
    throw new Error(`Movement timed out at waypoint (${x},${z}); state=${JSON.stringify(await readState())}`);
  }

  await dispatchKey('keyDown', 'ShiftLeft');
  for (const [x, z] of outbound.turns) await moveTo(x, z);
  await dispatchKey('keyUp', 'ShiftLeft');
  await dispatchKey('keyDown', 'KeyE'); await sleep(80); await dispatchKey('keyUp', 'KeyE');
  await sleep(100);
  let collected = await readState();
  const chosen = collected.herbs.find((herb) => herb.id === targetId);
  if (!chosen || !chosen.harvested || collected.herbsTotal !== 1 || collected.herbsThisTrip !== 1) {
    throw new Error(`Harvest did not select ${targetId}: ${JSON.stringify(collected)}`);
  }
  const returnExpr = `(function(){
    const debug=window.__qingyunDebug, state=debug.getState();
    const sx=Math.round(state.player.x),sz=Math.round(state.player.z),tx=0,tz=-56;
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,z)=>x+','+z,queue=[[sx,sz]],parent=new Map([[key(sx,sz),null]]);let end=null;
    for(let h=0;h<queue.length;h++){const [x,z]=queue[h];if(Math.hypot(x-tx,z-tz)<=2.5){end=[x,z];break;}
      for(const [dx,dz] of dirs){const nx=x+dx,nz=z+dz,k=key(nx,nz);if(nx< -80||nx>80||nz< -90||nz>79||parent.has(k)||debug.isBlocked(nx,nz))continue;parent.set(k,key(x,z));queue.push([nx,nz]);}}
    if(!end)return {error:'no return path'};const cells=[];let k=key(end[0],end[1]);while(k){const [x,z]=k.split(',').map(Number);cells.push([x,z]);k=parent.get(k);}cells.reverse();
    const turns=[];let last=null;for(let i=1;i<cells.length;i++){const d=[cells[i][0]-cells[i-1][0],cells[i][1]-cells[i-1][1]];if(last&&(d[0]!==last[0]||d[1]!==last[1]))turns.push(cells[i-1]);last=d;}if(cells.length>1)turns.push(cells[cells.length-1]);
    return {cells:cells.length-1,turns};
  })()`;
  const back = await evaluate(returnExpr);
  if (!back || back.error) throw new Error(JSON.stringify(back));
  await dispatchKey('keyDown', 'ShiftLeft');
  for (const [x, z] of back.turns) await moveTo(x, z);
  await dispatchKey('keyUp', 'ShiftLeft');
  await sleep(120);
  const finalState = await readState();
  const output = {
    target: targetId, outboundGridCells: outbound.cells, outboundWaypoints: outbound.turns.length,
    harvestedAt: { x: +collected.player.x.toFixed(2), z: +collected.player.z.toFixed(2) },
    collected: { total: collected.herbsTotal, thisTrip: collected.herbsThisTrip, targetHidden: chosen.harvested },
    plannedReturnGridCells: back.cells,
    returnedAt: { x: +finalState.player.x.toFixed(2), z: +finalState.player.z.toFixed(2) },
    hud: finalState.journey, runtimeExceptions,
  };
  console.log(JSON.stringify(output, null, 2));
  if (!finalState.journey.includes('已归宗') || !finalState.journey.includes('带回 1 株') || runtimeExceptions !== 0) process.exitCode = 2;
  await send('Browser.close').catch(() => {});
  ws.close();
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => {
  chrome.kill();
  if (process.platform === 'win32' && chrome.pid) spawnSync('taskkill.exe', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await new Promise((resolve) => {
    if (chrome.exitCode !== null) return resolve();
    const timer = setTimeout(resolve, 5000);
    chrome.once('exit', () => { clearTimeout(timer); resolve(); });
  });
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 500 }); }
  catch (error) { console.warn(`Temporary Chrome profile cleanup deferred: ${error.code}`); }
});
