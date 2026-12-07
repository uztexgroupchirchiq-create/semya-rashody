// Клавиатура кода: «0» под «8» и при скрытой, и при видимой иконке Face ID
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':(x||''));};
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();
await p.goto('http://localhost:8786/index.html');await p.waitForTimeout(500);
await p.evaluate(()=>{document.documentElement.setAttribute('data-lock','1');document.getElementById('lock').classList.add('show');document.getElementById('lock').style.display='flex';});
const geo=async()=>p.evaluate(()=>{const g=l=>{const e=document.querySelector('#lock-pad button[aria-label="'+l+'"]');const r=e.getBoundingClientRect();return Math.round(r.x+r.width/2)};const bio=document.getElementById('lock-bio');return {c7:g('7'),c8:g('8'),c9:g('9'),c0:g('0'),del:g('Стереть'),bioHidden:bio.hidden,bioX:bio.hidden?null:Math.round(bio.getBoundingClientRect().x+bio.getBoundingClientRect().width/2)}});
await p.evaluate(()=>{document.getElementById('lock-bio').hidden=true});
let g=await geo();ok('Face ID скрыт: 0 под 8',Math.abs(g.c0-g.c8)<=1,JSON.stringify(g));ok('Face ID скрыт: стирание под 9',Math.abs(g.del-g.c9)<=1);
await p.evaluate(()=>{document.getElementById('lock-bio').hidden=false});
g=await geo();ok('Face ID виден: 0 под 8',Math.abs(g.c0-g.c8)<=1,JSON.stringify(g));ok('Face ID виден: иконка под 7',Math.abs(g.bioX-g.c7)<=1);ok('Face ID виден: стирание под 9',Math.abs(g.del-g.c9)<=1);
await b.close();console.log(bad?'ПРОВАЛОВ: '+bad:'ВСЕ ОК');process.exit(bad?1:0);})();
