// ══════════════ 拍卖行：第二步，界面和玩法流程 ══════════════
// 数据、结算、仓库、角色、破产金在 js/22-auction.js。这里是一整屏的界面：选角色选场次、拍卖、开箱动画、仓库。
// 规则以 docs/queue-code1.md 第 2 条为准。手机和电脑都能点，系统要求减少动画时全部直接出结果。
var auRoot = null, AUG = null, auTab = 'ven', auNote = '', auTm = [], auShown = null;
const AUI_TIER = [0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 3, 5];   // 每个场次摆哪一档信息卡的权重行
const AUI_TIERW = [[75, 22, 3], [60, 32, 8], [45, 40, 15], [35, 42, 23], [25, 45, 30], [20, 45, 35]];
const AUI_TN = ['普通', '精良', '珍贵'];
const AUI_AIN = ['小橘', '阿灰', '奶糖'], AUI_PERS = ['稳健', '冲动', '抠门', '托儿'];
const AUI_CRY_SEC = 6;
const AUI_CSS = '.au{--bg:#fff;--ink:#16130f;--mute:#6b645b;--line:#e4dfd7;--panel:#f6f3ee;--crate:#1d1a17;--cell:#2c2824;--acc:#ff5b1f;--good:#178a48;--bad:#cf3424;--notebg:#fff1e9;--mdbg:#ffe3d6;--mdfg:#a8380b;position:fixed;inset:0;z-index:70;background:var(--bg);color:var(--ink);overflow:auto;font:16px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;-webkit-tap-highlight-color:transparent}' +
    '.au *{box-sizing:border-box;min-width:0}.au .wrap{max-width:1100px;margin:0 auto;padding:12px 16px 40px}' +
    '.au header{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-bottom:10px}.au h1{font-size:28px;line-height:1.05;margin:0;font-weight:900}' +
    '.au .money{margin-left:auto;text-align:right;line-height:1.1}.au .money b{font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}.au .money span{display:block;font-size:12px;color:var(--mute)}' +
    '.au .tabs{display:flex;gap:6px;width:100%;flex-wrap:wrap}.au button{font:inherit;color:inherit;cursor:pointer;border:1.5px solid var(--line);background:var(--panel);border-radius:12px;padding:8px 14px;min-height:44px}' +
    '.au button:disabled{opacity:.45;cursor:not-allowed}.au button.on,.au button.main{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:800}' +
    '.au .note{background:var(--notebg);border-left:4px solid var(--acc);padding:8px 12px;border-radius:8px;margin:0 0 12px;font-size:15px}.au h2{font-size:19px;margin:16px 0 8px}.au h3{margin:0 0 8px;font-size:17px}.au .mute{color:var(--mute);font-size:14px}' +
    '.au .tier{font-size:12px;font-weight:700;border-radius:20px;padding:1px 9px;background:var(--line);white-space:nowrap}.au .md{background:var(--mdbg);color:var(--mdfg)}' +
    '.au .ven{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,160px),1fr));gap:10px}.au .ven button,.au .chars button{text-align:left;display:grid;gap:4px;padding:10px;border-radius:14px}.au .ven b{font-size:17px}' +
    '.au .lvl{display:flex;gap:2px}.au .lvl i{width:14px;height:5px;border-radius:3px;background:var(--line)}.au .lvl i.f{background:var(--acc)}' +
    '.au .chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));gap:8px}.au .chars small{font-size:12px;opacity:.85}.au .bar{height:5px;border-radius:3px;background:var(--line);overflow:hidden}.au .bar i{display:block;height:100%;background:var(--acc)}' +
    '.au details{background:var(--panel);border-radius:12px;padding:10px 14px;margin:10px 0}.au summary{cursor:pointer;font-weight:800}.au ul,.au ol{margin:6px 0 2px;padding-left:20px}.au li{margin:2px 0;font-size:15px}' +
    '.au .ahead{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-bottom:10px}.au .ahead b{font-size:20px}.au .ahead .sp{margin-left:auto}' +
    '.au .seats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:16px 0 10px}.au .seat{position:relative;background:var(--panel);border-radius:16px;padding:8px 4px;text-align:center;border:2px solid transparent}.au .seat.me{border-color:var(--acc)}' +
    '.au .seat svg.cat{width:52px;height:50px;display:block;margin:2px auto 0}.au .seat .nm{font-weight:800;font-size:14px}.au .seat .ch{font-size:12px;color:var(--mute)}' +
    '.au .paddle{display:inline-block;margin-top:4px;background:#fff;color:#16130f;border:2px solid #16130f;border-radius:10px;padding:1px 8px;font-weight:900;font-size:14px;white-space:nowrap}.au .paddle.r1{background:var(--acc);border-color:var(--acc);color:#fff}.au .paddle.no{opacity:.5}' +
    '.au .seat .rk{position:absolute;top:6px;right:8px;font-size:12px;font-weight:900;color:var(--acc)}.au .seat .lc{font-size:11px;line-height:1.3;color:var(--mute);margin-top:4px;overflow:hidden;max-height:2.6em}' +
    '.au .bub{position:absolute;left:50%;top:-14px;transform:translateX(-50%);background:var(--acc);color:#fff;font-weight:900;font-size:13px;padding:2px 10px;border-radius:12px;white-space:nowrap;z-index:3;animation:aubub 1.4s ease-out both}' +
    '.au .raise{animation:auraise .5s ease-out}' +
    '.au .boxw{position:relative;border-radius:14px;overflow:hidden}.au .box{display:grid;grid-template-columns:16px repeat(30,minmax(0,1fr));gap:1px;background:var(--crate);padding:5px 5px 5px 2px}' +
    '.au .box .c{aspect-ratio:1;background:var(--cell);border-radius:1px}.au .box .lb{font-size:9px;color:#8d867c;text-align:center;line-height:12px;white-space:nowrap}.au .box .lb.hit{color:var(--acc);font-weight:800}' +
    '.au .c.emp{background:repeating-linear-gradient(45deg,#24211e 0 3px,#34302a 3px 6px)}.au .c.out{background:#4a453e;cursor:pointer}.au .c.k{cursor:pointer}.au .c.qd,.au i.qd{background:linear-gradient(135deg,#4a90d9,#9fd8ff 35%,#ffffff 50%,#9fd8ff 65%,#4a90d9);background-size:220% 220%;animation:aubgd 2.4s linear infinite}.au .c.qs,.au i.qs{background:linear-gradient(120deg,#69f0ae,#18ffff,#b388ff,#ff80ab,#18ffff,#69f0ae);background-size:300% 300%;animation:aubgs 2.4s linear infinite;filter:brightness(1.25) saturate(1.3)}@keyframes aubgd{0%{background-position:0 0}100%{background-position:220% 220%}}@keyframes aubgs{0%{background-position:0 50%}100%{background-position:300% 50%}}.au svg.qd{filter:drop-shadow(0 0 3px #9fd8ff)}.au svg.qs{filter:drop-shadow(0 0 4px #fff) drop-shadow(0 0 7px #18ffff) brightness(1.2)}.au .aus{transform-box:fill-box;transform-origin:center;animation:ausp 1.3s ease-in-out infinite}.au .aug{animation:aug 0.9s steps(2) infinite}@keyframes ausp{0%,100%{opacity:0;transform:scale(.2)}50%{opacity:1;transform:scale(1.2)}}@keyframes aug{0%{opacity:.1}50%{opacity:1}100%{opacity:.2}}.au .box.spot .c{filter:brightness(.3)}.au .box.spot .ico{filter:brightness(.35)}.au .box.spot .ico.spi{filter:none;z-index:4}.au .box.spot .c.spl{filter:drop-shadow(0 0 10px #9fd8ff) brightness(1.4);z-index:3}.au .wh .c.qd{background-size:90px 90px;animation-name:aubgdw}.au .wh .c.qs{background-size:70px 70px;animation-name:aubgsw}@keyframes aubgdw{0%{background-position:0 0}100%{background-position:90px 90px}}@keyframes aubgsw{0%{background-position:0 0}100%{background-position:70px 0}}.au .box.done{gap:0}.au .box.done .lb{visibility:hidden}.au .box.done .c{border-radius:0}.au .box.done .c.qd,.au .box.done .c.qs{animation:none;background:#101a28;filter:none}.au .ico svg{overflow:visible}.au .c.upg{animation:auupg 1.2s ease-out 1}@keyframes auupg{0%{filter:brightness(3) saturate(2);transform:scale(1.5);z-index:3}60%{filter:brightness(1.8);transform:scale(1.15)}100%{filter:none;transform:none}}' +
    '.au .ico{position:relative;pointer-events:none;z-index:2}.au .ico svg{position:absolute;left:0;top:0;width:100%;height:100%}' +
    '.au .lid{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#6b4a2b 0 22px,#5a3d23 22px 24px);border-bottom:6px solid #3d2a18;z-index:4;animation:aulid .7s ease-in both;pointer-events:none}' +
    '.au .stamp{position:absolute;left:50%;top:50%;font-size:clamp(32px,9vw,64px);font-weight:900;color:var(--acc);border:6px solid var(--acc);border-radius:14px;padding:0 24px;background:rgba(255,255,255,.92);pointer-events:none;letter-spacing:.1em;white-space:nowrap;z-index:5;animation:austamp 2.4s cubic-bezier(.2,1.3,.4,1) .5s both}.au .stamp.cr{color:#9b5cf6;border-color:#9b5cf6}' +
    '.au .legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--mute);margin:6px 0 0}.au .legend i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px}' +
    '.au .abody{display:grid;gap:12px;margin-top:12px}@media(min-width:760px){.au .abody{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}}' +
    '.au .panel{background:var(--panel);border-radius:16px;padding:12px}.au .cards3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
    '.au .card{text-align:left;display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:110px;border-width:2px;border-radius:14px;padding:10px;background:var(--bg);font-size:14px;line-height:1.35}.au .card small{font-size:12px;font-weight:900}.au .card .gl{height:6px;border-radius:3px}' +
    '.au .t0{border-color:#9b948a}.au .t1{border-color:#3b82f6}.au .t2{border-color:#e0a400}.au .t0 .gl{background:#9b948a}.au .t1 .gl{background:#3b82f6}.au .t2 .gl{background:linear-gradient(90deg,#f2b200,#ee3a35)}' +
    '.au .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.au .pad{display:grid;gap:10px}.au .padin{font:inherit;font-size:30px;font-weight:900;width:100%;padding:6px 12px;border:2px solid #16130f;border-radius:14px;background:#fff;color:#16130f;text-align:center;min-height:56px}' +
    '.au .chip{border-radius:20px;padding:6px 12px;min-height:40px;font-weight:700}.au .big{font-size:24px;font-weight:900;line-height:1.15}.au .price{font-size:40px;font-weight:900;line-height:1}' +
    '.au .cdw{height:10px;background:var(--line);border-radius:5px;overflow:hidden}.au #au-cdbar{height:100%;background:var(--acc);transition:width .2s linear}.au .incs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.au .incs button{font-size:18px;font-weight:900;padding:12px 4px;border-radius:16px;border-width:2px}' +
    '.au table{border-collapse:collapse;width:100%;font-size:14px}.au td,.au th{padding:4px 6px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.au td.n,.au th.n{text-align:right;white-space:nowrap}.au .q{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}' +
    '.au .sum{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:2px 16px;margin-top:8px}.au .sum b{text-align:right}.au .good{color:var(--good)}.au .bad{color:var(--bad)}' +
    '.au .whw{overflow-x:auto;max-width:640px}.au .wh{display:grid;gap:1px;background:var(--crate);padding:5px;border-radius:14px;width:max-content;min-width:100%}.au .wh .c{aspect-ratio:1;background:var(--cell)}.au .wh .c.it{cursor:pointer}' +
    '.au .store>div{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;background:var(--panel);border-radius:12px;padding:8px 10px;margin-bottom:6px}.au .split{display:grid;gap:16px}@media(min-width:760px){.au .split{grid-template-columns:minmax(0,420px) minmax(0,1fr)}}' +
    '.au .pop{animation:aupop .35s cubic-bezier(.2,1.4,.4,1) both}.au .deal{animation:audeal .45s ease-out both}.au .fadeup{animation:aufade .35s ease-out both}.au .shake{animation:aushake .3s}.au .bump{display:inline-block;animation:aubump .4s ease-out}.au .wbump{animation:aubump .4s ease-out}' +
    '@keyframes aupop{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}@keyframes audeal{from{transform:translateY(20px) rotateY(90deg);opacity:0}to{transform:none;opacity:1}}@keyframes aufade{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}' +
    '@keyframes aubump{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}@keyframes aushake{0%,100%{transform:none}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}@keyframes auraise{0%{transform:none}35%{transform:translateY(-12px) rotate(-6deg)}100%{transform:none}}' +
    '@keyframes aubub{0%{opacity:0;transform:translate(-50%,8px) scale(.6)}15%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-6px)}}' +
    '@keyframes aulid{0%{transform:none}30%{transform:translateY(-4%) rotate(-1deg)}100%{transform:translateY(-110%) rotate(-4deg);opacity:0}}' +
    '@keyframes austamp{0%{transform:translate(-50%,-50%) scale(3) rotate(-25deg);opacity:0}18%{transform:translate(-50%,-50%) scale(.92) rotate(-12deg);opacity:1}24%{transform:translate(-50%,-50%) scale(1) rotate(-12deg)}80%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-12deg)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.05) rotate(-12deg)}}' +
    '@media(prefers-reduced-motion:reduce){.au *{animation:none!important;transition:none!important}}';
let auClipN = 0;
const auRM = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const auFmt = function (n) { n = Math.round(n); if (n === 676767) return '676767'; let ng = n < 0; n = Math.abs(n); let s; if (n >= 1e4) { let v = n / 1e4; s = (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10) + ' 万'; } else s = String(n); return (ng ? '-' : '') + s; };
const auNice = function (x) { return x >= 1e5 ? Math.round(x / 1e3) * 1e3 : x >= 1e4 ? Math.round(x / 100) * 100 : x >= 1e3 ? Math.round(x / 10) * 10 : Math.round(x); };
const auRi = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }, auPick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
const auWpick = function (w) { let t = w.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * t; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
const auHex = function (n) { return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6); };
// 一件东西在箱子里占的格子（外框坐标）
function auItemCells(it) { let c = []; it.shape.forEach(function (r, i) { for (let j = 0; j < r.length; j++) if (r[j] === '#') c.push([i, j]); }); return c; }
// 钻石和极光钻的光效：星光一闪一闪，极光钻再加闪粉、彩色扫光。画在东西的画上面，不盖住画
function auLuxFx(it, w, h, cells, sup, rm, cid) {
    let seed = 7; for (let k = 0; k < it.name.length; k++) seed = (seed * 31 + it.name.charCodeAt(k)) >>> 0;
    let rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, o = '', f = function (v) { return (+v).toFixed(1); };
    let pos = function () { let c = cells[Math.floor(rnd() * cells.length)]; return [c[1] * 18 + 2 + rnd() * 14, c[0] * 18 + 2 + rnd() * 14]; };
    // 整件东西盖一层薄薄的色：钻石是冰蓝白霜，极光钻是流动的彩色，画还看得见
    o += '<defs><linearGradient id="' + cid + 't" x1="0" y1="0" x2="1" y2="1" spreadMethod="repeat">' + (sup ? '<stop offset="0" stop-color="#69f0ae"/><stop offset=".3" stop-color="#18ffff"/><stop offset=".6" stop-color="#b388ff"/><stop offset=".85" stop-color="#ff80ab"/><stop offset="1" stop-color="#69f0ae"/>' : '<stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#9fd8ff"/><stop offset="1" stop-color="#ffffff"/>') + (rm ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 0" dur="' + (sup ? '2.5s' : '4s') + '" repeatCount="indefinite"/>') + '</linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="url(#' + cid + 't)" fill-opacity="' + (sup ? '.42' : '.32') + '"/>';
    let ns = Math.min(sup ? 16 : 10, (sup ? 4 : 2) + cells.length * (sup ? 2 : 1)), cols = sup ? ['#69f0ae', '#18ffff', '#b388ff', '#ff80ab', '#e8fff5'] : ['#fff', '#e8f6ff', '#9fd8ff'];
    for (let k = 0; k < ns; k++) {
        let q = pos(), sc = 0.5 + rnd() * (sup ? 0.9 : 0.7), dl = (rnd() * 2).toFixed(2);
        o += '<g transform="translate(' + f(q[0]) + ' ' + f(q[1]) + ')"><path class="aus" d="M0-5L1.4-1.4L5 0L1.4 1.4L0 5L-1.4 1.4L-5 0L-1.4-1.4Z" fill="' + cols[k % cols.length] + '" style="transform:scale(' + f(sc) + ');' + (rm ? '' : 'animation-delay:-' + dl + 's;') + '"/></g>';
    }
    if (sup) {
        let nd = Math.min(34, 8 + cells.length * 3);
        for (let k = 0; k < nd; k++) { let q = pos(); o += '<circle class="aug" cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="' + f(0.6 + rnd() * 1.1) + '" fill="' + cols[k % cols.length] + '" style="' + (rm ? '' : 'animation-delay:-' + (rnd() * 1.4).toFixed(2) + 's;animation-duration:' + (0.5 + rnd() * 0.9).toFixed(2) + 's;') + '"/>'; }
        if (!rm) o += '<defs><linearGradient id="' + cid + 'g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#e8fff5" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="0" y="-4" width="' + f(w * 0.3) + '" height="' + f(h + 8) + '" fill="url(#' + cid + 'g)" transform="skewX(-20)"><animate attributeName="x" from="-' + f(w * 0.5) + '" to="' + f(w * 1.2) + '" dur="1.8s" repeatCount="indefinite"/></rect>';
    }
    return o;
}
// 细画：每块颜色描一圈深一点的边，画出来有轮廓；带透明度的颜色（高光、影子）不描
function auDark(c, k) { let m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return null; let n = parseInt(m[1], 16); return '#' + [16, 8, 0].map(function (sh) { return ('0' + Math.round(((n >> sh) & 255) * k).toString(16)).slice(-2); }).join(''); }
function auSvgOf(it, fill, q, whole) {
    q = q === undefined ? it.q : q; let lux = q >= 7 && !it.fx, sup = q >= 8 && !it.fx, rm = auRM();
    let w = it.shape[0].length * 18, h = it.shape.length * 18, m = Math.min(w, h), f = function (v) { return (+v).toFixed(1); }, X = function (v) { return f(v * w); }, Y = function (v) { return f(v * h); }, C = function (n) { return AU_AC[n] || n; }, cid = 'aucl' + (auClipN++), g = '';
    it.draw.forEach(function (p) {
        let t = p[0];
        let so = function (c) { let d = auDark(C(c), 0.55); return d ? ' stroke="' + d + '" stroke-width="1" stroke-linejoin="round"' : ''; };
        if (t === 'r') g += '<rect x="' + X(p[1]) + '" y="' + Y(p[2]) + '" width="' + X(p[3]) + '" height="' + Y(p[4]) + '" fill="' + C(p[5]) + '"' + so(p[5]) + '/>';
        else if (t === 'c') g += '<circle cx="' + X(p[1]) + '" cy="' + Y(p[2]) + '" r="' + f(p[3] * m) + '" fill="' + C(p[4]) + '"' + so(p[4]) + '/>';
        else if (t === 'e') g += '<ellipse cx="' + X(p[1]) + '" cy="' + Y(p[2]) + '" rx="' + X(p[3]) + '" ry="' + Y(p[4]) + '" fill="' + C(p[5]) + '"' + so(p[5]) + '/>';
        else if (t === 'p') { let pts = []; for (let i = 2; i + 1 < p.length; i += 2) pts.push(X(p[i]) + ',' + Y(p[i + 1])); g += '<polygon points="' + pts.join(' ') + '" fill="' + C(p[1]) + '"' + so(p[1]) + '/>'; }
        else if (t === 'l') g += '<line x1="' + X(p[3]) + '" y1="' + Y(p[4]) + '" x2="' + X(p[5]) + '" y2="' + Y(p[6]) + '" stroke="' + C(p[1]) + '" stroke-width="' + p[2] + '" stroke-linecap="round"/>';
        else if (t === 'a') {
            let cx = p[3] * w, cy = p[4] * h, r = p[5] * m, a0 = p[6], a1 = p[7];
            if (a1 - a0 >= 6.2) g += '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '" fill="none" stroke="' + C(p[1]) + '" stroke-width="' + p[2] + '"/>';
            else g += '<path d="M' + f(cx + r * Math.cos(a0)) + ' ' + f(cy + r * Math.sin(a0)) + 'A' + f(r) + ' ' + f(r) + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + f(cx + r * Math.cos(a1)) + ' ' + f(cy + r * Math.sin(a1)) + '" fill="none" stroke="' + C(p[1]) + '" stroke-width="' + p[2] + '" stroke-linecap="round"/>';
        }
    });
    let cells = auItemCells(it), col = AU_QCOL[q];
    return '<svg class="' + (sup ? 'qs' : lux ? 'qd' : '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (fill ? 'none' : 'xMidYMid meet') + '" aria-hidden="true"><defs><clipPath id="' + cid + '"><path d="' + auOutline(cells) + '"/></clipPath></defs><g clip-path="url(#' + cid + ')"><rect width="' + w + '" height="' + h + '" fill="' + col + '" fill-opacity="' + (lux ? '.16' : '.38') + '"/>' + (whole && lux ? auLuxBg(cid, w, h, sup, rm) : '') + '' + g + (lux ? auLuxFx(it, w, h, cells, sup, rm, cid) : '') + '</g>' + (whole || fill ? auBorderWhole(cells, sup, lux, rm, col) : cells.map(function (x) { return '<rect x="' + (x[1] * 18 + 0.75) + '" y="' + (x[0] * 18 + 0.75) + '" width="16.5" height="16.5" fill="none" stroke="' + (sup ? '#b9f6ca' : lux ? '#e8f6ff' : col) + '" stroke-width="' + (sup ? 2 : lux ? 2 : 1.5) + '"' + (lux ? ' stroke-dasharray="' + (sup ? '10 4' : '7 9') + '"' : '') + '>' + (lux && !rm ? '<animate attributeName="stroke-dashoffset" from="0" to="-' + (sup ? 28 : 32) + '" dur="' + (sup ? '0.9s' : '1.6s') + '" repeatCount="indefinite"/>' + (sup ? '<animate attributeName="stroke" values="#69f0ae;#18ffff;#b388ff;#ff80ab;#18ffff;#69f0ae" dur="2.4s" repeatCount="indefinite"/>' : '<animate attributeName="stroke" values="#ffffff;#9fd8ff;#e8f6ff;#9fd8ff;#ffffff" dur="2s" repeatCount="indefinite"/>') : '') + '</rect>'; }).join('')) + '</svg>';
}
// 一整件东西的外轮廓：把每格的外边连成一圈（或几圈），整件东西只描这一圈
function auOutline(cells) {
    let set = {}, edges = {}, add = function (x1, y1, x2, y2) { (edges[x1 + ',' + y1] = edges[x1 + ',' + y1] || []).push([x2, y2]); };
    cells.forEach(function (x) { set[x[0] + ',' + x[1]] = 1; });
    cells.forEach(function (x) {
        let r = x[0], c = x[1];
        if (!set[(r - 1) + ',' + c]) add(c, r, c + 1, r); if (!set[r + ',' + (c + 1)]) add(c + 1, r, c + 1, r + 1);
        if (!set[(r + 1) + ',' + c]) add(c + 1, r + 1, c, r + 1); if (!set[r + ',' + (c - 1)]) add(c, r + 1, c, r);
    });
    let d = '', keys = Object.keys(edges);
    keys.forEach(function (k) {
        while (edges[k] && edges[k].length) {
            let p0 = k.split(',').map(Number), pts = [p0], cur = p0, guard = 0;
            while (guard++ < 400) {
                let list = edges[cur[0] + ',' + cur[1]]; if (!list || !list.length) break;
                let nx = list.pop(); if (nx[0] === p0[0] && nx[1] === p0[1]) break; pts.push(nx); cur = nx;
            }
            let out = pts.filter(function (pt, i) { let a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return !((a[0] === pt[0] && pt[0] === b[0]) || (a[1] === pt[1] && pt[1] === b[1])); });
            d += 'M' + out.map(function (pt) { return pt[0] * 18 + ' ' + pt[1] * 18; }).join('L') + 'Z';
        }
    });
    return d;
}
function auBorderWhole(cells, sup, lux, rm, col) {
    let d = auOutline(cells);
    return '<path d="' + d + '" fill="none" stroke-linejoin="round" stroke="' + (sup ? '#b9f6ca' : lux ? '#e8f6ff' : col) + '" stroke-width="' + (sup ? 2.6 : lux ? 2.4 : 2) + '"' + (lux ? ' stroke-dasharray="' + (sup ? '14 6' : '10 12') + '"' : '') + '>' + (lux && !rm ? '<animate attributeName="stroke-dashoffset" from="0" to="-' + (sup ? 40 : 44) + '" dur="' + (sup ? '1s' : '1.8s') + '" repeatCount="indefinite"/>' + (sup ? '<animate attributeName="stroke" values="#69f0ae;#18ffff;#b388ff;#ff80ab;#18ffff;#69f0ae" dur="2.4s" repeatCount="indefinite"/>' : '<animate attributeName="stroke" values="#ffffff;#9fd8ff;#e8f6ff;#9fd8ff;#ffffff" dur="2s" repeatCount="indefinite"/>') : '') + '</path>';
}
// 整件东西的底：钻石冰蓝白，极光钻流动的彩色，在画的下面
function auLuxBg(cid, w, h, sup, rm) {
    return '<defs><linearGradient id="' + cid + 'b" x1="0" y1="0" x2="1" y2="1" spreadMethod="repeat">' + (sup ? '<stop offset="0" stop-color="#69f0ae"/><stop offset=".3" stop-color="#18ffff"/><stop offset=".6" stop-color="#b388ff"/><stop offset=".85" stop-color="#ff80ab"/><stop offset="1" stop-color="#69f0ae"/>' : '<stop offset="0" stop-color="#4a90d9"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#4a90d9"/>') + (rm ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 0" dur="' + (sup ? '2.5s' : '4s') + '" repeatCount="indefinite"/>') + '</linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="url(#' + cid + 'b)" fill-opacity=".85"/>';
}
function auArt(it, mw, mh, cap, q) { let k = Math.min(cap || 99, mw / it.shape[0].length, mh / it.shape.length), svg = auSvgOf(it, false, q); return svg.replace('<svg ', '<svg width="' + (it.shape[0].length * k).toFixed(1) + '" height="' + (it.shape.length * k).toFixed(1) + '" '); }
const AU_FACE_URL = {};
function auFaceUrl(k) { if (!AU_FACE_URL[k]) { try { AU_FACE_URL[k] = faceCanvas(k).toDataURL(); } catch (e) { AU_FACE_URL[k] = ''; } } return AU_FACE_URL[k]; }
// 头饰和腰饰：简单画在小猫上，商店里的配饰 AI 也戴
function auAccSvg(acc) {
    if (!acc) return '';
    let h = '', hd = acc.head, w = acc.waist;
    if (hd === 'cap') h += '<path d="M14 14q16-14 32 0z" fill="#e53935" stroke="#1d1a17" stroke-width="1.5"/><path d="M12 14h18" stroke="#1d1a17" stroke-width="2.5" stroke-linecap="round"/>';
    else if (hd === 'party') h += '<path d="M30 -2l-9 17h18z" fill="#ab47bc" stroke="#1d1a17" stroke-width="1.5" stroke-linejoin="round"/><circle cx="30" cy="-2" r="2.5" fill="#ffee58"/>';
    else if (hd === 'crown') h += '<path d="M17 14l2-10 6 6 5-9 5 9 6-6 2 10z" fill="#ffca28" stroke="#1d1a17" stroke-width="1.5" stroke-linejoin="round"/>';
    else if (hd === 'glasses') h += '<circle cx="22" cy="26" r="6" fill="none" stroke="#1d1a17" stroke-width="1.8"/><circle cx="38" cy="26" r="6" fill="none" stroke="#1d1a17" stroke-width="1.8"/><path d="M28 26h4" stroke="#1d1a17" stroke-width="1.8"/>';
    else if (hd === 'shades') h += '<rect x="15" y="21" width="13" height="9" rx="3" fill="#111"/><rect x="32" y="21" width="13" height="9" rx="3" fill="#111"/><path d="M28 25h4" stroke="#111" stroke-width="2"/>';
    else if (hd === 'star') h += '<path d="M30 0l2.4 5.6 6 .5-4.6 4 1.4 5.9L30 12.8l-5.2 3.2 1.4-5.9-4.6-4 6-.5z" fill="#ffee58" stroke="#1d1a17" stroke-width="1.2" stroke-linejoin="round"/>';
    if (w === 'fish') h += '<path d="M40 44q5-4 10 0-5 4-10 0zM50 44l4-3v6z" fill="#90caf9" stroke="#1d1a17" stroke-width="1.2"/>';
    else if (w === 'coin') h += '<circle cx="46" cy="45" r="4.5" fill="#ffca28" stroke="#1d1a17" stroke-width="1.3"/>';
    else if (w === 'bell') h += '<circle cx="30" cy="45" r="4" fill="#ffd54f" stroke="#1d1a17" stroke-width="1.3"/><path d="M30 46v2" stroke="#1d1a17" stroke-width="1.2"/>';
    else if (w === 'yarn') h += '<circle cx="14" cy="45" r="4.5" fill="#ef5350" stroke="#1d1a17" stroke-width="1.3"/><path d="M11 44q3 3 6 0" fill="none" stroke="#1d1a17" stroke-width="1"/>';
    return h;
}
function auCatSvg(c, me, face, acc) {
    let fu = face && face !== 'cat' ? auFaceUrl(face) : '';
    let eyes = fu ? '<image href="' + fu + '" x="10" y="8" width="40" height="40"/>' : '<ellipse cx="22" cy="26" rx="3" ry="4" fill="#1d1a17"/><ellipse cx="38" cy="26" rx="3" ry="4" fill="#1d1a17"/><circle cx="23" cy="25" r="1.1" fill="#fff"/><circle cx="39" cy="25" r="1.1" fill="#fff"/><path d="M28 32h4l-2 2z" fill="#e58a8a" stroke="#1d1a17" stroke-width="1.2"/>';
    return '<svg class="cat" viewBox="0 -8 60 58" aria-hidden="true" style="overflow:visible"><path d="M10 22L12 4l13 10M50 22L48 4 35 14" fill="' + c + '" stroke="#1d1a17" stroke-width="2" stroke-linejoin="round"/><ellipse cx="30" cy="28" rx="21" ry="17" fill="' + c + '" stroke="#1d1a17" stroke-width="2"/>' + eyes + '<path d="M8 31h10M8 35h10M42 31h10M42 35h10" stroke="#1d1a17" stroke-width="1.2"/>' + (me ? '<path d="M17 42q13 7 26 0" fill="none" stroke="#ff5b1f" stroke-width="4" stroke-linecap="round"/>' : '') + auAccSvg(acc) + '</svg>';
}
// ── 箱子：占格表和知道的信息 ──
function auOcc(box) { let o = []; for (let r = 0; r < AU_ROWS; r++) o.push(new Array(AU_COLS).fill(-1)); box.items.forEach(function (e, i) { auItemCells(AU_BY_ID[e.id]).forEach(function (x) { o[e.r + x[0]][e.c + x[1]] = i; }); }); return o; }
function auNewK() { return { outline: new Set(), qual: new Set(), val: new Set(), full: new Set(), empty: new Set(), rowHit: {}, colHit: {}, facts: [], name: new Set(), ser: {}, fxn: {}, n1: null, catTot: {}, rowGR: {}, colGR: {}, n: null, cmin: null, cmax: null, cellsAll: null, qCells: {}, qTot: {}, qCnt: {}, rowCnt: {}, colCnt: {}, catCnt: {}, serTot: {}, bidSig: [] }; }
const AUI_CARDS = [
    { t: 1, k: 'one', n: function () { return '亮一件的轮廓'; } }, { t: 0, k: 'count', n: function () { return '一共几件'; } },
    { t: 0, k: 'row', p: function () { return auRi(0, AU_ROWS - 1); }, n: function (p) { return '第 ' + (p + 1) + ' 行有没有东西'; } }, { t: 0, k: 'col', p: function () { return auRi(0, AU_COLS - 1); }, n: function (p) { return '第 ' + (p + 1) + ' 列有没有东西'; } },
    { t: 0, k: 'empty', n: function () { return '空格有多少'; } }, { t: 0, k: 'min', n: function () { return '最小那件多大'; } }, { t: 0, k: 'gray', n: function () { return '有没有灰色'; } },
    { t: 1, k: 'area', p: function () { return [auRi(0, AU_ROWS - 4), auRi(0, AU_COLS - 4)]; }, n: function (p) { return '亮第 ' + (p[0] + 1) + ' 行第 ' + (p[1] + 1) + ' 列起的 4×4'; } },
    { t: 1, k: 'qone', n: function () { return '亮一件的品质'; } }, { t: 1, k: 'vone', n: function () { return '亮一件的价值'; } }, { t: 1, k: 'max', n: function () { return '最大那件多大'; } },
    { t: 1, k: 'qcount', p: function () { return auRi(2, 4); }, n: function (p) { return AU_QN[p] + '色有几件'; } }, { t: 1, k: 'eff', n: function () { return '有没有特效道具'; } },
    { t: 1, k: 'odd', n: function () { return '怪形状有几件'; } }, { t: 1, k: 'ser', p: function () { return auPick(AU_SERIES); }, n: function (p) { return '有没有' + p + '的东西'; } },
    { t: 2, k: 'three', n: function () { return '亮五件的轮廓和品质'; } }, { t: 2, k: 'full', n: function () { return '亮两件的全部'; } }, { t: 2, k: 'red', n: function () { return '亮所有红色的轮廓'; } },
    { t: 2, k: 'gr', n: function () { return '金红一共几件'; } }, { t: 2, k: 'top', n: function () { return '亮最贵三件的全部'; } }, { t: 2, k: 'fullrow', p: function () { return auRi(0, AU_ROWS - 3); }, n: function (p) { return '亮第 ' + (p + 1) + ' 到 ' + (p + 3) + ' 行的所有东西'; } },
    // 价值只能问某一类东西：占地几格的、某个品质的、某个系列的，问总价或平均价；也能问占格的总数和平均
    { t: 1, k: 'sizeAvg', p: 'size', n: function (p) { return '占地 ' + p + ' 格的东西平均价'; } },
    { t: 1, k: 'qAvg', p: 'qual', n: function (p) { return AU_QN[p] + '色的东西平均价'; } },
    { t: 1, k: 'cellsAvg', n: function () { return '每件东西平均占几格'; } },
    { t: 2, k: 'sizeTotal', p: 'size', n: function (p) { return '占地 ' + p + ' 格的东西总价'; } },
    { t: 2, k: 'qTotal', p: 'qual', n: function (p) { return AU_QN[p] + '色的东西总价'; } },
    { t: 0, k: 'cellsTotal', n: function () { return '所有东西一共占多少格'; } },
    { t: 2, k: 'qCells', p: 'qual', n: function (p) { return AU_QN[p] + '色的东西一共占多少格'; } },
    { t: 2, k: 'serTotal', p: 'ser', n: function (p) { return p + '的东西总价'; } },
    // 再多一些种类
    { t: 0, k: 'rowCnt', p: function () { return auRi(0, AU_ROWS - 1); }, n: function (p) { return '第 ' + (p + 1) + ' 行碰到几件'; } },
    { t: 0, k: 'colCnt', p: function () { return auRi(0, AU_COLS - 1); }, n: function (p) { return '第 ' + (p + 1) + ' 列碰到几件'; } },
    { t: 0, k: 'half', n: function () { return '左右哪边的东西多'; } },
    { t: 0, k: 'topHalf', n: function () { return '上下哪边的东西多'; } },
    { t: 0, k: 'white', n: function () { return '有没有白色'; } },
    { t: 0, k: 'single', n: function () { return '占 1 格的东西有几件'; } },
    { t: 0, k: 'corner', n: function () { return '四个角有几个有东西'; } },
    { t: 0, k: 'bigAny', n: function () { return '占 6 格以上的有几件'; } },
    { t: 1, k: 'sizeCnt', p: 'size', n: function (p) { return '占地 ' + p + ' 格的东西有几件'; } },
    { t: 1, k: 'qHas', p: 'qual', n: function (p) { return '有没有' + auQL(p); } },
    { t: 1, k: 'bluePlus', n: function () { return '蓝色以上有几件'; } },
    { t: 1, k: 'fxName', n: function () { return '特效道具叫什么'; } },
    { t: 1, k: 'lowTotal', n: function () { return '灰白绿的东西总价'; } },
    { t: 1, k: 'oddAvg', n: function () { return '怪形状的东西平均价'; } },
    { t: 1, k: 'serCnt', n: function () { return '带系列的东西有几件'; } },
    { t: 2, k: 'goldTotal', n: function () { return '金红的东西总价'; } },
    { t: 2, k: 'goldRows', n: function () { return '金红的东西在哪几行'; } },
    { t: 2, k: 'topTwo', n: function () { return '亮最贵两件的轮廓和品质'; } },
    { t: 2, k: 'bigFull', n: function () { return '亮占格最大那件的全部'; } },
    { t: 1, k: 'cheap', n: function () { return '最便宜那件的轮廓和价值'; } },
    { t: 2, k: 'serWhich', n: function () { return '有哪几个系列'; } },
    { t: 0, k: 'catHas', p: 'cat', n: function (p) { return '有没有' + p + '类的东西'; } },
    { t: 1, k: 'catCnt', p: 'cat', n: function (p) { return p + '类有几件'; } },
    { t: 1, k: 'catOne', p: 'cat', n: function (p) { return '亮一件' + p + '类的轮廓和品质'; } },
    { t: 1, k: 'catAvg', p: 'cat', n: function (p) { return p + '类的东西平均价'; } },
    { t: 2, k: 'catTotal', p: 'cat', n: function (p) { return p + '类的东西总价'; } },
    { t: 2, k: 'catAll', p: 'cat', n: function (p) { return '亮所有' + p + '类的轮廓和品质'; } },
    { t: 2, k: 'fxFull', n: function () { return '亮一件特效道具的全部'; } }
];
// 摆出三张卡。问某类东西的价值时，那一类大多是箱子里真有的，偶尔问一个箱子里没有的
function auPickParam(kind) {
    let G = AUG, real = G ? G.box.items.filter(function (e) { return !AU_BY_ID[e.id].fx; }) : [], has = real.length && Math.random() < 0.85;
    if (kind === 'size') return has ? AU_BY_ID[auPick(real).id].cells : auRi(1, 12);
    if (kind === 'cat') return AU_CATS[has ? AU_CATS.indexOf(AU_BY_ID[auPick(real).id].cat) : auRi(0, AU_CATS.length - 1)];
    if (kind === 'qual') return has ? auPick(real).q : auRi(0, 6);
    if (kind === 'ser') { let sr = real.map(function (e) { return AU_BY_ID[e.id].series; }).filter(function (x) { return x !== null; }); return AU_SERIES[has && sr.length ? auPick(sr) : auRi(0, AU_SERIES.length - 1)]; }
    return null;
}
function auOffer(t) { return AUI_CARDS.filter(function (c) { return c.t === t; }).sort(function () { return Math.random() - 0.5; }).slice(0, 3).map(function (def) { let p = typeof def.p === 'string' ? auPickParam(def.p) : def.p ? def.p() : null; return { def: def, p: p, name: def.n(p), t: t }; }); }
function auIsOdd(it) { return it.cells !== it.shape.length * it.shape[0].length; }
function auApplyCard(card, box, K, occ) {
    let it = box.items, p = card.p, def = function (e) { return AU_BY_ID[e.id]; }, out = function (i) { K.outline.add(i); }, ql = function (i) { K.outline.add(i); K.qual.add(i); };
    let ids = it.map(function (e, i) { return i; }), not = function (set) { let a = ids.filter(function (i) { return !set.has(i); }); return a.length ? a : ids; }, cnt = function (f) { return it.filter(f).length; }, s = '';
    let seen = function (set) { return set; };
    switch (card.def.k) {
        case 'one': { let x = auPick(not(K.outline)); out(x); s = '亮出一件，占 ' + def(it[x]).cells + ' 格'; break; }
        case 'count': K.n = it.length; s = '一共 ' + it.length + ' 件'; break;
        case 'row': { let h = occ[p].some(function (v) { return v >= 0; }); if (h) K.rowHit[p] = 1; else for (let c = 0; c < AU_COLS; c++) K.empty.add(p * AU_COLS + c); s = '第 ' + (p + 1) + ' 行' + (h ? '有' : '没有') + '东西'; break; }
        case 'col': { let h = occ.some(function (r) { return r[p] >= 0; }); if (h) K.colHit[p] = 1; else for (let r = 0; r < AU_ROWS; r++) K.empty.add(r * AU_COLS + p); s = '第 ' + (p + 1) + ' 列' + (h ? '有' : '没有') + '东西'; break; }
        case 'empty': { let e = 0; occ.forEach(function (r) { r.forEach(function (v) { if (v < 0) e++; }); }); s = '空格 ' + e + ' 个'; break; }
        case 'min': s = '最小那件占 ' + Math.min.apply(null, it.map(function (e) { return def(e).cells; })) + ' 格'; break;
        case 'gray': s = cnt(function (e) { return e.q === 0; }) ? '有灰色' : '没有灰色'; break;
        case 'area': { let r0 = p[0], c0 = p[1], got = new Set(); for (let r = r0; r < r0 + 4; r++) for (let c = c0; c < c0 + 4; c++) { let v = occ[r][c]; if (v >= 0) got.add(v); else K.empty.add(r * AU_COLS + c); } got.forEach(out); s = '这块 4×4 碰到 ' + got.size + ' 件'; break; }
        case 'qone': { let x = auPick(not(K.qual)); ql(x); s = '亮出一件' + auQL(it[x].q); break; }
        case 'vone': { let x = auPick(not(K.val)); out(x); K.val.add(x); s = '亮出一件，值 ' + auFmt(it[x].v); break; }
        case 'max': s = '最大那件占 ' + Math.max.apply(null, it.map(function (e) { return def(e).cells; })) + ' 格'; break;
        case 'qcount': K.qCnt[p] = cnt(function (e) { return e.q === p; }); s = AU_QN[p] + '色有 ' + cnt(function (e) { return e.q === p; }) + ' 件'; break;
        case 'eff': { let n = cnt(function (e) { return def(e).fx; }); s = n ? '有 ' + n + ' 件特效道具' : '没有特效道具'; break; }
        case 'odd': s = '怪形状有 ' + cnt(function (e) { return auIsOdd(def(e)); }) + ' 件'; break;
        case 'ser': s = it.some(function (e) { let sr = def(e).series; return sr !== null && AU_SERIES[sr] === p; }) ? '有' + p + '的东西' : '没有' + p + '的东西'; break;
        case 'three': { let a = not(K.qual).slice().sort(function () { return Math.random() - 0.5; }).slice(0, 5); a.forEach(ql); s = '亮出五件：' + a.map(function (i) { return AU_QN[it[i].q]; }).join('、'); break; }
        case 'full': { let a = not(K.full).slice().sort(function () { return Math.random() - 0.5; }).slice(0, 2); a.forEach(function (x) { ql(x); K.val.add(x); K.full.add(x); }); s = '亮出' + a.map(function (x) { return auEName(it[x]) + '，' + AU_QN[it[x].q] + '色，值 ' + auFmt(it[x].v); }).join('；'); break; }
        case 'sizeAvg': case 'sizeTotal': { let g = it.filter(function (e) { return def(e).cells === p && !def(e).fx; }); if (!g.length) { s = '没有占地 ' + p + ' 格的东西'; break; } let sum = g.reduce(function (x, e) { return x + e.v; }, 0); s = '占地 ' + p + ' 格的东西有 ' + g.length + ' 件，' + (card.def.k === 'sizeAvg' ? '平均价 ' + auFmt(auNice(sum / g.length)) : '总价 ' + auFmt(auNice(sum))); break; }
        case 'qAvg': case 'qTotal': { let g = it.filter(function (e) { return e.q === p && !def(e).fx; }); if (!g.length) { s = '没有' + AU_QN[p] + '色的东西'; break; } let sum = g.reduce(function (x, e) { return x + e.v; }, 0); K.qTot[p] = sum; K.qCnt[p] = g.length; s = AU_QN[p] + '色的东西有 ' + g.length + ' 件，' + (card.def.k === 'qAvg' ? '平均价 ' + auFmt(auNice(sum / g.length)) : '总价 ' + auFmt(auNice(sum))); break; }
        case 'cellsAvg': { let g = it.filter(function (e) { return !def(e).fx; }); s = g.length ? '每件平均占 ' + (g.reduce(function (x, e) { return x + def(e).cells; }, 0) / g.length).toFixed(1) + ' 格' : '箱里没有东西'; break; }
        case 'cellsTotal': K.cellsAll = it.reduce(function (x, e) { return x + def(e).cells; }, 0); s = '所有东西一共占 ' + it.reduce(function (x, e) { return x + def(e).cells; }, 0) + ' 格'; break;
        case 'qCells': { let g = it.filter(function (e) { return e.q === p && !def(e).fx; }); K.qCells[p] = g.reduce(function (x, e) { return x + def(e).cells; }, 0); s = g.length ? AU_QN[p] + '色的东西一共占 ' + g.reduce(function (x, e) { return x + def(e).cells; }, 0) + ' 格' : '没有' + AU_QN[p] + '色的东西'; break; }
        case 'rowCnt': { let g = new Set(); occ[p].forEach(function (v) { if (v >= 0) g.add(v); }); K.rowCnt[p] = g.size; if (g.size) K.rowHit[p] = 1; else for (let c = 0; c < AU_COLS; c++) K.empty.add(p * AU_COLS + c); s = '第 ' + (p + 1) + ' 行碰到 ' + g.size + ' 件'; break; }
        case 'colCnt': { let g = new Set(); occ.forEach(function (r) { if (r[p] >= 0) g.add(r[p]); }); K.colCnt[p] = g.size; if (g.size) K.colHit[p] = 1; else for (let r = 0; r < AU_ROWS; r++) K.empty.add(r * AU_COLS + p); s = '第 ' + (p + 1) + ' 列碰到 ' + g.size + ' 件'; break; }
        case 'half': { let l = cnt(function (e) { return e.c + def(e).shape[0].length / 2 < AU_COLS / 2; }); s = '左半边 ' + l + ' 件，右半边 ' + (it.length - l) + ' 件'; break; }
        case 'topHalf': { let u = cnt(function (e) { return e.r + def(e).shape.length / 2 < AU_ROWS / 2; }); s = '上半边 ' + u + ' 件，下半边 ' + (it.length - u) + ' 件'; break; }
        case 'white': s = cnt(function (e) { return e.q === 1 && !def(e).fx; }) ? '有白色' : '没有白色'; break;
        case 'single': s = '占 1 格的东西有 ' + cnt(function (e) { return def(e).cells === 1; }) + ' 件'; break;
        case 'corner': { let c = [occ[0][0], occ[0][AU_COLS - 1], occ[AU_ROWS - 1][0], occ[AU_ROWS - 1][AU_COLS - 1]].filter(function (v) { return v >= 0; }).length; s = '四个角里 ' + c + ' 个有东西'; break; }
        case 'bigAny': s = '占 6 格以上的有 ' + cnt(function (e) { return def(e).cells >= 6; }) + ' 件'; break;
        case 'sizeCnt': s = '占地 ' + p + ' 格的东西有 ' + cnt(function (e) { return def(e).cells === p; }) + ' 件'; break;
        case 'qHas': s = cnt(function (e) { return e.q === p && !def(e).fx; }) ? '有' + auQL(p) : '没有' + auQL(p); break;
        case 'bluePlus': s = '蓝色以上有 ' + cnt(function (e) { return e.q >= 3 && !def(e).fx; }) + ' 件'; break;
        case 'fxName': { let g = it.filter(function (e) { return def(e).fx; }); s = g.length ? '特效道具有：' + g.map(function (e) { return def(e).name; }).join('、') : '没有特效道具'; break; }
        case 'lowTotal': { let g = it.filter(function (e) { return e.q <= 2 && !def(e).fx; }); s = g.length ? '灰白绿的东西有 ' + g.length + ' 件，总价 ' + auFmt(auNice(g.reduce(function (x, e) { return x + e.v; }, 0))) : '没有灰白绿的东西'; break; }
        case 'oddAvg': { let g = it.filter(function (e) { return auIsOdd(def(e)); }); s = g.length ? '怪形状的东西有 ' + g.length + ' 件，平均价 ' + auFmt(auNice(g.reduce(function (x, e) { return x + e.v; }, 0) / g.length)) : '没有怪形状的东西'; break; }
        case 'serCnt': s = '带系列的东西有 ' + cnt(function (e) { return def(e).series !== null; }) + ' 件'; break;
        case 'goldTotal': { let g = it.filter(function (e) { return e.q >= 5 && !def(e).fx; }); s = g.length ? '金红的东西有 ' + g.length + ' 件，总价 ' + auFmt(auNice(g.reduce(function (x, e) { return x + e.v; }, 0))) : '没有金红'; break; }
        case 'goldRows': { let g = it.filter(function (e) { return e.q >= 5 && !def(e).fx; }), rs = []; g.forEach(function (e) { for (let r = e.r; r < e.r + def(e).shape.length; r++) if (rs.indexOf(r + 1) < 0) rs.push(r + 1); }); rs.sort(function (x, y) { return x - y; }); s = g.length ? '金红的东西在第 ' + rs.join('、') + ' 行' : '没有金红'; break; }
        case 'topTwo': { let a2 = ids.slice().sort(function (x, y) { return it[y].v - it[x].v; }).slice(0, 2); a2.forEach(ql); s = '亮出最贵的两件：' + a2.map(function (i) { return AU_QN[it[i].q]; }).join('、'); break; }
        case 'bigFull': { let x = ids.reduce(function (a2, b2) { return def(it[b2]).cells > def(it[a2]).cells ? b2 : a2; }); ql(x); K.val.add(x); K.full.add(x); s = '亮出占格最大的' + auEName(it[x]) + '，' + AU_QN[it[x].q] + '色，值 ' + auFmt(it[x].v); break; }
        case 'cheap': { let g = ids.filter(function (i) { return !def(it[i]).fx; }); if (!g.length) { s = '箱里没有东西'; break; } let x = g.reduce(function (a2, b2) { return it[b2].v < it[a2].v ? b2 : a2; }); out(x); K.val.add(x); s = '最便宜那件值 ' + auFmt(it[x].v) + '，轮廓亮出来了'; break; }
        case 'serWhich': { let ss = []; it.forEach(function (e) { let sr = def(e).series; if (sr !== null && ss.indexOf(AU_SERIES[sr]) < 0) ss.push(AU_SERIES[sr]); }); s = ss.length ? '有这些系列：' + ss.join('、') : '没有系列的东西'; break; }
        case 'fxFull': { let g = ids.filter(function (i) { return def(it[i]).fx; }); if (!g.length) { s = '没有特效道具'; break; } let x = auPick(g); ql(x); K.val.add(x); K.full.add(x); s = '亮出特效道具' + auEName(it[x]); break; }
        case 'serTotal': { let g = it.filter(function (e) { let sr = def(e).series; return sr !== null && AU_SERIES[sr] === p; }); if (!g.length) { s = '没有' + p + '的东西'; break; } K.serTot[p] = g.reduce(function (x, e) { return x + e.v; }, 0); s = p + '的东西有 ' + g.length + ' 件，总价 ' + auFmt(auNice(g.reduce(function (x, e) { return x + e.v; }, 0))); break; }
        case 'catHas': s = cnt(function (e) { return def(e).cat === p; }) ? '有' + p + '类的东西' : '没有' + p + '类的东西'; break;
        case 'catCnt': K.catCnt[p] = cnt(function (e) { return def(e).cat === p; }); s = p + '类有 ' + cnt(function (e) { return def(e).cat === p; }) + ' 件'; break;
        case 'catOne': { let g = ids.filter(function (i) { return def(it[i]).cat === p && !K.qual.has(i); }); if (!g.length) { s = '没有' + p + '类的东西，或都亮过了'; break; } let x = auPick(g); ql(x); s = '亮出一件' + p + '类，' + auQL(it[x].q); break; }
        case 'catAvg': case 'catTotal': { let g = it.filter(function (e) { return def(e).cat === p; }); if (!g.length) { s = '没有' + p + '类的东西'; break; } let sum = g.reduce(function (x, e) { return x + e.v; }, 0); K.catCnt[p] = g.length; s = p + '类有 ' + g.length + ' 件，' + (card.def.k === 'catAvg' ? '平均价 ' + auFmt(auNice(sum / g.length)) : '总价 ' + auFmt(auNice(sum))); break; }
        case 'catAll': { let g = ids.filter(function (i) { return def(it[i]).cat === p; }); g.forEach(ql); s = g.length ? p + '类有 ' + g.length + ' 件，轮廓和品质亮出来了' : '没有' + p + '类的东西'; break; }
        case 'red': { let g = ids.filter(function (i) { return it[i].q === 6 && !def(it[i]).fx; }); g.forEach(ql); s = g.length ? '红色有 ' + g.length + ' 件，轮廓亮出来了' : '没有红色'; break; }
        case 'gr': s = '金红一共 ' + cnt(function (e) { return e.q >= 5 && !def(e).fx; }) + ' 件'; break;
        case 'top': { let a = ids.slice().sort(function (x, y) { return it[y].v - it[x].v; }).slice(0, 3); a.forEach(function (x) { ql(x); K.val.add(x); K.full.add(x); }); s = '最贵的三件：' + a.map(function (x) { return auEName(it[x]) + '，' + AU_QN[it[x].q] + '色，值 ' + auFmt(it[x].v); }).join('；'); break; }
        case 'fullrow': { let got = new Set(); for (let r = p; r < p + 3; r++) for (let c = 0; c < AU_COLS; c++) { let v = occ[r][c]; if (v >= 0) got.add(v); else K.empty.add(r * AU_COLS + c); } got.forEach(ql); s = '第 ' + (p + 1) + ' 到 ' + (p + 3) + ' 行碰到 ' + got.size + ' 件，轮廓和品质亮出来了'; break; }
    }
    s = AUI_TN[card.t] + '：' + s; K.facts.push(s); return s;
}
// ── 一局 ──
const auA = function () { return auState(); };
function auCharKnown(key) { return auRoleUnlocked(key); }
// ── 角色：每个角色一个本事。每轮或满足条件时起作用，我和 AI 用同一套 ──
var AU_STAT = {};
// 场次的"见多识广"：造一批这个场次的箱子，AI 拿它们当参照，看哪些箱子跟已知的信息对得上，再取这些箱子总价的平均
function auSiteStat(key) {
    if (AU_STAT[key]) return AU_STAT[key];
    let N = 110, S = { B: [], nM: 0, tM: 0 };
    for (let k = 0; k < N; k++) {
        let b = auGenBox(key, 7000 + k * 131), f = { ct: {}, rg: {}, cg: {}, n1: 0, T: b.total, n: b.items.length, cl: [0, 0, 0, 0, 0, 0, 0], tt: [0, 0, 0, 0, 0, 0, 0], cq: [0, 0, 0, 0, 0, 0, 0], cc: {}, sz: [] };
        b.items.forEach(function (e) { let d = AU_BY_ID[e.id], eq = Math.min(6, e.q); f.sz.push([d.cells, d.fx ? -1 : eq]); if (!d.fx) { f.cl[eq] += d.cells; f.tt[eq] += e.v; f.cq[eq]++; } f.cc[d.cat] = (f.cc[d.cat] || 0) + 1; f.ct[d.cat] = (f.ct[d.cat] || 0) + e.v; if (d.cells === 1) f.n1++; if (!d.fx && e.q >= 5) auItemCells(d).forEach(function (x) { f.rg[e.r + x[0]] = 1; f.cg[e.c + x[1]] = 1; }); });
        f.pr = Object.keys(f.rg).length / AU_ROWS; f.pc = Object.keys(f.cg).length / AU_COLS;
        f.sz.sort(function (x, y) { return y[0] - x[0]; }); S.B.push(f); S.nM += f.n; S.tM += f.T;
    }
    S.nM /= N; S.tM /= N; S.rho = [0, 0, 0, 0, 0, 0, 0]; S.by = [0, 0, 0, 0, 0, 0, 0];
    for (let q = 0; q < 7; q++) { let a = 0, b = 0, c = 0; S.B.forEach(function (f) { a += f.tt[q]; b += f.cl[q]; c += f.cq[q]; }); S.rho[q] = b ? a / b : 0; S.by[q] = c ? a / c : 0; }
    return AU_STAT[key] = S;
}
// 只看到轮廓的东西：图鉴里形状一样的那几件，按这个场次各品质出现的多少算个大概价钱
var AU_SHAPE = null;
function auShapeVal(d, siteKey, serIdx) {
    if (!AU_SHAPE) { AU_SHAPE = {}; AU_ITEMS.forEach(function (x) { if (x.fx) return; let k = x.shape.join('/'); (AU_SHAPE[k] = AU_SHAPE[k] || []).push(x); }); }
    let c = AU_SHAPE[d.shape.join('/')] || [d], site = auSite(siteKey), w = AU_QW[AU_SITE_QW[siteKey]], sw = 0, sv = 0, nq = [0, 0, 0, 0, 0, 0, 0];
    AU_ITEMS.forEach(function (x) { if (!x.fx) nq[x.q]++; });
    c.forEach(function (x) { if (x.q > site.maxQ) return; if (serIdx !== undefined && x.series !== serIdx) return; let p = (w[x.q] || 0.01) / Math.max(1, nq[x.q]); sw += p; sv += p * (x.vmin + x.vmax) / 2; });
    return sw ? sv / sw : (d.vmin + d.vmax) / 2;
}
function auKer(x, y, tau) { let d = (x - y) / (tau * Math.max(x, y, 1)); return Math.exp(-0.5 * d * d); }
function auEst(K, G) {
    let S = auSiteStat(G.v.key), it = G.box.items, floor = 0, lit = [0, 0, 0, 0, 0, 0, 0], sw = 0, st = 0, nHat = null;
    let ks = new Set(); [K.qual, K.full, K.val, K.name].forEach(function (x) { x.forEach(function (i) { ks.add(i); }); });
    Object.keys(K.catTot).forEach(function (c) { floor = Math.max(floor, K.catTot[c]); });
    ks.forEach(function (i) { let e = it[i], d = AU_BY_ID[e.id]; floor += (K.full.has(i) || K.val.has(i)) ? e.v : 0.85 * (d.fx ? 100 : auQBase(e.q, d.cells)); if (!d.fx) lit[e.q]++; });
    K.outline.forEach(function (i) { if (ks.has(i)) return; let d = AU_BY_ID[it[i].id]; if (!d.fx) floor += 0.7 * auShapeVal(d, G.v.key, K.ser[i]); });
    if (K.n !== null) nHat = K.n;
    else { let cs = [], cc = Object.keys(K.catCnt); Object.keys(K.rowCnt).forEach(function (r) { cs.push(K.rowCnt[r] * AU_ROWS / 1.9); }); Object.keys(K.colCnt).forEach(function (c) { cs.push(K.colCnt[c] * AU_COLS / 1.9); }); if (cs.length) nHat = cs.reduce(function (a, b) { return a + b; }, 0) / cs.length; }
    let nTau = K.n !== null ? 0.06 : Math.max(0.12, 0.45 / Math.sqrt(1 + 2 * (Object.keys(K.rowCnt).length + Object.keys(K.colCnt).length)));
    let qk = Object.keys(K.qCells).concat(Object.keys(K.qTot), Object.keys(K.qCnt)), cks = Object.keys(K.catCnt), big = K.bigL || [], small = K.smallL || [];
    S.B.forEach(function (f) {
        let w = 1;
        if (f.T < floor) w *= 0.02;
        for (let q = 0; q <= 6; q++) if (f.cq[q] < lit[q]) w *= 0.15;
        if (nHat !== null) w *= auKer(nHat, f.n, nTau);
        let kc = 0, kj = 0;
        for (let q = 0; q <= 6; q++) {
            if (K.qTot[q] !== undefined) { kc += K.qTot[q]; kj += f.tt[q]; }
            else if (K.qCells[q] !== undefined) { kc += K.qCells[q] * S.rho[q]; kj += f.cl[q] * S.rho[q]; w *= auKer(K.qCells[q], f.cl[q], 0.4); }
            else if (K.qCnt[q] !== undefined) { kc += K.qCnt[q] * S.by[q]; kj += f.cq[q] * S.by[q]; w *= auKer(K.qCnt[q], f.cq[q], 0.5); }
        }
        if (qk.length) w *= auKer(kc, kj, 0.1);
        cks.forEach(function (c) { w *= auKer(K.catCnt[c], f.cc[c] || 0, 0.3); });
        Object.keys(K.catTot).forEach(function (c) { w *= auKer(K.catTot[c], f.ct[c] || 0, 0.15); });
        Object.keys(K.rowGR).forEach(function (r) { let p = Math.max(0.03, Math.min(0.97, f.pr)); w *= K.rowGR[r] ? p : 1 - p; });
        Object.keys(K.colGR).forEach(function (c) { let p = Math.max(0.03, Math.min(0.97, f.pc)); w *= K.colGR[c] ? p : 1 - p; });
        if (K.n1 !== null) w *= auKer(K.n1, f.n1, 0.3);
        for (let j = 0; j < big.length; j++) { let z = f.sz[j]; if (!z) { w *= 0.05; continue; } w *= auKer(big[j][0], z[0], 0.15) * (big[j][1] === z[1] ? 1 : 0.3); }
        for (let j = 0; j < small.length; j++) { let z = f.sz[f.sz.length - 1 - j]; if (!z) { w *= 0.05; continue; } w *= auKer(small[j][0], z[0], 0.15) * (small[j][1] === z[1] ? 1 : 0.3); }
        sw += w; st += w * f.T;
    });
    let est = sw > 1e-12 ? st / sw : S.tM;
    return Math.max(est, floor);
}
const AUR_POST = { scanner: 1, sniper: 1, detective: 1 };
// 每个本事的数目，平衡靠调这里
var AUR_N = { snipeMode: 2, smallMode: 1, rows: 2, cols: 2, ser: 1, tally: 1, fxman: 2, big: 1, small: 6, book: 2, snipe: 2, cat: 2, scan: [10, 8, 6, 5], scanVal: 1, det: 2 };
function auKClone(K) {
    let c = auNewK(); ['outline', 'qual', 'val', 'full', 'empty', 'name'].forEach(function (k) { K[k].forEach(function (x) { c[k].add(x); }); });
    ['rowHit', 'colHit', 'ser', 'fxn', 'qCells', 'qTot', 'qCnt', 'rowCnt', 'colCnt', 'catCnt', 'serTot', 'catTot', 'rowGR', 'colGR'].forEach(function (k) { Object.keys(K[k]).forEach(function (x) { c[k][x] = K[k][x]; }); });
    c.n = K.n; c.n1 = K.n1; c.cellsAll = K.cellsAll; c.cmin = K.cmin; c.cmax = K.cmax; c.bigL = (K.bigL || []).slice(); c.smallL = (K.smallL || []).slice(); return c;
}
function auKGive(from, snap, to) {
    ['outline', 'qual', 'val', 'full', 'empty', 'name'].forEach(function (k) { from[k].forEach(function (x) { if (!snap[k].has(x)) to[k].add(x); }); });
    ['rowHit', 'colHit', 'ser', 'fxn', 'qCells', 'qTot', 'qCnt', 'rowCnt', 'colCnt', 'catCnt', 'serTot', 'catTot', 'rowGR', 'colGR'].forEach(function (k) { Object.keys(from[k]).forEach(function (x) { if (!(x in snap[k])) to[k][x] = from[k][x]; }); });
    if (from.cmin !== null && from.cmin !== snap.cmin) to.cmin = Math.max(to.cmin || 1, from.cmin); if (from.cmax !== null && from.cmax !== snap.cmax) to.cmax = Math.min(to.cmax === null ? 25 : to.cmax, from.cmax);
    if (from.bigL && from.bigL.length > (snap.bigL || []).length) to.bigL = from.bigL.slice();
    if (from.smallL && from.smallL.length > (snap.smallL || []).length) to.smallL = from.smallL.slice();
    if (from.n !== null && snap.n === null) to.n = from.n; if (from.cellsAll !== null && snap.cellsAll === null) to.cellsAll = from.cellsAll;
}
function auSnapAll(G) { G.bidders.forEach(function (b) { b.Ks = auKClone(b.K); b.fN = b.K.facts.length; }); }
function auRoleName(k) { return AU_ROLES.filter(function (r) { return r.key === k; })[0].name; }
function auShuf(a) { return a.slice().sort(function () { return Math.random() - 0.5; }); }
function auRoleDo(G, b) {
    let K = b.K, it = G.box.items, occ = G.occ, def = function (i) { return AU_BY_ID[it[i].id]; }, ids = it.map(function (e, i) { return i; }), site = G.v, role = b.role, nm = auRoleName(role) + '：', ql = function (i) { K.outline.add(i); K.qual.add(i); };
    let rank = auRankList(), top = rank[0].bid > 0 ? rank[0] : null, qn = function (i) { return auQL(it[i].q); };
    let text = null;
    if (role === 'counter') {
        let rs = []; for (let r = 0; r < AU_ROWS; r++) if (K.rowGR[r] === undefined) rs.push(r); let cs = []; for (let c = 0; c < AU_COLS; c++) if (K.colGR[c] === undefined) cs.push(c);
        rs = auShuf(rs).slice(0, AUR_N.rows); cs = auShuf(cs).slice(0, AUR_N.cols); let tq = Math.min(5, site.maxQ), nmq = tq >= 5 ? '金红' : AU_QN[tq] + '色以上', tx = [], gr = function (v) { return v >= 0 && it[v].q >= tq && !def(v).fx; };   // 低档场没有金红，看这场最好的那档
        rs.forEach(function (r) { let h = occ[r].some(gr); K.rowGR[r] = h ? 1 : 0; tx.push('第 ' + (r + 1) + ' 行' + (h ? '有' : '没有') + nmq); });
        cs.forEach(function (c) { let h = occ.some(function (rw) { return gr(rw[c]); }); K.colGR[c] = h ? 1 : 0; tx.push('第 ' + (c + 1) + ' 列' + (h ? '有' : '没有') + nmq); });
        if (tx.length) text = tx.join('，');
    }
    if (role === 'tally') {
        let qs = []; for (let q = 0; q <= site.maxQ; q++) if (K.qCells[q] === undefined) qs.push(q); qs = auShuf(qs).slice(0, AUR_N.tally);
        if (qs.length) { qs.sort(function (x, y) { return x - y; }); text = qs.map(function (q) { let g = it.filter(function (e) { return e.q === q && !AU_BY_ID[e.id].fx; }); K.qCells[q] = g.reduce(function (x, e) { return x + AU_BY_ID[e.id].cells; }, 0); return AU_QN[q] + '色 ' + K.qCells[q] + ' 格'; }).join('，'); }
    }
    if (role === 'serman') {
        let cs = auShuf(AU_CATS.filter(function (c) { return K.catTot[c] === undefined; })).slice(0, AUR_N.cat);
        if (cs.length) text = cs.map(function (c) { let g = it.filter(function (e) { return AU_BY_ID[e.id].cat === c; }); K.catTot[c] = g.reduce(function (x, e) { return x + e.v; }, 0); return g.length ? c + '类有 ' + g.length + ' 件，加起来值 ' + auFmt(auNice(K.catTot[c])) : '没有' + c + '类'; }).join('；');
    }
    if (role === 'fxman') {
        let g = auShuf(ids.filter(function (i) { return !K.qual.has(i); })).slice(0, AUR_N.fxman);
        if (g.length) text = '指了 ' + g.length + ' 件：' + g.map(function (i) { ql(i); if (def(i).fx) { K.fxn[i] = def(i).name; return '特效道具' + def(i).name; } return qn(i) + '，没有特效'; }).join('；');
    }
    if (role === 'measurer' || role === 'stat') {
        let g = ids.filter(function (i) { return !K.outline.has(i); }).sort(function (x, y) { return role === 'stat' ? def(x).cells - def(y).cells || x - y : def(y).cells - def(x).cells || x - y; }).slice(0, role === 'stat' ? AUR_N.small : AUR_N.big), nn = role === 'stat' ? AUR_N.small : AUR_N.big;
        if (g.length) { g.forEach(ql); text = g.map(function (i) { return '占 ' + def(i).cells + ' 格，' + qn(i); }).join('；'); }
        if (role === 'stat' && AUR_N.smallMode === 1) { K.n1 = it.filter(function (e) { return AU_BY_ID[e.id].cells === 1; }).length; text = (text || '') + '。占 1 格的东西有 ' + K.n1 + ' 件'; }
        (role === 'stat' ? (K.smallL = K.smallL || []) : (K.bigL = K.bigL || [])).push.apply(role === 'stat' ? K.smallL : K.bigL, g.map(function (i) { return [def(i).cells, it[i].q]; }));
        let thr = g.length < nn ? (role === 'stat' ? 25 : 0) : def(g[g.length - 1]).cells;
        if (role === 'stat') K.cmin = Math.max(K.cmin || 1, thr); else K.cmax = Math.min(K.cmax === undefined || K.cmax === null ? 25 : K.cmax, thr);
    }
    if (role === 'bookworm') {
        let g = auShuf(ids.filter(function (i) { return !K.name.has(i); })).slice(0, AUR_N.book);
        if (g.length) { g.forEach(function (i) { ql(i); K.name.add(i); }); text = '亮出 ' + g.map(function (i) { return auEName(it[i]); }).join('、') + '，图鉴里能查价钱'; }
    }
    if (role === 'collector') {
        let g = auShuf(ids.filter(function (i) { return def(i).series !== null && def(i).series !== undefined && K.ser[i] === undefined; })).slice(0, AUR_N.ser);
        if (g.length) text = '亮出 ' + g.length + ' 件：' + g.map(function (i) { K.outline.add(i); K.ser[i] = def(i).series; return '是' + AU_SERIES[def(i).series] + '的东西'; }).join('；');
    }
    if (role === 'scanner') {
        let k = Math.max(0, rank.indexOf(b)), n = AUR_N.scan[Math.min(3, k)], r0 = auRi(0, AU_ROWS - n), c0 = auRi(0, AU_COLS - n), got = new Set();
        for (let r = r0; r < r0 + n; r++) for (let c = c0; c < c0 + n; c++) { let v = occ[r][c]; if (v >= 0) got.add(v); else K.empty.add(r * AU_COLS + c); }
        got.forEach(function (i) { ql(i); if (AUR_N.scanVal) K.val.add(i); }); text = '排第 ' + (k + 1) + '，扫了第 ' + (r0 + 1) + ' 行第 ' + (c0 + 1) + ' 列起的 ' + n + '×' + n + '，碰到 ' + got.size + ' 件：' + Array.from(got).map(function (i) { return qn(i); }).join('、');
    }
    if (role === 'sniper' && top === b) {
        let pool = ids.filter(function (i) { return it[i].q >= 4 && !def(i).fx && !K.qual.has(i); });
        let g = AUR_N.snipeMode === 1 ? pool.sort(function (x, y) { return it[y].v - it[x].v; }).slice(0, AUR_N.snipe) : auShuf(pool).slice(0, AUR_N.snipe);
        if (g.length) { g.forEach(ql); text = '亮出 ' + g.length + ' 件：' + g.map(function (i) { return '占 ' + def(i).cells + ' 格，' + qn(i); }).join('；'); } else text = '没有再亮得出的紫色以上';
        if (AUR_N.snipeMode === 2) { let ex = []; [4, 5, 6].forEach(function (q) { K.qCnt[q] = it.filter(function (e) { return e.q === q && !AU_BY_ID[e.id].fx; }).length; ex.push(AU_QN[q] + '色 ' + K.qCnt[q] + ' 件'); }); text = (text || '') + '。' + ex.join('，'); }
    }
    let tgts = rank.filter(function (x) { return x !== b && x.bid > 0; }).slice(0, AUR_N.det);
    if (role === 'detective' && tgts.length) {
        text = tgts.map(function (top) {
            auKGive(top.K, top.Ks, K); if (!G.shout) K.bidSig.push(top.bid);
            let fs = top.K.facts.slice(top.fN), t = top.name + ' 这轮选了「' + (top.cards.length ? top.cards[top.cards.length - 1] : '没选') + '」，出价 ' + auFmt(top.bid) + (fs.length ? '，亮了：' + fs.join('；') : '');
            top.Ks = auKClone(top.K); top.fN = top.K.facts.length; return t;
        }).join('。');
    }
    if (text) K.facts.push(nm + text);
    return text;
}
// kind: 'pre' 每轮开始，'post' 这轮亮价以后，'any' 喊价场每次触发
function auRoleFire(G, kind) {
    if (G.fireN !== undefined) { if (G.fireN >= 4) return; G.fireN++; }
    G.bidders.forEach(function (b) { if (!b.role) return; let post = !!AUR_POST[b.role]; if (kind === 'pre' && post) return; if (kind === 'post' && !post) return; auRoleDo(G, b); });
}
function auNewGame(i, myRole) {
    let a = auA(), site = AU_SITES[i];
    let seed = Math.floor(Math.random() * 1e9) + 1, box = auGenBox(site.key, seed), occ = auOcc(box);
    let me = { name: '你', me: true, role: myRole || a.role || 'counter', bid: 0, tb: Math.random(), cards: [], K: auNewK(), face: typeof myFace === 'function' ? myFace() : 'cat', acc: gState.acc || null, title: typeof myTitle === 'function' ? myTitle() : null, col: auHex(typeof mySkinColor === 'function' ? mySkinColor(0x7d8fa3) : 0x7d8fa3) };
    let roles = AU_ROLES.map(function (r) { return r.key; });
    let ais = AUI_AIN.map(function (n, k) {
        let gz = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
        return { name: n, col: auHex(typeof aiSkinColor === 'function' ? aiSkinColor([0xf08a24, 0x8e8e93, 0xf1dfbd][k]) : [0xf08a24, 0x8e8e93, 0xf1dfbd][k]), face: aiRandomFace(), acc: aiRandomAcc(), title: aiRandomTitle(), role: auPick(roles), pers: auPick(AUI_PERS), bid: 0, tb: Math.random(), cards: [], K: auNewK(), z: Math.max(-1.5, Math.min(1.5, gz)), sig: 0.1, crazy: Math.random() };
    });
    let shout = site.bid === 'shout';
    let G = { vi: i, v: site, box: box, occ: occ, K: me.K, round: 1, refresh: 3, ct: 0, picks: shout ? site.info.length : 0, bidders: [me].concat(ais), log: [], budget: a.assets, det: 0, phase: 'bid', before: { assets: a.assets + site.entry, cols: auCols(), roles: auRoleList().filter(function (r) { return r.done; }).map(function (r) { return r.key; }) }, hideAssets: false };
    ais.forEach(function (b) { b.budget = Math.floor(a.assets * (0.6 + 0.5 * Math.random())); });   // 每个 AI 的钱：玩家资产的 0.6 到 1.1 倍
    G.shout = shout; if (shout) G.fireN = 0;
    return G;
}
function auEnterSite(i) {
    let a = auA(), site = AU_SITES[i]; if (!site || a.assets < site.need || !auOpenNow(site.key)) return;
    if (AUG && AUG.timer) clearInterval(AUG.timer);
    a.assets -= site.entry; saveProgress();
    AUG = auNewGame(i);
    if (site.blind) AUG.log.push('这场看不到别人出价，只看得到排名');
    auStartRound(); auTab = 'auc'; auNote = ''; auRender();
}
function auStartRound() {
    let G = AUG, v = G.v; auSnapAll(G);
    if (G.shout) { if (G.picks > 0) { G.phase = 'info'; G.ct = auWpick(AUI_TIERW[AUI_TIER[G.vi]]); G.offer = auOffer(G.ct); } else auStartCry(); return; }
    if (v.info.indexOf(G.round) >= 0) { G.phase = 'info'; G.ct = auWpick(AUI_TIERW[AUI_TIER[G.vi]]); G.offer = auOffer(G.ct); } else { G.phase = 'bid'; auRoleFire(G, 'pre'); G.pad = auNeed(G.bidders[0]); }
}
function auPickCard(i) {
    let G = AUG, c = G.offer[i]; auApplyCard(c, G.box, G.K, G.occ); G.bidders[0].cards.push(c.name);
    G.bidders.slice(1).forEach(function (a) { let k = auPick(auOffer(G.ct)); auApplyCard(k, G.box, a.K, G.occ); a.cards.push(k.name); });
    G.offer = null; G.log.push('选卡：' + G.bidders.map(function (b) { return b.name + ' ' + b.cards[b.cards.length - 1]; }).join('，'));
    if (G.shout) { G.picks--; auStartRound(); auRender(); return; }
    G.phase = 'bid'; auRoleFire(G, 'pre'); G.pad = auNeed(G.bidders[0]); auRender();
}
function auRefresh() { let G = AUG; if (G.refresh <= 0) return; G.refresh--; G.offer = auOffer(G.ct); auRender(); }
function auRankList() { return AUG.bidders.slice().sort(function (a, b) { return b.bid - a.bid || a.tb - b.tb; }); }
function auRankOf(b) { return b.bid ? auRankList().indexOf(b) + 1 : 0; }
function auNeed(b) { let G = AUG; if (G.v.blind) return b.bid > 0 ? b.bid + 1 : 1; let hi = Math.max.apply(null, G.bidders.map(function (x) { return x.bid; })); return hi > 0 ? hi + 1 : 1; }
var AUI_AIF = 0.45;   // AI 愿意出的价占它估价的几成：AI 要赚钱，不会按估价全出，玩家出得起就拍得到
function auAiMax(a) {
    let G = AUG, total = G.box.items.reduce(function (s, e) { return s + e.v; }, 0);
    let raw = auEst(a.K, G), sg = a.K.bidSig; if (sg.length) { let rf = G.v.rounds > 1 ? Math.max(0, G.round - 1) / (G.v.rounds - 1) : 1, fr = G.shout ? 0.55 : G.round >= G.v.rounds ? 0.9 : (0.3 + 0.55 * rf) * 0.85, imp = Math.max(raw * 0.3, Math.min(raw * 3, sg[sg.length - 1] / Math.max(0.2, fr))); raw = raw * 0.7 + imp * 0.3; }
    let est = Math.max(G.v.maxVal * 0.05, Math.min(G.v.maxVal, raw * Math.exp(a.z * a.sig))), f = { '稳健': 0.8, '冲动': 1 + 0.25 * a.crazy, '抠门': 0.6, '托儿': 0.9 }[a.pers];
    let mx = Math.floor(est * f * AUI_AIF); if (a.budget > 0) mx = Math.min(mx, a.budget);   // AI 的钱跟玩家的资产差不多，不能比场次要求高太多
    return { est: est, max: mx };
}
function auAiBid(a, need) {
    let G = AUG, m = auAiMax(a), est = m.est, max = m.max, last = G.round === G.v.rounds;
    if (a.pers === '托儿' && last && a.bid > est * 0.5) return null;
    if (need > max) return null;
    if (auRankOf(a) === 1 && !last && Math.random() < 0.6) return null;
    let rf = G.v.rounds > 1 ? (G.round - 1) / (G.v.rounds - 1) : 1;
    let target = last ? max * (0.85 + 0.15 * Math.random()) : max * (0.3 + 0.55 * rf) * (0.85 + 0.3 * Math.random());
    let bid = target >= need ? target : need * (1 + { '稳健': 0.1, '冲动': 0.3, '抠门': 0.05, '托儿': 0.3 }[a.pers] * (0.5 + Math.random()));
    bid = Math.min(bid, max); bid = bid >= 1e4 ? Math.floor(bid / 100) * 100 : Math.floor(bid / 10) * 10;
    return Math.max(need, bid);
}
function auSay(b, t) { b.say = t; b.sayAt = Date.now(); b.flash = true; if (typeof auHallSay === 'function') auHallSay(b, t); }
function auResolve(my) {
    let G = AUG, need = G.bidders.map(auNeed);
    if (my === 676767) achEgg('这个数好');
    G.bidders[0].act = my; G.bidders.slice(1).forEach(function (a, i) { a.act = auAiBid(a, need[i + 1]); });
    G.bidders.forEach(function (b) { if (b.act !== null && b.act !== undefined) { b.bid = b.act; b.tb = Math.random(); auSay(b, G.v.blind && !b.me ? '举牌' : auFmt(b.act)); } else auSay(b, '不出'); });
    if (G.v.blind) G.log.push('第 ' + G.round + ' 轮' + (my === null ? '你没出' : '你出 ' + auFmt(my)) + '，排名：' + auRankList().filter(function (b) { return b.bid; }).map(function (b) { return b.name; }).join('，'));
    else G.log.push('第 ' + G.round + ' 轮：' + G.bidders.map(function (b) { return b.name + ' ' + (b.act === null || b.act === undefined ? '不出' : auFmt(b.act)); }).join('，'));
    let bs = G.bidders.map(function (b) { return b.bid; }).filter(function (x) { return x > 0; }).sort(function (a, b) { return b - a; });
    if (G.v.crush && bs.length >= 2 && bs[0] >= bs[1] * G.v.crush) { G.crushed = true; G.log.push('碾压：第一名是第二名的 ' + G.v.crush + ' 倍以上，直接成交'); auOpenBox(); return; }
    if (G.round >= G.v.rounds) { auOpenBox(); return; }
    auRoleFire(G, 'post');
    G.round++; auStartRound(); auRender();
}
function auStartCry() { let G = AUG; auRoleFire(G, 'pre'); G.lastFire = Date.now(); G.phase = 'cry'; G.price = 0; G.leader = null; G.callAt = Date.now(); G.bidders.slice(1).forEach(function (a) { a.next = Date.now() + auRi(700, 2000); }); G.timer = setInterval(auCryTick, 200); }
function auCryNext() { let G = AUG; return G.price ? G.v.steps : [G.v.start]; }
function auShoutTrig(G, gap) { let now = Date.now(); if (G.fireN >= 4 || now - G.lastFire < gap) return false; G.lastFire = now; auRoleFire(G, 'any'); return true; }
function auCryCall(b, add) {
    let G = AUG; G.price += add; G.leader = b; b.bid = G.price; b.tb = Math.random(); G.callAt = Date.now(); G.priceFlash = true;
    auSay(b, G.price === add ? '我要了' : '加 ' + auFmt(add)); G.log.push(G.price === add ? b.name + '起拍 ' + auFmt(add) : b.name + '加 ' + auFmt(add) + '，到 ' + auFmt(G.price));
    G.bidders.slice(1).forEach(function (a) { if (a.next !== Infinity) a.next = Date.now() + auRi(a.pers === '冲动' ? 400 : 700, a.pers === '稳健' ? 2600 : 1900); });
    auShoutTrig(G, 2500);
}
function auCryLeft() { let G = AUG; return Math.max(0, (G.leader ? AUI_CRY_SEC : AUI_CRY_SEC + 2) - (Date.now() - G.callAt) / 1000); }
function auCdText(l) { let G = AUG; if (!G.leader) return '起拍 ' + auFmt(G.v.start) + '，没人要的话 ' + Math.ceil(l) + ' 秒后流拍'; return l > 3 ? '没人加的话 ' + Math.ceil(l) + ' 秒后落锤' : l > 1.5 ? auFmt(G.price) + '，一次' : auFmt(G.price) + '，两次'; }
function auUpdCry() {
    let l = auCryLeft(), b = auRoot && auRoot.querySelector('#au-cdbar'), t = auRoot && auRoot.querySelector('#au-cd'), G = AUG;
    if (b) b.style.width = (l / (G.leader ? AUI_CRY_SEC : AUI_CRY_SEC + 2) * 100) + '%';
    if (t) { let x = auCdText(l); if (t.textContent !== x) { t.textContent = x; if (G.leader && l <= 3) { t.style.color = 'var(--acc)'; t.style.fontWeight = '800'; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); } } }
}
function auCryTick() {
    let G = AUG; if (!G || G.phase !== 'cry') { clearInterval(G && G.timer); return; }
    if (auCryLeft() <= 0) { clearInterval(G.timer); auOpenBox(); return; }
    let now = Date.now(), acted = false;
    G.bidders.slice(1).sort(function () { return Math.random() - 0.5; }).forEach(function (a) {
        if (acted || a === G.leader || now < a.next) return;
        let m = auAiMax(a), cap = a.pers === '托儿' ? Math.min(m.max, m.est * 0.6) : m.max, opts = auCryNext().filter(function (x) { return G.price + x <= cap; });
        if (!opts.length) { a.next = Infinity; return; }
        let add = a.pers === '冲动' ? opts[opts.length - 1] : a.pers === '抠门' ? opts[0] : auPick(opts);
        auCryCall(a, add); acted = true;
    });
    if (!acted && auShoutTrig(G, 6000)) acted = true;
    if (acted) auRender(); else auUpdCry();
}
// ── 开箱：先一件件亮开，再按位置用特效，最后结算 ──
function auClearTm() { auTm.forEach(clearTimeout); auTm = []; }
function auOpenBox() {
    let G = AUG; if (G.timer) clearInterval(G.timer);
    let a = auA(), top = auRankList()[0], w = top.bid > 0 ? top : null;
    G.winner = w; G.phase = 'open'; G.hideAssets = true; G.assetsBefore = a.assets;
    if (typeof auHallGavel === 'function') auHallGavel(w);
    let bx = { seed: G.box.seed, items: G.box.items }, res = auSettleBox(bx);
    G.res = res; G.revSet = new Set(); G.fxN = 0; G.stage = 'reveal';
    G.box.items.forEach(function (e) { a.seen[e.id] = (a.seen[e.id] || 0) + 1; });
    let paid = w && w.me ? w.bid : 0, fin = auFinishGame(G.v.key, G.box, !!(w && w.me), paid, true);
    G.myP = fin.gain; G.gain = fin.gain;
    if (w && w.me) {
        achBump('auWin', 1);
        let bids = G.bidders.map(function (b) { return b.bid || 0; }).sort(function (x, y) { return y - x; });
        if (bids[1] > 0 && bids[0] >= bids[1] * 5 && fin.gain > 0) achEgg('运气！！！');
        if (G.crushed && fin.gain > 0) achEgg('完美');
    }
    G.toWh = []; if (w && w.me) res.rows.filter(function (r) { return G.box.items[r.i].q >= 5 && !AU_BY_ID[r.id].fx; }).forEach(function (r) { G.toWh.push(auENameH(G.box.items[r.i]) + ' 进仓库'); });
    let after = auRoleList().filter(function (r) { return r.done; }).map(function (r) { return r.key; });
    G.unlock = []; let c2 = auCols(); if (c2 > G.before.cols) G.unlock.push('仓库多了 ' + (c2 - G.before.cols) + ' 列，现在 8×' + c2);
    after.forEach(function (k) { if (G.before.roles.indexOf(k) < 0) G.unlock.push('解锁角色：' + AU_ROLES.filter(function (r) { return r.key === k; })[0].name); });
    G.relief = auBankruptOffer(G.v.key);
    auClearTm();
    G.ovAt = Date.now();
    if (auRM()) { let bg = G.box.items.filter(function (e) { return e.q >= 7 && !AU_BY_ID[e.id].fx; }).sort(function (x, y) { return y.q - x.q; })[0]; if (bg) auLuxBanner(auQL(bg.q), auEName(bg), bg.q); auFinishOpen(); return; }
    // 排期：品质越高亮得越慢
    res.reveal.forEach(function (r) {
        let e = G.box.items[r.i], big = e.q >= 7 && !AU_BY_ID[e.id].fx;
        if (big) auTm.push(setTimeout(function () { if (!AUG || AUG !== G) return; if (e.q >= 8) auLuxShow(G, r.i); else { G.spot = r.i; auLuxSound(7); auRenderBox(); } }, 600 + r.at));
        auTm.push(setTimeout(function () { if (!AUG || AUG !== G) return; G.revSet.add(r.i); if (G.spot === r.i) G.spot = null; auRenderBox(); }, 600 + r.at + r.dur));
    });
    let end = 600 + (res.reveal.length ? res.reveal[res.reveal.length - 1].at + res.reveal[res.reveal.length - 1].dur : 0);
    res.steps.forEach(function (s, k) { auTm.push(setTimeout(function () { if (!AUG || AUG !== G) return; G.fxN = k + 1; G.stage = 'fx'; auRender(); }, end + 500 + k * 700)); });
    auTm.push(setTimeout(function () { if (AUG === G) auFinishOpen(); }, end + 600 + res.steps.length * 700));
    G.ovAt = Date.now(); auRender();
}
function auFinishOpen() {
    let G = AUG; if (!G) return; auClearTm(); auLuxClear(); G.spot = null; let was = G.stage; G.stage = 'done'; G.fxN = G.res.steps.length; G.revSet = new Set(G.res.order); G.hideAssets = false; auRender();
    if (was !== 'done' && !G.flown) { G.flown = true; auFly(); }
}
// 拍下的金红东西从箱子里飞进仓库那个页签
function auFly() {
    let G = AUG; if (!G || !G.winner || !G.winner.me || auRM() || !auRoot) return;
    let tab = auRoot.querySelector('[data-a="tab"][data-v="wh"]'); if (!tab) return;
    let to = tab.getBoundingClientRect(), n = 0;
    G.box.items.forEach(function (e, i) {
        if (e.q < 5 || AU_BY_ID[e.id].fx) return;
        let ico = auRoot.querySelector('.ico[data-i="' + i + '"]'); if (!ico) return;
        let r = ico.getBoundingClientRect(), f = document.createElement('div');
        f.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:99;pointer-events:none;';
        f.innerHTML = ico.innerHTML; f.firstChild.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
        auRoot.appendChild(f);
        let dx = to.left + to.width / 2 - (r.left + r.width / 2), dy = to.top + to.height / 2 - (r.top + r.height / 2);
        let an = f.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 40) + 'px) scale(1.25)', opacity: 1, offset: 0.4 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.15)', opacity: 0.2 }], { duration: 900, delay: n * 160, easing: 'ease-in', fill: 'both' });
        an.onfinish = function () { if (f.parentNode) f.parentNode.removeChild(f); tab.classList.remove('wbump'); void tab.offsetWidth; tab.classList.add('wbump'); };
        n++;
    });
}

// ── 钻石和极光钻的揭晓：钻石周围暗下来这一格放光，极光钻整屏出场动画。减少动画的话只打一条横幅 ──
var auLuxEl = null, auLuxBan = null;
function auENameH(e) { let n = auEName(e); return e.q >= 8 ? '<span class="aunm-s">' + n + '</span>' : e.q >= 7 ? '<span class="aunm-d">' + n + '</span>' : n; }
function auLuxCss() {
    if (document.getElementById('au-lux-css')) return;
    let st = document.createElement('style'); st.id = 'au-lux-css';
    st.textContent = '.aulx{position:fixed;inset:0;z-index:300;background:#01020a;overflow:hidden;font-family:system-ui,sans-serif;color:#fff;animation:aulxin .5s ease-out}.aulx .band{position:absolute;left:-30%;width:160%;height:34%;filter:blur(44px);opacity:.6;mix-blend-mode:screen}.aulx .b1{top:8%;background:linear-gradient(90deg,transparent,#69f0ae,#18ffff,transparent);animation:aulxb 4s ease-in-out infinite alternate}.aulx .b2{top:42%;background:linear-gradient(90deg,transparent,#b388ff,#ff80ab,transparent);animation:aulxb 5s ease-in-out infinite alternate-reverse}.aulx .b3{top:62%;background:linear-gradient(90deg,transparent,#18ffff,#69f0ae,transparent);animation:aulxb 3.4s ease-in-out infinite alternate}@keyframes aulxb{0%{transform:translateX(-12%) skewY(-6deg)}100%{transform:translateX(12%) skewY(6deg)}}@keyframes aulxin{0%{opacity:0}100%{opacity:1}}.aulx .art{position:absolute;left:50%;top:42%;pointer-events:none}.aulx .art svg{width:100%;height:100%;overflow:visible}.aulx .art svg rect[stroke-dasharray]{stroke-width:1px}.aulx .ring{position:absolute;left:50%;top:50%;width:20px;height:20px;transform:translate(-50%,-50%);border-radius:50%;border:3px solid #fff;box-shadow:0 0 30px #fff,inset 0 0 20px #18ffff;opacity:0}.aulx .pt{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3px;border-radius:50%;opacity:0}.aulx .ttl{position:absolute;left:0;right:0;top:73%;text-align:center;opacity:0}.aulx .ttl b{display:block;font-size:min(14vw,92px);letter-spacing:.12em;background:linear-gradient(90deg,#69f0ae,#18ffff,#b388ff,#ff80ab,#18ffff,#69f0ae);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:aulxt 1.6s linear infinite;filter:drop-shadow(0 0 12px rgba(255,255,255,.7))}.aulx .ttl span{display:block;font-size:min(6vw,30px);margin-top:6px}.aulx .sk{position:absolute;right:14px;bottom:12px;font-size:13px;color:#cfd8dc}@keyframes aulxt{0%{background-position:0 0}100%{background-position:300% 0}}.aunm-d{color:#2f86d6;font-weight:700;text-shadow:0 0 6px rgba(159,216,255,.9)}.aunm-s{font-weight:700;background:linear-gradient(90deg,#1fbf7a,#12b5c9,#8f5be0,#e0508a,#12b5c9,#1fbf7a);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:aulxt 3s linear infinite}.aulb{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:310;padding:14px 26px;border-radius:14px;color:#fff;text-align:center;font-family:system-ui,sans-serif;background:linear-gradient(120deg,#0b3d3a,#2a1a5e,#5e1a4a,#0b3d3a);background-size:300% 100%;animation:aulxt 3s linear infinite;box-shadow:0 0 26px rgba(105,240,174,.8),0 0 50px rgba(179,136,255,.5);border:2px solid #fff;max-width:90vw}.aulb b{display:block;font-size:22px;letter-spacing:.1em}.aulb span{font-size:14px}.aulb.d{box-shadow:0 0 22px rgba(159,216,255,.9);background:linear-gradient(120deg,#1b3a5e,#3d6ea8,#1b3a5e);background-size:300% 100%}@media (prefers-reduced-motion:reduce){.aulb,.aulx .ttl b,.aulx .band{animation:none}}';
    document.head.appendChild(st);
}
function auLuxSound(q) {
    if (typeof sfxPlay !== 'function') return;
    if (q >= 8) { if (typeof sfxNoise === 'function') { sfxNoise(1.1, 0.04, 400, 7000, 1); setTimeout(function () { sfxNoise(0.8, 0.05, 6000, 800, 1.5); }, 1650); } sfxPlay([392, 523, 659, 784, 1047, 1319], 0.5, 0.07, 'triangle'); setTimeout(function () { sfxPlay([1047, 1319, 1568, 2093, 2637], 0.9, 0.08, 'sine'); }, 1300); setTimeout(function () { sfxPlay([2093, 2637, 3136], 0.5, 0.05, 'sine'); }, 2200); }
    else sfxPlay([880, 1109, 1319, 1760], 0.5, 0.06, 'sine');
}
function auLuxClear() {
    if (auLuxEl) { try { if (auLuxEl.parentNode) auLuxEl.parentNode.removeChild(auLuxEl); } catch (e) { } auLuxEl = null; }
    if (auLuxBan) { try { if (auLuxBan.parentNode) auLuxBan.parentNode.removeChild(auLuxBan); } catch (e) { } auLuxBan = null; }
}
// 一条横幅：成就、减少动画时用
function auLuxBanner(title, sub, q) {
    auLuxCss(); if (auLuxBan && auLuxBan.parentNode) auLuxBan.parentNode.removeChild(auLuxBan);
    let d = document.createElement('div'); d.className = 'aulb' + (q === 7 ? ' d' : ''); d.innerHTML = '<b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
    document.body.appendChild(d); auLuxBan = d; auLuxSound(q === undefined ? 7 : q);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); if (auLuxBan === d) auLuxBan = null; }, 3200);
}
// 极光钻出场：全屏暗下来，极光扫过，东西从格子里飞到中间转一圈，炸开光和粒子，大字打出名字和品质，几秒后飞回格子
function auLuxShow(G, i) {
    let e = G.box.items[i], it = AU_BY_ID[e.id], a = auA();
    if (auRM() || !auRoot || !document.body.animate) { auLuxBanner(auQL(e.q), auEName(e), e.q); return; }
    auLuxCss(); auLuxClear();
    let first = !a.sdSeen, fin = false;
    let o = document.createElement('div'); o.className = 'aulx'; o.innerHTML = '<div class="band b1"></div><div class="band b2"></div><div class="band b3"></div>' + (first ? '' : '<div class="sk">点一下跳过</div>');
    let sz = Math.min(innerWidth, innerHeight * 0.8) * 0.44, ar = Math.max(it.shape.length, it.shape[0].length), cw = sz * it.shape[0].length / ar, ch = sz * it.shape.length / ar;
    let art = document.createElement('div'); art.className = 'art'; art.style.cssText = 'width:' + cw + 'px;height:' + ch + 'px;margin:' + (-ch / 2) + 'px 0 0 ' + (-cw / 2) + 'px;'; art.innerHTML = auSvgOf(it, false, e.q, true); o.appendChild(art);
    let ring = document.createElement('div'); ring.className = 'ring'; o.appendChild(ring);
    let ttl = document.createElement('div'); ttl.className = 'ttl'; ttl.innerHTML = '<b>' + AU_QN[e.q] + '</b><span>' + auEName(e) + '　' + auFmt(e.v) + '</span>'; o.appendChild(ttl);
    document.body.appendChild(o); auLuxEl = o; auLuxSound(8);
    let bx = auRoot.querySelector('.box .c'), br = bx ? bx.getBoundingClientRect() : null, cx0 = innerWidth / 2, cy0 = innerHeight * 0.42, sx = 0, sy = 0, s0 = 0.12;
    if (br) { sx = br.left + (e.c + it.shape[0].length / 2) * br.width - cx0; sy = br.top + (e.r + it.shape.length / 2) * br.height - cy0; s0 = Math.max(0.06, br.width * it.shape[0].length / cw); }
    let an = art.animate([{ transform: 'translate(' + sx + 'px,' + sy + 'px) scale(' + s0 + ') rotate(0deg)', opacity: 0.2 }, { transform: 'translate(0,0) scale(1.05) rotate(360deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(0,0) scale(1) rotate(360deg)', opacity: 1, offset: 0.8 }, { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(' + s0 + ') rotate(360deg)', opacity: 0.3 }], { duration: 4600, delay: 300, easing: 'ease-in-out', fill: 'both' });
    ring.animate([{ width: '20px', height: '20px', opacity: 0.95 }, { width: Math.max(innerWidth, innerHeight) * 1.6 + 'px', height: Math.max(innerWidth, innerHeight) * 1.6 + 'px', opacity: 0 }], { duration: 1100, delay: 1700, easing: 'ease-out', fill: 'both' });
    let cols = ['#fff', '#69f0ae', '#18ffff', '#ff80ab', '#b9f6ca', '#b388ff'];
    for (let k = 0; k < 44; k++) {
        let pt = document.createElement('div'); pt.className = 'pt'; pt.style.background = cols[k % cols.length]; pt.style.boxShadow = '0 0 8px ' + cols[k % cols.length]; o.appendChild(pt);
        let ang = Math.random() * 6.283, d = 120 + Math.random() * Math.min(innerWidth, innerHeight) * 0.55;
        pt.animate([{ transform: 'translate(0,0) scale(1.6)', opacity: 1 }, { transform: 'translate(' + Math.cos(ang) * d + 'px,' + Math.sin(ang) * d + 'px) scale(.2)', opacity: 0 }], { duration: 1200 + Math.random() * 700, delay: 1700, easing: 'ease-out', fill: 'both' });
    }
    ttl.animate([{ opacity: 0, transform: 'scale(2.2)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 500, delay: 1900, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'both' });
    ttl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 4400, fill: 'forwards' });
    let end = function () { if (fin) return; fin = true; a.sdSeen = 1; saveProgress(); if (o.parentNode) o.parentNode.removeChild(o); if (auLuxEl === o) auLuxEl = null; };
    setTimeout(end, 5000);
    if (!first) o.addEventListener('click', end);
}
// ── 画面 ──
function auEnter() {
    auLuxCss();
    if (auRoot) return;
    nav('none'); document.getElementById('ui-layer').classList.add('hidden');
    let st = document.createElement('style'); st.id = 'au-style'; st.textContent = AUI_CSS + (typeof AUH_CSS === 'string' ? AUH_CSS : ''); document.head.appendChild(st);
    auOpenTick = setInterval(function () { if (auRoot && !AUG && auTab === 'ven') auRender(); }, 30000);
    auRoot = document.createElement('div'); auRoot.className = 'au'; auRoot.id = 'au-root'; document.body.appendChild(auRoot);
    auRoot.innerHTML = '<div class="wrap"><header><h1>拍卖行</h1><div class="money"><b id="au-assets">0</b><span>拍卖行资产</span></div><div class="tabs" id="au-tabs"></div></header><div id="au-note"></div><div id="au-hallbar" style="display:none"><button class="ghost" data-a="hall"></button><button data-a="hact" data-v="ear">竖耳朵听</button><button data-a="hact" data-v="meas">用爪子量</button><button data-a="hact" data-v="book">翻图鉴</button><span class="mute"> WASD 走，E 回座位</span></div><div id="au-hallhost" style="display:none"><div class="hpad"><button data-d="l">左</button><button data-d="u">前</button><button data-d="d">后</button><button data-d="r">右</button><button data-d="e" class="sit">坐</button></div></div><main id="au-view"></main></div>';
    auRoot.addEventListener('click', auClick);
    addEventListener('keydown', auEsc, true);
    let g = auIdleClaim(); if (g > 0) auNote = '挂机攒了 ' + auFmt(g); saveProgress();
    AUG = null; auTab = 'ven'; auShown = null; auRender();
    if (tutShouldPlay('auction')) auTutPlay();
}
tutRegister('auction', function () { if (!auRoot) auEnter(); auTutPlay(); });
function auTutPlay() {
    let L = MODE_RULES.auction.lines();
    showSysModal('拍卖行', L.map(function (t) { return '<div style="margin:4px 0;">' + t + '</div>'; }).join(''), [{ label: '知道了', onClick: function () { tutMark('auction'); } }]);
}
var auOpenTick = 0;
function auExit() {
    if (!auRoot) return;
    if (typeof auhStop === 'function') auhStop();
    auClearTm(); if (AUG && AUG.timer) clearInterval(AUG.timer); AUG = null; if (auOpenTick) { clearInterval(auOpenTick); auOpenTick = 0; } auLuxClear(); if (typeof auhStop === 'function') auhStop();
    removeEventListener('keydown', auEsc, true);
    let st = document.getElementById('au-style'); if (st && st.parentNode) st.parentNode.removeChild(st);
    if (auRoot.parentNode) auRoot.parentNode.removeChild(auRoot);
    auRoot = null; saveProgress();
    nav('screen-lobby'); selectGameMode('auction');
}
function auEsc(e) {
    if (e.key !== 'Escape' || !auRoot) return;
    if (document.getElementById('au-cat')) return;   // 图鉴自己会关
    e.preventDefault(); e.stopPropagation();
    if (AUG && AUG.phase !== 'open') { auGiveUp(); return; }
    if (AUG && AUG.phase === 'open' && AUG.stage !== 'done') { auFinishOpen(); return; }
    if (auTab !== 'ven') { auTab = 'ven'; auRender(); return; }
    auExit();
}
function auGiveUp() {
    showSysModal('放弃这局', '放弃了，入场消耗不退。', [{ label: '放弃', color: '#cf3424', onClick: function () { auClearTm(); if (AUG && AUG.timer) clearInterval(AUG.timer); let a = auA(); a.games++; a.lastSite = AUG.v.key; a.lastLoss = AUG.v.entry; AUG = null; auTab = 'ven'; saveProgress(); auRender(); } }, { label: '接着拍' }]);
}
function auSetAssets() {
    let el = auRoot && auRoot.querySelector('#au-assets'); if (!el) return;
    let to = AUG && AUG.hideAssets ? AUG.assetsBefore : auA().assets;
    if (auShown === null || auRM() || to === auShown) { auShown = to; el.textContent = auFmt(to); return; }
    let from = auShown, t0 = performance.now(); auShown = to; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    let step = function (t) { if (!auRoot) return; let k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); el.textContent = auFmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function auRender() {
    if (!auRoot) return;
    auSetAssets();
    let live = AUG && AUG.phase !== 'open', tabs = [['ven', '场次'], ['wh', '仓库'], ['dex', '图鉴']]; if (AUG) tabs.push(['auc', live ? '拍卖中' : '上一局']);
    auRoot.querySelector('#au-tabs').innerHTML = tabs.map(function (t) { return '<button class="' + (auTab === t[0] ? 'on' : '') + '" data-a="tab" data-v="' + t[0] + '" ' + (live && t[0] !== 'auc' && t[0] !== 'dex' ? 'disabled' : '') + '>' + t[1] + '</button>'; }).join('') + '<button data-a="leave" style="margin-left:auto">' + (live ? '放弃' : '回大厅') + '</button>';
    auRoot.querySelector('#au-note').innerHTML = auNote ? '<p class="note">' + auNote + '</p>' : '';
    let pi = auRoot.querySelector('#au-bidin'), pv = pi ? pi.value : null;
    auRoot.querySelector('#au-view').innerHTML = auTab === 'wh' ? auVWh() : auTab === 'auc' && AUG ? auVAuc() : auVVen();
    let p2 = auRoot.querySelector('#au-bidin'); if (p2 && pv !== null && AUG && AUG.phase === 'bid' && AUG.keepPad) p2.value = pv;
    if (typeof auHallSync === 'function') auHallSync();
    if (AUG && auTab === 'auc') { AUG.bidders.forEach(function (b) { b.flash = false; }); AUG.priceFlash = false; AUG.logSeen = AUG.log.length; AUG.factSeen = AUG.K.facts.length; }
}
function auRenderBox() { let el = auRoot && auRoot.querySelector('#au-boxhost'); if (el && AUG) el.innerHTML = auVBox(); }
function auVVen() {
    let a = auA(), roles = auRoleList(), cur = a.role || 'counter';
    let ch = roles.map(function (c) { let pr = c.need ? c.have / c.need : 1; return '<button class="' + (cur === c.key ? 'on' : '') + '" data-a="char" data-v="' + c.key + '" ' + (c.done ? '' : 'disabled') + '><b>' + c.name + '</b><small>' + c.info + '</small>' + (c.done ? '' : '<small>' + c.task + '解锁，' + auFmt(c.have) + '/' + auFmt(c.need) + '</small><div class="bar"><i style="width:' + (pr * 100) + '%"></i></div>') + '</button>'; }).join('');
    let vs = AU_SITES.map(function (v, i) { return '<button class="fadeup" style="animation-delay:' + i * 40 + 'ms" data-a="enter" data-v="' + i + '" ' + (a.assets < v.need || !auOpenNow(v.key) ? 'disabled' : '') + '><b>' + v.name + '</b><span class="lvl">' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<i class="' + (k <= AUI_TIER[i] ? 'f' : '') + '"></i>'; }).join('') + '</span><span><span class="tier">价值' + v.tier + '</span> <span class="tier md">' + (v.bid === 'shout' ? '喊价' : '每轮出价') + '</span>' + (v.blind ? ' <span class="tier">不亮价</span>' : '') + '</span>' + (v.timed ? '<span class="tier">限时</span> <span class="mute">' + (auOpenNow(v.key) ? '现在开着' : '还有 ' + auLeftText(auNextOpen(v.key) - Date.now()) + ' 开') + '，' + auTimedText(v.key) + '</span>' : '') + '<span class="mute">资产要求 ' + auFmt(v.need) + '</span><span class="mute">入场 ' + auFmt(v.entry) + '</span></button>'; }).join('');
    return '<details ' + (a.games ? '' : 'open') + '><summary>怎么玩</summary><ul><li>一局只拍一箱，箱子 15 行 30 列，开拍时什么都看不见。</li><li>信息卡三张挑一张，同一轮所有人都是同一档，一局能换 3 次。</li><li>喊价场有起拍价，只能按定好的几档加，6 秒没人跟就落锤。</li><li>每轮出价场没有起拍价，大家每轮偷偷出一个价一起亮，下一轮要比上轮最高价高。</li><li>第一名到了第二名的几倍就算碾压，立刻成交。有的场次不亮价，只看排名。</li><li>赚亏是箱子总值减出价减入场，金红也算。算完金红自动进仓库挂机，不能卖。仓库靠做任务变大。</li><li>场次越高，入场越贵，箱子越值钱，能开出的品质越高。</li><li>玩完钱不够再进这个场次，能领破产金，数目只看场次，每天 3 次。</li><li>图鉴随时能看，一共 ' + AU_ITEMS.length + ' 件，' + AU_FX.length + ' 件是特效道具。</li></ul></details>' +
        '<h2>选角色</h2><div class="chars">' + ch + '</div><h2>选场次</h2><div class="ven">' + vs + '</div><p class="mute">打了 ' + a.games + ' 局，拍下 ' + a.boxes + ' 箱，一共赚过 ' + auFmt(a.totalGain) + '。</p>';
}
function auCellStyle(id, r, c, occ, col, fill) {
    let e = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].map(function (x) { return x[0] < 0 || x[0] >= occ.length || x[1] < 0 || x[1] >= occ[0].length || occ[x[0]][x[1]] !== id; });
    let sh = [e[0] ? 'inset 0 2px 0 ' + col : '', e[1] ? 'inset -2px 0 0 ' + col : '', e[2] ? 'inset 0 -2px 0 ' + col : '', e[3] ? 'inset 2px 0 0 ' + col : ''];
    if (fill) {
        let same = function (rr, cc) { return rr >= 0 && rr < occ.length && cc >= 0 && cc < occ[0].length && occ[rr][cc] === id; };
        if (!e[1]) sh.push('1px 0 0 ' + fill);
        if (!e[2]) sh.push('0 1px 0 ' + fill);
        if (!e[1] && !e[2] && same(r + 1, c + 1)) sh.push('1px 1px 0 ' + fill);
    }
    sh = sh.filter(Boolean).join(',');
    return 'box-shadow:' + (sh || 'none');
}
function auVBox() {
    let G = AUG, occ = G.occ, items = G.box.items, K = G.K, open = G.phase === 'open', rev = G.revSet || new Set(), done = open && G.stage === 'done';
    let h = '<div class="lb" style="grid-area:1/1"></div>', ic = '', n = 0;
    for (let c = 0; c < AU_COLS; c++) h += '<div class="lb ' + (K.colHit[c] ? 'hit' : '') + '" style="grid-area:1/' + (c + 2) + '">' + (c === 0 || (c + 1) % 5 === 0 ? c + 1 : '') + '</div>';
    for (let r = 0; r < AU_ROWS; r++) {
        h += '<div class="lb ' + (K.rowHit[r] ? 'hit' : '') + '" style="grid-area:' + (r + 2) + '/1">' + (r + 1) + '</div>';
        for (let c = 0; c < AU_COLS; c++) {
            let id = occ[r][c], key = r * AU_COLS + c, cls = 'c', sty = 'grid-area:' + (r + 2) + '/' + (c + 2) + ';', tt = '', da = '', shown = id >= 0 && (rev.has(id) || (!open && K.qual.has(id)) || id === G.spot);
            if (shown) { let e = items[id], q = e.q; cls += ' k' + (e.up ? ' upg' : '') + (q >= 8 ? ' qs' : q >= 7 ? ' qd' : '') + (id === G.spot ? ' spl' : ''); sty += (q >= 7 ? '' : 'background:' + AU_QCOL[q] + ';') + auCellStyle(id, r, c, occ, '#1d1a17', rev.has(id) ? (q >= 7 ? '#9fd8ff' : AU_QCOL[q]) : null); tt = rev.has(id) || K.full.has(id) ? auEName(e) + ' ' + auFmt(e.v) : auQL(e.q) + (K.val.has(id) ? ' ' + auFmt(e.v) : ''); da = ' data-a="dexs" data-v="' + id + '"'; }
            else if (id >= 0 && K.outline.has(id)) { cls += ' out'; sty += auCellStyle(id, r, c, occ, '#f4efe7'); tt = K.val.has(id) ? '值 ' + auFmt(items[id].v) : '点一下查图鉴'; da = ' data-a="dexs" data-v="' + id + '"'; }
            else if (K.empty.has(key) || (open && G.stage !== 'reveal' && id < 0)) cls += ' emp';
            h += '<div class="' + cls + '"' + (tt ? ' title="' + tt + '"' : '') + ' style="' + sty + '"' + da + '></div>';
        }
    }
    items.forEach(function (e, i) {
        if (!(rev.has(i) || i === G.spot || (!open && K.full.has(i)))) return;
        let it = AU_BY_ID[e.id], r0 = e.r, c0 = e.c, r1 = e.r + it.shape.length - 1, c1 = e.c + it.shape[0].length - 1;
        ic += '<div class="ico pop' + (i === G.spot ? ' spi' : '') + '" data-i="' + i + '" style="grid-area:' + (r0 + 2) + '/' + (c0 + 2) + '/' + (r1 + 3) + '/' + (c1 + 3) + ';">' + auSvgOf(it, true, e.q, done) + '</div>';
    });
    return '<div class="boxw"><div class="box' + (G.spot !== undefined && G.spot !== null ? ' spot' : '') + (done ? ' done' : '') + '">' + h + ic + '</div></div><div class="legend">' + AU_QN.map(function (q, i) { return '<span><i class="' + (i >= 8 ? 'qs' : i >= 7 ? 'qd' : '') + '" style="' + (i >= 7 ? '' : 'background:' + AU_QCOL[i]) + '"></i>' + q + '</span>'; }).join('') + '<span><i style="background:#4a453e;outline:2px solid #f4efe7;outline-offset:-2px"></i>只知道轮廓，点了查图鉴</span><span><i style="background:repeating-linear-gradient(45deg,#24211e 0 3px,#34302a 3px 6px)"></i>确定是空的</span></div>';
}
// 开箱一开始就盖章：箱盖掀开，盖上成交、碾压或流拍。重画时按已过去的时间接着播，不重来
function auOv() {
    let G = AUG; if (!G || G.phase !== 'open' || !G.ovAt) return '';
    let el = Date.now() - G.ovAt; if (el > 3200 || auRM()) return '';
    return (el < 800 ? '<div class="lid" style="animation-delay:-' + el + 'ms"></div>' : '') + '<div class="stamp' + (G.crushed ? ' cr' : '') + '" style="animation-delay:' + (500 - el) + 'ms">' + (G.crushed ? '碾压' : G.winner ? '成交' : '流拍') + '</div>';
}
function auVSeats() {
    let G = AUG, v = G.v, open = G.phase === 'open', now = Date.now();
    return '<div class="seats">' + G.bidders.map(function (b) {
        let rk = auRankOf(b), hid = v.blind && !b.me && !open, age = now - (b.sayAt || 0), pv = b.bid ? (hid ? '？' : auFmt(b.bid)) : '没出', rl = AU_ROLES.filter(function (r) { return r.key === b.role; })[0];
        return '<div class="seat' + (b.me ? ' me' : '') + '">' + (b.say && age < 1400 ? '<span class="bub" style="animation-delay:-' + age + 'ms">' + b.say + '</span>' : '') + (rk ? '<span class="rk">第 ' + rk + '</span>' : '') + auCatSvg(b.col, b.me, b.face, b.acc) + '<div class="nm">' + b.name + '</div>' + (b.title && typeof TITLES !== 'undefined' && TITLES[b.title] ? '<div class="ch">' + TITLES[b.title].name + '</div>' : '') + '<div class="ch">' + (rl ? rl.name : '') + '</div><span class="paddle' + (rk === 1 ? ' r1' : '') + (b.bid ? '' : ' no') + (b.flash ? ' raise' : '') + '">' + pv + '</span>' + (b.cards.length ? '<div class="lc">' + b.cards[b.cards.length - 1] + '</div>' : '') + '</div>';
    }).join('') + '</div>';
}
function auVAuc() {
    let G = AUG, v = G.v, me = G.bidders[0], act = '';
    if (G.phase === 'info') act = '<h3>选一张信息卡</h3><p class="mute" style="margin:0 0 8px">这轮所有人都是' + AUI_TN[G.ct] + '卡</p><div class="cards3">' + G.offer.map(function (c, i) { return '<button class="card t' + c.t + ' deal" style="animation-delay:' + i * 110 + 'ms" data-a="card" data-v="' + i + '"><small>' + AUI_TN[c.t] + '</small><span>' + c.name + '</span><span class="gl"></span></button>'; }).join('') + '</div><div class="row" style="margin-top:10px"><button data-a="refresh" ' + (G.refresh > 0 ? '' : 'disabled') + '>换一批</button><span class="mute">这局还能换 ' + G.refresh + ' 次</span></div>';
    else if (G.phase === 'bid') {
        let need = auNeed(me), can = need <= G.budget, st = Math.max(10, v.entry);
        act = '<h3>第 ' + G.round + ' 轮，举牌出价</h3><p class="mute" style="margin:0 0 8px">' + (can ? (need <= 1 ? '这轮没有最低价' : '最少 ' + auFmt(need)) + '，你最多能出 ' + auFmt(G.budget) : '钱不够跟了，只能不出') + (v.blind ? '。这场不亮价' : '') + (v.crush ? '。到第二名 ' + v.crush + ' 倍就碾压成交' : '') + '</p>' +
            (can ? '<div class="pad"><input class="padin" type="number" id="au-bidin" inputmode="numeric" min="' + need + '" max="' + G.budget + '" value="' + Math.min(G.budget, Math.max(need, G.pad || need)) + '"><div class="row"><button class="chip" data-a="q" data-v="' + need + '">最低</button>' + [st, st * 5, st * 20].map(function (k) { return '<button class="chip" data-a="padd" data-v="' + k + '">+' + auFmt(k) + '</button>'; }).join('') + '</div><div class="row"><button class="main" data-a="bid" style="flex:1;font-size:18px">举牌出价</button><button data-a="pass">这轮不出</button></div></div>' : '<div class="row"><button class="main" data-a="pass">不出</button></div>');
    } else if (G.phase === 'cry') {
        let opts = auCryNext(), room = G.budget - G.price, l = auCryLeft(), lead = G.leader && G.leader.me;
        act = '<h3>喊价</h3><div class="price"><span class="' + (G.priceFlash ? 'bump' : '') + '">' + (G.price ? auFmt(G.price) : '等人起拍') + '</span></div><p class="mute" style="margin:4px 0 8px">' + (G.leader ? '现在最高：' + G.leader.name : '起拍价 ' + auFmt(v.start)) + '</p><div class="cdw"><div id="au-cdbar" style="width:' + (l / (G.leader ? AUI_CRY_SEC : AUI_CRY_SEC + 2) * 100) + '%"></div></div><p class="mute" id="au-cd" style="margin:6px 0 10px">' + auCdText(l) + '</p>' +
            (lead ? '<p style="margin:0;font-weight:800">你是最高价，等别人跟</p>' : '<div class="incs">' + opts.map(function (x) { return '<button data-a="cry" data-v="' + x + '" ' + (x <= room ? '' : 'disabled') + '>' + (G.price ? '加 ' : '起拍 ') + auFmt(x) + '</button>'; }).join('') + '</div><p class="mute" style="margin:6px 0 0">' + (opts[0] <= room ? '加价只能按这几档，你最多还能加 ' + auFmt(room) : '钱不够跟了') + '</p>');
    } else act = auVRes();
    let status = G.phase === 'open' ? '开箱了' : G.shout ? (G.phase === 'info' ? '开喊前选信息，还剩 ' + G.picks + ' 次' : '喊价中') : '第 ' + G.round + ' 轮，共 ' + v.rounds + ' 轮';
    return '<div class="ahead"><b>' + v.name + '</b><span class="tier md">' + (G.shout ? '喊价' : '每轮出价') + '</span>' + (v.blind ? '<span class="tier">不亮价</span>' : '') + '<span>' + status + '</span><button class="sp" data-a="dexopen">图鉴</button></div>' + auVSeats() + '<div class="ovwrap" style="position:relative;border-radius:14px;overflow:hidden"><div id="au-boxhost">' + auVBox() + '</div>' + auOv() + '</div>' +
        '<div class="abody"><div class="panel">' + act + '</div><div><div class="panel"><h3>你知道的</h3>' + (G.K.facts.length ? '<ul>' + G.K.facts.map(function (f, k) { return '<li class="' + (k >= (G.factSeen || 0) ? 'fadeup' : '') + '">' + f + '</li>'; }).join('') + '</ul>' : '<p class="mute" style="margin:0">还什么都不知道</p>') + '</div>' +
        '<details style="margin-top:12px" ' + (G.phase === 'open' ? '' : 'open') + '><summary>记录</summary>' + (G.log.length ? '<ol>' + G.log.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>' : '<p class="mute" style="margin:6px 0 0">还没人出价</p>') + '</details></div></div>';
}
function auVRes() {
    let G = AUG, w = G.winner, res = G.res, me = w && w.me;
    if (G.stage !== 'done') {
        let lines = res.steps.slice(0, G.fxN).map(function (s) { let fx = AU_BY_ID[s.fx]; let hit = s.targets.map(function (i) { return AU_BY_ID[G.box.items[i].id].name; }); return '<li class="fadeup">' + fx.name + '：' + (hit.length ? hit.join('、') : '没起作用') + '</li>'; }).join('');
        return '<h3>开箱</h3><p class="mute">' + (G.stage === 'reveal' ? '一件件亮开，品质越高亮得越慢' : '特效按位置一个个生效') + '</p>' + (lines ? '<ul>' + lines + '</ul>' : '') + '<div class="row" style="margin-top:8px"><button data-a="skip">跳过动画</button></div>';
    }
    let total = res.total, paid = w ? w.bid : 0, v = G.v, rows = res.rows.slice().sort(function (a, b) { return b.v - a.v; }).map(function (r, k) { let it = AU_BY_ID[r.id], q0 = G.box.items[r.i].q; return '<tr class="fadeup" style="animation-delay:' + k * 40 + 'ms"><td>' + auArt(it, 40, 28, 14) + '</td><td>' + auENameH(G.box.items[r.i]) + (it.fx ? ' <span class="mute">特效</span>' : '') + (r.notes.length ? ' <span class="mute">' + r.notes.join('，') + '</span>' : '') + '</td><td><span class="q" style="background:' + AU_QCOL[r.q] + '"></span>' + (r.q !== q0 ? AU_QN[q0] + '到' + AU_QN[r.q] : AU_QN[r.q]) + '</td><td class="n">' + auFmt(r.v) + '</td></tr>'; }).join('');
    let head, sum = '';
    if (!w) head = '<p class="big">流拍了</p><p>没人出价，这箱值 ' + auFmt(total) + '。你亏了入场 ' + auFmt(v.entry) + '。</p>';
    else if (me) { let p = total - w.bid - v.entry; head = '<p class="big ' + (p >= 0 ? 'good' : 'bad') + '">你拍下了，' + (p >= 0 ? '赚' : '亏') + ' ' + auFmt(Math.abs(p)) + '</p>'; sum = '<div class="sum"><span>箱子总值</span><b>' + auFmt(total) + '</b><span>你出价</span><b>-' + auFmt(w.bid) + '</b><span>入场</span><b>-' + auFmt(v.entry) + '</b><span>这局</span><b class="' + (p >= 0 ? 'good' : 'bad') + '">' + (p >= 0 ? '+' : '') + auFmt(p) + '</b></div>'; }
    else { let p = total - w.bid; head = '<p class="big">' + w.name + '拍下了</p><p>它出了 ' + auFmt(w.bid) + '，这箱值 ' + auFmt(total) + '，它' + (p >= 0 ? '赚' : '亏') + '了 ' + auFmt(Math.abs(p)) + '。你亏了入场 ' + auFmt(v.entry) + '。</p>'; }
    let steps = res.steps.map(function (s) { let fx = AU_BY_ID[s.fx], hit = s.targets.map(function (i) { return AU_BY_ID[G.box.items[i].id].name; }); return '<li>' + fx.name + '：' + (hit.length ? hit.join('、') : '没起作用') + '</li>'; }).join('');
    let a = auA(), can = a.assets >= v.need;
    return '<h3>开箱</h3>' + head + (steps ? '<p style="margin:6px 0 2px"><b>特效</b></p><ul>' + steps + '</ul>' : '') + '<div style="margin-top:8px;overflow-x:auto"><table><tr><th></th><th>东西</th><th>品质</th><th class="n">值</th></tr>' + rows + '</table></div>' + sum +
        (G.toWh.length ? '<p style="margin:10px 0 2px"><b>进仓库</b></p><ul>' + G.toWh.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>' : '') + (G.unlock.length ? '<p class="note" style="margin-top:10px">' + G.unlock.join('，') + '</p>' : '') +
        (G.relief > 0 && !G.reliefTaken ? '<div class="note" style="margin-top:10px">钱不够再进' + v.name + '了，可以领破产金。<div class="row" style="margin-top:6px"><button class="main" data-a="relief">领 ' + auFmt(G.relief) + '</button></div></div>' : '') + (G.reliefTaken ? '<p class="note" style="margin-top:10px">领到破产金 ' + auFmt(G.reliefGot) + '</p>' : '') +
        '<div class="row" style="margin-top:12px"><button class="main" data-a="enter" data-v="' + G.vi + '" ' + (can ? '' : 'disabled') + '>再来一局</button><button data-a="tab" data-v="ven">回场次</button>' + (G.toWh.length ? '<button data-a="tab" data-v="wh">看仓库</button>' : '') + '</div>';
}
// ── 仓库 ──
function auTryPlace(id, rot0, q) {
    let a = auState(), cols = auCols();
    for (let k = 0; k < 4; k++) { let rot = ((rot0 || 0) + k) % 4; for (let c = 0; c < cols; c++) for (let r = 0; r < AU_WH_ROWS; r++) if (auCanPlace(id, r, c, rot)) { let p = { id: id, r: r, c: c, rot: rot }; if (q && q !== AU_BY_ID[id].q) p.q = q; a.wh.push(p); return true; } }
    return false;
}
function auVWh() {
    let a = auState(), g = auWhGrid(), cols = auCols(), h = '';
    for (let r = 0; r < AU_WH_ROWS; r++) for (let c = 0; c < cols; c++) {
        let i = g[r][c]; if (i < 0) { h += '<div class="c"></div>'; continue; }
        let p = a.wh[i], it = AU_BY_ID[p.id], e = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].map(function (x) { return x[0] < 0 || x[0] >= AU_WH_ROWS || x[1] < 0 || x[1] >= cols || g[x[0]][x[1]] !== i; });
        let sh = [e[0] ? 'inset 0 2px 0 #1d1a17' : '', e[1] ? 'inset -2px 0 0 #1d1a17' : '', e[2] ? 'inset 0 -2px 0 #1d1a17' : '', e[3] ? 'inset 2px 0 0 #1d1a17' : ''].filter(Boolean).join(',');
        let wq = auPq(p);
        h += '<div class="c it' + (wq >= 8 ? ' qs' : wq >= 7 ? ' qd' : '') + '" data-a="unplace" data-v="' + i + '" title="' + it.name + (wq !== it.q ? '，' + AU_QN[wq] : '') + '" style="' + (wq >= 7 ? '' : 'background:' + AU_QCOL[wq] + ';') + 'box-shadow:' + (sh || 'none') + '"></div>';
    }
    // 没转方向的东西把画叠在格子上，钻石和极光钻的光效也在这里
    a.wh.forEach(function (p) { if (p.rot) return; let d = AU_BY_ID[p.id]; h += '<div class="ico" style="grid-area:' + (p.r + 1) + '/' + (p.c + 1) + '/' + (p.r + 1 + d.shape.length) + '/' + (p.c + 1 + d.shape[0].length) + ';">' + auSvgOf(d, true, auPq(p)) + '</div>'; });
    let ts = auTaskList(), left = ts.filter(function (t) { return !t.done; });
    let per = auIdlePerHour();
    let sers = AU_SERIES.map(function (s, k) {
        let all = AU_ITEMS.filter(function (d) { return d.series === k; }), have = new Set(a.wh.map(function (p) { return p.id; }).filter(function (id) { return AU_BY_ID[id].series === k; }));
        return '<li><b>' + s + '</b> ' + have.size + '/' + all.length + (have.size >= 2 ? '，加 ' + Math.round(auSerBonus(k, have.size) * 100) + '%' : '') + '<div class="row" style="gap:6px;margin-top:4px">' + all.map(function (d) { return '<span title="' + d.name + '" style="opacity:' + (have.has(d.id) ? 1 : 0.25) + '">' + auArt(d, 40, 30, 14) + '</span>'; }).join('') + '</div></li>';
    }).join('');
    let st = a.store.map(function (x, i) { let id = typeof x === 'string' ? x : x.id, d = AU_BY_ID[id], sq = typeof x === 'string' ? d.q : x.q; return '<div>' + auArt(d, 40, 30, 14, sq) + '<b>' + d.name + (sq !== d.q ? '，' + AU_QN[sq] : '') + '</b><span class="mute">' + d.cells + ' 格</span><button data-a="place" data-v="' + i + '">摆进去</button><button data-a="rot" data-v="' + i + '">换个方向再摆</button></div>'; }).join('');
    let csets = auCatSets().map(function (x) {
        return '<li><b>' + x.cat + (x.q === 6 ? '红' : '金') + '套装</b> ' + x.own + '/' + x.total + '，' + (x.done ? '已齐，收益加 ' : '凑齐加 ') + Math.round(x.bonus * 100) + '%<div class="row" style="gap:6px;margin-top:4px">' + x.items.map(function (d) { let on = a.wh.some(function (p) { return p.id === d.id; }); return '<span title="' + d.name + '" style="opacity:' + (on ? 1 : 0.25) + '">' + auArt(d, 40, 30, 14) + '</span>'; }).join('') + '</div></li>';
    }).join('');
    let dup = a.wh.length - new Set(a.wh.map(function (p) { return p.id; })).size;
    return '<div class="split"><div><h2 style="margin-top:0">仓库 8×' + cols + '</h2><div class="whw"><div class="wh" style="grid-template-columns:repeat(' + cols + ',minmax(16px,1fr))">' + h + '</div></div><p class="mute">点格子里的东西收进库房。仓库只能靠做任务变大，每做完一个多一列，最多 8×30。</p><details><summary>仓库任务 ' + (ts.length - left.length) + '/' + ts.length + '</summary><ul style="list-style:none;padding:0;margin-top:6px">' + ts.map(function (t) { return '<li style="opacity:' + (t.done ? 0.5 : 1) + '">' + (t.done ? '做完了：' : '') + t.name + (t.done ? '' : '，' + auFmt(t.have) + '/' + auFmt(t.need)) + '</li>'; }).join('') + '</ul></details></div>' +
        '<div><div class="panel"><h3>挂机</h3><p class="big" style="margin:0">每小时 ' + auFmt(per) + '</p><p class="mute" style="margin:4px 0 0">离线最多攒 8 小时，进拍卖行时自动领。' + (dup ? '有 ' + dup + ' 件重复的不算收益。' : '') + '</p></div><div class="panel" style="margin-top:12px"><h3>系列</h3><ul style="list-style:none;padding:0">' + sers + '</ul><p class="mute" style="margin:6px 0 0">同系列摆够 2 件、3 件、全套，收益各加一截。</p></div><div class="panel" style="margin-top:12px"><h3>类别套装</h3><ul style="list-style:none;padding:0">' + csets + '</ul><p class="mute" style="margin:6px 0 0">一个类别的金色或红色摆齐，全部收益再乘一截。库房里的不算。</p></div><h2>库房</h2>' + (st ? '<div class="store">' + st + '</div>' : '<p class="mute">空的。摆不下的金红东西会先放这里，不产收益。</p>') + '</div></div>';
}
// ── 点击 ──
function auClick(e) {
    let b = e.target.closest('[data-a]'); if (!b || b.disabled || !auRoot) return;
    let a = b.dataset.a, v = b.dataset.v, S = auA(); auNote = '';
    if (a === 'tab') { if (v === 'dex') { auCatalogOpen(); return; } auTab = v; }
    else if (a === 'leave') { if (AUG && AUG.phase !== 'open') auGiveUp(); else auExit(); return; }
    else if (a === 'hall') { auHallToggle(); return; }
    else if (a === 'hact') { auHallAct(v); return; }
    else if (a === 'char') S.role = v;
    else if (a === 'enter') { auEnterSite(+v); return; }
    else if (a === 'card') { auPickCard(+v); return; }
    else if (a === 'refresh') { auRefresh(); return; }
    else if (a === 'q') { let i = auRoot.querySelector('#au-bidin'); if (i) i.value = v; return; }
    else if (a === 'padd') { let i = auRoot.querySelector('#au-bidin'); if (i) i.value = Math.min(AUG.budget, (+i.value || 0) + +v); return; }
    else if (a === 'bid') { let x = Math.floor(+auRoot.querySelector('#au-bidin').value), need = auNeed(AUG.bidders[0]); if (!(x >= need && x <= AUG.budget)) { auNote = '出价要在 ' + auFmt(need) + ' 到 ' + auFmt(AUG.budget) + ' 之间'; AUG.keepPad = 1; auRender(); AUG.keepPad = 0; return; } auResolve(x); return; }
    else if (a === 'pass') { auResolve(null); return; }
    else if (a === 'cry') { let G = AUG; if (G && G.phase === 'cry' && G.leader !== G.bidders[0] && auCryNext().indexOf(+v) >= 0 && +v <= G.budget - G.price) auCryCall(G.bidders[0], +v); auRender(); return; }
    else if (a === 'skip') { auFinishOpen(); return; }
    else if (a === 'dexopen') { auCatalogOpen(); return; }
    else if (a === 'dexs') { let e2 = AUG.box.items[+v], it = AU_BY_ID[e2.id]; auCatalogOpen({ q: -1, shape: it.shape.join('/'), qk: AUG.phase === 'open' || AUG.K.qual.has(+v) ? e2.q : null }); return; }
    else if (a === 'unplace') { let p = S.wh[+v]; S.wh.splice(+v, 1); S.store.push(p.q ? { id: p.id, q: p.q } : p.id); }
    else if (a === 'place' || a === 'rot') { let x = S.store[+v], id = typeof x === 'string' ? x : x.id; if (auTryPlace(id, a === 'rot' ? 1 : 0, typeof x === 'string' ? 0 : x.q)) S.store.splice(+v, 1); else auNote = '摆不下，先收几件进库房'; }
    else if (a === 'relief') { let G = AUG; if (G && G.relief > 0 && !G.reliefTaken) { G.reliefGot = auBankruptClaim(G.v.key); G.reliefTaken = true; } }
    saveProgress(); auRender();
}
