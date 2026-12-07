// Обновление по свайпу и по кнопке на «Android»: остаёмся на странице, при обрыве связи кэш не трогаем
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : (x || '')); };
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8786/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.setItem('moneva-v1', JSON.stringify({ v: 1, cur: 'UZS', entries: [{ id: 'a', cur: 'UZS', type: 'out', amount: 5000, cat: 'Питание', wallet: 'cash', date: '2026-12-07', note: '', ts: 1 }], settings: { theme: 'light' } })));
  await p.reload(); await p.waitForTimeout(1500);
  const cdp = await ctx.newCDPSession(p);
  const pull = async () => { const tp = (t, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x: 200, y }] }); await tp('touchStart', 150); for (let y = 150; y <= 400; y += 25) await tp('touchMove', y); await tp('touchEnd'); };
  // 1. обрыв связи: файлы не качаются
  await ctx.route('**/i18n.js', r => r.abort());
  const cachesBefore = await p.evaluate(async () => (await caches.keys()).join(','));
  await p.evaluate(() => { window.__marker = 1; });
  await pull(); await p.waitForTimeout(2500);
  ok('обрыв: страница не перезагружалась', await p.evaluate(() => window.__marker === 1));
  ok('обрыв: кэш не тронут', (await p.evaluate(async () => (await caches.keys()).join(','))) === cachesBefore && cachesBefore.length > 0, cachesBefore);
  ok('обрыв: спиннер убран', await p.evaluate(() => !document.getElementById('ptr').classList.contains('spin')));
  ok('обрыв: записи на месте', await p.evaluate(() => JSON.parse(localStorage.getItem('moneva-v1')).entries.length === 1));
  await ctx.unroute('**/i18n.js');
  // 2. связь есть: обновились, остались на том же адресе, регистрация воркера на месте
  const nav = p.waitForNavigation({ timeout: 8000 }).catch(() => null);
  await pull(); await nav; await p.waitForTimeout(1500);
  ok('остались на сайте', p.url() === 'http://localhost:8786/index.html', p.url());
  ok('маркер сброшен (страница перезагружена)', await p.evaluate(() => window.__marker !== 1));
  ok('воркер зарегистрирован', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())));
  ok('кэш на месте', await p.evaluate(async () => (await caches.keys()).length >= 1));
  ok('записи на месте', await p.evaluate(() => JSON.parse(localStorage.getItem('moneva-v1')).entries.length === 1));
  ok('нет ошибок JS', errs.length === 0, errs[0]);
  await b.close(); console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'ВСЕ ОК'); process.exit(bad ? 1 : 0);
})();
