        // ── 睡觉的方块猫（作者 12-26）：摆设，蜷着睡，走近了按 E（手机点提示）摸摸。
        // 纯动画：不给东西、不存档、不进碰撞、AI 和追捕者不理它、联机各画各的。样子照 docs/brawl-proto.html 的方块猫。
        // 用法：slcAdd(addFn, x, y, z, rotY, scale)；addFn 是 indAdd 或 labAddObj。每帧调 slcTick(dt, 玩家位置, 要不要藏提示)。
        const SLC = { list: [], last: 0, near: null, hint: null, tex: {} };
        const SLC_COLS = [0xf0a64a, 0x9e9e9e, 0xeceff1, 0x6d4c41, 0xffcc80, 0x90a4ae, 0xffab91, 0xd7ccc8];
        function slcTex(kind) {
            if (SLC.tex[kind]) return SLC.tex[kind];
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d');
            if (kind === 'z') {
                c.font = 'bold 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#3d4a7a'; c.strokeText('Z', 32, 34); c.fillStyle = '#fff'; c.fillText('Z', 32, 34);
            } else {
                c.fillStyle = '#ff6b8a'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(2, 32, 8, 6, 32, 20); c.bezierCurveTo(56, 6, 62, 32, 32, 54); c.closePath(); c.stroke(); c.fill();
            }
            return (SLC.tex[kind] = new THREE.CanvasTexture(cv));
        }
        function slcSprite(kind, size) {
            let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: slcTex(kind), transparent: true, depthWrite: false }));
            s.scale.set(size, size, 1); s.visible = false; return s;
        }
        function slcBox(w, h, d, col, x, y, z, parent) {
            let m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }));
            m.position.set(x, y, z); parent.add(m); return m;
        }
        function slcAdd(addFn, x, y, z, rotY, sc) {
            let col = SLC_COLS[Math.floor(Math.random() * SLC_COLS.length)], g = new THREE.Group();
            let body = slcBox(1.1, 0.55, 1.3, col, 0, 0.3, 0, g);
            let head = new THREE.Group(); head.position.set(0, 0.36, 0.62); g.add(head);
            slcBox(0.85, 0.6, 0.75, col, 0, 0.06, 0, head);
            [-0.26, 0.26].forEach(function (sx) { let e = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), new THREE.MeshLambertMaterial({ color: col })); e.position.set(sx, 0.5, -0.02); e.rotation.y = 0.78; head.add(e); });
            let eyes = [-0.2, 0.2].map(function (sx) { return slcBox(0.22, 0.045, 0.04, 0x222222, sx, 0.1, 0.385, head); });
            slcBox(0.12, 0.08, 0.05, 0xff8fa3, 0, -0.02, 0.385, head);
            [-0.26, 0.26].forEach(function (sx) { slcBox(0.28, 0.2, 0.36, 0xffffff, sx, 0.12, 1.02, g); });
            let tail = new THREE.Group(); tail.position.set(0, 0.3, -0.62); tail.rotation.y = 2.4; g.add(tail);
            slcBox(0.16, 0.16, 0.95, col, 0, 0, -0.45, tail);
            let sh = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
            let zs = [0, 1, 2].map(function () { let s = slcSprite('z', 0.4); g.add(s); return s; });
            let hs = [0, 1, 2, 3, 4].map(function () { let s = slcSprite('h', 0.4); g.add(s); return { s: s, t: 0, vx: 0 }; });
            let hand = new THREE.Group(); slcBox(0.3, 0.2, 0.5, 0xf2c9a0, 0, 0, 0, hand); hand.visible = false; g.add(hand);
            g.position.set(x, y, z); g.rotation.y = rotY || 0; g.scale.setScalar(sc || 1);
            addFn(g);
            let c = { g: g, body: body, head: head, eyes: eyes, tail: tail, zs: zs, hs: hs, hand: hand, x: x, y: y, z: z, sc: sc || 1, ph: Math.random() * 6, petT: 0, n: 0, lastPet: -99, var: 0, flipT: 0, flipFrom: g.rotation.y, wag: 0, side: 1 };
            SLC.list.push(c); return c;
        }
        function slcPet(c) {
            let now = performance.now() / 1000;
            c.n = now - c.lastPet < 5 ? c.n + 1 : 1; c.lastPet = now;
            c.var = c.n === 1 ? 0 : c.n === 2 ? 1 : c.n === 3 ? 2 : 3;
            if (Math.random() < 0.18 && c.flipT <= 0) c.var = 3;
            c.petT = 1.7; c.petAge = 0;
            if (c.var === 3 && c.flipT <= 0) { c.flipT = 0.9; c.flipFrom = c.g.rotation.y; }
            c.hs.forEach(function (h, i) { if (i < 2 + c.var) { h.t = 1.1 + i * 0.12; h.vx = (Math.random() - 0.5) * 0.5; h.s.position.set((Math.random() - 0.5) * 0.5, 0.9 + i * 0.12, 0.5 + Math.random() * 0.3); } });
            try { if (typeof sfxPlay === 'function') sfxPlay(c.var === 1 ? [520, 540, 520] : [700, 900, 620], 0.3, 0.05, 'triangle'); } catch (e) { }
        }
        function slcNearest(px, py, pz) {
            let best = null, bd = 2.7;
            SLC.list.forEach(function (c) { if (!c.g.parent) return; let d = Math.hypot(c.x - px, c.z - pz); if (d < bd && Math.abs(c.y - py) < 4) { bd = d; best = c; } });
            return best;
        }
        function slcHintEl() {
            if (SLC.hint && document.body.contains(SLC.hint)) return SLC.hint;
            let h = document.createElement('div'); h.id = 'slc-hint';
            h.style.cssText = 'position:fixed;left:50%;top:64%;transform:translateX(-50%);padding:7px 16px;border-radius:18px;background:rgba(30,30,50,.78);color:#fff;font:600 15px system-ui,sans-serif;z-index:60;display:none;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation';
            let go = function (e) { e.preventDefault(); e.stopPropagation(); if (SLC.near) slcPet(SLC.near); };
            h.addEventListener('click', go); h.addEventListener('touchstart', go, { passive: false });
            document.body.appendChild(h); SLC.hint = h; return h;
        }
        window.addEventListener('keydown', function (e) {   // 捕获阶段先接：靠近睡觉的猫时 E 是摸摸，背包还能按 B 或点按钮
            if ((e.key || '').toLowerCase() !== 'e' || e.repeat || e.ctrlKey || e.metaKey || !SLC.near || performance.now() - SLC.last > 250) return;
            e.preventDefault(); e.stopImmediatePropagation(); slcPet(SLC.near);
        }, true);
        function slcClear() { SLC.list = SLC.list.filter(function (c) { return c.g.parent; }); SLC.near = null; let h = SLC.hint; if (h) h.style.display = 'none'; }
        function slcTick(dt, pp, hide) {
            SLC.last = performance.now(); SLC.list = SLC.list.filter(function (c) { return c.g.parent; });
            let t = SLC.last / 1000;
            SLC.list.forEach(function (c) {
                let breath = Math.sin(t * 1.7 + c.ph), fast = c.petT > 0 && c.var === 1 ? 1 : 0;
                if (c.petT > 0) c.petT -= dt; c.petAge = (c.petAge || 0) + dt;
                let pet = c.petT > 0 ? Math.min(1, c.petT / 0.4) : 0, k = 1.7 - c.petT;
                if (fast) breath = Math.sin(t * 9) * 0.6;
                c.body.scale.set(1 + (c.var === 2 && pet ? 0.12 * Math.sin(Math.min(1, k) * Math.PI) : 0), 1 + breath * 0.05 + pet * 0.03, 1 + (c.var === 2 && pet ? 0.25 * Math.sin(Math.min(1, k) * Math.PI) : 0));
                c.head.rotation.x = 0.12 + breath * 0.02 - (pet ? 0.3 * Math.sin(Math.min(1, k * 1.4) * Math.PI) : 0);
                c.head.position.y = 0.36 + (pet ? 0.08 * Math.sin(Math.min(1, k) * Math.PI) : 0);
                c.eyes.forEach(function (e, i) { e.rotation.z = pet ? (i ? -0.5 : 0.5) : 0; e.scale.y = pet ? 1.8 : 1; });
                c.wag = c.petT > 0 ? 1 : (Math.sin(t * 0.37 + c.ph * 3) > 0.96 ? 0.6 : 0);
                c.tail.rotation.y = 2.4 + (c.wag ? Math.sin(t * 9) * 0.5 * c.wag : 0);
                if (c.flipT > 0) { c.flipT -= dt; let f = 1 - Math.max(0, c.flipT) / 0.9; c.g.rotation.y = c.flipFrom + Math.PI * (f * f * (3 - 2 * f)); c.g.position.y = c.y + Math.sin(f * Math.PI) * 0.35 * c.sc; }
                else c.g.position.y = c.y;
                c.zs.forEach(function (s, i) { let ph = (t * 0.3 + i / 3 + c.ph) % 1; s.visible = true; s.position.set(0.1 + ph * 0.45 + Math.sin(ph * 6) * 0.08, 0.95 + ph * 0.9, 0.55); s.material.opacity = Math.sin(ph * Math.PI); let sz = 0.25 + ph * 0.3; s.scale.set(sz, sz, 1); });
                c.hs.forEach(function (h) { if (h.t > 0) { h.t -= dt; h.s.visible = h.t > 0; h.s.position.y += dt * 0.7; h.s.position.x += h.vx * dt; h.s.material.opacity = Math.min(1, h.t * 1.6); } else h.s.visible = false; });
                if (c.petT > 0 && c.petAge < 1.0) {
                    c.hand.visible = true; let e = Math.sin(Math.min(1, c.petAge / 1.0) * Math.PI), sw = Math.sin(c.petAge * 12) * 0.18;
                    c.hand.position.set(c.side * (1.15 - e * 0.55) / 1, 0.95 - e * 0.35, sw); c.hand.rotation.z = -c.side * 0.4 * e;
                } else c.hand.visible = false;
            });
            let n = hide || !pp ? null : slcNearest(pp.x, pp.y, pp.z);
            if (n) { let dx = pp.x - n.x, dz = pp.z - n.z, a = n.g.rotation.y, lx = dx * Math.cos(a) - dz * Math.sin(a); n.side = lx >= 0 ? 1 : -1; }
            SLC.near = n;
            let h = slcHintEl(), show = !!n && !(n.petT > 0.9);
            let want = show ? ((typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches) ? '点这里摸摸猫' : '按 E 摸摸猫') : null;
            if (want) { if (h.textContent !== want) h.textContent = want; h.style.display = 'block'; } else h.style.display = 'none';
        }
