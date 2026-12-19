// 拍卖厅（Code1，12-19）：拍卖行的 3D 大厅。自己一个小场景和小画布，不碰主游戏的相机。
// 你的猫坐在前排，旁边坐着 3 只 AI 猫，都戴商店外观、手里有号码牌；台上有拍卖官和箱子。
// 能用 WASD 或方向键在厅里走，按 E 回座位。旧的点卡片界面不动，大厅放在它上面。
// 第 2 步：竖耳朵、用爪子量、翻图鉴；第 3 步：举牌、气泡、落槌；第 4 步：细画。
var AUH = null;
const AUH_CSS = '.au #au-hallhost{position:relative;height:min(44vh,380px);margin:0 0 10px;border-radius:12px;overflow:hidden;background:#1a1018;box-shadow:0 6px 18px rgba(0,0,0,.25)}.au #au-hallbar{margin:0 0 6px;display:flex;align-items:center;gap:8px}.au #au-hallbar button{padding:5px 10px;border:1px solid var(--line);background:var(--panel);border-radius:8px;font-weight:700}.au .hpad{position:absolute;right:8px;bottom:8px;display:none;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,40px);gap:4px;z-index:3}.au .hpad button{border:0;border-radius:10px;background:rgba(255,255,255,.55);font-weight:800;touch-action:none}.au .hpad [data-d=u]{grid-column:2;grid-row:1}.au .hpad [data-d=l]{grid-column:1;grid-row:2}.au .hpad [data-d=d]{grid-column:2;grid-row:2}.au .hpad [data-d=r]{grid-column:3;grid-row:2}.au .hpad .sit{grid-column:3;grid-row:1;background:rgba(255,226,138,.85)}@media (pointer:coarse){.au .hpad{display:grid}}';
const AUH_OFF = 'au_hall_off';
function auHallOff() { try { return localStorage.getItem(AUH_OFF) === '1'; } catch (e) { return false; } }
function auHallSetOff(v) { try { localStorage.setItem(AUH_OFF, v ? '1' : '0'); } catch (e) { } }

function auhTex(w, h, draw) {
    let c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    let t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function auhLabel(text, color) {
    let t = auhTex(256, 64, function (g, w, h) {
        g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 8; g.strokeStyle = 'rgba(20,14,10,.85)'; g.strokeText(text, w / 2, h / 2);
        g.fillStyle = color || '#fff'; g.fillText(text, w / 2, h / 2);
    });
    let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    s.scale.set(13, 3.25, 1); s.renderOrder = 10; return s;
}
function auhPaddle(num) {
    let g = new THREE.Group();
    let stick = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6, 6), new THREE.MeshLambertMaterial({ color: 0x8d6e63 }));
    stick.position.y = 3; g.add(stick);
    let t = auhTex(128, 128, function (c, w, h) {
        c.fillStyle = '#fff6df'; c.beginPath(); c.arc(w / 2, h / 2, 60, 0, 7); c.fill();
        c.lineWidth = 8; c.strokeStyle = '#e53935'; c.stroke();
        c.fillStyle = '#c62828'; c.font = 'bold 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), w / 2, h / 2 + 4);
    });
    let disc = new THREE.Mesh(new THREE.CircleGeometry(3.3, 20), new THREE.MeshBasicMaterial({ map: t }));
    disc.position.y = 7.4; g.add(disc); g.userData.disc = disc;
    let back = new THREE.Mesh(new THREE.CircleGeometry(3.3, 20), new THREE.MeshBasicMaterial({ map: t })); back.position.y = 7.4; back.rotation.y = Math.PI; g.add(back);
    return g;
}
function auhChair(col) {
    let g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: col || 0x7b1e2b }), w = new THREE.MeshLambertMaterial({ color: 0x4e342e });
    let seat = new THREE.Mesh(new THREE.BoxGeometry(11, 2, 10), m); seat.position.y = 4; g.add(seat);
    let back = new THREE.Mesh(new THREE.BoxGeometry(11, 10, 1.6), m); back.position.set(0, 9, 4.6); g.add(back);
    [[-4.6, -4], [4.6, -4], [-4.6, 4], [4.6, 4]].forEach(function (p) { let l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4, 1.2), w); l.position.set(p[0], 2, p[1]); g.add(l); });
    return g;
}
function auhCrate() {
    let g = new THREE.Group();
    let t = auhTex(128, 128, function (c, w, h) {
        c.fillStyle = '#6d4c2f'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#4a3220'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 34 + 6); c.lineTo(w, i * 34 + 6); c.stroke(); }
        c.strokeRect(3, 3, w - 6, h - 6);
        c.fillStyle = '#ffd54f'; c.font = 'bold 70px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 4);
    });
    let box = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 12), new THREE.MeshLambertMaterial({ map: t })); box.position.y = 5.5; g.add(box);
    g.userData.box = box; return g;
}

function auHallBuild(G, host) {
    let W = host.clientWidth || 640, H = host.clientHeight || 320;
    let renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;border-radius:12px';
    host.insertBefore(renderer.domElement, host.firstChild);
    let scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a1018); scene.fog = new THREE.Fog(0x1a1018, 150, 330);
    let cam = new THREE.PerspectiveCamera(52, W / H, 1, 600);
    scene.add(new THREE.HemisphereLight(0xffe9c9, 0x3a2430, 0.85));
    let sun = new THREE.DirectionalLight(0xfff0d6, 0.55); sun.position.set(30, 90, 60); scene.add(sun);
    // 地板：木纹
    let ft = auhTex(256, 256, function (c, w, h) {
        c.fillStyle = '#8a5a36'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#7d4f2e' : '#94643d'; c.fillRect(0, i * 32, w, 31); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, i * 32 + 31, w, 1); }
    });
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(8, 10);
    let floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 280), new THREE.MeshLambertMaterial({ map: ft }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = -20; scene.add(floor);
    // 红地毯：从门口一直铺到台子
    let rt = auhTex(64, 256, function (c, w, h) {
        c.fillStyle = '#a3182b'; c.fillRect(0, 0, w, h); c.fillStyle = '#e6b84a'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h);
        c.fillStyle = 'rgba(255,214,120,.5)'; for (let y = 16; y < h; y += 32) { c.beginPath(); c.moveTo(w / 2, y - 6); c.lineTo(w / 2 + 6, y); c.lineTo(w / 2, y + 6); c.lineTo(w / 2 - 6, y); c.fill(); }
    });
    rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, 6);
    let carpet = new THREE.Mesh(new THREE.PlaneGeometry(26, 240), new THREE.MeshLambertMaterial({ map: rt }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.15, -10); scene.add(carpet);
    // 台子、幕布、场次牌
    let stage = new THREE.Mesh(new THREE.BoxGeometry(100, 5, 34), new THREE.MeshLambertMaterial({ color: 0x5d3a24 })); stage.position.set(0, 2.5, -96); scene.add(stage);
    let edge = new THREE.Mesh(new THREE.BoxGeometry(100.6, 1, 34.6), new THREE.MeshLambertMaterial({ color: 0xe6b84a })); edge.position.set(0, 5.2, -96); scene.add(edge);
    let ct = auhTex(256, 64, function (c, w, h) { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#8e1426' : '#a81a30'; c.fillRect(i * 16, 0, 16, h); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(i * 16 + 12, 0, 4, h); } });
    ct.wrapS = THREE.RepeatWrapping; ct.repeat.set(3, 1);
    let curtain = new THREE.Mesh(new THREE.PlaneGeometry(170, 80), new THREE.MeshLambertMaterial({ map: ct })); curtain.position.set(0, 40, -114); scene.add(curtain);
    let sign = auhTex(512, 128, function (c, w, h) {
        c.fillStyle = '#2a1a14'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e6b84a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#ffe28a'; c.font = 'bold 56px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(G.v.name, w / 2, h / 2 + 3);
    });
    let board = new THREE.Mesh(new THREE.PlaneGeometry(64, 16), new THREE.MeshBasicMaterial({ map: sign })); board.position.set(0, 58, -112.8); scene.add(board);
    // 吊灯：三盏，轻轻摇
    let lamps = [];
    [-50, 0, 50].forEach(function (x, k) {
        let g = new THREE.Group(); g.position.set(x, 88, -40 + k * 0);
        let rope = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 30, 5), new THREE.MeshBasicMaterial({ color: 0x222222 })); rope.position.y = 15; g.add(rope);
        let ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.9, 6, 20), new THREE.MeshLambertMaterial({ color: 0xe6b84a })); ring.rotation.x = Math.PI / 2; g.add(ring);
        for (let i = 0; i < 8; i++) { let a = i / 8 * Math.PI * 2; let b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); b.position.set(Math.cos(a) * 9, 1.8, Math.sin(a) * 9); g.add(b); }
        let pl = new THREE.PointLight(0xffe0a0, 0.55, 150); pl.position.y = -4; g.add(pl);
        scene.add(g); lamps.push(g);
    });
    // 台上：拍卖官猫、讲台、箱子、聚光灯
    let spot = new THREE.Mesh(new THREE.ConeGeometry(15, 80, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    spot.position.set(24, 48, -96); scene.add(spot);
    let crate = auhCrate(); crate.position.set(24, 5.5, -96); scene.add(crate);
    let podium = new THREE.Mesh(new THREE.BoxGeometry(14, 12, 8), new THREE.MeshLambertMaterial({ color: 0x3e2723 })); podium.position.set(-22, 11, -100); scene.add(podium);
    let auct = raceMakeBody(0xf5f5f5, 0, true, { head: (typeof ACCESSORY_DEFS !== 'undefined' && ACCESSORY_DEFS.head[0]) ? ACCESSORY_DEFS.head[0].id : null, waist: null }, 'cat');
    auct.scale.setScalar(0.95); auct.position.set(-22, 17, -103); scene.add(auct);
    let gavel = new THREE.Group(); let gh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 0.8), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); gh.position.y = 2.5; gavel.add(gh);
    let gm = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 2.4), new THREE.MeshLambertMaterial({ color: 0x5d4037 })); gm.position.y = 5.2; gavel.add(gm);
    gavel.position.set(-20, 18, -96); gavel.rotation.z = -0.5; scene.add(gavel);
    let alab = auhLabel('拍卖官', '#ffe28a'); alab.position.set(-22, 40, -103); scene.add(alab);
    // 座位：前排 4 个，你在左数第二个
    let seatX = [-33, -11, 11, 33], seatZ = 12, cats = [];
    for (let k = 0; k < 4; k++) {
        let ch = auhChair(k === 1 ? 0x1f5fae : 0x7b1e2b); ch.position.set(seatX[k], 0, seatZ); ch.rotation.y = Math.PI; scene.add(ch);
    }
    // 后面几排空椅子和几只路人猫，把厅填满
    for (let r = 1; r <= 3; r++) for (let k = 0; k < 6; k++) {
        let x = -55 + k * 22 + (r % 2) * 5, z = seatZ + r * 24; let ch = auhChair(0x7b1e2b); ch.position.set(x, 0, z); ch.rotation.y = Math.PI; scene.add(ch);
    }
    let crowd = [];
    for (let i = 0; i < 6; i++) {
        let r = 1 + (i % 3), k = [0, 5, 1, 4, 2, 3][i]; let x = -55 + k * 22 + (r % 2) * 5, z = seatZ + r * 24;
        let b = raceMakeBody(typeof aiSkinColor === 'function' ? aiSkinColor([0xf08a24, 0x8e8e93, 0xf1dfbd, 0x9ccc65][i % 4]) : 0x8e8e93, 0, true, aiRandomAcc(), aiRandomFace());
        b.position.set(x, 4, z - 1); b.rotation.y = Math.PI; auhSit(b, 1); scene.add(b); crowd.push({ m: b, ph: Math.random() * 6 });
    }
    // 4 只主角：你和 3 个 AI
    G.bidders.forEach(function (bd, k) {
        let col = typeof bd.col === 'string' ? parseInt(bd.col.replace('#', ''), 16) : (bd.col || 0x7d8fa3);
        let m = raceMakeBody(col, 0, true, bd.acc || null, bd.face || 'cat');
        let seat = new THREE.Vector3(seatX[k === 0 ? 1 : (k === 1 ? 0 : k)], 4, seatZ - 1);
        m.position.copy(seat); m.rotation.y = Math.PI; auhSit(m, 1); scene.add(m);
        let pd = auhPaddle(k + 1); pd.position.set(0, 0, 0); m.userData.paddle = pd; m.add(pd); pd.position.set(5.2, 3, 3.2); pd.rotation.x = -0.15; pd.scale.setScalar(0.9);
        let lab = auhLabel(bd.me ? '你' : bd.name, bd.me ? '#8fe3ff' : '#ffffff'); lab.position.set(0, 19.5, 0); m.add(lab);
        cats.push({ m: m, bd: bd, seat: seat, sit: 1, ph: Math.random() * 6, walk: 0 });
    });
    return { renderer: renderer, scene: scene, cam: cam, lamps: lamps, cats: cats, crowd: crowd, auct: auct, gavel: gavel, spot: spot, crate: crate, W: W, H: H, host: host };
}
// 坐下的姿势：腿往前平伸，身子落低一点
function auhSit(m, f) {
    let legs = m.userData.legs || [];
    legs.forEach(function (h) { h.rotation.x = -1.45 * f; });
    m.userData.sitF = f;
}
function auhStart(G, host) {
    auhStop();
    let S = auHallBuild(G, host); let me = S.cats[0];
    AUH = { S: S, G: G, keys: {}, t0: performance.now(), last: performance.now(), raf: 0, me: me, pos: me.seat.clone(), face: Math.PI, auto: false, camP: new THREE.Vector3(), camL: new THREE.Vector3(), mv: { x: 0, z: 0 } };
    AUH.camP.set(me.seat.x, 30, me.seat.z + 46); AUH.camL.set(0, 14, -60);
    AUH.onKey = function (e, d) {
        let tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
        let k = e.key.toLowerCase(); let map = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
        if (map[k]) { AUH.keys[map[k]] = d; if (d) AUH.auto = false; }
        if (k === 'e' && d) auHallSeat();
    };
    AUH.kd = function (e) { AUH.onKey(e, true); }; AUH.ku = function (e) { AUH.onKey(e, false); };
    addEventListener('keydown', AUH.kd); addEventListener('keyup', AUH.ku);
    AUH.rs = function () { let w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; S.renderer.setSize(w, h); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); };
    addEventListener('resize', AUH.rs);
    host.querySelectorAll('.hpad button').forEach(function (b) {
        let d = b.getAttribute('data-d');
        b.onpointerdown = function (e) { e.preventDefault(); if (d === 'e') auHallSeat(); else auHallDir(d, true); };
        b.onpointerup = b.onpointerleave = b.onpointercancel = function () { if (d !== 'e') auHallDir(d, false); };
    });
    AUH.raf = requestAnimationFrame(auhLoop);
}
function auHallSeat() { if (!AUH) return; AUH.auto = true; AUH.keys = {}; }
function auHallDir(d, v) { if (AUH) { AUH.keys[d] = v; if (v) AUH.auto = false; } }
function auhStop() {
    if (!AUH) return;
    cancelAnimationFrame(AUH.raf); removeEventListener('keydown', AUH.kd); removeEventListener('keyup', AUH.ku); removeEventListener('resize', AUH.rs);
    let S = AUH.S; S.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { let ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); } });
    S.renderer.dispose(); if (S.renderer.domElement.parentNode) S.renderer.domElement.parentNode.removeChild(S.renderer.domElement);
    AUH = null;
}
function auhLoop(now) {
    if (!AUH) return; let A = AUH, S = A.S, dt = Math.min(0.05, (now - A.last) / 1000); A.last = now; let t = (now - A.t0) / 1000;
    if (!document.body.contains(S.host)) { auhStop(); return; }
    let me = A.me, m = me.m, K = A.keys, mx = (K.r ? 1 : 0) - (K.l ? 1 : 0), mz = (K.d ? 1 : 0) - (K.u ? 1 : 0), moving = false;
    // 走：键盘，或者按 E 自动走回座位
    if (A.auto) {
        let dx = me.seat.x - A.pos.x, dz = me.seat.z - A.pos.z, d = Math.hypot(dx, dz);
        if (d < 1.2) { A.auto = false; A.pos.copy(me.seat); }
        else { mx = dx / d; mz = dz / d; }
    }
    let target = Math.hypot(mx, mz) > 0.01;
    let seated = A.pos.distanceTo(me.seat) < 0.5 && !target;
    if (target) {
        let l = Math.hypot(mx, mz); mx /= l; mz /= l; let sp = 46 * dt;
        A.pos.x += mx * sp; A.pos.z += mz * sp; A.pos.x = Math.max(-100, Math.min(100, A.pos.x)); A.pos.z = Math.max(-62, Math.min(110, A.pos.z));
        A.pos.y = 0; moving = true;
        let ty = Math.atan2(mx, mz), df = ty - A.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; A.face += df * Math.min(1, dt * 12);
    }
    // 站起来/坐下：sit 在 0 和 1 之间过渡
    let want = seated ? 1 : 0; me.sit += (want - me.sit) * Math.min(1, dt * 9);
    m.position.set(A.pos.x, 4 * me.sit, A.pos.z);
    if (seated) { A.face += (Math.PI - A.face) * Math.min(1, dt * 10); }
    m.rotation.y = A.face;
    let legs = m.userData.legs || [];
    if (moving) { me.walk += dt * 11; legs[0].rotation.x = Math.sin(me.walk) * 0.7; legs[1].rotation.x = -Math.sin(me.walk) * 0.7; m.position.y = 4 * me.sit + Math.abs(Math.sin(me.walk)) * 0.9; (m.userData.arms || []).forEach(function (a, i) { a.rotation.x = (i ? 1 : -1) * Math.sin(me.walk) * 0.6; }); }
    else { legs.forEach(function (h) { h.rotation.x = -1.45 * me.sit; }); (m.userData.arms || []).forEach(function (a) { a.rotation.x *= 0.85; }); }
    // 号码牌：站着也拿着，轻轻晃
    if (m.userData.paddle) m.userData.paddle.rotation.z = Math.sin(t * 2 + 1) * 0.05;
    // 其他猫：坐着，耳朵抖、身子微微晃
    S.cats.forEach(function (c, i) {
        if (i === 0) return; c.m.position.y = 4 + Math.sin(t * 1.6 + c.ph) * 0.25; let ears = c.m.userData.ears || []; if (ears[0] && Math.sin(t * 0.7 + c.ph * 3) > 0.96) { ears[0].rotation.z = 0.35; } else if (ears[0]) { ears[0].rotation.z *= 0.9; }
    });
    S.crowd.forEach(function (c) { c.m.position.y = 4 + Math.sin(t * 1.4 + c.ph) * 0.2; });
    // 拍卖官：手上的槌轻轻抬落，耳朵抖
    S.gavel.rotation.z = -0.5 + Math.max(0, Math.sin(t * 1.3)) * -0.7; S.auct.rotation.y = Math.sin(t * 0.5) * 0.2;
    S.lamps.forEach(function (l, i) { l.rotation.z = Math.sin(t * 0.8 + i) * 0.03; });
    S.spot.material.opacity = 0.09 + Math.sin(t * 2) * 0.015; S.crate.rotation.y = Math.sin(t * 0.6) * 0.12;
    // 镜头：在猫身后、略高，慢慢跟
    let cp = new THREE.Vector3(A.pos.x * 0.8, 28 + (moving ? 2 : 0), A.pos.z + 44), cl = new THREE.Vector3(A.pos.x * 0.55, 12, A.pos.z - 70);
    A.camP.lerp(cp, Math.min(1, dt * 3.5)); A.camL.lerp(cl, Math.min(1, dt * 3.5)); S.cam.position.copy(A.camP); S.cam.lookAt(A.camL);
    S.renderer.render(S.scene, S.cam);
    A.raf = requestAnimationFrame(auhLoop);
}
// 由 js/23 的 auRender 调：该显示就挂上，不该显示就拆掉
function auHallSync() {
    let host = auRoot && auRoot.querySelector('#au-hallhost'); if (!host) { auhStop(); return; }
    let show = !!AUG && auTab === 'auc' && !auHallOff() && typeof THREE !== 'undefined';
    host.style.display = show ? '' : 'none';
    let bar = auRoot.querySelector('#au-hallbar'); if (bar) bar.style.display = (AUG && auTab === 'auc' && typeof THREE !== 'undefined') ? '' : 'none';
    if (bar) bar.querySelector('[data-a="hall"]').textContent = auHallOff() ? '开 3D 大厅' : '关 3D 大厅';
    if (!show) { auhStop(); return; }
    if (AUH && AUH.G !== AUG) auhStop();
    if (!AUH) { try { auhStart(AUG, host); } catch (e) { auhStop(); host.style.display = 'none'; } }
}
function auHallToggle() { auHallSetOff(!auHallOff()); auHallSync(); }
