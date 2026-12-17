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
            WLN.on = true; WLN.seed = null; WLN.host = true; WLN.asked = {};
            indSlotStart('wild');
            let t = setInterval(function () { if (!ind) { clearInterval(t); return; } if (ind.wildMode && ind.wl) { clearInterval(t); WLN.seed = ind.wl.seed; wnGo(); } }, 150);
        }
        function wnGo() { wnSend({ type: 'WL_GO', seed: WLN.seed, gen: ind.wl ? ind.wl.gen : 1, host: gState.id }); WLN.goT = 0; }
        function wnLeave() {
            if (WLN.on) wnSend({ type: 'WL_BYE' });
            WLN.on = false; WLN.seed = null; WLN.host = false; WLN.peers = {}; WLN.sent = { n: {}, g: {}, a: {}, h: {} }; WLN.hello = false; wnClearBodies();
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
            wnModTick(dt);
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
            if (m.type === 'WL_GO') {
                let seed = +m.seed; if (!isFinite(seed)) return;
                if (ind) return;   // 已经在别的局里
                if (WLN.asked[seed]) return; WLN.asked[seed] = 1;
                showSysModal('荒野联机', sanitizeId(m.host || m.sender || '房主') + ' 开了一个荒野，一起进吗？进去是空手，种子和房主一样。', [
                    { label: '进去', color: '#1565c0', onClick: function () { if (ind) return; WLN.on = true; WLN.seed = seed; WLN.host = false; indSlotStart('wild'); } },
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
            Object.keys(W.gmods).forEach(function (k) { W.gmods[k].forEach(function (id) { let sk = k + ':' + id; if (full || !S.g[sk]) { out.g.push([k, id]); S.g[sk] = 1; } }); });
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
        function wnSnap() { wnSendMods(wnCollect(true)); }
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
                let a = W.gmods[k] || (W.gmods[k] = []); if (a.indexOf(id) < 0) a.push(id); S.g[k + ':' + id] = 1;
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
