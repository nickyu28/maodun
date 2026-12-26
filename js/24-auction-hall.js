// 拍卖厅（Code1，12-19）：拍卖行的 3D 大厅。自己一个小场景和小画布，不碰主游戏的相机。
// 你的猫坐在前排，旁边坐着 3 只 AI 猫，都戴商店外观、手里有号码牌；台上有拍卖官和箱子。
// 能用 WASD 或方向键在厅里走，按 E 回座位。旧的点卡片界面不动，大厅放在它上面。
// 第 2 步：竖耳朵、用爪子量、翻图鉴；第 3 步：举牌、气泡、落槌；第 4 步：细画。
var AUH = null;
const AUH_CSS = '.au.hallon{background:#1a1018;overflow:hidden;--panel:rgba(255,255,255,.5);--notebg:rgba(255,241,233,.8)}.au.hallon #au-hallhost{position:fixed;left:0;top:0;width:100%;height:100vh;margin:0;border-radius:0;z-index:0;box-shadow:none}.au.hallon .wrap{position:relative;z-index:1;background:transparent;max-width:1100px;padding-top:6px}.au.hallon header,.au.hallon #au-note,.au.hallon #au-hallbar{position:relative;z-index:2}.au.hallon header{margin:0 0 4px;gap:2px 12px}.au.hallon header h1{font-size:20px;margin:0;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.8)}.au.hallon header .money{color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.8)}.au.hallon header .money b{font-size:20px}.au.hallon header .money span{color:#ddd}.au.hallon .tabs button{padding:3px 12px;font-size:14px;background:rgba(255,255,255,.88);color:#16130f}.au.hallon .tabs button.on{background:var(--acc);color:#fff}.au.hallon .tabs button:disabled{opacity:.55}.au.hallon #au-hallbar{position:fixed;left:8px;top:80px;flex-direction:column;align-items:stretch;gap:4px;margin:0;z-index:4}.au.hallon #au-hallbar .mute{display:none}.au.hallon #au-hallbar button{background:rgba(255,255,255,.9);color:#16130f;border-color:transparent;padding:4px 8px;font-size:13px}.au.hallon #au-view{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(1100px,100%);max-height:40vh;overflow-y:auto;margin:0;background:rgba(250,248,244,.5);backdrop-filter:blur(8px);border-radius:16px 16px 0 0;padding:10px 12px 14px;z-index:3}@media (max-width:640px){.au.hallon #au-view{max-height:42vh;padding:8px 8px 12px}.au.hallon #au-hallbar{top:92px;left:4px;gap:3px}.au.hallon #au-hallbar button{white-space:nowrap;font-size:11px;padding:3px 6px;opacity:.85}}.au.hallon .price{line-height:1.3;padding-top:6px}.au.hallon #au-view{padding-top:10px}.au #au-hallhost{position:relative;height:min(44vh,380px);margin:0 0 10px;border-radius:12px;overflow:hidden;background:#1a1018;box-shadow:0 6px 18px rgba(0,0,0,.25)}.au #au-hallbar{margin:0 0 6px;display:flex;flex-wrap:wrap;align-items:center;gap:6px}.au #au-hallbar button:disabled{opacity:.4}.au #au-hallbar button.used{text-decoration:line-through}.au #au-hallbar button{padding:5px 10px;border:1px solid var(--line);background:var(--panel);border-radius:8px;font-weight:700}.au .hpad{position:absolute;right:8px;bottom:8px;display:none;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,40px);gap:4px;z-index:3}.au .hpad button{border:0;border-radius:10px;background:rgba(255,255,255,.55);font-weight:800;touch-action:none}.au .hpad [data-d=u]{grid-column:2;grid-row:1}.au .hpad [data-d=l]{grid-column:1;grid-row:2}.au .hpad [data-d=d]{grid-column:2;grid-row:2}.au .hpad [data-d=r]{grid-column:3;grid-row:2}.au .hpad .sit{grid-column:3;grid-row:1;background:rgba(255,226,138,.85)}@media (pointer:coarse){.au .hpad{display:grid}}';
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
function auhPlaque(text, me) {
    let t = auhTex(256, 80, function (c, w, h) {
        c.fillStyle = me ? '#1f5fae' : '#3e2723'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e6b84a'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
        c.fillStyle = '#fff'; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2 + 3);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(12, 3.7), new THREE.MeshBasicMaterial({ map: t }));
}
function auhBubble(text) {
    let t = auhTex(512, 128, function (c, w, h) {
        c.fillStyle = '#fffdf5'; c.strokeStyle = '#3e2723'; c.lineWidth = 6; c.beginPath(); c.moveTo(24, 6); c.arcTo(w - 6, 6, w - 6, h - 28, 22); c.arcTo(w - 6, h - 26, 24, h - 26, 22); c.arcTo(6, h - 26, 6, 6, 22); c.arcTo(6, 6, w - 6, 6, 22); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(w / 2 - 14, h - 26); c.lineTo(w / 2, h - 4); c.lineTo(w / 2 + 14, h - 26); c.fill();
        c.fillStyle = '#2a1a14'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, 48);
    });
    let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sp.scale.set(30, 7.5, 1); sp.renderOrder = 12; return sp;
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
    let wt = auhTex(256, 128, function (c, w, h) {
        c.fillStyle = '#6b4226'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#5e3920' : '#76492b'; c.fillRect(0, i * 21, w, 20); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, i * 21 + 20, w, 1); }
    });
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(5, 1);
    let woodM = new THREE.MeshLambertMaterial({ map: wt }), goldM = new THREE.MeshLambertMaterial({ color: 0xd9a93a, emissive: 0x3a2a05 });
    let stage = new THREE.Mesh(new THREE.BoxGeometry(100, 5, 34), woodM); stage.position.set(0, 2.5, -96); scene.add(stage);
    [[101, 0.9, 0.9, 0, -79], [101, 0.9, 0.9, 0, -113], [0.9, 0.9, 34, -50, -96], [0.9, 0.9, 34, 50, -96]].forEach(function (q) { let tr = new THREE.Mesh(new THREE.BoxGeometry(q[0], q[1], q[2]), goldM); tr.position.set(q[3], 5.2, q[4]); scene.add(tr); });
    let skirt = new THREE.Mesh(new THREE.BoxGeometry(101, 0.8, 0.8), goldM); skirt.position.set(0, 1.2, -79); scene.add(skirt);
    // 台前三级台阶，中间对着红地毯
    for (let i = 0; i < 3; i++) { let st = new THREE.Mesh(new THREE.BoxGeometry(30 - i * 3, 1.7, 4.4), woodM); st.position.set(0, 0.85 + i * 1.7 - (i ? 0 : 0), -81 + (2 - i) * 4.4 + 4.4 - 4.4); scene.add(st); }
    // 台前一排小灯
    let bulbs = [];
    for (let i = 0; i < 17; i++) { let bl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff1b0 })); bl.position.set(-48 + i * 6, 4.4, -78.6); scene.add(bl); bulbs.push(bl); }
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
        let g = new THREE.Group(); g.position.set(x, 112, -40 + k * 0);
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
        let pd = auhPaddle(k + 1); pd.position.set(0, 0, 0); m.userData.paddle = pd; m.add(pd); pd.position.set(5.2, 3, 3.2); pd.rotation.x = -0.15; pd.scale.setScalar(0.9); pd.userData.rest = pd.position.clone();
        let pl = auhPlaque(bd.me ? '你' : bd.name, bd.me); pl.position.set(seat.x, 10, seatZ + 5.5); scene.add(pl);
        cats.push({ up: 0, upT: 0, bub: null, m: m, bd: bd, seat: seat, sit: 1, ph: Math.random() * 6, walk: 0 });
    });
    return { renderer: renderer, scene: scene, cam: cam, stamp: null, conf: [], gv: null, shake: 0, lamps: lamps, bulbs: bulbs, cats: cats, crowd: crowd, auct: auct, gavel: gavel, spot: spot, crate: crate, W: W, H: H, host: host };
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
    AUH = { act: null, bub: null, S: S, G: G, keys: {}, t0: performance.now(), last: performance.now(), raf: 0, me: me, pos: me.seat.clone(), face: Math.PI, auto: false, camP: new THREE.Vector3(), camL: new THREE.Vector3(), mv: { x: 0, z: 0 } };
    AUH.camP.set(me.seat.x, 30, me.seat.z + 46); AUH.camL.set(0, 14, -60);
    AUH.onKey = function (e, d) {
        let tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
        let k = e.key.toLowerCase(); let map = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
        if (map[k]) { AUH.keys[map[k]] = d; if (d && !AUH.act) { AUH.auto = false; AUH.after = null; } }
        if (k === 'e' && d) auHallSeat();
    };
    AUH.kd = function (e) { AUH.onKey(e, true); }; AUH.ku = function (e) { AUH.onKey(e, false); };
    addEventListener('keydown', AUH.kd); addEventListener('keyup', AUH.ku);
    AUH.rs = function () { let w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; S.renderer.setSize(w, h); S.cam.aspect = w / h; S.cam.fov = w / h >= 1.6 ? 68 : w / h >= 1 ? 72 : 72; AUH.back = w / h < 0.8 ? 2.5 : w / h < 1.2 ? 1.4 : 1; S.cam.setViewOffset(w, h, 0, Math.round(h * (w / h < 1 ? 0.12 : 0.23)), w, h); S.cam.updateProjectionMatrix(); };   // 底下盖着出价条：画面往上提，座位和举牌露在条上面
    AUH.rs();
    addEventListener('resize', AUH.rs);
    host.querySelectorAll('.hpad button').forEach(function (b) {
        let d = b.getAttribute('data-d');
        b.onpointerdown = function (e) { e.preventDefault(); if (d === 'e') auHallSeat(); else auHallDir(d, true); };
        b.onpointerup = b.onpointerleave = b.onpointercancel = function () { if (d !== 'e') auHallDir(d, false); };
    });
    AUH.raf = requestAnimationFrame(auhLoop);
}
function auHallSeat() { if (!AUH || AUH.act) return; AUH.goal = null; AUH.after = null; AUH.auto = true; AUH.keys = {}; }
function auHallDir(d, v) { if (AUH && !AUH.act) { AUH.keys[d] = v; if (v) { AUH.auto = false; AUH.after = null; } } }
function auhStop() {
    if (!AUH) return;
    if (typeof eggsHallStop === 'function') eggsHallStop(AUH);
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
    let goal = A.goal || me.seat;
    if (A.act) { mx = 0; mz = 0; A.keys = {}; }
    else if (A.auto) {
        let dx = goal.x - A.pos.x, dz = goal.z - A.pos.z, d = Math.hypot(dx, dz);
        if (d < 1.2) { A.auto = false; A.pos.x = goal.x; A.pos.z = goal.z; if (A.after) { let f = A.after; A.after = null; f(); } }
        else { mx = dx / d; mz = dz / d; }
    }
    let target = Math.hypot(mx, mz) > 0.01;
    let seated = Math.hypot(A.pos.x - me.seat.x, A.pos.z - me.seat.z) < 0.5 && !target && !A.act;
    if (target) {
        let l = Math.hypot(mx, mz); mx /= l; mz /= l; let sp = 46 * dt;
        A.pos.x += mx * sp; A.pos.z += mz * sp; A.pos.x = Math.max(-100, Math.min(100, A.pos.x)); A.pos.z = Math.max(-70, Math.min(110, A.pos.z));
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
        auhCatSay(c, t, dt, i === 0);
        if (i === 0) return; c.m.position.y = 4 + Math.sin(t * 1.6 + c.ph) * 0.25; let ears = c.m.userData.ears || []; if (ears[0] && Math.sin(t * 0.7 + c.ph * 3) > 0.96) { ears[0].rotation.z = 0.35; } else if (ears[0]) { ears[0].rotation.z *= 0.9; }
    });
    S.crowd.forEach(function (c) { c.m.position.y = 4 + Math.sin(t * 1.4 + c.ph) * 0.2; });
    // 拍卖官：手上的槌轻轻抬落，耳朵抖
    S.gavel.rotation.z = -0.5 + Math.max(0, Math.sin(t * 1.3)) * -0.7; S.auct.rotation.y = Math.sin(t * 0.5) * 0.2;
    S.lamps.forEach(function (l, i) { l.rotation.z = Math.sin(t * 0.8 + i) * 0.03; });
    S.spot.material.opacity = 0.09 + Math.sin(t * 2) * 0.015; S.crate.rotation.y = Math.sin(t * 0.6) * 0.12;
    auhActTick(A, S, m, t, dt); auhGavelTick(A, S, t, dt);
    if (typeof eggsHallTick === 'function') eggsHallTick(A, S, t, dt);
    // 镜头：在猫身后、略高，慢慢跟
    let cp = new THREE.Vector3(A.pos.x * 0.8, 28 + (moving ? 2 : 0) + ((A.back || 1) - 1) * 12, A.pos.z + 44 * (A.back || 1)), cl = new THREE.Vector3(A.pos.x * 0.55, 12, A.pos.z - 70);
    A.camP.lerp(cp, Math.min(1, dt * 3.5)); A.camL.lerp(cl, Math.min(1, dt * 3.5)); S.cam.position.copy(A.camP); if (S.shake > 0.01) { S.cam.position.x += (Math.random() - 0.5) * S.shake; S.cam.position.y += (Math.random() - 0.5) * S.shake; S.shake *= 0.88; } S.cam.lookAt(A.camL);
    S.renderer.render(S.scene, S.cam);
    A.raf = requestAnimationFrame(auhLoop);
}
// 由 js/23 的 auRender 调：该显示就挂上，不该显示就拆掉
function auHallSync() {
    let host = auRoot && auRoot.querySelector('#au-hallhost'); if (!host) { auhStop(); return; }
    let show = !!AUG && auTab === 'auc' && !auHallOff() && typeof THREE !== 'undefined';
    host.style.display = show ? '' : 'none';
    auRoot.classList.toggle('hallon', show);
    let bar = auRoot.querySelector('#au-hallbar'); if (bar) bar.style.display = (AUG && auTab === 'auc' && typeof THREE !== 'undefined') ? '' : 'none';
    if (bar) { ['ear', 'meas', 'book'].forEach(function (k) { let b = bar.querySelector('[data-v="' + k + '"]'); if (b) { b.disabled = !show || !AUG || AUG.phase === 'open' || auHallUsed(k) || (AUH && !!AUH.act); b.classList.toggle('used', auHallUsed(k)); } }); }
    if (bar) bar.querySelector('[data-a="hall"]').textContent = auHallOff() ? '开 3D 大厅' : '关 3D 大厅';
    if (!show) { auhStop(); return; }
    if (AUH && AUH.G !== AUG) auhStop();
    if (!AUH) { try { auhStart(AUG, host); } catch (e) { auhStop(); host.style.display = 'none'; } }
}
function auHallToggle() { auHallSetOff(!auHallOff()); auHallSync(); }

// ---- 第 2 步：三个看箱子的动作。走到台前，做动作，结果写进"你知道的"，每局每样一次 ----
const AUH_SPOT = { x: 12, z: -66 };
function auHallUsed(k) { return !!(AUG && AUG.hall && AUG.hall[k]); }
function auHallAct(k) {
    if (!AUH || !AUG || AUG.phase === 'open' || AUH.act || auHallUsed(k)) return;
    if (k === 'book') { auhRun(k); return; }
    AUH.goal = AUH_SPOT; AUH.auto = true; AUH.keys = {}; AUH.after = function () { auhRun(k); };
}
function auhRun(k) {
    let A = AUH, S = A.S; if (!A) return;
    A.act = { k: k, t0: performance.now(), dur: k === 'ear' ? 2600 : k === 'meas' ? 2400 : 1800, fx: [] };
    if (k === 'ear') { for (let i = 0; i < 3; i++) { let r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 28), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0 })); r.position.set(24, 11, -96); S.scene.add(r); A.act.fx.push(r); } }
    if (k === 'meas') { let rl = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 0.5), new THREE.MeshLambertMaterial({ color: 0xffd54f })); rl.position.set(24, 12.6, -89.6); S.scene.add(rl); A.act.fx.push(rl); let tk = []; for (let i = 0; i <= 8; i++) { let b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.55), new THREE.MeshBasicMaterial({ color: 0x3e2723 })); b.visible = false; b.position.set(16 + i * 2, 12.4, -89.6); S.scene.add(b); tk.push(b); } A.act.tk = tk; }
    if (k === 'book') { let bk = new THREE.Group(); let cov = new THREE.Mesh(new THREE.BoxGeometry(6, 8, 1.2), new THREE.MeshLambertMaterial({ color: 0x1e5fae })); bk.add(cov); let pg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 7.2), new THREE.MeshBasicMaterial({ color: 0xfff8e1, side: THREE.DoubleSide })); pg.position.set(0, 0, 0.7); bk.add(pg); bk.userData.pg = pg; A.me.m.add(bk); bk.position.set(0, 8, 5); A.act.bk = bk; }
}
function auhActTick(A, S, m, t, dt) {
    let ac = A.act, ears = m.userData.ears || [], arms = m.userData.arms || [];
    if (A.bub) { let l = (performance.now() - A.bub.t0) / 1000; A.bub.sp.position.y = 24 + Math.min(1, l * 3) * 2; A.bub.sp.material.opacity = l > 4 ? Math.max(0, 1 - (l - 4) * 2) : 1; if (l > 5) { m.remove(A.bub.sp); A.bub = null; } }
    if (!ac) return;
    let p = (performance.now() - ac.t0) / ac.dur, k = ac.k;
    A.face += (Math.PI - A.face) * Math.min(1, dt * 9);   // 转向箱子
    m.rotation.y = A.face; m.position.y = 0;
    if (k === 'ear') {
        ears.forEach(function (e, i) { e.rotation.z = (i ? -1 : 1) * 0.28 * Math.min(1, p * 5); e.scale.y = 1 + 0.35 * Math.min(1, p * 5); e.position.y = 12.5 + 0.8 * Math.min(1, p * 5); });
        ac.fx.forEach(function (r, i) { let q = ((p * 2.4 - i * 0.28) % 1 + 1) % 1; let on = p * 2.4 > i * 0.28; r.visible = on; r.scale.setScalar(2 + q * 22); r.material.opacity = on ? 0.55 * (1 - q) : 0; r.rotation.y = 0; });
    } else if (k === 'meas') {
        let g = Math.min(1, p * 2.2); let rl = ac.fx[0]; rl.scale.x = Math.max(0.01, 16 * g); rl.position.x = 16 + 8 * g;
        ac.tk.forEach(function (b, i) { b.visible = g > i / 8; });
        arms.forEach(function (a) { a.rotation.x = -1.5 * Math.min(1, p * 4) + Math.sin(t * 14) * 0.05; });
    } else if (k === 'book') {
        let bk = ac.bk; bk.position.y = 8 + Math.sin(Math.min(1, p * 2) * 1.57) * 4; bk.rotation.x = -0.25;
        bk.userData.pg.rotation.y = (p * 4 % 1) * 3.14; arms.forEach(function (a) { a.rotation.x = -1.2 * Math.min(1, p * 4); });
    }
    if (p >= 1) {
        A.act = null; ears.forEach(function (e) { e.rotation.z = 0; e.scale.y = 1; e.position.y = 12.5; }); arms.forEach(function (a) { a.rotation.x = 0; });
        ac.fx.forEach(function (o) { S.scene.remove(o); if (o.geometry) o.geometry.dispose(); }); (ac.tk || []).forEach(function (o) { S.scene.remove(o); }); if (ac.bk) m.remove(ac.bk);
        auhActDone(k);
    }
}
function auhActDone(k) {
    let G = AUG, A = AUH; if (!G || !A) return; G.hall = G.hall || {}; G.hall[k] = true;
    let b = G.box, items = b.items.length;
    let txt;
    if (k === 'ear') { let lo = Math.max(1, items - 3), hi = items + 3; txt = '听着有 ' + lo + ' 到 ' + hi + ' 件东西'; G.K.facts.push('竖耳朵：箱子里有 ' + lo + ' 到 ' + hi + ' 件东西'); }
    else if (k === 'meas') { let occ = 0; G.occ.forEach(function (row) { row.forEach(function (v) { if (v >= 0) occ++; }); }); let tot = G.occ.length * G.occ[0].length, pc = Math.round(occ / tot * 20) * 5; txt = '量出来占了 ' + pc + '% 的格子'; G.K.facts.push('用爪子量：东西占了大约 ' + pc + '% 的格子'); }
    else { txt = '翻开图鉴看看'; setTimeout(function () { if (typeof auCatalogOpen === 'function') auCatalogOpen(); }, 250); }
    let sp = auhBubble(txt); sp.position.set(0, 24, 0); A.me.m.add(sp); A.bub = { sp: sp, t0: performance.now() };
    if (typeof sfxPlay === 'function') sfxPlay([660, 880], 0.12, 0.06, 'sine');
    if (typeof auRender === 'function') auRender();
}

// ---- 第 3 步：举牌、气泡、落槌 ----
function auhCatOf(b) { if (!AUH) return null; let r = null; AUH.S.cats.forEach(function (c) { if (c.bd === b) r = c; }); return r; }
function auHallSay(b, text) {
    let c = auhCatOf(b); if (!c) return; let S = AUH.S;
    if (c.bub) { c.m.remove(c.bub.sp); c.bub.sp.material.map.dispose(); c.bub.sp.material.dispose(); c.bub = null; }
    let pass = text === '不出';
    let sp = auhBubble(text); sp.position.set(0, 25, 0); sp.scale.set(19, 4.8, 1); c.m.add(sp); c.bub = { sp: sp, t0: performance.now(), life: pass ? 1.6 : 2.6 };
    if (!pass) { c.upT = 1; c.upUntil = performance.now() + 1700; if (typeof sfxPlay === 'function') sfxPlay([520 + Math.random() * 80], 0.06, 0.04, 'triangle'); }
}
function auhCatSay(c, t, dt, isMe) {
    let now = performance.now();
    if (c.upUntil && now > c.upUntil && !(AUH.gv && AUH.gv.win === c)) { c.upT = 0; c.upUntil = 0; }
    c.up += (c.upT - c.up) * Math.min(1, dt * 10);
    let pd = c.m.userData.paddle, arms = c.m.userData.arms || [];
    if (pd && pd.userData.rest) {
        if (isMe && AUH.act) { }
        let u = c.up; pd.position.set(pd.userData.rest.x, pd.userData.rest.y + u * 12, pd.userData.rest.z + u * 1.5); pd.rotation.x = -0.15 * (1 - u); pd.rotation.z = Math.sin(t * 2 + 1) * 0.05 + u * Math.sin(t * 16) * 0.12;
        if (!(isMe && AUH.act)) arms[1] && (arms[1].rotation.x = -2.5 * u);
    }
    if (c.bub) { let l = (now - c.bub.t0) / 1000; c.bub.sp.position.y = 25 + Math.min(1, l * 4) * 1.5; c.bub.sp.material.opacity = l > c.bub.life - 0.5 ? Math.max(0, (c.bub.life - l) * 2) : 1; if (l > c.bub.life) { c.m.remove(c.bub.sp); c.bub.sp.material.map.dispose(); c.bub.sp.material.dispose(); c.bub = null; } }
}
function auHallGavel(w) {
    if (!AUH) return; let S = AUH.S, win = w ? auhCatOf(w) : null;
    S.cats.forEach(function (c) { c.upT = 0; c.upUntil = 0; });
    AUH.gv = { t0: performance.now(), win: win, hits: 0, w: w };
    if (win) { win.upT = 1; win.upUntil = 0; }
    // 回到座位看台子：你要是在台前就走回去
    if (AUH.act) { } else { AUH.goal = null; AUH.after = null; AUH.auto = true; AUH.keys = {}; }
}
function auhStampTex(text, col) {
    return auhTex(256, 128, function (c, w, h) {
        c.translate(w / 2, h / 2); c.rotate(-0.22); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 10; c.strokeRect(-110, -42, 220, 84);
        c.lineWidth = 3; c.strokeRect(-100, -33, 200, 66); c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 4);
    });
}
function auhGavelTick(A, S, t, dt) {
    let gv = A.gv; if (!gv) return; let el = (performance.now() - gv.t0) / 1000;
    // 槌：抬起落下三次，第三次盖章
    let phase = (el % 0.55) / 0.55, n = Math.floor(el / 0.55);
    if (n < 3) {
        let ang = phase < 0.6 ? -0.5 - (phase / 0.6) * 0.9 : -1.4 + ((phase - 0.6) / 0.4) * 1.4; S.gavel.rotation.z = ang;
        if (phase > 0.95 || (n > gv.hits - 0 && phase < 0.05 && gv.hits < n)) { }
        if (gv.hits <= n && phase > 0.96) { gv.hits = n + 1; S.shake = 2.2 + n * 0.8; if (typeof sfxNoise === 'function') sfxNoise(0.1, 0.12, 900, 200, 1); if (typeof sfxPlay === 'function') sfxPlay([140, 90], 0.14, 0.14, 'square'); }
    } else {
        S.gavel.rotation.z = -0.5;
        if (!gv.stamped) {
            gv.stamped = true; S.shake = 4;
            let st = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshBasicMaterial({ map: auhStampTex(gv.w ? '成交' : '流拍', gv.w ? '#e53935' : '#6d6d6d'), transparent: true, depthTest: false }));
            st.position.set(24, 24, -88); st.renderOrder = 14; st.scale.setScalar(3); S.scene.add(st); S.stamp = st;
            if (gv.w) { for (let i = 0; i < 46; i++) { let col = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff, 0xe040fb][i % 5]; let p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); p.position.set(gv.win ? gv.win.m.position.x : 0, 30, gv.win ? gv.win.m.position.z : -20); p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 30, 18 + Math.random() * 22, (Math.random() - 0.5) * 30); p.userData.r = new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9); S.scene.add(p); S.conf.push(p); } if (typeof sfxPlay === 'function') sfxPlay([523, 659, 784, 1046], 0.4, 0.07, 'triangle'); }
        }
        let k = Math.min(1, (el - 1.65) * 5); if (S.stamp) { S.stamp.scale.setScalar(3 - 2 * Math.min(1, k * 1.1) + (k >= 1 ? Math.sin((el - 1.85) * 9) * 0.03 : 0)); }
    }
    if (S.conf.length) { S.conf.forEach(function (p) { p.userData.v.y -= 40 * dt; p.position.addScaledVector(p.userData.v, dt); p.rotation.x += p.userData.r.x * dt; p.rotation.y += p.userData.r.y * dt; if (p.position.y < 0.3) { p.position.y = 0.3; p.userData.v.set(0, 0, 0); p.userData.r.set(0, 0, 0); } }); }
    if (gv.win) { gv.win.m.position.y = 4 + Math.abs(Math.sin(el * 7)) * 1.2 * (el < 4 ? 1 : 0); }
}
