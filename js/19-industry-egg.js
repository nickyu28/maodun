        // ── 彩蛋（作者 12-26，docs/easter-eggs.md 第二批 Code2 的 5 个）：只冒字、出声、小动画，不给东西，不影响任何数值，不存档，只真人触发。
        const EG = { curlAt: 0, eat: [], eatAt: -1e9, hot: 0, frizz: 0, tree: null, treeN: 0, apple: null, labPrev: false, miniLast: null, miniN: 0 };
        function egSfx(f, len, peak, ty) { try { if (typeof sfxPlay === 'function') sfxPlay(f, len, peak, ty || 'triangle'); } catch (e) { } }
        // 小特效：贴图精灵，跟着一个相对头顶的位置飘一会儿然后消失
        EG.fx = [];
        EG.tex = {};
        function egTex(kind, text) {
            let ck = kind + '|' + text; if (EG.tex[ck]) return EG.tex[ck];
            let cv = document.createElement('canvas'); cv.width = cv.height = 96; let c = cv.getContext('2d');
            if (kind === 'bubble') {   // 圆气泡，尾巴朝左下指向嘴，里面写字
                c.fillStyle = '#fff'; c.strokeStyle = '#444'; c.lineWidth = 5; c.beginPath(); c.ellipse(52, 38, 40, 30, 0, 0, 7); c.fill(); c.stroke();
                c.beginPath(); c.moveTo(30, 58); c.lineTo(12, 86); c.lineTo(48, 66); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#fff'; c.fillRect(30, 56, 20, 8);
                c.fillStyle = '#222'; c.font = 'bold 34px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 52, 40);
            } else if (kind === 'curl') {   // 小卷
                c.strokeStyle = text || '#8d6e63'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath();
                for (let a = 0; a < Math.PI * 5; a += 0.2) { let r = 4 + a * 3.4; let x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r; if (a === 0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
            } else if (kind === 'star') {
                c.fillStyle = '#ffd740'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 10; i++) { let r = i % 2 ? 14 : 34, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } c.closePath(); c.stroke(); c.fill();
            } else if (kind === 'ring') {
                let g = c.createRadialGradient(48, 48, 10, 48, 48, 46); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(255,245,160,.85)'); g.addColorStop(.85, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
            } else if (kind === 'steam') {
                let g = c.createRadialGradient(48, 48, 2, 48, 48, 40); g.addColorStop(0, 'rgba(255,214,170,.8)'); g.addColorStop(.6, 'rgba(255,170,110,.4)'); g.addColorStop(1, 'rgba(255,150,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
            } else if (kind === 'puff') {
                let g = c.createRadialGradient(48, 48, 4, 48, 48, 44); g.addColorStop(0, 'rgba(205,220,160,.9)'); g.addColorStop(1, 'rgba(205,220,160,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
            } else {   // 大字
                c.fillStyle = '#ffeb3b'; c.strokeStyle = '#b71c1c'; c.lineWidth = 8; c.font = 'bold 60px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(text, 48, 50); c.fillText(text, 48, 50);
            }
            return (EG.tex[ck] = new THREE.CanvasTexture(cv));
        }
        function egFx(kind, text, o) {   // o: { x, y, z（相对头顶）, vx, vy, vz, size, life, grow }
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: egTex(kind, text), transparent: true, depthTest: false })); sp.renderOrder = 6;
            scene.add(sp); EG.fx.push({ s: sp, t: 0, o: Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0.4, vz: 0, size: 0.8, life: 1.5, grow: 0 }, o || {}) }); return sp;
        }
        function egFxTick(dt) {
            EG.fx = EG.fx.filter(function (f) {
                f.t += dt; let o = f.o; if (f.t >= o.life || (!o.abs && (!ind || !ind.p))) { scene.remove(f.s); f.s.material.dispose(); return false; }
                let sz = o.size * (1 + o.grow * f.t); f.s.scale.set(sz, sz, 1);
                if (o.abs) f.s.position.set(o.x + o.vx * f.t, o.y + o.vy * f.t, o.z + o.vz * f.t); else f.s.position.set(ind.p.x + o.x + o.vx * f.t, ind.p.y + 2.3 + o.y + o.vy * f.t, ind.p.z + o.z + o.vz * f.t);
                f.s.material.opacity = Math.min(1, (o.life - f.t) * 2.5, f.t * 6 + 0.3); return true;
            });
        }
        // 毛卷了：身上长出一簇一簇的小卷毛（一团小球），像泰迪；恢复时拿掉
        function egWool(on) {
            if (EG.wool) { if (EG.wool.parent) EG.wool.parent.remove(EG.wool); EG.wool.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); EG.wool = null; }
            if (!on || !ind || !ind.me) return;
            let g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0x5d3a1f }), sp = [[0, 13.2, 0], [-2.4, 12.6, 0.5], [2.4, 12.6, 0.5], [-4.6, 11.2, 0], [4.6, 11.2, 0], [-5.4, 6, 0], [5.4, 6, 0], [-5.4, 3, 1], [5.4, 3, 1], [0, 7.2, -5.4], [2.5, 4, -5.4], [-2.5, 5.5, -5.4]];
            sp.forEach(function (q) { for (let i = 0; i < 3; i++) { let m = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.4, 6, 12), mat); m.position.set(q[0] + Math.cos(i * 2.1) * 0.9, q[1] + Math.sin(i * 2.7) * 0.8, q[2] + Math.sin(i * 1.7) * 0.7); m.rotation.set(i * 1.3 + q[0], i * 0.9, i * 2.1); g.add(m); } });
            ind.me.add(g); EG.wool = g;
        }
        // 1 吃撑了：一口气（90 秒内）吃到第 7 个，打个嗝，冒"撑了"
        function egEat() {
            let t = performance.now() / 1000; EG.eat = EG.eat.filter(function (x) { return t - x < 90; }); EG.eat.push(t);
            if (EG.eat.length >= 7 && t - EG.eatAt > 120) { EG.eatAt = t; EG.eat = []; indFlash('撑了'); try { indAch('e_full'); } catch (e) { } egSfx([150, 95], 0.45, 0.07, 'sawtooth'); ind.egBelch = 0.9; egFx('bubble', '嗝！', { x: 0.7, vy: 0.12, size: 1.7, life: 2.8, y: 0.3 }); for (let i = 0; i < 4; i++) egFx('puff', '', { x: 0.3 + i * 0.15, y: -0.9 + i * 0.1, vx: 0.5, vy: 0.2, size: 0.5 + i * 0.15, life: 1.0, grow: 0.8 }); }
        }
        // 2 对着熔炉站 67 秒：猫毛变卷，过 15 秒恢复；3 实验室：6 个一样的设备再加一个别的，闪一下；4 荒野苹果
        function egTick(dt) {
            if (!ind || ind.paused || ind.dead) return;
            if (ind.egBelch > 0) { ind.egBelch -= dt; if (ind.me) { let k = 1 + 0.3 * Math.sin(Math.min(1, (0.9 - ind.egBelch) / 0.9) * Math.PI); ind.me.scale.set(0.2 * k, 0.2, 0.2 * k); if (ind.egBelch <= 0) ind.me.scale.setScalar(0.2); } }
            let hot = false; try { hot = ind.where === 'base' && indCooks().some(function (c) { return c.C && c.C.temp > 100 && Math.hypot(ind.p.x - c.x, ind.p.z - c.z) < 3.5; }); } catch (e) { }
            EG.hot = hot ? EG.hot + dt : 0;
            if (EG.hot >= 67 && !(EG.frizz > 0)) { EG.frizz = 15; EG.hot = 0; indFlash('毛有点卷了'); try { indAch('e_curl'); } catch (e) { } EG.curlAt = 0; egWool(true); }
            if (EG.frizz > 0) {
                EG.frizz -= dt; EG.curlAt -= dt; if (EG.curlAt <= 0 && EG.frizz > 1) { EG.curlAt = 0.55; for (let i = 0; i < 2; i++) egFx('star', '', { x: (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.5), y: 0.1, vy: 0.8 + Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.3, size: 0.14, life: 1.2, tint: 1 }); egFx('steam', '', { x: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.3), y: 0.3, z: (Math.random() - 0.5) * 0.4, vy: 0.9, vx: (Math.random() - 0.5) * 0.2, size: 0.5, grow: 0.6, life: 1.6 }); } if (ind.me && !(ind.egBelch > 0)) { let t = performance.now() / 1000, on = EG.frizz > 0; ind.me.scale.set(0.2 * (on ? 1.1 + 0.05 * Math.sin(t * 16) : 1), 0.2, 0.2 * (on ? 1.1 + 0.05 * Math.cos(t * 16) : 1)); if (!on) { ind.me.scale.setScalar(0.2); egWool(false); } }
            }
            egFxTick(dt);
            let A = EG.apple; if (A) {
                A.t += dt; let f = Math.max(0, Math.min(1, A.t / 0.7)), y = ind.p.y + 6 - f * (6 - 1.6);
                A.m.position.set(ind.p.x, y, ind.p.z);
                if (A.t >= 0.7 && !A.hit) { A.hit = 1; egSfx([180, 120], 0.2, 0.08, 'sine'); indFlash('咚，一个苹果'); A.b = egBulb(); egFx('word', '咚', { y: 0.5, vy: 0.5, size: 1.5, life: 1.1 }); for (let i = 0; i < 6; i++) { let a = i * Math.PI / 3; egFx('star', '', { x: Math.cos(a) * 0.2, z: Math.sin(a) * 0.2, y: 0.1, vx: Math.cos(a) * 1.6, vz: Math.sin(a) * 1.6, vy: 0.9, size: 0.45, life: 0.9 }); } EG.squash = 0.35; }
                if (EG.squash > 0) { EG.squash -= dt; if (ind.me) { let q = Math.sin(Math.max(0, EG.squash) / 0.35 * Math.PI); ind.me.scale.set(0.2 * (1 + 0.25 * q), 0.2 * (1 - 0.35 * q), 0.2 * (1 + 0.25 * q)); if (EG.squash <= 0) ind.me.scale.setScalar(0.2); } }
                if (A.b) { let bt = A.t - 0.9; A.b.visible = bt > 0 && A.t < 4.2; A.b.position.set(ind.p.x, ind.p.y + 2.5 + Math.min(0.3, Math.max(0, bt)) * 0.6, ind.p.z); let sz = 1.4; A.b.scale.set(sz, sz, 1); let fl = bt > 0.15 && bt < 0.6 ? (Math.floor((bt - 0.15) / 0.15) % 2 === 1 ? 0.12 : 1) : 1; A.b.material.opacity = fl; /* 亮之前闪两下 */ if (A.t >= 4.2) { scene.remove(A.b); A.b = null; } }
                if (A.t > 1.6) { A.m.position.y = ind.p.y + 0.1; A.m.position.x += 0.5; A.m.position.z += 0.3; }
                if (A.t > 5) { scene.remove(A.m); if (A.b) scene.remove(A.b); EG.apple = null; }
            }
        }
        // 4 荒野：在同一棵树下睡 3 晚，早上掉一个苹果砸头，不扣血
        function egSleep() {
            if (!ind || !ind.wildMode) return;
            let best = null, bd = 4; (ind.nodes || []).forEach(function (n) { if (n.tree && !n.dead) { let d = Math.hypot(n.x - ind.p.x, n.z - ind.p.z); if (d < bd) { bd = d; best = n; } } });
            if (!best) { EG.tree = null; EG.treeN = 0; return; }
            let key = Math.round(best.x) + ',' + Math.round(best.z);
            EG.treeN = EG.tree === key ? EG.treeN + 1 : 1; EG.tree = key;
            if (EG.treeN >= 3) {
                EG.treeN = 0; axGive('wild', 'w_egg');
                let m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd32f2f })); scene.add(m);
                let st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), new THREE.MeshLambertMaterial({ color: 0x5d4037 })); st.position.y = 0.3; m.add(st);
                EG.apple = { m: m, t: -0.6, hit: 0 };
            }
        }
        // 头上的电灯泡：画出来的，不用 emoji
        function egBulb() {
            let cv = document.createElement('canvas'); cv.width = cv.height = 96; let c = cv.getContext('2d');
            let g = c.createRadialGradient(48, 38, 4, 48, 38, 44); g.addColorStop(0, 'rgba(255,245,157,.9)'); g.addColorStop(1, 'rgba(255,245,157,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
            c.strokeStyle = '#ffd54f'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { let a = -Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(48 + Math.cos(a) * 30, 38 + Math.sin(a) * 30); c.lineTo(48 + Math.cos(a) * 40, 38 + Math.sin(a) * 40); c.stroke(); }
            c.fillStyle = '#fff59d'; c.strokeStyle = '#5d4037'; c.lineWidth = 4; c.beginPath(); c.arc(48, 36, 19, 0, 7); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(48, 36, 13, 3.4, 4.5); c.stroke();
            c.fillStyle = '#fff59d'; c.beginPath(); c.moveTo(38, 48); c.lineTo(58, 48); c.lineTo(55, 62); c.lineTo(41, 62); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#757575'; c.fillRect(39, 62, 18, 5); c.fillRect(41, 67, 14, 5); c.fillStyle = '#424242'; c.fillRect(44, 72, 8, 4); c.strokeStyle = '#424242'; c.lineWidth = 1.5; c.strokeRect(39, 62, 18, 5); c.strokeRect(41, 67, 14, 5); c.strokeStyle = '#ff8f00'; c.lineWidth = 2; c.beginPath(); c.moveTo(43, 48); c.lineTo(43, 38); c.lineTo(48, 42); c.lineTo(53, 38); c.lineTo(53, 48); c.stroke();
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return sp;
        }
        function egLabSparks() {
            (lab.devs || []).slice(0, 40).forEach(function (d) {
                egFx('ring', '', { abs: 1, x: d.x, y: 0.9, z: d.z, vy: 0.3, size: 1.0, grow: 1.6, life: 0.9 });
                for (let i = 0; i < 4; i++) { let a = Math.random() * 6.28; egFx('star', '', { abs: 1, x: d.x, y: 1.0, z: d.z, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, vy: 0.8 + Math.random() * 0.8, size: 0.28, life: 0.9 }); }
            });
        }
        function egLab(dt) {
            egFxTick(dt);
            if (!lab || !lab.devs) return;
            let c = {}; lab.devs.forEach(function (d) { c[d.ty] = (c[d.ty] || 0) + 1; });
            let on = Object.keys(c).some(function (k) { return c[k] >= 6; }) && Object.keys(c).length >= 2 && lab.devs.length >= 7;
            if (on && !EG.labPrev) {
                let o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:55;background:#fff;opacity:.22;pointer-events:none;transition:opacity .6s;'; document.body.appendChild(o);
                setTimeout(function () { o.style.opacity = '0'; }, 30); setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 800);
                egSfx([880, 1320, 1760], 0.35, 0.05, 'sine'); axGive('lab', 'l_egg'); egLabSparks(); try { labFlash('设备一起眨了眼'); } catch (e) { }
            }
            EG.labPrev = on;
        }
        // 5 小游戏：连着打开同一个 6 次，第 7 次换了别的，进去冒"换口味了"
        function egMini(id) {
            if (id === EG.miniLast) { EG.miniN++; return; }
            let show = EG.miniLast !== null && EG.miniN >= 6; EG.miniLast = id; EG.miniN = 1;
            if (!show) return;
            setTimeout(function () {
                let o = document.createElement('div'); o.textContent = '换口味了';
                o.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:200;padding:8px 20px;border-radius:20px;background:rgba(30,30,50,.85);color:#fff;font:700 20px system-ui,sans-serif;pointer-events:none;transition:opacity .7s;';
                document.body.appendChild(o); try { if (!localStorage.getItem('TH_egg_mini')) { localStorage.setItem('TH_egg_mini', '1'); o.textContent = '换口味了　成就：换口味了'; } } catch (e) { }
                setTimeout(function () { o.style.opacity = '0'; }, 1600); setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 2400);
            }, 500);
        }
