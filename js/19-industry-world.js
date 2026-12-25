// 猫盾工业 · 世界（L）：600 米地图的指南针、地图、挖地、树、露头、河、仙人掌
// 接在 19-industry.js 后面，用它里面的函数和表；钩子在 19-industry.js 的 indGoTrip、indTick、indKeyDown、indHudUpdate 等处。
        // ── 走过的地方（地图用）：6 米一格，100 × 100 ──
        const WD_CELL = 6, WD_N = Math.ceil(IND_MAP * 2 / WD_CELL);
        function wdTripInit() {
            ind.seen = new Uint8Array(WD_N * WD_N); ind.seenBiome = new Uint8Array(WD_N * WD_N); ind.seenAt = null;
            ind.mapKeys = Object.keys(IND_BIOMES);
        }
        function wdCellOf(x, z) { return { i: Math.floor((x + IND_MAP) / WD_CELL), j: Math.floor((z + IND_MAP) / WD_CELL) }; }
        function wdMark(r) {
            let c = wdCellOf(ind.p.x, ind.p.z), n = Math.ceil(r / WD_CELL);
            for (let di = -n; di <= n; di++) for (let dj = -n; dj <= n; dj++) {
                let i = c.i + di, j = c.j + dj; if (i < 0 || j < 0 || i >= WD_N || j >= WD_N) continue;
                if (Math.hypot(di, dj) * WD_CELL > r) continue;
                let k = j * WD_N + i; if (ind.seen[k]) continue;
                ind.seen[k] = 1; ind.seenBiome[k] = Math.max(0, ind.mapKeys.indexOf(indBiome(ind.map, -IND_MAP + (i + 0.5) * WD_CELL, -IND_MAP + (j + 0.5) * WD_CELL)));
            }
        }
        // 每帧（远征里）：脚下的撤离点走开才生效；80 米内看见过的撤离点；走过的地方；指南针
        function wdTripTick(dt) {
            wdQualityCheck();
            if (ind.map && ind.map.moon) { mnTripTick(); return; }   // 月球：自己的走过的格子、着陆标记（19-industry-moon.js，任务 130）
            ind.exits.forEach(function (e) {
                let d = Math.hypot(ind.p.x - e.x, ind.p.z - e.z);
                if (e.armed === false && d > IND_T.exitR + 1) e.armed = true;
                if (d <= IND_VIEW.day) e.seen = true;
            });
            if (!ind.seen) wdTripInit();
            if (!ind.seenAt || Math.hypot(ind.p.x - ind.seenAt.x, ind.p.z - ind.seenAt.z) >= 3) { ind.seenAt = { x: ind.p.x, z: ind.p.z }; wdMark(30); fmMapSeeNodes(30); }
        }
        // ── 长按左键连续挖（任务 128）──
        // 对着采集类的点（矿、石头、盐、黏土、冰……不是树、不是树胶、不是要等的）按住左键：从每秒 DIG.r0 下，DIG.ramp 秒线性加速到每秒 DIG.r1 下，之后保持；
        // 每一下的效果跟手点一次完全一样（份数、耐久、体力照旧）。松开、挖完、背包满了、镐不够、准星移开、开面板、死了都停；再按一次重新从慢开始。
        // 连挖时每次的"+N 某某"提示合并成一个计数，每 0.6 秒出一次。
        const DIG = { r0: 2.5, r1: 10, ramp: 3, flushT: 0.6 };
        function indDigRate(t) { return DIG.r0 + (DIG.r1 - DIG.r0) * Math.min(1, t / DIG.ramp); }
        function indDigOk(a) {
            if (!a || a.kind !== 'node' || !a.o || a.o.dead) return false;
            let o = a.o, nd = IND_NODES[o.key]; if (!nd) return false;
            if (o.tree || o.sap || o.hard || o.crack || o.key === 'oil' || o.key === 'vent_ng' || nd.thorn) return false;
            return indTool() >= nd.tool;
        }
        function indDigHoldStart() {
            if (!ind || ind.over || ind.dead || ind.panel || ind.paused) return;
            let a = indAim(); if (!indDigOk(a)) return;
            ind.dig = { o: a.o, t: 0, acc: 0, got: {}, flush: 0, n: 0 };
        }
        function indDigFlush() {
            let D = ind && ind.dig; if (!D) return;
            let ks = Object.keys(D.got); if (!ks.length) return;
            indFlash(ks.map(function (k) { return '+' + D.got[k] + ' ' + k; }).join('　')); D.got = {};
        }
        function indDigStop() { if (!ind || !ind.dig) return; indDigFlush(); ind.dig = null; }
        function indActDown() { if (!ind) return; ind.actSkip = true; indAction(); indDigHoldStart(); }
        function indActClick() { if (!ind) return; if (ind.actSkip) { ind.actSkip = false; return; } indAction(); }
        function indDigHoldTick(dt) {
            let D = ind && ind.dig; if (!D) return;
            if (ind.over || ind.dead || ind.panel || ind.paused || ind.ch) { indDigStop(); return; }
            let a = indAim(); if (!a || a.o !== D.o || !indDigOk(a)) { indDigStop(); return; }
            D.t += dt; D.acc += indDigRate(D.t) * dt; D.flush += dt;
            let fl0 = indFlash, stop = false, guard = 0;
            indFlash = function (t) {   // 连挖时的"+N 某某"合并成计数；别的提示（背包满了）照出，并停
                let m = /^\+(\d+) (.+)$/.exec(String(t));
                if (m) { D.got[m[2]] = (D.got[m[2]] || 0) + (+m[1]); return; }
                if (/^背包满了/.test(String(t))) stop = true;
                return fl0.apply(this, arguments);
            };
            try {
                while (D.acc >= 1 && guard++ < 12 && !stop && !D.o.dead) {
                    D.acc -= 1; let n0 = D.o.n, ok = indGather(D.o);
                    if (ok === false || (D.o.n === n0 && !D.o.dead)) { stop = true; break; }
                    D.n++;
                }
            } finally { indFlash = fl0; }
            if (stop || D.o.dead || !ind.dig) { let was = ind.dig; indDigFlush(); if (was && ind.dig === was) ind.dig = null; return; }
            if (D.flush >= DIG.flushT) { D.flush = 0; indDigFlush(); }
        }
        // 指南针：背包里有就在屏幕上方显示指向最近撤离点的箭头和距离
        function wdNearestExit() {
            let best = null, bd = 1e9;
            (ind.exits || []).forEach(function (e) { let d = Math.hypot(ind.p.x - e.x, ind.p.z - e.z); if (d < bd) { bd = d; best = e; } });
            return best ? { e: best, d: bd } : null;
        }
        function wdCompassTick() {
            let el = document.getElementById('ind-compass'), on = ind.where === 'trip' && ind.bag.compass > 0 && !ind.dead;
            if (!on) { if (el && el.parentNode) el.parentNode.removeChild(el); ind.compass = null; return; }
            if (!el) { el = document.createElement('div'); el.id = 'ind-compass'; el.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:42;pointer-events:none;background:rgba(0,0,0,.55);color:#fff;font-family:"Microsoft YaHei",sans-serif;font-size:16px;font-weight:bold;padding:4px 14px;border-radius:18px;text-align:center;min-width:90px;'; el.innerHTML = '<span id="ind-compass-a" style="display:inline-block;color:#76ff03;">▲</span> <span id="ind-compass-t"></span><span id="ind-compass-bw" style="display:none;margin-left:10px;"><span id="ind-compass-ba" style="display:inline-block;color:#00e5ff;">▲</span> <span id="ind-compass-bt"></span></span>'; document.body.appendChild(el); }
            let n = wdNearestExit(); if (!n) return;
            let f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
            let tx = n.e.x - ind.p.x, tz = n.e.z - ind.p.z, rx = -f.z, rz = f.x;
            let ang = Math.atan2(tx * rx + tz * rz, tx * f.x + tz * f.z) * 180 / Math.PI;
            ind.compass = { deg: ang, d: n.d };
            document.getElementById('ind-compass-a').style.transform = 'rotate(' + ang.toFixed(0) + 'deg)';
            document.getElementById('ind-compass-t').textContent = Math.round(n.d) + ' 米';
            if (typeof odCompass === 'function') odCompass(f, rx, rz);   // 钉住的块的方向（19-industry-outdoor.js）
        }
        // ── 找矿盘：拿在手上，屏幕边上出箭头指向最近的几种矿，走近了箭头变大变亮；附近的矿点同时标到地图上 ──
        IND_ITEMS_RAW.prospect = { name: '找矿盘', col: 0xffb300, use: '拿在手上，箭头指向最近的几种矿，近处的矿点标到地图上' };
        IND_CRAFT.push({ out: 'prospect', in: { stone: 2, wood: 2 }, hard: true });   // 开局就能做，丢了不愁
        function wdProspectKinds() {
            let near = {};
            (ind.nodes || []).forEach(function (n) {
                if (n.dead || n.tree || n.dry) return;
                let k = n.key; if (!(IND_OUTCROP[k] || /^ore_/.test(k) || k === 'sand_sn' || k === 'oil')) return;
                let d = Math.hypot(ind.p.x - n.x, ind.p.z - n.z);
                if (d < 70) n.prosp = true;
                if (!near[k] || d < near[k].d) near[k] = { n: n, d: d, k: k };
            });
            let EARLY = { coal: 1, ore_cu: 1, ore_sn: 1, ore_zn: 1, ore_fe: 1 };   // 头一小时要用的五种排前面，别的矿（石油这些）只补空位
            return Object.keys(near).map(function (k) { return near[k]; }).sort(function (a, b) { return (EARLY[b.k] ? 1 : 0) - (EARLY[a.k] ? 1 : 0) || a.d - b.d; }).slice(0, 5);
        }
        function wdProspectTick() {
            let el = document.getElementById('ind-prospect'), on = ind.where === 'trip' && indSel() === 'prospect' && !ind.dead && !ind.panel;
            if (!on) { if (el && el.parentNode) el.parentNode.removeChild(el); return; }
            if (!document.getElementById('ind-prospect-css')) { let st = document.createElement('style'); st.id = 'ind-prospect-css'; st.textContent = '@keyframes ipPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}@keyframes ipRing{0%{transform:scale(.5);opacity:.7}100%{transform:scale(1.6);opacity:0}}'; document.head.appendChild(st); }
            if (!el) { el = document.createElement('div'); el.id = 'ind-prospect'; el.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:41;pointer-events:none;'; document.body.appendChild(el); }
            let f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
            let rx = -f.z, rz = f.x, list = wdProspectKinds();
            el.sl = el.sl || [];
            for (let i = 0; i < 5; i++) {
                if (!el.sl[i]) {
                    let w = document.createElement('div'); w.style.cssText = 'position:absolute;width:0;height:0;display:none;';
                    w.innerHTML = '<div class="r" style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:3px solid #fff;animation:ipRing 1.1s infinite;"></div>'
                        + '<div class="a" style="position:absolute;animation:ipPulse 1.2s infinite;"><svg viewBox="0 0 40 40" style="width:100%;height:100%"><path class="p" d="M20 3 L34 30 L20 24 L6 30 Z" fill="#fff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></div>'
                        + '<div class="t" style="position:absolute;left:-44px;width:88px;text-align:center;color:#fff;font:bold 13px sans-serif;text-shadow:0 0 3px #000,0 0 3px #000;"></div>';
                    el.appendChild(w); el.sl[i] = w;
                }
                let w = el.sl[i], o = list[i];
                if (!o) { w.style.display = 'none'; continue; }
                let tx = o.n.x - ind.p.x, tz = o.n.z - ind.p.z, ang = Math.atan2(tx * rx + tz * rz, tx * f.x + tz * f.z), col = '#' + ('000000' + fmNodeCol(o.n).toString(16)).slice(-6);
                let near = o.d < 25, sz = near ? 46 : o.d < 60 ? 38 : 30, nm = (IND_NODES[o.k] && IND_NODES[o.k].name) || (IND_ITEMS_RAW[(IND_NODES[o.k] && IND_NODES[o.k].out) || o.k] || {}).name || '矿';
                w.style.display = ''; w.style.left = Math.max(9, Math.min(91, 50 + Math.sin(ang) * 38)).toFixed(1) + '%'; w.style.top = Math.max(14, Math.min(66, 40 - Math.cos(ang) * 26)).toFixed(1) + '%';   // 上下收一收，手机上别被底下的按钮和快捷栏挡住
                let r = w.childNodes[0], a = w.childNodes[1], t = w.childNodes[2];
                r.style.display = near ? '' : 'none'; r.style.borderColor = col;
                a.style.width = a.style.height = sz + 'px'; a.style.left = a.style.top = (-sz / 2) + 'px'; a.style.transform = 'rotate(' + (ang * 180 / Math.PI).toFixed(0) + 'deg)'; a.style.animationDuration = near ? '.5s' : '1.2s';
                a.querySelector('.p').setAttribute('fill', col);
                t.style.top = (sz / 2 + 2) + 'px'; t.textContent = nm + ' ' + Math.round(o.d) + ' 米';
            }
            let hint = el.hint; if (!hint) { hint = el.hint = document.createElement('div'); hint.style.cssText = 'position:absolute;left:50%;top:14%;transform:translateX(-50%);color:#fff;font:bold 14px sans-serif;background:rgba(0,0,0,.5);padding:4px 12px;border-radius:14px;display:none;'; hint.textContent = '附近没有矿，往远处走走'; el.appendChild(hint); }
            hint.style.display = list.length ? 'none' : '';
        }
        // ── 地图（按 M）：走过的地方的地貌颜色，没走过的灰；看见过的撤离点；自己的位置 ──
        function wdMapToggle() {
            if (ind.panel === 'map') { indPanelClose(); return; }
            if (!(ind.bag.map > 0)) { indFlash('要带着地图，工作台：指南针 + 2 张纸'); return; }   // 任务 45：拿着才能看
            if (ind.where !== 'trip') { indFlash('远征里按 M 看地图'); return; }
            { const a = '走过的地方有颜色，绿圈是撤离点，方块是家，出生点，小点是发现的资源，黄叉是记号，点地图加、再点去掉，最多 8 个'; indPanelShow('map', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">地图　<small style="color:#888;font-weight:normal;">' + (ind.map && ind.map.moon ? '走过的地方有颜色，黄叉是记号，点地图加、再点去掉，最多 8 个' : a) + '</small></div><canvas id="ind-map" width="300" height="300" style="width:min(80vw,300px);height:min(80vw,300px);display:block;margin:0 auto;border:1px solid #999;"></canvas><div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>'); }
            wdMapDraw();
        }
        function wdMapDraw() {
            if (ind.map && ind.map.moon) { mnMapDraw(); return; }
            let cv = document.getElementById('ind-map'); if (!cv || !ind.seen) return;
            let g = cv.getContext('2d'), px = cv.width / (IND_MAP * 2);
            g.fillStyle = '#9e9e9e'; g.fillRect(0, 0, cv.width, cv.height);
            for (let j = 0; j < WD_N; j++) for (let i = 0; i < WD_N; i++) {
                let k = j * WD_N + i; if (!ind.seen[k]) continue;
                g.fillStyle = '#' + ('000000' + IND_BIOMES[ind.mapKeys[ind.seenBiome[k]]].col.toString(16)).slice(-6);
                g.fillRect(i * WD_CELL * px, j * WD_CELL * px, WD_CELL * px + 0.6, WD_CELL * px + 0.6);
            }
            g.lineWidth = 2; g.strokeStyle = '#00c853';
            ind.exits.forEach(function (e) { if (!e.seen) return; g.beginPath(); g.arc((e.x + IND_MAP) * px, (e.z + IND_MAP) * px, 6, 0, 7); g.stroke(); });
            g.lineWidth = 2; g.strokeStyle = '#5d4037'; (ind.caves || []).forEach(function (c) { g.beginPath(); g.moveTo((c.x - 5 + IND_MAP) * px, (c.z + IND_MAP) * px); g.lineTo((c.x + IND_MAP) * px, (c.z - 6 + IND_MAP) * px); g.lineTo((c.x + 5 + IND_MAP) * px, (c.z + IND_MAP) * px); g.closePath(); g.stroke(); });   // 洞口画个小三角（作者 11-12：洞里走错了看地图走回去）
            fmMapDrawMore(g, px);
            g.fillStyle = '#e53935'; g.beginPath(); g.arc((ind.p.x + IND_MAP) * px, (ind.p.z + IND_MAP) * px, 4, 0, 7); g.fill();
        }

        // ── 物品：仙人掌、小刀 ──
        Object.assign(IND_ITEMS_RAW, {
            cactus: { name: '仙人掌', col: 0x2e7d32, eat: { w: 5 }, use: '有刺，右键拔刺，拿着右键生吃' },
            cactus_peeled: { name: '去刺仙人掌', col: 0x66bb6a, eat: { w: 8, f: 3 } },
            cactus_roast: { name: '烤仙人掌', col: 0x8bc34a, eat: { w: 8, f: 5 } },
            knife: { name: '小刀', col: 0x90a4ae, use: '拔仙人掌的刺，拿在手上 10 秒，也能砍树，比斧子慢、木头少' },
            axe: { name: '斧子', col: 0x8d6e63, use: '砍树快，拔刺最快，采仙人掌不扎手' },
            sharp_flint: { name: '尖石片', col: 0xcfd8dc }, twig: { name: '树枝', col: 0x8d6e63 }, grass: { name: '草', col: 0x9ccc65 }, rope: { name: '草绳', col: 0xa1887f }
        });
        // 悠闲保持简单：石头加木头；硬核更难：要尖石片、树枝、草绳（地上捡、自己敲、自己搓），普通石头做不了硬核的刀和斧
        IND_CRAFT.push(
            { out: 'knife', in: { stone: 2, wood: 1 }, casual: true }, { out: 'axe', in: { stone: 3, wood: 2 }, casual: true },
            { out: 'knife', in: { sharp_flint: 1, twig: 1, rope: 1 }, hard: true }, { out: 'axe', in: { sharp_flint: 2, wood: 1, rope: 2 }, hard: true },
            { out: 'rope', in: { grass: 2 }, hard: true }, { out: 'sharp_flint', in: { stone: 2 }, hard: true, time: 3, label: '敲尖石片' }
        );
        IND_RECIPES.push({ in: { cactus_peeled: 1 }, out: { cactus_roast: 1 }, minT: 180, time: 5, burnT: 400 });

        // ── 通道：站着不动做一会儿的动作（砍树、挖地、拔刺）；动了、瞄走了、再点一下就中断 ──
        function wdChStart(ch) { if (typeof ch.need === 'number') ch.need *= pwWorkMul(); ind.ch = Object.assign({ t: 0, px: ind.p.x, pz: ind.p.z }, ch); return true; }
        function wdChTick(dt) {
            let c = ind.ch; if (!c) return;
            if (Math.hypot(ind.p.x - c.px, ind.p.z - c.pz) > 0.35) { ind.ch = null; indFlash('动了，中断了'); return; }
            if (c.kind === 'peel' && indSel() !== 'cactus') { ind.ch = null; return; }
            if (c.o && (c.kind === 'chop' || c.kind === 'kill')) { let a = indAim(); if (!a || a.o !== c.o) { ind.ch = null; return; } }
            c.t += dt;
            if (c.t >= c.need) { ind.ch = null; c.done(); }
        }
        // 砍树：空手 8 秒、拿着稿子 3 秒，出 3～6 木头，倒下留树桩
        // 砍树的家伙：斧子 1.5 秒（木头 ×1.5）、稿子 3 秒、小刀 5 秒（木头 ×1.25）、空手 8 秒；背包里有几样就用最快的
        function wdChopTool() { return tlChopTool(); }   // 分材质（19-industry-tool.js）：斧子、小刀的时间 × 档的倍数
        function wdChop(o) {
            if (indHard() && !tlCanChop()) { indFlash('空手砍不动，得有斧子或小刀'); return false; }   // 硬核砍树要工具（任务 2.7）
            let tk = wdChopTool();
            return wdChStart({ kind: 'chop', o: o, need: tk.need, label: '砍树', done: function () { let d0 = o.dead, n0 = o.n; indGather(o); if (o.dead !== d0 || o.n !== n0) { tlUse(tk.k); odSapDrop(o); } } });   // 砍倒一棵，工具耐久 −1
        }
        // 要花几秒的合成（敲尖石片）：站着别动，材料到时间才扣，动了中断不丢
        function wdCraftWait(i, r) {
            indPanelClose();
            return wdChStart({ kind: 'craft', need: r.time, label: r.label || '做', done: function () { ind.craftNow = true; try { indCraft(i); } finally { ind.craftNow = false; } } });
        }
        // 任务 132：尖石片、石头、树枝、草撒遍全图，按群系决定密度（树枝在林子里、尖石片石头在山脚、草在草地）。每趟重新撒，捡完就没了。
        // 然后找出生点：离 (0, 0) 最近的"能活"的点（不在水里、火山口、陡坡上，30 米内没有岩浆），25 米内要凑得齐第一把石稿的原料，凑不齐往附近挪，
        // 还是不行就在 25 米内按群系补撒缺的。出生点附近没有特殊照顾。
        const WD_SC = {
            sharp_flint: { n: 250, hard: true, w: { mountain: 3, ancient: 3, beach: 2, volcano: 1, desert: 0.5, plain: 0.4, forest: 0.4 } },
            stone: { n: 350, w: { mountain: 3, ancient: 3, volcano: 2, beach: 1.5, desert: 1, plain: 0.8, forest: 0.6 } },
            twig: { n: 450, w: { forest: 3, plain: 1.5, mountain: 0.4, beach: 0.3, ancient: 0.2, desert: 0.1, volcano: 0.1 } },
            shroom: { n: 70, hard: true, w: { forest: 3, ancient: 2, mountain: 0.5 } },   // 任务 118：蘑菇是采的，长在森林和古老岩层
            shroom_bad: { n: 14, hard: true, w: { forest: 3, ancient: 2, mountain: 0.5 } },
            grass: { n: 400, hard: true, w: { plain: 3, forest: 3, beach: 0.6, mountain: 0.4, desert: 0.2, ancient: 0.2, volcano: 0.1 } }
        };
        const WD_SPAWN = { r: 25, slope: 0.466, lava: 10, inner: 0.5, minH: 0.15, need: { sharp_flint: 2, grass: 4 }, needCasual: { stone: 2, twig: 2 } };
        function wdSpawnOk(M, x, z) {
            if (Math.abs(x) > IND_MAP - 20 || Math.abs(z) > IND_MAP - 20) return false;
            let h = indHeight(M, x, z); if (h < WD_SPAWN.minH) return false;
            let g = Math.max(Math.abs(indHeight(M, x + 2, z) - h), Math.abs(indHeight(M, x - 2, z) - h), Math.abs(indHeight(M, x, z + 2) - h), Math.abs(indHeight(M, x, z - 2) - h)) / 2;
            if (g > WD_SPAWN.slope) return false;
            for (let i = 0; i < M.volc.length; i++) { let v = M.volc[i], d = Math.hypot(x - v.x, z - v.z); if (d - v.r * 0.3 < WD_SPAWN.lava || d < v.r * WD_SPAWN.inner) return false; }   // 任务 132 补充：火山坡上能出生，离岩浆池边至少 10 米，不在火山口内圈
            if (M.pinLava && M.pinLava.some(function (p) { return Math.hypot(x - p.x, z - p.z) - p.r < WD_SPAWN.lava; })) return false;
            if (ind.nodes.some(function (o) { return !o.dead && Math.hypot(o.x - x, o.z - z) < 2.5; })) return false;
            return true;
        }
        function wdSpawnHave(x, z) {
            let c = {}; ind.tripGround.forEach(function (g) { if (Math.hypot(g.x - x, g.z - z) <= WD_SPAWN.r) c[g.k] = (c[g.k] || 0) + 1; }); return c;
        }
        function wdSpawnShort(M, x, z, hard) {
            let need = hard ? WD_SPAWN.need : WD_SPAWN.needCasual, have = wdSpawnHave(x, z), miss = {};
            Object.keys(need).forEach(function (k) { if ((have[k] || 0) < need[k]) miss[k] = need[k] - (have[k] || 0); });
            return miss;
        }
        function wdScatter(M) {
            let r = indRng(M.seed ^ 0x51ed270b), hard = indHard(); ind.tripGround = ind.tripGround || [];
            Object.keys(WD_SC).forEach(function (k) {
                let S = WD_SC[k]; if (S.hard && !hard) return;
                for (let n = 0, tries = 0; n < S.n && tries < S.n * 40; tries++) {
                    let x = (r() * 2 - 1) * (IND_MAP - 6), z = (r() * 2 - 1) * (IND_MAP - 6);
                    if (indHeight(M, x, z) < 0.2) continue;
                    if (r() > (S.w[indBiome(M, x, z)] || 0) / 3) continue;
                    ind.tripGround.push({ k: k, x: x, z: z }); n++;
                }
            });
            // 出生点：离 (0, 0) 近的、能活的点；要凑得齐原料。两遍：先要原料齐，再只要能活
            let cand = [], found = null, safe = null, rep = { moved: false, topped: false };
            for (let d = 0; d <= 300; d += (d < 60 ? 4 : 10)) for (let a = 0; a < (d ? Math.max(8, Math.round(d / 4)) : 1); a++) { let t = a / Math.max(1, Math.round(d / 4)) * Math.PI * 2 + d * 0.37; cand.push({ x: Math.cos(t) * d, z: Math.sin(t) * d - (d ? 0 : 4), d: d }); }
            for (let i = 0; i < cand.length && !found; i++) {
                let c = cand[i]; if (!wdSpawnOk(M, c.x, c.z)) continue;
                if (!safe) safe = c;
                if (c.d > 60 && safe.d <= 60) break;   // 60 米内找得到能活的，就不再往远处挪
                if (!Object.keys(wdSpawnShort(M, c.x, c.z, hard)).length) found = c;
            }
            if (!found) found = safe || { x: 0, z: -4, d: 0 };
            let miss = wdSpawnShort(M, found.x, found.z, hard);   // 还缺的在 25 米内按群系补撒
            Object.keys(miss).forEach(function (k) {
                let bm = indBiome(M, found.x, found.z);
                if (k === 'twig' && (bm === 'mountain' || bm === 'ancient' || bm === 'desert' || bm === 'volcano')) return;   // 山里、沙漠里不补树枝
                for (let i = 0, t = 0; i < miss[k] && t < 60; t++) {
                    let a = r() * Math.PI * 2, d = 3 + r() * 21, x = found.x + Math.cos(a) * d, z = found.z + Math.sin(a) * d;
                    if (indHeight(M, x, z) < 0.2) continue;
                    ind.tripGround.push({ k: k, x: x, z: z }); i++; rep.topped = true;
                }
            });
            M.spawn = { x: found.x, z: found.z }; M.spawnInfo = { d: Math.round(found.d), topped: rep.topped, biome: indBiome(M, found.x, found.z) };
            nkTripItemsSync();
        }
        // 对着地面挖：空手 3 秒、稿子 1 秒，每次 1 份；平原森林泥土、海边沙漠沙子、山地古老岩层火山石头（要石稿，火山偶尔 1 份硫），地上留一个小坑
        const WD_DIG = { plain: 'dirt', forest: 'dirt', beach: 'sand', desert: 'sand', mountain: 'stone', ancient: 'stone', volcano: 'stone' };
        function wdDig() {
            if (ind.map && ind.map.moon) return moonDig();   // 月球挖月壤（19-industry-moon.js）
            let f = indFace(), x = ind.p.x + f.x * 1.8, z = ind.p.z + f.z * 1.8, h = indHeight(ind.map, x, z);
            if (h < IND_WATER_Y + 0.25) { indFlash('水里挖不了'); return false; }
            let bm = indBiome(ind.map, x, z), k = WD_DIG[bm];
            if (k === 'stone' && indTool() < 1) return false;   // 任务 105：挖不动不弹字
            let tk = tlDigTool(k === 'stone');   // 铲子 1 秒 × 倍数，镐 1 秒，空手 3 秒（19-industry-tool.js）
            return wdChStart({ kind: 'dig', need: tk.need, label: '挖地', done: function () { tlUse(tk.k);
                let item = k;
                if (bm === 'volcano' && indHard() && indRand() < 0.1) item = 'sulfur';
                if (indBagAdd(item, 1) <= 0) { indFlash('背包满了'); return; }
                wdPit(x, z, h, false); indFlash('+1 ' + indName(item));
            } });
        }
        function wdPit(x, z, y, big) {
            let P = ind.pits, q = P.filter(function (p) { return Math.hypot(p.x - x, p.z - z) < 0.9; })[0];
            if (q) q.d = Math.min(6, q.d + 1); else { P.push({ x: x, z: z, y: y, d: big ? 6 : 1 }); if (P.length > 800) P.shift(); }
            ind.nodeDirty = true;
        }
        function wdNodeGone(o) {
            if (o.tree) ind.stumps.push({ x: o.x, z: o.z, y: o.y });
            else if (o.out) wdPit(o.x, o.z, o.y, true);
            ind.nodeDirty = true;
        }
        // 仙人掌：空手采（选中的不是剪刀或稿子）硬核固定扣 60 血，悠闲只提示；返回 true 表示人死了
        function wdThorn() {
            let sel = indSel(), safe = tlKind(sel) === 'shears' || tlKind(sel) === 'axe' || (sel && IND_ITEMS[sel] && IND_ITEMS[sel].tool > 0);
            if (safe) return false;
            if (!indHard()) { indFlash('扎手了'); return false; }
            return indHurt(60, 'thorn', '空手摘了仙人掌');
        }
        // 拔刺（任务 2.4、2.5）：选中仙人掌点一下右键开始（再点排队下一个）；进度看手上拿的：斧子 5 秒、小刀 10 秒、剪刀 30 秒、钳子 40 秒、拿着仙人掌（空手）60 秒；
        // 拿着别的就暂停（进度留着），边走边拔；仙人掌没了、用着的工具没了就中断
        const WD_PEEL = { axe: 5, knife: 10, shears: 30, tongs: 40, cactus: 60 };
        function wdPeelTime() { return tlPeelTime(indSel()); }   // 各档斧子、小刀、剪刀 × 倍数（19-industry-tool.js）
        function wdPeelStart() {
            if (!(ind.bag.cactus > 0)) return false;
            let P = ind.peel;
            if (P) {
                if (P.q + 1 < ind.bag.cactus) { P.q++; indFlash('排上了，拔完这个接着拔，还排着 ' + P.q + ' 个'); return true; }
                indFlash('仙人掌都排上了'); return false;
            }
            ind.peel = { p: 0, q: 0, tool: null };
            indFlash('开始拔刺：换上斧子、小刀、剪刀或钳子更快，边走边拔');
            return true;
        }
        function wdPeelTick(dt) {
            let P = ind.peel; if (!P) return;
            if (!(ind.bag.cactus > 0)) { ind.peel = null; indFlash('仙人掌没了，不拔了'); return; }
            if (P.tool && !ind.bag[P.tool]) { ind.peel = null; indFlash(indName(P.tool) + '没了，不拔了'); return; }
            let need = wdPeelTime(); if (!need) return;   // 手上拿着别的：暂停
            P.tool = indSel() === 'cactus' ? null : indSel();
            P.p += dt / need;
            if (P.p < 1) return;
            indBagDel('cactus', 1); indGive('cactus_peeled', 1); tlUse(P.tool);   // 拔一个，工具耐久 −1
            if (P.q > 0 && ind.bag.cactus > 0) { P.q--; P.p = 0; indFlash('拔好一个，接着拔下一个'); }
            else { ind.peel = null; indFlash('拔好了刺：去刺仙人掌'); }
        }
        function wdPeelTxt() {
            let P = ind.peel; if (!P) return '';
            let need = wdPeelTime();
            return '拔刺 ' + Math.min(99, Math.floor(P.p * 100)) + '%' + (P.q ? '，还排着 ' + P.q + ' 个' : '') + (need ? '　拿着' + indName(indSel()) + '，' + Math.ceil((1 - P.p) * need) + ' 秒' : '　<b style="color:#c62828">停着：换上斧子、小刀、剪刀、钳子或仙人掌</b>');
        }
        const WD_TREE_NAME = { oak: '阔叶树', pine: '松树', palm: '椰子树' };
        function wdNodeHint(o) {
            let nd = IND_NODES[o.key];
            if (o.key === 'oil') return ckOilHint(o);
            if (o.crack) return '裂纹岩<br><small>挖不动，得用 TNT 炸</small>';
            if (o.hard) return '硬岩<br><small>太硬，得炸：拿 2 份火药右键放下，退远点</small>';
            if (o.key === 'vent_ng') return '天然气喷口<br><small>拿空钢瓶右键装一瓶；别点火' + (o.until ? '，还冒 ' + Math.max(0, Math.round(o.until - ind.t)) + ' 秒' : '') + '</small>';
            if (o.tree) return WD_TREE_NAME[o.tree] + '　能出 ' + o.n + ' 份木头<br><small>' + (indHard() && !tlCanChop() ? '空手砍不动，得有斧子或小刀' : '左键：砍，' + (Math.round(wdChopTool().need * 100) / 100) + ' 秒，站着别动') + '</small>';
            if (o.key === 'cactus') return '仙人掌：有刺<br><small>左键：采集，拿剪刀或稿子不扎手</small>';
            if (o.rock) return (o.black ? '黑石头' : '大石头') + ' ×' + o.n + '<br><small>' + (indTool() >= nd.tool ? '左键：敲' : '要' + IND_TOOL_NAME[nd.tool]) + '</small>';
            if (o.out) return indName(o.key) + '矿脉　还剩 ' + indDigLeft(o) + ' 份<br><small>' + (indTool() >= nd.tool ? '左键：挖，一次 ' + (IND_DIG_N + indToolBonus(nd.tool)) + ' 个' : '要' + IND_TOOL_NAME[nd.tool]) + '</small>';
            let nm = o.key === 'seeds' ? '野生' + indName(o.seed) : (nd.name || indName(o.key));
            return nm + ' ×' + o.n + '<br><small>' + (indTool() >= nd.tool ? '左键：采集' : '要' + IND_TOOL_NAME[nd.tool]) + '</small>';
        }
        function wdBookLines() {
            return [
                { ins: [], outs: ['dirt', 'sand', 'stone', 'sulfur'], name: '挖地', txt: '对着地面左键，站着别动：空手 3 秒、稿子 1 秒，每次 1 份。平原森林出泥土，海边沙漠出沙子，山地古老岩层出石头，要石稿，火山出石头，偶尔 1 份硫', where: '远征' },
                { ins: ['axe', 'knife'], outs: ['wood'], name: '砍树', txt: '树：左键砍，站着别动。斧子 1.5 秒，木头 ×1.5、稿子 3 秒、小刀 5 秒，木头 ×1.25、空手 8 秒，硬核空手砍不动，得有斧子或小刀，出 3～6 木头，倒下留树桩', where: '远征' },
                { ins: ['cactus'], outs: ['cactus'], name: '仙人掌', txt: '仙人掌：空手采会扎手，硬核扣 60 血，拿剪刀或稿子采不扎；生吃口渴 +5，硬核扣 60 血', where: '盐湖沙漠' },
                { ins: ['cactus', 'axe', 'knife', 'shears', 'tongs'], outs: ['cactus_peeled'], name: '拔刺', txt: '仙人掌 → 去刺仙人掌，口渴 +8、饱食 +3：选中仙人掌点一下右键开始，再点排下一个；看手上拿的：斧子 5 秒、小刀 10 秒、剪刀 30 秒、钳子 40 秒、拿着仙人掌 60 秒；能边走边拔，拿着别的就停着', where: '手上' },
                { ins: ['shears'], outs: ['wool'], name: '剪羊毛', txt: '拿着剪刀对着羊左键：' + IND_SHEAR_T + ' 秒剪完出 2 份羊毛；能边走边剪，换走剪刀就停着，离羊超过 3 米就断了', where: '羊' }
            ].concat(typeof cvBookLines === 'function' ? cvBookLines() : []);   // 矿洞（19-industry-cave.js）
        }

        // ── 画：视野内的树、石头、露头、仙人掌、树桩、坑（InstancedMesh，一类一个）──
        const WD_TREE = { oak: { th: 2.2, tw: 0.55, cy: 3.2, cs: [1.7, 1.5, 1.7], col: 0x43a047 }, pine: { th: 1.8, tw: 0.45, cy: 3.4, cs: [1.1, 2.3, 1.1], col: 0x1b5e20 }, palm: { th: 3.8, tw: 0.4, cy: 4.1, cs: [1.9, 0.55, 1.9], col: 0x9ccc65 } };
        function wdMakeMeshes(cap) {
            let n = cap || Math.max(1, ind.nodes.length);   // 荒野按块生成，数量不定：传一个上限
            ind.wd = {
                trunk: indModelBatch(n, indTreeGeo),
                rock: indInst(new THREE.DodecahedronGeometry(1, 0), n), ore: indInst(indOutcropGeo(), n),
                stump: indInst(new THREE.CylinderGeometry(0.3, 0.38, 0.35, 7), 600), pit: indInst(new THREE.CylinderGeometry(1, 0.7, 0.08, 10), 800)
            };
            ind.stumps = []; ind.pits = [];
        }
        function wdSyncNodes() {
            if (!ind.nodeMesh || !ind.wd) return;
            let trip = ind.where === 'trip', vr = trip ? indViewR() + IND_VIEW.margin : 1e9, nv = ind.nodeView;
            if (!ind.nodeDirty && nv && Math.hypot(ind.p.x - nv.x, ind.p.z - nv.z) < 6 && Math.abs(nv.r - vr) < 4) return;
            ind.nodeView = { x: ind.p.x, z: ind.p.z, r: vr };
            if (trip) wdChunkSync(vr);
            let W = ind.wd, c = { r: 0, o: 0, s: 0, q: 0 };
            indModelBegin(W.trunk);
            indModelBegin(ind.nodeMesh);
            let set = function (mesh, idx, x, y, z, sx, sy, sz, ry, col) {
                IND_DUMMY.position.set(x, y, z); IND_DUMMY.rotation.set(0, ry, 0); IND_DUMMY.scale.set(sx, sy, sz); IND_DUMMY.updateMatrix();
                mesh.setMatrixAt(idx, IND_DUMMY.matrix); mesh.setColorAt(idx, IND_COL.setHex(col));
            };
            let see = function (o) { return !trip || Math.hypot(o.x - ind.p.x, o.z - ind.p.z) <= vr; };
            ind.nodes.forEach(function (o, i) {
                if (o.dead || !see(o)) return;
                if (ind.cave ? o.cave !== ind.cave.i : o.cave !== undefined) return;   // 洞里只画洞里的，洞外只画洞外的（19-industry-cave.js）
                if (o.tree || o.key === 'cactus') {
                    let tree = o.key === 'cactus' ? 'cactus' : WD_TREE[o.tree] ? o.tree : 'oak';
                    indModelPut(W.trunk, tree, 0xffffff, o.x, o.y, o.z, i);
                }
                else if (o.rock) { set(W.rock, c.r, o.x, o.y + 0.5, o.z, 1.3, 1.0, 1.3, i, o.black ? 0x2b2522 : o.crack ? 0x8d6e63 : o.hard ? 0x37474f : 0x7a7a7a); c.r++; }
                else if (o.out) {
                    let f = Math.max(0.05, o.n / (o.n0 || 20)), sink = (1 - f) * 0.3;   // 挖得越多越矮
                    set(W.rock, c.r, o.x, o.y + 0.35 - sink, o.z, 1.5, 0.85, 1.5, i, 0x6d6d6d); c.r++;
                    set(W.ore, c.o, o.x, o.y + 0.75 - sink, o.z, 0.5 + 0.7 * f, 0.5 + 0.5 * f, 0.5 + 0.7 * f, i * 2, IND_NODE_COL[o.key] || IND_ITEMS[o.key].col); c.o++;
                } else {
                    let key = o.key === 'seeds' ? o.seed || 'seed_wheat' : o.key === 'sand_sn' ? 'sand' : o.key;
                    indModelPut(ind.nodeMesh, indItemShape(key), IND_NODE_COL[o.key] || IND_ITEMS[key].col, o.x, o.y, o.z, i, 1.4);
                }
            });
            ind.stumps.forEach(function (o) { if (see(o) && c.s < 600) { set(W.stump, c.s, o.x, o.y + 0.17, o.z, 1, 1, 1, 0, 0x5d4037); c.s++; } });
            ind.pits.forEach(function (o) { if (see(o) && c.q < 800) { set(W.pit, c.q, o.x, o.y + 0.03 - o.d * 0.02, o.z, 0.5 + o.d * 0.12, 1, 0.5 + o.d * 0.12, 0, 0x3e2723); c.q++; } });
            indModelEnd(W.trunk);
            indModelEnd(ind.nodeMesh);
            [[W.rock, c.r], [W.ore, c.o], [W.stump, c.s], [W.pit, c.q]].forEach(function (m) {
                m[0].count = m[1]; m[0].instanceMatrix.needsUpdate = true; if (m[0].instanceColor) m[0].instanceColor.needsUpdate = true;
            });
            ind.nodeDirty = false;
        }

        // ── 河：每张图 1～3 条，从山地顺着地势往低处走，一直流进海里；宽 4～8 米，浅水为主（中间一溜深一点） ──
        // 河床低于水面（水面是整张图同一个高度），两岸按坡度缓缓抬起来；用 10 米一格的表查附近的河段，不拖慢 indHeight
        const WD_RIV = { cell: 10, bank: 10, step: 5, maxStep: 200, spawnR: 40 };
        function wdMakeRivers(M) {
            let r = indRng((M.seed ^ 0x51f15e) >>> 0), want = IND_K * (1 + Math.floor(r() * 3));
            M.riv = null; let rivers = [];
            for (let tries = 0; tries < 400 * IND_K && rivers.length < want; tries++) {
                let x = (r() * 2 - 1) * (IND_MAP - 30), z = (r() * 2 - 1) * (IND_MAP - 30);
                if (indElev(M, x, z) < (tries < 150 ? 0.36 : 0.2) || Math.hypot(x, z) < 80) continue;   // 从山上起头；山太少就从高一点的地方起
                let w = 4 + r() * 4, pts = [[x, z]], dx = 0, dz = 0, ok = false;
                for (let s = 0; s < WD_RIV.maxStep; s++) {
                    let e = indElev(M, x, z), gx = indElev(M, x + 3, z) - indElev(M, x - 3, z), gz = indElev(M, x, z + 3) - indElev(M, x, z - 3), gl = Math.hypot(gx, gz) || 1;
                    let nx = dx * 0.65 - gx / gl * 0.35 + (r() - 0.5) * 0.12, nz = dz * 0.65 - gz / gl * 0.35 + (r() - 0.5) * 0.12, nl = Math.hypot(nx, nz) || 1;
                    dx = nx / nl; dz = nz / nl; x += dx * WD_RIV.step; z += dz * WD_RIV.step;
                    if (Math.abs(x) > IND_MAP - 4 || Math.abs(z) > IND_MAP - 4 || Math.hypot(x, z) < WD_RIV.spawnR) break;
                    if (M.volc.some(function (v) { return Math.hypot(x - v.x, z - v.z) < v.r * 1.8; })) break;
                    pts.push([x, z]);
                    if (e < -0.2) { ok = true; break; }   // 流进海里了
                }
                if (!ok || pts.length < 12) continue;
                rivers.push({ w: w, pts: pts });
            }
            let segs = [], G = {}, c = WD_RIV.cell;
            rivers.forEach(function (rv, ri) {
                for (let i = 0; i + 1 < rv.pts.length; i++) {
                    let a = rv.pts[i], b = rv.pts[i + 1], idx = segs.length, reach = rv.w / 2 + WD_RIV.bank;
                    segs.push({ x1: a[0], z1: a[1], x2: b[0], z2: b[1], hw: rv.w / 2, ri: ri });
                    let i0 = Math.floor((Math.min(a[0], b[0]) - reach + IND_MAP) / c), i1 = Math.floor((Math.max(a[0], b[0]) + reach + IND_MAP) / c);
                    let j0 = Math.floor((Math.min(a[1], b[1]) - reach + IND_MAP) / c), j1 = Math.floor((Math.max(a[1], b[1]) + reach + IND_MAP) / c);
                    for (let gi = i0; gi <= i1; gi++) for (let gj = j0; gj <= j1; gj++) { let k = gi * 1000 + gj; (G[k] = G[k] || []).push(idx); }
                }
            });
            M.rivers = rivers; M.riv = { segs: segs, grid: G };
        }
        // 离最近的河中线多远、那条河半宽多少；附近没河返回 null
        function wdRiverDist(M, x, z) {
            if (!M.riv) return null;
            let L = M.riv.grid[Math.floor((x + IND_MAP) / WD_RIV.cell) * 1000 + Math.floor((z + IND_MAP) / WD_RIV.cell)];
            if (!L) return null;
            let best = null;
            for (let i = 0; i < L.length; i++) {
                let s = M.riv.segs[L[i]], vx = s.x2 - s.x1, vz = s.z2 - s.z1, t = ((x - s.x1) * vx + (z - s.z1) * vz) / (vx * vx + vz * vz);
                t = Math.max(0, Math.min(1, t));
                let d = Math.hypot(x - s.x1 - vx * t, z - s.z1 - vz * t), m = d - s.hw;
                if (!best || m < best.m) best = { d: d, hw: s.hw, m: m };
            }
            return best;
        }
        function wdRiverNear(M, x, z, pad) { if (M && M.wild) return wlFresh(M, x, z); let q = M && wdRiverDist(M, x, z); return !!q && q.m <= (pad || 0); }
        function wdRiverCarve(M, x, z, h) {
            let q = wdRiverDist(M, x, z); if (!q) return h;
            let edge = IND_WATER_Y - 0.25;   // 河边水深 0.25 米，往中间越来越深，中间 0.75 米
            if (q.d <= q.hw) return Math.min(h, IND_WATER_Y - 0.25 - 0.5 * (1 - q.d / q.hw));
            let bank = Math.min(WD_RIV.bank, 3 + Math.max(0, h - edge) * 0.8), t = (q.d - q.hw) / bank;
            if (t >= 1) return h;
            t = t * t * (3 - 2 * t);
            return Math.min(h, edge + (h - edge) * t);
        }

        // ── 地形：600 米分成 10 × 10 块（每块 60 米、24 × 24 格），视野外的块藏起来 ──
        const WD_CH = 10;
        // 任务 168：画质低 210、中 420、高 520、超高 630 格（要能被 10 整除）。indHeight 是函数，不看网格，碰撞和采样不变
        function indSeg() { return IND_SEG_Q[typeof graphicsQuality === 'function' ? graphicsQuality() : 1] || IND_SEG; }
        // 画质变了（设置里改、自动降档）就把地形块重建一遍
        function wdQualityCheck() {
            if (!ind || !ind.chunks || !ind.map || !ind.segUsed || ind.segUsed === indSeg()) return;
            let old = ind.chunks; ind.chunks = null;
            old.forEach(function (m) { scene.remove(m); let i = ind.objs.indexOf(m); if (i >= 0) ind.objs.splice(i, 1); let g = ind.geos.indexOf(m.geometry); if (g >= 0) ind.geos.splice(g, 1); m.geometry.dispose(); });
            wdTerrain(ind.map); ind.nodeView = null;
        }
        function wdTerrain(M) {
            let SEG = indSeg(); ind.segUsed = SEG; let N = SEG + 1, st = IND_MAP * 2 / SEG, H = new Float32Array(N * N), C = new Float32Array(N * N * 3), c = new THREE.Color();
            for (let gj = 0; gj < N; gj++) for (let gi = 0; gi < N; gi++) {
                let k = gj * N + gi, x = -IND_MAP + gi * st, z = -IND_MAP + gj * st, h = indHeight(M, x, z), bm = indBiome(M, x, z);
                H[k] = h;
                let col = IND_BIOMES[bm].col;
                if (bm === 'volcano' || (h > 1 && M.volc.some(function (v) { return Math.hypot(x - v.x, z - v.z) < v.r * 1.6; }))) col = 0x3e2f2a;   // 火山周围黑色的岩石
                else if (h < IND_WATER_Y + 0.05 && wdRiverNear(M, x, z, 0.5)) col = 0x8d7b5f;   // 河床
                c.setHex(col); let sh = 0.92 + indHash(k, 3, M.seed) * 0.12; C[k * 3] = c.r * sh; C[k * 3 + 1] = c.g * sh; C[k * 3 + 2] = c.b * sh;
            }
            let per = SEG / WD_CH, mat = indMat(new THREE.MeshLambertMaterial({ vertexColors: true }));
            ind.chunks = [];
            for (let cj = 0; cj < WD_CH; cj++) for (let ci = 0; ci < WD_CH; ci++) {
                let n = per + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
                for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
                    let gi = ci * per + a, gj = cj * per + b, k = gj * N + gi, v = b * n + a;
                    pos[v * 3] = -IND_MAP + gi * st; pos[v * 3 + 1] = H[k]; pos[v * 3 + 2] = -IND_MAP + gj * st;
                    let hx = (H[gj * N + Math.min(N - 1, gi + 1)] - H[gj * N + Math.max(0, gi - 1)]) / (2 * st), hz = (H[Math.min(N - 1, gj + 1) * N + gi] - H[Math.max(0, gj - 1) * N + gi]) / (2 * st), l = Math.hypot(hx, 1, hz);
                    nor[v * 3] = -hx / l; nor[v * 3 + 1] = 1 / l; nor[v * 3 + 2] = -hz / l;
                    col[v * 3] = C[k * 3]; col[v * 3 + 1] = C[k * 3 + 1]; col[v * 3 + 2] = C[k * 3 + 2];
                }
                for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) { let v00 = b * n + a, v10 = v00 + 1, v01 = v00 + n, v11 = v01 + 1; idx.push(v00, v01, v10, v10, v01, v11); }
                let g = indGeo(new THREE.BufferGeometry());
                g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
                g.setIndex(idx); g.computeBoundingSphere();
                let m = indAdd(new THREE.Mesh(g, mat));
                m.userData.box = { x0: -IND_MAP + ci * per * st, x1: -IND_MAP + (ci + 1) * per * st, z0: -IND_MAP + cj * per * st, z1: -IND_MAP + (cj + 1) * per * st };
                ind.chunks.push(m);
            }
            ind.chunkView = null;
        }
        // 离玩家（到块的边）超过视野 + 10 米的块不画
        function wdChunkSync(vr) {
            if (!ind.chunks) return;
            ind.chunks.forEach(function (m) {
                if (ind.cave) return;   // 洞里地面不画（19-industry-cave.js 已经收起来了）
                let B = m.userData.box, dx = Math.max(B.x0 - ind.p.x, 0, ind.p.x - B.x1), dz = Math.max(B.z0 - ind.p.z, 0, ind.p.z - B.z1);
                m.visible = Math.hypot(dx, dz) <= vr + 10;
            });
        }

        // ── 河边刷黏土、锡砂；火山周围刷黑石头（大石头） ──
        const WD_RIVER = { p: 0.85, sn: 0.25 };   // 河边每段刷点的概率；硬核里锡砂占的比例（其余是黏土）。任务 9：0.55 → 0.85，60:40 → 75:25
        function wdExtraNodes(M, casual) {
            let r = indRng((M.seed ^ 0x7a11) >>> 0);
            (M.rivers || []).forEach(function (rv) {
                for (let i = 2; i < rv.pts.length; i += 2) {
                    if (r() > WD_RIVER.p) continue;
                    let a = rv.pts[i - 1], b = rv.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, side = r() < 0.5 ? -1 : 1, off = rv.w / 2 + 1.2 + r() * 2.5;
                    let x = b[0] - dz / l * off * side, z = b[1] + dx / l * off * side, h = indHeight(M, x, z);
                    if (h < IND_WATER_Y + 0.1 || Math.hypot(x, z) < 8) continue;
                    let key = (!casual && r() < WD_RIVER.sn) ? 'sand_sn' : 'clay'; if (key === 'clay' && !casual && indBiome(M, x, z) === 'mountain' && indHash(Math.floor(x), Math.floor(z), 5151) < 0.5) key = 'clay_fire'; if (key === 'clay' && !casual && indBiome(M, x, z) === 'mountain' && indHash(Math.floor(x), Math.floor(z), 5252) < 0.25) key = 'sand_ti'; let nd = IND_NODES[key];   // 山地河边一半是耐火黏土（19-industry-brick.js）
                    ind.nodes.push({ key: key, x: x, z: z, y: h, n: nd.give[0] + Math.floor(r() * (nd.give[1] - nd.give[0] + 1)), seed: IND_SEED_KINDS[0], dead: false, river: true });
                }
            });
            M.volc.forEach(function (v) {
                for (let i = 0; i < 10; i++) {
                    let a = r() * Math.PI * 2, d = v.r * (0.9 + r() * 0.8), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d, h = indHeight(M, x, z);
                    if (h < IND_WATER_Y + 0.2 || Math.abs(x) > IND_MAP - 2 || Math.abs(z) > IND_MAP - 2) continue;
                    ind.nodes.push({ key: 'stone', rock: true, black: true, x: x, z: z, y: h, n: 3 + Math.floor(r() * 3), seed: IND_SEED_KINDS[0], dead: false });
                }
            });
        }

        // ══ 任务 108：外面也能放工作台，背包里随手合成工作台 ══
        // 随手合成（背包面板里，不用工作台）：工作台 = 木头 6 + 草绳 2（硬核）／木头 6 + 石头 2（悠闲没有草绳）。
        // 远征图里拿着工作台右键放在面前（不能进深水、不能压在别的东西上），左键打开跟基地的一样用，长按右键 1 秒收回。这一趟结束没收回的留在外面（不进存档）。
        IND_CRAFT.push({ out: 'furn_bench', in: { wood: 6, rope: 2 }, hard: true, hand: true }, { out: 'furn_bench', in: { wood: 6, stone: 2 }, casual: true, hand: true });
        IND_ITEMS_RAW.furn_bench.use = '右键放下，左键打开做东西。远征里也能放，长按右键收回';
        function wdHandCraftHtml() {
            let rows = IND_CRAFT.map(function (r, i) {
                if (!r.hand || !indCraftShow(r)) return '';
                let can = indCraftCan(r), need = Object.keys(r.in).map(function (k) { return indName(k) + '×' + r.in[k]; }).join(' + ') + (r.need ? ' + ' + indName(r.need) + '在身上' : '');
                return indRow(indName(r.out) + '<br><small style="color:#888">' + need + '</small>', '<button id="ind-hand-' + i + '" style="' + IND_BTN + (can ? 'background:#2e7d32;' : 'background:#bbb;') + '" onclick="indCraft(' + i + ')">做</button>');
            }).join('');
            return rows ? '<div style="margin-top:8px;font-weight:bold;">随手合成，不用工作台</div>' + rows : '';
        }
        function wdBenchPlace() {
            let f = indFace(), x = ind.p.x + f.x * 2.2, z = ind.p.z + f.z * 2.2, L = ind.tripBench = ind.tripBench || [];
            if (ind.cave || ind.onRaft) { indFlash('这里放不下工作台'); return false; }
            if (indWaterDepth(x, z) >= IND_WATER.shallow) { indFlash('深水里放不了工作台'); return false; }
            let busy = ind.nodes.some(function (o) { return !o.dead && Math.hypot(o.x - x, o.z - z) < 1.6; }) || L.some(function (b) { return Math.hypot(b.x - x, b.z - z) < 2; }) ||
                (ind.rafts || []).some(function (o) { return Math.hypot(o.x - x, o.z - z) < 2; }) || indFires().some(function (o) { return Math.hypot(o.x - x, o.z - z) < 1.6; }) ||
                (ind.caves || []).some(function (c) { return Math.hypot(c.x - x, c.z - z) < 3; }) || (ind.exits || []).some(function (e) { return Math.hypot(e.x - x, e.z - z) < 2; });
            if (busy) { indFlash('这里有东西，放不下，换个空地'); return false; }
            indBagDel('furn_bench', 1);
            let y = indGround(x, z), b = { x: x, z: z, mesh: [indBox(1.6, 0.12, 0.9, 0xa1887f, x, y + 0.9, z), indBox(1.4, 0.85, 0.7, 0x8d6e63, x, y + 0.42, z)] };
            L.push(b); indFlash('放好了工作台：左键打开，长按右键收回');
            return true;
        }
        function wdBenchPick(b) {
            if (indFits(ind.bag, indBagSlots(), 'furn_bench', 1) < 1) { indFlash('背包满了'); return false; }
            ind.tripBench = (ind.tripBench || []).filter(function (x) { return x !== b; });
            (b.mesh || []).forEach(function (m) { m.visible = false; });
            indGive('furn_bench', 1); indFlash('收回了工作台');
            return true;
        }
