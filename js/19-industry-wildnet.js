        // ══ 荒野多人 W9a、W9b（作者 12-17：以房主为准，房主算世界）══
        // W9a 进房间：房主在选存档里点"荒野联机"，房间里的人收到 WL_GO，点进去就用同一个种子进荒野；联机的荒野存在 wn_ 键，不碰自己单人的 w_。
        // W9b 位置：每 0.2 秒发一次位置朝向，别人用小猫模型画出来，头上写名字。
        // 后面还有 W9c 改动同步、W9d 动态东西和换房主、W10 平衡，见 docs/wilderness.md 第五条。消息一律 WL_ 开头，走现有联机通道。
        const WLN = { on: false, seed: null, host: false, peers: {}, t: 0, goT: 0, asked: {}, sprites: {}, mt: 0, sent: { n: {}, g: {}, a: {}, h: {} }, hello: false };
        function wnRoomOn() { try { return peerConns.some(function (c) { return c && c.open; }) || (peerIsHost && netCount() > 1); } catch (e) { return false; } }
        (function () {
            let k0 = wlKey;
            wlKey = function () { return WLN.on ? 'wn_' + (gState.id || 'guest') : k0(); };
            let e0 = wlEnter;
            wlEnter = function () {
                if (WLN.on && typeof WLN.seed === 'number') {
                    if (!ind || ind.over || ind.loading) return;
                    let m = document.getElementById('sys-modal'); if (m) m.classList.add('hidden');
                    indWildGo(WLN.seed); return;
                }
                return e0.apply(this, arguments);
            };
            // 选存档：在房间里的房主多一个"荒野联机"
            let p0 = indSlotPick;
            indSlotPick = function () {
                if (ind) return;
                if (!(peerIsHost && wnRoomOn())) return p0.apply(this, arguments);
                indSlotInfo(function (I) {
                    let c = indSlotDesc(I.pc_ || (I.p_ && I.p_.rule === 'casual' ? I.p_ : null)), h = indSlotDesc(I.ph_ || (I.p_ && I.p_.rule === 'hard' ? I.p_ : null)), w = I.w_ ? '有存档' : '新世界';
                    showSysModal('猫盾工业：选存档', '悠闲：' + c + '。　　硬核：' + h + '。　　荒野：' + w + '。　　荒野联机：房间里的人一起进同一个荒野。', [
                        { label: '悠闲', color: '#43a047', onClick: function () { indSlotStart('casual'); } },
                        { label: '硬核', color: '#d84315', onClick: function () { indSlotStart('hard'); } },
                        { label: '荒野', color: '#37474f', onClick: function () { indSlotStart('wild'); } },
                        { label: '荒野联机', color: '#1565c0', onClick: function () { wnHostStart(); } }
                    ]);
                });
            };
            let x0 = indExit;
            indExit = function () { let r = x0.apply(this, arguments); wnLeave(); return r; };
            let c0 = indClearWorld;
            indClearWorld = function () { wnClearBodies(); return c0.apply(this, arguments); };
            let t0 = indTick;
            indTick = function (dt) { let r = t0.apply(this, arguments); if (WLN.on && ind && ind.wildMode && !ind.over) { try { wnTick(dt); } catch (e) { } } return r; };
        })();
        function wnSend(m) { m.target = '*'; m.sender = gState.id; try { bc.postMessage(m); } catch (e) { } }
        function wnHostStart() {
            WLN.on = true; WLN.seed = null; WLN.host = true; WLN.hostId = gState.id; WLN.asked = {};
            indSlotStart('wild');
            let t = setInterval(function () { if (!ind) { clearInterval(t); return; } if (ind.wildMode && ind.wl) { clearInterval(t); WLN.seed = ind.wl.seed; wnGo(); } }, 150);
        }
        function wnGo() { wnSend({ type: 'WL_GO', seed: WLN.seed, gen: ind.wl ? ind.wl.gen : 1, host: gState.id }); WLN.goT = 0; }
        function wnLeave() {
            if (WLN.on) wnSend({ type: 'WL_BYE' });
            WLN.on = false; WLN.seed = null; WLN.host = false; WLN.hostId = null; WLN.peers = {}; WLN.s2 = null; WLN.sent = { n: {}, g: {}, a: {}, h: {} }; WLN.hello = false; wnClearBodies();
        }
        function wnClearBodies() {
            Object.keys(WLN.peers).forEach(function (k) { let p = WLN.peers[k]; if (p.body && p.body.parent) p.body.parent.remove(p.body); p.body = null; });
            Object.keys(WLN.sprites).forEach(function (k) { let s = WLN.sprites[k]; if (s && s.parent) s.parent.remove(s); }); WLN.sprites = {};
        }
        function wnNameSprite(name) {
            let cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; let g = cv.getContext('2d');
            g.font = 'bold 34px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#111'; g.strokeText(name, 128, 34); g.fillStyle = '#fff'; g.fillText(name, 128, 34);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(1.8, .45, 1); return sp;
        }
        function wnTick(dt) {
            WLN.t += dt;
            if (WLN.t >= 0.2) { WLN.t = 0; wnSend({ type: 'WL_POS', x: Math.round(ind.p.x * 100) / 100, z: Math.round(ind.p.z * 100) / 100, ry: Math.round((ind.me ? ind.me.rotation.y : 0) * 100) / 100 }); }
            if (WLN.host) { WLN.goT += dt; if (WLN.goT >= 8 && typeof WLN.seed === 'number') wnGo(); }   // 晚来的人也能收到
            wnModTick(dt); wn2Tick(dt);
            let now = performance.now();
            Object.keys(WLN.peers).forEach(function (id) {
                let p = WLN.peers[id];
                if (now - p.last > 6000) { if (p.body && p.body.parent) p.body.parent.remove(p.body); if (WLN.sprites[id] && WLN.sprites[id].parent) WLN.sprites[id].parent.remove(WLN.sprites[id]); delete WLN.sprites[id]; delete WLN.peers[id]; return; }
                if (!p.body) {
                    try { p.body = raceMakeBody(0x66bb6a, 0, true, peerAccOf(id), peerFaceOf(id)); } catch (e) { p.body = raceMakeBody(0x66bb6a, 0, true); }
                    p.body.scale.setScalar(0.2); scene.add(p.body); p.px = p.x; p.pz = p.z;
                    let sp = wnNameSprite(id); scene.add(sp); WLN.sprites[id] = sp;
                }
                p.px += (p.x - p.px) * Math.min(1, dt * 8); p.pz += (p.z - p.pz) * Math.min(1, dt * 8);
                let y = indHeight(ind.map, p.px, p.pz);
                p.body.position.set(p.px, y, p.pz); p.body.rotation.y = p.ry || 0;
                if (WLN.sprites[id]) WLN.sprites[id].position.set(p.px, y + 2.4, p.pz);
            });
        }
        (function () {
            let b0 = bc.onmessage;
            bc.onmessage = function (ev) {
                let m = ev && ev.data;
                if (m && typeof m.type === 'string' && m.type.indexOf('WL_') === 0) { try { wnOn(m); } catch (e) { } return; }
                return b0.apply(this, arguments);
            };
        })();
        function wnOn(m) {
            if (m.sender === gState.id) return;
            if (wn2On(m)) return;
            if (m.type === 'WL_GO') {
                let seed = +m.seed; if (!isFinite(seed)) return;
                if (ind) return;   // 已经在别的局里
                if (WLN.asked[seed]) return; WLN.asked[seed] = 1;
                showSysModal('荒野联机', sanitizeId(m.host || m.sender || '房主') + ' 开了一个荒野，一起进吗？进去是空手，种子和房主一样。', [
                    { label: '进去', color: '#1565c0', onClick: function () { if (ind) return; WLN.on = true; WLN.seed = seed; WLN.host = false; WLN.hostId = m.sender; WLN.hostSeen = performance.now(); indSlotStart('wild'); } },
                    { label: '不去', color: '#777' }
                ]);
            } else if (m.type === 'WL_POS') {
                if (!WLN.on || !ind || !ind.wildMode) return;
                let p = WLN.peers[m.sender] || (WLN.peers[m.sender] = { x: 0, z: 0, px: 0, pz: 0, ry: 0, last: 0, body: null });
                p.x = +m.x || 0; p.z = +m.z || 0; p.ry = +m.ry || 0; p.last = performance.now();
            } else if (m.type === 'WL_MOD') {
                if (WLN.on && ind && ind.wildMode && ind.wl) wnApply(m);
            } else if (m.type === 'WL_HELLO') {
                if (WLN.on && WLN.host && ind && ind.wildMode && ind.wl) wnSnap();
            } else if (m.type === 'WL_BYE') {
                let p = WLN.peers[m.sender]; if (p) { if (p.body && p.body.parent) p.body.parent.remove(p.body); if (WLN.sprites[m.sender] && WLN.sprites[m.sender].parent) WLN.sprites[m.sender].parent.remove(WLN.sprites[m.sender]); delete WLN.sprites[m.sender]; delete WLN.peers[m.sender]; }
            }
        }

        // ══ W9c 改动同步：挖、砍、捡、杀、盖房子 ══
        // 不挂在每个动作上：每秒把已经加载的块的改动记一遍（wlFlush*），跟上次发过的比，只发新的；别人收到合进自己的改动表，块已经画出来的就当场改。
        // 冲突：两个人挖同一棵树，剩得少的算数。丢在地上的东西、箱子、灶台设备放下的位置，后面 W9c 第二批再同步。
        function wnHKey(h) { return h.ty + '|' + h.x + '|' + h.z + '|' + h.side; }
        function wnCollect(full) {
            let W = ind.wl, S = WLN.sent, out = { n: [], g: [], a: [], h: [] };
            wlFlushNodes(); wlFlushGround(); wlFlushAnimals();
            Object.keys(W.nmods).forEach(function (k) { let m = W.nmods[k]; Object.keys(m).forEach(function (id) { let sk = k + ':' + id; if (full || S.n[sk] !== m[id]) { out.n.push([k, +id, m[id]]); S.n[sk] = m[id]; } }); });
            Object.keys(W.gmods).forEach(function (k) { W.gmods[k].forEach(function (id) { let sk = k + ':' + id; if (full || !S.g[sk]) { out.g.push([k, id]); if (!S.g[sk] && WLN.host) { let gk = wn2GroundKind(k, id); if (gk) wn2Claim('g|' + sk, gState.id, gk); } S.g[sk] = 1; } }); });
            Object.keys(W.amods).forEach(function (k) { W.amods[k].forEach(function (id) { let sk = k + ':' + id; if (full || !S.a[sk]) { out.a.push([k, id]); S.a[sk] = 1; } }); });
            (ind.base.houses || []).forEach(function (h) { let sk = wnHKey(h); if (full || !S.h[sk]) { out.h.push({ ty: h.ty, x: h.x, z: h.z, side: h.side }); S.h[sk] = 1; } });
            return out;
        }
        function wnSendMods(o) {
            let CAP = 150;
            while (o.n.length || o.g.length || o.a.length || o.h.length) wnSend({ type: 'WL_MOD', n: o.n.splice(0, CAP), g: o.g.splice(0, CAP), a: o.a.splice(0, CAP), h: o.h.splice(0, 20) });
        }
        function wnModTick(dt) {
            if (!WLN.hello && !WLN.host) { WLN.hello = true; wnSend({ type: 'WL_HELLO' }); }
            WLN.mt += dt; if (WLN.mt < 1) return; WLN.mt = 0;
            let o = wnCollect(false); if (o.n.length || o.g.length || o.a.length || o.h.length) wnSendMods(o);
        }
        function wnSnap() { wnSendMods(wnCollect(true)); wn2Snap(); }
        function wnApply(m) {
            let W = ind.wl, S = WLN.sent, num = function (v) { return typeof v === 'number' && isFinite(v); };
            (Array.isArray(m.n) ? m.n : []).forEach(function (e) {
                let k = String(e[0]), id = +e[1], v = +e[2]; if (!/^-?\d+,-?\d+$/.test(k) || !isFinite(id) || !isFinite(v)) return;
                let mods = W.nmods[k] || (W.nmods[k] = {}), cur = mods[id]; if (cur !== undefined) v = Math.min(cur, v);
                mods[id] = v; S.n[k + ':' + id] = v;
                let L = W.cn[k]; if (!L) return;
                for (let i = 0; i < L.length; i++) { let o = L[i]; if (o.id !== id) continue; if (v <= 0) { if (!o.dead) { o.dead = true; o.n = 0; ind.nodes = ind.nodes.filter(function (x) { return x !== o; }); if (o.tree) ind.stumps.push({ x: o.x, z: o.z, y: o.y }); } } else o.n = Math.min(o.n, v); ind.nodeDirty = true; break; }
            });
            (Array.isArray(m.g) ? m.g : []).forEach(function (e) {
                let k = String(e[0]), id = +e[1]; if (!/^-?\d+,-?\d+$/.test(k) || !isFinite(id)) return;
                let a = W.gmods[k] || (W.gmods[k] = []), here = wn2GroundHere(k, id); if (a.indexOf(id) < 0) a.push(id); if (here) S.g[k + ':' + id] = 1;   // 我这边已经捡走了：留着不标，下一秒我自己报，让房主判
                let L = W.cg[k]; if (!L) return;
                for (let i = 0; i < L.length; i++) if (L[i].id === id) { let j = ind.tripGround.indexOf(L[i]); if (j >= 0) ind.tripGround.splice(j, 1); ind.itemDirty = true; break; }
            });
            (Array.isArray(m.a) ? m.a : []).forEach(function (e) {
                let k = String(e[0]), id = +e[1]; if (!/^-?\d+,-?\d+$/.test(k) || !isFinite(id)) return;
                let a = W.amods[k] || (W.amods[k] = []); if (a.indexOf(id) < 0) a.push(id); S.a[k + ':' + id] = 1;
                let L = W.ca[k]; if (!L) return;
                for (let i = 0; i < L.length; i++) if (L[i].id === id && !L[i].follow) { let j = ind.wild.indexOf(L[i]); if (j >= 0) ind.wild.splice(j, 1); break; }
            });
            (Array.isArray(m.h) ? m.h : []).forEach(function (e) {
                if (!e || !IND_HOUSE[e.ty] || !num(+e.x) || !num(+e.z)) return;
                let h = { id: 0, ty: e.ty, x: +e.x, z: +e.z, side: (e.side | 0) & 3, open: false }, sk = wnHKey(h);
                S.h[sk] = 1; if (ind.base.houses.some(function (x) { return wnHKey(x) === sk; })) return;
                h.id = ++ind.base.cid; ind.base.houses.push(h); wlPad(h); ind.furnDirty = true;
            });
        }

        // ══ W9d 房主换人、动物跟房主；W10 共用箱子、床、炉子、设备、地上的东西 ══
        // 房主：开房的人。房主 7 秒没消息（或发了离开），剩下的人里 id 排最前的接着当房主，新房主开始发 WL_GO、回新人的 HELLO、发动物位置。两个人同时认为自己是房主，id 小的算。
        // 动物：房主每 0.5 秒把离人 70 米内的野生动物位置发出来，别人照着走；打死走 W9c 的改动表。怪各人身边各刷各的，不同步。
        // 箱子里的东西不是整份覆盖，是各自把"跟上次比多了几个少了几个"发出来，收到的加上去，所以两个人同时放同时拿不会互相盖掉，房主走了也不受影响。
        function wn2S() { return WLN.s2 || (WLN.s2 = { f: {}, c: {}, d: {}, g_: {}, seq: 0, t: 0, at: 0 }); }
        function wn2Key(t, x, z, ty) { return t + '|' + (ty || '') + '|' + Math.round(x * 10) + '|' + Math.round(z * 10); }
        function wn2Num(v) { return typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e6; }
        function wn2Elect(lost) {
            let now = performance.now(), ids = [gState.id];
            Object.keys(WLN.peers).forEach(function (id) { if (id !== lost) ids.push(id); });
            ids.sort(); let w = ids[0];
            WLN.hostId = w; WLN.hostSeen = now;
            if (w === gState.id && !WLN.host) { WLN.host = true; wnSend({ type: 'WL_HOST', host: w }); try { indFlash('房主走了，现在你是房主'); } catch (e) { } if (typeof WLN.seed === 'number') wnGo(); }
        }
        function wn2Tick(dt) {
            let S = wn2S(), now = performance.now();
            if (!WLN.host && WLN.hostId && now - (WLN.hostSeen || now) > 7000) wn2Elect(WLN.hostId);
            if (WLN.host) { S.at += dt; if (S.at >= 0.5) { S.at = 0; wn2SendAnimals(); } }
            else wn2FollowAnimals(dt);
            S.t += dt; if (S.t >= 1) { S.t = 0; wn2Sync(false); }
        }
        function wn2SendAnimals() {
            let out = [], W = ind.wl; if (!W) return;
            let pts = [{ x: ind.p.x, z: ind.p.z }]; Object.keys(WLN.peers).forEach(function (id) { pts.push(WLN.peers[id]); });
            (ind.wild || []).forEach(function (a) {
                if (a.follow || !a.wk || out.length >= 60) return;
                if (!pts.some(function (q) { return Math.hypot(q.x - a.x, q.z - a.z) < 70; })) return;
                out.push([a.wk, a.id, Math.round(a.x * 10) / 10, Math.round(a.z * 10) / 10, Math.round((a.ry || 0) * 100) / 100, a.hp]);
            });
            if (out.length) wnSend({ type: 'WL_ANI', a: out });
        }
        function wn2GetAnimal(k, id) { let L = ind.wl && ind.wl.ca[k]; if (!L) return null; for (let i = 0; i < L.length; i++) if (L[i].id === id && !L[i].follow) return L[i]; return null; }
        function wn2ApplyAnimals(m) {
            let now = performance.now();
            (Array.isArray(m.a) ? m.a : []).forEach(function (e) {
                if (!Array.isArray(e) || !/^-?\d+,-?\d+$/.test(String(e[0])) || !wn2Num(+e[2]) || !wn2Num(+e[3])) return;
                let a = wn2GetAnimal(String(e[0]), +e[1]); if (!a) return;
                a.nx = +e[2]; a.nz = +e[3]; a.nry = +e[4] || 0; a.nt = now;
                if (wn2Num(+e[5]) && +e[5] < a.hp) a.hp = +e[5];
            });
        }
        function wn2FollowAnimals(dt) {
            let now = performance.now(), k = Math.min(1, dt * 6);
            (ind.wild || []).forEach(function (a) {
                if (a.follow || !a.nt || now - a.nt > 2500) return;
                if (Math.hypot(a.nx - a.x, a.nz - a.z) > 12) { a.x = a.nx; a.z = a.nz; } else { a.x += (a.nx - a.x) * k; a.z += (a.nz - a.z) * k; }
                a.ry = a.nry;
            });
        }
        // 家具（箱子、床、炉子、设备）和地上的东西
        function wn2FurAll() {
            let B = ind.base, out = {};
            (B.chests || []).forEach(function (c) { out[wn2Key('c', c.x, c.z)] = { t: 'c', x: c.x, z: c.z, big: !!c.big, lead: !!c.lead, cold: !!c.cold, o: c }; });
            (ind.wl.beds || []).forEach(function (b) { out[wn2Key('b', b.x, b.z)] = { t: 'b', x: b.x, z: b.z, o: b }; });
            (B.cookers || []).forEach(function (c) { out[wn2Key('k', c.x, c.z, c.ty)] = { t: 'k', ty: c.ty, x: c.x, z: c.z, o: c }; });
            (B.devs || []).forEach(function (d) { out[wn2Key('d', d.x, d.z, d.ty)] = { t: 'd', ty: d.ty, x: d.x, z: d.z, o: d }; });
            return out;
        }
        function wn2FurList(full) {
            let S = wn2S(), out = [], all = wn2FurAll();
            Object.keys(all).forEach(function (key) {
                if (!full && S.f[key]) return; S.f[key] = 1;
                let e = all[key], o = { t: e.t, x: e.x, z: e.z }; if (e.ty) o.ty = e.ty;
                if (e.t === 'c') { o.big = e.big; o.lead = e.lead; o.cold = e.cold; o.items = full ? wn2Items(e.o.items) : {}; }
                out.push(o);
            });
            return out;
        }
        // 拆掉的：以前发过或收到过、现在没有了
        function wn2FurGone() {
            let S = wn2S(), all = wn2FurAll(), rm = [];
            Object.keys(S.f).forEach(function (key) { if (!all[key]) { let q = key.split('|'); rm.push({ t: q[0], ty: q[1] || undefined, x: +q[2] / 10, z: +q[3] / 10 }); delete S.f[key]; delete S.c[key]; } });
            return rm;
        }
        function wn2Items(it) { let o = {}; Object.keys(it || {}).forEach(function (k) { if (k.indexOf('inst:') !== 0 && IND_ITEMS[k] && it[k] > 0) o[k] = it[k]; }); return o; }
        function wn2ChestAt(x, z) { let L = ind.base.chests || []; for (let i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].z - z) < 0.3) return L[i]; return null; }
        // 抢东西：同一个东西两个人几乎同时捡，以房主先收到的为准，另一个人拿到的那一份收回去
        function wn2Claim(key, who, k) {
            let S = wn2S(), T = S.taken || (S.taken = {});
            if (!T[key]) { if (Object.keys(T).length > 3000) S.taken = T = {}; T[key] = who; return true; }
            if (T[key] === who) return true;
            if (who === gState.id) wn2Revoke(k);
            else wnSend({ type: 'WL_REVOKE', to: who, k: k });
            return false;
        }
        function wn2Revoke(k) { if (IND_ITEMS[k] && (ind.bag[k] || 0) >= 1) { try { indBagDel(k, 1); indFlash('被别人先捡走了'); } catch (e) { } } }
        function wn2GroundHere(key, id) { let L = ind.wl && ind.wl.cg[key]; if (!L) return true; for (let i = 0; i < L.length; i++) if (L[i].id === id) return ind.tripGround.indexOf(L[i]) >= 0; return true; }
        function wn2GroundKind(key, id) { let q = key.split(','); try { let L = wlGroundOf(+q[0], +q[1]); for (let i = 0; i < L.length; i++) if (L[i].id === id) return L[i].k; } catch (e) { } return null; }
        function wn2Sync(full) {
            let S = wn2S(), B = ind.base;
            let fur = wn2FurList(full); if (fur.length) wnSend({ type: 'WL_FUR', f: fur.slice(0, 40) });
            let gone = wn2FurGone(); if (gone.length) wnSend({ type: 'WL_FUR', f: [], rm: gone.slice(0, 40) });
            // 箱子：跟上次比的差
            (B.chests || []).forEach(function (c) {
                let key = wn2Key('c', c.x, c.z), snap = S.c[key] || (S.c[key] = {}), cur = wn2Items(c.items), d = {}, any = false;
                Object.keys(cur).concat(Object.keys(snap)).forEach(function (k) { let v = (cur[k] || 0) - (snap[k] || 0); if (v && d[k] === undefined) { d[k] = v; any = true; } });
                if (any) { S.c[key] = cur; wnSend({ type: 'WL_CHEST', x: c.x, z: c.z, d: d }); } else S.c[key] = cur;
            });
            // 丢在地上的：没有 wk、没有 id 的是玩家丢的或死了散落的
            let add = [], rm = [], now = {};
            (ind.tripGround || []).forEach(function (o) {
                if (o.wk || o.id !== undefined || !IND_ITEMS[o.k]) return;
                if (!o.nu) o.nu = gState.id + ':' + (++S.seq);
                now[o.nu] = 1; (S.k || (S.k = {}))[o.nu] = o.k; if (!S.d[o.nu]) { S.d[o.nu] = 1; if (add.length < 60) add.push({ u: o.nu, k: o.k, x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100 }); else delete S.d[o.nu]; }
            });
            Object.keys(S.d).forEach(function (u) { if (!now[u]) { rm.push(u); delete S.d[u]; if (WLN.host) wn2Claim('d|' + u, gState.id, S.k && S.k[u]); } });
            if (add.length || rm.length) wnSend({ type: 'WL_DROP', a: add, r: rm.slice(0, 100) });
        }
        function wn2Snap() {
            let S = wn2S(); S.f = {}; wn2Sync(true);
            let all = [];
            (ind.tripGround || []).forEach(function (o) { if (!o.wk && o.id === undefined && o.nu && IND_ITEMS[o.k] && all.length < 80) all.push({ u: o.nu, k: o.k, x: o.x, z: o.z }); });
            if (all.length) wnSend({ type: 'WL_DROP', a: all, r: [] });
        }
        function wn2ApplyFur(m) {
            let S = wn2S(), B = ind.base;
            (Array.isArray(m.f) ? m.f : []).forEach(function (e) {
                if (!e || !wn2Num(+e.x) || !wn2Num(+e.z)) return;
                let x = +e.x, z = +e.z, key;
                if (e.t === 'c') {
                    key = wn2Key('c', x, z); if (wn2ChestAt(x, z)) { S.f[key] = 1; return; }
                    if ((B.chests || []).length >= 60) return; S.f[key] = 1;
                    let it = {}; if (e.items && typeof e.items === 'object') Object.keys(e.items).forEach(function (k) { let v = +e.items[k]; if (IND_ITEMS[k] && k.indexOf('inst:') !== 0 && wn2Num(v) && v > 0) it[k] = Math.floor(v); });
                    B.chests.push({ id: ++B.cid, x: x, z: z, big: !!e.big, lead: !!e.lead, cold: !!e.cold, iceT: 0, items: it }); S.c[key] = wn2Items(it); ind.furnDirty = true;
                } else if (e.t === 'b') {
                    key = wn2Key('b', x, z); S.f[key] = 1; if (ind.wl.beds.some(function (b) { return Math.hypot(b.x - x, b.z - z) < 0.3; })) return;
                    let b = { id: ++B.cid, x: x, z: z }; ind.wl.beds.push(b); wlBedDraw(b);
                } else if (e.t === 'k' && IND_COOK[e.ty]) {
                    key = wn2Key('k', x, z, e.ty); S.f[key] = 1; if (B.cookers.some(function (c) { return Math.hypot(c.x - x, c.z - z) < 0.3; })) return;
                    B.cookers.push(Object.assign({ id: ++B.cseq, ty: e.ty, x: x, z: z }, ckNewState())); ind.furnDirty = true;
                } else if (e.t === 'd' && IND_DEVS[e.ty] && e.ty !== 'anchor') {
                    key = wn2Key('d', x, z, e.ty); if (B.devs.some(function (d) { return Math.hypot(d.x - x, d.z - z) < 0.3; })) { S.f[key] = 1; return; } if (B.devs.length >= IND_DEV_CAP) return; S.f[key] = 1;
                    let nd = { id: ++B.dseq, ty: e.ty, x: x, z: z, bats: 0, u: 0, on: true, ft: 20, st: {} };
                    if (nd.ty === 'gen') { nd.self = true; nd.fi = {}; nd.fu = 0; nd.lit = false; nd.wt = 0; nd.wm = 'wood'; }
                    B.devs.push(nd); ind.devDirty = true;
                }
            });
        }
        function wn2ApplyFurRm(m) {
            let S = wn2S(), B = ind.base;
            (Array.isArray(m.rm) ? m.rm : []).forEach(function (e) {
                if (!e || !wn2Num(+e.x) || !wn2Num(+e.z)) return;
                let x = +e.x, z = +e.z, key = wn2Key(e.t, x, z, e.ty || ''), near = function (o) { return Math.hypot(o.x - x, o.z - z) < 0.3; };
                delete S.f[key]; delete S.c[key];
                if (e.t === 'c') { let i = B.chests.findIndex(near); if (i >= 0) { B.chests.splice(i, 1); ind.furnDirty = true; } }
                else if (e.t === 'b') { let i = ind.wl.beds.findIndex(near); if (i >= 0) { let b = ind.wl.beds[i]; (b.m || []).forEach(function (q) { if (q && q.parent) q.parent.remove(q); }); ind.wl.beds.splice(i, 1); } }
                else if (e.t === 'k') { let i = B.cookers.findIndex(near); if (i >= 0) { B.cookers.splice(i, 1); ind.furnDirty = true; ind.fireDirty = true; } }
                else if (e.t === 'd') { let i = B.devs.findIndex(near); if (i >= 0) { B.devs.splice(i, 1); ind.devDirty = true; } }
            });
        }
        function wn2ApplyChest(m) {
            if (!wn2Num(+m.x) || !wn2Num(+m.z) || !m.d || typeof m.d !== 'object') return;
            let c = wn2ChestAt(+m.x, +m.z); if (!c) return;
            let S = wn2S(), key = wn2Key('c', c.x, c.z), snap = S.c[key] || (S.c[key] = {});
            Object.keys(m.d).forEach(function (k) {
                let v = +m.d[k]; if (!IND_ITEMS[k] || k.indexOf('inst:') === 0 || !wn2Num(v)) return;
                let n = Math.max(0, Math.floor((c.items[k] || 0) + v)); if (n > 0) c.items[k] = n; else delete c.items[k];
                snap[k] = c.items[k] || 0; if (!snap[k]) delete snap[k];
            });
        }
        function wn2ApplyDrop(m) {
            let S = wn2S(); ind.tripGround = ind.tripGround || [];
            (Array.isArray(m.a) ? m.a : []).forEach(function (e) {
                if (!e || typeof e.u !== 'string' || e.u.length > 40 || !IND_ITEMS[e.k] || !wn2Num(+e.x) || !wn2Num(+e.z)) return;
                if (S.d[e.u] || ind.tripGround.length >= IND_ITEM_CAP) return;
                S.d[e.u] = 1; (S.k || (S.k = {}))[e.u] = e.k; ind.tripGround.push({ k: e.k, x: +e.x, z: +e.z, nu: e.u }); ind.itemDirty = true;
            });
            (Array.isArray(m.r) ? m.r : []).forEach(function (u) {
                if (typeof u !== 'string') return;
                let found = -1; for (let i = 0; i < ind.tripGround.length; i++) if (ind.tripGround[i].nu === u) { found = i; break; }
                if (found >= 0) { ind.tripGround.splice(found, 1); ind.itemDirty = true; delete S.d[u]; if (WLN.host && m.sender) wn2Claim('d|' + u, m.sender, S.k && S.k[u]); }
                else if (WLN.host && m.sender) {   // 房主：我这边已经捡走了（下一秒我自己会报）就先记我；已经记给别人的，后到的这个收回
                    if (S.d[u]) wn2Claim('d|' + u, gState.id, S.k && S.k[u]);
                    wn2Claim('d|' + u, m.sender, S.k && S.k[u]);
                }
            });
        }
        function wn2On(m) {
            let now = performance.now();
            if (m.type === 'WL_GO' || m.type === 'WL_HOST') { if (WLN.on && !WLN.host) { WLN.hostId = m.sender; WLN.hostSeen = now; } if (m.type === 'WL_HOST' && WLN.host && m.sender < gState.id) { WLN.host = false; WLN.hostId = m.sender; WLN.hostSeen = now; } return m.type === 'WL_HOST'; }
            if (m.type === 'WL_POS') { if (m.sender === WLN.hostId) WLN.hostSeen = now; return false; }
            if (m.type === 'WL_REVOKE') { if (m.to === gState.id && typeof m.k === 'string') wn2Revoke(m.k); return true; }
            if (m.type === 'WL_MOD' && WLN.host && WLN.on && ind && ind.wl && Array.isArray(m.g)) m.g.forEach(function (e) { if (Array.isArray(e) && /^-?\d+,-?\d+$/.test(String(e[0]))) { let k = wn2GroundKind(String(e[0]), +e[1]), key = 'g|' + e[0] + ':' + e[1]; if (!k) return; if (!wn2GroundHere(String(e[0]), +e[1]) && !wn2S().g_[key]) { (wn2S().g_)[key] = 1; wn2Claim(key, gState.id, k); } wn2Claim(key, m.sender, k); } });
            if (m.type === 'WL_BYE') { if (WLN.on && !WLN.host && m.sender === WLN.hostId) { let p = WLN.peers[m.sender]; if (p) { if (p.body && p.body.parent) p.body.parent.remove(p.body); delete WLN.peers[m.sender]; } wn2Elect(m.sender); } return false; }
            if (!WLN.on || !ind || !ind.wildMode || !ind.wl) return m.type === 'WL_ANI' || m.type === 'WL_FUR' || m.type === 'WL_CHEST' || m.type === 'WL_DROP';
            if (m.type === 'WL_ANI') { if (!WLN.host) wn2ApplyAnimals(m); return true; }
            if (m.type === 'WL_FUR') { wn2ApplyFur(m); wn2ApplyFurRm(m); return true; }
            if (m.type === 'WL_CHEST') { wn2ApplyChest(m); return true; }
            if (m.type === 'WL_DROP') { wn2ApplyDrop(m); return true; }
            return false;
        }
