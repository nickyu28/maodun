// 录宣传视频的原始素材：第一屏 → 大厅 → 猫盾寻宝 → 猫盾追逃 → 猫盾竞技 → 猫盾工业。
// 输出 raw/*.webm 和 segs.json（每段在视频里的起止秒数），再由 cut.sh 剪成成片。
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '../..');
// VERTICAL=1：竖屏 720x1280、按手机（触屏）来录，输出到 vertical/
const VERT = process.env.VERTICAL === '1', OUT = VERT ? path.join(__dirname, 'vertical') : __dirname;
const VW = VERT ? 720 : 1280, VH = VERT ? 1280 : 720;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(8766);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HIDE = `document.getElementById('sys-modal').classList.add('hidden'); introQ.length = 0; introOpen = false; sysModalWait.length = 0;`;
const segs = []; let t0 = 0;
const now = () => (Date.now() - t0) / 1000;

async function walk(p, ms, keys) {
  // 边走边转：W 一直按着，隔一会儿换 A / D，再跳一下
  const end = Date.now() + ms; let i = 0;
  await p.keyboard.down('KeyW');
  while (Date.now() < end) {
    const k = (keys || ['KeyA', 'KeyD'])[i++ % 2];
    await p.keyboard.down(k); await sleep(450); await p.keyboard.up(k);
    if (i % 3 === 0) { await p.keyboard.press('Space'); }
    await sleep(700);
  }
  await p.keyboard.up('KeyW');
}


async function pan(p, ms, walkMs, fight) {
  // 镜头慢慢转一圈，开头往前走一小段；猫盾竞技里一边转一边普攻
  await p.evaluate(`window.__pan = setInterval(function () { if (typeof camera !== 'undefined' && camera) camera.rotation.y += 0.022; }, 40);`);
  if (walkMs) { await p.keyboard.down('KeyW'); await sleep(walkMs); await p.keyboard.up('KeyW'); }
  const end = Date.now() + ms - (walkMs || 0);
  while (Date.now() < end) { if (fight) { await p.keyboard.press('Space'); } await sleep(fight ? 350 : 200); }
  await p.evaluate(`clearInterval(window.__pan)`);
}
const CLEAN = `(function(){ if (document.getElementById('__rec_css')) return; let s = document.createElement('style'); s.id = '__rec_css'; s.textContent = '#gfx-fps,#gfx-warn,#chat-overlay{display:none!important}'; document.head.appendChild(s); })()`;

(async () => {
  fs.rmSync(OUT + '/raw', { recursive: true, force: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  fs.mkdirSync(OUT, { recursive: true });
  const ctx = await b.newContext(Object.assign({ viewport: { width: VW, height: VH }, recordVideo: { dir: OUT + '/raw', size: { width: VW, height: VH } } }, VERT ? { isMobile: true, hasTouch: true } : {}));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  t0 = Date.now();
  await p.goto('http://localhost:8766/?notut=1');
  let s = now();
  await p.waitForFunction(() => typeof requestLobbyAccess === 'function' && document.getElementById('id-form').style.visibility !== 'hidden', null, { timeout: 30000 });
  await sleep(1500);
  await p.fill('#player-id', '猫盾宣传');
  await p.click('#id-go');
  await p.waitForFunction(() => !document.getElementById('screen-lobby').classList.contains('hidden'), null, { timeout: 20000 });
  await p.evaluate(CLEAN); await sleep(2500);
  segs.push({ name: 'intro', a: s, b: now() });

  // 猫盾寻宝
  await p.evaluate(`${HIDE} gState.gameMode = 'hunt'; requestStartGame(); requestEnterMap();`);
  await p.waitForFunction(() => document.getElementById('screen-lobby').classList.contains('hidden') && typeof maze !== 'undefined' && maze && maze.length, null, { timeout: 40000 }).catch(() => {});
  await sleep(2500); await p.evaluate(HIDE);
  s = now(); await pan(p, 9000, 1500); segs.push({ name: 'hunt', a: s, b: now() });
  await p.evaluate(`(function(){ try { chooseLeave(); } catch (e) {} document.getElementById('game-over').classList.add('hidden'); nav('screen-lobby'); })()`);
  await sleep(1500);

  // 猫盾追逃
  await p.evaluate(`${HIDE} NIGHT_MATCH_WAIT = 0; enterNightMatch('survivor'); nightPickChar('cat');`);
  await sleep(5000); await p.evaluate(HIDE);
  s = now(); await pan(p, 9000, 1500); segs.push({ name: 'night', a: s, b: now() });
  await p.evaluate(`try { endNightGame('录完了'); } catch (e) {} ${HIDE} nav('screen-lobby');`);
  await sleep(1500);

  // 猫盾竞技
  await p.evaluate(`${HIDE} blazeBegin(blazePlan([{ id: gState.id, key: 'bow' }]), gState.id, false);`);
  await sleep(4000);
  // 局前发牌：点第一张
  for (let k = 0; k < 3; k++) { await p.evaluate(`(function(){ let box = Array.prototype.slice.call(document.querySelectorAll('div')).filter(function (d) { return d.offsetParent && /这回合发到的牌/.test(d.innerText) && d.querySelectorAll('button').length > 1; }).pop(); if (box) box.querySelector('button').click(); })()`); await sleep(800); }
  await sleep(2500); await p.evaluate(HIDE);
  s = now(); await pan(p, 9000, 0, true);
  segs.push({ name: 'blaze', a: s, b: now() });
  await p.evaluate(`try { blazeExit(); } catch (e) {} ${HIDE}`);
  await sleep(1500);

  // 猫盾工业
  await p.evaluate(`${HIDE} indEnter();`);
  await sleep(3000);
  // 第一次进会弹"选一种玩法"：点悠闲
  await p.evaluate(`(function(){ let bs = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (b) { return b.offsetParent && /悠闲/.test(b.innerText); }); if (bs[0]) bs[0].click(); })()`);
  await sleep(4000); await p.evaluate(HIDE);
  s = now(); await pan(p, 9000, 1500); segs.push({ name: 'industry', a: s, b: now() });

  fs.writeFileSync(OUT + '/segs.json', JSON.stringify({ segs, errs }, null, 1));
  console.log(JSON.stringify(segs), errs.slice(0, 5));
  await ctx.close(); await b.close(); srv.close();
})();
