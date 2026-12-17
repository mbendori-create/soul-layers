const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const vw = process.env.VW ? JSON.parse(process.env.VW) : {width:390,height:844};
  const ctx = await b.newContext({viewport:vw, isMobile:process.env.MOBILE==='1', hasTouch:process.env.MOBILE==='1'});
  const p = await ctx.newPage();
  p.on('console', m => { if(m.type()==='error') console.log('console.error:', m.text().slice(0,500)); });
  p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack||'').split('\n').slice(0,4).join(' | ')));
  await p.goto((process.env.URL || 'file://' + path.resolve(__dirname, '../../soul_architecture_360_pro.html')) + '#hq&dbg');
  await p.waitForTimeout(25000);
  console.log('load present:', await p.evaluate(() => !!document.getElementById('load')));
  await b.close();
})();
