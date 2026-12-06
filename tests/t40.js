const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  let dir='/tmp/v20';
  await ctx.route('http://app.test/**', r => { let u=new URL(r.request().url()).pathname; if(u==='/')u='/index.html'; const f=dir+u; const ct=f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':f.endsWith('.png')?'image/png':'application/octet-stream'; fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:ct}):r.fulfill({status:404,body:''}); });
  await p.goto('http://app.test/index.html'); await p.waitForTimeout(500);
  const mk=(i,ty,c,a,dt)=>({id:'e'+i,cur:'UZS',type:ty,amount:a,cat:c,wallet:'card',date:dt,note:'',extra:false,rec:null,sign:0,debt:null,ts:new Date(dt+'T10:00:00').getTime()+i});
  const es=[mk(1,'in','Подарок',300000,'2026-12-02'),mk(2,'in','Зарплата',8000000,'2026-12-03'),mk(3,'out','Питание',150000,'2026-12-04'),mk(4,'out','Домашние животные',40000,'2026-12-04')];
  await p.evaluate(([es])=>localStorage.setItem('moneva-v1',JSON.stringify({v:1,cur:'UZS',wallets:[{id:'cash',name:'Наличные'},{id:'card',name:'Карта'}],entries:es,debts:[{id:'d1',who:'Али',dir:'owed',amount:500000,cur:'UZS',paid:0,pays:[],wallet:'card',issued:'2026-12-01',due:'',note:''}],recurring:[],goals:[],quick:[],budgets:{},settings:{fxManual:{USD:12000}},lastBackup:0,savedAt:1})),[es]);
  await p.reload(); await p.waitForTimeout(800);
  dir='/home/claude/semya-rashody'; await p.reload(); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('moneva-v1'));return {e:d.entries.length,d:d.debts.length,cats:d.entries.map(e=>e.cat).join(','),fx:!!d.settings.fxManual,ver:localStorage.getItem('moneva-appver')}});
  console.log(JSON.stringify(r)); ok('все 4 записи и долг на месте после обновления', r.e===4&&r.d===1&&r.cats.includes('Подарок')&&r.cats.includes('Домашние животные')&&r.fx);
  const t=(await p.textContent('#income')).replace(/[  ]/g,' '); console.log('income',t); ok('доход включает «Подарок» (8 300 000)', /8 300 000/.test(t));
  ok('ошибок JS нет', errs.length===0, errs[0]);
  await b.close();
})();
