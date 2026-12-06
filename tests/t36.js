const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(500);
  // категории
  const cats = async (type)=>{ if(!(await p.isVisible('#amount'))) await p.click('#manual summary'); await p.click(type==='in'?'label[for=t-in]':'label[for=t-out]'); return p.$$eval('#cat option',o=>o.map(x=>x.value)); };
  const inc=await cats('in'); ok('доходы: есть Премия, нет Подарок', inc.includes('Премия')&&!inc.includes('Подарок'), inc.join(','));
  const out=await cats('out'); ok('расходы: есть «Подписки и ИИ»', out.includes('Подписки и ИИ'), out.join(','));
  // порядок блоков на главной
  const order=await p.evaluate(()=>['voice-card','manual','hpie'].map(i=>document.getElementById(i).getBoundingClientRect().top+scrollY));
  ok('порядок: быстрая запись → добавить вручную → куда уходят деньги', order[0]<order[1]&&order[1]<order[2], order.join(','));
  await p.screenshot({path:'v21-manual.png',clip:{x:0,y:order[1]-80,width:390,height:260}}).catch(()=>{});
  // голос
  await p.fill('#say','подписка чатгпт 20 долларов'); await p.click('#say-go'); await p.waitForTimeout(300);
  ok('голос → Подписки и ИИ', (await p.locator('#voice-card .dd-btn').allTextContents()).some(x=>x.trim()==='Подписки и ИИ'));
  await p.fill('#say','получил премию 500 тысяч'); await p.click('#say-go'); await p.waitForTimeout(300);
  ok('голос → Премия', (await p.locator('#voice-card .dd-btn').allTextContents()).some(x=>x.trim()==='Премия'));
  // защита
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=0}); await p.waitForTimeout(400);
  await p.click('nav button[data-tab=settings]');
  await p.fill('#lk-pin1','1234'); await p.fill('#lk-pin2','1234'); await p.click('#lk-on'); await p.waitForTimeout(500);
  ok('защита включена', await p.isVisible('#lk-on-box'));
  const before = await p.evaluate(()=>JSON.parse(localStorage.getItem('moneva-v1')).entries.length);
  await p.reload(); await p.waitForTimeout(600);
  ok('после перезапуска виден экран кода', await p.isVisible('#lock'));
  ok('содержимое скрыто', await p.evaluate(()=>getComputedStyle(document.querySelector('header, main')).visibility==='hidden'));
  for (const d of '9999') await p.click(`#lock-pad button[aria-label="${d}"]`); await p.waitForTimeout(500);
  ok('неверный код не пускает', await p.isVisible('#lock')); console.log('msg:', await p.textContent('#lock-msg'));
  for (const d of '1234') await p.click(`#lock-pad button[aria-label="${d}"]`); await p.waitForTimeout(1000);
  ok('верный код пускает', !(await p.isVisible('#lock')));
  ok('данные на месте', (await p.evaluate(()=>JSON.parse(localStorage.getItem('moneva-v1')).entries.length))===before);
  // сворачивание: с delay=60 не блокирует сразу; ставим 0
  await p.evaluate(()=>{document.getElementById('scroller').scrollTop=0}); await p.waitForTimeout(400); await p.click('nav button[data-tab=settings]'); await p.selectOption('#lk-delay','0').catch(async()=>{ await p.evaluate(()=>{const s=document.getElementById('lk-delay');s.value='0';s.dispatchEvent(new Event('change'))}); });
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}); await p.waitForTimeout(200);
  ok('после сворачивания снова экран кода', await p.isVisible('#lock'));
  // забыли код → снять через ожидание (ускоряем таймер)
  await p.evaluate(()=>{const o=window.setInterval;window.setInterval=(f,ms)=>o(f,10)}); await p.click('#lock-forgot'); await p.waitForTimeout(1200);
  const rb=await p.locator('#lock-reset button').count(); console.log('кнопка сброса после ожидания:',rb);
  await p.screenshot({path:'v21-lock.png'});
  await b.close();
})();
