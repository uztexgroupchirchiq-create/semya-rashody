const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor:2, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  const cdp = await ctx.newCDPSession(p); await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:false,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(500);
  const mk=(i,ty,c,a,dt)=>({id:'e'+i,cur:'UZS',type:ty,amount:a,cat:c,wallet:'card',date:dt,note:'',extra:false,rec:null,sign:0,debt:null,ts:new Date(dt+'T10:00:00').getTime()+i});
  const es=[mk(1,'in','Зарплата',8000000,'2026-12-03'),mk(2,'out','Аренда квартиры',2400000,'2026-12-04'),mk(3,'out','Питание',5861000,'2026-12-05'),mk(4,'out','Питание',522000,'2026-11-20')];
  for(let i=5;i<30;i++) es.push(mk(i,'out','Транспорт',10000,'2026-12-05'));
  await p.evaluate(([es])=>localStorage.setItem('moneva-v1',JSON.stringify({v:1,cur:'UZS',wallets:[{id:'cash',name:'Наличные'},{id:'card',name:'Карта'}],entries:es,debts:[],recurring:[],goals:[],quick:[],budgets:{},settings:{},lastBackup:0,savedAt:1})),[es]);
  await p.reload(); await p.waitForTimeout(700);
  await p.screenshot({path:'v22-home.png'});
  console.log('balance', (await p.textContent('#balance')).replace(/[  ]/g,' '), '|', await p.textContent('#bal-prev'), '|', await p.textContent('#bal-month'), '|', await p.textContent('#meter-txt'), '| free', (await p.textContent('#free')).replace(/[  ]/g,' '));
  // остров скрывается при прокрутке вниз, появляется при прокрутке вверх
  const away=()=>p.evaluate(()=>document.querySelector('nav.tabs').classList.contains('away'));
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=400}); await p.waitForTimeout(500); ok('вниз → меню скрылось', await away());
  await p.screenshot({path:'v22-scrolled.png'});
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=300}); await p.waitForTimeout(500); ok('вверх → меню вернулось', !(await away()));
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=0}); await p.waitForTimeout(300);
  // защита
  await p.click('nav button[data-tab=settings]'); await p.fill('#lk-pin1','1234'); await p.fill('#lk-pin2','1234'); await p.click('#lk-on'); await p.waitForTimeout(500);
  await p.check('#lk-bio'); await p.waitForTimeout(800);
  await p.evaluate(()=>document.getElementById('lk-title').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({path:'v22-settings.png'});
  await p.reload(); await p.waitForTimeout(1500);
  ok('Face ID сработал сам, экран кода не висит', !(await p.isVisible('#lock')));
  // без авто: проверяем вид экрана кода — отключим аутентификатор
  await cdp.send('WebAuthn.disable'); await p.reload(); await p.waitForTimeout(1500);
  ok('без биометрии виден экран кода', await p.isVisible('#lock')); await p.screenshot({path:'v22-lock.png'});
  ok('ошибок JS нет', errs.length===0, errs[0]);
  await b.close();
})();
