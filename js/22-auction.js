// ══════════════ 拍卖行：第一步，数据和规则（没有界面）══════════════
// 物品表和图鉴、箱子生成、仓库和挂机、角色和任务解锁、破产金、存档。
// 界面和动画是第二步，大厅按钮先不放。规则以 docs/queue-code1.md 第 2 条为准。
const AU_COLS = 20, AU_ROWS = 8;                 // 一箱固定 8 行 20 列
const AU_QN = ['灰', '白', '绿', '蓝', '紫', '金', '红'];
const AU_QCOL = ['#9e9e9e', '#eceff1', '#66bb6a', '#42a5f5', '#ab47bc', '#ffb300', '#e53935'];
const AU_QRANGE = [[100, 400], [300, 1500], [1000, 5000], [4000, 20000], [15000, 80000], [60000, 400000], [300000, 2000000]];
const AU_MIN_VALUE = 100, AU_BOX_CAP = 20000000;
// 轮廓：用字符串行画，# 是占格。长方形 1×1 到 4×6，再加 L、T、U 这类怪形状
const AU_ODD = [
    ['#.', '#.', '##'], ['.#', '.#', '##'], ['###', '.#.'], ['###', '.#.', '.#.'], ['#.#', '###'], ['##.', '.##'], ['.##', '##.'],
    ['#..', '###'], ['..#', '###'], ['####', '#...'], ['####', '...#'], ['.#.', '###', '.#.'], ['##', '#.', '#.', '#.'], ['#.#', '#.#', '###']
];
function auRect(a, b) { let r = []; for (let i = 0; i < a; i++) r.push('#'.repeat(b)); return r; }
const AU_SHAPES = (function () { let s = []; for (let a = 1; a <= 4; a++) for (let b = 1; b <= 6; b++) s.push(auRect(a, b)); return s.concat(AU_ODD); })();
function auCells(shape) { let n = 0; shape.forEach(function (r) { for (let i = 0; i < r.length; i++) if (r[i] === '#') n++; }); return n; }
// 每件东西：[名字, 品质 0-6, 轮廓序号, 系列, 画法]
const AU_SERIES = ['猫咪王朝', '深海宝藏', '太空垃圾', '古城遗迹', '乐园怀旧'];
const AU_EMBLEMS = ['circle', 'ring', 'diamond', 'star', 'cross', 'crown', 'wave', 'bolt', 'leaf', 'gear', 'heart', 'moon'];
const AU_DEF = [
    ['破铁罐', 0, 0, null, 'ring'], ['旧报纸', 0, 4, null, 'wave'], ['断铅笔', 0, 6, null, 'bolt'], ['碎瓷片', 0, 11, null, 'diamond'], ['空瓶子', 0, 5, null, 'circle'], ['烂雨伞', 0, 13, null, 'moon'],
    ['旧闹钟', 1, 7, null, 'ring'], ['铁勺', 1, 12, null, 'moon'], ['竹篮子', 1, 14, null, 'wave'], ['搪瓷杯', 1, 8, null, 'circle'], ['旧课本', 1, 15, null, 'cross'], ['木梳子', 1, 18, null, 'gear'], ['铜钥匙', 1, 24, null, 'bolt'],
    ['老收音机', 2, 16, null, 'gear'], ['皮手套', 2, 25, null, 'leaf'], ['银戒指', 2, 1, null, 'ring'], ['铜烛台', 2, 26, null, 'bolt'], ['旧相机', 2, 20, null, 'circle'], ['铁皮玩具', 2, 27, null, 'star'], ['蓝花碗', 2, 9, null, 'leaf'],
    ['青瓷瓶', 3, 17, null, 'leaf'], ['黄铜望远镜', 3, 29, null, 'ring'], ['老怀表', 3, 21, null, 'circle'], ['绣花屏风', 3, 28, null, 'wave'], ['玉镯子', 3, 22, null, 'ring'], ['古地图', 3, 32, null, 'cross'],
    ['琉璃盏', 4, 30, null, 'diamond'], ['青铜鼎', 4, 31, null, 'gear'], ['翡翠白菜', 4, 33, null, 'leaf'], ['唐三彩马', 4, 34, null, 'moon'], ['珐琅钟', 4, 35, null, 'ring'], ['骨瓷棋盘', 4, 36, null, 'cross'],
    ['金猫摆件', 5, 37, 0, 'heart'], ['猫王冠', 5, 38, 0, 'crown'], ['猫玉玺', 6, 39, 0, 'star'], ['九命龙椅', 6, 40, 0, 'crown'],
    ['珍珠贝', 5, 41, 1, 'circle'], ['珊瑚杖', 5, 42, 1, 'wave'], ['海神三叉戟', 6, 43, 1, 'bolt'], ['沉船金箱', 6, 44, 1, 'diamond'],
    ['卫星残片', 5, 45, 2, 'gear'], ['宇航头盔', 5, 46, 2, 'circle'], ['月球样本', 6, 47, 2, 'moon'], ['飞船核心', 6, 48, 2, 'star'],
    ['石碑拓片', 5, 49, 3, 'cross'], ['黄金面具', 5, 50, 3, 'heart'], ['祭司权杖', 6, 51, 3, 'bolt'], ['太阳神像', 6, 52, 3, 'star'],
    ['像素游戏机', 5, 10, 4, 'gear'], ['水晶光盘', 5, 2, 4, 'ring'], ['古董街机', 6, 53, 4, 'diamond'], ['传说卡带', 6, 3, 4, 'crown']
];
// 特效道具：开箱以后统一结算，值 100 上下
const AU_FX = [
    { id: 'fx_gold', name: '点金石', desc: '箱里随机一件升一档', shape: 0, emb: 'star' },
    { id: 'fx_luck', name: '幸运符', desc: '每件有小机会升一档', shape: 1, emb: 'leaf' },
    { id: 'fx_spray', name: '掉漆喷雾', desc: '箱里随机一件降一档', shape: 6, emb: 'wave' },
    { id: 'fx_hammer', name: '估价锤', desc: '某个品质的东西都涨三成', shape: 12, emb: 'bolt' },
    { id: 'fx_cert', name: '鉴定证书', desc: '箱里最贵那件价值翻倍', shape: 7, emb: 'cross' }
];
function auQBase(q, cells) { let r = AU_QRANGE[q], t = (cells - 1) / 23; return Math.round(r[0] + (r[1] - r[0]) * (0.1 + 0.8 * t)); }
const AU_ITEMS = (function () {
    let a = AU_DEF.map(function (d, i) {
        let shape = AU_SHAPES[d[2] % AU_SHAPES.length], cells = auCells(shape), base = auQBase(d[1], cells);
        return { id: 'it' + i, name: d[0], q: d[1], shape: shape, cells: cells, vmin: Math.max(AU_MIN_VALUE, Math.round(base * 0.8)), vmax: Math.max(AU_MIN_VALUE + 1, Math.round(base * 1.2)), series: d[3], emb: d[4], hue: (i * 47) % 360 };
    });
    AU_FX.forEach(function (f) { let shape = AU_SHAPES[f.shape], cells = auCells(shape); a.push({ id: f.id, name: f.name, q: 0, shape: shape, cells: cells, vmin: 100, vmax: 120, series: null, emb: f.emb, hue: 50, fx: true, desc: f.desc }); });
    return a;
})();
const AU_BY_ID = (function () { let m = {}; AU_ITEMS.forEach(function (i) { m[i.id] = i; }); return m; })();
// 场次。bid: shout 喊价 / round 每轮出价；blind 不亮价
const AU_SITES = [
    { key: 'flea', name: '跳蚤市场', bid: 'shout', tier: '低', need: 0, entry: 0, maxVal: 5000, maxQ: 3, start: 100, steps: [50, 100, 200], info: [0, 0], crush: 0 },
    { key: 'junk', name: '废品回收场', bid: 'shout', tier: '低', need: 2000, entry: 200, maxVal: 10000, maxQ: 4, start: 300, steps: [100, 200, 500], info: [0], crush: 0 },
    { key: 'normal', name: '普通拍卖会', bid: 'shout', tier: '中', need: 10000, entry: 1000, maxVal: 50000, maxQ: 4, start: 1000, steps: [500, 1000, 2000], info: [0, 0, 0], crush: 0 },
    { key: 'fast', name: '快拍场', bid: 'round', tier: '中', need: 20000, entry: 2000, maxVal: 100000, maxQ: 5, rounds: 1, info: [1], crush: 0 },
    { key: 'blind', name: '盲盒场', bid: 'round', blind: true, tier: '中', need: 40000, entry: 4000, maxVal: 200000, maxQ: 5, rounds: 3, info: [], crush: 2.5 },
    { key: 'antique', name: '古董场', bid: 'round', tier: '中高', need: 100000, entry: 10000, maxVal: 500000, maxQ: 5, rounds: 4, info: [1, 3], crush: 2 },
    { key: 'jewel', name: '珠宝场', bid: 'round', tier: '中高', need: 200000, entry: 20000, maxVal: 1000000, maxQ: 6, rounds: 4, info: [2, 3], crush: 2 },
    { key: 'lux', name: '豪华拍卖会', bid: 'round', tier: '高', need: 1000000, entry: 100000, maxVal: 5000000, maxQ: 6, rounds: 4, info: [1, 2, 3], crush: 1.8 },
    { key: 'black', name: '黑市', bid: 'round', blind: true, tier: '极高', need: 3000000, entry: 300000, maxVal: 15000000, maxQ: 6, rounds: 5, info: [3], crush: 1.6 },
    { key: 'night', name: '传说夜场', bid: 'round', blind: true, tier: '极高', need: 4000000, entry: 400000, maxVal: 20000000, maxQ: 6, rounds: 5, info: [1, 3, 5], crush: 1.5 }
];
function auSite(key) { return AU_SITES.filter(function (s) { return s.key === key; })[0]; }
function auRng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 一箱：8 行 20 列，东西不转方向。总值不超过场次上限，品质不超过场次上限，每件不低于 100
function auGenBox(siteKey, seed) {
    let site = auSite(siteKey), rnd = auRng(seed), grid = []; for (let r = 0; r < AU_ROWS; r++) grid.push(new Array(AU_COLS).fill(null));
    let tierBias = Math.min(1, site.maxVal / 2000000);
    let pickQ = function () {
        let w = []; for (let q = 0; q <= site.maxQ; q++) w.push(Math.pow(0.5 + 0.9 * tierBias, q) * Math.pow(0.45, q) * (q === 0 ? 1.4 : 1));
        let t = w.reduce(function (a, b) { return a + b; }, 0) * rnd(), q = 0; while (q < w.length - 1 && t > w[q]) { t -= w[q]; q++; } return q;
    };
    let items = [], total = 0, target = 8 + Math.floor(rnd() * 14), tries = 0;
    let fits = function (it, r0, c0) {
        for (let r = 0; r < it.shape.length; r++) for (let c = 0; c < it.shape[r].length; c++) if (it.shape[r][c] === '#') { let rr = r0 + r, cc = c0 + c; if (rr >= AU_ROWS || cc >= AU_COLS || grid[rr][cc]) return false; }
        return true;
    };
    while (items.length < target && tries++ < 400) {
        let q = pickQ(), pool = AU_ITEMS.filter(function (i) { return !i.fx && i.q === q; }); if (rnd() < 0.12) pool = AU_FX.map(function (f) { return AU_BY_ID[f.id]; });
        let it = pool[Math.floor(rnd() * pool.length)], v = Math.round(it.vmin + (it.vmax - it.vmin) * rnd());
        if (total + v > site.maxVal) continue;
        let r0 = Math.floor(rnd() * AU_ROWS), c0 = Math.floor(rnd() * AU_COLS);
        if (!fits(it, r0, c0)) continue;
        for (let r = 0; r < it.shape.length; r++) for (let c = 0; c < it.shape[r].length; c++) if (it.shape[r][c] === '#') grid[r0 + r][c0 + c] = items.length;
        items.push({ id: it.id, r: r0, c: c0, v: v, q: it.q }); total += v;
    }
    return { site: siteKey, seed: seed, items: items, total: total };
}
// 结算：先算升降档，再算涨价和翻倍。返回每件结算后的值和一份说明
function auSettleBox(box, rnd) {
    rnd = rnd || auRng(box.seed ^ 0x9e3779b9);
    let rows = box.items.map(function (e, i) { return { i: i, id: e.id, q: e.q, v: e.v, notes: [] }; });
    let real = rows.filter(function (r) { return !AU_BY_ID[r.id].fx; });
    let shift = function (r, d) {
        let q2 = Math.max(0, Math.min(6, r.q + d)); if (q2 === r.q) return;
        let a = AU_QRANGE[r.q], b = AU_QRANGE[q2], t = (r.v - a[0]) / Math.max(1, a[1] - a[0]);
        r.v = Math.max(AU_MIN_VALUE, Math.round(b[0] + (b[1] - b[0]) * Math.max(0, Math.min(1, t)))); r.q = q2; r.notes.push(d > 0 ? '升一档' : '降一档');
    };
    let has = function (id) { return rows.some(function (r) { return r.id === id; }); };
    rows.filter(function (r) { return r.id === 'fx_gold'; }).forEach(function () { if (real.length) shift(real[Math.floor(rnd() * real.length)], 1); });
    rows.filter(function (r) { return r.id === 'fx_luck'; }).forEach(function () { real.forEach(function (r) { if (rnd() < 0.15) shift(r, 1); }); });
    rows.filter(function (r) { return r.id === 'fx_spray'; }).forEach(function () { if (real.length) shift(real[Math.floor(rnd() * real.length)], -1); });
    rows.filter(function (r) { return r.id === 'fx_hammer'; }).forEach(function () { if (!real.length) return; let q = real[Math.floor(rnd() * real.length)].q; real.forEach(function (r) { if (r.q === q) { r.v = Math.round(r.v * 1.3); r.notes.push('涨三成'); } }); });
    if (has('fx_cert') && real.length) { let top = real.reduce(function (a, b) { return b.v > a.v ? b : a; }); top.v *= 2; top.notes.push('翻倍'); }
    let sum = rows.reduce(function (a, r) { return a + r.v; }, 0);
    return { rows: rows, total: sum };
}
// ── 存档：gState.au ──
function auState() {
    if (!gState.au || typeof gState.au !== 'object') gState.au = {};
    let a = gState.au, d = { assets: 2000, wh: [], store: [], lastClaim: 0, games: 0, boxes: 0, bestGain: 0, totalGain: 0, goldRed: 0, cols: 12, roles: ['appraiser', 'counter'], bankDay: 0, bankN: 0, seen: {}, series: {}, lastSite: '', lastLoss: 0 };
    Object.keys(d).forEach(function (k) { if (!(k in a)) a[k] = d[k]; });
    return a;
}
function auCols() { return Math.min(30, auState().cols); }
// ── 仓库：8 行 × cols 列，金红自动找空位，摆不下进库房；可转方向 ──
function auRot(shape, rot) {
    let g = shape.map(function (r) { return r.split(''); });
    for (let k = 0; k < (rot & 3); k++) { let h = g.length, w = g[0].length, n = []; for (let c = 0; c < w; c++) { let row = []; for (let r = h - 1; r >= 0; r--) row.push(g[r][c]); n.push(row); } g = n; }
    return g.map(function (r) { return r.join(''); });
}
function auWhGrid() {
    let a = auState(), cols = auCols(), g = []; for (let r = 0; r < AU_ROWS; r++) g.push(new Array(cols).fill(-1));
    a.wh.forEach(function (p, i) { let sh = auRot(AU_BY_ID[p.id].shape, p.rot || 0); for (let r = 0; r < sh.length; r++) for (let c = 0; c < sh[r].length; c++) if (sh[r][c] === '#' && p.r + r < AU_ROWS && p.c + c < cols) g[p.r + r][p.c + c] = i; });
    return g;
}
function auCanPlace(id, r0, c0, rot, ignore) {
    let cols = auCols(), g = auWhGrid(), sh = auRot(AU_BY_ID[id].shape, rot || 0);
    for (let r = 0; r < sh.length; r++) for (let c = 0; c < sh[r].length; c++) if (sh[r][c] === '#') { let rr = r0 + r, cc = c0 + c; if (rr >= AU_ROWS || cc >= cols || rr < 0 || cc < 0) return false; if (g[rr][cc] !== -1 && g[rr][cc] !== ignore) return false; }
    return true;
}
function auAutoPlace(id) {
    let a = auState(), cols = auCols();
    for (let rot = 0; rot < 4; rot++) for (let c = 0; c < cols; c++) for (let r = 0; r < AU_ROWS; r++) if (auCanPlace(id, r, c, rot)) { a.wh.push({ id: id, r: r, c: c, rot: rot }); return true; }
    a.store.push(id); return false;
}
// 金红东西进仓库：自动摆，摆不下进库房；顺带记图鉴、系列、解锁行数
function auStash(id) {
    let a = auState(), it = AU_BY_ID[id]; if (!it || it.q < 5 || it.fx) return;
    if (it.q === 5 && !a.firstGold) { a.firstGold = 1; a.cols++; }
    if (it.q === 6 && !a.firstRed) { a.firstRed = 1; a.cols++; }
    a.goldRed++; a.seen[id] = 1;
    if (it.series !== null && it.series !== undefined) {
        a.series[it.series] = a.series[it.series] || {}; a.series[it.series][id] = 1;
        if (Object.keys(a.series[it.series]).length >= 4 && !(a.serDone || {})[it.series]) { a.serDone = a.serDone || {}; a.serDone[it.series] = 1; a.cols++; }
    }
    auAutoPlace(id); a.cols = Math.min(30, a.cols);
}
// ── 挂机：价值越高越多，离线最多 8 小时，同一件摆两个不叠加；系列摆够 2、3、全套各加一截 ──
const AU_IDLE_MAX_H = 8, AU_SER_BONUS = { 2: 0.1, 3: 0.25, 4: 0.5 };
function auIdlePerHour() {
    let a = auState(), seen = {}, per = {}, sum = 0;
    a.wh.forEach(function (p) { if (seen[p.id]) return; seen[p.id] = 1; let it = AU_BY_ID[p.id]; per[p.id] = Math.round((it.vmin + it.vmax) / 2 * 0.004); });
    let ser = {}; Object.keys(seen).forEach(function (id) { let s = AU_BY_ID[id].series; if (s !== null && s !== undefined) ser[s] = (ser[s] || 0) + 1; });
    Object.keys(per).forEach(function (id) { let s = AU_BY_ID[id].series, b = (s !== null && s !== undefined) ? (AU_SER_BONUS[ser[s]] || 0) : 0; sum += per[id] * (1 + b); });
    return Math.round(sum);
}
function auIdleClaim(now) {
    let a = auState(); now = now || Date.now();
    if (!a.lastClaim) { a.lastClaim = now; return 0; }
    let h = Math.max(0, Math.min(AU_IDLE_MAX_H, (now - a.lastClaim) / 3600000)), g = Math.floor(auIdlePerHour() * h);
    a.lastClaim = now; a.assets += g; return g;
}
// ── 角色：只给信息；两个一开始有，别的做任务解锁 ──
const AU_ROLES = [
    { key: 'appraiser', name: '鉴定师', info: '开拍亮出一件东西的轮廓和品质', task: '一开始就有', ok: function () { return true; }, prog: function () { return [1, 1]; } },
    { key: 'counter', name: '清点员', info: '开拍知道一共几件、空格多少', task: '一开始就有', ok: function () { return true; }, prog: function () { return [1, 1]; } },
    { key: 'measurer', name: '测量员', info: '开拍亮出最大那件的轮廓', task: '打满 5 局', ok: function (a) { return a.games >= 5; }, prog: function (a) { return [a.games, 5]; } },
    { key: 'valuer', name: '估价师', info: '开拍知道总价值的大概范围', task: '一局赚到 5000', ok: function (a) { return a.bestGain >= 5000; }, prog: function (a) { return [a.bestGain, 5000]; } },
    { key: 'detective', name: '侦探', info: '每轮看到一只 AI 的卡亮了什么', task: '拍下 10 箱', ok: function (a) { return a.boxes >= 10; }, prog: function (a) { return [a.boxes, 10]; } },
    { key: 'finder', name: '寻宝猫', info: '开拍知道有没有金红', task: '仓库进 1 件金红', ok: function (a) { return a.goldRed >= 1; }, prog: function (a) { return [a.goldRed, 1]; } },
    { key: 'scanner', name: '扫描员', info: '开拍亮出一块 3×3', task: '一共赚到 5 万', ok: function (a) { return a.totalGain >= 50000; }, prog: function (a) { return [a.totalGain, 50000]; } },
    { key: 'collector', name: '收藏家', info: '开拍知道箱子里有哪些系列', task: '仓库进 5 件金红', ok: function (a) { return a.goldRed >= 5; }, prog: function (a) { return [a.goldRed, 5]; } },
    { key: 'veteran', name: '老江湖', info: '开拍知道每只 AI 的性格', task: '打满 30 局', ok: function (a) { return a.games >= 30; }, prog: function (a) { return [a.games, 30]; } }
];
function auRoleUnlocked(key) { let a = auState(), r = AU_ROLES.filter(function (x) { return x.key === key; })[0]; return !!r && r.ok(a); }
function auRoleList() { let a = auState(); return AU_ROLES.map(function (r) { let p = r.prog(a); return { key: r.key, name: r.name, info: r.info, task: r.task, done: r.ok(a), have: Math.min(p[0], p[1]), need: p[1] }; }); }
// ── 一局打完：记账。won 为拍下了这一箱，paid 是出价，result 是 auSettleBox 的返回 ──
function auFinishGame(siteKey, box, won, paid) {
    let a = auState(), site = auSite(siteKey), gain = -site.entry;
    let res = null;
    if (won) { res = auSettleBox(box); gain = res.total - paid - site.entry; a.boxes++; }
    a.assets = Math.max(0, a.assets + gain); a.games++;
    if (gain > 0) { a.totalGain += gain; if (gain > a.bestGain) a.bestGain = gain; }
    a.lastSite = siteKey; a.lastLoss = gain < 0 ? -gain : 0;
    if (a.games % 5 === 0) a.cols = Math.min(30, a.cols + 1);
    if (won) box.items.forEach(function (e) { a.seen[e.id] = 1; if (e.q >= 5 && !AU_BY_ID[e.id].fx) auStash(e.id); });
    saveProgress();
    return { gain: gain, res: res };
}
// ── 破产金：只补亏的一半，最多入场的 5 倍，每天 3 次；跳蚤市场免费不触发 ──
function auBankruptOffer(siteKey) {
    let a = auState(), site = auSite(siteKey), day = localDayNum();
    if (!site || site.entry <= 0 || a.lastSite !== siteKey || !a.lastLoss || a.assets >= site.need) return 0;
    if (a.bankDay !== day) { a.bankDay = day; a.bankN = 0; }
    if (a.bankN >= 3) return 0;
    return Math.min(Math.floor(a.lastLoss / 2), site.entry * 5);
}
function auBankruptClaim(siteKey) {
    let g = auBankruptOffer(siteKey); if (g <= 0) return 0;
    let a = auState(); a.assets += g; a.bankN++; a.lastLoss = 0; saveProgress(); return g;
}

// ── 样子：每件东西用 canvas 画出来（轮廓按品质上色，再画一个它自己的徽记）──
function auDrawItem(ctx, it, x, y, cell) {
    let col = AU_QCOL[it.q], dark = 'hsl(' + it.hue + ',45%,30%)', light = 'hsl(' + it.hue + ',70%,72%)';
    for (let r = 0; r < it.shape.length; r++) for (let c = 0; c < it.shape[r].length; c++) if (it.shape[r][c] === '#') {
        ctx.fillStyle = col; ctx.fillRect(x + c * cell, y + r * cell, cell - 1, cell - 1);
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + c * cell, y + r * cell, cell - 1, Math.max(2, cell * 0.2));
    }
    let w = it.shape[0].length * cell, h = it.shape.length * cell, cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h) * 0.32;
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = light; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.5, s * 0.14);
    let poly = function (pts) { ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0] * s, p[1] * s); else ctx.moveTo(p[0] * s, p[1] * s); }); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    switch (it.emb) {
        case 'circle': ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill(); ctx.stroke(); break;
        case 'ring': ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, 7); ctx.stroke(); break;
        case 'diamond': poly([[0, -1], [0.8, 0], [0, 1], [-0.8, 0]]); break;
        case 'star': { let p = []; for (let k = 0; k < 10; k++) { let a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 0.45 : 1; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } poly(p); break; }
        case 'cross': poly([[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]]); break;
        case 'crown': poly([[-1, 0.7], [-1, -0.6], [-0.45, 0], [0, -0.8], [0.45, 0], [1, -0.6], [1, 0.7]]); break;
        case 'wave': ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(-s / 2, -s, 0, 0); ctx.quadraticCurveTo(s / 2, s, s, 0); ctx.stroke(); break;
        case 'bolt': poly([[0.2, -1], [-0.6, 0.1], [-0.05, 0.1], [-0.25, 1], [0.65, -0.2], [0.05, -0.2]]); break;
        case 'leaf': ctx.beginPath(); ctx.moveTo(-s, s); ctx.quadraticCurveTo(-s, -s, s, -s); ctx.quadraticCurveTo(s, s, -s, s); ctx.fill(); ctx.stroke(); break;
        case 'gear': for (let k = 0; k < 8; k++) { ctx.save(); ctx.rotate(k * Math.PI / 4); ctx.fillRect(-s * 0.15, -s * 1.05, s * 0.3, s * 0.45); ctx.restore(); } ctx.beginPath(); ctx.arc(0, 0, s * 0.75, 0, 7); ctx.fill(); ctx.stroke(); break;
        case 'heart': ctx.beginPath(); ctx.moveTo(0, s * 0.9); ctx.bezierCurveTo(-s * 1.3, 0, -s * 0.8, -s * 1.1, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.8, -s * 1.1, s * 1.3, 0, 0, s * 0.9); ctx.fill(); ctx.stroke(); break;
        default: ctx.beginPath(); ctx.arc(0, 0, s, 0.5, 5.8); ctx.stroke();   // moon
    }
    ctx.restore();
}
// ── 图鉴：随时能开。每件写名字、品质、价值区间、轮廓、样子、系列，见过的标出来 ──
function auCatalogOpen() {
    if (document.getElementById('au-cat')) return;
    let a = auState(), d = document.createElement('div'); d.id = 'au-cat';
    d.style.cssText = 'position:fixed; inset:0; z-index:90; background:rgba(8,10,20,.92); color:#e8ecfb; overflow:auto; padding:14px; font:14px/1.5 system-ui,sans-serif;';
    let h = '<div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;"><b style="font-size:18px;">图鉴</b><span style="color:#9aa6cf;">见过 ' + Object.keys(a.seen).length + ' / ' + AU_ITEMS.length + '</span><button id="au-cat-x" style="margin-left:auto; padding:8px 16px; border:none; border-radius:8px; background:#ffc857; font-weight:bold;">关闭</button></div><div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px;">';
    AU_ITEMS.forEach(function (it, i) {
        h += '<div style="background:#1a2244; border-radius:10px; padding:8px; opacity:' + (a.seen[it.id] ? 1 : 0.8) + ';"><canvas id="au-c' + i + '" width="' + (it.shape[0].length * 18 + 4) + '" height="' + (it.shape.length * 18 + 4) + '"></canvas><div><b>' + it.name + '</b>' + (a.seen[it.id] ? '　见过' : '') + '</div><div style="font-size:12px; color:' + AU_QCOL[it.q] + ';">' + AU_QN[it.q] + (it.fx ? '　特效' : '') + (it.series !== null ? '　' + AU_SERIES[it.series] : '') + '</div><div style="font-size:12px; color:#9aa6cf;">' + it.vmin + ' 到 ' + it.vmax + '　' + it.shape.length + ' 行 ' + it.shape[0].length + ' 列 ' + it.cells + ' 格</div>' + (it.desc ? '<div style="font-size:12px;">' + it.desc + '</div>' : '') + '</div>';
    });
    d.innerHTML = h + '</div>'; document.body.appendChild(d);
    AU_ITEMS.forEach(function (it, i) { let cv = document.getElementById('au-c' + i); if (cv) auDrawItem(cv.getContext('2d'), it, 2, 2, 18); });
    let close = function () { if (d.parentNode) d.parentNode.removeChild(d); removeEventListener('keydown', esc, true); };
    let esc = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', esc, true);
    document.getElementById('au-cat-x').onclick = close;
}
