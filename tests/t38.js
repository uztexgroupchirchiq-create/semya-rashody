const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':(x||''));
  const cdp = await ctx.newCDPSession(p); await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:false,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(500);
  await p.click('nav button[data-tab=settings]');
  await p.fill('#lk-pin1','4321'); await p.fill('#lk-pin2','4321'); await p.click('#lk-on'); await p.waitForTimeout(500);
  ok('пункт Face ID виден', await p.isVisible('#lk-bio-row'));
  await p.check('#lk-bio'); await p.waitForTimeout(800);
  console.log('msg:', await p.textContent('#lk-msg'));
  ok('ключ сохранён', await p.evaluate(()=>!!JSON.parse(localStorage.getItem('moneva-v1')).settings.lock.cred));
  await p.reload(); await p.waitForTimeout(2800);
  ok('Face ID открыл приложение сам, без нажатий', !(await p.isVisible('#lock')));
  // отключение защиты
  await p.click('nav button[data-tab=settings]'); await p.fill('#lk-cur','4321'); await p.click('#lk-off-btn'); await p.waitForTimeout(500);
  await p.reload(); await p.waitForTimeout(500); ok('после отключения экрана кода нет', !(await p.isVisible('#lock')));
  ok('ошибок JS нет', errs.length===0, errs[0]);
  await b.close();
})();
