        // ════════════════════════════════════════════════════════
        //  猫盾追逃稀有事件（作者 12-25 定）：每局约 2 成概率出 1 个，开局大字提示。
        //   停电：全图变暗，只剩自己身边一圈，140 秒，追捕者也看不远。
        //   多一只追捕者：16 秒，跟着最近的逃生者咬。只在没联机时出，联机里追捕者的位置不同步。
        //   猫罐头雨：地上落一把猫罐头，捡了回满血，130 秒后消失。
        //  联机：事件种类由房间种子定，所有人一样；AI 也照样受影响。
        // ════════════════════════════════════════════════════════
        const NRARE = { chance: 20, darkT: 140, extraT: 16, cansT: 130, canN: 14, extraSpd: 0.65, extraCd: 4, darkSight: 0.3 };
        function nightRareRoll(seed, net) {
            let x = (((seed | 0) * 2654435761) + 40503) >>> 0;
            x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x >>>= 0;
            if (x % 100 >= NRARE.chance) return null;
            let pool = net ? ['dark', 'cans'] : ['dark', 'extra', 'cans'];
            return pool[(x >>> 8) % pool.length];
        }
        // forceKind 给测试用：直接指定事件
        function nightRareStart(forceKind) {
            nightRareStop();
            if (!night || (!forceKind && (night.friendly || gState.tutorial))) return;   // 新手保护局和教程不出事件；测试指定种类时照出
            let net = typeof netOn === 'function' && netOn();
            let kind = forceKind || (net ? nightRareRoll(gState.nightSeed || 1, true) : (Math.random() * 100 < NRARE.chance ? ['dark', 'extra', 'cans'][Math.floor(Math.random() * 3)] : null));
            if (!kind) return;
            night.rare = { kind: kind, t: 0, started: false, dark: false, meshes: [], cans: [], extra: null, el: null, banner: null, seed: (gState.nightSeed || 7) };
        }
        function nightRareDark() { return !!(night && night.rare && night.rare.dark); }
        function nightRareBanner(text, color) {
            let r = night.rare; if (!r) return;
            if (!r.banner) {
                let b = document.createElement('div'); b.id = 'night-rare-banner';
                b.style.cssText = 'position:fixed; left:0; right:0; top:26%; text-align:center; font:900 52px system-ui,sans-serif; letter-spacing:4px; pointer-events:none; z-index:14; opacity:0; text-shadow:0 4px 0 rgba(0,0,0,.55), 0 0 18px rgba(0,0,0,.7);';
                document.body.appendChild(b); r.banner = b;
            }
            let b = r.banner; b.textContent = text; b.style.color = color || '#ffd54f';
            b.style.transition = 'none'; b.style.opacity = '0'; b.style.transform = 'scale(2.2)';
            void b.offsetWidth;
            b.style.transition = 'transform .35s cubic-bezier(.2,1.4,.4,1), opacity .25s'; b.style.opacity = '1'; b.style.transform = 'scale(1)';
            clearTimeout(r.bt); r.bt = setTimeout(function () { b.style.transition = 'opacity .6s'; b.style.opacity = '0'; }, 2200);
        }
        function nightRareMakeCan() {
            let g = new THREE.Group();
            let body = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 6, 14), new THREE.MeshLambertMaterial({ color: 0xcfd8dc, emissive: 0x303a3f }));
            body.position.y = 3; g.add(body);
            let band = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 3, 14), new THREE.MeshLambertMaterial({ color: 0xff8a3d, emissive: 0x6a2a00 }));
            band.position.y = 3; g.add(band);
            let lid = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.7, 14), new THREE.MeshLambertMaterial({ color: 0xeceff1, emissive: 0x404a4f }));
            lid.position.y = 6.2; g.add(lid);
            let ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 6, 12), new THREE.MeshLambertMaterial({ color: 0xeceff1 }));
            ring.rotation.x = Math.PI / 2; ring.position.y = 6.9; g.add(ring);
            let beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
            beam.position.y = 30; g.add(beam); g.userData.beam = beam;
            return g;
        }
        function nightRareOpenCells(n) {
            let seed = night.rare.seed, cells = [];
            let rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
            let tries = 0;
            while (cells.length < n && tries++ < 400) {
                let x = 2 + Math.floor(rnd() * (mSize - 4)), z = 2 + Math.floor(rnd() * (mSize - 4));
                if (!nightWalkable(x, z)) continue;
                if ((gState.machines || []).concat(gState.chairs || []).some(function (o) { return o.x === x && o.z === z; })) continue;
                if (cells.some(function (c) { return Math.abs(c.x - x) + Math.abs(c.z - z) < 4; })) continue;
                cells.push({ x: x, z: z });
            }
            return cells;
        }
        function nightRareTick(dt) {
            let r = night && night.rare; if (!r) return;
            r.t += dt;
            if (!r.started) {
                r.started = true;
                if (r.kind === 'dark') {
                    let el = document.createElement('div'); el.id = 'night-rare-dark';
                    el.style.cssText = 'position:fixed; inset:0; pointer-events:none; z-index:8; opacity:0; transition:opacity 1.2s; background:radial-gradient(circle at 50% 56%, rgba(0,0,0,0) 0, rgba(0,0,0,0) 70px, rgba(0,0,12,.9) 190px, rgba(0,0,10,.97) 100%);';
                    document.body.appendChild(el); r.el = el; setTimeout(function () { el.style.opacity = '1'; }, 30);
                    r.dark = true;
                    nightRareBanner('停电了', '#ffe082');
                    sfxPlay([330, 220, 110, 60], 0.9, 0.12, 'sawtooth');
                } else if (r.kind === 'extra') {
                    nightRareBanner('多了一只追捕者', '#ff8a80');
                    sfxPlay([196, 262, 196, 130], 0.7, 0.12, 'square');
                    let far = null, fd = -1;
                    nightRareOpenCells(30).forEach(function (c) {
                        let dmin = Infinity;
                        night.survivors.forEach(function (a) { dmin = Math.min(dmin, Math.hypot(a.p.x - c.x * TILE, a.p.z - c.z * TILE)); });
                        if (dmin > fd) { fd = dmin; far = c; }
                    });
                    if (far) {
                        let h = { isPlayer: false, remote: false, vault: true, key: 'aiExtra', recover: 0, cd: 2, p: new THREE.Vector3(far.x * TILE, 9, far.z * TILE), mesh: null };
                        h.mesh = nightMakeBody('hunter', true); h.mesh.scale.setScalar(0.92); scene.add(h.mesh); nightSyncMesh(h);
                        r.extra = h; r.meshes.push(h.mesh);
                    }
                } else if (r.kind === 'cans') {
                    nightRareBanner('猫罐头雨', '#ffd54f');
                    sfxPlay([880, 1175, 1568], 0.5, 0.1, 'triangle');
                    nightRareOpenCells(NRARE.canN).forEach(function (c, i) {
                        let m = nightRareMakeCan(); m.position.set(c.x * TILE, 80 + i * 12, c.z * TILE); scene.add(m);
                        r.cans.push({ x: c.x * TILE, z: c.z * TILE, mesh: m, fall: -i * 0.15, done: false }); r.meshes.push(m);
                    });
                }
            }
            if (r.kind === 'dark' && r.dark && r.t > NRARE.darkT) {
                r.dark = false; if (r.el) r.el.style.opacity = '0';
                nightRareBanner('电来了', '#b2ff59'); r.endT = r.t;
            }
            if (r.kind === 'dark' && r.endT && r.t > r.endT + 2 && r.el) { if (r.el.parentNode) r.el.parentNode.removeChild(r.el); r.el = null; }
            if (r.kind === 'extra' && r.extra) {
                let h = r.extra;
                if (r.t > NRARE.extraT) {
                    scene.remove(h.mesh); r.extra = null; nightRareBanner('那只追捕者走了', '#b2ff59');
                } else {
                    let tgt = null, bd = Infinity;
                    night.survivors.forEach(function (a) {
                        if (a.out || a.escaped || a.onChair || a.downed || nightInvisible(a) || !nightSameLevel(h.p, a.p)) return;
                        let d = nightFlatDist(h.p, a.p); if (d < bd) { bd = d; tgt = a; }
                    });
                    h.cd -= dt;
                    if (tgt) {
                        if (nightCanHit(h.p, tgt.p, NIGHT.atkRange) && h.cd <= 0) {
                            let aim = new THREE.Vector3().subVectors(tgt.p, h.p).setY(0).normalize();
                            nightSlashFx(h.p, aim, true);
                            if (tgt.decoy) nightPopDecoy(tgt); else nightDamage(tgt);
                            h.cd = NRARE.extraCd;
                        } else nightMoveToward(h, tgt.p, nightHunterSpeed() * NRARE.extraSpd, dt);
                    }
                    nightSyncMesh(h);
                    if (h.mesh) h.mesh.rotation.y = -(h.faceA || 0) + Math.PI / 2;
                }
            }
            if (r.kind === 'cans') {
                r.cans.forEach(function (c) {
                    if (c.done) return;
                    c.fall += dt;
                    let u = Math.max(0, Math.min(1, c.fall / 1.1));
                    c.mesh.position.y = 80 * (1 - u * u) + (u >= 1 ? Math.sin(r.t * 3 + c.x) * 0.8 : 0);
                    c.mesh.rotation.y += dt * 1.6;
                    if (c.mesh.userData.beam) c.mesh.userData.beam.material.opacity = 0.14 + 0.06 * Math.sin(r.t * 5 + c.x);
                    if (u < 1) return;
                    night.survivors.forEach(function (a) {
                        if (c.done || a.remote || a.out || a.escaped || a.onChair || a.downed || a.hp >= 2) return;
                        if (Math.hypot(a.p.x - c.x, a.p.z - c.z) > 12 || !nightSameLevel(a.p, { y: c.mesh.position.y, x: c.x, z: c.z })) return;
                        a.hp = 2; c.done = true; scene.remove(c.mesh);
                        sfxPlay([660, 880, 1320], 0.35, 0.1, 'triangle');
                        if (a.isPlayer) nightFlash('猫罐头，血回满了');
                        if (typeof nightRefreshFish === 'function') nightRefreshFish();
                    });
                });
                if (r.t > NRARE.cansT) { r.cans.forEach(function (c) { if (!c.done) { c.done = true; scene.remove(c.mesh); } }); }
            }
        }
        function nightRareStop() {
            let r = night && night.rare; if (!r) return;
            (r.meshes || []).forEach(function (m) { scene.remove(m); });
            if (r.el && r.el.parentNode) r.el.parentNode.removeChild(r.el);
            if (r.banner && r.banner.parentNode) r.banner.parentNode.removeChild(r.banner);
            clearTimeout(r.bt);
            night.rare = null;
        }

        // 追逃结束时的成就：逃出去、全抓了、放假、莫名其妙的赢了、一直在修机器
        function nightAchOnEnd() {
            if (!night || night.friendly || night.quit || gState.tutorial) return;
            let sv = night.survivors || [], me = sv[0];
            if (night.side === 'survivor' && me) {
                if (me.escaped) {
                    achBump('nightEsc', 1);
                    if (sv.every(function (q) { return !q.out; }) && !night.myDowned && sv.length > 1) achEgg('莫名其妙的赢了');
                    if (!night.myChased && (night.myFix || 0) >= 1) achEgg('你是真无聊');
                }
            } else if (night.side === 'hunter') {
                if ((night.myHangs || 0) === 0) achEgg('放假');
                if (sv.length > 1 && sv.every(function (q) { return !q.escaped; })) achBump('nightAll', 1);
            }
        }
