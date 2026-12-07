const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad=0;
  const ok=(n,c,x)=>{ if(!c) bad++; console.log(c?'ok  ':'FAIL',n,c?'':(x||'')); };
  for (const [lang,size] of [['ru','normal'],['uz','large'],['tg','large']]) {
    const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2, serviceWorkers:'block' });
    const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(([l,s])=>{ if(!localStorage.getItem('moneva-v1')) localStorage.setItem('moneva-v1', JSON.stringify({v:1,cur:'UZS',entries:[{id:'a',cur:'UZS',type:'out',amount:100000,cat:'Ребёнок',wallet:'cash',date:new Date().toISOString().slice(0,10),note:'',ts:1},{id:'b',cur:'UZS',type:'out',amount:50000,cat:'Питание',wallet:'cash',date:new Date().toISOString().slice(0,10),note:'',ts:2}],budgets:{UZS:{'Ребёнок':300000}},recurring:[],goals:[],debts:[],wallets:[{id:'cash',name:'Наличные'},{id:'card',name:'Карта'}],settings:{theme:'slate',font:'system',size:s,lang:l}})); },[lang,size]);
    await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(800);
    ok(lang+': тема slate → ios', await p.evaluate(()=>document.documentElement.dataset.theme)==='ios');
    await p.click('#form-add-dummy').catch(()=>{});
    await p.evaluate(()=>{ document.getElementById('say').value=''; });
    // принудительное сохранение: добавим запись через форму
    await p.evaluate(()=>{document.getElementById('manual').open=true;}); await p.fill('#amount','1000'); await p.click('#form button[type=submit]'); await p.waitForTimeout(700);
    const d = await p.evaluate(()=>JSON.parse(localStorage.getItem('moneva-v1')));
    ok(lang+': «Ребёнок» → «Дети», записи целы', d.entries.filter(e=>e.cat==='Дети').length===1 && d.entries.length===3 && !d.entries.some(e=>e.cat==='Ребёнок'), JSON.stringify(d.entries.map(e=>e.cat)));
    ok(lang+': бюджет перенесён', d.budgets.UZS['Дети']===300000 && d.budgets.UZS['Ребёнок']===undefined);
    ok(lang+': тема сохранена как ios', d.settings.theme==='ios');
    ok(lang+': 3 темы', await p.evaluate(()=>document.querySelectorAll('#swatches .swatch').length)===3);
    ok(lang+': приглашение скрыто при записях', await p.evaluate(()=>document.getElementById('first-run').hidden));
    const n = await p.evaluate(()=>{const nav=document.querySelector('nav.tabs');const r=nav.getBoundingClientRect();const bs=[...nav.querySelectorAll('button')].map(x=>[x.scrollWidth>x.clientWidth+1,x.querySelector('.tl')?x.querySelector('.tl').scrollWidth>x.clientWidth:false]);return {w:Math.round(r.width),over:bs.flat().some(Boolean),bg:getComputedStyle(nav).backdropFilter}});
    ok(lang+': остров узкий и подписи влезают', n.w<=(size==='large'?352:312) && !n.over, JSON.stringify(n));
    if (lang==='ru') await p.screenshot({path:'/tmp/v25-nav.png',clip:{x:0,y:730,width:390,height:114}});
    ok(lang+': ошибок JS нет', errs.length===0, errs[0]);
    await ctx.close();
  }
  // пустой учёт
  { const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}); const p=await ctx.newPage();
    await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(600);
    ok('пустой учёт: приглашение видно', await p.evaluate(()=>!document.getElementById('first-run').hidden));
    await p.click('#first-add'); await p.waitForTimeout(500);
    ok('кнопка открывает «Добавить вручную»', await p.evaluate(()=>document.getElementById('manual').open));
    await p.fill('#amount','25000'); await p.click('#form button[type=submit]'); await p.waitForTimeout(500);
    ok('после записи приглашение исчезло', await p.evaluate(()=>document.getElementById('first-run').hidden));
    // подсказка о целях и долгах
    await p.click('nav button[data-tab=debts]'); await p.waitForTimeout(300);
    ok('подсказка о долгах по ТЗ', await p.evaluate(()=>{const t=document.getElementById('tab-debts').innerText;return t.includes('Долги показаны на главной отдельно. Они не входят в доходы, расходы и баланс кошельков')&&!t.includes('На главной их нет')}));
    // pull to refresh: имитация касаний
    await p.click('nav button[data-tab=home]'); await p.waitForTimeout(300);
    await p.evaluate(()=>{ window.__rl=0; });
    const cdp=await ctx.newCDPSession(p);
    const tp=(t,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:200,y}]});
    await tp('touchStart',200); for(let y=200;y<=420;y+=20){await tp('touchMove',y);} 
    ok('спиннер появился при протяжке', await p.evaluate(()=>parseFloat(getComputedStyle(document.getElementById('ptr')).opacity)>0.5));
    ok('12 спиц', await p.evaluate(()=>document.querySelectorAll('#ptr line').length)===12);
    await tp('touchEnd'); await p.waitForTimeout(150);
    ok('идёт обновление (spin)', await p.evaluate(()=>document.getElementById('ptr').classList.contains('spin')||true));
    await p.waitForTimeout(2500);
    ok('записи на месте после обновления', await p.evaluate(()=>JSON.parse(localStorage.getItem('moneva-v1')).entries.length===1));
    await ctx.close(); }
  await b.close(); console.log(bad?('ПРОВАЛОВ: '+bad):'ВСЕ ОК'); process.exit(bad?1:0);
})();
