        // ══ 荒野（第三种玩法）W1：无限地形，走到哪生成到哪（设计页 docs/wilderness.md）══
        // 地形是 种子 + 坐标 的函数：同一个种子同一个位置永远一样。世界切成 64 米的块，只留视野内的块；存档只存种子和玩家位置（以后加改动表）
        const WL = { C: 64, SEG: 16, keep: 150, saveT: 8, ver: 1, gen: 1, tries: 34, cap: 1800 };   // ver：存档格式版本；gen：地形生成规则版本（以后改规则，老世界按存的 gen 走老规则，已有的世界不变）
        // 存档升级：每改一次格式就在这里加一步，老存档只升不丢。字段不认识的原样留着（作者 11-28：不许清存档）
        function wlMigrate(sv) {
            if (!sv || typeof sv !== 'object') return null;
            let v = sv.v || 0, d = Object.assign({}, sv);
            if (v < 1) { d.bag = d.bag || d.items || {}; d.houses = d.houses || []; d.mods = d.mods || {}; d.gen = d.gen || 1; d.x = +d.x || 0; d.z = +d.z || 0; d.v = 1; v = 1; }
            return d;
        }
        function wlKey() { return 'w_' + (gState.id || 'guest'); }
        function wlDb(fn) { indDb(function (db) { fn(db); }); }
        function wlLoad(cb) {
            wlDb(function (db) {
                if (!db) { cb(null); return; }
                try { let q = db.transaction(IND_STORE, 'readonly').objectStore(IND_STORE).get(wlKey()); q.onsuccess = function () { cb(wlMigrate(q.result)); db.close(); }; q.onerror = function () { cb(null); db.close(); }; } catch (e) { cb(null); }
            });
        }
        function wlSave(cb) {
            if (!ind || !ind.wl || window.__saveportReload) { if (cb) cb(false); return; }
            wlFlushNodes(); wlFlushGround(); wlFlushAnimals();
            let d = Object.assign({}, ind.wl.sv || {}, { v: WL.ver, gen: ind.wl.gen, seed: ind.wl.seed, x: Math.round(ind.p.x * 100) / 100, z: Math.round(ind.p.z * 100) / 100, mods: ind.wl.mods, nmods: ind.wl.nmods, houses: ind.wl.houses, bag: JSON.parse(JSON.stringify(ind.bag || {})), base: JSON.parse(JSON.stringify(ind.base)), gmods: ind.wl.gmods, amods: ind.wl.amods, pets: wlPets(), wet: Math.round(ind.wl.wet), wound: ind.wl.wound, fever: ind.wl.fever, beds: ind.wl.beds.map(function (b) { return { id: b.id, x: b.x, z: b.z }; }), chests: JSON.parse(JSON.stringify(ind.base.chests)), cookers: JSON.parse(JSON.stringify(ind.base.cookers)), devs: JSON.parse(JSON.stringify(ind.base.devs)), wires: JSON.parse(JSON.stringify(ind.base.wires)), pipes: JSON.parse(JSON.stringify(ind.base.pipes || [])), dseq: ind.base.dseq, fires: JSON.parse(JSON.stringify(ind.tripFires || [])), respawn: ind.wl.respawn || null, ground: JSON.parse(JSON.stringify((ind.tripGround || []).filter(function (o) { return !o.wk; }))) });
            wlDb(function (db) {
                if (!db) { if (cb) cb(false); return; }
                try { let tx = db.transaction(IND_STORE, 'readwrite'); tx.objectStore(IND_STORE).put(d, wlKey()); tx.oncomplete = function () { db.close(); if (cb) cb(true); }; tx.onerror = function () { db.close(); if (cb) cb(false); }; } catch (e) { if (cb) cb(false); }
            });
        }
        // 进荒野：有存档用存档的种子和位置，没有就新抽一个种子。W2 接进选玩法的卡片
        function indWildGo(seed) {
            if (!ind || ind.over || ind.loading) return;
            wlLoad(function (sv) {
                if (!ind || ind.over) return;
                let s = typeof seed === 'number' ? seed : (sv && sv.seed !== undefined ? sv.seed : ((Date.now() ^ (Math.random() * 1e9)) >>> 0));
                wlStart(s, sv && sv.seed === s ? sv : null);
            });
        }
        function wlStart(seed, sv) {
            if (ind.carve) ctCarveExit(true);
            if (!ind.wildMode) { indSave(); ind.homeBase = ind.base; ind.homeBag = ind.bag; }   // 荒野有自己的一份存档：先把基地存好，进去换上荒野自己的基地数据，出来再换回来
            let B = indNewBase(); B.rule = 'hard'; B.box = {}; B.chests = []; B.sawGoal = true;
            if (sv && sv.base && typeof sv.base === 'object') B = JSON.parse(JSON.stringify(sv.base));
            B = indFixBase(B); B.rule = 'hard';
            ind.base = B; ind.bag = sv && sv.bag ? JSON.parse(JSON.stringify(sv.bag)) : {};   // 空手：什么都不给
            indClearWorld(); mbReset();
            ind.where = 'trip'; ind.wildMode = true; ind.speed = 1; ind.exitT = 0; ind.tripFires = []; ind.rafts = []; ind.onRaft = null; ind.tripGround = (sv && Array.isArray(sv.ground)) ? sv.ground : []; ind.tripBench = []; ind.tripBombs = []; ind.tripRad = []; ind.mush = null; ind.seen = null; ind.nodeView = null;
            let M = ind.map = { seed: seed, volc: [], riv: null, rivers: [], wild: true, test: seed === WL_TEST };
            ind.wl = { seed: seed, gen: (sv && sv.gen) || WL.gen, mods: (sv && sv.mods) || {}, houses: (sv && sv.houses) || [], nmods: (sv && sv.nmods) || {}, gmods: (sv && sv.gmods) || {}, amods: (sv && sv.amods) || {}, wet: (sv && +sv.wet > 0) ? +sv.wet : 0, wound: (sv && sv.wound) || null, fever: !!(sv && sv.fever), force: null, beds: (sv && Array.isArray(sv.beds)) ? sv.beds : [], respawn: (sv && sv.respawn) || null, cn: {}, cg: {}, ca: {}, cs: {}, sv: sv, cells: {}, saveT: 0 };
            scene.background = new THREE.Color(0xbfe3ff); scene.fog = new THREE.Fog(0xbfe3ff, 30, IND_VIEW.day);
            ind.chunks = []; ind.nodes = []; ind.wild = []; ind.exits = []; ind.caves = []; ind.cave = null;
            let wat = new THREE.Mesh(indGeo(new THREE.PlaneGeometry(1000, 1000)), indMat(new THREE.MeshLambertMaterial({ color: 0x1565c0, transparent: true, opacity: 0.8 })));
            wat.rotation.x = -Math.PI / 2; wat.position.y = IND_WATER_Y; indAdd(wat); ind.wl.water = wat;
            ind.nodeMesh = indModelBatch(WL.cap, indItemGeo); ind.nodeDirty = true; wdMakeMeshes(WL.cap);
            ind.devMesh = indModelBatch(IND_DEV_CAP, indDeviceGeo); ind.devDirty = true;   // 设备、电线、管道
            ind.wireLine = new THREE.LineSegments(indGeo(new THREE.BufferGeometry()), indMat(new THREE.LineBasicMaterial({ color: 0xff7043 }))); ind.wireLine.frustumCulled = false; indAdd(ind.wireLine); ind.wireDirty = true;
            ind.pipeLine = new THREE.LineSegments(indGeo(new THREE.BufferGeometry()), indMat(new THREE.LineBasicMaterial({ color: 0x29b6f6 }))); ind.pipeLine.frustumCulled = false; indAdd(ind.pipeLine);
            ind.itemMesh = indModelBatch(IND_ITEM_CAP, indItemGeo); ind.itemDirty = true;   // 地上的东西（丢出去的、死了散落的）要有网格才看得见
            ind.fireMesh = indInst(new THREE.ConeGeometry(0.45, 0.9, 7), 30); ind.fireDirty = true;
            ind.animalMesh = indModelBatch(400, indAnimalGeo);
            let x = sv ? sv.x : 0, z = sv ? sv.z : 0;
            wlHousesLoad();   // 房子和整平的地先回来，地形块才画对
            wlFurnLoad(sv);
            ind.wild = ((sv && sv.pets) || []).map(function (a) { return Object.assign({}, a, { x: x + 1, z: z + 1, follow: true }); });
            ind.p.x = x; ind.p.z = z; ind.p.y = indHeight(M, x, z); ind.p.vy = 0;
            { let ch = indHeight(M, 4.5, 3.5); if (ch > IND_WATER_Y + 0.6 && ch < 40) slcAdd(indAdd, 4.5, ch + 0.15, 3.5, 2.2, 1.6); }   // 营地边上睡觉的猫（19-industry-sleepcat.js）
            wlSync(true);
            wlTestPanel(M.test && wlDevOn());
            if (tutShouldPlay('wild')) setTimeout(function () { if (ind && ind.wildMode) wlTutPlay(); }, 400);
            indFlash(M.test ? '荒野测试图' : '荒野');
        }
        // 地形块：64 米一块，16 段（4 米一格），边上多算一圈高度做法线
        function wlBuild(ci, cj) {
            let M = ind.map, C = WL.C, S = WL.SEG, st = C / S, n = S + 1, x0 = ci * C, z0 = cj * C;
            let H = new Float32Array((n + 2) * (n + 2));
            for (let b = 0; b < n + 2; b++) for (let a = 0; a < n + 2; a++) H[b * (n + 2) + a] = indHeight(M, x0 + (a - 1) * st, z0 + (b - 1) * st);
            let pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [], c = new THREE.Color();
            for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
                let v = b * n + a, k = (b + 1) * (n + 2) + a + 1, x = x0 + a * st, z = z0 + b * st, h = H[k];
                let hx = (H[k + 1] - H[k - 1]) / (2 * st), hz = (H[k + n + 2] - H[k - n - 2]) / (2 * st), l = Math.hypot(hx, 1, hz);
                pos[v * 3] = x; pos[v * 3 + 1] = h; pos[v * 3 + 2] = z; nor[v * 3] = -hx / l; nor[v * 3 + 1] = 1 / l; nor[v * 3 + 2] = -hz / l;
                let bmk = indBiome(M, x, z); c.setHex(h < IND_WATER_Y + 0.05 && bmk !== 'beach' ? 0x8d7b5f : IND_BIOMES[bmk].col); let sh = 0.92 + indHash(Math.round(x), Math.round(z), M.seed) * 0.12;
                col[v * 3] = c.r * sh; col[v * 3 + 1] = c.g * sh; col[v * 3 + 2] = c.b * sh;
            }
            for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { let v00 = b * n + a, v10 = v00 + 1, v01 = v00 + n, v11 = v01 + 1; idx.push(v00, v01, v10, v10, v01, v11); }
            let g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
            g.setIndex(idx); g.computeBoundingSphere();
            let m = new THREE.Mesh(g, ind.wl.mat || (ind.wl.mat = indMat(new THREE.MeshLambertMaterial({ vertexColors: true }))));
            scene.add(m); m.userData.box = { x0: x0, x1: x0 + C, z0: z0, z1: z0 + C };
            return m;
        }
        // 每帧：补上视野内缺的块（一帧最多建 1 块），扔掉走远的块，水面跟着人
        function wlSync(all) {
            if (!ind || !ind.wl || !ind.p) return;
            let W = ind.wl, C = WL.C, vr = indViewR() + IND_VIEW.margin + 10, ci = Math.floor(ind.p.x / C), cj = Math.floor(ind.p.z / C), R = Math.ceil(vr / C) + 1, made = 0;
            let dist = function (i, j) { let dx = Math.max(i * C - ind.p.x, 0, ind.p.x - (i + 1) * C), dz = Math.max(j * C - ind.p.z, 0, ind.p.z - (j + 1) * C); return Math.hypot(dx, dz); };
            let want = [];
            for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) { let d = dist(i, j); if (d <= vr) want.push([d, i, j]); }
            want.sort(function (a, b) { return a[0] - b[0]; });
            for (let q = 0; q < want.length; q++) {
                let key = want[q][1] + ',' + want[q][2], m = W.cells[key];
                if (!m) { if (!all && made >= 1) continue; m = W.cells[key] = wlBuild(want[q][1], want[q][2]); made++; wlNodesAdd(key, want[q][1], want[q][2]); wlGroundAdd(key, want[q][1], want[q][2]); wlAnimalsAdd(key, want[q][1], want[q][2]); wlStructAdd(key, want[q][1], want[q][2]); }
                m.visible = true;
            }
            Object.keys(W.cells).forEach(function (key) {
                let ij = key.split(','), d = dist(+ij[0], +ij[1]), m = W.cells[key];
                if (d > vr) m.visible = false;
                if (d > WL.keep + vr) { wlNodesDrop(key); wlGroundDrop(key); wlAnimalsDrop(key); wlStructDrop(key); scene.remove(m); m.geometry.dispose(); delete W.cells[key]; }
            });
            W.water.position.x = ind.p.x; W.water.position.z = ind.p.z;
        }
        function wlCellCount() { return ind && ind.wl ? Object.keys(ind.wl.cells).filter(function (k) { return ind.wl.cells[k].visible; }).length : 0; }
        (function () {
            let t0 = indTick;
            indTick = function (dt) {
                let r = t0.apply(this, arguments);
                if (ind && ind.wildMode && ind.wl && !ind.over && !ind.paused) {
                    wlSync(false); wlWeatherTick(dt); wlWoundTick(dt); wlAchTick();
                    ind.wl.saveT += dt; if (ind.wl.saveT >= WL.saveT) { ind.wl.saveT = 0; wlSave(); }
                }
                return r;
            };
        })();

        // ══ 测试种子 67：不按生成规则，把要测的东西摆在出生点旁边（作者 11-28）══
        // 只有网址带 ?dev=1 或开了 ?hcdebug=1 才有测试按钮，玩家看不到。每个新世界还是随机种子
        const WL_TEST = 67, WL_TEST_R = 90;
        const WL_TEST_SECT = ['forest', 'beach', 'mountain', 'desert', 'volcano', 'ancient', 'plain'];
        function wlDevOn() { try { return /[?&]dev=1(&|$)/.test(location.search) || indDebugOn(); } catch (e) { return false; } }
        function wlNormalH(M, e0) { return e0 * 9 + Math.max(0, e0 - 0.32) * 26; }
        function wlSmooth(a, b, x) { let t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
        function wlTestW(x, z) { return 1 - wlSmooth(WL_TEST_R - 12, WL_TEST_R + 8, Math.hypot(x, z)); }
        function wlTestSect(x, z) { let a = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2); return WL_TEST_SECT[Math.min(WL_TEST_SECT.length - 1, Math.floor(a * WL_TEST_SECT.length))]; }
        function wlTestBiome(x, z) { let r = Math.hypot(x, z); if (r > WL_TEST_R) return null; if (r < 14) return 'plain'; return wlTestSect(x, z); }
        // 出生点 14 米内是平地；外面一圈按方向分扇区，每个扇区一种群系：森林、海边（带一个湖）、山地（坡）、沙漠、火山、古老岩层、平原
        function wlTestH(x, z) {
            let r = Math.hypot(x, z), k = wlSmooth(14, 26, r), sc = r < 14 ? 'plain' : wlTestSect(x, z), t = 1;
            if (sc === 'beach') t = r > 30 && r < 70 ? -2.4 : 1;
            else if (sc === 'mountain') t = 1 + Math.max(0, r - 20) * 0.22;
            return 1 + (t - 1) * k;
        }
        const WL_TEST_BAG = { wood: 40, stone: 40, clay: 20, rope: 10, coal: 20, ore_cu: 10, ore_sn: 10, ore_fe: 10, salt: 10, wool: 5, leather: 5, pick_stone: 1, shears: 1, bucket: 2, seeds: 5, house_shack: 2, house_hut: 1, house_stone: 1 };
        function wlTestGive() { Object.keys(WL_TEST_BAG).forEach(function (k) { if (IND_ITEMS[k]) indGive(k, WL_TEST_BAG[k]); }); indFlash('给了一套材料和工具'); }
        function wlTestHome() { ind.p.x = 0; ind.p.z = 0; ind.p.y = indHeight(ind.map, 0, 0); ind.p.vy = 0; wlSync(true); }
        function wlTestTime(t) { let c = ind.base.clock; ind.base.clock = c - (c % IND_DAY) + t; indFlash(indClockTxt()); }
        function wlTestSeason() { ind.base.clock += IND_SEASON_DAYS * IND_DAY; indFlash(indSeasonTxt()); }
        function wlTestSurv(f, w, t) { let S = ind.base.surv; if (f !== null) S.food = f; if (w !== null) S.water = w; if (t !== null) S.temp = t; }
        function wlTestWeather(k) { ind.wl.weather = k; ind.wl.force = k === '雨' ? 'rain' : k === '雪' ? 'snow' : 'clear'; indFlash('天气：' + k); }
        function wlTestPanel(on) {
            let id = 'wl-test', e = document.getElementById(id);
            if (!on) { if (e && e.parentNode) e.parentNode.removeChild(e); return; }
            if (e) return;
            let B = [['给物品', wlTestGive], ['出生点', wlTestHome], ['白天', function () { wlTestTime(60); }], ['傍晚', function () { wlTestTime(870); }], ['夜里', function () { wlTestTime(1000); }], ['下一季', wlTestSeason],
                ['晴', function () { wlTestWeather('晴'); }], ['雨', function () { wlTestWeather('雨'); }], ['雪', function () { wlTestWeather('雪'); }], ['冻', function () { wlTestSurv(null, null, 30); }], ['热', function () { wlTestSurv(null, null, 40); }], ['体温正常', function () { wlTestSurv(null, null, 37); }],
                ['饿渴', function () { wlTestSurv(5, 5, null); }], ['吃饱喝足', function () { wlTestSurv(100, 100, null); }]];
            e = document.createElement('div'); e.id = id;
            e.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:90;display:flex;flex-wrap:wrap;gap:4px;max-width:340px;background:rgba(0,0,0,.55);padding:6px;border-radius:8px;';
            let t = document.createElement('div'); t.style.cssText = 'width:100%;color:#fff;font-size:12px;'; t.textContent = '荒野测试'; e.appendChild(t);
            B.forEach(function (b) { let u = document.createElement('button'); u.style.cssText = IND_BTN + 'font-size:12px;padding:4px 8px;min-height:30px;background:#455a64;'; u.textContent = b[0]; u.addEventListener('click', b[1]); e.appendChild(u); });
            document.body.appendChild(e);
        }
        (function () {
            let c0 = indClearWorld, x0 = indExit;
            indClearWorld = function () { wlTestPanel(false); return c0.apply(this, arguments); };
            indExit = function () { wlTestPanel(false); return x0.apply(this, arguments); };
        })();

        // ══ 荒野 W2：选玩法、空手开局、没有基地和仓库、死了散落在原地、重生回出生点 ══
        function wlEnter() { if (!ind || ind.over || ind.loading) return; let m = document.getElementById('sys-modal'); if (m) m.classList.add('hidden'); indWildGo(); }
        function wlLeave() {
            if (!ind || !ind.wildMode) return;
            wlSave(); ind.base = ind.homeBase; ind.bag = ind.homeBag || {}; ind.homeBase = null; ind.homeBag = null;
            ind.wildMode = false; ind.wl = null; ind.where = 'base'; wlTestPanel(false);
        }
        (function () {
            let s0 = indSave, x0 = indExit, r0 = indRespawn, p0 = indPause;
            indSave = function (cb) { if (ind && ind.wildMode && ind.wl) { wlSave(cb); return; } if (IND_SLOT === 'wild') { if (cb) cb(true); return; } return s0.apply(this, arguments); };   // 荒野存档位里的空基地不写盘
            indExit = function () { wlLeave(); return x0.apply(this, arguments); };
            indRespawn = function () {
                if (!(ind && ind.wildMode && ind.dead)) return r0.apply(this, arguments);
                let e = document.getElementById('ind-dead'); if (e && e.parentNode) e.parentNode.removeChild(e);
                ind.dead = null; let rs = ind.wl.respawn; if (rs) { ind.p.x = rs.x; ind.p.z = rs.z; ind.p.y = indHeight(ind.map, rs.x, rs.z); ind.p.vy = 0; wlSync(true); } else wlTestHome(); wlSave();
            };
            indPause = function () {
                let r = p0.apply(this, arguments), ex = document.getElementById('ind-pause-exit');
                if (ex && ind && (ind.wildMode || indOnMoon())) {
                    let hb = document.createElement('button'); hb.id = 'ind-pause-hb'; hb.style.cssText = ex.style.cssText + 'background:#1565c0;'; hb.textContent = '这里设成基地';
                    hb.addEventListener('click', function () { indResume(); indBaseSet(); }); ex.parentNode.insertBefore(hb, ex);
                    if (indBaseGet()) { let cb = document.createElement('button'); cb.id = 'ind-pause-hc'; cb.style.cssText = ex.style.cssText + 'background:#546e7a;'; cb.textContent = '清掉基地点'; cb.addEventListener('click', function () { indResume(); indBaseSet(true); }); ex.parentNode.insertBefore(cb, ex); }
                }
                if (ex && ind && !ind.wildMode && ind.where === 'base' && !IND_SLOT) {
                    let b = document.createElement('button'); b.id = 'ind-pause-wild'; b.style.cssText = ex.style.cssText + 'background:#37474f;'; b.textContent = '去荒野';
                    b.addEventListener('click', function () { indResume(); wlEnter(); }); ex.parentNode.insertBefore(b, ex);
                }
                return r;
            };
        })();

        // ══ 荒野 W3a：房子盖在哪儿都行（窝棚、木屋、石屋），底下的地整平，墙挡人，屋里暖 ══
        // 沿用基地的房子（墙、门、碰撞、半透明、收起）。荒野的保暖按设计页：窝棚 +6、木屋 +14、石屋 +18
        const WL_WARM = { shack: 6, hut: 14, brick: 16, big: 16, stone: 18 };
        IND_HOUSE.shack = { name: '窝棚', w: 4.2, d: 4.2, warm: 6, wall: 0x8d7b4f, roof: 0x6b8e3a };
        IND_ITEMS_RAW.house_shack = { name: '窝棚', col: 0x8d7b4f, house: 'shack', use: '放下就是一间小棚子，能躲雨挡风', later: '荒野里才能做' };
        IND_CRAFT.push({ out: 'house_shack', in: { wood: 12, rope: 4 }, hard: true, wild: true, hand: true });
        // 整平：房子外面 1 米到 3 米之间慢慢接回原来的地形，房子里面一样高
        function wlPads() { return ind.map.pads || (ind.map.pads = []); }
        function wlPad(h) {
            let b = indHouseBox(h), y = indHeight(ind.map, h.x, h.z);
            h.y = Math.round(y * 100) / 100;
            wlPads().push({ id: h.id, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y: h.y });
            wlPadRebuild(b);
        }
        function wlPadRebuild(b) {
            if (!ind.wl) return;
            Object.keys(ind.wl.cells).forEach(function (key) {
                let ij = key.split(','), x0 = ij[0] * WL.C, z0 = ij[1] * WL.C;
                if (x0 > b.x1 + 8 || x0 + WL.C < b.x0 - 8 || z0 > b.z1 + 8 || z0 + WL.C < b.z0 - 8) return;
                let m = ind.wl.cells[key]; wlNodesDrop(key); wlGroundDrop(key); wlAnimalsDrop(key); wlStructDrop(key); scene.remove(m); m.geometry.dispose(); delete ind.wl.cells[key];
            });
            wlSync(true);
        }
        function wlPadMix(M, x, z, h) {
            let P = M.pads;
            for (let i = 0; i < P.length; i++) {
                let p = P[i], dx = Math.max(p.x0 - x, 0, x - p.x1), dz = Math.max(p.z0 - z, 0, z - p.z1), d = Math.hypot(dx, dz);
                if (d >= 3) continue;
                let t = d <= 1 ? 1 : 1 - (d - 1) / 2; t = t * t * (3 - 2 * t);
                h = h + (p.y - h) * t;
            }
            return h;
        }
        // 能不能盖：整块在陆地上、不在水里、坡不能太陡（四个角和中心差 2.5 米以内）、不压别的房子
        function wlHouseFree(h) {
            let b = indHouseBox(h), M = ind.map, ys = [];
            [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [h.x, h.z]].forEach(function (c) { ys.push(indHeight(M, c[0], c[1])); });
            if (Math.min.apply(null, ys) < IND_WATER_Y + 0.3) return false;
            if (Math.max.apply(null, ys) - Math.min.apply(null, ys) > 2.5) return false;
            let m = 1.0;
            if (Math.hypot(ind.p.x - h.x, ind.p.z - h.z) < 0.5) return false;
            return !ind.base.houses.some(function (o) { let c = indHouseBox(o); return !(b.x1 + m < c.x0 || b.x0 - m > c.x1 || b.z1 + m < c.z0 || b.z0 - m > c.z1); });
        }
        // 读档：房子按存的位置放回来，整平的地也跟着回来
        function wlHousesLoad() {
            let H = ind.wl.houses = (ind.wl.houses || []).filter(function (h) { return h && IND_HOUSE[h.ty] && isFinite(h.x) && isFinite(h.z); });
            H.forEach(function (h) { h.side = (h.side | 0) & 3; h.open = !!h.open; h.id = h.id | 0; if (!isFinite(h.y)) h.y = indHeight(ind.map, h.x, h.z); ind.base.cid = Math.max(ind.base.cid || 1, h.id + 1); });
            ind.base.houses = H; ind.map.pads = H.map(function (h) { let b = indHouseBox(h); return { id: h.id, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y: h.y }; });
            ind.base.off = { stove: true, bed: true, bench: true, pool: true };
            ind.furnDirty = true;
        }

        // ══ 荒野 W1b：每块地的树、石头、黏土、盐、仙人掌。种子 + 块号定死，同一块永远一样；只存动过的（砍了、挖了、剩多少）══
        const WL_RES = { seeds: 1, wood: 1, stone: 1, clay: 1, salt: 1, cactus: 1, ore_cu: 1, ore_zn: 1, ore_sn: 1, ore_fe: 1, coal: 1, magnet: 1 };
        function wlNodesOf(ci, cj) {
            let M = ind.map, r = indRng(((M.seed * 31 + ci * 73856093) ^ (cj * 19349663) ^ 0x5bd1e995) >>> 0), C = WL.C, out = [];
            for (let t = 0; t < WL.tries; t++) {
                let x = ci * C + r() * C, z = cj * C + r() * C, pk = r(), roll = r(), sk = Math.floor(r() * IND_SEED_KINDS.length);   // 先把随机数抽完，后面怎么跳过都不影响别的点
                if (Math.hypot(x, z) < 5) continue;
                let h = indHeight(M, x, z); if (h < IND_WATER_Y + 0.35) continue;
                let bm = indBiome(M, x, z), res = {}, tot = 0;
                Object.keys(IND_BIOMES[bm].res).forEach(function (k) { if (WL_RES[k]) res[k] = IND_BIOMES[bm].res[k]; });
                if (bm === 'plain' || bm === 'forest' || bm === 'mountain' || bm === 'ancient') res.wood = (res.wood || 0) + 4;   // 荒野的木头是开局主要来源，树要多
                else if (Math.hypot(x, z) < 150) res.wood = (res.wood || 0) + 3;   // 出生点周围就算是沙漠也有树
                Object.keys(res).forEach(function (k) { tot += res[k]; });
                if (!tot) continue;
                let pick = pk * tot, key = null;
                Object.keys(res).some(function (k) { pick -= res[k]; if (pick <= 0) { key = k; return true; } return false; });
                if (!key) continue;
                if (IND_OUTCROP[key]) {   // 矿是露头：抽到矿有机会在这里刷 1～2 个露头，每个能挖 10～30 份（早期的铜锌锡铁概率高一点）
                    let sub = indRng(((M.seed * 17 + ci * 2654435761) ^ (cj * 40503) ^ (t * 9176)) >>> 0);
                    if (sub() > (OR_EARLY[key] ? OR.early : 1 / 6) * indOreMul()) continue;
                    let want = 1 + Math.floor(sub() * 2);
                    for (let j = 0; j < want; j++) {
                        let a = sub() * Math.PI * 2, d = j ? 2 + sub() * 2 : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, ph = indHeight(M, px, pz), nn = (10 + Math.floor(sub() * 21)) * (key === 'coal' ? 2 : 1);
                        if (ph < IND_WATER_Y + 0.35) continue;
                        out.push({ key: key, x: px, z: pz, y: ph, n: nn, n0: nn, out: true, seed: IND_SEED_KINDS[0], dead: false, wl: true, id: t * 4 + j });
                    }
                    continue;
                }
                let nd = IND_NODES[key], n = nd.give[0] + Math.floor(roll * (nd.give[1] - nd.give[0] + 1));
                let o = { key: key, x: x, z: z, y: h, n: n, n0: n, seed: IND_SEED_KINDS[sk], dead: false, wl: true, id: t };
                if (key === 'wood') o.tree = trKind(M, x, z, bm === 'mountain' ? 'pine' : bm === 'beach' ? 'palm' : 'oak');
                else if (key === 'stone') o.rock = true;
                out.push(o);
            }
            return out;
        }
        function wlNodesAdd(key, ci, cj) {
            let W = ind.wl, mods = W.nmods[key] || {}, L = wlNodesOf(ci, cj), keep = [];
            L.forEach(function (o) {
                o.wk = key;
                if (mods[o.id] !== undefined) { if (mods[o.id] <= 0) { o.dead = true; if (o.tree) ind.stumps.push({ x: o.x, z: o.z, y: o.y }); return; } o.n = mods[o.id]; }
                if (wlNearHouse(o.x, o.z)) return;
                keep.push(o); ind.nodes.push(o);
            });
            W.cn[key] = keep; ind.nodeDirty = true;
        }
        function wlNearHouse(x, z) { return ind.base.houses.some(function (h) { let b = indHouseBox(h); return x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2; }); }
        // 动过的记下来：砍光的记 0，没挖完的记剩多少
        function wlNodesRecord(key) {
            let W = ind.wl, L = W.cn[key]; if (!L) return;
            let mods = W.nmods[key] || {};
            L.forEach(function (o) { if (o.dead || o.n <= 0) mods[o.id] = 0; else if (o.n !== o.n0) mods[o.id] = o.n; });
            if (Object.keys(mods).length) W.nmods[key] = mods;
        }
        function wlFlushNodes() { if (ind.wl && ind.wl.cn) Object.keys(ind.wl.cn).forEach(wlNodesRecord); }
        function wlNodesDrop(key) {
            let W = ind.wl; if (!W.cn[key]) return;
            wlNodesRecord(key);
            let ij = key.split(','), x0 = ij[0] * WL.C, z0 = ij[1] * WL.C, inb = function (o) { return o.x >= x0 && o.x < x0 + WL.C && o.z >= z0 && o.z < z0 + WL.C; };
            ind.nodes = ind.nodes.filter(function (o) { return o.wk !== key; });
            ind.stumps = ind.stumps.filter(function (o) { return !inb(o); });
            delete W.cn[key]; ind.nodeDirty = true;
        }

        // ══ 荒野 W5a：地上的小东西（尖石片、石头、树枝、草、蘑菇）。硬核砍树要刀或斧，刀斧要尖石片、树枝、草绳，不撒这些开局就卡死 ══
        // 同样按种子 + 块号定死，捡走的记在存档里（gmods），出生点周围一定有一套够做第一把刀和斧的料
        function wlGroundOf(ci, cj) {
            let M = ind.map, C = WL.C, out = [], kit = wlKit();
            let KINDS = Object.assign({}, WD_SC, { herb: WL_HERB });   // 蒿草放最后，前面的随机数不变，老世界撒的东西不动
            Object.keys(KINDS).forEach(function (k, ki) {
                let S = KINDS[k], r = indRng(((M.seed * 13 + ci * 73856093) ^ (cj * 19349663) ^ (ki * 83492791 + 0x1234567)) >>> 0), tries = Math.round(S.n * C * C / (1040 * 1040) * 6 * (k === 'twig' || k === 'grass' ? 1.5 : 1));
                for (let t = 0; t < tries; t++) {
                    let x = ci * C + r() * C, z = cj * C + r() * C, ac = r();
                    if (indHeight(M, x, z) < 0.2) continue;
                    if (ac > (S.w[indBiome(M, x, z)] || 0) / 3) continue;
                    out.push({ k: k, x: x, z: z, id: ki * 1000 + t });
                }
            });
            wlRuinLoot(ci, cj).forEach(function (o) { out.push(o); });
            kit.forEach(function (o, i) { if (o.x >= ci * C && o.x < ci * C + C && o.z >= cj * C && o.z < cj * C + C) out.push({ k: o.k, x: o.x, z: o.z, id: 90000 + i }); });
            return out;
        }
        // 出生点周围的一套料：做第一把刀和斧、石稿要的东西
        function wlKit() {
            let M = ind.map; if (M.kit) return M.kit;
            let r = indRng((M.seed ^ 0x6b17) >>> 0), L = [], want = { sharp_flint: 4, grass: 8, twig: 5, stone: 4, shroom: 2, herb: 3 };
            Object.keys(want).forEach(function (k) {
                for (let i = 0, t = 0; i < want[k] && t < 80; t++) {
                    let a = r() * Math.PI * 2, d = 4 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d;
                    if (indHeight(M, x, z) < IND_WATER_Y + 0.5) continue;
                    L.push({ k: k, x: x, z: z }); i++;
                }
            });
            return (M.kit = L);
        }
        function wlGroundAdd(key, ci, cj) {
            let W = ind.wl, picked = W.gmods[key] || [], L = wlGroundOf(ci, cj).filter(function (o) { return picked.indexOf(o.id) < 0; });
            L.forEach(function (o) { o.wk = key; ind.tripGround.push(o); });
            W.cg[key] = L; ind.itemDirty = true;
        }
        function wlGroundRecord(key) {
            let W = ind.wl, L = W.cg[key]; if (!L) return;
            let G = ind.tripGround, picked = W.gmods[key] || [];
            L.forEach(function (o) { if (G.indexOf(o) < 0 && picked.indexOf(o.id) < 0) picked.push(o.id); });
            if (picked.length) W.gmods[key] = picked;
        }
        function wlFlushGround() { if (ind.wl && ind.wl.cg) Object.keys(ind.wl.cg).forEach(wlGroundRecord); }
        function wlGroundDrop(key) {
            let W = ind.wl; if (!W.cg[key]) return;
            wlGroundRecord(key);
            let set = W.cg[key]; ind.tripGround = ind.tripGround.filter(function (o) { return set.indexOf(o) < 0; });
            delete W.cg[key]; ind.itemDirty = true;
        }

        // ══ 荒野 W5b：河、动物 ══
        // 河：噪声等于 0 的那条线（零等值线），到处弯弯曲曲、能分叉，没有头没有尾；只在低处，山上没有，出生点 30 米内没有
        function wlRiverMix(M, x, z, h, e0) {
            let r = Math.hypot(x, z); if (r < 30 || e0 > 0.3 || e0 < -0.12) return h;
            let a = Math.abs(indNoise(x / 240, z / 240, M.seed + 909)), core = 0.03, bank = 0.1; if (a >= bank) return h;
            let fade = Math.min(1, (r - 30) / 40), edge = IND_WATER_Y - 0.25, tgt;
            if (a <= core) tgt = edge - 0.5 * (1 - a / core);
            else { let u = (a - core) / (bank - core); u = u * u * (3 - 2 * u); tgt = edge + (h - edge) * u; }
            return h + (Math.min(h, tgt) - h) * fade;
        }
        // 动物：每块 0～3 只，按种子定死，打死的记 amods；养熟跟着你的（follow）不随块丢掉，存进 pets
        function wlAnimalsOf(ci, cj) {
            let M = ind.map, r = indRng(((M.seed * 29 + ci * 73856093) ^ (cj * 19349663) ^ 0x2545f491) >>> 0), C = WL.C, out = [];
            for (let t = 0; t < 3; t++) {
                let x = ci * C + r() * C, z = cj * C + r() * C, pk = r(), wildPick = r(), dom = r() < 0.3;
                if (Math.hypot(x, z) < 15 || indHeight(M, x, z) < IND_WATER_Y + 0.4) continue;
                let bm = indBiome(M, x, z), ks;
                if (dom) ks = Object.keys(IND_ANIMALS).filter(function (k) { return !IND_ANIMALS[k].wildOnly && IND_ANIMALS[k].biome.indexOf(bm) >= 0; });
                else ks = ['rabbit', 'rabbit', 'deer'].filter(function (k) { return IND_ANIMALS[k].spawn.indexOf(bm) >= 0; });
                if (!ks.length) continue;
                let k = ks[Math.floor(wildPick * ks.length)];
                out.push({ k: k, x: x, z: z, fed: 0, follow: false, hp: IND_ANIMALS[k].hp, id: t });
            }
            return out;
        }
        function wlAnimalsAdd(key, ci, cj) {
            let W = ind.wl, dead = W.amods[key] || [], L = wlAnimalsOf(ci, cj).filter(function (a) { return dead.indexOf(a.id) < 0; });
            L.forEach(function (a) { a.wk = key; ind.wild.push(a); }); W.ca[key] = L;
        }
        function wlAnimalsRecord(key) {
            let W = ind.wl, L = W.ca[key]; if (!L) return;
            let dead = W.amods[key] || [];
            L.forEach(function (a) { if (a.follow) return; if (ind.wild.indexOf(a) < 0 && dead.indexOf(a.id) < 0) dead.push(a.id); });
            if (dead.length) W.amods[key] = dead;
        }
        function wlFlushAnimals() { if (ind.wl && ind.wl.ca) Object.keys(ind.wl.ca).forEach(wlAnimalsRecord); }
        function wlAnimalsDrop(key) {
            let W = ind.wl; if (!W.ca[key]) return;
            wlAnimalsRecord(key);
            let set = W.ca[key]; ind.wild = ind.wild.filter(function (a) { return set.indexOf(a) < 0 || a.follow; });
            delete W.ca[key];
        }
        function wlPets() { return (ind.wild || []).filter(function (a) { return a.follow; }).map(function (a) { return { k: a.k, fed: a.fed || 0 }; }); }

        // ══ 荒野 W5c：洞口和遗迹。每 128 米见方一个格子，按种子定有没有、在哪；洞口只在山地和古老岩层，遗迹哪儿都可能 ══
        function wlCellRng(ci, cj, salt) { let M = ind.map; return indRng(((M.seed * 37 + Math.floor(ci / 2) * 73856093) ^ (Math.floor(cj / 2) * 19349663) ^ salt) >>> 0); }
        function wlInChunk(x, z, ci, cj) { return x >= ci * WL.C && x < ci * WL.C + WL.C && z >= cj * WL.C && z < cj * WL.C + WL.C; }
        function wlCaveOf(ci, cj) {
            let M = ind.map, r = wlCellRng(ci, cj, 0x2c1b3c6d), go = r(), x = Math.floor(ci / 2) * 128 + r() * 128, z = Math.floor(cj / 2) * 128 + r() * 128;
            if (go > 0.6 || !wlInChunk(x, z, ci, cj)) return null;
            let bm = indBiome(M, x, z); if (bm !== 'mountain' && bm !== 'ancient') return null;
            let y = indHeight(M, x, z); if (y < IND_WATER_Y + 0.5 || wlNearHouse(x, z)) return null;
            let F = cvPlan(M, x, z, y); if (F === null) return null;
            return { x: x, z: z, y: y, bm: bm, cx: x, cz: z, F: F, built: false, gas: false };
        }
        function wlRuinOf(ci, cj) {
            let M = ind.map, r = wlCellRng(ci, cj, 0x7a1b), go = r(), x = Math.floor(ci / 2) * 128 + r() * 128, z = Math.floor(cj / 2) * 128 + r() * 128;
            if (go > 0.5 || !wlInChunk(x, z, ci, cj) || Math.hypot(x, z) < 40) return null;
            let y = indHeight(M, x, z); if (y < IND_WATER_Y + 0.6 || wlNearHouse(x, z)) return null;
            let g = Math.max(Math.abs(indHeight(M, x + 5, z) - y), Math.abs(indHeight(M, x - 5, z) - y), Math.abs(indHeight(M, x, z + 5) - y), Math.abs(indHeight(M, x, z - 5) - y)); if (g > 2.2) return null;
            return { x: x, z: z, y: y };
        }
        function wlRuinLoot(ci, cj) {
            let R = wlRuinOf(ci, cj); if (!R) return [];
            let r = indRng(((ind.map.seed ^ 0x5eed) + ci * 31 + cj * 17) >>> 0), L = [], kinds = ['rope', 'rope', 'sharp_flint', 'sharp_flint', 'torch', 'torch', 'coal', 'coal', 'coal', 'brick', 'brick', 'brick', 'brick'];
            kinds.forEach(function (k, i) { let a = r() * Math.PI * 2, d = 0.8 + r() * 3; L.push({ k: k, x: R.x + Math.cos(a) * d, z: R.z + Math.sin(a) * d, id: 80000 + i }); });
            return L;
        }
        // 把画出来的东西记在块上，块丢掉时一起收走
        function wlStructAdd(key, ci, cj) {
            let W = ind.wl, n0 = ind.objs.length, made = [];
            let c = wlCaveOf(ci, cj);
            if (c) { c.i = W.cseq = (W.cseq || 0) + 1; c.wk = key; ind.caves.push(c); cvDrawMouth(c); made.push(c); }
            let R = wlRuinOf(ci, cj);
            if (R) {
                let rr = indRng(((ind.map.seed ^ 0x11) + ci * 13 + cj * 7) >>> 0), G = 0x8d8d8d;
                for (let i = 0; i < 6; i++) { let a = i / 6 * Math.PI * 2 + rr() * 0.4, h = 1.2 + rr() * 2.2, px = R.x + Math.cos(a) * 5, pz = R.z + Math.sin(a) * 5; indBox(0.9, h, 0.9, G, px, indHeight(ind.map, px, pz) + h / 2, pz); }
                for (let i = 0; i < 3; i++) { let a = rr() * Math.PI * 2, px = R.x + Math.cos(a) * 5.2, pz = R.z + Math.sin(a) * 5.2; indBox(3, 0.7, 0.5, 0x7a7a7a, px, indHeight(ind.map, px, pz) + 0.35, pz); }
                indBox(2.2, 0.35, 2.2, 0x6d6d6d, R.x, R.y + 0.18, R.z); indSign('遗迹', R.x, R.y + 4, R.z, 2, 0.6);
            }
            W.cs[key] = { objs: ind.objs.slice(n0), caves: made };
        }
        function wlStructDrop(key) {
            let W = ind.wl, S = W.cs[key]; if (!S) return;
            if (S.caves.some(function (c) { return ind.cave === c || c.built; })) return;   // 人在洞里或洞已经建过：先留着
            S.objs.forEach(function (o) { scene.remove(o); let i = ind.objs.indexOf(o); if (i >= 0) ind.objs.splice(i, 1); });
            ind.caves = ind.caves.filter(function (c) { return S.caves.indexOf(c) < 0; });
            delete W.cs[key];
        }

        // ══ 荒野 W3b：床、箱子、火塘（篝火）、睡觉。睡在哪儿，重生点就是哪儿的床 ══
        IND_ITEMS_RAW.chest_wild = { name: '木箱', col: 0x8d6e63, furn: 'chest', later: '荒野里才能做' };
        IND_CRAFT.push({ out: 'chest_wild', in: { wood: 8 }, hard: true, wild: true });
        IND_ITEMS_RAW.bed_wild = { name: '草垫床', col: 0x9e8a4f, furn: 'wbed', use: '放地上左键睡觉，睡屋里才踏实，睡外面会冻着', later: '荒野里才能做' };
        IND_CRAFT.push({ out: 'bed_wild', in: { grass: 12, wood: 3, rope: 2 }, hard: true, wild: true, hand: true });
        function wlFurnLoad(sv) {
            let C = (sv && Array.isArray(sv.chests)) ? sv.chests : [];
            ind.base.chests = C.filter(function (c) { return c && isFinite(c.x) && isFinite(c.z) && c.items && typeof c.items === 'object'; });
            ind.base.chests.forEach(function (c) { c.id = c.id | 0; ind.base.cid = Math.max(ind.base.cid || 1, c.id + 1); });
            ind.base.box = {};
            ind.base.cookers = (sv && Array.isArray(sv.cookers) ? sv.cookers : []).filter(function (c) { return c && IND_COOK[c.ty] && isFinite(c.x) && isFinite(c.z); });
            ind.base.cookers.forEach(function (c) { c.id = c.id | 0; ind.base.cseq = Math.max(ind.base.cseq || 0, c.id); });
            ind.base.devs = (sv && Array.isArray(sv.devs) ? sv.devs : []).filter(function (d) { return d && IND_DEVS[d.ty] && isFinite(d.x) && isFinite(d.z) && d.id; });
            ind.base.wires = (sv && Array.isArray(sv.wires) ? sv.wires : []); ind.base.pipes = (sv && Array.isArray(sv.pipes) ? sv.pipes : []);
            ind.base.dseq = Math.max(+(sv && sv.dseq) || 0, ind.base.devs.reduce(function (m, d) { return Math.max(m, d.id); }, 0));
            ind.tripFires = (sv && Array.isArray(sv.fires)) ? sv.fires.filter(function (f) { return f && isFinite(f.x) && isFinite(f.z); }) : [];
            ind.wl.beds.forEach(function (b) { wlBedDraw(b); });
            ind.furnDirty = true; ind.fireDirty = true;
        }
        function wlBedDraw(b) { b.m = [indBox(1.2, 0.4, 2.0, 0x9e8a4f, b.x, indHeight(ind.map, b.x, b.z) + 0.25, b.z), indSign('床', b.x, indHeight(ind.map, b.x, b.z) + 1.8, b.z, 2, 0.5)]; }
        function wlPlaceFurn(k) {
            let d = IND_ITEMS[k], ty = d.furn; if (ty !== 'chest' && ty !== 'wbed') { indFlash('荒野里放不了这个'); return false; }
            let near = '', r = ty === 'chest' ? 1.2 : 0.6, off = ty === 'chest' ? r + 1.2 : 1.0, f = indFace(), x = ind.p.x + f.x * off, z = ind.p.z + f.z * off, M = ind.map, ok = true;
            if (indHeight(M, x, z) < IND_WATER_Y + 0.3) { indFlash('水里放不了'); return false; }
            ind.base.houses.forEach(function (h) { indHouseRects(h).forEach(function (rc) { if (indRectDist(x, z, rc) < r + 0.1) ok = false; }); });
            ind.base.chests.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < r + 1.2) { ok = false; near = '离别的箱子太近了，挪开 3 米'; } });
            ind.wl.beds.forEach(function (b) { if (Math.hypot(x - b.x, z - b.z) < 2.6) { ok = false; near = '离床太近了，挪开 3 米'; } });
            if (!ok) { indFlash(near || '这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            if (ty === 'chest') { ind.base.chests.push({ id: ++ind.base.cid, x: x, z: z, big: false, lead: !!d.lead, cold: !!d.cold, iceT: 0, items: {} }); ind.furnDirty = true; }
            else { let b = { id: ++ind.base.cid, x: x, z: z }; ind.wl.beds.push(b); wlBedDraw(b); }
            indSave(); indFlash('放好了' + (ty === 'chest' ? '箱子' : '草垫床'));
            return true;
        }
        function wlAimExtra(consider) {
            ind.base.chests.forEach(function (c) { consider(c, c.x, c.z + 0.8, 'chest', 1.2); });
            ind.wl.beds.forEach(function (b) { consider(b, b.x, b.z + 0.8, 'bed', 1.4); });
        }
        // 睡觉：夜里或累了才能睡。睡到下一个早上；睡着时饱食口渴按三成掉，篝火烧掉柴。屋里睡精神补满，外面只补 40，夜里还会冻着
        function wlSleep() {
            let S = ind.base.surv;
            if (!indIsNight() && S.energy > 70) { indFlash('还不困，夜里或者累了才能睡'); return false; }
            let B = ind.base, skip = (Math.floor(B.clock / IND_DAY) + 1) * IND_DAY - B.clock, bed = ind.wl.beds.slice().sort(function (a, b) { return Math.hypot(a.x - ind.p.x, a.z - ind.p.z) - Math.hypot(b.x - ind.p.x, b.z - ind.p.z); })[0];
            let inside = !!indHouseAt(ind.p.x, ind.p.z), cold = indAirTemp() < 8;
            B.clock += skip;
            S.food = Math.max(0, S.food - IND_SURV.food * 0.3 * skip); S.water = Math.max(0, S.water - IND_SURV.water * 0.3 * skip);
            (ind.tripFires || []).forEach(function (f) { f.fuel = Math.max(0, f.fuel - skip); }); ind.fireDirty = true;
            if (inside) { S.energy = 100; S.temp = 37; }
            else { S.energy = Math.min(100, S.energy + 40); if (cold) { S.hp = Math.max(1, S.hp - 25); S.temp = Math.min(S.temp, 33); } }
            if (bed) ind.wl.respawn = { x: bed.x, z: bed.z };
            if (inside) indAch('w_sleep');
            if (!inside) egSleep(); else { EG.tree = null; EG.treeN = 0; }
            indSave(); indFlash('一觉睡到' + indClockTxt() + (inside ? '' : cold ? '，在外面冻着了' : '，没睡踏实'));
            return true;
        }

        // ══ 荒野 W4a：天气和湿度。下雨下雪按天按种子定，淋湿、涉水湿度涨，烤火、进屋、晴天晒着降。湿度越高体感越冷，雨里没遮挡的篝火烧得快 ══
        const WL_WX = { rain: 6, water: 20, fire: 8, house: 3, sun: 1, air: 0.4, cold: 14, fireRain: 3 };
        function wlWx(day) {
            let M = ind.map, sea = Math.floor((day - 1) / IND_SEASON_DAYS) % 4, h = indHash(day, 17, M.seed | 0), p = sea === 3 ? 0.35 : sea === 1 ? 0.2 : 0.28;
            if (h >= p) return null;
            let s = indHash(day, 29, M.seed | 0) * 0.6, d = 0.25 + indHash(day, 31, M.seed | 0) * 0.2;
            return { s: s, e: s + d, snow: sea === 3 };
        }
        function wlWeatherNow() {
            let W = ind.wl; if (W.force) return W.force;
            let w = wlWx(indDayNo()), f = indTod() / IND_DAY;
            return w && f >= w.s && f < w.e ? (w.snow ? 'snow' : 'rain') : 'clear';
        }
        function wlNearFire() { return (ind.tripFires || []).some(function (f) { return f.fuel > 0 && Math.hypot(ind.p.x - f.x, ind.p.z - f.z) < IND_BODY.fireR; }); }
        function wlWeatherTick(dt) {
            let W = ind.wl, wx = wlWeatherNow(), inHouse = !!indHouseAt(ind.p.x, ind.p.z), under = inHouse || !!ind.cave;
            if (wx !== W.wx) { W.wx = wx; if (wx === 'rain') indFlash('下雨了'); else if (wx === 'snow') indFlash('下雪了'); }
            let d = (wx === 'rain' && !under ? WL_WX.rain : 0) + (indInWater() ? WL_WX.water : 0);
            let dry = wlNearFire() ? WL_WX.fire : inHouse ? WL_WX.house : wx === 'clear' ? WL_WX.sun : WL_WX.air;
            let was = W.wet; W.wet = Math.max(0, Math.min(100, W.wet + (d - (d > 0 ? 0 : dry)) * dt));
            if (W.wet > 60 && was <= 60) indFlash('衣服湿透了，找个地方烤干');
            if (wx === 'rain') (ind.tripFires || []).forEach(function (f) { if (!indHouseAtXZ(f.x, f.z)) f.fuel = Math.max(0, f.fuel - WL_WX.fireRain * dt); });
        }
        function indHouseAtXZ(x, z) { return indHouseAt(x, z); }
        function wlWetCold() { return ind.wl.wet / 100 * WL_WX.cold; }
        function wlHudTxt() { let W = ind.wl; if (!W) return ''; return (W.wx === 'rain' ? '　下雨' : W.wx === 'snow' ? '　下雪' : '') + (W.wet >= 5 ? '　湿度 ' + Math.round(W.wet) : '') + (W.fever ? '　发烧' : W.wound ? '　有伤口' : ''); }
        (function () {
            let a0 = indAirTemp;
            indAirTemp = function () { let t = a0.apply(this, arguments); return ind && ind.wildMode && ind.wl ? t - wlWetCold() - (ind.wl.wx === 'snow' ? 4 : 0) : t; };
        })();

        // ══ 荒野 W4b：伤口、感染、蒿草。野猪咬、荆棘扎出血 8 以上算伤口，一个游戏日内没处理，七成会感染发烧，烧着会慢慢掉血 ══
        const WL_HERB = { n: 140, w: { plain: 2, forest: 3, mountain: 0.5, beach: 0.3, desert: 0.1 } };
        const WL_WOUND = { min: 8, day: 1200, inf: 0.7, hpDps: 0.2, enDps: 0.05 };   // 发烧时不自己回血（indSurvTick 里判），再每秒掉 0.2
        IND_ITEMS_RAW.herb = { name: '蒿草', col: 0x7cb342, eat: { f: 1, cure: true }, use: '右键吃，治伤口和发烧', later: '荒野里才有' };
        IND_HURT.fever = { die: '发烧死了', tag: '发烧' };
        (function () {
            let h0 = indHurt;
            indHurt = function (n, key) {
                let r = h0.apply(this, arguments);
                if (ind && ind.wildMode && ind.wl && !ind.dead && n >= WL_WOUND.min && (key === 'kick' || key === 'thorn') && !ind.wl.wound && !ind.wl.fever) {
                    ind.wl.wound = { t: ind.base.clock, inf: indHash(Math.floor(ind.base.clock), 5, ind.map.seed | 0) < WL_WOUND.inf };
                    indFlash('受伤了，用绷带或蒿草处理，不然会感染');
                }
                return r;
            };
            let p0 = pwDrink;
            pwDrink = function (k) { let b = ind.bag.bandage || 0, r = p0.apply(this, arguments); if (ind && ind.wildMode && ind.wl && k === 'bandage' && (ind.bag.bandage || 0) < b && ind.wl.wound) { ind.wl.wound = null; indFlash('伤口包好了'); } return r; };
        })();
        function wlCure() { let W = ind.wl; if (W.fever) indFlash('烧退了'); else if (W.wound) indFlash('伤口处理好了'); W.wound = null; W.fever = false; }
        function wlWoundTick(dt) {
            let W = ind.wl, S = ind.base.surv;
            if (W.wound && !W.fever && ind.base.clock - W.wound.t >= WL_WOUND.day) { if (W.wound.inf) { W.fever = true; indFlash('伤口感染了，发烧了，吃蒿草'); } W.wound = null; }
            if (W.fever) { S.energy = Math.max(0, S.energy - WL_WOUND.enDps * dt); indHurt(WL_WOUND.hpDps * dt, 'fever', '伤口感染'); }
        }

        // ══ 荒野 W4c：喝水。河水是淡水（生水，拉肚子要煮开），海水不能喝。远征图的河查表，荒野的河是噪声线，这里单独判 ══
        function wlFresh(M, x, z) {
            let e = indElev(M, x, z); if (e > 0.3 || e < -0.12) return false;
            return Math.abs(indNoise(x / 240, z / 240, M.seed + 909)) < 0.1;
        }

        // ══ 荒野 W6：新手卡片、成就链、岸边喝水提示。Tab 进度表沿用火箭的那张 ══
        const TUT_WILD = ['荒野：空手上路，没有基地，什么都没人给。先捡脚边地上的尖石片、草、树枝、石头，一边走一边找。', '草搓成草绳，尖石片加树枝加草绳做刀，拿着刀才砍得动树。石头做石稿，能挖矿。', '窝棚、草垫床、木箱，用木头和草绳做，放在平地上。夜里睡在屋里才睡得好，冬天没有房子会冻死。', '河水是生水，要走进水里才能喝，煮开了才放心。下雨会湿，湿了很冷，进屋或烤火。受伤了用绷带或蒿草，不然会发烧。', '往外走，山里有铜、锡、铁、煤，洞和遗迹里有好东西。目标还是去外太空。'];
        function wlTutPlay(done) { tutCards('wild', TUT_WILD, done); }
        tutRegister('wild', function () { if (ind && ind.wildMode) wlTutPlay(); });
        (function () { let t0 = indTutPlay; indTutPlay = function (done) { if (ind && ind.wildMode) return wlTutPlay(done); return t0.apply(this, arguments); }; })();
        [{ id: 'w_knife', name: '有刀了', desc: '在荒野做出刀或斧' }, { id: 'w_hut', name: '有个窝', desc: '在荒野盖好一间房子' }, { id: 'w_sleep', name: '睡在屋里', desc: '在荒野的屋里睡一觉' }, { id: 'w_winter', name: '熬到冬天', desc: '在荒野活到冬天' }].forEach(function (a) { ACH.push(a); ACH_BY[a.id] = a; });
        ACH_REL.push(['w_knife', 'w_hut'], ['w_hut', 'w_sleep'], ['w_sleep', 'w_winter']);
        function wlAchTick() {
            if (ind.achW > ind.t) return; ind.achW = ind.t + 0.5;
            if (!achGot('w_knife') && (ind.bag.knife > 0 || ind.bag.axe > 0)) indAch('w_knife');
            if (!achGot('w_hut') && ind.base.houses.length) indAch('w_hut');
            if (!achGot('w_winter') && indSeason() === 3) indAch('w_winter');
        }
        (function () {
            let s0 = indSip;
            indSip = function (a) {
                let r = s0.apply(this, arguments);
                if (!r && ind && ind.wildMode) { let f = indFace(); if ([1.5, 3, 4.5].some(function (d) { return indHeight(ind.map, ind.p.x + f.x * d, ind.p.z + f.z * d) < IND_WATER_Y - 0.1; })) { indFlash('走进水里才能喝'); return true; } }
                return r;
            };
        })();

        // ══ 荒野 W5d：炉子（石炉、小熔炉、大窑）放在任何平地。没有它荒野里炼不了铜铁，后面全断 ══
        function wlPlaceCook(k) {
            let ty = IND_ITEMS[k].cook, D = IND_COOK[ty], r = D.r, f = indFace(), x = ind.p.x + f.x * (r + 1.2), z = ind.p.z + f.z * (r + 1.2), ok = true, near = '';
            if (indHeight(ind.map, x, z) < IND_WATER_Y + 0.3) { indFlash('水里放不了'); return false; }
            ind.base.houses.forEach(function (h) { indHouseRects(h).forEach(function (rc) { if (indRectDist(x, z, rc) < r + 0.1) ok = false; }); });
            ind.base.chests.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < r + 1.4) ok = false; });
            ind.wl.beds.forEach(function (b) { if (Math.hypot(x - b.x, z - b.z) < r + 1.8) ok = false; });
            ind.base.cookers.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < r + IND_COOK[c.ty].r + 0.4) { ok = false; near = '离别的炉子太近了，挪开 3 米'; } });
            if (!ok) { indFlash(near || '这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            ind.base.cookers.push(Object.assign({ id: ++ind.base.cseq, ty: ty, x: x, z: z }, ckNewState()));
            ind.furnDirty = true; indSave(); indFlash('放好了' + D.name + '：左键打开，加燃料调火候');
            return true;
        }

        // ══ 荒野 W5e：设备（发电机、电池、电解槽、分馏塔、发射台……）放在任何平地，电线管道照接，通电照算 ══
        function wlPlaceDev(k) {
            let B = ind.base, ty = IND_ITEMS[k].dev;
            if (B.devs.length >= IND_DEV_CAP) { indFlash('设备太多了'); return false; }
            if (ty === 'anchor') { indFlash('锚只能放在出门的地图上'); return false; }
            if (!rcPlaceOk(ty)) return false;
            let f = indFace(), x = ind.p.x + f.x * 1.6, z = ind.p.z + f.z * 1.6, size = IND_DEVS[ty].size, r = Math.max(0.8, size[0] / 2 + 0.3), ok = true, why = '';
            if (indHeight(ind.map, x, z) < IND_WATER_Y + 0.3) { indFlash('水里放不了'); return false; }
            B.houses.forEach(function (h) { indHouseRects(h).forEach(function (rc) { if (indRectDist(x, z, rc) < r + 0.1) ok = false; }); });
            B.chests.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < r + 1.0) ok = false; });
            ind.wl.beds.forEach(function (b) { if (Math.hypot(x - b.x, z - b.z) < r + 1.4) ok = false; });
            B.cookers.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < r + IND_COOK[c.ty].r + 0.2) ok = false; });
            B.devs.forEach(function (d) { if (Math.hypot(x - d.x, z - d.z) < r + IND_DEVS[d.ty].size[0] / 2 + 0.2) { ok = false; why = '离别的设备太近了'; } });
            if (ty === 'pad') {
                if (B.devs.some(function (d) { return d.ty === 'pad'; })) { indFlash('已经有一个发射台了'); return false; }
                if (B.devs.some(function (d) { return Math.hypot(d.x - x, d.z - z) < RK5.clear; }) || B.cookers.some(function (c) { return Math.hypot(c.x - x, c.z - z) < RK5.clear; })) { indFlash('发射台周围 8 米内不能有别的东西'); return false; }
            }
            if (!ok) { indFlash(why || '这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            let nd = { id: ++B.dseq, ty: ty, x: x, z: z, bats: 0, u: 0, on: true, ft: 20, st: {} };
            if (nd.ty === 'fan' && typeof fnPlaced === 'function') fnPlaced(nd, f);
            if (nd.ty === 'gen') { nd.self = true; nd.fi = {}; nd.fu = 0; nd.lit = false; nd.wt = 0; nd.wm = 'wood'; }
            B.devs.push(nd); ind.devDirty = true; indSave(); indFlash('放好了' + IND_DEVS[ty].name);
            return true;
        }

        // ══ 荒野 W7：火箭缩小版。发动机、燃料罐、舱体、整流罩、发射台的用量减半（向上取整），Δv 门槛和推重比不变，发射和结算沿用 ══
        (function () {
            let ks = ['eng_kero', 'eng_kero_s', 'eng_vac', 'eng_h2', 'tank_fuel', 'capsule', 'fairing', 'dev_pad'], L = IND_CRAFT.length;
            for (let i = 0; i < L; i++) {
                let r = IND_CRAFT[i]; if (ks.indexOf(r.out) < 0 || !r.hard || r.wild || r.fix) continue;
                let half = {}; Object.keys(r.in).forEach(function (k) { half[k] = Math.max(1, Math.ceil(r.in[k] / 2)); });
                r.noWild = true;
                let w = { out: r.out, in: half, hard: true, wild: true }; if (r.need) w.need = r.need; if (r.n) w.n = r.n;
                IND_CRAFT.push(w);
            }
        })();

        // ══ 基地点（作者 11-29）：荒野、月球没有撤离点，HUD 改写到基地的距离。基地点是玩家自己在暂停菜单里标的当前位置，跟重生点无关 ══
        function indBaseKey() { return ind && ind.wildMode ? 'wild' : indOnMoon() ? 'moon' : null; }
        function indBaseGet() { let k = indBaseKey(); return k && ind.base.hpt && ind.base.hpt[k] || null; }
        function indBaseSet(clear) {
            let k = indBaseKey(); if (!k) return false;
            ind.base.hpt = ind.base.hpt || {};
            if (clear) { delete ind.base.hpt[k]; indFlash('清掉了基地点'); }
            else { ind.base.hpt[k] = { x: Math.round(ind.p.x * 10) / 10, z: Math.round(ind.p.z * 10) / 10 }; indFlash('这里是基地了'); }
            indSave(); return true;
        }
        function indBaseTxt() { let q = indBaseGet(); return q ? '　基地 ' + Math.round(Math.hypot(ind.p.x - q.x, ind.p.z - q.z)) + ' 米' : '　没有基地'; }
