// 荒野通关估时（W8，只按配方和距离估，不是试玩）：node tests/wild-pacing.js
// 做法：从火箭最小配置（煤油发动机 2、氢氧发动机 1、燃料罐 4、舱体 1、整流罩 1、发射台 1，加燃料）往下按配方展开成生料，
// 烧制类每份按配方时间加起来，采集按每 4 份 3 秒，跑路按 7 米每秒、每趟背 36 格往返。输出每段用时和总用时。
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else r.end(d); }); }).listen(8791, async () => {
    const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto('http://localhost:8791/index.html?hcdebug=1&notut=1'); await p.waitForFunction(() => typeof indEnter === 'function', null, { timeout: 60000 });
    await p.evaluate(() => { indEnter(); }); await p.waitForFunction(() => ind && !ind.loading && !!document.getElementById('ind-hud'), null, { timeout: 60000 });
    await p.evaluate(() => { document.querySelectorAll('#sys-modal').forEach(m => m.classList.add('hidden')); indSetRule('hard'); indWildGo(4242); });
    await p.waitForFunction(() => ind.wildMode && ind.wl && wlCellCount() > 2, null, { timeout: 30000 });
    const out = await p.evaluate(() => {
        // 一个物品怎么来：先找荒野配方，再找基础配方，再找炉子配方（out 里有它，或烫的版本），再找电解
        const craftFor = function (k) { return IND_CRAFT.filter(function (r) { return r.out === k && !r.fix && (r.wild || (r.hard && !r.noWild) || (!r.hard && !r.casual)) && !r.off && !r.gh && !r.glass && !r.pot; })[0]; };
        const outHas = function (r, k) { return r.out && Object.keys(r.out).some(function (m) { return m === k || (IND_ITEMS[m] && IND_ITEMS[m].hot === k); }); };
        const furnFor = function (k) { return IND_RECIPES.filter(function (r) { return outHas(r, k) && r.hard !== false; })[0]; };
        const elFor = function (k) { return IND_EL_RECIPES.filter(function (r) { return r.out && r.out[k]; })[0]; };
        const raw = {}, wait = { craft: 0, furn: 0, el: 0 }, seen = {};
        const need = function (k, n, depth) {
            if (n <= 0) return; if (depth > 14) { raw[k] = (raw[k] || 0) + n; return; }
            let c = craftFor(k);
            if (c) { let runs = Math.ceil(n / (c.n || 1)); wait.craft += runs * (c.time || 1); Object.keys(c.in).forEach(function (m) { need(m, c.in[m] * runs, depth + 1); }); return; }
            let f = furnFor(k);
            if (f) { let per = Object.keys(f.out).map(function (m) { return (m === k || (IND_ITEMS[m] && IND_ITEMS[m].hot === k)) ? f.out[m] : 0; }).reduce(function (x, y) { return x + y; }, 0) || 1, runs = Math.ceil(n / per); wait.furn += runs * (f.time || 30); Object.keys(f.in).forEach(function (m) { need(m, f.in[m] * runs, depth + 1); }); return; }
            let e = elFor(k);
            if (e) { let runs = Math.ceil(n / (e.out[k] || 1)); wait.el += runs * IND_EL_TIME; Object.keys(e.in).forEach(function (m) { need(m, e.in[m] * runs, depth + 1); }); return; }
            raw[k] = (raw[k] || 0) + n;
        };
        let goal = { eng_kero: 2, eng_h2: 1, tank_fuel: 4, capsule: 1, fairing: 1, dev_pad: 1, kerosene: 20, tank_lox: 20, tank_lh2: 20 };
        Object.keys(goal).forEach(function (k) { need(k, goal[k], 0); });
        let total = 0; Object.keys(raw).forEach(function (k) { total += raw[k]; });
        return { raw: raw, wait: wait, total: total, pace: { cook: IND_PACE.cook, el: IND_PACE.el, on: IND_PACE.on } };
    });
    const keys = Object.keys(out.raw).sort((a, b) => out.raw[b] - out.raw[a]);
    console.log('生料合计', out.total, '份，共', keys.length, '种');
    console.log(keys.slice(0, 25).map(k => k + ' ' + out.raw[k]).join('，'));
    const gather = out.total / 4 * 3, trips = Math.ceil(out.total / (36 * 50)), walk = trips * 2 * 200 / 7;
    const cookMul = out.pace.on ? out.pace.cook : 1;
    const t = { 采集: gather, 跑路: walk, 合成: out.wait.craft, 烧制和炼: out.wait.furn / cookMul, 电解: out.wait.el };
    let sum = 0; Object.keys(t).forEach(k => { sum += t[k]; console.log(k, Math.round(t[k] / 60), '分钟'); });
    console.log('合计约', Math.round(sum / 60), '分钟（还没算：找矿、盖房、过冬、吃喝、犯错）');
    await b.close(); srv.close();
});
