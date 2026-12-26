        // ══════════════ 信号接收器的蓝色路线（H10）══════════════
        // 在 (楼层, x, z) 格子上找路，楼梯按真实走法连：下层的楼梯格只能从开口那一侧进；爬上去到上层的平台；
        // 上层楼梯格靠开口那一侧是楼梯井，从那边走进去会掉到下层台阶上；平台不能直接走回楼梯井那一侧。
        // 路线画成一条连续的管子（一个 mesh），沿着人真正踩的面：过桌子抬到桌面、上楼梯沿台阶面、跳井就竖着往下。
        const HUNT_ROUTE_LIFT = 0.8;   // 管子离脚下表面多高（不插进地面）
        function huntCellKind(f, x, z) {
            let c = maze[f] && maze[f][z] && maze[f][z][x];
            if (!c || c.type === 1) return null;
            if (c.type === 3 && c.stair) return c.stair.base === f ? 'stairLo' : 'stairHi';
            return c.type === 2 ? 'table' : 'floor';
        }
        function huntStairAxis(s) { return s.axis === 'x' ? { dx: s.sign, dz: 0 } : { dx: 0, dz: s.sign }; }
        // 一个节点能走到哪些节点
        function huntRouteNbrs(n) {
            let out = [], k = huntCellKind(n.f, n.x, n.z); if (!k) return out;
            let c = maze[n.f][n.z][n.x];
            if (k === 'stairLo') out.push({ f: n.f + 1, x: n.x, z: n.z, via: 'up' });
            if (k === 'stairHi') out.push({ f: n.f - 1, x: n.x, z: n.z, via: 'down' });
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                let x = n.x + d[0], z = n.z + d[1];
                if (x < 0 || z < 0 || x >= mSize || z >= mSize) return;
                let kn = huntCellKind(n.f, x, z); if (!kn) return;
                if (k === 'stairLo') { let a = huntStairAxis(c.stair); if (d[0] !== -a.dx || d[1] !== -a.dz) return; }   // 只能从开口出去
                if (k === 'stairHi') {   // 平台往井那一侧：走过去会掉下去，只能从平台边上跳过井
                    let a = huntStairAxis(c.stair);
                    if (d[0] === -a.dx && d[1] === -a.dz) { out.push({ f: n.f, x: x, z: z, via: 'leap' }); return; }
                }
                let cn = maze[n.f][z][x];
                if (kn === 'stairLo') { let a = huntStairAxis(cn.stair); if (d[0] !== a.dx || d[1] !== a.dz) return; }  // 只能从开口进
                if (kn === 'stairHi') {
                    let a = huntStairAxis(cn.stair);
                    if (d[0] === a.dx && d[1] === a.dz) { out.push({ f: n.f - 1, x: x, z: z, via: 'well' }); return; }   // 从井那一侧走进去，掉到下层台阶上
                }
                out.push({ f: n.f, x: x, z: z, via: 'walk' });
            });
            return out;
        }
        // floor 给了就只在这一层里找（小地图导航用）
        function huntRouteFind(from, to, floor) {
            let key = function (n) { return (n.f * 64 + n.z) * 64 + n.x; };
            if (!huntCellKind(from.f, from.x, from.z) || !huntCellKind(to.f, to.x, to.z)) return null;
            let prev = {}, q = [{ f: from.f, x: from.x, z: from.z }]; prev[key(from)] = null;
            for (let h = 0; h < q.length; h++) {
                let n = q[h];
                if (n.f === to.f && n.x === to.x && n.z === to.z) {
                    let path = [], cur = n; while (cur) { path.unshift(cur); cur = prev[key(cur)]; } return path;
                }
                huntRouteNbrs(n).forEach(function (m) { if (floor !== undefined && m.f !== floor) return; let k = key(m); if (!(k in prev)) { prev[k] = n; q.push(m); } });
            }
            return null;
        }
        // 楼梯格里沿轴向 t 处的点；side 是横向偏移
        function huntStairPt(s, x, z, t, y, side) {
            let along = s.edge + s.sign * t;
            return s.axis === 'x' ? new THREE.Vector3(along, y, z * TILE + (side || 0)) : new THREE.Vector3(x * TILE + (side || 0), y, along);
        }
        function huntStepTop(s, t) { let i = Math.floor(t / s.depth); i = Math.max(0, Math.min(s.count - 1, i)); return s.base * TILE + s.rise * (i + 1); }
        function huntPlatT(s) { return s.count * s.depth + (TILE - s.count * s.depth) / 2; }
        // 沿台阶面的折线：从 t0 走到 t1（可以往回走），每级台阶的边上竖着上下
        function huntStairWalk(pts, s, x, z, t0, t1) {
            let dir = t1 >= t0 ? 1 : -1, t = t0;
            pts.push(huntStairPt(s, x, z, t, huntStepTop(s, t + dir * 0.01)));
            while (dir > 0 ? t < t1 - 1e-6 : t > t1 + 1e-6) {
                let i = Math.floor(t / s.depth + (dir > 0 ? 1e-6 : -1e-6));
                let nb = dir > 0 ? Math.min(t1, (i + 1) * s.depth) : Math.max(t1, i * s.depth);
                let y = huntStepTop(s, (t + nb) / 2);
                // 竖线永远放在矮的那一级上（t 小的一侧），上楼下楼都不会插进台阶
                pts.push(huntStairPt(s, x, z, nb - 0.05, y));                                                   // 走到这一级的边
                t = nb;
                if (dir > 0 ? t < t1 - 1e-6 : t > t1 + 1e-6) pts.push(huntStairPt(s, x, z, t - 0.05, huntStepTop(s, t + dir * 0.01)));   // 竖着到下一级
            }
        }
        function huntSurfY(f, x, z) { return f * TILE + (huntCellKind(f, x, z) === 'table' ? HUNT_TABLE_H : 0); }
        // 两格交界的中点；toward 'a' 就往 a 那边偏一点点，竖线不会正好压在交界上
        function huntEdgePt(a, b, y, toward) {
            let mx = (a.x + b.x) / 2 * TILE, mz = (a.z + b.z) / 2 * TILE, k = toward === 'a' ? -0.05 : 0.05;
            return new THREE.Vector3(mx + (b.x - a.x) * k, y, mz + (b.z - a.z) * k);
        }
        // 节点序列 → 脚踩的面上的折线
        function huntRoutePoints(path, start) {
            let pts = [];
            let platPt = function (n) { let s = maze[n.f][n.z][n.x].stair; return huntStairPt(s, n.x, n.z, huntPlatT(s), n.f * TILE); };
            let tOn = {};   // 在下层楼梯格里，现在走到了 t 的哪里
            let n0 = path[0], k0 = huntCellKind(n0.f, n0.x, n0.z);
            if (k0 === 'stairHi') pts.push(platPt(n0));
            else if (k0 === 'stairLo') {
                let s = maze[n0.f][n0.z][n0.x].stair;
                let t = Math.max(0.1, Math.min(s.count * s.depth - 0.1, s.sign * ((s.axis === 'z' ? start.z : start.x) - s.edge)));
                pts.push(huntStairPt(s, n0.x, n0.z, t, huntStepTop(s, t))); tOn[0] = t;
            }
            else pts.push(new THREE.Vector3(n0.x * TILE, huntSurfY(n0.f, n0.x, n0.z), n0.z * TILE));   // H25：线走在路正中间，从所在格子的中心起，不从脚下起
            for (let i = 1; i < path.length; i++) {
                let a = path[i - 1], b = path[i], ka = huntCellKind(a.f, a.x, a.z), kb = huntCellKind(b.f, b.x, b.z);
                if (b.via === 'up') {                 // 下层楼梯格 → 爬到上层平台
                    let s = maze[a.f][a.z][a.x].stair;
                    huntStairWalk(pts, s, a.x, a.z, tOn[i - 1] || 0, s.count * s.depth);
                    pts.push(platPt(b));
                } else if (b.via === 'down') {        // 上层平台 → 沿台阶走到底
                    let s = maze[b.f][b.z][b.x].stair;
                    pts.push(huntStairPt(s, b.x, b.z, s.count * s.depth + 0.05, a.f * TILE));
                    huntStairWalk(pts, s, b.x, b.z, s.count * s.depth - 0.05, 0.1); tOn[i] = 0.1;
                } else if (b.via === 'leap') {        // 从平台边上起跳，跳过楼梯井
                    let s = maze[a.f][a.z][a.x].stair, y = a.f * TILE;
                    let take = huntStairPt(s, a.x, a.z, s.count * s.depth + 0.5, y); take.jump = true;
                    pts.push(take);
                    // 落到桌子上：在井这一侧竖着抬到桌面再过去，不斜着穿进桌子
                    let yb = huntSurfY(b.f, b.x, b.z), e = huntEdgePt(a, b, y, yb > y ? 'a' : 'b');
                    pts.push(e); if (yb > y) pts.push(new THREE.Vector3(e.x, yb, e.z));
                    pts.push(new THREE.Vector3(b.x * TILE, yb, b.z * TILE));
                } else if (b.via === 'well') {        // 走到井边，竖着掉到台阶上（从桌子上走过去就是桌面的高度）
                    let s = maze[b.f][b.z][b.x].stair, y = huntSurfY(a.f, a.x, a.z);
                    pts.push(huntEdgePt(a, b, y, 'a'));
                    pts.push(huntStairPt(s, b.x, b.z, 1, y));
                    pts.push(huntStairPt(s, b.x, b.z, 1, huntStepTop(s, 1))); tOn[i] = 1;
                } else {                               // 同层相邻
                    if (ka === 'stairLo') {            // 先沿台阶走回开口那一级
                        let s = maze[a.f][a.z][a.x].stair;
                        if ((tOn[i - 1] || 0) > 0.1) huntStairWalk(pts, s, a.x, a.z, tOn[i - 1], 0.1);
                    }
                    let ya = ka === 'stairHi' ? a.f * TILE : ka === 'stairLo' ? huntStepTop(maze[a.f][a.z][a.x].stair, 0) : huntSurfY(a.f, a.x, a.z);
                    let yb = kb === 'stairHi' ? b.f * TILE : kb === 'stairLo' ? huntStepTop(maze[b.f][b.z][b.x].stair, 0) : huntSurfY(b.f, b.x, b.z);
                    // 高差走不上去（桌子）时，竖线离交界 P_RADIUS+0.5：身子贴不到桌子边，人是在这儿起跳/落地的；
                    // 上下台阶第一级这种走得上去的就在交界上
                    let off = Math.abs(ya - yb) > MAX_STEP_UP ? P_RADIUS + 0.5 : 0;
                    let ux = b.x - a.x, uz = b.z - a.z;   // a→b 方向
                    if (ka === 'stairHi') {            // 从平台下去：先在平台上走到这一侧（要上桌子就停在起跳的地方）
                        let q = platPt(a), e = huntEdgePt(a, b, a.f * TILE, 'a'), s = maze[a.f][a.z][a.x].stair;
                        if (ya <= yb) { e.x -= ux * off; e.z -= uz * off; }
                        pts.push(s.axis === 'x' ? new THREE.Vector3(q.x, q.y, e.z) : new THREE.Vector3(e.x, q.y, q.z));
                    }
                    let ea = huntEdgePt(a, b, ya, 'a'), eb = huntEdgePt(a, b, yb, 'b');
                    // 从侧面上下平台：交界点放在平台那一段（不在井上面）
                    let side = function (n) { let s = maze[n.f][n.z][n.x].stair; return s.axis === 'x' ? a.x === b.x : a.z === b.z; };
                    if (kb === 'stairHi' && side(b)) { let s = maze[b.f][b.z][b.x].stair, q = platPt(b); if (s.axis === 'x') { ea.x = eb.x = q.x; } else { ea.z = eb.z = q.z; } }
                    if (ka === 'stairHi' && side(a)) { let s = maze[a.f][a.z][a.x].stair, q = platPt(a); if (s.axis === 'x') { ea.x = eb.x = q.x; } else { ea.z = eb.z = q.z; } }
                    // 在矮的那一侧竖着上下
                    if (ya <= yb) {
                        let lo = ea.clone(); lo.x -= ux * off; lo.z -= uz * off;
                        pts.push(lo); if (yb > ya) { pts.push(new THREE.Vector3(lo.x, yb, lo.z)); if (off) pts.push(new THREE.Vector3(ea.x, yb, ea.z)); }
                    } else {
                        let lo = eb.clone(); lo.x += ux * off; lo.z += uz * off;
                        if (off) pts.push(new THREE.Vector3(eb.x, ya, eb.z));
                        pts.push(new THREE.Vector3(lo.x, ya, lo.z)); pts.push(lo);
                    }
                    if (kb === 'stairHi') pts.push(platPt(b));
                    else if (kb === 'stairLo') { let s = maze[b.f][b.z][b.x].stair; pts.push(huntStairPt(s, b.x, b.z, 0.1, huntStepTop(s, 0))); tOn[i] = 0.1; }
                    else pts.push(new THREE.Vector3(b.x * TILE, yb, b.z * TILE));
                }
            }
            return pts;
        }
        let huntSignalRoute = { mesh: null, key: '', pts: null, ok: false };
        function huntRouteDispose(r) {
            if (r && r.mesh) { scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); r.mesh = null; }
        }
        function huntRouteMesh(pts, color) {
            let path = new THREE.CurvePath(), len = 0;
            for (let i = 1; i < pts.length; i++) {
                let a = pts[i - 1].clone(), b = pts[i].clone(); a.y += HUNT_ROUTE_LIFT; b.y += HUNT_ROUTE_LIFT;
                if (a.distanceTo(b) < 1e-3) continue;
                path.add(new THREE.LineCurve3(a, b)); len += a.distanceTo(b);
            }
            if (!path.curves.length) return null;
            let geo = new THREE.TubeGeometry(path, Math.max(8, Math.ceil(len / 2)), 0.45, 6, false);
            let m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.85 }));
            m.renderOrder = 2;
            return m;
        }
        function huntPlayerNode() {
            let feet = camera.position.y - 9, f = huntFloorOf(feet);
            let x = Math.floor((camera.position.x + TILE / 2) / TILE), z = Math.floor((camera.position.z + TILE / 2) / TILE);
            if (!huntCellKind(f, x, z) && huntCellKind(f + 1, x, z)) f++;
            return { f: f, x: x, z: z };
        }
        function huntRouteBuild(from, to, start, floor) {
            let path = huntRouteFind(from, to, floor); if (!path) return null;
            return { path: path, pts: huntRoutePoints(path, start) };
        }
        function signalHint(t) {
            let el = document.getElementById('signal-hint');
            if (!el) {
                el = document.createElement('div'); el.id = 'signal-hint';
                el.style.cssText = 'position:absolute; top:58px; left:50%; transform:translateX(-50%); background:rgba(25,118,210,.85); color:#fff; padding:4px 10px; border-radius:6px; font-size:13px; pointer-events:none; z-index:5;';
                (document.getElementById('ui-layer') || document.body).appendChild(el);
            }
            el.innerText = t; el.style.display = t ? 'block' : 'none';
        }
        function signalRouteClear() { huntRouteDispose(huntSignalRoute); huntSignalRoute = { mesh: null, key: '', pts: null, ok: false }; signalHint(''); }
        // 每帧：玩家换了格子或楼层就从当前位置重算（走过的部分就没了）；诅咒期间藏起来，结束后恢复；找不到路就提示几楼、大致方向
        function signalRouteTick(force) {
            let s = gState.signal, it = s && s.mesh;
            if (!it || groundItems.indexOf(it) < 0) { if (huntSignalRoute.key) signalRouteClear(); return; }
            let to = { f: Math.floor(it.position.y / TILE), x: Math.floor((it.position.x + TILE / 2) / TILE), z: Math.floor((it.position.z + TILE / 2) / TILE) };
            let from = huntPlayerNode(), key = [from.f, from.x, from.z, to.f, to.x, to.z].join(',');
            if (force || key !== huntSignalRoute.key) {
                huntRouteDispose(huntSignalRoute);
                let r = huntRouteBuild(from, to, camera.position);
                huntSignalRoute = { mesh: null, key: key, pts: r ? r.pts : null, ok: !!r };
                if (r) { huntSignalRoute.mesh = huntRouteMesh(r.pts, 0x1e88e5); if (huntSignalRoute.mesh) scene.add(huntSignalRoute.mesh); }
            }
            let cursed = gState.debuff && gState.debuff.type === 1;
            if (huntSignalRoute.mesh) huntSignalRoute.mesh.visible = !cursed;
            if (cursed) { signalHint(''); return; }
            if (huntSignalRoute.ok) { signalHint(to.f !== from.f ? '东西在 ' + (to.f + 1) + ' 楼，跟着蓝线走' : ''); return; }
            let dx = it.position.x - camera.position.x, dz = it.position.z - camera.position.z;
            let fw = new THREE.Vector3(); camera.getWorldDirection(fw);
            let ang = Math.atan2(dx, dz) - Math.atan2(fw.x, fw.z); ang = Math.atan2(Math.sin(ang), Math.cos(ang));
            let dirTxt = Math.abs(ang) < Math.PI / 4 ? '前面' : Math.abs(ang) > Math.PI * 3 / 4 ? '后面' : ang > 0 ? '左边' : '右边';
            signalHint('东西在 ' + (to.f + 1) + ' 楼，在你' + dirTxt);
        }

        // ══════════════ 小地图导航（H11）：点小地图/大地图，画一条绿线，只在当前这一层 ══════════════
        // 跟信号接收器的蓝线是两条各管各的线，画法一样；清掉一条不影响另一条
        let huntNavRoute = { mesh: null, key: '', pts: null, to: null };
        function clearFootprints3D() { huntRouteDispose(huntNavRoute); huntNavRoute = { mesh: null, key: '', pts: null, to: null }; currentNavPath = []; }
        function generateFootprintGuide(tx, tz) {
            if (gState.debuff.type === 1) return;
            if (!Number.isFinite(tx) || !Number.isFinite(tz)) return;
            let from = huntPlayerNode(), f = from.f;
            if (tx < 0 || tx >= mSize || tz < 0 || tz >= mSize) return;
            if (!huntCellKind(f, tx, tz)) return;
            clearFootprints3D();
            huntNavRoute.to = { f: f, x: tx, z: tz };
            navRouteTick(true);
        }
        // 每帧：换了格子就从当前位置重算（走过的就没了）；走到了、找不到路就清掉；换了楼层不清，跨楼层接着导航（H25）
        function navRouteTick(force) {
            let to = huntNavRoute.to; if (!to) return;
            let from = huntPlayerNode();
            if (from.f === to.f && from.x === to.x && from.z === to.z) { clearFootprints3D(); return; }
            let key = [from.f, from.x, from.z].join(',');
            if (force || key !== huntNavRoute.key) {
                huntRouteDispose(huntNavRoute);
                // H25：同一层走得到就只走这一层；这一层走不到（要绕别的楼层）或者玩家已经换了楼层，就跨楼层接着导航
                let r = from.f === to.f ? huntRouteBuild(from, to, camera.position, to.f) : null;
                if (!r) r = huntRouteBuild(from, to, camera.position);
                if (!r) { clearFootprints3D(); return; }
                huntNavRoute.key = key; huntNavRoute.pts = r.pts; currentNavPath = r.path;
                huntNavRoute.mesh = huntRouteMesh(r.pts, 0x2ecc71); if (huntNavRoute.mesh) scene.add(huntNavRoute.mesh);
            }
            if (huntNavRoute.mesh) huntNavRoute.mesh.visible = !(gState.debuff && gState.debuff.type === 1);
        }

        function huntDressGround(root, item, size) {
            const old = root.getObjectByName('hunt_loot_model');
            if (old) { root.remove(old); disposeObject(old); }
            const tint = item.c == null ? 0xa169c7 : item.c;
            const dark = 0x384147, light = 0xe1e4cc, brass = 0xe4b570, iron = 0x7f9aab;
            const key = item.n === '猫罐头' ? 'can' : item.n === '鱼骨棒' ? 'fishbone' : item.n === '回家哨' ? 'whistle' : item.n === '挎包' ? 'satchel' : item.n === '外星信号接收器' ? 'dish' : item.n === '能量糖' ? 'candy' : item.id === 'spring' ? 'shoe' : item.type === 'base' || item.n === '皇冠' ? 'crown' :
                item.type === 'potion' || item.chem ? 'bottle' : item.tex;
            const mesh = huntAsset(function ({ part, box, tube, gem, ring }) {
                const ellipse = (c, x, y, z, w, h, d) => part(new THREE.SphereGeometry(0.5, 10, 8).scale(w, h, d), c, x, y, z);
                if (key === 'can') {
                    tube(0xc9d1d6, 0, -0.45, 0, 0.88, 0.88, 1.5);
                    tube(0xe9eef0, 0, 0.32, 0, 0.92, 0.92, 0.14);
                    tube(0xe9eef0, 0, -1.22, 0, 0.92, 0.92, 0.14);
                    tube(0xe0605a, 0, -0.45, 0, 0.9, 0.9, 0.82);
                    gem(0xffffff, 0, -0.45, 0.88, 0.9, 0.42, 0.12);
                    gem(0xffffff, -0.5, -0.45, 0.88, 0.3, 0.3, 0.12);
                    ring(0x9aa4aa, 0, 0.42, 0, 0.32, 0.07, Math.PI / 2);
                } else if (key === 'fishbone') {
                    box(light, 0, -0.5, 0, 2.7, 0.15, 0.15);
                    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) for (const s of [-1, 1]) box(light, x, -0.5, s * 0.36, 0.1, 0.1, 0.76, 0, s * 0.35, 0);
                    gem(light, 1.55, -0.5, 0, 0.9, 0.45, 0.65);
                    gem(dark, 1.72, -0.28, 0.25, 0.14, 0.14, 0.14);
                    for (const s of [-1, 1]) box(light, -1.55, -0.5, s * 0.3, 0.12, 0.12, 0.9, 0, s * 0.5, 0);
                } else if (key === 'whistle') {
                    // 运动哨：圆的哨腔正对着看，左边一个扁的吹口，顶上挂绳圈
                    tube(0xdfe6ea, 0.4, -0.45, 0, 1.0, 1.0, 0.8, Math.PI / 2);
                    tube(0xaeb8bf, 0.4, -0.45, 0.41, 0.72, 0.72, 0.05, Math.PI / 2);
                    gem(0xffffff, 0.4, -0.45, 0.46, 0.5, 0.5, 0.12);
                    box(0xdfe6ea, -1.0, -0.8, 0, 1.9, 0.55, 0.8);
                    box(0x384147, -0.7, -0.5, 0, 0.7, 0.05, 0.5, 0, 0, -0.2);
                    box(tint, -2.0, -0.82, 0, 0.3, 0.6, 0.85);
                    ring(tint, 0.4, 0.75, 0, 0.42, 0.1);
                    ring(tint, 0.4, 1.1, 0, 0.3, 0.08, 0, Math.PI / 2);
                } else if (key === 'satchel') {
                    box(tint, 0, -0.6, 0, 2.4, 1.5, 1.0);
                    box(0xa04400, 0, -0.35, 0.55, 2.5, 0.95, 0.14);
                    box(brass, 0, -0.55, 0.66, 0.38, 0.4, 0.1);
                    ring(dark, 0, 0.1, 0, 1.1, 0.09);
                    box(0xa04400, -1.25, -0.6, 0, 0.12, 1.1, 0.8);
                } else if (key === 'dish') {
                    box(dark, 0, -1.25, 0, 1.6, 0.25, 1.2);
                    tube(iron, 0, -0.8, 0, 0.13, 0.17, 0.9);
                    tube(0xdfe6ea, 0, -0.1, 0.1, 1.35, 0.25, 0.6, -0.6, 0, 0);
                    tube(0x8ed9db, 0, -0.02, 0.18, 1.2, 0.2, 0.5, -0.6, 0, 0);
                    box(iron, 0, 0.55, 0.9, 0.09, 0.09, 1.2, 0.5, 0, 0);
                    gem(0xe0605a, 0, 0.78, 1.32, 0.28, 0.28, 0.28);
                    for (let i = 1; i <= 2; i++) ring(tint, 0, 0.78, 1.32, 0.35 * i, 0.04, 0, 0, 0);
                } else if (key === 'candy') {
                    ellipse(tint, 0, -0.5, 0, 1.9, 1.4, 1.4);
                    for (const x of [-0.45, 0, 0.45]) ring(0xffffff, x, -0.5, 0, 0.62, 0.09, 0, Math.PI / 2);
                    for (const s of [-1, 1]) {
                        gem(0xfff4d6, s * 1.45, -0.5, 0, 0.9, 1.0, 0.12, 0, 0, s * 0.5);
                        gem(0xfff4d6, s * 1.45, -0.5, 0, 0.9, 1.0, 0.12, 0, 0, -s * 0.5);
                        box(0xfff4d6, s * 1.0, -0.5, 0, 0.35, 0.3, 0.3);
                    }
                } else if (key === 'cup' || key === 'glass') {
                    tube(brass, 0, -1.30, 0, 0.71, 0.91, 0.37);
                    if (key === 'cup') {
                        tube(brass, 0, -0.80, 0, 0.20, 0.31, 0.72);
                        tube(tint, 0, 0.13, 0, 0.96, 0.35, 1.18);
                        tube(dark, 0, 0.73, 0, 0.75, 0.75, 0.03);
                        ring(brass, 0, 0.75, 0, 0.91, 0.087, Math.PI / 2);
                        for (const s of [-1, 1]) ring(brass, s * 0.79, 0.20, 0, 0.48, 0.15);
                    } else {
                        tube(tint, 0, -0.49, 0, 0.16, 0.64, 1.33);
                        tube(tint, 0, 0.76, 0, 0.64, 0.16, 1.17);
                        tube(brass, 0, 1.40, 0, 0.91, 0.71, 0.19);
                        for (const x of [-0.68, 0.68]) box(dark, x, 0.03, 0, 0.09, 2.62, 0.13);
                    }
                } else if (key === 'apple') {
                    const fruit = item.n === '金苹果' ? 0xe9a936 : tint;
                    for (const x of [-0.29, 0.29]) ellipse(fruit, x, -0.21, 0, 1.98, 2.16, 2.07);
                    box(0x795337, 0.03, 1.00, 0, 0.14, 0.63, 0.15, 0.12, 0, -0.15);
                    gem(0x88a36a, 0.38, 1.13, 0.08, 0.84, 0.24, 0.48, 0, 0, 0.25);
                } else if (key === 'book') {
                    box(dark, -0.98, -0.81, 0, 0.36, 1.04, 2.82);
                    box(light, 0.10, -0.79, 0, 2.09, 0.70, 2.60);
                    for (const y of [-1.24, -0.28]) box(tint, 0, y, 0, 2.45, 0.20, 2.88);
                    box(brass, 0.03, -0.14, 0, 0.26, 0.10, 2.14);
                    gem(dark, 0.03, -0.10, 0, 0.75, 0.15, 0.78);
                } else if (key === 'sword' || key === 'wep') {
                    box(dark, 0, -1.08, 1.05, 0.24, 0.27, 0.96);
                    gem(brass, 0, -1.06, 1.53, 0.48, 0.44, 0.31);
                    box(brass, 0, -1.02, 0.57, 1.20, 0.24, 0.22);
                    if (key === 'sword') gem(tint, 0, -0.98, -0.62, 0.79, 0.43, 2.76);
                    else {
                        box(iron, 0, -1.04, -0.26, 0.25, 0.23, 1.48);
                        for (const x of [-0.35, 0, 0.35]) gem(light, x, -1.02, -1.12, 0.26, 0.19, 1.16);
                    }
                } else if (key === 'scepter') {
                    // 红心权杖：一根长杖，顶上一颗红心，杖头有金环
                    const hp = [[0, -0.98], [-1.17, -0.24], [-1.21, 0.29], [-0.81, 0.63], [-0.37, 0.65], [0, 0.40], [0.37, 0.65], [0.81, 0.63], [1.21, 0.29], [1.17, -0.24]];
                    const hshape = new THREE.Shape(hp.map(p => new THREE.Vector2(...p)));
                    const hl = { depth: 0.28, bevelSegments: 1, bevelThickness: 0.05, bevelSize: 0.07 };
                    box(brass, 0, -1.0, 0.45, 0.3, 0.3, 2.9);
                    gem(brass, 0, -1.0, -1.0, 0.5, 0.42, 0.34);
                    gem(brass, 0, -1.0, 1.95, 0.34, 0.3, 0.34);
                    part(new THREE.ExtrudeGeometry(hshape, hl).scale(0.85, 0.85, 0.85).rotateX(-0.65), tint, 0, -0.78, -1.62);
                    gem(light, -0.2, -0.62, -1.75, 0.2, 0.12, 0.2);
                } else if (key === 'cat_shield' || key === 'heart') {
                    const points = key === 'heart' ? [[0, -0.98], [-1.17, -0.24], [-1.21, 0.29], [-0.81, 0.63], [-0.37, 0.65], [0, 0.40],
                        [0.37, 0.65], [0.81, 0.63], [1.21, 0.29], [1.17, -0.24]]
                        : [[0, -1.10], [-0.94, -0.73], [-1.13, -0.28], [-1.05, 1.02], [-0.49, 0.62], [0.49, 0.62], [1.05, 1.02], [1.13, -0.28], [0.94, -0.73]];
                    const shape = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
                    const layers = { depth: 0.28, bevelSegments: 1, bevelThickness: 0.05, bevelSize: 0.07 };
                    part(new THREE.ExtrudeGeometry(shape, layers).rotateX(-0.65), brass, 0, -0.39, 0);
                    part(new THREE.ExtrudeGeometry(shape, layers).scale(0.84, 0.84, 0.26).rotateX(-0.65), tint, 0, -0.22, 0.22);
                    if (key === 'cat_shield') for (const s of [-1, 1]) gem(light, s * 0.34, -0.20, 0.49, 0.21, 0.12, 0.12);
                } else if (key === 'disc' || key === 'watch' || key === 'badge') {
                    tube(dark, 0, -0.88, 0, 1.05, 1.05, 0.32, 0.39);
                    tube(tint, 0, -0.68, 0.07, 0.98, 0.98, 0.18, 0.39);
                    ring(brass, 0, -0.57, 0.11, 1.02, 0.09, -Math.PI / 2 + 0.39);
                    if (key === 'watch') {
                        ring(brass, 0, -0.14, -1.02, 0.25, 0.09, -0.9);
                        box(light, 0, -0.48, -0.06, 0.10, 0.065, 0.93);
                        box(light, 0.28, -0.44, 0.25, 0.63, 0.07, 0.13);
                    } else for (let i = 0; i < 6; i++) {
                        const a = i * Math.PI / 3;
                        gem(i % 2 ? light : brass, Math.cos(a) * 0.63, -0.55 + 0.23 * Math.sin(a), Math.sin(a) * 0.57, 0.38, 0.16, 0.38);
                    }
                } else if (key === 'jade' || key === 'gem') {
                    gem(tint, 0, -0.43, 0, 2.25, 2.23, 2.23, 0.16, 0.2);
                    gem(0xb9e9cf, -0.31, 0.47, 0.12, 0.58, 0.32, 0.58);
                } else if (key === 'crown') {
                    ring(brass, 0, -1.06, 0, 1.02, 0.24, -Math.PI / 2);
                    HUNT_GEMS.forEach(function (g, i) {
                        const a = i * Math.PI / 3, x = 0.98 * Math.sin(a), z = 0.98 * Math.cos(a), filled = item.sock && item.sock[g.id];
                        gem(brass, x, -0.35, z, 0.61, 1.42, 0.58);
                        gem(filled ? g.c : dark, x * 1.06, -0.27, z * 1.06, 0.38, 0.44, 0.37);
                    });
                } else if (key === 'pouch' || key === 'med' || key === 'signal') {
                    ellipse(key === 'med' ? 0xf4dfcc : tint, 0, -0.59, 0, 2.81, 1.75, 2.06);
                    if (key === 'pouch') {
                        box(0x653f32, 0, -0.18, 0, 0.27, 0.17, 2.19);
                        box(brass, 0, -0.32, 1.0, 0.48, 0.37, 0.19);
                        ellipse(0x653f32, 0, 0.34, -0.27, 1.05, 0.24, 0.55);
                    } else if (key === 'med') {
                        box(0xbb4247, 0, 0.10, 0.10, 0.36, 0.22, 1.04);
                        box(0xbb4247, 0, 0.12, 0.10, 1.02, 0.22, 0.34);
                    } else {
                        box(dark, 0.06, -0.06, 0.07, 1.40, 0.27, 0.92);
                        box(0x8ed9db, 0.06, 0.09, 0.07, 1.13, 0.09, 0.68);
                        box(dark, -0.95, 0.19, -0.35, 0.11, 1.31, 0.12, -0.18);
                        tube(brass, -0.95, 0.87, -0.43, 0.13, 0.13, 0.28);
                    }
                } else if (key === 'bottle' || key === 'revive' || key === 'stim') {
                    const r = key === 'stim' ? 0.41 : 0.73;
                    tube(light, 0, -1.22, 0, r, r * 0.90, 0.24);
                    tube(tint, 0, -0.55, 0, r, r, 1.24);
                    tube(light, 0, 0.18, 0, r * 0.52, r, 0.28);
                    tube(dark, 0, 0.55, 0, r * 0.56, r * 0.56, 0.50);
                    tube(light, 0, -0.34, 0, r * 1.014, r * 1.014, 0.24);
                    if (item.id === 'heal') box(0xc24e56, 0, -0.32, r, 0.24, 0.17, 0.06);
                } else if (key === 'fish_chip') {
                    gem(tint, 0.16, -0.8, 0.01, 2.7, 0.9, 1.6);
                    gem(dark, -1.3, -0.82, 0, 1.0, 0.3, 1.7);
                    gem(light, 0.95, -0.45, 0.3, 0.24, 0.24, 0.24);
                } else if (key === 'tree') {
                    tube(0x785945, 0, -1.12, 0, 0.19, 0.28, 0.74);
                    [0.95, 0.77, 0.62].forEach((r, i) => tube(i % 2 ? 0x4e8363 : 0x547f6c, 0, -0.53 + i * 0.57, 0, 0, r, 1.17, 0, 0, 0, 5));
                    gem(tint, 0, 1.25, 0, 0.48, 0.62, 0.43);
                } else if (key === 'carriage') {
                    box(tint, 0, -0.61, 0, 1.83, 0.94, 2.49);
                    ellipse(0x9c5447, 0, 0.03, -0.16, 1.78, 0.83, 1.44);
                    box(light, 0, 0.27, 0.13, 1.39, 0.57, 1.03);
                    for (const x of [-1.01, 1.01]) for (const z of [-0.78, 0.78]) {
                        ring(dark, x, -0.96, z, 0.43, 0.12, 0, Math.PI / 2);
                        box(brass, x, -0.95, z, 0.14, 0.81, 0.17);
                    }
                } else if (key === 'shoe') {
                    for (const x of [-0.5, 0.5]) {
                        box(dark, x, -1.31, 0, 0.79, 0.12, 2.43);
                        tube(iron, x, -1.08, 0.46, 0.29, 0.26, 0.38);
                        ellipse(tint, x, -0.68, -0.02, 0.88, 0.81, 2.45);
                    }
                } else if (key === 'statue') {
                    box(dark, 0, -1.27, 0, 1.78, 0.35, 1.78);
                    gem(tint, 0, -0.31, 0, 1.16, 1.89, 0.90);
                    for (const s of [-1, 1]) gem(brass, s * 0.69, 0.04, 0, 1.28, 0.56, 0.44, 0, 0, s * 0.52);
                    gem(tint, 0, 0.72, 0.29, 0.60, 0.61, 0.74);
                } else {
                    box(dark, 0, -0.75, 0, 2.55, 1.26, 2.34);
                    box(tint, 0, -0.05, 0, 2.48, 0.38, 2.31);
                    for (const x of [-0.73, 0.73]) box(iron, x, -0.77, 0, 0.25, 1.18, 2.43);
                    gem(light, 0, 0.17, 0, 0.78, 0.22, 0.79);
                }
            });
            root.material.visible = false;
            mesh.name = 'hunt_loot_model';
            mesh.scale.setScalar((size || root.geometry.parameters.width || 3) / 3);
            root.add(mesh);
        }
        function huntRarityRing(mesh, color) {
            const size = mesh.geometry.parameters.width || 3;
            const ring = new THREE.Mesh(new THREE.RingGeometry(size * 0.63, size * 0.73, 20),
                new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.76, side: THREE.DoubleSide, depthWrite: false }));
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = -Math.min(1.39, size / 2 - 0.09);
            return ring;
        }

        function tickSignal(dt) {
            let s = gState.signal;
            if (!s.active || s.mesh) return;
            s.timer += dt;
            let bar = document.getElementById('progress-bg');
            if (!actionTarget) { bar.style.display = 'block'; document.getElementById('progress-fill').style.width = Math.min(100, (s.timer / 1.5) * 100) + '%'; }
            if (s.timer < 1.5) return;

            // H13：奖励是造图时按队员预先抽好的（算在这张图的大金上限里）；用完了就出不占上限的紫/金
            let me = Math.max(0, (gState.team || []).findIndex(function (m) { return m.id === gState.id; }));
            let list = huntSignalLoot[me] || [], reward = list[gState.signalN || 0];
            gState.signalN = (gState.signalN || 0) + 1;
            if (!reward) reward = Math.random() < 0.6 / 0.9 ? itemPool.purple[Math.floor(Math.random() * itemPool.purple.length)] : itemPool.gold[Math.floor(Math.random() * itemPool.gold.length)];

            let pos = getHiddenSpawnPos();
            let b = huntGroundMesh(reward);
            b.position.set(pos.fx * TILE, pos.fl * TILE + 1.5, pos.fz * TILE);
            b.userData = { ...reward, isItem: true, vel: new THREE.Vector3(0, 0, 0), fromSignal: true };
            huntItemGlow(b);
            scene.add(b); groundItems.push(b); s.mesh = b;
            signalRouteTick(true);
            if (!actionTarget) bar.style.display = 'none';
        }

        // H20：上方血条、体力条里直接写数字（如 240/300）；带骑士剑时超出原来上限的那一段显示金色
        function huntBarsRender() {
            let max = effectiveMaxHp() || 100, base = huntBaseMax(), hp = Math.max(0, gState.hp);
            let red = Math.min(hp, base), gold = Math.max(0, hp - base);
            let f = document.getElementById('health-fill'), g = document.getElementById('health-gold'), n = document.getElementById('health-num');
            if (f) f.style.width = Math.min(100, red / max * 100) + '%';
            if (g) g.style.width = Math.min(100 - Math.min(100, red / max * 100), gold / max * 100) + '%';
            if (n) n.innerText = Math.floor(hp) + '/' + max;
            let sn = document.getElementById('stamina-num'); if (sn) sn.innerText = Math.floor(stamina) + '/100';
        }
        function updateHUD() {
            pouchViewTick();
            huntBarsRender();
            let currentWeight = invWeight();
            document.getElementById('weight-txt').innerText = currentWeight;

            expandInventory();
            if (openPouch && gState.inv.indexOf(openPouch) < 0) openPouch = null;

            for (let i = 0; i < 3; i++) {
                let hudSlot = document.getElementById('hud-slot-' + i);
                hudSlot.className = 'slot' + slotTierClass(gState.inv[i]) + (gState.selectedSlot === i ? ' selected' : '');
                hudSlot.onclick = function () { selectSlot(i); };
                // 左上角标上 1/2/3，键盘玩的一看就知道按哪个（数字键不再被快捷语抢走了）
                let keyTag = '<span style="position:absolute; top:1px; left:4px; font-size:10px; color:#999;">' + (i + 1) + '</span>';
                hudSlot.style.position = 'relative';
                hudSlot.innerHTML = keyTag + slotLabelHtml(gState.inv[i]);
            }

            const bpHotbarEl = document.getElementById('bp-hotbar-slots'); const bpBackpackEl = document.getElementById('bp-backpack-slots');
            bpHotbarEl.innerHTML = ''; bpBackpackEl.innerHTML = '';

            for (let i = 0; i < gState.maxInv; i++) {
                let slotEl = document.createElement('div');
                slotEl.className = 'slot' + slotTierClass(gState.inv[i]) + (gState.selectedSlot === i ? ' selected' : '');
                slotEl.innerHTML = slotLabelHtml(gState.inv[i]);
                setupSlotDrag(slotEl, 'inv', i);
                slotEl.onclick = function () { pouchToggleFor(gState.inv[i]); if (i <= 2) selectSlot(i); else updateHUD(); };
                if (i < 3) bpHotbarEl.appendChild(slotEl); else bpBackpackEl.appendChild(slotEl);
            }
            renderPouchSlots(pouchRowEl(bpBackpackEl, 'bp-pouch-row'), updateHUD);

            let hint = document.getElementById('bp-repair-hint');
            if (hint) {
                let sel = gState.inv[gState.selectedSlot];
                if (sel && sel.type === 'badge') hint.innerText = `回家哨 ${sel.uses}/${sel.maxUses}　维护费 $${BADGE_REPAIR_COST}　资金 ${HUNT_TEST_MONEY ? '无限' : '$' + gState.money}`;
                else if (sel && sel.type === 'med') hint.innerText = `猫罐头 ${sel.uses}/${sel.maxUses}　维护费 $${(sel.maxUses - sel.uses) * 1000}　资金 ${HUNT_TEST_MONEY ? '无限' : '$' + gState.money}`;
                else hint.innerText = '在快捷栏选中回家哨或猫罐头后可充能维护';
            }
            drawCapacityCircle();
        }

        // U5：挎包的 3 格对应按键 4/5/6（触屏是快捷栏旁边的 3 个小格）。用哪个挎包：手上（快捷栏）选中的是挎包就用它，不然用背包里第一个挎包。
        // 挎包里的东西不能直接用：按键/点小格把那件拿到手上（手上有空格放空格，没有就跟当前手上的对换）。
        function pouchActive() {
            let held = gState.inv[gState.selectedSlot];
            if (gState.selectedSlot >= 0 && gState.selectedSlot <= 2 && isPouch(held)) return held;
            for (let i = 0; i < gState.inv.length; i++) if (isPouch(gState.inv[i])) return gState.inv[i];
            return null;
        }
        function pouchOpen() { return !!pouchActive(); }
        function pouchKeyTake(n) {
            let p = pouchActive();
            if (!p) { blazeFlash('身上没有挎包'); return; }
            if (!pouchBag(p)[n]) { blazeFlash('挎包第 ' + (n + 1) + ' 格是空的'); return; }
            pouchTakeToHand(n, p);
        }

        // 点挎包里第 n 格：放到手上的空格；手上没空格，就跟当前手上这格对换（挎包不能放进挎包）
        function pouchTakeToHand(n, src) {
            src = src || openPouch;
            let bag = pouchBag(src);
            if (!bag || n < 0 || n >= POUCH_SLOTS || !bag[n]) return;
            let cur = gState.selectedSlot >= 0 && gState.selectedSlot <= 2 ? gState.selectedSlot : 0, to = -1;
            if (!gState.inv[cur]) to = cur;
            else for (let i = 0; i < 3; i++) if (!gState.inv[i]) { to = i; break; }
            if (to < 0) {
                if (isPouch(gState.inv[cur])) { blazeFlash('挎包不能放进挎包'); return; }
                to = cur;
            }
            if (isPouch(gState.inv[to])) { blazeFlash('挎包不能放进挎包'); return; }
            let a = bag[n];
            bag[n] = gState.inv[to];
            gState.inv[to] = a;
            selectSlot(to);
            updateHUD();
        }

        function pouchViewTick() {
            let el = document.getElementById('pouch-view'); if (!el) return;
            expandInventory();
            let cells = document.getElementById('pouch-cells');
            let p = isPlaying ? pouchActive() : null;
            if (!isPlaying) huntMergeUiSet(null);
            if (!p) { el.classList.add('hidden'); if (cells) cells.style.display = 'none'; let b0 = document.getElementById('pouch-bar'); if (b0) b0.style.display = 'none'; return; }
            let bag = pouchBag(p);
            // 手上拿着挎包（选中的就是挎包）：快捷栏上方出一排 3 格"假快捷栏"，显示挎包里的东西，点一下拿到手上（跟按 4 / 5 / 6 一样）
            let bar = document.getElementById('pouch-bar'), heldPouch = gState.selectedSlot >= 0 && gState.selectedSlot <= 2 && isPouch(gState.inv[gState.selectedSlot]);
            if (bar) {
                bar.style.display = heldPouch ? 'flex' : 'none';
                if (heldPouch) Array.prototype.forEach.call(bar.children, function (c, n) {
                    let it = bag[n];
                    c.className = 'slot pouch-bar-cell' + slotTierClass(it);
                    c.innerHTML = it ? '<div>' + it.n + '</div>' : '<div style="color:#aaa;">空</div>';
                    if (!c._wired) { c._wired = true; c.addEventListener('touchstart', function (e) { e.preventDefault(); pouchKeyTake(n); }, { passive: false }); c.addEventListener('click', function () { pouchKeyTake(n); }); }
                });
            }
            if (heldPouch) {
                if (cells) cells.style.display = 'none';
                el.style.bottom = '164px';
                el.innerHTML = '<div style="color:#ffd54f;">挎包，点一下，或按 4 / 5 / 6 拿到手上</div>';
                el.classList.remove('hidden');
                return;
            }
            el.style.bottom = '96px';
            if (padOn()) {   // 触屏：快捷栏旁边 3 个小格，点一下把那件拿到手上
                el.classList.add('hidden');
                if (cells) {
                    cells.style.display = 'flex';
                    Array.prototype.forEach.call(cells.children, function (c, n) {
                        let it = bag[n];
                        c.className = 'slot pouch-cell' + slotTierClass(it);
                        c.innerHTML = it ? '<div>' + it.n + '</div>' : '<div style="color:#aaa;">空</div>';
                        if (!c._wired) { c._wired = true; c.addEventListener('touchstart', function (e) { e.preventDefault(); pouchKeyTake(n); }, { passive: false }); c.addEventListener('click', function () { pouchKeyTake(n); }); }
                    });
                }
                return;
            }
            if (cells) cells.style.display = 'none';
            el.innerHTML = '<div style="color:#ffd54f;">挎包，按 4 / 5 / 6 拿到手上</div>' +
                bag.map(function (it, n) {
                    return '<div>' + (n + 4) + '、' + (it ? it.n + '　重:' + itemWeight(it) : '<span style="color:#888;">空</span>') + '</div>';
                }).join('');
            el.classList.remove('hidden');
        }

        function selectSlot(i) { if (i > 2) return; gState.selectedSlot = i; let activeItem = gState.inv[i]; if (activeItem && activeItem.type === 'med') actionTarget = 'med'; else if (activeItem && activeItem.type === 'time_stop') actionTarget = 'time_stop'; else actionTarget = null; updateHUD(); }

        function clickSubmit() {
            let cf = Math.floor(camera.position.y / TILE);
            let cx = Math.floor((camera.position.x + TILE / 2) / TILE), cz = Math.floor((camera.position.z + TILE / 2) / TILE);
            if (cf !== 0 || cx !== 1 || cz !== 1) return;
            submitLoot();
        }

        const HUNT_AI_CHEST_SHARE = 0.35;   // AI 全队最多开走这么大比例的箱子
        const HUNT_AI_PROGRESS_CAP = 0.5;   // AI 最多帮你顶掉撤离目标的这么多
        const HUNT_AI_SPEED = 26;      // AI 探图移速
        const HUNT_AI_OPEN_TIME = 2.5; // AI 开一个箱子要几秒
        const HUNT_AI_REACH = 9;       // 走到多近算到箱子跟前

        function huntRefreshSubmitUI() {
            let el = document.getElementById('submit-progress'); if (!el) return;
            let extra = gState.aiSubmitted > 0 ? ` · 队友 ${gState.aiSubmitted}` : '';
            el.innerText = `上交进度: ${gState.totalSubmitted} / ${gState.extractTarget}${extra}`;
            if (gState.totalSubmitted >= gState.extractTarget) {
                el.style.color = '#5cb85c';
                let b = document.getElementById('btn-extract'); if (b) b.classList.remove('hidden');
            }
        }

        function huntAiCount() {
            return entities.filter(function (e) {
                return e.userData.type === 'ai' && !e.userData.isRealPlayer && e.userData.hp > 0;
            }).length;
        }

        // 补齐的 AI 不再凭空刷进度 —— 他们真的在图里跑，真的去开箱子。
        // 箱子只有那么多，他们开走一个你就少一个：这就是补齐的代价。
        // 用 floor 不用 round：AI 站在桌面上 y=13.5，round 会把它算成二楼
        function huntFloorOf(y) { return Math.max(0, Math.min(2, Math.floor(y / TILE))); }

        function huntCellOf(v) {
            return { x: Math.floor((v.x + TILE / 2) / TILE), z: Math.floor((v.z + TILE / 2) / TILE) };
        }

        // 单层 BFS。宝箱都藏在死角，直线走必卡墙，所以 AI 得真的会寻路。
        function huntBfsPath(fl, from, to) {
            if (!maze[fl] || !maze[fl][to.z] || !maze[fl][to.z][to.x]) return null;
            let ok = function (x, z) {
                let c = maze[fl][z][x];
                if (!c) return false;
                if (x === to.x && z === to.z) return c.type !== 1;   // 终点只要不是墙
                return c.type === 0 || c.type === 2;                 // 平地和桌子，台阶不算
            };
            let prev = {}, seen = {}, q = [from];
            seen[from.x + ',' + from.z] = 1;
            let found = false;
            while (q.length) {
                let c = q.shift();
                if (c.x === to.x && c.z === to.z) { found = true; break; }
                let nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                for (let i = 0; i < nb.length; i++) {
                    let nx = c.x + nb[i][0], nz = c.z + nb[i][1];
                    if (nx < 0 || nz < 0 || nx >= mSize || nz >= mSize) continue;
                    if (!ok(nx, nz)) continue;
                    let k = nx + ',' + nz;
                    if (seen[k]) continue;
                    seen[k] = 1; prev[k] = c; q.push({ x: nx, z: nz });
                }
            }
            if (!found) return null;
            let path = [], cur = to;
            while (!(cur.x === from.x && cur.z === from.z)) {
                path.push(cur);
                cur = prev[cur.x + ',' + cur.z];
                if (!cur) return null;
            }
            return path.reverse();
        }

        // 去别层的箱子：先找本层通往那个方向的楼梯格
        function huntStairCell(fl, up) {
            let base = up ? fl : fl - 1;
            let out = [];
            if (!maze[fl]) return out;
            for (let z = 0; z < mSize; z++) for (let x = 0; x < mSize; x++) {
                let c = maze[fl][z][x];
                if (c && c.type === 3 && c.stair && c.stair.base === base) out.push({ x: x, z: z });
            }
            return out;
        }

        // 按距离依次试，挑第一个真的有路可走的箱子；试不通的记进黑名单
        function huntAiQuota() {
            if (HUNT_TEST_AI_NOLOOT) return 0;   // 测试：箱子全留给你
            return Math.max(1, Math.round(chests.length * HUNT_AI_CHEST_SHARE));
        }

        function huntAiPlan(entity, meta, me, myFloor) {
            if ((gState.aiChestsTaken || 0) >= huntAiQuota()) return null;
            let list = [];
            chests.forEach(function (c, i) {
                if (c.userData.cid === undefined) c.userData.cid = i;
                if (c.userData.opened || c.userData.hidden) return;
                if (meta.skip[c.userData.cid]) return;
                if (c.userData.claimedBy && c.userData.claimedBy !== meta.name) return;
                list.push(c);
            });
            list.sort(function (a, b) {
                return entity.position.distanceTo(a.position) - entity.position.distanceTo(b.position);
            });
            // 第一轮：只看本层
            for (let i = 0; i < list.length; i++) {
                let c = list[i];
                if (huntFloorOf(c.position.y) !== myFloor) continue;
                let pth = huntBfsPath(myFloor, me, huntCellOf(c.position));
                if (!pth) { meta.skip[c.userData.cid] = 1; continue; }
                return { chest: c, path: pth, stair: null };
            }
            // 第二轮：本层搜干净了才上下楼。刚换完层的几秒内不许再换，防止在楼梯上反复横跳。
            if ((meta.floorLock || 0) > 0) return null;
            for (let i = 0; i < list.length; i++) {
                let c = list[i];
                let cf = huntFloorOf(c.position.y);
                if (cf === myFloor) continue;
                let cands = huntStairCell(myFloor, cf > myFloor);
                for (let j = 0; j < cands.length; j++) {
                    let pth = huntBfsPath(myFloor, me, cands[j]);
                    if (pth) return { chest: c, path: pth.length ? pth : [cands[j]], stair: cands[j] };
                }
                meta.skip[c.userData.cid] = 1;
            }
            return null;
        }

        const HUNT_LINES = {
            chest: ['开到箱子了，分你一份', '这箱子东西还不错'],
            down: ['你倒下了，我马上到', '别急，这就来救你'],
            revive: ['先把你拉起来', '扶稳了啊，起来']
        };
        function huntAiDispName(meta) { return meta.name && meta.name.indexOf('_AI_1') !== -1 ? '队友1' : '队友2'; }

        function huntAiLootTick(entity, dt) {
            let meta = entity.userData;
            let myFloor = huntFloorOf(entity.position.y);

            if (meta.openTimer > 0) {
                meta.openTimer -= dt;
                if (meta.openTimer <= 0 && meta.chest && !meta.chest.userData.opened) {
                    let c = meta.chest;
                    huntOpenChestVisual(c);
                    // AI 开了也告诉别人（复用 CHEST_OPENED），不然别人那边这个箱子还能再开一次，大金就会超过上限
                    bc.postMessage({ type: 'CHEST_OPENED', target: '*', cx: Math.floor(c.position.x / TILE), cz: Math.floor(c.position.z / TILE), cf: Math.floor(c.position.y / TILE) });
                    gState.aiChestsTaken = (gState.aiChestsTaken || 0) + 1; huntAllOpenedCheck();
                    let loot = huntChestLoot(c);
                    if (loot) {
                        let cap = Math.floor(gState.extractTarget * HUNT_AI_PROGRESS_CAP);
                        let add = Math.min(loot.v, Math.max(0, cap - (gState.aiSubmitted || 0)));
                        gState.totalSubmitted += add;
                        gState.aiSubmitted = (gState.aiSubmitted || 0) + add;
                        huntRefreshSubmitUI();
                        aiSay(meta, huntAiDispName(meta), 'chest', HUNT_LINES.chest);
                    }
                    meta.chest = null; meta.path = null;
                }
                return true;
            }

            let me = huntCellOf(entity.position);
            if (!meta.skip) meta.skip = {};
            meta.skipAge = (meta.skipAge || 0) + dt;
            if (meta.skipAge > 20) { meta.skip = {}; meta.skipAge = 0; }
            if (meta.floorLock > 0) meta.floorLock -= dt;

            if (meta.chest && (meta.chest.userData.opened || meta.chest.userData.claimedBy !== meta.name)) {
                meta.chest = null; meta.path = null; meta.stairGoal = null;
            }

            // 目标 + 路线一起定。迷宫里有靠切断做出来的「必须绕层才能到」的区域，
            // 所以最近的箱子经常根本走不过去 —— 走不通就拉黑，换下一个，
            // 不然 AI 会死盯着一个够不着的箱子原地打转。
            if (!meta.chest || !meta.path || meta.pathFloor !== myFloor) {
                let plan = huntAiPlan(entity, meta, me, myFloor);
                if (!plan) { meta.chest = null; meta.path = null; return false; }
                if (meta.chest && meta.chest !== plan.chest) meta.chest.userData.claimedBy = null;
                plan.chest.userData.claimedBy = meta.name;
                meta.chest = plan.chest; meta.path = plan.path;
                meta.pathFloor = myFloor; meta.stairGoal = plan.stair;
            }

            let chestFloor = huntFloorOf(meta.chest.position.y);
            if (chestFloor === myFloor && entity.position.distanceTo(meta.chest.position) <= HUNT_AI_REACH) {
                meta.openTimer = HUNT_AI_OPEN_TIME; return true;
            }
            if (!meta.path.length) { meta.path = null; meta.skip[meta.chest.userData.cid] = 1; return true; }

            // 到楼梯口就换层。台阶格半截高度会被 checkCol 拦住，等不到「走进那一格」。
            if (meta.stairGoal) {
                let sd = Math.hypot(meta.stairGoal.x * TILE - entity.position.x, meta.stairGoal.z * TILE - entity.position.z);
                if (sd < 16) {
                    let nf = chestFloor > myFloor ? myFloor + 1 : myFloor - 1;
                    entity.position.x = meta.stairGoal.x * TILE;
                    entity.position.z = meta.stairGoal.z * TILE;
                    entity.position.y = nf * TILE + 4.5;
                    meta.stairGoal = null; meta.path = null; meta.skip = {}; meta.floorLock = 4;
                    return true;
                }
            }

            let wp = meta.path[0];
            let cellAt = function (cx, cz) {
                return (maze[myFloor] && maze[myFloor][cz] && maze[myFloor][cz][cx]) || null;
            };
            let here = cellAt(me.x, me.z), next = cellAt(wp.x, wp.z);
            let onTable = (here && here.type === 2) || (next && next.type === 2);
            entity.position.y = myFloor * TILE + (onTable ? 13.5 : 4.5);

            let dx = wp.x * TILE - entity.position.x, dz = wp.z * TILE - entity.position.z;
            let dist = Math.hypot(dx, dz);
            if (dist < 4) { meta.path.shift(); return true; }

            let before = entity.position.x + entity.position.z;
            moveWithCollision(entity, (dx / dist) * HUNT_AI_SPEED * dt, (dz / dist) * HUNT_AI_SPEED * dt);
            // 卡住检测：连续几秒一步没挪，说明这条路走不通，拉黑目标重新规划
            if (Math.abs(entity.position.x + entity.position.z - before) < 0.01) {
                meta.stuck = (meta.stuck || 0) + dt;
                if (meta.stuck > 1.5) {
                    meta.stuck = 0;
                    if (meta.chest) { meta.skip[meta.chest.userData.cid] = 1; meta.chest.userData.claimedBy = null; }
                    meta.chest = null; meta.path = null; meta.stairGoal = null;
                }
            } else meta.stuck = 0;
            return true;
        }

        function submitLoot() {
            let submittedNow = 0, cashNow = 0;
            if (!gState.submittedItems) gState.submittedItems = [];
            // 背包和身上挎包里的宝物一起上交（H14）
            carriedSlots().forEach(function (sl) {
                let item = sl[0][sl[1]];
                if (item && !item.isShop && item.type !== 'godcat') {   // 护身符不上交（不然带进去上交一次、撤离又回仓库，能反复刷额度）
                    nightTreasureEgg(item.n);

                    submittedNow += item.v; cashNow += item.v;
                    // 上交只算进度，不给钱（H4）：东西先寄存起来，撤离成功就一起进仓库，卖掉才有钱。
                    // 没撤出去的话一起没收。
                    gState.submittedItems.push(item);
                    sl[0][sl[1]] = null;
                }
            });

            gState.totalSubmitted += submittedNow;
            if (submittedNow > 0) tutEvent('submit');
            gState.runCash = (gState.runCash || 0) + cashNow;   // 只给本局任务「上交满 $30000」计数
            huntRefreshSubmitUI();

            tidyInv(); updateHUD(); saveProgress();
            return submittedNow;
        }

        function completeExtraction(text) {
            if (gState.tutorial) { tutEvent('extract'); return; }   // T0：教程里的撤离不结算、不进仓库
            // huntDiffPlayed 不在这清零了——进图那一刻（startGameMap）已经处理过。
            if (gState.chemHunt) text += chemExtract();   // 化学寻宝：原料和粒子包进实验室仓库箱，不算撤离统计
            else { gState.matchHistory.push(true); if (gState.matchHistory.length > 10) gState.matchHistory.shift(); }

            gState.inv.forEach(function (i) { if (i) nightTreasureEgg(i.n); });

            tidyGarage();
            // 背上的宝物 + 这一局上交过的，搬进仓库；商店道具（鱼骨棒、猫罐头、挎包、回家哨……）留在背包，下局接着用（H9）
            // 挎包里的宝物也进仓库，工具留在挎包里（H14）
            let huntBagFull = (function () { let L = carriedSlots(); return L.length > INV_BASE && L.every(function (sl) { return !!sl[0][sl[1]]; }); })();
            let carry = [];
            carriedSlots().forEach(function (sl) { let it = sl[0][sl[1]]; if (it && !it.isShop) { carry.push(it); sl[0][sl[1]] = null; } });
            carry = carry.concat(gState.submittedItems || []);
            gState.submittedItems = [];
            try { huntAchOnHome(carry, huntBagFull); } catch (e) { }
            carry.forEach(function (it) {
                let emptyG = gState.garage.findIndex(function (g) { return g === null; });
                if (emptyG !== -1) gState.garage[emptyG] = it;
            });
            saveProgress(); finishGame(true, text);
        }

        // 回家时的成就：带东西回家、一局带回多少钱、挎包塞满、单人、全队、空手回来
        function huntAchOnHome(carry, bagFull) {
            if (gState.tutorial || gState.chemHunt) return;
            if (!carry.length) { achEgg('空着手回来了'); return; }
            let val = carry.reduce(function (s, i) { return s + (i.v || 0); }, 0);
            achBump('huntHome', 1); achMax('huntBest', val);
            if (val >= 1000000) achEgg('富到流油');
            if (bagFull) achBump('huntFull', 1);
            let mates = (gState.team || []).filter(function (m) { return m && m.id !== gState.id; }), human = mates.filter(function (m) { return !m.isAI; });
            if (!human.length) achBump('huntSolo', 1);
            if (mates.length && !gState.isDead && liveHumanTeammates().length === human.length) achBump('huntTeam', 1);
        }
        // 一个不留：地图上所有宝箱都开了（谁开的都算，只要这一局里自己也开过）
        function huntAllOpenedCheck() {
            if (gState.tutorial || gState.chemHunt || !gState.huntMyChest) return;
            if (chests.length > 3 && chests.every(function (c) { return c.userData.opened; })) achEgg('一个不留');
        }
        function clickExtract() {
            if (gState.totalSubmitted >= gState.extractTarget) { completeExtraction("撤离成功"); }
        }

        function playerAnchor() { return (gState.isDead && gState.deathPos) ? gState.deathPos : camera.position; }

        function reviveTargets() { return entities.filter(function (e) { return e.userData.type === 'ai' && !e.userData.isRealPlayer && e.userData.hasRev; }); }

        function liveHumanTeammates() {
            return gState.team.filter(function (m) {
                return !m.isAI && m.id !== gState.id && gState.peerState[m.id] !== 'down' && gState.peerState[m.id] !== 'left';
            });
        }

        function updateDeathWaitStatus() {
            let el = document.getElementById('death-wait-status'); if (!el) return;
            let medics = reviveTargets().length; let humans = liveHumanTeammates().length;
            if (medics > 0) el.innerText = `还有 ${medics} 位队友能救你。选择等待可以继续这一局，期间可以观战队友。`;
            else if (humans > 0) el.innerText = `没有队友能救你了，但队伍还有人在场。你可以留下观战，或直接离开结算。`;
            else el.innerText = `全队已经没人能行动了，本局即将结束。`;
        }

        function showDeathWaitUI() {
            document.getElementById('death-wait-page').classList.remove('hidden');
            document.getElementById('spectate-bar').classList.add('hidden');
            updateDeathWaitStatus();
        }

        function chooseWait() {
            document.getElementById('death-wait-page').classList.add('hidden');
            document.getElementById('spectate-bar').classList.remove('hidden');
            gState.spectateIdx = -1; applySpectate();
        }

        // 猫盾寻宝活着的时候原来没有任何退出方式，只能等死了在死亡页点离开，或者硬撑到撤离。
        // 这里就是"原地放弃"：跟死亡后离开走同一套——物资散落、本局已上交的没收。
        function huntQuitAsk() {
            if (!isPlaying || gState.isDead || gState.hasLeft) return;
            if (document.pointerLockElement) document.exitPointerLock();
            showSysModal('离开本局？', '算撤离失败：背包里的东西全丢，挎包、回家哨也是，这局上交的也没收。' +
                (liveHumanTeammates().length ? '<br>你的位置交给 AI。' : ''), [
                { label: '离开', color: '#d9534f', onClick: function () { if (!isPlaying || gState.isDead) return; gState.leavingAlive = true; triggerAgentDeath(); chooseLeave(); } },
                { label: '继续玩' }
            ]);
        }

        function chooseLeave(quiet) {
            if (gState.tutorial) { tutLeave(false); return; }
            gState.hasLeft = true; gState.spectating = null;
            document.getElementById('death-wait-page').classList.add('hidden');
            document.getElementById('spectate-bar').classList.add('hidden');
            if (!quiet) bc.postMessage({ type: 'PLAYER_LEFT', sender: gState.id, target: '*', alive: !!gState.leavingAlive });
            let alive = gState.leavingAlive; gState.leavingAlive = false;
            gState.quitNoPay = !!alive;   // 活着中途走的不给猫盾币
            finishGame(false, quiet ? "画面太卡，先退出了。3 分钟内回大厅点开始游戏，能回到这一局，身上带的东西留在原地。" : alive && liveHumanTeammates().length ? "你中途离开了本局，携带的物资散落在地，你的位置交给 AI 队友接着打。" : "你选择离开本局，携带的物资散落在地。");
        }

        // 猫盾寻宝里真人队友的那个身体，原来只是跟着他的 POS_SYNC 走；他活着离开或者掉线了，
        // 身体就原地僵住，还一直被当成"真人"（不会救你、不会搜刮）。改成交给 AI：
        // 每台机器的 AI 队友本来就是各自本地跑的，把 isRealPlayer 关掉，下一帧就按 AI 队友的逻辑动起来。
        function huntPeerToAi(id, why, dropped) {
            if (!entities) return;
            let e = entities.find(function (x) { return x.userData.type === 'ai' && x.userData.name === id && x.userData.isRealPlayer; });
            if (!e) return;
            e.userData.isRealPlayer = false; e.userData.aiTakeover = true; e.userData.takeoverAt = dropped ? performance.now() : 0; e.userData.goneForGood = false;
            e.userData.path = null; e.userData.chest = null; e.userData.openTimer = 0; e.userData.stuck = 0;
            if (e.userData.hp <= 0) e.userData.hp = 100;
            let msg = dropped ? dispNameText(id) + ' 卡掉了，人机托管中' : dispNameText(id) + why + '，AI 接管了他的位置';
            chatPush('系统', msg, false);
            if (dropped && typeof blazeFlash === 'function') blazeFlash(msg);
            updateDeathWaitStatus();
        }
        // 队友卡掉线：6 秒没收到他的位置，AI 先顶上，队友弹一句；3 分钟还没回来就按离开算。
        // 他回来的那一刻（又收到位置）AI 交还，再弹一句。身体长什么样本来就是他自己的，所以顶上的 AI 也是他的样子。
        // 这一套靠已有的 POS_SYNC 和 PLAYER_LEFT，没有新消息，NET_PROTO 不动。
        // 卡掉线的人回来：他点"开始游戏"发 HUNT_REJOIN，队友里还在这一局的人把 huntLog 整份发回去（HUNT_REPLAY），
        // 他照开局记录重开同一张图，再把记下的事一条条重放（开过的箱子、倒地、复活这些），然后又开始发位置，队友那边 AI 就交还给他。
        // 身上带的东西不回来：他中途离开时就按"携带物资散落"算了。
        function huntOnRejoin(msg) {
            if (!isPlaying || gState.tutorial || !huntLog.length || !entities || !msg.sender || msg.sender === gState.id) return;
            if (!entities.some(function (e) { return e.userData.type === 'ai' && e.userData.name === msg.sender; })) return;   // 不是这一局的人
            bc.postMessage({ type: 'HUNT_REPLAY', target: msg.sender, sender: gState.id, log: huntLog });
        }
        let huntRejoinWait = null;
        function huntOnReplay(msg) {
            if (msg.target !== gState.id || !gState.rejoin || isPlaying || !Array.isArray(msg.log) || !msg.log.length) return;
            let st = msg.log[0];
            if (!st || st.type !== 'START_MAP' || !mapConfigs[st.mapDiff]) return;
            if (huntRejoinWait) { clearTimeout(huntRejoinWait); huntRejoinWait = null; }
            gState.rejoin = null; gState.rejoining = true;
            gState.mapDifficulty = st.mapDiff; gState.extractTarget = mapConfigs[st.mapDiff].extr; huntBossRun = st.boss === true;
            startGameMap(st.seed, st.spawns || undefined);
            msg.log.slice(1).forEach(function (ev) { try { bc.onmessage({ data: Object.assign({}, ev, { target: '*' }) }); } catch (e) { } });
            gState.rejoining = false;
            if (typeof blazeFlash === 'function') blazeFlash('回到刚才的局了');
        }
        // 大厅点"开始游戏"时先问一声：刚才是卡到退出的、3 分钟内，就去找队友要这一局，别的事不做
        function huntRejoinTry() {
            let r = gState.rejoin;
            if (!r) return false;
            if (Date.now() - r.t > HUNT_GONE_MS) { gState.rejoin = null; return false; }
            bc.postMessage({ type: 'HUNT_REJOIN', target: '*', sender: gState.id });
            if (typeof blazeFlash === 'function') blazeFlash('正在回刚才的局…');
            if (huntRejoinWait) clearTimeout(huntRejoinWait);
            huntRejoinWait = setTimeout(function () {
                huntRejoinWait = null;
                if (gState.rejoin && !isPlaying) { gState.rejoin = null; if (typeof blazeFlash === 'function') blazeFlash('那一局找不到了，可能已经结束'); }
            }, 6000);
            return true;
        }
        // 卡到不行（联机局）：安静地退出，不发 PLAYER_LEFT，队友那边 6 秒没位置就 AI 顶上；记下时间，3 分钟内能回来
        function huntLagLeave() {
            if (!isPlaying || gState.tutorial || gState.hasLeft || gState.isDead) return false;
            gState.rejoin = { t: Date.now() };
            chooseLeave(true);
            return true;
        }
        const HUNT_DROP_MS = 6000, HUNT_GONE_MS = 180000;
        function huntDropTick(now) {
            if (!isPlaying || !entities) return;
            now = now || performance.now();
            entities.forEach(function (e) {
                let u = e.userData;
                if (u.type !== 'ai') return;
                if (u.aiTakeover && !u.isRealPlayer && u.takeoverAt && !u.goneForGood) {
                    if (now - u.takeoverAt > HUNT_GONE_MS) {
                        u.goneForGood = true; gState.peerState[u.name] = 'left';
                        chatPush('系统', dispNameText(u.name) + ' 3 分钟没回来，按离开算', false);
                        if (typeof blazeFlash === 'function') blazeFlash(dispNameText(u.name) + ' 没回来，按离开算');
                    }
                    return;
                }
                if (!u.isRealPlayer || !u.lastSync) return;
                let st = gState.peerState[u.name];
                if (st === 'down' || st === 'left') return;   // 倒地/已离开的不算掉线
                if (now - u.lastSync > HUNT_DROP_MS) huntPeerToAi(u.name, ' 卡掉了', true);
            });
        }
        setInterval(function () { huntDropTick(); }, 1000);

        function spectateTargets() { return entities.filter(function (e) { return e.userData.type === 'ai' && e.userData.hp > 0; }); }

        function cycleSpectate(dir) {
            let list = spectateTargets();
            if (list.length === 0) { gState.spectateIdx = -1; applySpectate(); return; }
            let next = gState.spectateIdx + dir;
            if (next < -1) next = list.length - 1;
            if (next >= list.length) next = -1;
            gState.spectateIdx = next; applySpectate();
        }

        function applySpectate() {
            let list = spectateTargets();
            gState.spectating = (gState.spectateIdx >= 0 && gState.spectateIdx < list.length) ? list[gState.spectateIdx] : null;
            let label = document.getElementById('spectate-target');
            if (label) label.innerText = gState.spectating ? dispNameText(gState.spectating.userData.name) : '自己 · 原地';
        }

        function hideDeathUI() {
            document.getElementById('death-wait-page').classList.add('hidden');
            document.getElementById('spectate-bar').classList.add('hidden');
        }

        function checkRunAutoEnd() {
            if (!isPlaying || !gState.isDead || gState.hasLeft) return;
            let teamAlive = reviveTargets().length > 0 || liveHumanTeammates().length > 0;
            // 你倒下了，但队伍把上交进度打满了 —— 他们带着战利品撤了。
            // 你上交过的东西跟着一起出去，身上的那些早在倒地时就掉光了。
            if (teamAlive && gState.totalSubmitted >= gState.extractTarget) {
                teamExtractWithoutYou();
                return;
            }
            if (!teamAlive) {
                finishGame(false, "全队已阵亡或离开，本局结束。");
            }
        }

        function teamExtractWithoutYou() {
            gState.matchHistory.push(false); if (gState.matchHistory.length > 10) gState.matchHistory.shift();
            huntSafeAddFail();   // S4：你倒下了，这算死亡一次
            tidyGarage();
            let saved = (gState.submittedItems || []).slice();
            gState.submittedItems = [];
            saved.forEach(function (it) {
                let g = gState.garage.findIndex(function (q) { return q === null; });
                if (g !== -1) gState.garage[g] = it;
            });
            // 身上的不算数：倒地那一刻已经散落在地图上了
            carriedSlots().forEach(function (sl) { let it = sl[0][sl[1]]; if (it && !it.isShop) sl[0][sl[1]] = null; });
            expandInventory(); saveProgress();
            finishGame(true, '你倒下了，但队友完成了撤离。你上交过的 ' + saved.length +
                ' 件东西保住了，身上带的全丢了。');
        }

        // 没撤出去：这局上交过的东西全部没收，返回没收了几件。上交本来就不给钱，所以不扣钱（H4）
        function forfeitRun() {
            let confiscated = (gState.submittedItems || []).length;
            gState.submittedItems = [];
            if (gState.chemHunt) {   // 化学寻宝：不算进撤离失败的统计，也不加保险柜概率；只丢这一局捡的，商店道具留着
                carriedSlots().forEach(function (sl) { let it = sl[0][sl[1]]; if (it && !it.isShop) sl[0][sl[1]] = null; });
                expandInventory();
                return confiscated;
            }
            gState.matchHistory.push(false); if (gState.matchHistory.length > 10) gState.matchHistory.shift();
            if (!gState.quitNoPay) huntSafeAddFail();   // S4：死了（倒下后离开 / 全队阵亡）算一次；活着中途退出（quitNoPay）不加
            // 撤离失败：背包里剩下的全部丢掉，挎包和回家哨也一样（H5）
            gState.inv = new Array(INV_BASE).fill(null); expandInventory();

            if (confiscated > 0 || gState.totalSubmitted > 0) {
                gState.totalSubmitted = 0; gState.runCash = 0;
                document.getElementById('submit-progress').innerText = `上交进度: 0 / ${gState.extractTarget}`;
                document.getElementById('submit-progress').style.color = '#ffeb3b';
                document.getElementById('btn-extract').classList.add('hidden');
            }
            return confiscated;
        }

        function triggerAgentDeath() {
            if (gState.isDead) return;
            if (!gState.leavingAlive && huntGodCatSave()) return;   // H22：带着猫猫护身符，这次不死
            gState.isDead = true;

            gState.deathPos = camera.position.clone(); gState.spectating = null; gState.spectateIdx = -1;

            gState.inv.forEach(function (d, idx) {
                if (!d || d.type === 'backpack_ext') return;
                let box = huntGroundMesh(d, 2);
                box.position.copy(camera.position).add(new THREE.Vector3((Math.random() - 0.5) * 12, -4, (Math.random() - 0.5) * 12));
                box.userData = { ...d, isItem: true }; huntItemGlow(box); scene.add(box); groundItems.push(box); gState.inv[idx] = null;
            });

            updateHUD(); saveProgress(); if (document.pointerLockElement) document.exitPointerLock();
            // 活着主动离开（huntQuitAsk）不算倒地：队友那边马上会收到 PLAYER_LEFT(alive) 把你交给 AI
            if (!gState.leavingAlive) bc.postMessage({ type: 'PLAYER_DOWN', sender: gState.id, target: '*' });
            showDeathWaitUI();
        }

        function returnToGarageFromOver() { isPlaying = false; bgmStop(); if (document.pointerLockElement) document.exitPointerLock(); document.getElementById('game-over').classList.add('hidden'); document.getElementById('ui-layer').classList.add('hidden'); nav('screen-garage'); initGarage(); }

        setInterval(function () {
            if (isPlaying && !gState.isDead) {
                let cf = Math.floor(camera.position.y / TILE);
                let cx = Math.floor((camera.position.x + TILE / 2) / TILE), cz = Math.floor((camera.position.z + TILE / 2) / TILE);
                let insideSafeZone = (cf === 0 && cx === 1 && cz === 1); document.getElementById('submit-btn-container').style.display = insideSafeZone ? 'flex' : 'none';
            } else if (isPlaying && gState.isDead) {
                document.getElementById('submit-btn-container').style.display = 'none';
                updateDeathWaitStatus(); applySpectate(); checkRunAutoEnd();
            }
        }, 800);

        function finishGame(won, text) {
            if (!isPlaying) return;
            isPlaying = false; if (document.pointerLockElement) document.exitPointerLock();

            gState.huntRunActive = false;
            if (gState.chemHunt) chemRunEnd(won);   // 化学寻宝：暗室概率累加、灯收起来、没有金币
            if (!won) { let lost = forfeitRun(); text += lost > 0 ? '这局上交的 ' + lost + ' 件东西没收了，背包里的也全丢了。' : '背包里的东西全丢了。'; }
            // 活着撤离也告诉队友一声，不然他们那边你的身体停止同步 6 秒后会被当成"掉线"
            else if (!gState.isDead) bc.postMessage({ type: 'PLAYER_LEFT', sender: gState.id, target: '*', alive: true, extracted: true });
            if (!gState.quitNoPay) { coinsSettle('hunt', won); text += '\n' + coinsBreakText(); }
            gState.quitNoPay = false; gState.chemHunt = false;
            hideDeathUI(); gState.spectating = null;

            document.getElementById('ui-layer').classList.add('hidden'); const goView = document.getElementById('game-over'); goView.classList.remove('hidden');
            document.getElementById('go-title').innerText = won ? "撤离成功" : "撤离失败"; document.getElementById('go-title').style.color = won ? "#5cb85c" : "#d9534f"; document.getElementById('go-desc').innerText = text;
            saveProgress();
            nightFlushEggs();
        }

        function setupJoy(z, k, d) {
            const zone = document.getElementById(z), knob = document.getElementById(k);
            if (!zone || !knob) return; let rect, id = null;

            zone.addEventListener('touchstart', function (e) { e.preventDefault(); rect = zone.getBoundingClientRect(); let t = e.changedTouches[0]; id = t.identifier; updateJoy(t); }, { passive: false });
            zone.addEventListener('touchmove', function (e) { e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) { if (e.changedTouches[i].identifier === id) updateJoy(e.changedTouches[i]); } }, { passive: false });
            let end = function (e) { for (let i = 0; i < e.changedTouches.length; i++) { if (e.changedTouches[i].identifier === id) { id = null; d.x = 0; d.y = 0; knob.style.transform = 'translate(0,0)'; } } };
            zone.addEventListener('touchend', end, { passive: false }); zone.addEventListener('touchcancel', end, { passive: false });

            function updateJoy(t) {
                let cx = rect.width / 2, cy = rect.height / 2;
                let x = t.clientX - rect.left - cx, y = t.clientY - rect.top - cy, dist = Math.hypot(x, y);
                let maxD = cx - knob.offsetWidth / 2; if (dist > maxD) { x = (x / dist) * maxD; y = (y / dist) * maxD; }
                knob.style.transform = 'translate(' + x + 'px, ' + y + 'px)'; d.x = x / maxD; d.y = y / maxD;
            }
        }
        function setupBtn(id, act) {
            let btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('touchstart', function (e) { e.preventDefault(); touchBtn[act] = true; }, { passive: false });
            btn.addEventListener('touchend', function (e) { e.preventDefault(); touchBtn[act] = false; }, { passive: false });
            btn.addEventListener('touchcancel', function (e) { e.preventDefault(); touchBtn[act] = false; }, { passive: false });
        }

        // H16：抽奖机。投金色：5% 大金 / 25% 销毁 / 15% 变紫 / 55% 变金；投紫色：15% 变金 / 60% 变紫 / 25% 销毁。
        // 大金走 huntTakeBig(huntBigPool('safe'))（占这张图的大金上限），奖励都从 itemPool 里拿，不手写。
        // 抽奖机收什么：背包里能拿在手上的东西都收（以前只认紫色池、金色池里的名字，药剂、合成物、商店道具都被拒）。
        // 紫色池、金色池里的按自己的池子，宝石算金色；别的（药剂、合成物、商店道具、大金……）按格子底色 slotTier：紫/蓝 → 投紫色，金/红 → 投金色。
        // 例外：里面有东西的挎包不收（clickLottery 里提示"先清空挎包"），空挎包照常收
        function huntLotteryKind(it) {
            if (!it) return null;
            if (itemPool.purple.some(function (p) { return p.n === it.n; })) return 'purple';
            if (itemPool.gold.some(function (g) { return g.n === it.n; }) || it.type === 'gem') return 'gold';
            let t = slotTier(it);
            return (t === 'gold' || t === 'red') ? 'gold' : 'purple';
        }
        function huntLotteryTable(kind) {
            if (kind === 'gold') return [['big', 0.05], ['destroy', 0.25], ['purple', 0.15], ['gold', 0.55]];
            return [['gold', 0.15], ['purple', 0.60], ['destroy', 0.25]];
        }
        function huntLotteryPick(kind, r) {
            let acc = 0, t = huntLotteryTable(kind);
            for (let i = 0; i < t.length; i++) { acc += t[i][1]; if (r < acc) return t[i][0]; }
            return t[t.length - 1][0];
        }
        function huntLotteryReward(res) {
            let pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
            if (res === 'big') return huntTakeBig(huntBigPool('safe'), pick);
            if (res === 'gold') return pick(itemPool.gold);
            if (res === 'purple') return pick(itemPool.purple);
            return null;
        }
        function clickLottery() {
            let slot = gState.selectedSlot; let item = gState.inv[slot];
            if (!item) { showSysModal('提示', '请先在快捷栏选择要用于抽奖的物品', [{ label: '确定' }]); return; }

            // 挎包里还有东西不让投（不然里面的东西会跟着一起没了），东西不动；空挎包可以投
            if (isPouch(item) && pouchBag(item).some(function (q) { return q; })) { showSysModal('提示', '先清空挎包', [{ label: '好' }]); return; }
            let kind = huntLotteryKind(item);
            if (openPouch === item) openPouch = null;
            gState.inv[slot] = null; updateHUD();
            let res = huntLotteryPick(kind, Math.random());
            // 大金要先问队长（H16b）；别的结果马上有
            if (res === 'big') huntTakeBigAsync(huntBigPool('safe'), function (a) { return a[Math.floor(Math.random() * a.length)]; }, huntLotteryShow);
            else huntLotteryShow(huntLotteryReward(res));
        }
        function huntLotteryShow(reward) {
            if (reward) {
                let itemMesh = huntGroundMesh(reward);
                let launchDir = new THREE.Vector3(); camera.getWorldDirection(launchDir); itemMesh.position.copy(camera.position).add(launchDir.clone().multiplyScalar(4)); itemMesh.userData = { ...reward, isItem: true, vel: launchDir.multiplyScalar(60), gravityActive: true }; huntItemGlow(itemMesh); scene.add(itemMesh); groundItems.push(itemMesh);
                showSysModal("抽奖结果", `抽到了：${reward.n}`, [{ label: "好" }]);
            } else { showSysModal('抽奖结果', '没抽中，东西没了', [{ label: '好' }]); }
            saveProgress();
        }

        setupJoy('joystick-left', 'knob-left', tMove);
        (function () {
            let ib = document.getElementById('interact-btn');
            if (ib) { ib.addEventListener('touchstart', function () { huntHold.touch = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach(function (t) { ib.addEventListener(t, function () { huntHold.touch = false; }, { passive: true }); }); }
        })();
        (function () {   // R3：跑键——点一下切换跑/走（触屏用 touchstart，鼠标/触屏模拟用 click，两边不会重复触发）
            let rb = document.getElementById('run-btn'); if (!rb) return;
            rb.addEventListener('touchstart', function (e) { e.preventDefault(); padRunSet(!padRunToggle); }, { passive: false });
            rb.addEventListener('click', function () { padRunSet(!padRunToggle); });
        })();
        setupBtn('jump-btn', 'jump'); setupBtn('interact-btn', 'interact'); setupBtn('ability-btn', 'ability'); setupBtn('skill-btn', 'skill');

        // 平板：猫盾追逃和猫盾竞技都是靠鼠标左右键 + 键盘触发的，触屏没有这些，
        // 之前完全没接，导致平板上这两个模式点了没反应。直接触发对应函数，
        // 不走 keys/touchBtn 那套轮询 —— 这些函数自己已经做好了状态判断。
        function bindTouchTap(id, fn) {
            let btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('touchstart', function (e) { e.preventDefault(); fn(); }, { passive: false });
        }

        bindTouchTap('esc-act-btn', function () { touchBtn.interact = true; });
        bindTouchTap('nm-act-btn', function () { touchBtn.nmAct = true; touchBtn.nmHold = true; });
        ['touchend', 'touchcancel'].forEach(function (t) {
            let b = document.getElementById('nm-act-btn');
            if (b) b.addEventListener(t, function () { touchBtn.nmHold = false; }, { passive: true });
        });
        bindTouchTap('night-atk-btn', function () {
            if (!night || night.over || night.spectating) return;
            if (night.side === 'hunter') nightHunterAttack(); else nightInteract();
        });
        bindTouchTap('night-skill2-btn', function () {
            if (!night || night.over || night.spectating) return;
            if (night.side === 'hunter') nightHunterSpear(); else nightSurvivorSkill();
        });
        bindTouchTap('night-space-btn', function () {
            if (!night || night.over || night.spectating) return;
            if (night.side === 'hunter') nightHunterGrab();
            else if (!nightStrugglePress() && !nightDogSlam()) nightCalibPress();
        });
        bindTouchTap('night-e-btn', function () {
            if (!night || night.over || night.spectating) return;
            if (night.side === 'hunter') nightHunterBreak();
        });

        // 躲避球模式下这颗键被专门借去当「跳」，此时 touchBtn.jump 另有用途（接球），
        // 不能被跳跃键顺带带上，不然一按跳就顺手打开接球判定窗口
        bindTouchTap('blaze-jump-btn', function () { if (!(dodge && !dodge.over)) touchBtn.jump = true; });
        bindTouchTap('blaze-jump-btn', function () { touchBtn.dodgeJump = true; });   // 躲避球复用同一颗「跳」键，单独一个标记位
        bindTouchTap('race-jump-btn', function () { touchBtn.jump = true; });
        bindTouchTap('race-dash-btn', function () { touchBtn.ability = true; });
        bindTouchTap('race-skill-btn', function () { touchBtn.interact = true; });
        bindTouchTap('race-item-btn', function () { touchBtn.item = true; });
        bindTouchTap('blaze-atk-btn', function () { if (blaze && !blaze.over) blazeBasicAttack(blaze.me); });
        (function () {
            // 躲避球复用「攻」这颗键当「投」——手空点一下捡球，拿着球点一下放下，
            // 拿着球按住瞄准松手才真的丢出去，跟鼠标左键一套逻辑
            let b = document.getElementById('blaze-atk-btn'); if (!b) return;
            let downAt = 0;
            let on = function (e) {
                if (e) e.preventDefault();
                if (dodge && !dodge.over && !dodge.me.out) { dodge.me.aiming = true; downAt = performance.now(); }
            };
            let off = function () {
                if (dodge && !dodge.over && dodge.me.aiming) {
                    dodge.me.aiming = false;
                    let quick = performance.now() - downAt < 220;
                    if (quick) { if (dodge.me.holding) dodgeDoDrop(dodge.me.idx); else dodgePickupNearby(dodge.me); }
                    else if (dodge.me.holding) dodgeTryThrow(dodge.me);
                }
            };
            b.addEventListener('touchstart', on, { passive: false });
            b.addEventListener('touchend', off);
            b.addEventListener('touchcancel', off);
        })();
        (function () {
            // 平板的「攻」按钮：按着不放也连打
            let b = document.getElementById('blaze-atk-btn'); if (!b) return;
            let on = function (e) { if (e) e.preventDefault(); if (blaze && !blaze.over) blaze.atkHold = true; };
            let off = function () { if (blaze) blaze.atkHold = false; };
            b.addEventListener('touchstart', on, { passive: false });
            b.addEventListener('touchend', off);
            b.addEventListener('touchcancel', off);
            b.addEventListener('mousedown', on);
            window.addEventListener('mouseup', off);
        })();
        bindTouchTap('blaze-skill1-btn', function () { if (blaze && !blaze.over) blazeSkill1(blaze.me); });
        bindTouchTap('blaze-skill2-btn', function () { if (blaze && !blaze.over) blazeSkill2(blaze.me); });



        // ══════════════ T0 新手教程 ══════════════
        // 新玩家起完名字自动开始（右上角能跳过），设置里能重玩。专门一张小图（TUT_SIZE×TUT_SIZE，只有一个木箱），
        // 没有怪、没有队友、不刷任务，走的是猫盾寻宝同一套移动、开箱、背包、上交、撤离，所以学到的操作跟真打一模一样。
        // 教程里什么都不存、不进经济：背包开始时备份、结束时还原，saveProgress() 在教程里直接返回，
        // 撤离不结算不进仓库；只有做完（第一次）给 TUT_REWARD 个猫盾币。gState.tutDone：false 还没做过 / 'skip' 跳过 / 'done' 做完 / 'old' 老存档。
        const TUT_SIZE = 9, TUT_REWARD = 20, TUT_LOOT_V = 10000;
        const TUT_STEPS = [
            { id: 'ring', text: '走进地上发光的圈', hint: function () { return kTxt('<b>WASD</b> 走路', '用左边的摇杆走路'); } },
            { id: 'mark', text: '转动视角，看向橙色的柱子', hint: function () { return kTxt('移动<b>鼠标</b>转视角', '在屏幕右半边<b>拖动</b>转视角'); } },
            { id: 'table', text: '跳到灰色的桌子上', hint: function () { return kTxt('<b>空格</b> 跳', '点右下角的 <b>跳</b>'); } },
            { id: 'run', text: '跑一小段', hint: function () { return kTxt('按住 <b>Shift</b> 再走', '摇杆推到底就会跑'); } },
            { id: 'chest', text: '走到木箱前，把它打开', hint: function () { return kTxt('准星对着箱子，按 <b>F</b> 或点<b>左键</b>', '走近箱子，点 <b>互动</b>'); } },
            { id: 'pick', text: '把掉出来的东西捡起来', hint: function () { return kTxt('走近，按 <b>F</b> 或点<b>左键</b>', '走近，点 <b>互动</b>'); } },
            { id: 'bag', text: '打开背包看一眼', hint: function () { return kTxt('按 <b>E</b>，再按一次关上', '点屏幕上的 <b>背包</b>'); } },
            { id: 'submit', text: '回到绿色的出生点，上交', hint: function () { return '站在绿色格子里，点右上角的 <b>上交</b>'; } },
            { id: 'extract', text: '上交够了，点撤离', hint: function () { return '点右上角出现的 <b>撤离</b>'; } }
        ];
        // ── P4：新手教程改成第一次进入每个模式时播，设置里能重播 ──
        // gState.tutSeen[模式名]：这个模式的新手教程或提示卡片看过了（存档白名单）。猫盾寻宝的教程是下面这份小图（第一次点开始时播），
        // 别的模式第一次点开时弹自己的规则卡片，有「知道了」和 Esc。老存档 tutDone 有值的，全部算看过。
        // 猫盾工业和实验室的教程归 Code2：自己用 tutRegister('industry', 播放函数) 登记，进入时问 tutShouldPlay('industry')，播了调 tutMark。
        const TUT_MODES = ['hunt', 'night', 'blaze', 'race', 'jail', 'dodge', 'escape', 'park', 'cake', 'sumo', 'tower', 'industry', 'lab', 'wild'];
        const TUT_PLAYERS = {};
        function tutRegister(modeKey, fn) { TUT_PLAYERS[modeKey] = fn; }
        function tutSeenMap() { if (!gState.tutSeen || typeof gState.tutSeen !== 'object') gState.tutSeen = {}; return gState.tutSeen; }
        function tutMark(modeKey) { if (tutSeenMap()[modeKey]) return; gState.tutSeen[modeKey] = true; saveProgress(); }
        function tutOldSaveSeen() { if (gState.tutDone) TUT_MODES.forEach(function (k) { tutSeenMap()[k] = true; }); }
        // 这个模式现在要不要自动播教程：没看过、不在教程里、没带 ?notut；工业和实验室还要它自己登记过播放函数
        function tutShouldPlay(modeKey) {
            if (tutSeenMap()[modeKey] || gState.tutorial || /[?&]notut\b/.test(location.search)) return false;
            if (modeKey === 'industry' || modeKey === 'lab') return !!TUT_PLAYERS[modeKey];
            return true;
        }
        // 重播：设置页里点。猫盾寻宝走小图教程，登记过的（工业、实验室）调它们自己的，别的模式再弹一次规则卡片
        function tutReplay(modeKey) {
            if (gState.tutorial) return;
            if (modeKey === 'hunt') { tutorialStart(); return; }
            if (modeKey === 'wild' && !(typeof ind !== 'undefined' && ind && ind.wildMode)) { tutSeenMap().wild = false; saveProgress(); showSysModal('荒野教程', '下次进荒野会再播一遍。', [{ label: '知道了' }]); return; }
            if (TUT_PLAYERS[modeKey]) { sysModalCloseNormal(); try { TUT_PLAYERS[modeKey](); } catch (e) { } return; }
            if (typeof MODE_RULES !== 'undefined' && MODE_RULES[modeKey]) { sysModalCloseNormal(); setTimeout(function () { openRules(modeKey); }, 150); }
        }
        function tutorialStart() {
            if (gState.tutorial || isPlaying) return;
            let k = chatActiveModeKey(); if (k && k !== 'hub') return;   // 只能在大厅里开
            sysModalCloseNormal();
            tutMark('hunt');
            gState.tutorial = {
                step: 0, runT: 0, ring: null, mark: null, beam: null, tableCell: null,
                back: { inv: JSON.parse(JSON.stringify(gState.inv)), mapDifficulty: gState.mapDifficulty, extractTarget: gState.extractTarget, team: gState.team, selectedSlot: gState.selectedSlot }
            };
            gState.mapDifficulty = 'tutorial'; gState.extractTarget = mapConfigs.tutorial.extr;
            gState.team = [{ id: gState.id, isLeader: true, isReady: true, isAI: false }];
            startGameMap(4242, []);
            let q = document.getElementById('hunt-quit-btn'); if (q) q.style.display = 'none';
            tutPanelRender();
        }
        // 造完图以后：箱子里放练习宝物、摆圈、摆桌子
        function tutSetupMap() {
            let T = gState.tutorial;
            for (let wi = 0; wi < MOB_WAVES_AT.length; wi++) gState['wave' + (wi + 1) + 'Spawned'] = true;   // 没有怪
            gState.monstersSpawned = true;
            if (chests[0]) chests[0].userData.loot = { n: '练习宝物', v: TUT_LOOT_V, w: 1, tex: 'disc', c: 0x9c27b0 };
            gState.extractTarget = TUT_LOOT_V;
            // 从出生点走得到的地面格子，按走多远分
            let key = function (n) { return (n.f * 64 + n.z) * 64 + n.x; }, dist = {}, q = [{ f: 0, x: 1, z: 1 }];
            dist[key(q[0])] = 0;
            for (let h = 0; h < q.length; h++) huntRouteNbrs(q[h]).forEach(function (m) { let k = key(m); if (dist[k] === undefined) { dist[k] = dist[key(q[h])] + 1; q.push(m); } });
            let chestCell = chests[0] ? { x: Math.floor((chests[0].position.x + TILE / 2) / TILE), z: Math.floor((chests[0].position.z + TILE / 2) / TILE) } : null;
            let cells = q.filter(function (n) { return n.f === 0 && huntCellKind(0, n.x, n.z) === 'floor' && !(n.x <= 2 && n.z <= 2) && !(chestCell && n.x === chestCell.x && n.z === chestCell.z); })
                .map(function (n) { return { x: n.x, z: n.z, d: dist[key(n)] }; });
            let near = function (d) { return cells.slice().sort(function (a, b) { return Math.abs(a.d - d) - Math.abs(b.d - d); }); };
            let ringC = near(3)[0] || cells[0];
            let tableC = near(2).filter(function (c) { return !ringC || c.x !== ringC.x || c.z !== ringC.z; })[0];
            T.cells = cells;
            let ring = new THREE.Mesh(new THREE.RingGeometry(4, 6, 32), new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
            ring.rotation.x = -Math.PI / 2;
            if (ringC) { ring.position.set(ringC.x * TILE, 0.4, ringC.z * TILE); T.ringC = ringC; }
            mapExtraAdd(ring); T.ring = ring;
            if (tableC) {
                let c = maze[0][tableC.z][tableC.x];
                let tm = huntTableModel();
                tm.position.set(tableC.x * TILE, 4, tableC.z * TILE);
                mapExtraAdd(tm); walkableMeshes.push(tm);
                c.type = 2; c.table = tm; T.tableCell = tableC;
            }
            let beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 70, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
            mapExtraAdd(beam); T.beam = beam;
            tutBeaconFor('ring');
        }
        // 当前这一步该去的地方立一根光柱
        function tutBeaconFor(id) {
            let T = gState.tutorial; if (!T || !T.beam) return;
            let at = null, col = 0x00e5ff;
            if (id === 'ring' && T.ringC) at = { x: T.ringC.x * TILE, z: T.ringC.z * TILE };
            else if (id === 'mark' && T.mark) { at = { x: T.mark.position.x, z: T.mark.position.z }; col = 0xff9800; }
            else if (id === 'table' && T.tableCell) at = { x: T.tableCell.x * TILE, z: T.tableCell.z * TILE };
            else if (id === 'chest' && chests[0]) at = { x: chests[0].position.x, z: chests[0].position.z };
            else if (id === 'pick' && groundItems[0]) at = { x: groundItems[0].position.x, z: groundItems[0].position.z };
            else if (id === 'submit') { at = { x: TILE, z: TILE }; col = 0x66bb6a; }
            T.beam.visible = !!at;
            if (at) { T.beam.position.set(at.x, 35, at.z); T.beam.material.color.setHex(col); }
        }
        // 第 2 步开始时摆橙色柱子：挑一个离玩家几格远、方向跟现在镜头朝向最相反的地面格子，逼着转视角
        function tutSpawnMarker() {
            let T = gState.tutorial, p = camera.position, fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
            let best = null, bestDot = 2;
            (T.cells || []).forEach(function (c) {
                let dx = c.x * TILE - p.x, dz = c.z * TILE - p.z, d = Math.hypot(dx, dz);
                if (d < TILE * 3 || d > TILE * 9) return;
                let dot = (dx * fwd.x + dz * fwd.z) / d;
                if (dot < bestDot) { bestDot = dot; best = c; }
            });
            if (!best) best = { x: 1, z: 1 };
            let g = new THREE.Group();
            let pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 60, 12), new THREE.MeshBasicMaterial({ color: 0xff9800 }));
            pillar.position.y = 30; g.add(pillar);
            let cap = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffc107 }));
            cap.position.y = 64; g.add(cap);
            g.position.set(best.x * TILE, 0, best.z * TILE);
            mapExtraAdd(g); T.mark = g;
        }
        function tutTick(dt) {
            let T = gState.tutorial; if (!T) return;
            let st = TUT_STEPS[T.step]; if (!st) return;
            let p = camera.position, feet = p.y - 9;
            if (T.ring && T.ring.visible) { let s = 1 + 0.12 * Math.sin(performance.now() / 260); T.ring.scale.set(s, s, 1); }
            if (st.id === 'ring') {
                if (T.ringC && Math.hypot(p.x - T.ringC.x * TILE, p.z - T.ringC.z * TILE) < 6 && feet < 4) tutNext();
            } else if (st.id === 'mark') {
                if (T.mark) {
                    let fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
                    let dx = T.mark.position.x - p.x, dz = T.mark.position.z - p.z, d = Math.hypot(dx, dz) || 1;
                    if ((dx * fwd.x + dz * fwd.z) / d > Math.cos(18 * Math.PI / 180)) tutNext();
                }
            } else if (st.id === 'table') {
                let tc = T.tableCell;
                if (!tc || (Math.abs(p.x - tc.x * TILE) < TILE / 2 && Math.abs(p.z - tc.z * TILE) < TILE / 2 && feet >= HUNT_TABLE_H - 0.6)) tutNext();
            } else if (st.id === 'run') {
                if (T.runT >= 1.2) tutNext();
            } else if (st.id === 'pick') {
                tutBeaconFor('pick');
            }
        }
        function tutEvent(name) {
            let T = gState.tutorial; if (!T) return;
            let st = TUT_STEPS[T.step];
            if (st && st.id === name) tutNext();
        }
        function tutNext() {
            let T = gState.tutorial; if (!T) return;
            T.step++;
            if (T.step >= TUT_STEPS.length) { tutLeave(true); return; }
            let id = TUT_STEPS[T.step].id;
            if (id === 'mark') { if (T.ring) T.ring.visible = false; tutSpawnMarker(); }
            if (id === 'table' && T.mark) T.mark.visible = false;
            tutBeaconFor(id);
            blazeFlash('好，下一步');
            tutPanelRender();
        }
        // 手机竖屏上教程提示和背包按钮要摆在顶栏下面，顶栏多高随内容变，量出来放进 --hud-h
        let hudHeightObs = null;
        function hudHeightWatch() {
            let h = document.getElementById('top-hud');
            if (hudHeightObs || !h || !window.ResizeObserver) return;
            hudHeightObs = new ResizeObserver(function () { document.documentElement.style.setProperty('--hud-h', h.offsetHeight + 'px'); });
            hudHeightObs.observe(h);
        }
        hudHeightWatch();
        function tutPanelRender() {
            let T = gState.tutorial, on = !!T;
            ['tut-panel', 'tut-skip'].forEach(function (id) { let e = document.getElementById(id); if (e) e.classList.toggle('hidden', !on); });
            if (!on) return;
            hudHeightWatch();
            let st = TUT_STEPS[Math.min(T.step, TUT_STEPS.length - 1)];
            document.getElementById('tut-step').innerText = '新手教程　第 ' + (T.step + 1) + ' / ' + TUT_STEPS.length + ' 步';
            document.getElementById('tut-text').innerText = st.text;
            document.getElementById('tut-hint').innerHTML = st.hint();
        }
        // 做完或跳过：还原背包，回大厅。done=true 才算做完（第一次做完给猫盾币）
        function tutLeave(done) {
            let T = gState.tutorial; if (!T) return;
            gState.tutorial = null;
            isPlaying = false; bgmStop(); if (document.pointerLockElement) document.exitPointerLock();
            gState.inv = T.back.inv; gState.mapDifficulty = T.back.mapDifficulty; gState.extractTarget = T.back.extractTarget; gState.team = T.back.team;
            gState.selectedSlot = T.back.selectedSlot || 0;
            gState.totalSubmitted = 0; gState.submittedItems = []; gState.runCash = 0; gState.huntTask = null; gState.huntRunActive = false;
            gState.backpackOpen = false; gState.largeMapOpen = false; gState.hp = 100; gState.isDead = false;
            ['backpack-overlay-page', 'large-map-panel', 'ui-layer', 'game-over'].forEach(function (id) { let e = document.getElementById(id); if (e) e.classList.add('hidden'); });
            let be = document.getElementById('btn-extract'); if (be) be.classList.add('hidden');
            let q = document.getElementById('hunt-quit-btn'); if (q) q.style.display = '';
            clearMazeMeshes(); huntTaskHud();
            let first = gState.tutDone !== 'done';
            gState.tutDone = done ? 'done' : (gState.tutDone || 'skip');
            saveProgress();
            tutPanelRender();
            nav('screen-lobby');
            if (done && first) { coinsAdd('tutorial', TUT_REWARD); }
            if (done) showSysModal('教程做完了', first ? ('得到 ' + TUT_REWARD + ' 个猫盾币。想再看一遍，在设置里点“重播新手教程”。') : '想再看一遍，在设置里点“重播新手教程”。', [{ label: '好', color: '#5cb85c' }]);
        }

        // ══════════════ G2 怪物外形 + 怪物图鉴 ══════════════
        // 一个函数造模型（huntMobModel），游戏里和图鉴里共用。模型朝 +z，体型对着原来的碰撞球/圆柱（半径 4.5 左右），碰撞和判定不变：
        // 游戏里的怪本体还是原来那个看不见的球/圆柱（huntMobMesh），模型挂在它下面。
        const HUNT_MOBS = {
            angel: { n: 1, name: '凝视怪', hp: 10, speed: 63, dmg: 40, tip: '盯着它，它就不动；别背对它，贴脸用武器打。' },
            puppet: { n: 2, name: '伪装怪', hp: 15, speed: 30, dmg: 40, tip: '它在你视野里不会动，背过去才追。看到不对劲的柜子、灯柱，多看两眼再靠近，用武器打。' },
            high: { n: 3, name: '屋顶怪', hp: 10, speed: 25, dmg: 20, tip: '隔着楼层也能打到你，别在楼梯井下面停；它血少，贴上去打。' },
            splitter: { n: 4, name: '分裂怪', hp: 10, speed: 20, dmg: 40, tip: '打死会分成两个小的，小的还会再分一次。一只一只来，别被围住。' },
            curser: { n: 5, name: '诅咒怪', hp: 80, speed: 20, dmg: 0, tip: '血没满时被它看到就中诅咒。先躲开视线，或者带着武器把它打掉；保护钻石能让它不靠近。' }
        };
        const HUNT_MOB_ORDER = ['angel', 'puppet', 'high', 'splitter', 'curser'];
        // 血量、速度、伤害写成高中低
        function huntMobLevel(kind, v) {
            let hi = { hp: 50, speed: 50, dmg: 40 }[kind], mid = { hp: 12, speed: 25, dmg: 20 }[kind];
            return v >= hi ? '高' : v >= mid ? '中' : '低';
        }
        function huntMobModel(type, opt) {
            opt = opt || {};
            let g = new THREE.Group(); g.userData = { mobType: type, t0: Math.random() * 10 };
            let lam = function (c, o) { return new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})); };
            let bas = function (c, o) { return new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})); };
            let add = function (geo, mat, x, y, z, parent) { let m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || g).add(m); return m; };
            let bone = function (a, b, r, mat, parent) {
                let d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
                let m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
                m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
                m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); (parent || g).add(m); return m;
            };
            // 毛绒玩具风：圆眼睛带高光、软颜色、小嘴；危险靠颜色和动作，不靠吓人
            let cuteEye = function (x, y, z, r, parent) {
                let e = new THREE.Group(); e.position.set(x, y, z);
                let ball = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), bas(0x1a1226)); ball.scale.set(1, 1.12, 0.6); e.add(ball);
                let h1 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.34, 12), bas(0xffffff)); h1.position.set(r * 0.28, r * 0.38, r * 0.62); e.add(h1);
                let h2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.16, 10), bas(0xffffff)); h2.position.set(-r * 0.3, -r * 0.3, r * 0.62); e.add(h2);
                (parent || g).add(e); return e;
            };
            if (type === 'angel') {
                // 凝视怪：灰色圆石球，圆疙瘩，正中一只发光的大眼睛（瞳孔大、带高光）
                let stone = new THREE.MeshPhongMaterial({ color: 0x8d959c, flatShading: false, shininess: 4, specular: 0x222222 });
                add(new THREE.IcosahedronGeometry(4.5, 2), stone, 0, 0, 0);
                let lump = new THREE.MeshPhongMaterial({ color: 0x7a838a, shininess: 4, specular: 0x222222 });
                [[-3.3, 2.6, 1.8, 1.0], [3.6, -2.2, 1.4, 0.9], [-1.2, -3.7, 1.9, 0.8], [2.2, 3.4, -1.5, 0.9]].forEach(function (c) { add(new THREE.SphereGeometry(c[3], 12, 10), lump, c[0], c[1], c[2]); });
                let ring = add(new THREE.TorusGeometry(2.75, 0.55, 10, 24), lump, 0, 0.3, 3.45);
                let halo = add(new THREE.CircleGeometry(3.2, 24), bas(0xffe082, { transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.3, 4.1);
                let eye = add(new THREE.SphereGeometry(2.35, 20, 14), bas(0xfffde7), 0, 0.3, 3.1);
                let iris = add(new THREE.CircleGeometry(1.5, 20), bas(0xff9800), 0, 0.3, 5.42);
                let pupil = add(new THREE.CircleGeometry(1.0, 18), bas(0x1a0d0d), 0, 0.3, 5.46);
                add(new THREE.CircleGeometry(0.42, 12), bas(0xffffff), 0.45, 0.85, 5.5);   // 高光
                add(new THREE.CircleGeometry(0.2, 10), bas(0xffffff), -0.4, -0.2, 5.5);
                g.userData.eye = { halo: halo, iris: iris, pupil: pupil };
            } else if (type === 'puppet') {
                // 伪装怪：平时像柜子或灯柱，靠近时只冒出一对圆圆的大眼睛，像偷看的小猫
                let variant = opt.variant !== undefined ? opt.variant : Math.floor(Math.random() * 2);
                g.userData.variant = variant;
                let eyes = new THREE.Group(); g.add(eyes);
                let wood = lam(0x7b4a24), wood2 = lam(0x5a3416);
                let peek = function (y, z, r) {
                    [-1, 1].forEach(function (sd) {
                        let e = cuteEye(sd * r * 1.25, y, z - 0.4, r, eyes); e.userData.rest = z - 0.4; e.userData.out = z + 0.5;
                        e.scale.setScalar(0.001);
                    });
                };
                if (variant === 0) {
                    add(new THREE.BoxGeometry(5.2, 9.2, 3.8), wood, 0, -0.1, 0);
                    add(new THREE.BoxGeometry(5.8, 0.7, 4.4), wood2, 0, 4.6, 0);
                    add(new THREE.BoxGeometry(5.6, 0.5, 4.2), wood2, 0, -4.6, 0);
                    add(new THREE.BoxGeometry(0.16, 8.2, 0.2), lam(0x2e1a0a), 0, -0.1, 1.95);   // 门缝
                    add(new THREE.SphereGeometry(0.34, 8, 6), lam(0xffc107), -0.7, 0, 2.05); add(new THREE.SphereGeometry(0.34, 8, 6), lam(0xffc107), 0.7, 0, 2.05);
                    peek(2.0, 1.95, 1.05);
                } else {
                    add(new THREE.CylinderGeometry(1.1, 1.5, 0.9, 10), lam(0x37474f), 0, -4.5, 0);
                    add(new THREE.CylinderGeometry(0.5, 0.7, 9.0, 10), lam(0x546e7a), 0, -0.2, 0);
                    add(new THREE.ConeGeometry(2.1, 1.4, 12), lam(0x37474f), 0, 4.2, 0);
                    add(new THREE.SphereGeometry(1.5, 14, 10), bas(0xffe082), 0, 3.0, 0);   // 灯泡
                    peek(2.55, 1.35, 0.55);
                }
                g.userData.eyes = eyes;
            } else if (type === 'high') {
                // 屋顶怪：紫色球，带蝙蝠翅膀
                add(new THREE.SphereGeometry(4.0, 22, 16), lam(0x8e44ad), 0, 0, 0);
                add(new THREE.SphereGeometry(2.6, 16, 12), lam(0xb57edc), 0, -1.0, 1.9);   // 肚皮
                [-1, 1].forEach(function (s) {
                    add(new THREE.ConeGeometry(0.9, 2.2, 6), lam(0x6c3483), s * 2.5, 4.1, 0.2);   // 耳朵
                    add(new THREE.SphereGeometry(0.85, 10, 8), bas(0xffeb3b), s * 1.45, 1.0, 3.35);
                    add(new THREE.SphereGeometry(0.34, 8, 6), bas(0x1b1b1b), s * 1.45, 1.0, 4.05);
                    add(new THREE.ConeGeometry(0.28, 0.9, 5), bas(0xffffff), s * 0.8, -1.7, 3.6).rotation.x = Math.PI;   // 獠牙
                });
                let wingMat = new THREE.MeshLambertMaterial({ color: 0x4a235a, side: THREE.DoubleSide }), boneMat = lam(0x2d1236);
                let shape = new THREE.Shape();
                [[0, 1], [4.5, 5.6], [11.5, 4.4], [8.6, 1.6], [10.0, -2.0], [6.2, -0.2], [5.4, -3.8], [2.6, -0.9], [0, -1.6]].forEach(function (p, i) { if (i) shape.lineTo(p[0], p[1]); else shape.moveTo(p[0], p[1]); });
                let wings = [];
                [-1, 1].forEach(function (s) {
                    let w = new THREE.Group(); w.position.set(s * 3.4, 1.0, -0.6); w.scale.set(s * 0.85, 0.85, 0.85);
                    w.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), wingMat));
                    bone([0, 1, 0.05], [4.5, 5.6, 0.05], 0.3, boneMat, w); [[11.5, 4.4], [10.0, -2.0], [5.4, -3.8]].forEach(function (t) { bone([4.5, 5.6, 0.05], [t[0], t[1], 0.05], 0.18, boneMat, w); });
                    g.add(w); wings.push(w);
                });
                g.userData.wings = wings;
            } else if (type === 'splitter') {
                // 分裂怪：绿色史莱姆（每分裂一次变小：游戏里按碰撞半径缩放整个模型）
                let slime = lam(0x3ddc84, { transparent: true, opacity: 0.86 });
                let blob = add(new THREE.SphereGeometry(4.5, 24, 16), slime, 0, -0.7, 0); blob.scale.set(1, 0.8, 1);
                add(new THREE.SphereGeometry(2.1, 14, 10), lam(0x1b9a56, { transparent: true, opacity: 0.55 }), 0, -1.0, -0.2);
                [[-3.6, -3.3, 1.2], [3.3, -3.4, 1.6], [0.4, -3.7, 3.4], [-1.2, -3.6, -3]].forEach(function (p) { add(new THREE.SphereGeometry(1.0, 8, 6), slime, p[0], p[1], p[2]).scale.y = 0.6; });
                [-1, 1].forEach(function (s) {
                    add(new THREE.SphereGeometry(1.0, 12, 10), bas(0xffffff), s * 1.7, 0.9, 3.95);
                    add(new THREE.SphereGeometry(0.5, 10, 8), bas(0x111111), s * 1.7, 0.8, 4.8);
                });
                let smile = add(new THREE.TorusGeometry(1.35, 0.24, 6, 14, Math.PI), bas(0x0d3b22), 0, -0.2, 4.45); smile.rotation.z = Math.PI;
                let shine = add(new THREE.SphereGeometry(1.0, 10, 8), bas(0xffffff, { transparent: true, opacity: 0.55 }), -2.0, 2.4, 2.5); shine.scale.set(1.3, 0.6, 0.6); shine.rotation.z = 0.5;
                g.userData.blob = blob;
            } else if (type === 'curser') {
                // 诅咒怪：圆滚滚的深紫小幽灵，大黑眼睛带高光、小“o”嘴、腮红，拖一条越来越细的飘带
                let ghost = lam(0x2f1a58, { transparent: true, opacity: 0.9, emissive: 0x120826, depthWrite: false });
                let profPts = [[0.01, 5.2], [1.8, 5.0], [3.2, 4.0], [3.9, 2.4], [4.0, 0.6], [3.6, -1.3], [2.8, -2.9], [1.6, -3.9], [0.01, -4.2]];
                add(new THREE.LatheGeometry(profPts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24), ghost, 0, 0, 0);
                // 脸上的东西贴着脑袋的弧度：按身体在这个高度的半径算出表面位置，往里收 inset，并跟着表面朝向转（侧面看不会伸出轮廓）
                let rAt = function (y) {
                    for (let i = 0; i < profPts.length - 1; i++) {
                        let a = profPts[i], b = profPts[i + 1];
                        if (y <= a[1] && y >= b[1]) return a[0] + (b[0] - a[0]) * (a[1] - y) / (a[1] - b[1]);
                    }
                    return 0.01;
                };
                let hug = function (o, x, y, inset) {
                    let R = rAt(y), slope = (rAt(y + 0.2) - rAt(y - 0.2)) / 0.4, z = Math.sqrt(Math.max(0.01, R * R - x * x));
                    o.rotation.order = 'YXZ'; o.position.set(x, y, z - inset);
                    o.rotation.y = Math.atan2(x, z); o.rotation.x = Math.atan(slope);
                    g.add(o); return o;
                };
                [-1, 1].forEach(function (s) {
                    add(new THREE.SphereGeometry(0.95, 10, 8), ghost, s * 4.0, -0.8, 0.3);   // 小圆手
                    hug(cuteEye(0, 0, 0, 1.0, new THREE.Group()), s * 1.45, 1.7, 0.52);
                    hug(new THREE.Mesh(new THREE.CircleGeometry(0.75, 14), bas(0xff8fb1, { transparent: true, opacity: 0.7, depthWrite: false })), s * 2.3, 0.2, 0.02);   // 腮红
                });
                hug(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 8, 14), bas(0x21122f)), 0, 0.2, 0.12);   // 小“o”嘴
                // 飘带：一条平的带子，越到末端越细，每帧摆一摆
                let N = 14, pos = new Float32Array((N + 1) * 2 * 3), idx = [];
                for (let i = 0; i < N; i++) { let a0 = i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
                let rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setIndex(idx);
                let ribbon = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0x3e2470, emissive: 0x160a2e, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
                ribbon.frustumCulled = false; g.add(ribbon);
                g.userData.ribbon = { geo: rg, n: N };
                huntMobRibbon(g.userData.ribbon, 0, g.userData.t0);
            }
            return g;
        }
        // 飘带的形状：沿着身后（-z）一路往下飘，宽度越来越细到一点；t 是时间，摆起来
        function huntMobRibbon(r, t, t0) {
            let p = r.geo.attributes.position.array, N = r.n;
            for (let i = 0; i <= N; i++) {
                let f = i / N, w = 1.5 * Math.pow(1 - f, 0.9) + 0.02;
                let cx = 2.0 + f * 2.0 + Math.sin(t * 3 - f * 4 + t0) * (0.2 + f * 1.4), cy = -2.8 - f * 2.4 + Math.sin(t * 2 - f * 3 + t0) * 0.4 * f, cz = -1.0 - f * 3.2;
                // 带子的宽度朝上下斜着放，从侧面和正面都看得见
                let wx = w * 0.45, wy = w * 0.9;
                p[i * 6] = cx - wx; p[i * 6 + 1] = cy - wy; p[i * 6 + 2] = cz;
                p[i * 6 + 3] = cx + wx; p[i * 6 + 4] = cy + wy; p[i * 6 + 5] = cz;
            }
            r.geo.attributes.position.needsUpdate = true; r.geo.computeVertexNormals();
        }
        // 每帧动一动：t 是秒，dist 是离玩家多远（伪装怪靠近时冒眼睛）。force 给图鉴用：直接指定冒出来多少（0~1）
        function huntMobAnim(model, t, dist, popForce) {
            let u = model.userData, type = u.mobType;
            if (type === 'angel') {
                let k = 0.5 + 0.5 * Math.sin(t * 2.2 + u.t0);
                u.eye.halo.material.opacity = 0.18 + 0.2 * k; u.eye.pupil.scale.setScalar(0.85 + 0.35 * k);
            } else if (type === 'puppet') {
                let pop = popForce !== undefined ? popForce : Math.max(0, Math.min(1, (46 - dist) / 22));
                u.eyes.children.forEach(function (e, i) {
                    let k = Math.max(0, Math.min(1, pop * 1.4 - i * 0.15));
                    e.scale.setScalar(Math.max(0.001, k)); e.position.z = e.userData.rest + (e.userData.out - e.userData.rest) * k;
                });
                model.position.x = pop > 0.6 ? Math.sin(t * 40) * 0.08 : 0;
            } else if (type === 'high') {
                let f = Math.sin(t * 9 + u.t0) * 0.55;
                u.wings[0].rotation.z = -f; u.wings[1].rotation.z = f;
                model.position.y = Math.sin(t * 3 + u.t0) * 0.35;
            } else if (type === 'splitter') {
                let k = Math.sin(t * 4 + u.t0) * 0.07;
                u.blob.scale.set(1 - k, 0.8 + k * 1.4, 1 - k);
            } else if (type === 'curser') {
                huntMobRibbon(u.ribbon, t, u.t0);
                model.position.y = Math.sin(t * 2 + u.t0) * 0.5;
            }
        }
        // 游戏里的怪：本体是原来那个看不见的碰撞球/圆柱（碰撞、射线、位置都不变），长相挂在它下面
        function huntMobMesh(type, opt) {
            opt = opt || {};
            let geo = type === 'puppet' ? new THREE.CylinderGeometry(2, 2, 10) : type === 'curser' ? new THREE.SphereGeometry(5) : new THREE.SphereGeometry(opt.radius || 4.5);
            let root = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
            let model = huntMobModel(type, opt);
            if (opt.radius) model.scale.setScalar(opt.radius / 4.5);
            root.add(model); root.userData.model = model;
            return root;
        }
        // 每帧给场景里所有怪的长相动一动，并转向玩家
        function huntMobsAnim() {
            let t = performance.now() / 1000;
            entities.forEach(function (e) {
                let m = e.userData.model; if (!m) return;
                let d = e.position.distanceTo(camera.position);
                if (d > 220) return;
                huntMobAnim(m, t, d);
                let want = Math.atan2(camera.position.x - e.position.x, camera.position.z - e.position.z);
                let diff = Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y));
                m.rotation.y += diff * 0.15;
            });
        }
        // 图鉴解锁：怪第一次出现在视野里（在镜头里、不太远、差不多同一层）
        function huntMobSeenCheck(entity) {
            let tp = entity.userData.type; if (!HUNT_MOBS[tp]) return;
            if (!gState.huntMobSeen) gState.huntMobSeen = {};
            if (gState.huntMobSeen[tp]) return;
            if (entity.position.distanceTo(camera.position) < 130 && Math.abs(entity.position.y - camera.position.y) < TILE * 1.2 && viewFrustum.containsPoint(entity.position)) {
                gState.huntMobSeen[tp] = 1; saveProgress();
                blazeFlash('图鉴新增：' + HUNT_MOBS[tp].name);
            }
        }
        function huntMobKill(entity) {
            let tp = entity.userData.type; if (!HUNT_MOBS[tp]) return;
            if (!gState.huntMobKills) gState.huntMobKills = {};
            gState.huntMobKills[tp] = (gState.huntMobKills[tp] || 0) + 1;
            if (!gState.huntMobSeen) gState.huntMobSeen = {};
            gState.huntMobSeen[tp] = 1;
            saveProgress();
        }

        // ── 图鉴“怪物”页：没见过的是剪影和 ？？？；见过的有转动的 3D 模型、名字、介绍、血量速度伤害（高中低）、怎么对付、打死几只 ──
        let mobDex = null;   // { renderer, scene, camera, models, raf }
        function mobDexRenderer() {
            if (mobDex) return mobDex;
            let r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
            r.setPixelRatio(1); r.setSize(220, 220); r.setClearColor(0x000000, 0);
            let sc = new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff, 0.85));
            let dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(8, 14, 12); sc.add(dl);
            let cam = new THREE.PerspectiveCamera(34, 1, 0.5, 200); cam.position.set(0, 3, 24); cam.lookAt(0, 0.5, 0);
            mobDex = { renderer: r, scene: sc, camera: cam, models: {}, raf: 0 };
            return mobDex;
        }
        // 把一种怪画到 2D 画布上。yaw 转角；silhouette 为真画成剪影；bg 给截图用
        function huntMobDraw(canvas, type, yaw, silhouette, t, bg) {
            let D = mobDexRenderer();
            if (!D.models[type]) D.models[type] = huntMobModel(type, { variant: 0 });
            let m = D.models[type]; D.scene.add(m);
            m.rotation.y = yaw; huntMobAnim(m, t || 0, 9999, 0.5 + 0.5 * Math.sin((t || 0) * 1.6));
            D.scene.overrideMaterial = silhouette ? new THREE.MeshBasicMaterial({ color: 0x2b2f3a }) : null;
            D.renderer.setClearColor(bg !== undefined ? bg : 0x000000, bg !== undefined ? 1 : 0);
            D.renderer.setSize(canvas.width, canvas.height, false); D.camera.aspect = canvas.width / canvas.height; D.camera.updateProjectionMatrix();
            D.renderer.render(D.scene, D.camera);
            D.scene.overrideMaterial = null; D.scene.remove(m);
            let c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(D.renderer.domElement, 0, 0, canvas.width, canvas.height);
        }
        function mobDexPage() {
            let seen = gState.huntMobSeen || {}, kills = gState.huntMobKills || {};
            let got = HUNT_MOB_ORDER.filter(function (k) { return seen[k]; }).length;
            let html = '<div style="font-size:12px; color:#888; margin-bottom:8px;">怪物第一次出现在你视野里就会点亮。<br><b>已发现 ' + got + ' / ' + HUNT_MOB_ORDER.length + '</b></div>';
            HUNT_MOB_ORDER.forEach(function (k) {
                let M = HUNT_MOBS[k], on = !!seen[k];
                html += '<div class="mobcard" style="display:flex; gap:10px; margin:6px 0; padding:8px; border-radius:6px; background:' + (on ? '#f3efff' : '#f1f1f1') + ';">' +
                    '<canvas data-mob="' + k + '" width="220" height="220" style="width:96px; height:96px; flex-shrink:0;"></canvas>' +
                    '<div style="flex:1; font-size:12px; line-height:1.6; color:#444;">' +
                    (on ? '<div style="font-size:15px; font-weight:bold; color:#5e35b1;">' + M.name + '</div>' +
                        '<div>' + (HUNT_MOB_INTRO[k] || '') + '</div>' +
                        '<div style="margin:2px 0;"><span class="mobstat">血量 ' + huntMobLevel('hp', M.hp) + '</span> <span class="mobstat">速度 ' + huntMobLevel('speed', M.speed) + '</span> <span class="mobstat">伤害 ' + huntMobLevel('dmg', M.dmg) + '</span></div>' +
                        '<div><b>怎么对付：</b>' + M.tip + '</div>' +
                        '<div style="color:#888;">打死过 ' + (kills[k] || 0) + ' 只</div>'
                        : '<div style="font-size:15px; font-weight:bold; color:#aaa;">？？？</div><div style="color:#aaa;">还没见过。</div>') +
                    '</div></div>';
            });
            return html;
        }
        // 画布每帧转一转
        function mobDexLoop() {
            let body = document.getElementById('book-body');
            if (!body || document.getElementById('book-modal').classList.contains('hidden') || bookTab !== 'mob') { if (mobDex) mobDex.raf = 0; return; }
            let t = performance.now() / 1000, seen = gState.huntMobSeen || {};
            body.querySelectorAll('canvas[data-mob]').forEach(function (cv) { huntMobDraw(cv, cv.getAttribute('data-mob'), 0.5 + t * 0.9, !seen[cv.getAttribute('data-mob')], t); });
            mobDexRenderer().raf = requestAnimationFrame(mobDexLoop);
        }
        function mobDexStart() { let D = mobDexRenderer(); if (!D.raf) D.raf = requestAnimationFrame(mobDexLoop); }

        // ══════════════ 化学寻宝（lab-spec 7.1）══════════════
        // 猫盾寻宝的一个开关（gState.chemHunt），不是新地图：只开简单图、没有怪、宝箱只出原料和粒子包（带回实验室仓库箱，不卖不结算、没有金币）、
        // 地上刷 0–2 桶石油、一半的图有暗室（里面一个隐藏宝箱，内容 ×2）、带灯泡 + 电池（+ 开关）进暗室。
        // 实验室（js/18-lab.js）是 Code2 的文件，这里只调它的 labSt / labDef / labName。物品用实验室的 key（labKey）和数量（cnt）。
        const CHEM_RAW = [['coal', 30], ['iron', 25], ['a:29:34', 20], ['sand', 20], ['salt', 5]];   // 原料权重：煤、铁块、铜-63、沙子、食盐（食盐概率低）
        // 宝箱掉落表（我定的，规格里没给数）：raw = 出原料的概率（剩下出粒子包）；rawN / packN = 一箱的个数范围
        const CHEM_LOOT = {
            wood: { raw: 0.70, rawN: [1, 2], packN: [1, 1] },
            silver: { raw: 0.55, rawN: [2, 3], packN: [1, 1] },
            gold: { raw: 0.40, rawN: [3, 4], packN: [1, 2] }
        };
        const CHEM_DARK_BASE = 0.5, CHEM_DARK_STEP = 0.15, CHEM_BAT_SECS = 180, CHEM_KIT_MAX = 6;
        let chem = null;   // 这一局的状态（chemSetupMap 里建）
        let chemPrevDiff = 'easy';
        function chemItem(key, cnt) {
            let d = labDef(key);
            return { n: d.name + (cnt > 1 ? ' ×' + cnt : ''), labKey: key, cnt: cnt, v: 0, w: 1, tex: 'generic', c: d.col, chem: true };
        }
        function chemRoll(rnd, range) { return range[0] + Math.floor(rnd() * (range[1] - range[0] + 1)); }
        // 一个箱子的东西：原料（带数量）或粒子包（质子数 1–26，中子 0–2 倍质子数）。mul = 暗室里隐藏宝箱的 2 倍
        function chemRollChest(boxType, rnd, mul) {
            rnd = rnd || Math.random; mul = mul || 1;
            let t = CHEM_LOOT[boxType] || CHEM_LOOT.wood;
            if (rnd() < t.raw) {
                let sum = CHEM_RAW.reduce(function (s, r) { return s + r[1]; }, 0), x = rnd() * sum, key = CHEM_RAW[0][0];
                for (let i = 0; i < CHEM_RAW.length; i++) { x -= CHEM_RAW[i][1]; if (x < 0) { key = CHEM_RAW[i][0]; break; } }
                return chemItem(key, chemRoll(rnd, t.rawN) * mul);
            }
            let z = 1 + Math.floor(rnd() * 26), n = Math.floor(rnd() * (2 * z + 1));
            return chemItem('pack:' + z + ':' + n, chemRoll(rnd, t.packN) * mul);
        }
        // 开局：从实验室仓库箱取灯（灯泡 + 电池，开关可带可不带，一共最多 6 件）。没灯泡或没电池就不带
        function chemTakeKit() {
            let L = labSt(), kit = { bulb: 0, sw: 0, bats: [] };
            if ((L.box.bulb || 0) < 1 || (L.box.bat || 0) < 1) return kit;
            let take = function (k, n) { L.box[k] -= n; if (L.box[k] <= 0) delete L.box[k]; };
            take('bulb', 1); kit.bulb = 1;
            if ((L.box.switch || 0) >= 1) { take('switch', 1); kit.sw = 1; }
            let n = Math.min(L.box.bat, CHEM_KIT_MAX - kit.bulb - kit.sw);
            take('bat', n); for (let i = 0; i < n; i++) kit.bats.push(CHEM_BAT_SECS);
            return kit;
        }
        function chemKitText(kit) {
            return kit.bulb ? '灯泡 ×1' + (kit.sw ? '、开关 ×1' : '') + '、电池 ×' + kit.bats.length : '';
        }
        function chemHuntStart() {
            if (lobbyParty.length > 0) { showSysModal('提示', '化学寻宝先自己玩，先退出队伍。', [{ label: '知道了' }]); return; }
            chemPrevDiff = gState.mapDifficulty; gState.mapDifficulty = 'easy';
            gState.chemHunt = true; gState.chemRun = true;
            chem = { kit: chemTakeKit(), fresh: true };
            huntOptOut = false; huntRebuildTeam(); requestEnterMap();
        }
        // 造完图以后（buildProceduralMaze 末尾）：没怪、没上交、随时能撤离，地上放石油，暗室和隐藏宝箱
        function chemSetupMap() {
            for (let wi = 0; wi < MOB_WAVES_AT.length; wi++) gState['wave' + (wi + 1) + 'Spawned'] = true;   // 没有怪
            gState.monstersSpawned = true;
            gState.extractTarget = 0;
            let sp = document.getElementById('submit-progress'); if (sp) { sp.innerText = '化学寻宝：捡够了回出生点撤离'; sp.style.color = '#80cbc4'; }
            ['btn-submit', 'btn-lottery'].forEach(function (id) { let b = document.getElementById(id); if (b) b.classList.add('hidden'); });
            huntRefreshSubmitUI();
            let kit = (chem && chem.kit) || { bulb: 0, sw: 0, bats: [] };
            chem = { kit: kit, hiddenOpened: false, zone: null, on: true, lamp: null, fog0: null, bg0: null, dark: false };
            // 石油：每趟 0–2 桶，地上随机一格
            let cells = [];
            for (let f = 0; f < FLOORS; f++) for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) {
                let c = maze[f] && maze[f][z] && maze[f][z][x]; if (c && c.type === 0 && !(f === 0 && x <= 2 && z <= 2)) cells.push({ f: f, x: x, z: z });
            }
            let oil = Math.min(cells.length, Math.floor(seededRandom() * 3));
            for (let i = 0; i < oil; i++) {
                let s = cells.splice(Math.floor(seededRandom() * cells.length), 1)[0];
                let it = chemItem('oil', 1); it.n = '石油'; it.c = 0x212121;
                let m = huntGroundMesh(it); m.position.set(s.x * TILE, s.f * TILE + 1.5, s.z * TILE);
                m.userData = Object.assign({}, it, { isItem: true, vel: new THREE.Vector3(0, 0, 0) });
                huntItemGlow(m); scene.add(m); groundItems.push(m);
            }
            // 暗室：一半的图有（连着没开隐藏宝箱的局数一局 +15%），选一个离出生点远的一格死角，周围 3×3 格是暗的
            if (seededRandom() < Math.min(1, CHEM_DARK_BASE + (gState.chemDarkBoost || 0))) {
                let leaves = cells.filter(function (s) { return s.f === 0 && s.x + s.z > 12 && maze[0][s.z][s.x].isLeaf; });
                if (!leaves.length) leaves = cells.filter(function (s) { return s.f === 0 && s.x + s.z > 12; });
                if (leaves.length) {
                    let s = leaves[Math.floor(seededRandom() * leaves.length)];
                    chem.zone = { x: s.x, z: s.z };
                    let c = huntChestModel('secret');
                    c.position.set(s.x * TILE, 2, s.z * TILE);
                    c.userData = { isChest: true, type: 'gold', opened: false, hidden: true, chemHidden: true, loot: chemRollChest('gold', seededRandom, 2) };
                    scene.add(c); chests.push(c);
                }
            }
            // 灯：预先放一个强度为 0 的点光源挂在镜头上，用强度开关，不增删光源（r128 增删会重新编译着色器）
            let light = new THREE.PointLight(0xfff3c4, 0, HUNT_M * 24); camera.add(light); chem.light = light;
            chem.sw = false;   // 带了开关：默认关，按 L 开关；没带开关：一直亮
            chemHud();
        }
        function chemLampOn() { let k = chem && chem.kit; return !!(k && k.bulb && k.bats.length && (!k.sw || chem.sw)); }
        function chemInDark() {
            if (!chem || !chem.zone || gState.isDead) return false;
            let cx = Math.floor((camera.position.x + TILE / 2) / TILE), cz = Math.floor((camera.position.z + TILE / 2) / TILE);
            return camera.position.y < TILE && Math.abs(cx - chem.zone.x) <= 1 && Math.abs(cz - chem.zone.z) <= 1;
        }
        function chemHud() {
            let el = document.getElementById('chem-lamp'); if (!el) return;
            let k = chem && chem.kit;
            if (!gState.chemHunt || !k || !k.bulb) { el.style.display = 'none'; return; }
            let left = k.bats.length ? Math.ceil(k.bats[0]) : 0, more = Math.max(0, k.bats.length - 1);
            el.innerText = '灯 ' + (chemLampOn() ? '亮' : (k.bats.length ? '关' : '没电了')) + (k.bats.length ? '　电 ' + left + ' 秒' + (more ? ' + ' + more + ' 块' : '') : '') + (k.sw ? '　按 L 开关' : '');
            el.style.display = 'block';
        }
        function chemToggleLamp() { if (chem && chem.kit && chem.kit.sw) { chem.sw = !chem.sw; chemHud(); } }
        // 每帧（猫盾寻宝主循环里调）：灯耗电、暗室里视野只有 2 米（没灯）、开灯放宽
        function chemTick(dt) {
            if (!chem || !chem.on) return;
            let k = chem.kit, on = chemLampOn();
            if (on) {
                k.bats[0] -= dt;
                if (k.bats[0] <= 0) { k.bats.shift(); if (!k.bats.length) blazeFlash('灯没电了'); }
            }
            if (chem.light) chem.light.intensity = chemLampOn() ? 1.1 : 0;
            let dark = chemInDark();
            if (dark !== chem.dark) {
                chem.dark = dark;
                if (dark) { chem.fog0 = scene.fog; chem.bg0 = scene.background; }
            }
            if (dark) {
                let lit = chemLampOn();
                scene.background = new THREE.Color(0x000000);
                scene.fog = new THREE.Fog(0x000000, lit ? HUNT_M * 4 : HUNT_M * 0.5, lit ? HUNT_M * 18 : HUNT_M * 2);   // 没灯：2 米外全黑
            } else if (chem.fog0 !== null && (scene.fog !== chem.fog0)) { scene.fog = chem.fog0; scene.background = chem.bg0; }
            chem.hud = (chem.hud || 0) - dt; if (chem.hud <= 0) { chem.hud = 0.25; chemHud(); }
        }
        // 暗室里的隐藏宝箱开了（08-night.js 开箱处调）
        function chemOnChestOpened(c) { if (chem && c && c.userData.chemHidden) chem.hiddenOpened = true; }
        // 撤离：箱子里的原料和粒子包进实验室仓库箱；灯剩下的东西也还回去。返回给结算框的一句话
        function chemExtract() {
            let moved = {}, lost = 0;
            carriedSlots().forEach(function (sl) {
                let it = sl[0][sl[1]]; if (!it || !it.chem) return;
                if (labBoxAdd(it.labKey, it.cnt || 1)) moved[it.labKey] = (moved[it.labKey] || 0) + (it.cnt || 1); else lost += it.cnt || 1;
                sl[0][sl[1]] = null;
            });
            let k = chem && chem.kit;
            if (k && k.bulb) {
                labBoxAdd('bulb', 1); if (k.sw) labBoxAdd('switch', 1);
                k.bats.forEach(function (s) { labBoxAdd(s >= CHEM_BAT_SECS - 0.5 ? 'bat' : 'bat:' + Math.max(1, Math.round(s / CHEM_BAT_SECS * 180)), 1); });
                k.bulb = 0; k.sw = 0; k.bats = [];
            }
            let names = Object.keys(moved).map(function (key) { return labName(key) + ' ×' + moved[key]; });
            return '<br>带回实验室仓库箱：' + (names.length ? names.join('、') : '什么都没捡到') + (lost ? '。仓库箱满了，' + lost + ' 个没放下' : '');
        }
        // 一局结束（撤离、失败、中途退出，都走 finishGame）：暗室概率累加——这一局没开隐藏宝箱 +15%，开了回到 50%
        function chemRunEnd(won) {
            if (chem) {
                if (chem.light) { chem.light.intensity = 0; camera.remove(chem.light); chem.light = null; }
                if (chem.fog0 !== null && scene) { scene.fog = chem.fog0; scene.background = chem.bg0; }
                gState.chemDarkBoost = chem.hiddenOpened ? 0 : Math.min(CHEM_DARK_BASE, Math.round(((gState.chemDarkBoost || 0) + CHEM_DARK_STEP) * 100) / 100);
            }
            let el = document.getElementById('chem-lamp'); if (el) el.style.display = 'none';
            gState.chemRun = false; gState.mapDifficulty = chemPrevDiff; gState.quitNoPay = true;   // 没有金币
            chem = null;
        }

        // ══════════════ Boss 测试版（docs/boss.md 方案 A，排队第 8 条）══════════════
        // 开关：网址带 ?bossdebug=1 才有（记在本机 TH_bossdebug，?bossdebug=0 清掉）；不带的时候猫盾寻宝跟原来一模一样（不多取随机数、宝箱照旧）。
        // 联机时以房主开局时的开关为准（START_MAP 里的 boss 字段），各端造出来的图才一样。
        // 中等图：伪装怪放大 2.2 倍（扑击）；困难图：凝视怪放大 2.8 倍、速度 40（冲撞）。简单图、地图 4、教程、化学寻宝没有 Boss。
        // Boss 本体各端各自跑（只追本地玩家），只有血量归房主：队员打到发 BOSS_HIT，房主扣血广播 BOSS_HP（带最后一击的人 by），房主以外发的不认。
        // 掉落只给最后一击的人；掉什么造图时就按种子定好（huntAssignLoot 里，箱子之后、信号接收器之前），另带 1 个大金（占每图大金上限）。
        const BOSS_DBG_KEY = 'TH_bossdebug';
        function bossDebugRead() {
            let q = null;
            try { let m = /[?&]bossdebug=([01])(&|$)/.exec(location.search); if (m) q = m[1]; } catch (e) { }
            if (q === '1') { try { localStorage.setItem(BOSS_DBG_KEY, '1'); } catch (e) { } return true; }
            if (q === '0') { try { localStorage.removeItem(BOSS_DBG_KEY); } catch (e) { } return false; }
            try { return localStorage.getItem(BOSS_DBG_KEY) === '1'; } catch (e) { return false; }
        }
        let BOSS_DBG_CACHE = null;
        function bossDebugOn() { if (BOSS_DBG_CACHE === null) BOSS_DBG_CACHE = bossDebugRead(); return BOSS_DBG_CACHE; }
        let huntBossRun = false;   // 这一局开着 Boss 测试版（房主开局时定）
        // 数值（作者定的）。冒烟会读这些数，别写死在别处
        const HUNT_BOSS = {
            med: { mob: 'puppet', name: '伪装怪头目', scale: 2.2, hp: 200, speed: 30, move: 'pounce', wind: 1.2, radius: 12, dmg: 30, cd: 6, baseP: 0.10,
                gems: [['b_amet', 50], ['b_ruby', 30], ['b_sapph', 20]] },
            hard: { mob: 'angel', name: '凝视怪头目', scale: 2.8, hp: 600, speed: 40, move: 'charge', wind: 1.5, len: 70, dmg: 50, cd: 8, stun: 2, dashSpeed: 140, baseP: 0.25,
                gems: [['b_ruby', 40], ['b_sapph', 30], ['b_emer', 20], ['b_dia', 10]] }
        };
        const HUNT_BOSS_LEASH = 5 * TILE;    // 离守点超过这么远就回去
        const HUNT_BOSS_HIT_MAX = 150;       // 一下最多扣这么多（猫盾骑士剑 150），房主收到更大的按这个算
        const HUNT_BOSS_HIT_GAP = 0.8;       // 房主收同一个人的 BOSS_HIT 最短间隔（秒），武器冷却是 1 秒
        // 新宝石和头目皇冠（4.2 节的"乙"：老的王冠底座和 6 颗老宝石在开着 Boss 时不再从宝箱掉，已有的照老规则能镶能卖）
        const BOSS_GEMS = [
            { id: 'b_amet', n: '紫水晶', c: 0x9c27b0, v: 5000 },
            { id: 'b_ruby', n: '红宝石', c: 0xd50000, v: 8000 },
            { id: 'b_sapph', n: '蓝宝石', c: 0x1565c0, v: 10000 },
            { id: 'b_emer', n: '祖母绿', c: 0x00a152, v: 15000 },
            { id: 'b_dia', n: '钻石', c: 0xb3e5fc, v: 30000 }
        ];
        // 头目皇冠的 6 个孔：5 种新宝石各 1 颗，第 6 个孔再镶 1 颗钻石
        const BOSS_CROWN_SLOTS = [['b_amet', 'b_amet'], ['b_ruby', 'b_ruby'], ['b_sapph', 'b_sapph'], ['b_emer', 'b_emer'], ['b_dia', 'b_dia'], ['b_dia2', 'b_dia']];
        const BOSS_BASE_V = 40000;
        function bossGemDef(id) { return BOSS_GEMS.filter(function (g) { return g.id === id; })[0] || null; }
        function bossGemItem(g) { if (typeof g === 'string') g = bossGemDef(g); return { n: g.n, v: g.v, w: 1, tex: 'jade', c: g.c, type: 'bgem', gem: g.id, gold: true }; }
        function bossBaseItem() { return { n: '头目皇冠底座', v: BOSS_BASE_V, w: 3, tex: 'disc', c: 0x8d6e63, type: 'bbase', sock: {} }; }
        function bossCrownCount(it) { let n = 0; BOSS_CROWN_SLOTS.forEach(function (s) { if (it.sock && it.sock[s[0]]) n++; }); return n; }
        // 这颗宝石能镶进哪个孔（钻石先镶第 5 个孔，再镶第 6 个），没有空孔返回 null
        function bossCrownFreeSlot(base, gemId) {
            let s = BOSS_CROWN_SLOTS.filter(function (q) { return q[1] === gemId && !(base.sock && base.sock[q[0]]); })[0];
            return s ? s[0] : null;
        }
        function bossCrownSocket(base, gemId) {
            if (!base || base.type !== 'bbase') return false;
            let slot = bossCrownFreeSlot(base, gemId), g = bossGemDef(gemId);
            if (!slot || !g) return false;
            base.sock = base.sock || {}; base.sock[slot] = 1;
            base.v = BOSS_BASE_V + BOSS_CROWN_SLOTS.reduce(function (s, q) { return s + (base.sock[q[0]] ? bossGemDef(q[1]).v : 0); }, 0);
            if (bossCrownCount(base) >= BOSS_CROWN_SLOTS.length) {
                base.n = '头目皇冠'; base.type = 'bcrown'; base.v = 0; base.w = 4; base.tex = 'cup'; base.c = 0xffd54f;
            } else base.n = '头目皇冠底座 ' + bossCrownCount(base) + '/' + BOSS_CROWN_SLOTS.length + '';
            return true;
        }
        function bossOwnsCrown() { return gState.inv.concat(gState.garage).some(function (q) { return q && q.type === 'bcrown'; }); }
        // 头顶标志（4.3 节做法 1：画进名字牌）：gState.overMark = null / 'crown'（以后彩蛋 8 的 'mycat' 也用这个字段，二选一）
        function myMark() { return gState.overMark === 'crown' && bossOwnsCrown() ? 'crown' : null; }
        function peerMarkOf(id) { let p = roomPeers[id]; return p && p.mark === 'crown' ? 'crown' : null; }
        function labelMarkOf(text) { if (!text) return null; if (text === gState.id) return myMark(); return roomPeers[text] ? peerMarkOf(text) : null; }
        function bossCrownWear(on) {
            if (on && !bossOwnsCrown()) return;
            gState.overMark = on ? 'crown' : null; saveProgress(); roomHello();
            if (!isPlaying) initGarage();
        }
        // 名字牌上画一个小皇冠（cx, cy 是中心）
        function drawMarkCrown(ctx, cx, cy, s) {
            ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
            ctx.beginPath(); ctx.moveTo(-14, 9); ctx.lineTo(-16, -8); ctx.lineTo(-7, 0); ctx.lineTo(0, -12); ctx.lineTo(7, 0); ctx.lineTo(16, -8); ctx.lineTo(14, 9); ctx.closePath();
            ctx.fillStyle = '#ffd54f'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#b8860b'; ctx.stroke();
            ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(0, 3, 3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // ── 造图时：掉落（huntAssignLoot 里调）和位置（buildProceduralMaze 末尾调）──
        function huntBossKind() {
            if (!huntBossRun || gState.tutorial || gState.chemHunt) return null;
            return HUNT_BOSS[gState.mapDifficulty] ? gState.mapDifficulty : null;
        }
        let huntBossLoot = null, huntBoss = null, huntBossFx = null;
        function huntBossPickGem(list, r) {
            let tot = list.reduce(function (s, q) { return s + q[1]; }, 0), acc = 0;
            for (let i = 0; i < list.length; i++) { acc += list[i][1] / tot; if (r < acc) return list[i][0]; }
            return list[list.length - 1][0];
        }
        // 只在有 Boss 的图上取随机数：先定底座还是宝石，再抽大金（huntTakeBig 占上限，用完了改出金色一档）
        function huntBossRollLoot(rnd) {
            let k = huntBossKind(); if (!k) return null;
            let B = HUNT_BOSS[k], pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
            let first = rnd() < B.baseP ? bossBaseItem() : bossGemItem(huntBossPickGem(B.gems, rnd()));
            return [first, huntTakeBig(huntBigPool('gold'), pick)];
        }
        function huntBossHumans() { return Math.max(1, Math.min(HUNT_TEAM_SIZE, (gState.team || []).filter(function (m) { return m && !m.isAI; }).length)); }
        function huntBossMaxHp(kind, humans) { return Math.round(HUNT_BOSS[kind].hp * (1 + 0.5 * ((humans || 1) - 1))); }
        function huntBossCellOf(p) { return { f: Math.max(0, Math.min(FLOORS - 1, Math.floor((p.y - 0.5) / TILE))), x: Math.floor((p.x + TILE / 2) / TILE), z: Math.floor((p.z + TILE / 2) / TILE) }; }
        function huntBossSafeCell(f, x, z) { return f === 0 && x <= 2 && z <= 2; }
        // 守点：离出生点最远的金箱子旁边的一格空地（不在出生点那 3×3 里）；没有金箱子就用最远的箱子
        function huntBossHome() {
            let spawn = new THREE.Vector3(TILE, 0, TILE);
            let list = chests.filter(function (c) { return c.userData.type === 'gold' && !c.userData.hidden; });
            if (!list.length) list = chests.filter(function (c) { return !c.userData.hidden; });
            if (!list.length) return null;
            let far = list.reduce(function (a, c) { return c.position.distanceTo(spawn) > a.position.distanceTo(spawn) ? c : a; });
            let cc = huntBossCellOf(far.position), best = null;
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {   // 箱子那一格留给箱子，站在旁边一格
                if (best) return;
                let x = cc.x + d[0], z = cc.z + d[1], c = maze[cc.f] && maze[cc.f][z] && maze[cc.f][z][x];
                if (!c || c.type === 1 || huntBossSafeCell(cc.f, x, z)) return;
                best = { f: cc.f, x: x, z: z };
            });
            if (!best) best = cc;
            return { chest: far, cell: best };
        }
        function huntBossSetup() {
            huntBossClear();
            let k = huntBossKind(); if (!k || HUNT_TEST_NOMOB) return;
            let h = huntBossHome(); if (!h) return;
            let B = HUNT_BOSS[k], R = 4.5 * B.scale;
            let root = new THREE.Mesh(new THREE.SphereGeometry(R, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
            let model = huntBossMergeModel(huntMobModel(B.mob, B.mob === 'puppet' ? { variant: 0 } : {}));
            model.scale.setScalar(B.scale); root.add(model);
            let home = new THREE.Vector3(h.cell.x * TILE, h.cell.f * TILE + R, h.cell.z * TILE);
            root.position.copy(home);
            let hp = huntBossMaxHp(k, huntBossHumans());
            root.userData = { type: 'boss', kind: k, mob: B.mob, name: B.name, hp: hp, maxHp: hp, speed: B.speed, model: model, R: R, fl: h.cell.f,
                home: home, chest: h.chest, st: 'idle', t: 0, cd: 2, dir: null, aim: null, left: 0, hitDone: false, dead: false, seenT: 0, gap: {} };
            scene.add(root); entities.push(root); huntBoss = root;
            // 预警：一个预先造好的网格，显示／隐藏（扑击是地上的红圈，冲撞是红色长条）
            let fx = B.move === 'pounce' ? new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.4, depthWrite: false }))
                : new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.4, depthWrite: false }));
            fx.rotation.x = -Math.PI / 2; fx.visible = false; fx.renderOrder = 5;
            mapExtraAdd(fx); huntBossFx = fx;
            huntBossBar();
        }
        // 老怪的模型零件太多（伪装怪 12 个网格），Boss 只要几个 draw：按材质把零件合并成几块（不再动眼睛这些小动画，转身还在）
        function huntBossMergeModel(model) {
            model.updateMatrixWorld(true);
            let inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), groups = {}, order = [];
            model.traverse(function (o) {
                if (!o.isMesh || !o.visible || !o.geometry || Array.isArray(o.material)) return;
                let m = o.material, key = [m.type, m.color ? m.color.getHex() : 0, m.transparent ? 1 : 0, m.opacity, m.side, m.depthWrite ? 1 : 0, m.blending].join('|');
                if (!groups[key]) { groups[key] = { mat: m, pos: [], nor: [], uv: [] }; order.push(key); }
                let g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
                if (g.index) g = g.toNonIndexed();
                if (!g.attributes.normal) g.computeVertexNormals();
                groups[key].pos.push(g.attributes.position.array); groups[key].nor.push(g.attributes.normal.array);
                groups[key].uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
                g.dispose();
            });
            let out = new THREE.Group(); out.userData = { mobType: 'boss', t0: 0 };
            let cat = function (list) { let n = list.reduce(function (s, a) { return s + a.length; }, 0), r = new Float32Array(n), k = 0; list.forEach(function (a) { r.set(a, k); k += a.length; }); return r; };
            order.forEach(function (key) {
                let G = groups[key], geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(cat(G.pos), 3));
                geo.setAttribute('normal', new THREE.BufferAttribute(cat(G.nor), 3));
                geo.setAttribute('uv', new THREE.BufferAttribute(cat(G.uv), 2));
                out.add(new THREE.Mesh(geo, G.mat));
            });
            model.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });   // 材质还要用，只扔几何体
            return out;
        }
        function huntBossClear() {
            huntBoss = null; huntBossFx = null;
            let b = document.getElementById('boss-bar'); if (b) b.style.display = 'none';
        }

        // ── 血条（DOM，屏幕上方）──
        function huntBossBar() {
            let el = document.getElementById('boss-bar');
            if (!el) {
                el = document.createElement('div'); el.id = 'boss-bar';
                el.style.cssText = 'position:fixed; top:176px; left:50%; transform:translateX(-50%); width:min(420px, 70vw); z-index:40; pointer-events:none; display:none; text-align:center; font:bold 14px sans-serif; color:#fff; text-shadow:0 1px 2px #000;';
                el.innerHTML = '<div id="boss-bar-name"></div><div style="height:12px; background:rgba(0,0,0,0.55); border:1px solid #ffcdd2; border-radius:6px; overflow:hidden; margin-top:2px;"><div id="boss-bar-fill" style="height:100%; width:100%; background:linear-gradient(90deg,#ff1744,#ff8a80);"></div></div>';
                document.body.appendChild(el);
            }
            return el;
        }
        function huntBossBarSync(show) {
            let el = huntBossBar(), u = huntBoss && huntBoss.userData;
            if (!u || !show) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
            if (el.style.display !== 'block') el.style.display = 'block';
            let txt = u.name + '　' + Math.max(0, Math.ceil(u.hp)) + ' / ' + u.maxHp;
            if (el.dataset.txt === txt) return;   // 每帧都会调，没变就不碰 DOM
            el.dataset.txt = txt;
            document.getElementById('boss-bar-name').innerText = txt;
            document.getElementById('boss-bar-fill').style.width = Math.max(0, Math.min(100, u.hp / u.maxHp * 100)) + '%';
        }

        // ── 打 Boss：只有真人；血量归房主 ──
        function huntBossHit(dmg) {
            let u = huntBoss && huntBoss.userData; if (!u || u.dead) return;
            u.seenT = 5;
            if (huntBigSolo()) huntBossApply(dmg, gState.id);
            else bc.postMessage({ type: 'BOSS_HIT', target: huntBigLeader(), sender: gState.id, dmg: dmg });
        }
        // 房主（或单人）扣血；有真人队友就广播
        function huntBossApply(dmg, by) {
            let u = huntBoss && huntBoss.userData; if (!u || u.dead) return;
            let hp = Math.max(0, u.hp - Math.max(0, Math.min(HUNT_BOSS_HIT_MAX, +dmg || 0)));
            if (huntHasHumanMates()) bc.postMessage({ type: 'BOSS_HP', target: '*', sender: gState.id, hp: hp, by: by });
            huntBossSetHp(hp, by);
        }
        function huntBossSetHp(hp, by) {
            let u = huntBoss && huntBoss.userData; if (!u || u.dead) return;
            u.hp = Math.min(u.hp, hp); u.seenT = Math.max(u.seenT, 3);
            huntBossBarSync(true);
            if (u.hp <= 0) huntBossDie(by);
        }
        function huntBossOnHit(m) {
            if (m.target !== gState.id || !isPlaying || huntBigLeader() !== gState.id) return;
            if (!(gState.team || []).some(function (x) { return x && !x.isAI && x.id === m.sender && x.id !== gState.id; })) return;   // 只认自己队里的真人
            let u = huntBoss && huntBoss.userData; if (!u || u.dead) return;
            let now = performance.now() / 1000;
            if (u.gap[m.sender] && now - u.gap[m.sender] < HUNT_BOSS_HIT_GAP) return;
            u.gap[m.sender] = now;
            huntBossApply(m.dmg, m.sender);
        }
        function huntBossOnHp(m) {
            if (!isPlaying || m.sender === gState.id || m.sender !== huntBigLeader() || typeof m.hp !== 'number') return;   // 只认房主
            huntBossSetHp(m.hp, typeof m.by === 'string' ? m.by : null);
        }
        function huntBossDie(by) {
            let e = huntBoss, u = e && e.userData; if (!u || u.dead) return;
            u.dead = true;
            if (huntBossFx) huntBossFx.visible = false;
            if (by === gState.id) {
                huntTaskEvent('kill');
                (huntBossLoot || []).forEach(function (it, i) {
                    if (!it) return;
                    let item = Object.assign({}, it); if (it.sock) item.sock = {};
                    let box = huntGroundMesh(item);
                    box.position.set(e.position.x, u.fl * TILE + 3, e.position.z);
                    let ang = i * Math.PI + 0.6;
                    box.userData = Object.assign({}, item, { isItem: true, vel: new THREE.Vector3(Math.cos(ang) * 14, 0, Math.sin(ang) * 14) });
                    huntItemGlow(box); scene.add(box); groundItems.push(box);
                });
                blazeFlash('打倒了' + u.name + '！');
            } else blazeFlash(u.name + '被打倒了');
            scene.remove(e); let i = entities.indexOf(e); if (i > -1) entities.splice(i, 1);
            setTimeout(function () { if (!huntBoss || huntBoss.userData.dead) huntBossBarSync(false); }, 2500);
        }

        // ── 每帧（handleThrownItemsAndEntitiesEngine 里，时空沙漏停着的时候不走）──
        function huntBossPlayerOk(u) {
            if (gState.isDead || gState.hasLeft || gState.inSafeZone) return false;
            return playerFloor() === u.fl;
        }
        function huntBossFlat(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
        function huntBossStep(e, dx, dz) {
            let u = e.userData, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4)), x0 = e.position.x, z0 = e.position.z;
            for (let i = 0; i < n; i++) {
                let px = e.position.x, pz = e.position.z;
                moveWithCollision(e, dx / n, dz / n);
                let c = huntBossCellOf({ x: e.position.x, y: u.fl * TILE + 1, z: e.position.z });
                if (huntBossSafeCell(c.f, c.x, c.z)) { e.position.x = px; e.position.z = pz; break; }   // 不进安全区
            }
            return Math.hypot(e.position.x - x0, e.position.z - z0);
        }
        function huntBossHurt(dmg) {
            gState.hp -= dmg; updateHUD();
            if (gState.hp <= 0) triggerAgentDeath();
        }
        function huntBossTick(e, dt) {
            let u = e.userData, B = HUNT_BOSS[u.kind]; if (u.dead) return;
            let p = camera.position, d = huntBossFlat(p, e.position);
            if (u.seenT > 0) u.seenT -= dt;
            let ok = huntBossPlayerOk(u);
            if (ok && d < 60) introOnce('hunt.boss', '头目', '它守着最远的金箱子，血很厚。<br>地上变红就快躲开。打倒它会掉好东西。');
            let inView = viewFrustum.containsPoint(e.position) && d < 130 && playerFloor() === u.fl;
            huntBossBarSync(inView || u.seenT > 0);
            // 被看着就不能走（伪装怪：在视野里；凝视怪：正对着看），但招式照出
            let seen = u.mob === 'puppet' ? viewFrustum.containsPoint(e.position) : (function () { let cd = new THREE.Vector3(); camera.getWorldDirection(cd); return cd.dot(e.position.clone().sub(p).normalize()) > 0.5 && d < 150; })();
            let far = e.position.distanceTo(u.home) > HUNT_BOSS_LEASH || (ok && huntBossFlat(p, u.home) > HUNT_BOSS_LEASH + 60);
            let blink = false;
            if (u.st === 'wind') {
                u.t -= dt; blink = true;
                if (B.move === 'charge') {   // 长条跟着 Boss 的位置走，方向开始时就定了
                    huntBossFx.position.set(e.position.x + u.dir.x * B.len / 2, u.fl * TILE + 0.35, e.position.z + u.dir.z * B.len / 2);
                }
                if (u.t <= 0) {
                    huntBossFx.visible = false;
                    if (B.move === 'pounce') {
                        huntBossStep(e, u.aim.x - e.position.x, u.aim.z - e.position.z);
                        if (huntBossPlayerOk(u) && huntBossFlat(p, u.aim) <= B.radius) huntBossHurt(B.dmg);
                        u.st = 'idle'; u.cd = B.cd;
                    } else { u.st = 'dash'; u.left = B.len; u.hitDone = false; }
                }
            } else if (u.st === 'dash') {
                let step = Math.min(u.left, B.dashSpeed * dt), moved = huntBossStep(e, u.dir.x * step, u.dir.z * step);
                u.left -= step;
                if (!u.hitDone && huntBossPlayerOk(u) && huntBossFlat(p, e.position) < u.R + 4) { u.hitDone = true; huntBossHurt(B.dmg); }
                if (u.left <= 0 || moved < step * 0.3) { u.st = 'stun'; u.t = B.stun; }
            } else if (u.st === 'stun') {
                u.t -= dt; if (u.t <= 0) { u.st = 'idle'; u.cd = B.cd; }
            } else {
                if (u.cd > 0) u.cd -= dt;
                if (far || !ok) {   // 拉得太远、玩家倒了／回安全区／换了楼层：回守点
                    let back = huntBossFlat(e.position, u.home);
                    if (back > 3) huntBossStep(e, (u.home.x - e.position.x) / back * u.speed * dt, (u.home.z - e.position.z) / back * u.speed * dt);
                } else if (d < 120) {
                    let range = B.move === 'pounce' ? u.R + 25 : 80;   // 扑击：玩家打得到它的距离就会扑
                    if (u.cd <= 0 && d < range) {
                        u.st = 'wind'; u.t = B.wind;
                        if (B.move === 'pounce') {
                            u.aim = new THREE.Vector3(p.x, u.fl * TILE, p.z);
                            huntBossFx.scale.set(B.radius, B.radius, 1); huntBossFx.position.set(p.x, u.fl * TILE + 0.35, p.z);
                        } else {
                            u.dir = new THREE.Vector3(p.x - e.position.x, 0, p.z - e.position.z).normalize();
                            huntBossFx.rotation.set(-Math.PI / 2, 0, Math.atan2(-u.dir.x, -u.dir.z));   // 平面的长边（本地 y）转到冲的方向
                            huntBossFx.scale.set(u.R * 2, B.len, 1);
                            huntBossFx.position.set(e.position.x + u.dir.x * B.len / 2, u.fl * TILE + 0.35, e.position.z + u.dir.z * B.len / 2);
                        }
                        huntBossFx.visible = true;
                    } else if (!seen && d > u.R + 2) {
                        huntBossStep(e, (p.x - e.position.x) / d * u.speed * dt, (p.z - e.position.z) / d * u.speed * dt);
                    }
                }
            }
            if (u.model) {
                u.model.visible = !blink || Math.floor(performance.now() / 120) % 2 === 0;
                u.model.scale.set(B.scale, B.scale * (u.st === 'wind' && B.move === 'pounce' ? 0.75 : 1), B.scale);   // 扑击蓄力时下蹲
                u.model.rotation.z = u.st === 'stun' ? 0.35 : 0;
            }
            e.position.y = u.fl * TILE + u.R;
        }
