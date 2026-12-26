        // ════════════════════════════════════════════════════════
        //  睡觉的方块猫（作者 12-26）：摆设，蜷着睡，走近停下来半秒出一个小按钮，点它或按 Enter 就是摸摸。
        //  样子照对战丑版的方块猫。纯动画：不给钱、不影响任何数值、不进碰撞、AI 和追捕者不理它、联机不发消息。
        //  成就 cat lover：对同一只猫连续摸 10 下（两下之间不超过 3 秒、不走开、不换猫），摸完才算，次数不存。
        //  用法：sleepCatStart({ scene, spots: [{ x, y, z, rot, sc }], pos: () => {x,y,z}, range, busy: () => 要不要藏, alive: () => 模式还在不在 })
        //  各模式开局调一次，模式结束 alive 变假它自己收场。别的地方想让按钮让开，busy 里返回真。
        // ════════════════════════════════════════════════════════
        const SLEEPCAT = { run: null, tex: {}, cols: [0xf0a64a, 0x9e9e9e, 0xeceff1, 0x6d4c41, 0xffcc80, 0x90a4ae, 0xffab91, 0xd7ccc8], pets: { cat: null, n: 0, t: 0 } };
        function sleepCatTex(kind) {
            if (SLEEPCAT.tex[kind]) return SLEEPCAT.tex[kind];
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d');
            if (kind === 'z') {
                c.font = 'bold 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#3d4a7a'; c.strokeText('z', 32, 34); c.fillStyle = '#fff'; c.fillText('z', 32, 34);
            } else {
                c.fillStyle = '#ff6b8a'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(2, 32, 8, 6, 32, 20); c.bezierCurveTo(56, 6, 62, 32, 32, 54); c.fill(); c.stroke();
            }
            return (SLEEPCAT.tex[kind] = new THREE.CanvasTexture(cv));
        }
        function sleepCatSprite(kind, size) {
            let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sleepCatTex(kind), transparent: true, depthWrite: false }));
            s.scale.set(size, size, 1); s.visible = false; return s;
        }
        function sleepCatBox(w, h, d, col, x, y, z, parent) {
            let m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }));
            m.position.set(x, y, z); parent.add(m); return m;
        }
        // 造一只：返回 { g, ... }。大小按 1 米左右画，sc 是缩放。
        function sleepCatMake(sc, col) {
            col = col || SLEEPCAT.cols[Math.floor(Math.random() * SLEEPCAT.cols.length)];
            let g = new THREE.Group();
            let body = sleepCatBox(1.1, 0.55, 1.3, col, 0, 0.3, 0, g);
            let head = new THREE.Group(); head.position.set(0, 0.36, 0.62); g.add(head);
            sleepCatBox(0.85, 0.6, 0.75, col, 0, 0.06, 0, head);
            [-0.26, 0.26].forEach(function (sx) { let e = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), new THREE.MeshLambertMaterial({ color: col })); e.position.set(sx, 0.5, 0); e.rotation.y = 0.78; head.add(e); });
            let eyes = [-0.2, 0.2].map(function (sx) { return sleepCatBox(0.22, 0.045, 0.04, 0x222222, sx, 0.1, 0.385, head); });
            sleepCatBox(0.12, 0.08, 0.05, 0xff8fa3, 0, -0.02, 0.385, head);
            [-0.26, 0.26].forEach(function (sx) { sleepCatBox(0.28, 0.2, 0.36, 0xffffff, sx, 0.12, 1.02, g); });
            let tail = new THREE.Group(); tail.position.set(0, 0.3, -0.62); tail.rotation.y = 2.4; g.add(tail);
            sleepCatBox(0.16, 0.16, 0.95, col, 0, 0, -0.45, tail);
            let sh = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
            sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
            let zs = [0, 1, 2].map(function () { let s = sleepCatSprite('z', 0.4); g.add(s); return s; });
            let hs = [0, 1, 2, 3, 4].map(function () { let s = sleepCatSprite('h', 0.4); g.add(s); return { s: s, t: 0, vx: 0 }; });
            let hand = new THREE.Group(); sleepCatBox(0.3, 0.2, 0.5, 0xf2c9a0, 0, 0, 0, hand); hand.visible = false; g.add(hand);
            g.scale.setScalar(sc || 1);
            return { g: g, body: body, head: head, tail: tail, eyes: eyes, zs: zs, hs: hs, hand: hand, ph: Math.random() * 6, petT: 0, petK: 0, flip: 0, hi: 0, scale: sc || 1 };
        }
        function sleepCatStart(o) {
            sleepCatStop();
            let R = { o: o, cats: [], hint: null, last: performance.now(), still: 0, px: null, py: null, pz: null, shown: null, raf: null };
            (o.spots || []).forEach(function (sp) {
                let c = sleepCatMake(sp.sc || 1); c.g.position.set(sp.x, sp.y || 0, sp.z); c.g.rotation.y = sp.rot || 0; c.sc = sp.sc || 1;
                o.scene.add(c.g); R.cats.push(c);
            });
            let b = document.createElement('button');
            b.id = 'sleepcat-btn'; b.type = 'button';
            b.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:150px; z-index:40; display:none; padding:8px 14px; border:2px solid #fff; border-radius:20px; background:#ff6b8a; color:#fff; font:bold 15px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35);';
            b.innerText = (gState.control === 'pad' ? '摸摸' : '摸摸 Enter');
            b.onclick = function () { sleepCatPetNear(); };
            document.body.appendChild(b); R.hint = b;
            SLEEPCAT.run = R;
            R.raf = requestAnimationFrame(sleepCatLoop);
        }
        function sleepCatStop() {
            let R = SLEEPCAT.run; if (!R) return;
            SLEEPCAT.run = null;
            if (R.raf) cancelAnimationFrame(R.raf);
            R.cats.forEach(function (c) { if (c.g.parent) c.g.parent.remove(c.g); });
            if (R.hint && R.hint.parentNode) R.hint.parentNode.removeChild(R.hint);
            SLEEPCAT.pets = { cat: null, n: 0, t: 0 };
        }
        function sleepCatNear(R) {
            let p = R.o.pos && R.o.pos(); if (!p) return null;
            let best = null, bd = R.o.range || 3.2;
            R.cats.forEach(function (c) {
                let d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z);
                if (d < bd && Math.abs((c.g.position.y || 0) - (p.y || 0)) < (R.o.dy || 40)) { bd = d; best = c; }
            });
            return best;
        }
        function sleepCatLoop() {
            let R = SLEEPCAT.run; if (!R) return;
            R.raf = requestAnimationFrame(sleepCatLoop);
            if (R.o.alive && !R.o.alive()) { sleepCatStop(); return; }
            let now = performance.now(), dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
            let p = R.o.pos && R.o.pos();
            if (p) {
                let moved = R.px === null ? 99 : Math.hypot(p.x - R.px, p.z - R.pz) / Math.max(dt, 0.001);
                R.px = p.x; R.py = p.y; R.pz = p.z;
                if (moved > (R.o.still || 1.5)) R.still = 0; else R.still += dt;
            }
            let near = sleepCatNear(R);
            let busy = R.o.busy ? !!R.o.busy() : false;
            let show = !!near && R.still >= 0.5 && !busy;
            R.shown = show ? near : null;
            R.hint.style.display = show ? 'block' : 'none';
            R.cats.forEach(function (c) { sleepCatAnim(c, dt, now / 1000); });
        }
        function sleepCatAnim(c, dt, t) {
            let breath = Math.sin(t * 1.8 + c.ph);
            c.body.scale.y = 1 + breath * 0.06; c.body.position.y = 0.3 + breath * 0.015;
            c.head.position.y = 0.36 + breath * 0.02;
            c.tail.rotation.y = 2.4 + Math.sin(t * 0.9 + c.ph) * 0.35 * (Math.sin(t * 0.3 + c.ph) > 0.4 ? 1.6 : 0.4);
            let pet = c.petT > 0;
            if (pet) c.petT = Math.max(0, c.petT - dt);
            let u = pet ? 1 - c.petT / 1.1 : 0;
            c.hand.visible = pet;
            if (pet) {
                let s = Math.sin(Math.min(1, u) * Math.PI);
                c.hand.position.set(Math.sin(u * 14) * 0.12, 0.85 - s * 0.22, 0.75 + s * 0.1);
                c.head.rotation.z = Math.sin(u * 10) * 0.12 * s; c.head.rotation.x = -0.18 * s;
                c.eyes.forEach(function (e) { e.scale.y = 1 + s * 1.2; });
            } else { c.head.rotation.z *= 0.85; c.head.rotation.x *= 0.85; c.eyes.forEach(function (e) { e.scale.y += (1 - e.scale.y) * 0.2; }); }
            if (c.flip > 0) { c.flip = Math.max(0, c.flip - dt); c.g.rotation.z = Math.sin((1 - c.flip / 0.7) * Math.PI) * 0.5; } else c.g.rotation.z *= 0.8;
            c.zs.forEach(function (s, i) {
                let k = ((t * 0.35 + i / 3 + c.ph) % 1);
                s.visible = true; s.position.set(0.15 + k * 0.5 + (i - 1) * 0.1, 0.9 + k * 0.9, 0.7); s.material.opacity = Math.sin(k * Math.PI); s.scale.set(0.25 + k * 0.25, 0.25 + k * 0.25, 1);
            });
            c.hs.forEach(function (h) {
                if (h.t > 0) { h.t -= dt; h.s.visible = true; h.s.position.y += dt * 0.9; h.s.position.x += h.vx * dt; h.s.material.opacity = Math.min(1, h.t * 2); if (h.t <= 0) h.s.visible = false; }
            });
        }
        // 摸摸：手伸过去、猫蹭一下眯眼冒小心心叫一声；第三下起翻个身；连摸十下是成就
        function sleepCatPetNear() {
            let R = SLEEPCAT.run; if (!R || !R.shown) return false;
            sleepCatPet(R.shown); return true;
        }
        function sleepCatPet(c) {
            let P = SLEEPCAT.pets, now = performance.now();
            if (c.petT > 0.35) return;   // 上一下还没摸完
            if (P.cat !== c || now - P.t > 3000) P.n = 0;
            P.cat = c; P.t = now; P.n++;
            c.petT = 1.1; c.petK++;
            let k = 0; c.hs.forEach(function (h) { if (k < 3 && h.t <= 0) { h.t = 1.1 + Math.random() * 0.4; h.s.position.set((Math.random() - 0.5) * 0.5, 0.9, 0.6); h.vx = (Math.random() - 0.5) * 0.5; k++; } });
            if (P.n % 3 === 0) c.flip = 0.7;
            try { sfxPlay(P.n % 3 === 0 ? [660, 880, 740] : [740, 560], 0.28, 0.05, 'sine'); } catch (e) { }
            if (P.n >= 10) { P.n = 0; sleepCatLover(); }
        }
        function sleepCatLover() {
            let A = achState();
            if (!A.c.catlover) { A.c.catlover = 1; achCheck('catlover'); }
        }
        keyRegister('all', 'sleepcat', 'enter', '摸猫、喂猫', null);
        (function () {
            let k = keyEntry('all', 'sleepcat');
            if (k) k.fn = function (e) { if (sleepCatPetNear() && e && e.stopImmediatePropagation) { e.stopImmediatePropagation(); e.preventDefault(); } };
        })();
