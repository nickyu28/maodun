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
            if (kind === 'fish') {
                cv.width = 96; cv.height = 96; c.fillStyle = '#fff'; c.strokeStyle = '#7ec8e3'; c.lineWidth = 5; c.beginPath(); c.arc(48, 44, 36, 0, 6.3); c.fill(); c.stroke();
                c.beginPath(); c.moveTo(30, 76); c.lineTo(22, 92); c.lineTo(46, 80); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#d9a35c'; c.strokeStyle = '#6d4c2f'; c.lineWidth = 3; c.beginPath(); c.moveTo(24, 44); c.quadraticCurveTo(40, 26, 62, 38); c.lineTo(76, 28); c.lineTo(70, 44); c.lineTo(76, 60); c.lineTo(62, 50); c.quadraticCurveTo(40, 62, 24, 44); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(32, 41, 2.5, 0, 6.3); c.fill();
            } else if (kind === 'z') {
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
        // 把几块不一起动的小零件合成一个网格（顶点上色），少画几次。parts: [{ geo, col, x, y, z, ry }]
        function sleepCatMerge(parts) {
            let pos = [], nor = [], colr = [], idx = [], base = 0;
            parts.forEach(function (pt) {
                let g = pt.geo.index ? pt.geo : pt.geo.toNonIndexed(), m = new THREE.Matrix4().makeRotationY(pt.ry || 0); m.setPosition(pt.x || 0, pt.y || 0, pt.z || 0);
                g = g.clone(); g.applyMatrix4(m);
                let P = g.attributes.position, Nn = g.attributes.normal, c = new THREE.Color(pt.col);
                for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); colr.push(c.r, c.g, c.b); }
                if (g.index) { for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base); } else { for (let i = 0; i < P.count; i++) idx.push(base + i); }
                base += P.count;
            });
            let geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setIndex(idx);
            return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
        }
        function sleepCatMake(sc, col) {
            col = col || SLEEPCAT.cols[Math.floor(Math.random() * SLEEPCAT.cols.length)];
            let g = new THREE.Group();
            let body = sleepCatMerge([{ geo: new THREE.BoxGeometry(1.1, 0.55, 1.3), col: col }, { geo: new THREE.BoxGeometry(0.28, 0.2, 0.36), col: 0xffffff, x: -0.26, y: -0.18, z: 1.02 }, { geo: new THREE.BoxGeometry(0.28, 0.2, 0.36), col: 0xffffff, x: 0.26, y: -0.18, z: 1.02 }]); body.position.y = 0.3; g.add(body);
            let head = new THREE.Group(); head.position.set(0, 0.36, 0.62); g.add(head);
            let hm = sleepCatMerge([{ geo: new THREE.BoxGeometry(0.85, 0.6, 0.75), col: col, y: 0.06 }, { geo: new THREE.ConeGeometry(0.18, 0.36, 4), col: col, x: -0.26, y: 0.5, ry: 0.78 }, { geo: new THREE.ConeGeometry(0.18, 0.36, 4), col: col, x: 0.26, y: 0.5, ry: 0.78 }, { geo: new THREE.BoxGeometry(0.12, 0.08, 0.05), col: 0xff8fa3, y: -0.02, z: 0.385 }]);
            head.add(hm);
            let em = sleepCatMerge([{ geo: new THREE.BoxGeometry(0.22, 0.045, 0.04), col: 0x222222, x: -0.2 }, { geo: new THREE.BoxGeometry(0.22, 0.045, 0.04), col: 0x222222, x: 0.2 }]); em.position.set(0, 0.1, 0.385); head.add(em);
            let eyes = [em];
            let tail = new THREE.Group(); tail.position.set(0, 0.3, -0.62); tail.rotation.y = 2.4; g.add(tail);
            sleepCatBox(0.16, 0.16, 0.95, col, 0, 0, -0.45, tail);
            let sh = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
            sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
            let zs = [0, 1, 2].map(function () { let s = sleepCatSprite('z', 0.4); g.add(s); return s; });
            let hs = [0, 1, 2, 3, 4].map(function () { let s = sleepCatSprite('h', 0.4); g.add(s); return { s: s, t: 0, vx: 0 }; });
            let hand = new THREE.Group(); sleepCatBox(0.3, 0.2, 0.5, 0xf2c9a0, 0, 0, 0, hand); hand.visible = false; g.add(hand);
            g.scale.setScalar(sc || 1);
            return { g: g, sh: sh, body: body, head: head, tail: tail, eyes: eyes, zs: zs, hs: hs, hand: hand, ph: Math.random() * 6, petT: 0, petK: 0, flip: 0, hi: 0, scale: sc || 1 };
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
            if (o.shieldCfg) sleepCatShieldInit(R);
            if (o.feed) {
                let f = document.createElement('button');
                f.id = 'sleepcat-feed-btn'; f.type = 'button';
                f.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:196px; z-index:40; display:none; padding:8px 14px; border:2px solid #fff; border-radius:20px; background:#f5a623; color:#fff; font:bold 15px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35);';
                f.onclick = function () { sleepCatFeedNear(); };
                document.body.appendChild(f); R.feedBtn = f;
                R.fish = []; R.carry = 0; R.fishT = 0; R.fat = R.cats[o.feed.cat | 0] || null;
                if (R.fat) R.fat.fat = true;
                sleepCatFeedLook(R);
                if (R.fat && sleepCatFedLeft() > 0) sleepCatFishTopUp(R, 3);
            }
            SLEEPCAT.run = R;
            R.raf = requestAnimationFrame(sleepCatLoop);
        }
        function sleepCatStop() {
            let R = SLEEPCAT.run; if (!R) return;
            SLEEPCAT.run = null;
            if (R.raf) cancelAnimationFrame(R.raf);
            R.cats.forEach(function (c) { if (c.g.parent) c.g.parent.remove(c.g); });
            if (R.hint && R.hint.parentNode) R.hint.parentNode.removeChild(R.hint);
            if (R.sh) { if (R.sh.item && R.sh.item.parent) R.sh.item.parent.remove(R.sh.item); if (R.sh.mesh && R.sh.mesh.parent) R.sh.mesh.parent.remove(R.sh.mesh); if (R.sh.btn && R.sh.btn.parentNode) R.sh.btn.parentNode.removeChild(R.sh.btn); }
            if (R.feedBtn && R.feedBtn.parentNode) R.feedBtn.parentNode.removeChild(R.feedBtn);
            (R.fish || []).forEach(function (f) { if (f.m.parent) f.m.parent.remove(f.m); });
            SLEEPCAT.pets = { cat: null, n: 0, t: 0 };
        }
        function sleepCatNear(R) {
            let p = R.o.pos && R.o.pos(); if (!p) return null;
            let best = null, bd = R.o.range || 3.2;
            R.cats.forEach(function (c) {
                let d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z);
                if (d < bd && Math.abs((c.g.position.y || 0) - (p.y || 0)) < (R.o.dy || 40)) { bd = d; best = c; }
            });
            // 手上有小鱼干、今天还能喂，馋猫在范围里就先选它，别被旁边另一只抢走
            if (R.fat && R.carry > 0 && sleepCatFedLeft() > 0 && best !== R.fat) {
                let d2 = Math.hypot(R.fat.g.position.x - p.x, R.fat.g.position.z - p.z);
                if (d2 < (R.o.range || 3.2) && Math.abs((R.fat.g.position.y || 0) - (p.y || 0)) < (R.o.dy || 40)) best = R.fat;
            }
            return best;
        }
        function sleepCatLoop() {
            let R = SLEEPCAT.run; if (!R) return;
            R.raf = requestAnimationFrame(sleepCatLoop);
            if (R.o.alive && !R.o.alive()) { sleepCatStop(); return; }
            if (R.o.swat === false && typeof introFrozen === 'function' && introFrozen()) { R.last = performance.now(); return; }   // 单人局卡片开着整局静止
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
            if (p) R.cats.forEach(function (c) { let dd = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); c.g.visible = dd < 90; c.far = dd > 35; c.sh.visible = !c.far; });
            if (p) {
                (R.fish || []).forEach(function (f) { f.m.visible = Math.hypot(f.x - p.x, f.z - p.z) < 45; });
                if (R.eggs) { if (R.eggs.win) R.eggs.win.g.visible = Math.hypot(R.eggs.win.g.position.x - p.x, R.eggs.win.g.position.z - p.z) < 110; if (R.eggs.clock) R.eggs.clock.visible = Math.hypot(R.eggs.clock.position.x - p.x, R.eggs.clock.position.z - p.z) < 110; }
            }
            if (R.o.feed) sleepCatFeedTick(R, dt, now / 1000, p, busy);
            if (R.sh) sleepCatShieldTick(R, dt, now / 1000, p);
            if (R.o.clockPos && typeof eggsLobbyTick === 'function') eggsLobbyTick(R, dt, now / 1000, p);
            if (p && R.o.swat !== false) sleepCatSwatTick(R, dt, p);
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
            if (c.swatT > 0) {
                c.swatT = Math.max(0, c.swatT - dt); let u2 = 1 - c.swatT / 0.7, s2 = Math.sin(Math.min(1, u2) * Math.PI);
                c.eyes.forEach(function (e) { e.scale.y = 1 + s2 * 3.5; });
                c.hand.visible = true; c.hand.position.set(0.7 - u2 * 1.4, 0.7 + s2 * 0.35, 1.1); c.hand.rotation.z = (u2 - 0.5) * 1.8;
                c.head.rotation.x = -0.25 * s2; c.pulse = 1 + 0.14 * s2;
            } else { c.pulse = 1; if (!pet) c.hand.rotation.z = 0; }
            if (c.dazeT > 0) { c.dazeT = Math.max(0, c.dazeT - dt); c.head.rotation.z = Math.sin(t * 9) * 0.22 * Math.min(1, c.dazeT * 2); }
            if (c.eatT > 0) { c.eatT = Math.max(0, c.eatT - dt); let u3 = 1 - c.eatT / 1.4; c.g.rotation.y = c.baseRot + u3 * Math.PI * 4; c.g.position.y = c.baseY + Math.abs(Math.sin(u3 * Math.PI * 3)) * 0.8 * c.scale; if (c.eatT === 0) { c.g.rotation.y = c.baseRot; c.g.position.y = c.baseY; } }
            sleepCatFitScale(c);
            if (c.flip > 0) { c.flip = Math.max(0, c.flip - dt); c.g.rotation.z = Math.sin((1 - c.flip / 0.7) * Math.PI) * 0.5; } else c.g.rotation.z *= 0.8;
            c.zs.forEach(function (s, i) {
                let k = ((t * 0.35 + i / 3 + c.ph) % 1);
                s.visible = !c.far; s.position.set(0.15 + k * 0.5 + (i - 1) * 0.1, 0.9 + k * 0.9, 0.7); s.material.opacity = Math.sin(k * Math.PI); s.scale.set(0.25 + k * 0.25, 0.25 + k * 0.25, 1);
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
            if (k) k.fn = function (e) { if ((sleepCatFeedNear() || sleepCatPetNear()) && e && e.stopImmediatePropagation) { e.stopImmediatePropagation(); e.preventDefault(); } };
        })();

        // ── 跳到猫身上，猫惊醒挠一爪，把人往外推一小下（只在休闲的地方，o.swat 不是 false 才挠；比赛里 o.swat 设 false，猫只抖耳朵翻身）──
        function sleepCatSwatTick(R, dt, p) {
            R.cats.forEach(function (c) {
                if (c.swatCd > 0) c.swatCd -= dt;
                let top = 3.2 * c.scale, rad = 2.6 * c.scale;
                let dx = p.x - c.g.position.x, dz = p.z - c.g.position.z, d = Math.hypot(dx, dz);
                let air = (R.o.air ? R.o.air() : null) || { up: p.y - (c.g.position.y || 0), vy: 0 };
                let hit = d < rad && air.up > 0.8 && air.up < top + 3 && air.vy <= 0;
                if (!hit || c.swatCd > 0) return;
                c.swatCd = 1.5; c.swatT = 0.7;
                SLEEPCAT.pets = { cat: null, n: 0, t: 0 };
                if (R.o.swat === false) { c.flip = 0.7; return; }
                c.swatPend = 0.35;
            });
            R.cats.forEach(function (c) {
                if (!(c.swatPend > 0)) return;
                c.swatPend -= dt; if (c.swatPend > 0) return;
                let dx = p.x - c.g.position.x, dz = p.z - c.g.position.z, d = Math.hypot(dx, dz);
                let k = d < 0.1 ? 0 : 1, nx = k ? dx / d : 1, nz = k ? dz / d : 0, f = c.knock || 1;
                if (sleepCatShieldBlock(R, nx, nz)) { c.dazeT = 1.2; try { sfxPlay([1500, 2100], 0.25, 0.05, 'triangle'); } catch (e) { } return; }
                if (R.o.push) R.o.push(nx, nz, 9 * f);
                try { sfxPlay([520, 300], 0.3, 0.06, 'sawtooth'); } catch (e) { }
            });
        }

        function sleepCatFitScale(c) {
            let n = c.fatN | 0, sc = c.scale, pu = c.pulse || 1;
            let fx = 1 + 0.09 * n + (n >= 10 ? 0.35 : 0), fy = 1 + 0.05 * n + (n >= 10 ? 0.35 : 0);
            c.g.scale.set(sc * fx * pu, sc * fy * pu, sc * fx * pu);
        }
        // ── 喂小鱼干：大厅只有一只馋猫，每天最多喂 10 次，每次 +10 币，猫胖一圈，第 10 次拿成就"大肥猫"。次数和日期存 gState.catFeed ──
        function sleepCatToday() { let d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
        function sleepCatFed() {
            let t = sleepCatToday();
            if (!gState.catFeed || gState.catFeed.d !== t) gState.catFeed = { d: t, n: 0 };
            return gState.catFeed.n | 0;
        }
        function sleepCatFedLeft() { return 10 - sleepCatFed(); }
        function sleepCatFeedLook(R) {
            if (!R.fat) return;
            R.fat.fatN = sleepCatFed();
            if (!R.bubble) {
                R.bubble = sleepCatSprite('fish', 0.9); R.fat.g.add(R.bubble); R.bubble.position.set(-0.7, 1.8, 0.4);
            }
            R.bubble.visible = sleepCatFedLeft() > 0;
        }
        function sleepCatFishTex() {
            if (SLEEPCAT.tex.fishdry) return SLEEPCAT.tex.fishdry;
            let cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; let c = cv.getContext('2d');
            c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#6d4c2f';
            c.fillStyle = '#d9a35c'; c.beginPath(); c.moveTo(14, 32); c.quadraticCurveTo(40, 6, 92, 24); c.lineTo(122, 8); c.lineTo(112, 32); c.lineTo(122, 56); c.lineTo(92, 40); c.quadraticCurveTo(40, 58, 14, 32); c.closePath(); c.fill(); c.stroke();
            c.strokeStyle = '#8a6238'; c.lineWidth = 2;
            for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(38 + i * 10, 20 + i); c.lineTo(42 + i * 10, 44 - i); c.stroke(); }
            c.beginPath(); c.moveTo(30, 32); c.lineTo(96, 32); c.stroke();
            c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(28, 28, 3.5, 0, 6.3); c.fill();
            return (SLEEPCAT.tex.fishdry = new THREE.CanvasTexture(cv));
        }
        function sleepCatFishMesh() {
            let m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: sleepCatFishTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
            m.rotation.x = -Math.PI / 2; return m;
        }
        function sleepCatFishTopUp(R, n) {
            if (sleepCatFedLeft() <= 0) return;
            while (R.fish.length < n && R.fish.length + R.carry < 3) {
                let sp = R.o.freeSpot ? R.o.freeSpot() : null; if (!sp) return;
                let m = sleepCatFishMesh(); m.position.set(sp.x, (sp.y || 0) + 0.25, sp.z); m.rotation.z = Math.random() * 6.28;
                R.o.scene.add(m); R.fish.push({ m: m, x: sp.x, z: sp.z, y: sp.y || 0 });
            }
        }
        function sleepCatFeedTick(R, dt, t, p, busy) {
            if (!R.fat) return;
            let left = sleepCatFedLeft();
            R.fish.forEach(function (f, i) { f.m.position.y = f.y + 0.3 + Math.sin(t * 3 + i) * 0.1; f.m.rotation.z += dt * 0.6; });
            if (R.pend && R.pend.length) { for (let i = R.pend.length - 1; i >= 0; i--) { if ((R.pend[i] -= dt) <= 0) { R.pend.splice(i, 1); sleepCatFishTopUp(R, 3); } } }
            if (p && left > 0) {
                for (let i = R.fish.length - 1; i >= 0; i--) {
                    let f = R.fish[i];
                    if (Math.hypot(p.x - f.x, p.z - f.z) < 4 && Math.abs((p.y || 0) - f.y) < 6 && R.carry < 3) {
                        R.o.scene.remove(f.m); R.fish.splice(i, 1); R.carry++;
                        (R.pend = R.pend || []).push(60);
                        try { sfxPlay([880, 1100], 0.15, 0.04, 'sine'); blazeFlash('捡到小鱼干，拿去喂头上有小鱼干气泡的猫'); } catch (e) { }
                    }
                }
            }
            let near = R.shown === R.fat && R.carry > 0 && left > 0;
            R.feedBtn.style.display = (near && R.still >= 0.5 && !busy) ? 'block' : 'none';
            R.feedBtn.innerText = '喂小鱼干' + (R.carry > 1 ? ' x' + R.carry : '') + (gState.control === 'pad' ? '' : ' Enter');
            R.feedShown = R.feedBtn.style.display === 'block';
            if (R.bubble && R.bubble.visible) { let k = Math.sin(t * 2.2) * 0.06; R.bubble.position.y = 1.8 + k; }
            if (R.plus) { R.plus.t -= dt; R.plus.s.position.y += dt * 1.6; R.plus.s.material.opacity = Math.min(1, R.plus.t * 1.5); if (R.plus.t <= 0) { R.plus.s.parent && R.plus.s.parent.remove(R.plus.s); R.plus = null; } }
        }
        function sleepCatFeedNear() {
            let R = SLEEPCAT.run; if (!R || !R.fat || !R.feedShown) return false;
            if (R.carry <= 0 || sleepCatFedLeft() <= 0) return false;
            R.carry--;
            let n = sleepCatFed() + 1; gState.catFeed.n = n;
            coinsAdd(null, 10);
            R.fat.fatN = n; R.fat.eatT = 1.4; R.fat.baseRot = R.fat.g.rotation.y; R.fat.baseY = R.fat.g.position.y;
            R.fat.petT = 0.9;
            let k = 0; R.fat.hs.forEach(function (h) { if (k < 4) { h.t = 1.4; h.s.position.set((Math.random() - 0.5) * 0.6, 1, 0.6); h.vx = (Math.random() - 0.5) * 0.6; k++; } });
            let cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; let c = cv.getContext('2d');
            c.font = 'bold 44px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#7a4b00'; c.strokeText('+10', 64, 34); c.fillStyle = '#ffd54f'; c.fillText('+10', 64, 34);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); sp.scale.set(2.2, 1.1, 1); sp.position.set(0, 2.2, 0);
            if (R.plus && R.plus.s.parent) R.plus.s.parent.remove(R.plus.s);
            R.fat.g.add(sp); R.plus = { s: sp, t: 1.4 };
            try { sfxPlay([660, 880, 1040], 0.3, 0.06, 'sine'); } catch (e) { }
            if (n >= 10) {
                let A = achState(); if (!A.c.fatcat) { A.c.fatcat = 1; achCheck('fatcat'); }
                if (R.bubble) R.bubble.visible = false;
                R.fish.forEach(function (f) { R.o.scene.remove(f.m); }); R.fish = []; R.carry = 0; R.pend = [];
            }
            saveProgress();
            return true;
        }

        // ── 盾牌：一面蓝底白十字金边的盾，大厅里捡起来，举盾正对着猫挡住那一爪 ──
        function sleepCatShieldMesh() {
            let sh = new THREE.Shape();
            sh.moveTo(-1, 1.2); sh.lineTo(1, 1.2); sh.lineTo(1, 0); sh.quadraticCurveTo(1, -1.2, 0, -1.9); sh.quadraticCurveTo(-1, -1.2, -1, 0); sh.lineTo(-1, 1.2);
            let g = new THREE.Group();
            let rim = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0xf2b632 }));
            g.add(rim);
            let inner = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0x2f6fd0 }));
            inner.scale.set(0.82, 0.82, 1); inner.position.set(0, 0.08, 0.22); g.add(inner);
            let w = new THREE.MeshLambertMaterial({ color: 0xffffff });
            let v = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.0, 0.1), w); v.position.set(0, 0.1, 0.46); g.add(v);
            let h = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.1), w); h.position.set(0, 0.55, 0.46); g.add(h);
            return g;
        }
        // 火花：挡住的那一下，在盾前面炸几颗小亮点
        function sleepCatSpark(scene, x, y, z) {
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d');
            c.fillStyle = '#fff6b0'; c.strokeStyle = '#ffb300'; c.lineWidth = 3; c.beginPath();
            for (let i = 0; i < 8; i++) { let a = i * Math.PI / 4, r = i % 2 ? 11 : 28; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
            c.closePath(); c.fill(); c.stroke();
            let tex = new THREE.CanvasTexture(cv), list = [];
            for (let i = 0; i < 6; i++) {
                let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(1.4, 1.4, 1); sp.position.set(x, y, z); scene.add(sp);
                let a = Math.random() * 6.28; list.push({ s: sp, vx: Math.cos(a) * 9, vy: 4 + Math.random() * 6, vz: Math.sin(a) * 9, t: 0.5 });
            }
            let last = performance.now();
            (function step() {
                let now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; let alive = false;
                list.forEach(function (q) { if (q.t <= 0) return; q.t -= dt; alive = true; q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.vy -= 14 * dt; q.s.material.opacity = Math.max(0, q.t * 2); if (q.t <= 0) scene.remove(q.s); });
                if (alive) requestAnimationFrame(step);
            })();
        }

        // 盾牌的状态：R.sh = { item 地上那面, mesh 拿在手上那面, has 拿了没, up 举着没, k 举起的程度 }
        // 电脑按住右键举盾，手机按住左下角的小盾牌按钮。举盾时身体要正对着猫，猫挠下来那一瞬间还举着才算挡住。
        function sleepCatShieldInit(R) {
            let cfg = R.o.shieldCfg, it = sleepCatShieldMesh();
            it.scale.setScalar(1.5); it.position.set(cfg.x, 3, cfg.z); R.o.scene.add(it);
            R.sh = { item: it, mesh: null, has: false, up: false, k: 0, btn: null, t: 0 };
            if (!SLEEPCAT.mouse) {
                SLEEPCAT.mouse = true;
                window.addEventListener('mousedown', function (e) { let R2 = SLEEPCAT.run; if (R2 && R2.sh && R2.sh.has && e.button === 2) R2.sh.up = true; });
                window.addEventListener('mouseup', function (e) { let R2 = SLEEPCAT.run; if (R2 && R2.sh && e.button === 2) R2.sh.up = false; });
                window.addEventListener('contextmenu', function (e) { let R2 = SLEEPCAT.run; if (R2 && R2.sh && R2.sh.has) e.preventDefault(); });
            }
            let b = document.createElement('button');
            b.id = 'sleepcat-shield-btn'; b.type = 'button'; b.innerText = '盾';
            b.style.cssText = 'position:fixed; left:12px; bottom:calc(var(--lb-h, 105px) + 70px); width:56px; height:56px; z-index:40; display:none; border:3px solid #fff; border-radius:50%; background:#2f6fd0; color:#fff; font:bold 20px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35); touch-action:none;';
            b.addEventListener('touchstart', function (e) { e.preventDefault(); R.sh.up = true; }, { passive: false });
            b.addEventListener('touchend', function (e) { e.preventDefault(); R.sh.up = false; }, { passive: false });
            b.addEventListener('touchcancel', function () { R.sh.up = false; });
            document.body.appendChild(b); R.sh.btn = b;
        }
        function sleepCatShieldTick(R, dt, t, p) {
            let S = R.sh, cfg = R.o.shieldCfg;
            if (!S.has) {
                S.item.position.y = 3 + Math.sin(t * 2.4) * 0.35; S.item.rotation.y = t * 1.1;
                if (p && Math.hypot(p.x - cfg.x, p.z - cfg.z) < 4.5) {
                    S.has = true; S.item.visible = false;
                    let body = cfg.body && cfg.body();
                    if (body) { S.mesh = sleepCatShieldMesh(); S.mesh.scale.setScalar(0.55); body.add(S.mesh); }
                    try { sfxPlay([700, 900, 1200], 0.2, 0.05, 'triangle'); blazeFlash(gState.control === 'pad' ? '拿到盾牌，按住盾按钮举盾' : '拿到盾牌，按住右键举盾'); } catch (e) { }
                }
                return;
            }
            S.btn.style.display = (gState.control === 'pad' && (R.o.busy ? !R.o.busy() : true)) ? 'flex' : 'none';
            S.k += ((S.up ? 1 : 0) - S.k) * Math.min(1, dt * 14);
            if (S.mesh) {
                let k = S.k;
                S.mesh.position.set(-1.9 + 1.9 * k, 3.0 + 0.6 * k, 0.2 + 2.4 * k);
                S.mesh.rotation.set(0, -0.5 * (1 - k), 0);
            }
        }
        function sleepCatShieldBlock(R, nx, nz) {
            let S = R.sh, cfg = R.o.shieldCfg; if (!S || !S.has || S.k < 0.7) return false;
            let f = cfg.face ? cfg.face() : null; if (!f) return false;
            if (f.x * -nx + f.z * -nz < 0.5) return false;
            let p = R.o.pos();
            sleepCatSpark(R.o.scene, p.x + f.x * 2.6, p.y + 3.4, p.z + f.z * 2.6);
            try { blazeFlash('无效！'); } catch (e) { }
            let A = achState(); if (!A.c.nope) { A.c.nope = 1; achCheck('nope'); }
            return true;
        }
