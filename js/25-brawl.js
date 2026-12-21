        // ══════════════════════════════════════════════════════════
        //  对战丑版（作者 12-21）：悬空大台子加几块小浮台，4 只猫各 100 血、3 条命。
        //  血越少被打得飞越远，飞出台子或血到 0 少一条命，最后活着的赢。
        //  灵感来自任天堂的大乱斗，只借"打飞出场"这一个玩法。
        //  入口只在网址带 ?proto=1 时出现。先不做菜单、商店、选角色、道具、联机、存档、奖励。
        //  复用 16-modes.js 的 nm 框架（推推乐那套）：猫盾身体、移动跳跃、击退、第三人称镜头。
        // ══════════════════════════════════════════════════════════
        const BRAWL = {
            hp: 100, lives: 3, time: 240,
            speed: 38, jumpV: 46, gravity: 150,
            lightRange: 11, lightDmg: 7, lightKb: 38, lightCd: 0.38,
            heavyMin: 0.3, heavyMax: 1.2, heavyDmg: 18, heavyKb: 95, heavyCd: 0.9,
            dodgeT: 0.45, dodgeCd: 1.1, dodgeV: 120, invulnRespawn: 2,
            floor: -70
        };
        // 台子：[中心 x, 中心 z, 半宽, 半深, 顶面高度]
        const BRAWL_PLATS = [
            { x: 0, z: 0, hw: 48, hd: 26, y: 0, big: true },
            { x: -34, z: 0, hw: 11, hd: 9, y: 16 },
            { x: 34, z: 0, hw: 11, hd: 9, y: 16 },
            { x: 0, z: 0, hw: 10, hd: 8, y: 32 }
        ];
        function brawlBarTex(a) {
            let c = a.barCv || (a.barCv = document.createElement('canvas'));
            c.width = 128; c.height = 24;
            let g = c.getContext('2d');
            g.clearRect(0, 0, 128, 24);
            g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 128, 14);
            let k = Math.max(0, a.hp) / BRAWL.hp;
            g.fillStyle = k > 0.5 ? '#66bb6a' : (k > 0.25 ? '#ffa726' : '#ef5350');
            g.fillRect(2, 2, 124 * k, 10);
            for (let i = 0; i < BRAWL.lives; i++) {
                g.fillStyle = i < a.lives ? '#ffd54f' : 'rgba(255,255,255,.2)';
                g.beginPath(); g.arc(46 + i * 18, 19, 4, 0, 6.3); g.fill();
            }
            return c;
        }
        function brawlBarUpdate(a) {
            let key = Math.ceil(a.hp) + ':' + a.lives;
            if (a.barKey === key) return;
            a.barKey = key;
            brawlBarTex(a);
            if (a.bar) a.bar.material.map.needsUpdate = true;
        }
        function brawlRespawn(g, a) {
            let sp = [-30, -10, 10, 30][a.idx % 4];
            a.p.set(sp * 0.6, 22, 0); a.vy = 0; a.kx = 0; a.kz = 0; a.mvx = 0; a.mvz = 0;
            a.hp = BRAWL.hp; a.invT = BRAWL.invulnRespawn; a.airJ = 0; a.stunT = 0; a.chargeT = 0;
            a.mesh.visible = true;
        }
        function brawlLoseLife(g, a, why) {
            if (a.out) return;
            a.lives--;
            nmBurst(a.p.x, Math.max(a.p.y, -10), a.p.z, 0xff7043);
            let by = (a.lastHitBy !== undefined && g.clock - (a.lastHitT || -99) < 5) ? g.actors[a.lastHitBy] : null;
            if (by && by !== a) by.kills++;
            if (a.isPlayer) blazeFlash(a.lives > 0 ? (why + '，还有 ' + a.lives + ' 条命') : '你出局了');
            else if (by && by.isPlayer) blazeFlash('把 ' + a.name + ' 打飞了！');
            if (a.lives <= 0) { nmOut(a, why); return; }
            brawlRespawn(g, a);
        }
        function brawlHit(g, a, b, dmg, kb, hop) {
            if (!b || b.out || b.invT > 0 || b.dodgeT > 0) return false;
            b.hp -= dmg;
            let dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz) || 1;
            // 血越少越容易飞出去：满血 ×1，快没血 ×3.4
            let fly = 1 + (1 - Math.max(0, b.hp) / BRAWL.hp) * 2.4;
            nmKnock(b, dx / d * kb * fly, dz / d * kb * fly, a, hop * (0.7 + fly * 0.35));
            nmStun(b, 0.18, a);
            nmBurst(b.p.x, b.p.y, b.p.z, kb > 60 ? 0xff7043 : 0xffffff);
            return true;
        }
        NM_DEFS.brawl = {
            sky: 0x1a237e, fog: 0.0009, speed: BRAWL.speed, jumpV: BRAWL.jumpV, gravity: BRAWL.gravity, airJumps: 1,
            camBack: 40, camUp: 22, actLabel: '打', itemLabel: '闪', fxY: 0, actHold: true, charge: BRAWL.heavyMax,
            solo: true, noCoins: true,
            count: function () { return 4; },
            build: function (g) {
                g.platMeshes = [];
                BRAWL_PLATS.forEach(function (p, i) {
                    let top = new THREE.MeshLambertMaterial({ color: p.big ? 0x66bb6a : 0x42a5f5 }), side = new THREE.MeshLambertMaterial({ color: p.big ? 0x6d4c41 : 0x5c6bc0 });
                    let th = p.big ? 10 : 4;
                    let m = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2, th, p.hd * 2), [side, side, top, side, side, side]);
                    m.position.set(p.x, p.y - th / 2, p.z); nmAdd(m);
                    let rim = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2 + 0.6, 0.5, p.hd * 2 + 0.6), new THREE.MeshBasicMaterial({ color: p.big ? 0xc5e1a5 : 0x90caf9 }));
                    rim.position.set(p.x, p.y + 0.05, p.z); nmAdd(rim);
                });
                // 远处飘着的星星，当背景
                for (let i = 0; i < 90; i++) {
                    let s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
                    let ang = Math.random() * 6.28, r = 220 + Math.random() * 120;
                    s.position.set(Math.cos(ang) * r, Math.random() * 160 - 40, Math.sin(ang) * r); nmAdd(s);
                }
            },
            initActor: function (g, a) {
                a.hp = BRAWL.hp; a.lives = BRAWL.lives; a.invT = 0; a.dodgeT = 0; a.dodgeCd = 0; a.airJ = 0;
                let cv = brawlBarTex(a);
                let tex = new THREE.CanvasTexture(cv);
                a.bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
                a.bar.scale.set(11, 2.06, 1); a.bar.position.y = 20;
                a.mesh.add(a.bar);
            },
            spawns: function (g, n) {
                let xs = [-30, -10, 10, 30], out = [];
                for (let i = 0; i < n; i++) out.push({ x: xs[i % 4], z: 0, y: 0, facing: i < 2 ? 1.57 : -1.57 });
                return out;
            },
            camYaw: function (g) { return g.me.facing + Math.PI; },
            groundAt: function (g, x, z, prevY) {
                let best = -1e9;
                BRAWL_PLATS.forEach(function (p) {
                    if (Math.abs(x - p.x) <= p.hw && Math.abs(z - p.z) <= p.hd && p.y <= prevY + 0.8 && p.y > best) best = p.y;
                });
                return best;
            },
            act: function (g, a, charged) {
                let c = charged || 0, heavy = c >= BRAWL.heavyMin;
                let k = heavy ? Math.min(1, c / BRAWL.heavyMax) : 0;
                a.actCd = heavy ? BRAWL.heavyCd : BRAWL.lightCd; a.gestureT = 0.3;
                let fx = Math.sin(a.facing), fz = Math.cos(a.facing);
                a.kx += fx * (heavy ? 30 : 14); a.kz += fz * (heavy ? 30 : 14);
                let rng = BRAWL.lightRange + (heavy ? 3 : 0);
                g.actors.forEach(function (b) {
                    if (b === a || b.out) return;
                    let dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz);
                    if (d > rng || d < 0.01 || Math.abs(b.p.y - a.p.y) > 9) return;
                    if ((dx / d) * fx + (dz / d) * fz < 0.25) return;
                    if (heavy) brawlHit(g, a, b, BRAWL.heavyDmg * (0.6 + k * 0.8), BRAWL.heavyKb * (0.6 + k * 0.7), 26);
                    else brawlHit(g, a, b, BRAWL.lightDmg, BRAWL.lightKb, 12);
                });
            },
            useItem: function (g, a) {   // 闪避：往前冲一小段，这段时间不挨打
                if (a.dodgeCd > 0 || a.dodgeT > 0) return;
                a.dodgeT = BRAWL.dodgeT; a.dodgeCd = BRAWL.dodgeCd;
                a.kx += Math.sin(a.facing) * BRAWL.dodgeV; a.kz += Math.cos(a.facing) * BRAWL.dodgeV;
            },
            ai: function (g, a, dt) {
                let w = { x: 0, z: 0, jump: false, act: false, held: false, item: false };
                a.aiT -= dt;
                // 掉在台子外面：往中间飞，二段跳救场
                let onAny = g.def_ground ? g.def_ground(a) > -1e8 : true;
                if (a.p.y < -4 || !onAny) {
                    let d = Math.hypot(a.p.x, a.p.z) || 1;
                    w.x = -a.p.x / d; w.z = -a.p.z / d;
                    if (a.p.y < -4 && (a.vy < 0 || a.airJ === 0) && Math.random() < dt * 6) w.jump = true;
                    return w;
                }
                let t = nmNearest(a);
                if (!t) return w;
                let dx = t.b.p.x - a.p.x, dz = t.b.p.z - a.p.z, d = t.d || 1;
                w.x = dx / d; w.z = dz / d;
                if (t.b.p.y > a.p.y + 8 && Math.random() < dt * 3) w.jump = true;   // 对手在上面，跳上去
                if (a.aiHold > 0) { a.aiHold -= dt; w.held = true; }
                else if (a.aiT <= 0 && d < BRAWL.lightRange + 1 && nmFacingDot(a, t.b) > 0.5 && a.actCd <= 0) {
                    a.aiHold = Math.random() < 0.35 ? 0.5 + Math.random() * 0.6 : 0.03; a.aiT = 0.35 + Math.random() * 0.5; w.held = true;
                }
                if (a.hp < 40 && d < 10 && a.dodgeCd <= 0 && Math.random() < dt * 1.2) w.item = true;
                return w;
            },
            tick: function (g, dt) {
                g.def_ground = function (a) { return NM_DEFS.brawl.groundAt(g, a.p.x, a.p.z, a.p.y + 40) > -1e8 ? 1 : -1e9; };
                g.actors.forEach(function (a) {
                    if (a.out) return;
                    if (a.invT > 0) { a.invT -= dt; a.mesh.visible = Math.floor(g.clock * 12) % 2 === 0; if (a.invT <= 0) a.mesh.visible = true; }
                    if (a.dodgeT > 0) a.dodgeT -= dt;
                    if (a.dodgeCd > 0) a.dodgeCd -= dt;
                    a.mesh.scale.y = a.dodgeT > 0 ? 0.7 : 1;
                    if (a.hp <= 0 && nmMine(a)) brawlLoseLife(g, a, '被打飞了');
                    brawlBarUpdate(a);
                });
            },
            onFall: function (g, a, why) { brawlLoseLife(g, a, '掉出台子'); },
            fallCheck: function (g, a) { return a.p.y < BRAWL.floor ? '掉出台子' : null; },
            checkEnd: function (g) {
                let alive = g.actors.filter(function (a) { return !a.out; });
                if (alive.length <= 1) return { w: alive.length ? alive[0].idx : -1 };
                if (g.clock >= BRAWL.time) {
                    let best = alive.slice().sort(function (a, b) { return (b.lives - a.lives) || (b.hp - a.hp); })[0];
                    return { w: best.idx, timeUp: 1 };
                }
                return null;
            },
            didWin: function (g, res, me) { return res.w === me.idx; },
            resultTitle: function (g, res, won) { return won ? '你是最后活着的！' : (res.w >= 0 ? g.actors[res.w].name + ' 赢了' : '同归于尽'); },
            resultText: function (g, res) { return (res.timeUp ? '时间到，命多的赢。<br>' : '') + '你打飞了 ' + g.me.kills + ' 次。'; },
            hud: function (g) {
                let m = g.me;
                nmHudText('命 ' + m.lives + '　血 ' + Math.max(0, Math.ceil(m.hp)), '还活着 ' + g.actors.filter(function (a) { return !a.out; }).length + ' 人　' + Math.max(0, Math.ceil(BRAWL.time - g.clock)) + 's' + (m.out ? '　出局了，在观战' : ''));
            }
        };
        MODE_RULES.brawl = { title: '对战', lines: function () { return [
            '4 只猫在悬空的台子上打。血越少，被打得飞越远。',
            kTxt('<b>左键 / E</b> 挥爪，按住攒力，松手打得更狠。<b>空格</b> 跳，空中再按一次二段跳，<b>Q</b> 闪避。', '<b>打</b> 挥爪，按住攒力。<b>跳</b> 可以二段跳。<b>闪</b> 往前冲一下，冲的时候不挨打。'),
            '血到 0 或者掉出台子，少一条命，每人 3 条。最后活着的赢。',
            '灵感来自任天堂的大乱斗。'
        ]; } };
        // 入口：网址带 ?proto=1 才出现
        (function () {
            if (!/[?&]proto=1\b/.test(location.search)) return;
            let add = function () {
                let lobby = document.getElementById('screen-lobby');
                if (!lobby || document.getElementById('btn-proto-brawl')) return;
                let b = document.createElement('button');
                b.id = 'btn-proto-brawl'; b.innerText = '对战 丑版';
                b.style.cssText = 'position:fixed; top:84px; left:50%; transform:translateX(-50%); z-index:50; background:#e53935; color:#fff; border:none; padding:8px 14px; border-radius:6px; font-size:14px;';
                b.onclick = function () { nmBegin('brawl', [{ id: gState.id }], gState.id, Math.floor(Math.random() * 1000000) || 1, {}); };
                lobby.appendChild(b);
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else setTimeout(add, 0);
        })();
