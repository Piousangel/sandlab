// 카드 #177 오너 플레이 패킷 캡처. main 빌드(out/)를 localhost:8811로 서빙한 뒤
// NODE_PATH=$(npm root -g) node owner-caps.cjs <out> <커밋7자리> → <커밋>-<폭>-{select,hud,result}.jpg (390@2x 모바일 에뮬·1440@2x)
const { chromium } = require('playwright');
const [,, out, H] = process.argv; const B='http://localhost:8811';
(async()=>{ const b = await chromium.launch(); const errs=[];
for (const [vw,vh,mob] of [[390,844,true],[1440,900,false]]) {
  let ctx = await b.newContext({ viewport:{width:vw,height:vh}, deviceScaleFactor:2, isMobile:mob, hasTouch:mob });
  let p = await ctx.newPage(); p.on('pageerror',e=>errs.push(vw+' '+e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('spill.v1.sound','0')}catch{}});
  await p.goto(`${B}/play`,{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
  await p.screenshot({path:`${out}/${H}-${vw}-select.jpg`,quality:70});
  await p.goto(`${B}/play/1-1`,{waitUntil:'networkidle'}); await p.waitForTimeout(2200);
  const ov = p.locator('canvas').nth(1); await ov.scrollIntoViewIfNeeded(); const r = await ov.boundingBox();
  console.log(vw,'canvas',JSON.stringify(r), 'count', await p.locator('canvas').count());
  const px=(tx,ty)=>[r.x+(tx+0.5)/40*r.width, r.y+(ty+0.5)/60*r.height];
  const [ax,ay]=px(26,11),[bx,by]=px(26,14);
  await p.mouse.move(ax,ay); await p.mouse.down(); for(let i=1;i<=8;i++) await p.mouse.move(ax+(bx-ax)*i/8, ay+(by-ay)*i/8); await p.mouse.up(); await p.waitForTimeout(600);
  await p.screenshot({path:`${out}/${H}-${vw}-hud.jpg`,quality:70});
  const run = p.getByRole('button',{name:/run/i}).first(); if(mob) await run.tap(); else await run.click();
  await p.waitForTimeout(9000);
  console.log(vw,'sheet', await p.locator('.sl-rs').count(), 'stars text', (await p.locator('.sl-rs').first().innerText().catch(()=>'')).slice(0,120).replace(/\n/g,' | '));
  await p.screenshot({path:`${out}/${H}-${vw}-result.jpg`,quality:70});
  await ctx.close();
}
console.log('errors', errs.length, errs.slice(0,3)); await b.close(); })();
