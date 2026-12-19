// 录宣传视频的原始素材：第一屏 → 大厅 → 猫盾寻宝 → 猫盾追逃 → 猫盾竞技 → 拍卖行 → 猫盾工业。
// 输出 raw/<段名>/00001.jpg… 一帧一张图和 segs.json（每段多少帧），再由 cut.sh 剪成成片。
//
// 12-13 改成一帧一帧截图（作者嫌第一条糊）：
//   - 云端机器只有 4 核，游戏会自己把画质降到"低"（像素比 0.6、不开抗锯齿），所以先把核数报成 8、画质开到超高；
//   - 页面里的 requestAnimationFrame 和 performance.now 换成外面推的"虚拟时间"，每推 1/30 秒截一张，
//     渲染再慢录出来也是顺滑的 30 帧；以前 Playwright 自带录屏码率很低，字都糊。
//   - 画面 1280x720 按 1.5 倍截，出来是 1920x1080，界面字的大小跟玩家电脑上看到的一样。
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.GAME_ROOT || path.resolve(__dirname, '../..');
// VERTICAL=1：竖屏、按手机（触屏）来录，输出到 vertical/
const VERT = process.env.VERTICAL === '1', OUT = VERT ? path.join(__dirname, 'vertical') : __dirname;
const VW = VERT ? 720 : 1280, VH = VERT ? 1280 : 720, DPR = 1.5;
const FPS = 30, DT = 1000 / FPS;
// ONLY=hunt,blaze：只重录这几段，别的段留着上次的
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k);
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(8766);
const HIDE = `document.getElementById('sys-modal').classList.add('hidden'); introQ.length = 0; introOpen = false; sysModalWait.length = 0;`;
// 虚拟时间：游戏只在外面推一帧的时候往前走
const VTIME = `(() => {
  let vt = performance.now(), q = [], id = 0;
  performance.now = () => vt;
  window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { q = q.filter(e => e[0] !== i); };
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  window.__vt = { step(ms) { vt += ms; const cbs = q; q = []; for (const e of cbs) { try { e[1](vt); } catch (err) { setTimeout(() => { throw err; }); } } } };
})();`;
// 录的时候藏掉：帧率、卡顿图标、聊天框、联机状态（云端连不上联机服务器，会一直写"连接出错"）、寻宝左上角那几行灰字
const CLEAN = `(function(){ if (document.getElementById('__rec_css')) return; let s = document.createElement('style'); s.id = '__rec_css'; s.textContent = '#gfx-fps,#gfx-warn,#chat-overlay,#net-status{display:none!important} #stats-left{visibility:hidden!important}'; document.head.appendChild(s); })()`;

let p, perFrame = '', cap = null;
let segs = [];
// 镜头转向：朝着 to 那个点（页面里的表达式，返回 {x, z}），从 from 点看过去
async function face(to, from) { await p.evaluate(`(function(){ let t = ${to}, o = ${from || 'camera.position'}; if (!t || !o) return; camera.rotation.y = Math.atan2(o.x - t.x, o.z - t.z); })()`).catch(() => {}); }
// 推一帧；在录的话截一张
async function frame() {
  await p.evaluate(`__vt.step(${DT}); ${perFrame}`).catch(() => {});
  if (cap) { cap.n++; await p.screenshot({ path: path.join(cap.dir, String(cap.n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 }); }
}
async function frames(n) { for (let i = 0; i < n; i++) await frame(); }
async function until(js, max) { for (let i = 0; i < max; i++) { if (await p.evaluate(js).catch(() => false)) return true; await frame(); } return false; }
function start(name) { const dir = path.join(OUT, 'raw', name); fs.mkdirSync(dir, { recursive: true }); cap = { name, dir, n: 0 }; }
function stop() { segs = segs.filter(x => x.name !== cap.name); segs.push({ name: cap.name, frames: cap.n }); cap = null; }
// 镜头慢慢转：每帧转一点，开头按住 W 往前走一小段；竞技里隔一会儿普攻一下
async function pan(n, walkN, fight, turn) {
  perFrame = `if (typeof camera !== 'undefined' && camera) camera.rotation.y += ${turn || 0.012};`;
  if (walkN) await p.keyboard.down('KeyW');
  for (let i = 0; i < n; i++) {
    if (walkN && i === walkN) await p.keyboard.up('KeyW');
    if (fight && i % 12 === 0) await p.keyboard.press('Space');
    await frame();
  }
  if (walkN && walkN >= n) await p.keyboard.up('KeyW');
  perFrame = '';
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (ONLY.length) { try { segs = JSON.parse(fs.readFileSync(OUT + '/segs.json', 'utf8')).segs; } catch (e) {} ONLY.forEach(k => fs.rmSync(OUT + '/raw/' + k, { recursive: true, force: true })); }
  else fs.rmSync(OUT + '/raw', { recursive: true, force: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext(Object.assign({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR }, VERT ? { isMobile: true, hasTouch: true } : {}));
  await ctx.addInitScript(VTIME);
  p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('http://localhost:8766/?notut=1');
  await until(`typeof requestLobbyAccess === 'function' && document.getElementById('id-form').style.visibility !== 'hidden'`, 900);
  await p.fill('#player-id', '猫盾宣传');
  await p.click('#id-go');
  await until(`!document.getElementById('screen-lobby').classList.contains('hidden')`, 600);
  await p.evaluate(`${CLEAN}; settingsSet('gfx_quality', 3); gfxTempQ = null; gfxApplyQuality(); GFX.dropFps = 0; GFX.exitFps = 0;`);
  await frames(45); await p.evaluate(HIDE);
  if (want('intro')) { start('intro'); await pan(150, 0, false, 0.004); stop(); }

  // 猫盾寻宝
  if (want('hunt')) {
  await p.evaluate(`${HIDE} gState.huntTutorialShown = true; gState.gameMode = 'hunt'; requestStartGame(); requestEnterMap();`);
  await until(`document.getElementById('screen-lobby').classList.contains('hidden') && typeof maze !== 'undefined' && maze && maze.length`, 900);
  await frames(60); await p.evaluate(HIDE);
  // 自动走迷宫：从出生格找一条最远的路，按住 W 沿着走，到拐角镜头慢慢转过去；不撞墙、不转进墙里
  await p.evaluate(`window.__auto = (function () {
    let M = maze[0], T = TILE;
    function bfs(sx, sz) {
      let prev = {}, dist = {}, q = [[sx, sz]], order = []; dist[sx + ',' + sz] = 0;
      while (q.length) { let c = q.shift(); order.push(c); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { let x = c[0] + d[0], z = c[1] + d[1], k = x + ',' + z; if (k in dist || !M[z] || !M[z][x] || (M[z][x].type !== 0 && M[z][x].type !== 2) || M[z][x].isGoldShop || M[z][x].isPotionRoom) return; dist[k] = dist[c[0] + ',' + c[1]] + 1; prev[k] = c; q.push([x, z]); }); }
      return { prev: prev, dist: dist, order: order };
    }
    // 走空地和桌子（通道常被桌子堵住，猫会跳上去走过去），金币店、药水屋绕开
    // 从出生格找最远的那一格（一下子挪太远会被游戏拉回去，所以不瞬移，从出生点走）
    let b1 = bfs(Math.round(camera.position.x / T), Math.round(camera.position.z / T)), last = b1.order[b1.order.length - 1];
    let path = [], c = last; while (c) { path.unshift(c); c = b1.prev[c[0] + ',' + c[1]]; }
    // 按着 W 走会在拐角蹭墙卡住，所以直接沿着格子中心平移（每帧 0.7，大概是走路的速度），镜头朝向慢慢跟上
    let i = 1, V = 0.7, Y0 = camera.position.y;
    return function (turnOnly) {
      if (i >= path.length) return;
      let cz = Math.round(camera.position.z / T), cx = Math.round(camera.position.x / T), here = M[cz] && M[cz][cx];
      let ty = Y0 + ((here && here.type === 2) || (M[path[i][1]][path[i][0]].type === 2 && Math.hypot(path[i][0] * T - camera.position.x, path[i][1] * T - camera.position.z) < T * 0.7) ? 9 : 0);
      camera.position.y += (ty - camera.position.y) * 0.3;   // 上下桌子像跳了一下
      let dx = path[i][0] * T - camera.position.x, dz = path[i][1] * T - camera.position.z, L = Math.sqrt(dx * dx + dz * dz);
      let j = Math.min(i + 1, path.length - 1), ax = path[j][0] * T - camera.position.x, az = path[j][1] * T - camera.position.z;
      let look = L < T * 0.6 && j > i ? Math.atan2(-ax, -az) : Math.atan2(-dx, -dz);   // 快到拐角就提前往下一段转
      let d = look - camera.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      camera.rotation.y += d * (turnOnly ? 1 : 0.08);
      if (turnOnly) return;
      if (L <= V) { camera.position.x = path[i][0] * T; camera.position.z = path[i][1] * T; i++; return; }
      camera.position.x += dx / L * V; camera.position.z += dz / L * V;
    };
  })();`);
  await p.evaluate('__auto(true)');   // 开录前先转到第一段路的方向
  perFrame = '__auto();'; await frames(6);
  start('hunt'); await frames(240); stop();
  perFrame = '';
  await p.evaluate(`(function(){ try { chooseLeave(); } catch (e) {} document.getElementById('game-over').classList.add('hidden'); nav('screen-lobby'); })()`);
  await frames(30);
  }

  // 猫盾追逃
  if (want('night')) {
  await p.evaluate(`${HIDE} NIGHT_MATCH_WAIT = 0; enterNightMatch('survivor'); nightPickChar('cat');`);
  await frames(150); await p.evaluate(HIDE);
  start('night'); await pan(240, 45); stop();
  await p.evaluate(`try { endNightGame('录完了'); } catch (e) {} ${HIDE} nav('screen-lobby');`);
  await frames(30);
  }

  // 猫盾竞技
  if (want('blaze')) {
  await p.evaluate(`${HIDE} blazeBegin(blazePlan([{ id: gState.id, key: 'bow' }]), gState.id, false);`);
  await frames(120);
  // 局前发牌：点第一张
  for (let k = 0; k < 3; k++) { await p.evaluate(`(function(){ let box = Array.prototype.slice.call(document.querySelectorAll('div')).filter(function (d) { return d.offsetParent && /这回合发到的牌/.test(d.innerText) && d.querySelectorAll('button').length > 1; }).pop(); if (box) box.querySelector('button').click(); })()`); await frames(24); }
  await frames(75); await p.evaluate(HIDE);
  // 先转过去对着最近的对手，往那边走、边走边打
  const FOE = `(function(){ let me = blaze.me, best = null, bd = 1e9; blaze.actors.forEach(function (a) { if (a === me || !a.mesh) return; let d = a.mesh.position.distanceTo(me.mesh.position); if (d < bd) { bd = d; best = a; } }); return best && best.mesh.position; })()`;
  await face(FOE, 'blaze.me.mesh.position');
  // 一直盯着最近的对手：往那边走 4 秒，边走边打
  perFrame = `(function(){ let t = ${FOE}, o = blaze.me && blaze.me.mesh.position; if (!t || !o) return; let d = Math.atan2(o.x - t.x, o.z - t.z) - camera.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; camera.rotation.y += d * 0.1; })()`;
  start('blaze'); await p.keyboard.down('KeyW');
  for (let i = 0; i < 240; i++) { if (i === 120) await p.keyboard.up('KeyW'); if (i % 12 === 0) await p.keyboard.press('Space'); await frame(); }
  stop(); perFrame = '';
  await p.evaluate(`try { blazeExit(); } catch (e) {} ${HIDE}`);
  await frames(45);
  }

  // 拍卖行：进豪华拍卖会 → 挑一张信息卡 → 出价拍下 → 开箱。
  // 开箱一件件亮出来靠 setTimeout、喊价靠 Date.now，都是真时间；截图慢，录出来会快进。
  // 所以这一段把 setTimeout / setInterval / Date.now 也换成虚拟时间，录完换回去。
  if (want('auction')) {
  await p.evaluate(`(function(){ if (window.__vtm) return; let q = [], id = 1e6, o = { st: window.setTimeout, ct: window.clearTimeout, si: window.setInterval, ci: window.clearInterval, dn: Date.now, step: __vt.step };
    window.__vtm = { q: q, o: o };
    window.setTimeout = function (f, ms) { let a = [].slice.call(arguments, 2); q.push({ id: ++id, at: performance.now() + (+ms || 0), f: f, a: a }); return id; };
    window.clearTimeout = window.clearInterval = function (i) { for (let k = q.length - 1; k >= 0; k--) if (q[k].id === i) q.splice(k, 1); };
    window.setInterval = function (f, ms) { let a = [].slice.call(arguments, 2), r = Math.max(+ms || 0, 1); q.push({ id: ++id, at: performance.now() + r, f: f, a: a, rep: r }); return id; };
    let d0 = o.dn.call(Date) - performance.now(); Date.now = function () { return d0 + performance.now(); };
    __vt.step = function (ms) { o.step(ms); let now = performance.now(); for (let g = 0; g < 500; g++) { q.sort(function (x, y) { return x.at - y.at; }); let e = q[0]; if (!e || e.at > now) break; if (e.rep) e.at += e.rep; else q.shift(); try { typeof e.f === 'function' ? e.f.apply(null, e.a) : (0, eval)(e.f); } catch (err) {} } };
  })()`);
  // 页面比 720 高：每一步滚到要看的地方（挑卡时卡片在箱子下面；出价、开箱时箱子贴底，头上那排猫和出价也露着）
  const AUS = sel => `(function(){ let r = document.getElementById('au-root'); if (!r) return; let e = r.querySelector('${sel}'); if (e) e.scrollIntoView({ block: 'end' }); })()`;
  await p.evaluate(`${HIDE} auA().assets = 5000000; auEnter(); (function(){ let d = document.querySelector('#au-root details'); if (d) d.open = false; })();`);
  await p.evaluate(AUS('.nothing'));
  await frames(20);
  start('auction');
  await frames(15);                                              // 选角色
  await p.evaluate(AUS('[data-a="enter"]:last-of-type')); await frames(20);   // 场次列表
  await p.evaluate(`auEnterSite(7)`); await p.evaluate(AUS('[data-a="card"]')); await frames(40);   // 豪华拍卖会，三张信息卡
  perFrame = AUS('#au-boxhost');
  await p.evaluate(`auPickCard(0)`); await frames(35);           // 亮出一些格子
  await p.evaluate(`auResolve(3000000)`); await frames(20);      // 出个大价
  await p.evaluate(`if (AUG && AUG.phase !== 'open') auOpenBox()`);
  perFrame = AUS('#au-boxhost') + '; __vt.step(' + (DT * 7) + ');';   // 开箱 28 件左右要 30 秒，按八倍速放
  await frames(120);
  console.log('auction reveal', await p.evaluate(`(function(){ let G = AUG; if (!G || !G.res) return 'no res'; let r = G.res.reveal, e = r.length ? r[r.length - 1].at + r[r.length - 1].dur : 0; return JSON.stringify({ items: r.length, revealEnd: e, steps: G.res.steps.length, stage: G.stage, shown: G.revSet.size }); })()`));
  perFrame = '';
  stop();
  await p.evaluate(`(function(){ try { auExit(); } catch (e) {} let v = window.__vtm; if (v) { window.setTimeout = v.o.st; window.clearTimeout = v.o.ct; window.setInterval = v.o.si; window.clearInterval = v.o.ci; Date.now = v.o.dn; __vt.step = v.o.step; window.__vtm = null; } ${HIDE} })()`);
  await frames(30);
  }

  // 猫盾工业
  if (want('industry')) {
  await p.evaluate(`${HIDE} indEnter();`);
  await frames(90);
  // 第一次进会弹"选一种玩法"：点悠闲
  await p.evaluate(`(function(){ let bs = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (b) { return b.offsetParent && /悠闲/.test(b.innerText); }); if (bs[0]) bs[0].click(); })()`);
  await frames(120); await p.evaluate(HIDE);
  // 出生时正对着出发的门，工作台在右边：往前走 2 秒，再慢慢往右转着看（一直走会走出门去远征）
  start('industry'); await pan(240, 60, false, -0.004); stop();
  }

  fs.writeFileSync(OUT + '/segs.json', JSON.stringify({ fps: FPS, segs, errs }, null, 1));
  console.log(JSON.stringify(segs), errs.slice(0, 5));
  await ctx.close(); await b.close(); srv.close();
})();
