const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor:2, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(500);
  const mk=(i,ty,c,a,dt)=>({id:'e'+i,cur:'UZS',type:ty,amount:a,cat:c,wallet:'cash',date:dt,note:'',extra:false,rec:null,sign:0,debt:null,ts:new Date(dt+'T10:00:00').getTime()+i});
  await p.evaluate(([es])=>localStorage.setItem('moneva-v1',JSON.stringify({v:1,cur:'UZS',wallets:[{id:'cash',name:'Наличные'},{id:'card',name:'Карта'}],entries:es,debts:[{id:'d1',who:'Али',dir:'owed',amount:500000,cur:'UZS',paid:0,pays:[],wallet:'cash',issued:'2026-12-01',due:'',note:''}],recurring:[],goals:[],quick:[],budgets:{},settings:{},lastBackup:0,savedAt:1})),[[mk(1,'in','Зарплата',2200000,'2026-12-03'),mk(2,'out','Питание',150000,'2026-12-04')]]);
  await p.reload(); await p.waitForTimeout(700);
  ok('плитки кошельков скрыты', !(await p.isVisible('#wallet-grid')));
  await p.click('#wal-box summary'); await p.waitForTimeout(200);
  ok('в блоке «Долги» видны две плитки', (await p.locator('#debt-mini .wallet:visible').count())===2);
  await p.screenshot({path:'v23-home.png'});
  const nb=await p.locator('nav.tabs').boundingBox(); console.log('остров:', JSON.stringify(nb), 'снизу', 844-(nb.y+nb.height));
  // плюс
  await p.evaluate(()=>document.getElementById('manual').scrollIntoView()); await p.waitForTimeout(300);
  await p.screenshot({path:'v23-plus-closed.png'}); await p.click('#manual summary'); await p.waitForTimeout(400); await p.screenshot({path:'v23-plus-open.png'});
  // защита + анимация входа
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=0}); await p.waitForTimeout(300);
  await p.click('nav button[data-tab=settings]'); await p.fill('#lk-pin1','1234'); await p.fill('#lk-pin2','1234'); await p.click('#lk-on'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(700);
  for (const d of '1234') await p.click(`#lock-pad button[aria-label="${d}"]`);
  await p.waitForTimeout(250); const mid=await p.evaluate(()=>document.getElementById('lock').className); await p.screenshot({path:'v23-unlock-mid.png'});
  ok('во время входа идёт анимация (класс out)', /out/.test(mid), mid);
  await p.waitForTimeout(1800); ok('после анимации экран кода убран', !(await p.isVisible('#lock')));
  ok('данные на месте', (await p.evaluate(()=>JSON.parse(localStorage.getItem('moneva-v1')).entries.length))===2);
  ok('ошибок JS нет', errs.length===0, errs[0]);
  await b.close();
})();
