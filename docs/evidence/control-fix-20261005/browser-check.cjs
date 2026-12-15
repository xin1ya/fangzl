const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
const base=process.env.VITE_URL||'http://127.0.0.1:5174';
(async()=>{
 const report={scope:'Short control regression, actual DOM keyboard/mouse and CDP touch events; controlled clock, not device performance',entries:[],mobile:[],errors:[],pass:false};
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const timer=setTimeout(()=>{report.failure='180s test time budget';fs.writeFileSync('browser-report.json',JSON.stringify(report,null,2));browser.close();},180000);
 async function setup(entry,mobile=false){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:640,height:420},hasTouch:mobile,isMobile:mobile});p.setDefaultTimeout(15000);p.on('pageerror',e=>report.errors.push(`${entry}: ${e}`));
  await p.clock.install({time:new Date('2026-10-05T00:00:00Z')});await p.clock.pauseAt(new Date('2026-10-05T00:00:00Z'));
  await p.goto(base+'/'+entry,{waitUntil:'networkidle'});await p.clock.runFor(64);return p;
 }
 async function state(p){return p.evaluate(()=>{const s=(window.__l01Debug||window.__qingyunDebug).getState();return {...s,position:s.position||s.player};});}
 function delta(before,after){return {x:after.position.x-before.position.x,z:after.position.z-before.position.z};}
 function dotRight(d,s){const f=s.viewDirection,n=Math.hypot(f.x,f.z);return (d.x*-f.z+d.z*f.x)/n;}
 function dotForward(d,s){const f=s.viewDirection,n=Math.hypot(f.x,f.z);return (d.x*f.x+d.z*f.z)/n;}
 async function drag(p,x,y,dx,dy){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:2});await p.mouse.up();await p.clock.runFor(32);}
 try{
  for(const entry of ['l01.html','index.html']){
   const p=await setup(entry),result={entry,keys:[]};
   assert.equal(await p.evaluate(()=>document.elementFromPoint(160,130).tagName),'CANVAS');result.hudPassesPointer=true;
   // Start inside the decorative HUD; drag must still reach the canvas.
   await drag(p,220,230,0,-180);const up=await state(p);assert.ok(up.viewDirection.y>.1,`${entry} cannot look up`);result.upPitch=up.pitch;result.upActualDirectionY=up.viewDirection.y;
   await drag(p,220,60,0,220);const down=await state(p);assert.ok(down.viewDirection.y<-.1,`${entry} cannot look down`);result.downActualDirectionY=down.viewDirection.y;
   for(const rotation of [0,1]){
    if(rotation){await drag(p,430,230,-190,0);await drag(p,430,230,-190,0);}
    for(const [key,axis,sign] of [['d','right',1],['a','right',-1],['ArrowRight','right',1],['ArrowLeft','right',-1],['w','forward',1],['s','forward',-1]]){
     const before=await state(p);await p.keyboard.down(key);await p.clock.runFor(48);await p.keyboard.up(key);const after=await state(p),d=delta(before,after),projection=(axis==='right'?dotRight:dotForward)(d,before);
     assert.ok(projection*sign>.03,`${entry} ${key} wrong ${projection}`);result.keys.push({key,yaw:before.yaw,projection});
    }
   }
   result.pass=true;report.entries.push(result);await p.close();console.log('desktop passed',entry);
  }
  for(const entry of ['l01.html','index.html']){
   const p=await setup(entry,true),cdp=await p.context().newCDPSession(p),box=await p.locator('#joystick').boundingBox();assert.ok(box);
   const result={entry,stick:[]},x=box.x+box.width/2,y=box.y+box.height/2;
   for(const sign of [1,-1]){
    const before=await state(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+sign*32,y,id:1}]});
    await p.clock.runFor(48);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const after=await state(p),projection=dotRight(delta(before,after),before);assert.ok(projection*sign>.02,`${entry} touch strafe ${projection}`);result.stick.push({sign,projection});
   }
   const before=await state(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:300,y:450,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:300,y:170,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.clock.runFor(32);
   const after=await state(p);assert.ok(after.viewDirection.y>0,`${entry} touch look up`);assert.ok(after.pitch>before.pitch);result.touchLookUpY=after.viewDirection.y;result.pass=true;report.mobile.push(result);await p.close();console.log('touch emulation passed',entry);
  }
  assert.equal(report.errors.length,0);report.pass=true;
 }catch(error){report.failure=String(error);process.exitCode=1;console.error(error);}
 finally{clearTimeout(timer);await browser.close();fs.writeFileSync('browser-report.json',JSON.stringify(report,null,2)+'\n');}
})();
