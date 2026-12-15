const {chromium}=require('playwright');const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{const report={scope:'headless production entry/link/fallback smoke; NOT device performance',errors:[],entries:[]};
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const page=await browser.newPage({viewport:{width:640,height:420}});page.on('pageerror',e=>report.errors.push(String(e)));
  for(const entry of ['l01.html','index.html']){
   const response=await page.goto('http://127.0.0.1:5175/'+entry,{waitUntil:'networkidle'});assert.equal(response.status(),200);
   assert.equal(await page.locator('canvas').count(),1);assert.equal(await page.evaluate(()=>typeof window.__l01Debug),'undefined');assert.equal(await page.evaluate(()=>typeof window.__qingyunDebug),'undefined');report.entries.push({entry,status:200,canvas:1,debugHooksAbsent:true});
  }
  await page.getByRole('link',{name:'进入 L0.1 新灰盒 →'}).click();await page.waitForURL('**/l01.html');assert.equal(await page.locator('canvas').count(),1);report.legacyLinkWorks=true;assert.equal(report.errors.length,0);
 }finally{await browser.close();}
 const fallback=await chromium.launch({headless:true,args:['--no-sandbox','--disable-webgl']});
 try{const p=await fallback.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto('http://127.0.0.1:5175/l01.html');assert.ok(await p.getByText('当前浏览器无法启动 WebGL，请使用支持 WebGL 2 的浏览器。').isVisible());assert.equal(await p.locator('canvas').count(),0);report.fallback={visible:true,canvas:0,expectedErrors:errors};}
 finally{await fallback.close();}
 report.pass=true;fs.writeFileSync('production-browser.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
