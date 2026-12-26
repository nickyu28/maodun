        // ════════════════════════════════════════════════════════
        //  彩蛋（作者 12-26）：纯好玩，不给钱不给东西，不写进提示，联机各看各的，只有真人触发。
        //  大厅的在这里：墙上的钟 6:07 全场猫喵、原地转 67 圈、对着窗户站一分钟、点版本号 7 下、站着不动 2 分钟猫来一起睡。
        //  拿到的成就走 achEgg(名字)，登记在 js/05-shop.js 的 EGG_ACH。
        // ════════════════════════════════════════════════════════
        const EGGX = { clockCv: null, clockTex: null, clockMin: -1, meowMin: -1, spin: null, still: 0, win: null, verClicks: [], verBound: false, dizzy: null, bud: null };
        function eggsText(txt, col, w, h, font) {
            let cv = document.createElement('canvas'); cv.width = w || 160; cv.height = h || 64; let c = cv.getContext('2d');
            c.font = 'bold ' + (font || 44) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#2b2b4a'; c.strokeText(txt, cv.width / 2, cv.height / 2 + 2); c.fillStyle = col || '#fff'; c.fillText(txt, cv.width / 2, cv.height / 2 + 2);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
            return sp;
        }
        function eggsStarTex() {
            if (EGGX.starTex) return EGGX.starTex;
            let cv = document.createElement('canvas'); cv.width = cv.height = 32; let c = cv.getContext('2d');
            c.fillStyle = '#ffe566'; c.strokeStyle = '#d99a00'; c.lineWidth = 2; c.beginPath();
            for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; c.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); }
            c.closePath(); c.fill(); c.stroke();
            return (EGGX.starTex = new THREE.CanvasTexture(cv));
        }
        // 钟：立在广场一角的钟柱，圆盘上画着真的本地时间
        function eggsClockBuild(scene, x, z) {
            let g = new THREE.Group();
            let post = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 10, 8), new THREE.MeshLambertMaterial({ color: 0x6d4c41 })); post.position.y = 5; g.add(post);
            let cv = document.createElement('canvas'); cv.width = cv.height = 128; EGGX.clockCv = cv; EGGX.clockTex = new THREE.CanvasTexture(cv);
            let face = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.8, 24), [new THREE.MeshLambertMaterial({ color: 0xf2b632 }), new THREE.MeshBasicMaterial({ map: EGGX.clockTex }), new THREE.MeshLambertMaterial({ color: 0xf2b632 })]);
            face.rotation.x = Math.PI / 2; face.position.set(0, 12, 0); g.add(face);
            let back = face.clone(); back.rotation.x = -Math.PI / 2; g.add(back);
            g.position.set(x, 0, z); g.rotation.y = 0.4; scene.add(g); EGGX.clockMin = -1; eggsClockDraw(new Date());
            return g;
        }
        function eggsClockDraw(d) {
            let cv = EGGX.clockCv; if (!cv) return; let c = cv.getContext('2d'), R = 64;
            c.clearRect(0, 0, 128, 128); c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(R, R, 60, 0, 6.3); c.fill(); c.strokeStyle = '#3d2b1a'; c.lineWidth = 4; c.stroke();
            c.fillStyle = '#3d2b1a'; c.font = 'bold 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            for (let i = 1; i <= 12; i++) { let a = i * Math.PI / 6 - Math.PI / 2; c.fillText(String(i), R + Math.cos(a) * 46, R + Math.sin(a) * 46); }
            let h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes();
            let hand = function (ang, len, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(R, R); c.lineTo(R + Math.cos(ang) * len, R + Math.sin(ang) * len); c.stroke(); };
            hand(h * Math.PI / 6 - Math.PI / 2, 28, 6, '#3d2b1a'); hand(m * Math.PI / 30 - Math.PI / 2, 42, 4, '#3d2b1a');
            c.fillStyle = '#e53935'; c.beginPath(); c.arc(R, R, 4, 0, 6.3); c.fill();
            EGGX.clockTex.needsUpdate = true;
        }
        // 窗：一堵墙，开一个窗洞，窗外有蓝天
        function eggsWindowBuild(scene, x, z, rot) {
            let g = new THREE.Group();
            let pts = [];
            let part = function (w, h, px, py, col) { pts.push({ geo: new THREE.BoxGeometry(w, h, 1.4), col: col, x: px, y: py }); };
            part(7, 12, -6.5, 6, 0xe8d5b5); part(7, 12, 6.5, 6, 0xe8d5b5); part(6, 3, 0, 1.5, 0xe8d5b5); part(6, 3, 0, 10.5, 0xe8d5b5);
            part(6.4, 0.5, 0, 3.1, 0x8d5a2b); part(6.4, 0.5, 0, 8.9, 0x8d5a2b); part(0.5, 6, -3.1, 6, 0x8d5a2b); part(0.5, 6, 3.1, 6, 0x8d5a2b); part(0.3, 6, 0, 6, 0x8d5a2b); part(6, 0.3, 0, 6, 0x8d5a2b);
            g.add(sleepCatMerge(pts));
            let sky = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); sky.position.set(0, 6, -3); g.add(sky);
            let sun = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14), new THREE.MeshBasicMaterial({ color: 0xfff3a0 })); sun.position.set(-1.6, 7.6, -2.95); g.add(sun);
            g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(1.8); scene.add(g);
            let fx = Math.sin(rot), fz = Math.cos(rot);
            return { g: g, x: x, z: z, fx: fx, fz: fz, sky: sky };
        }
        function eggsFlyBy(W, scene) {
            let cat = (typeof sleepCatMake === 'function') ? sleepCatMake(0.55, 0xf0a64a) : null; if (!cat) return null;
            cat.g.children.forEach(function (ch) { if (ch.isSprite) ch.visible = false; });
            let fish = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: sleepCatFishTex(), transparent: true, side: THREE.DoubleSide }));
            W.g.add(cat.g); W.g.add(fish);
            return { cat: cat, fish: fish, t: 0 };
        }
        function eggsMeow() {
            try { sfxPlay([760, 980, 720], 0.28, 0.07, 'sine'); } catch (e) { }
        }
        // 每帧：R 是睡觉猫那一套（见 28-sleepcat.js），p 是玩家位置
        function eggsLobbyTick(R, dt, t, p) {
            if (!p) return;
            let o = R.o, now = EGGX.nowFn ? EGGX.nowFn() : new Date();
            if (!R.eggs) {
                R.eggs = { clock: eggsClockBuild(o.scene, o.clockPos.x, o.clockPos.z), win: eggsWindowBuild(o.scene, o.winPos.x, o.winPos.z, o.winPos.rot), spinAcc: 0, anchor: null, lastYaw: null, still: 0, winT: 0, fly: null, flyCd: 0, sleepT: 0 };
                eggsBindVersion();
            }
            let E = R.eggs;
            // 钟走字，6:07 全场猫一起喵一次
            if (now.getMinutes() !== EGGX.clockMin) { EGGX.clockMin = now.getMinutes(); eggsClockDraw(now); }
            let key = now.getHours() * 60 + now.getMinutes();
            if ((now.getHours() % 12 === 6) && now.getMinutes() === 7 && EGGX.meowMin !== key) {
                EGGX.meowMin = key; R.cats.forEach(function (c) { c.meowT = 1.2; }); eggsMeow(); setTimeout(eggsMeow, 400); achEgg('六点零七');
            }
            R.cats.forEach(function (c) {
                if (c.meowT > 0) { c.meowT -= dt; let k = Math.sin(Math.min(1, (1.2 - c.meowT) / 1.2) * Math.PI); c.head.rotation.x = -0.5 * k; }
            });
            // 原地转 67 圈
            let yaw = camera.rotation.y;
            if (E.lastYaw !== null && E.anchor) {
                let dy = yaw - E.lastYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
                if (Math.hypot(p.x - E.anchor.x, p.z - E.anchor.z) > 3) { E.anchor = { x: p.x, z: p.z }; E.spinAcc = 0; } else E.spinAcc += Math.abs(dy);
            } else E.anchor = { x: p.x, z: p.z };
            E.lastYaw = yaw;
            if (E.spinAcc >= 67 * 2 * Math.PI) { E.spinAcc = 0; eggsDizzy(R, p); }
            if (EGGX.dizzy) eggsDizzyTick(R, dt, t, p);
            // 站着不动 2 分钟，最近的猫走过来一起睡
            if (R.still > 0.3) E.sleepT += dt; else E.sleepT = 0;
            if (E.sleepT > 120 && !EGGX.bud) {
                let best = null, bd = 1e9; R.cats.forEach(function (c) { let d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (d < bd) { bd = d; best = c; } });
                if (best) EGGX.bud = { c: best, tx: p.x + 3.2, tz: p.z + 1.6, done: false };
            }
            if (EGGX.bud && !EGGX.bud.done) {
                let B = EGGX.bud, c = B.c, dx = B.tx - c.g.position.x, dz = B.tz - c.g.position.z, d = Math.hypot(dx, dz);
                if (d > 0.4) { let sp = Math.min(d, 9 * dt); c.g.position.x += dx / d * sp; c.g.position.z += dz / d * sp; c.g.rotation.y = Math.atan2(dx, dz); c.g.position.y = Math.abs(Math.sin(t * 14)) * 0.5; }
                else { B.done = true; c.g.position.y = 0; achEgg('一起睡'); }
            }
            if (!EGGX.bud || EGGX.bud.done) { if (R.still < 0.3) EGGX.bud = null; }
            // 对着窗户站一分钟
            let W = E.win, dx2 = p.x - W.x, dz2 = p.z - W.z, dist = Math.hypot(dx2, dz2);
            let cf = new THREE.Vector3(); camera.getWorldDirection(cf);
            let looking = dist < 14 && dist > 2 && (cf.x * -dx2 + cf.z * -dz2) / (dist * Math.hypot(cf.x, cf.z) || 1) > 0.8 && (dx2 * W.fx + dz2 * W.fz) > 0;
            if (looking && R.still > 0.3) E.winT += dt; else E.winT = 0;
            if (E.winT > 60 && !E.fly) { E.fly = eggsFlyBy(W, o.scene); }
            if (E.fly) {
                let F = E.fly; F.t += dt; let k = F.t / 4.5;
                F.cat.g.position.set(-5 + k * 10, 2.4, -1.8); F.cat.g.rotation.y = Math.PI / 2; F.fish.position.set(-5 + k * 10 + 2.6, 3.4 + Math.sin(F.t * 6) * 0.2, -1.8); F.fish.rotation.y = 0;
                F.cat.legsT = (F.cat.legsT || 0) + dt; F.cat.g.rotation.z = Math.sin(F.t * 16) * 0.12;
                if (k >= 1) { W.g.remove(F.cat.g); W.g.remove(F.fish); E.fly = null; E.winT = -9999; achEgg('看风景'); }
            }
            if (E.winT < 0 && !looking) E.winT = 0;
        }
        function eggsDizzy(R, p) {
            if (EGGX.dizzy) return;
            let grp = new THREE.Group(), stars = [];
            for (let i = 0; i < 67; i++) {
                let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eggsStarTex(), transparent: true, depthWrite: false })); s.scale.set(0.9, 0.9, 1); grp.add(s); stars.push(s);
            }
            let tx = eggsText('晕了', '#fff', 160, 64, 44); tx.scale.set(5, 2, 1); grp.add(tx); tx.position.y = 3.2;
            R.o.scene.add(grp);
            EGGX.dizzy = { grp: grp, stars: stars, t: 5, tx: tx };
            try { sfxPlay([300, 420, 300, 420], 0.5, 0.05, 'triangle'); } catch (e) { }
            achEgg('晕了');
        }
        function eggsDizzyTick(R, dt, t, p) {
            let D = EGGX.dizzy; D.t -= dt;
            let body = R.o.shieldCfg && R.o.shieldCfg.body ? R.o.shieldCfg.body() : null;
            D.grp.position.set(p.x, p.y + 8.5, p.z);
            D.stars.forEach(function (s, i) { let ring = i % 3, a = t * (2.4 + ring * 0.6) + i * 6.283 / 22, r = 2.2 + ring * 0.7; s.position.set(Math.cos(a) * r, Math.sin(a * 0.5 + i) * 0.35 - ring * 0.25, Math.sin(a) * r); s.material.opacity = Math.min(1, D.t); });
            D.tx.material.opacity = Math.min(1, D.t);
            if (body) body.rotation.z = Math.sin(t * 5) * 0.12 * Math.min(1, D.t / 2);
            if (D.t <= 0) { R.o.scene.remove(D.grp); if (body) body.rotation.z = 0; EGGX.dizzy = null; }
        }
        // 版本号连点 7 下变成 6.7.67，3 秒后变回来
        function eggsBindVersion() {
            if (EGGX.verBound) return; let v = document.getElementById('lobby-version'); if (!v) return; EGGX.verBound = true;
            v.style.cursor = 'default';
            v.addEventListener('click', function () {
                if (!hub) return;
                let now = performance.now(); EGGX.verClicks = EGGX.verClicks.filter(function (x) { return now - x < 1500; }); EGGX.verClicks.push(now);
                if (EGGX.verClicks.length >= 7) {
                    EGGX.verClicks = []; let old = v.innerText; v.innerText = '版本 6.7.67';
                    setTimeout(function () { v.innerText = old; }, 3000); achEgg('6.7.67');
                }
            });
        }

        // ── 拍卖厅：场边小桌上有把备用木槌，拿起来走到窗边扔出去，拍卖师再掏一把要你赔 10 元 ──
        // 点赔也不扣钱。不动拍卖本身，什么时候都能玩；扔几次都一样。
        function eggsHallInit(A, S) {
            let E = { held: false, fly: null, ask: false, ui: null, cd: 0, bubT: 0 };
            let table = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 6), new THREE.MeshLambertMaterial({ color: 0x7b4a2d })); table.position.set(-46, 2.25, -60); S.scene.add(table);
            E.table = table; E.prop = eggsGavelMesh(); E.prop.position.set(-46, 5.4, -60); S.scene.add(E.prop);
            E.win = eggsWindowBuild(S.scene, -104, 28, Math.PI / 2);
            let host = S.host || (S.renderer.domElement.parentNode);
            if (host && getComputedStyle(host).position === 'static') host.style.position = 'relative';
            let b = document.createElement('button'); b.type = 'button';
            b.style.cssText = 'position:absolute; left:50%; top:44px; transform:translateX(-50%); z-index:20; display:none; padding:7px 14px; border:2px solid #fff; border-radius:18px; background:#8d5a2b; color:#fff; font:bold 14px system-ui,sans-serif;';
            b.onclick = function () { eggsHallPress(A, S); };
            let q = document.createElement('div'); q.style.cssText = 'position:absolute; left:50%; top:44px; transform:translateX(-50%); z-index:20; display:none; gap:8px; align-items:center; background:rgba(40,25,15,.88); color:#fff; padding:8px 12px; border-radius:14px; font:bold 14px system-ui,sans-serif;';
            q.innerHTML = '<span>拍卖师：赔我 10 元</span>';
            ['赔', '不赔'].forEach(function (t, i) { let bb = document.createElement('button'); bb.type = 'button'; bb.innerText = t; bb.style.cssText = 'padding:5px 12px; border:none; border-radius:10px; background:' + (i ? '#8e8e93' : '#43a047') + '; color:#fff; font:bold 14px system-ui,sans-serif;'; bb.onclick = function () { eggsHallAnswer(A, S, i === 0); }; q.appendChild(bb); });
            host.appendChild(b); host.appendChild(q); E.btn = b; E.q = q; A.egg = E;
        }
        function eggsGavelMesh() {
            let g = new THREE.Group();
            let h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 0.8), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); h.position.y = 2.5; g.add(h);
            let m = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 2.4), new THREE.MeshLambertMaterial({ color: 0x5d4037 })); m.position.y = 5.2; g.add(m);
            g.rotation.z = -0.6; return g;
        }
        function eggsHallPress(A, S) {
            let E = A.egg; if (!E || E.fly || E.ask) return;
            if (!E.held) { E.held = true; E.prop.visible = false; A.me.m.userData.gav = eggsGavelMesh(); A.me.m.add(A.me.m.userData.gav); A.me.m.userData.gav.position.set(5, 9, 4); A.me.m.userData.gav.scale.setScalar(0.6); return; }
            let gv = A.me.m.userData.gav; if (gv) { A.me.m.remove(gv); A.me.m.userData.gav = null; }
            E.held = false;
            let f = eggsGavelMesh(); f.position.set(A.pos.x, 10, A.pos.z); S.scene.add(f);
            E.fly = { m: f, t: 0, x0: A.pos.x, z0: A.pos.z };
            try { sfxPlay([500, 700], 0.2, 0.06, 'triangle'); } catch (e) { }
            achEgg('赔我 10 元');
        }
        function eggsHallAnswer(A, S, pay) {
            let E = A.egg; if (!E) return; E.ask = false; E.q.style.display = 'none';
            let sp = auhBubble(pay ? '谢谢' : '哼'); sp.position.set(0, 34, 0); sp.scale.set(14, 3.5, 1); S.auct.add(sp); E.say = { sp: sp, t: 2 };
            E.back = 1.5;
            try { sfxPlay(pay ? [660, 880] : [300, 240], 0.2, 0.06, 'sine'); } catch (e) { }
        }
        function eggsHallTick(A, S, t, dt) {
            if (!A.egg) eggsHallInit(A, S);
            let E = A.egg, p = A.pos, moving = A.keys && (A.keys.u || A.keys.d || A.keys.l || A.keys.r);
            E.still = moving ? 0 : (E.still || 0) + dt;
            let nearTable = Math.hypot(p.x + 46, p.z + 60) < 14, nearWin = p.x < -78 && Math.abs(p.z - 28) < 22;
            let showB = !E.fly && !E.ask && !A.act && E.still > 0.4 && ((!E.held && nearTable && E.prop.visible) || (E.held && nearWin));
            E.btn.style.display = showB ? 'block' : 'none'; E.btn.innerText = E.held ? '扔出窗外' : '拿起木槌';
            if (E.prop.visible) { E.prop.rotation.y = Math.sin(t * 1.5) * 0.15; }
            if (E.fly) {
                let F = E.fly; F.t += dt; let k = F.t / 1.1;
                F.m.position.set(F.x0 + (-150 - F.x0) * k, 10 + Math.sin(Math.min(1, k) * Math.PI) * 14 - k * k * 10, F.z0 + (28 - F.z0) * Math.min(1, k * 1.3)); F.m.rotation.z -= dt * 14;
                if (k >= 1) { S.scene.remove(F.m); E.fly = null; E.ask = true; E.q.style.display = 'flex'; let sp = auhBubble('我的槌！'); sp.position.set(0, 34, 0); sp.scale.set(14, 3.5, 1); S.auct.add(sp); E.say = { sp: sp, t: 2.5 }; }
            }
            if (E.say) { E.say.t -= dt; if (E.say.t <= 0) { S.auct.remove(E.say.sp); E.say = null; } }
            if (E.back > 0) { E.back -= dt; if (E.back <= 0) { E.prop.visible = true; } }
        }
        function eggsHallStop(A) {
            let E = A && A.egg; if (!E) return;
            [E.btn, E.q].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); });
        }

        // 一圈小星星：打开第 67 个宝箱之类的小庆祝。pos 是世界位置，scene 用全局的
        function eggsStarBurst(pos) {
            let list = [];
            for (let i = 0; i < 14; i++) {
                let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eggsStarTex(), transparent: true, depthWrite: false })); s.scale.set(1.6, 1.6, 1);
                let a = i / 14 * 6.283; s.position.set(pos.x, pos.y - 1, pos.z); scene.add(s); list.push({ s: s, vx: Math.cos(a) * 9, vz: Math.sin(a) * 9, vy: 8, t: 1.1 });
            }
            try { sfxPlay([1040, 1400], 0.3, 0.07, 'sine'); } catch (e) { }
            let last = performance.now();
            (function step() {
                let now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; let alive = false;
                list.forEach(function (q) { if (q.t <= 0) return; q.t -= dt; alive = true; q.s.position.x += q.vx * dt; q.s.position.z += q.vz * dt; q.s.position.y += q.vy * dt; q.vy -= 12 * dt; q.s.material.opacity = Math.max(0, q.t); if (q.t <= 0) scene.remove(q.s); });
                if (alive) requestAnimationFrame(step);
            })();
        }
