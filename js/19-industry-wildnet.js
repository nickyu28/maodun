        // ══ 荒野多人 W9a、W9b（作者 12-17：以房主为准，房主算世界）══
        // W9a 进房间：房主在选存档里点"荒野联机"，房间里的人收到 WL_GO，点进去就用同一个种子进荒野；联机的荒野存在 wn_ 键，不碰自己单人的 w_。
        // W9b 位置：每 0.2 秒发一次位置朝向，别人用小猫模型画出来，头上写名字。
        // 后面还有 W9c 改动同步、W9d 动态东西和换房主、W10 平衡，见 docs/wilderness.md 第五条。消息一律 WL_ 开头，走现有联机通道。
        const WLN = { on: false, seed: null, host: false, peers: {}, t: 0, goT: 0, asked: {}, sprites: {} };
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
            WLN.on = false; WLN.seed = null; WLN.host = false; WLN.peers = {}; wnClearBodies();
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
            } else if (m.type === 'WL_BYE') {
                let p = WLN.peers[m.sender]; if (p) { if (p.body && p.body.parent) p.body.parent.remove(p.body); if (WLN.sprites[m.sender] && WLN.sprites[m.sender].parent) WLN.sprites[m.sender].parent.remove(WLN.sprites[m.sender]); delete WLN.sprites[m.sender]; delete WLN.peers[m.sender]; }
            }
        }
