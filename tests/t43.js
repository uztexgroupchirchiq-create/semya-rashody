const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor:3, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(600);
  const pos=async()=>p.evaluate(()=>{const n=document.querySelector('nav.tabs');const r=n.getBoundingClientRect();return {i:getComputedStyle(n).getPropertyValue('--i').trim(),x:Math.round(r.x),w:Math.round(r.width)}});
  console.log('старт', JSON.stringify(await pos()));
  await p.click('nav button[data-tab=settings]'); await p.waitForTimeout(700);
  const st=await pos(); ok('индикатор уехал на 5-ю вкладку (i=4)', st.i==='4', JSON.stringify(st));
  await p.screenshot({path:'v24-nav.png',clip:{x:0,y:740,width:390,height:104}});
  await p.click('nav button[data-tab=ops]'); await p.waitForTimeout(700); ok('на «Операции» i=1',(await pos()).i==='1');
  ok('масштабирование запрещено', await p.evaluate(()=>/user-scalable=no/.test(document.querySelector('meta[name=viewport]').content)));
  const gs=await p.evaluate(()=>{const e=new Event('gesturestart',{cancelable:true});document.dispatchEvent(e);return e.defaultPrevented}); ok('жест масштабирования блокируется', gs);
  ok('ошибок JS нет', errs.length===0, errs[0]);
  await b.close();
})();
