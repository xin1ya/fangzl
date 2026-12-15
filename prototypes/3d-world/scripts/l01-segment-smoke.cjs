// External QA dependency: Playwright 1.63.x + Chromium (not a game dependency).
// NODE_PATH may point at a separately installed QA tool directory.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const target=process.argv[2]||'upper';
const targets=target==='all'?['N17','H01','H02','H03']:target==='upper'?['N17']:[target];
if(targets.some(t=>!['N17','H01','H02','H03'].includes(t)))throw new Error('Use upper, H01, H02, H03 or all');
const base=process.env.VITE_URL||'http://127.0.0.1:5174/l01.html';
const folder=path.resolve(process.env.TEST_OUTPUT||'artifacts/l01-smoke');fs.mkdirSync(folder,{recursive:true});
const report={status:'RUNNING',targets,environment:'Headless Chromium / SwiftShader, not physical-device acceptance',clock:'50ms synthetic RAF through browser setTimeout + Playwright clock. Actual game frame and WebGL render execute every step. No game-state mutations/teleport. Not FPS or wall-clock performance.',viewport:{width:480,height:320},checkpoints:[],routes:[],errors:[],warnings:[]};
const save=()=>fs.writeFileSync(path.join(folder,'result.json'),JSON.stringify(report,null,2)+'\n');
const log=(...args)=>console.log(...args);
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 report.browserVersion=browser.version();save();let currentSegment='startup';
 const timeout=setTimeout(()=>{report.status='TIME_BUDGET_STOP';report.failure=`10 minute budget at ${currentSegment}`;save();browser.close();},600000);
 try{
  const page=await browser.newPage({viewport:report.viewport,deviceScaleFactor:1});page.setDefaultTimeout(12000);
  page.on('pageerror',e=>{report.errors.push(String(e));save();});page.on('console',m=>{if(['error','warning'].includes(m.type()))report.warnings.push(m.text());});
  await page.clock.install({time:new Date('2026-10-05T00:00:00Z')});await page.clock.pauseAt(new Date('2026-10-05T00:00:00Z'));
  await page.addInitScript(()=>{
   // Test scheduler only; app source, input handlers, movement and renderer unchanged.
   window.requestAnimationFrame=callback=>setTimeout(()=>callback(performance.now()),50);
   window.cancelAnimationFrame=id=>clearTimeout(id);
  });
  await page.goto(base,{waitUntil:'networkidle'});await page.clock.runFor(100);
  const state=()=>page.evaluate(()=>window.__l01Debug.getState());
  async function check(){const s=await state();assert.equal(s.cameraFailures,0);assert.equal(s.groundFailures,0);assert.ok(Object.values(s.position).every(Number.isFinite));assert.ok(await page.evaluate(p=>window.__l01Debug.canStand(p.x,p.z),s.position));assert.equal(report.errors.length,0);return s;}
  async function face(yaw){
   let diff=Math.atan2(Math.sin(yaw-(await state()).yaw),Math.cos(yaw-(await state()).yaw));
   while(Math.abs(diff)>1e-6){const step=Math.sign(diff)*Math.min(.65,Math.abs(diff));await page.mouse.move(245,160);await page.mouse.down();await page.mouse.move(245-step/.004,160);await page.mouse.up();diff-=step;}
   await page.clock.runFor(50);
  }
  async function go(n,label){
   currentSegment=label;const start=await check(),started=Date.now();let attempts=0;
   while(true){
    const s=await state(),dx=n.x-s.position.x,dz=n.z-s.position.z,d=Math.hypot(dx,dz);
    if(d<.2)break;
    assert.ok(++attempts<=14,`${label} approach budget`);assert.ok(Date.now()-started<90000,`${label} 90s segment budget`);
    await face(Math.atan2(dx,dz));
    // Walk the long middle at sprint speed; approach with normal speed so a 50ms
    // input step cannot overshoot the waypoint tolerance and oscillate forever.
    const sprint=d>1,speed=sprint?7.2:4.4;
    if(sprint)await page.keyboard.down('Shift');await page.keyboard.down('w');
    const ms=Math.max(50,Math.floor(Math.min(2,(d-.09)/speed)*1000/50)*50);
    await page.clock.runFor(ms);await page.keyboard.up('w');await page.keyboard.up('Shift');
    const after=await check();assert.ok(Math.hypot(after.position.x-s.position.x,after.position.z-s.position.z)>.005,`${label}: stuck at ${JSON.stringify(after.position)}`);
   }
   const end=await check();report.checkpoints.push({label,node:n.id,position:end.position,yaw:end.yaw,pitch:end.pitch,camera:end.camera,frames:end.frames,distance:end.distance,simulationSeconds:end.elapsed,wallMs:Date.now()-started});save();log('PASS',label,n.id);
   return end;
  }
  async function boundaryAttempt(n){
   // Facing the hall: input must stop at the closed forecourt/path boundary.
   if(!['N12','N17'].includes(n.id))return;
   const before=await check();await face(Math.PI);await page.keyboard.down('w');await page.clock.runFor(1000);await page.keyboard.up('w');const atWall=await check();
   await page.keyboard.down('w');await page.clock.runFor(500);await page.keyboard.up('w');const held=await check();
   assert.ok(Math.hypot(held.position.x-atWall.position.x,held.position.z-atWall.position.z)<.015,`${n.id} closed forecourt did not stop player`);
   report.checkpoints.push({label:`boundary-${n.id}`,position:held.position,stopped:true});save();await go(n,`recover-${n.id}`);
  }
  async function inspect(){
   // Look up/down and turn while stopped; actual camera counters are checked.
   const start=await state();await page.mouse.move(245,250);await page.mouse.down();await page.mouse.move(245,50);await page.mouse.up();await page.clock.runFor(100);
   const up=await check();assert.ok(up.viewDirection.y>0);
   await page.mouse.move(245,50);await page.mouse.down();await page.mouse.move(245,250);await page.mouse.up();await page.clock.runFor(100);
   await face(start.yaw+Math.PI/2);await check();await face(start.yaw);await check();
  }
  for(const id of targets){
   const before=await check(),nodes=await page.evaluate(id=>window.__l01Debug.routeTo(id),id);
   for(const n of nodes){await go(n,`${id}-out-${n.id}`);if(id==='N17')await boundaryAttempt(n);}
   await inspect();
   if(id==='N17'){const s=await check();assert.ok(Math.abs(s.position.y-54.08)<.1);assert.equal(s.total,before.total);}
   else{await page.keyboard.press('e');assert.equal((await state()).total,before.total+1);await page.keyboard.press('e');assert.equal((await state()).total,before.total+1);}
   for(const n of [...nodes].reverse())await go(n,`${id}-back-${n.id}`);
   const after=await check();assert.equal(after.away,false);assert.equal(after.carried,0);
   if(id!=='N17')assert.equal(after.returned,before.returned+1);
   report.routes.push({id,pass:true,start:before.position,end:after.position,distance:after.distance-before.distance,simulationSeconds:after.elapsed-before.elapsed,frames:after.frames-before.frames,returned:after.returned,cameraFailures:after.cameraFailures,groundFailures:after.groundFailures});save();log('ROUTE COMPLETE',id);
  }
  report.status='PASS';report.final=await check();save();
 }catch(error){report.status='FAIL';report.failure=String(error);save();log('FAIL',String(error));process.exitCode=1;}
 finally{clearTimeout(timeout);await browser.close();save();}
})();
