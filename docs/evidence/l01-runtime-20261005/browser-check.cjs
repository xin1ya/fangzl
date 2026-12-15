const {chromium}=require('playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
const url=process.env.VITE_URL||'http://127.0.0.1:5174/l01.html';
(async()=>{
 const report={environment:'Arena / headless Chromium / SwiftShader; NOT real-device acceptance',routeClock:'Playwright controlled clock; real DOM keyboard/pointer events drive unchanged RAF simulation; no teleport or mutable game debug hooks; NOT wall-clock timings/FPS',errors:[],warnings:[],routes:[]};
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browserVersion=browser.version();
 try{
  const page=await browser.newPage({viewport:{width:960,height:600}});
  page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(['error','warning'].includes(m.type()))report.warnings.push(m.text());});
  await page.goto(url,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__l01Debug?.getState().frames>5);
  report.realClockStartup=await page.evaluate(()=>window.__l01Debug.getState());assert.equal(await page.locator('canvas').count(),1);
  await page.screenshot({path:'startup.png'});
  await page.setViewportSize({width:390,height:844});assert.ok(await page.locator('#joystick').isVisible());assert.ok(await page.locator('#interact').isVisible());await page.screenshot({path:'narrow.png'});report.narrowControlsVisible=true;await page.close();
  const routePage=await browser.newPage({viewport:{width:960,height:600}});
  routePage.on('pageerror',e=>report.errors.push(String(e)));routePage.on('console',m=>{if(['error','warning'].includes(m.type()))report.warnings.push(m.text());});
  await routePage.clock.install({time:new Date('2026-10-05T00:00:00Z')});await routePage.clock.pauseAt(new Date('2026-10-05T00:00:00Z'));
  await routePage.goto(url,{waitUntil:'networkidle'});await routePage.clock.runFor(100);
  const state=()=>routePage.evaluate(()=>window.__l01Debug.getState());
  async function face(angle){
   let current=(await state()).yaw,delta=Math.atan2(Math.sin(angle-current),Math.cos(angle-current));
   while(Math.abs(delta)>.000001){const step=Math.sign(delta)*Math.min(Math.abs(delta),.9);await routePage.mouse.move(480,410);await routePage.mouse.down();await routePage.mouse.move(480-step/.004,410);await routePage.mouse.up();delta-=step;}
  }
  async function go(target){
   for(let attempt=0;attempt<5;attempt++){
    const s=await state(),dx=target.x-s.position.x,dz=target.z-s.position.z,d=Math.hypot(dx,dz);if(d<.17)return;
    await face(Math.atan2(dx,dz));await routePage.keyboard.down('Shift');await routePage.keyboard.down('w');
    await routePage.clock.runFor(Math.max(16,Math.floor((d-.06)/7.2*1000)));
    await routePage.keyboard.up('w');await routePage.keyboard.up('Shift');
    const after=await state();assert.ok(Math.hypot(after.position.x-s.position.x,after.position.z-s.position.z)>.01,`stuck ${target.id}: ${JSON.stringify(after.position)}`);
   }
   throw Error(`Could not reach ${target.id}: ${JSON.stringify((await state()).position)}`);
  }
  for(const id of ['H01','H02','H03']){
   const before=await state(),nodes=await routePage.evaluate(id=>window.__l01Debug.routeTo(id),id),checkpoints=[];
   for(const n of nodes){await go(n);checkpoints.push({node:n.id,...(await state()).position});}
   await routePage.keyboard.press('e');let picked=await state();assert.equal(picked.total,before.total+1);assert.equal(picked.carried,1);
   await routePage.keyboard.press('e');assert.equal((await state()).total,picked.total);

   for(const n of [...nodes].reverse())await go(n);
   const after=await state();assert.equal(after.returned,before.returned+1);assert.equal(after.carried,0);assert.equal(after.away,false);
   assert.equal(after.cameraFailures,0);assert.equal(after.groundFailures,0);assert.equal(after.herbs.find(h=>h.id===id).harvested,false);
   report.routes.push({id,pass:true,distance:after.distance-before.distance,simulationSeconds:after.elapsed-before.elapsed,checkpoints,returned:after.returned,cameraFailures:after.cameraFailures,groundFailures:after.groundFailures});
   fs.writeFileSync('route-progress.json',JSON.stringify(report,null,2));console.log('completed',id,after.distance-before.distance);
  }
  const upper=await routePage.evaluate(()=>window.__l01Debug.routeTo('N17'));
  for(const n of upper)await go(n);report.upperHall=await state();assert.ok(Math.abs(report.upperHall.position.y-54.08)<.1);
  for(const n of [...upper].reverse())await go(n);
  report.final=await state();assert.equal(report.final.cameraFailures,0);assert.equal(report.final.groundFailures,0);assert.equal(report.final.away,false);assert.equal(report.errors.length,0);
  report.pass=true;
 }catch(error){report.pass=false;report.failure=String(error);process.exitCode=1;console.error(error);}
 finally{await browser.close();fs.writeFileSync('browser-report.json',JSON.stringify(report,null,2)+'\n');}
})();
