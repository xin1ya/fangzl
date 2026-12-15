const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const result={environment:'Arena isolated Linux / headless Chromium / SwiftShader; NOT user device acceptance',checks:[],errors:[],warnings:[]};
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 result.browserVersion=browser.version();
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',error=>result.errors.push(String(error)));
 page.on('console',message=>{if(['error','warning'].includes(message.type()))result.warnings.push(message.text());});
 try {
  await page.goto('http://127.0.0.1:5174/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__qingyunDebug?.getState().frameMetrics!==null,{},{timeout:30000});
  assert.equal(await page.locator('canvas').count(),1);
  const before=await page.evaluate(()=>window.__qingyunDebug.getState());
  result.initial=before;result.checks.push('WebGL scene starts and exposes a real raw-frame report');
  await page.keyboard.down('w');
  await page.waitForFunction(z=>window.__qingyunDebug.getState().player.z>z+3,before.player.z,{timeout:20000});
  await page.keyboard.up('w');
  result.afterKeyboard=await page.evaluate(()=>window.__qingyunDebug.getState());
  result.checks.push('W key moves player >3m on old spawn lane (not complete harvest route)');
  await page.mouse.move(680,300);await page.mouse.down();await page.mouse.move(800,300,{steps:12});await page.mouse.up();
  await page.waitForTimeout(500);
  result.afterCameraDrag=await page.evaluate(()=>window.__qingyunDebug.getState());
  assert.ok(Object.values(result.afterCameraDrag.camera).every(Number.isFinite));
  result.checks.push('Pointer camera drag yields finite camera coordinates');
  await page.screenshot({path:'../desktop-smoke.png'});
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(500);
  assert.ok(await page.locator('#joystick').isVisible());assert.ok(await page.locator('#interact').isVisible());
  await page.screenshot({path:'../narrow-smoke.png'});
  result.checks.push('390x844 viewport shows joystick and interaction controls (not physical touch acceptance)');
  assert.equal(result.errors.length,0);
  result.pass=true;
 } catch(error){result.pass=false;result.failure=String(error);process.exitCode=1;}
 finally {await browser.close();}
 const fallback=await chromium.launch({headless:true,args:['--no-sandbox','--disable-webgl']});
 try {
  const page=await fallback.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:5174/',{waitUntil:'networkidle'});
  const visible=await page.getByText('当前浏览器无法启动 WebGL。',{exact:false}).isVisible();
  const canvas=await page.locator('canvas').count();
  result.webglFallback={visible,canvas,expectedErrors:errors};
  assert.ok(visible);assert.equal(canvas,0);
  result.checks.push('WebGL-disabled branch shows readable fallback and no canvas; renderer creation error is expected');
 }catch(error){result.pass=false;result.fallbackFailure=String(error);process.exitCode=1;}
 finally{await fallback.close();}
 fs.writeFileSync('../browser-smoke.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
})();
