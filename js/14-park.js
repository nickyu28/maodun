        // ══════════════════════════════════════════════════════════
        //  猫盾乐园：不用写代码的"积木编程"——选积木、填参数、拼成一串
        //  就是一个能玩的小游戏。别人玩得越多，设计者赚的乐园币越多。
        //  没有服务器存不了全网大厅，退而求其次——分享码本身就带着
        //  「作者是谁」，作者在同一个房间时实时记功。
        //  自带两个官方难度，本身也是用同一套积木拼的，当范例。
        // ══════════════════════════════════════════════════════════
        const PARK_COLOR_NAMES = { orange: '橙色', blue: '蓝色', red: '红色', green: '绿色' };
        const PARK_COLOR_HEX = { orange: 0xffb300, blue: 0x42a5f5, red: 0xef5350, green: 0x66bb6a };
        const PARK_TOKEN_OUTLINES = {
            orange: [[-3.6, -2.1], [-1.8, -0.9], [-0.4, -2], [1.45, -2], [3.44, 0], [1.45, 2], [-0.4, 2], [-1.8, 0.9], [-3.6, 2.1]],
            blue: [[-3.25, 0], [0, -3.2], [3.25, 0], [0, 3.2]],
            red: [[-2.45, -2.45], [-3.1, 0], [-2.45, 2.45], [0, 3.1], [2.45, 2.45], [3.1, 0], [2.45, -2.45], [0, -3.1]],
            green: [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]
        };
        const PARK_EFFECT_NAMES = { score: '+1 分', lose1: '-1 分', win: '直接获胜', lose: '直接失败', addtime: '+10 秒时间', varinc: '变量 +N', vardec: '变量 -N', remove: '只是消失' };
        const PARK_ARENA_NAMES = { small: '小', medium: '中', large: '大' };
        const PARK_ARENA_HALF = { small: 24, medium: 40, large: 64 };
        const PARK_SPEED_NAMES = { slow: '慢', normal: '正常', fast: '快' };
        const PARK_SPEED_VAL = { slow: 20, normal: 32, fast: 46 };
        const PARK_THEMES = { day: { name: '白天', floor: 0xb3e5fc, sky: 0x81d4fa, wall: 0x81c784 }, grass: { name: '草地', floor: 0x8bc34a, sky: 0x81d4fa, wall: 0x558b2f }, snow: { name: '雪地', floor: 0xeceff1, sky: 0xb0bec5, wall: 0x90a4ae }, desert: { name: '沙漠', floor: 0xffe082, sky: 0xffcc80, wall: 0xd7a86e }, night: { name: '夜晚', floor: 0x37474f, sky: 0x1a237e, wall: 0x5c6bc0 } };
        const PARK_BUILDS = { wall: { name: '墙', w: 22, d: 3, h: 9, col: 0xa1887f }, pillar: { name: '柱子', w: 4, d: 4, h: 14, col: 0xbcaaa4 }, house: { name: '房子', w: 14, d: 14, h: 10, col: 0xef9a9a } };
        const PARK_CAT_DIRS = { away: '把我推开', n: '往北', s: '往南', e: '往东', w: '往西' };
        const PARK_NPC_MOVES = { stand: '站着', patrol: '来回走', chase: '追我' };
        const PARK_NPC_HIT = { score: '加 1 分', lose1: '扣 1 分', lose: '输了' };
        function parkPlacePos(o, half) {
            let k = half - 4;
            return { x: Math.max(-k, Math.min(k, +o.x || 0)), z: Math.max(-k, Math.min(k, +o.z || 0)) };
        }
        const PARK_COND_OPS = { gt: '>', lt: '<', eq: '=' };
        const PARK_STEP_SPEED = 8;   // "前进 N 步"里，1 步等于走这么远，走完这么多秒结束这条指令
        const PARK_BLOCK_PRICE = { var: 30, condition: 40, turnrandom: 20 };
        // 以前"变量/判断/随机转向"要花猫盾币解锁；创作界面只留基础积木后这三块不卖了，买过的退钱（只退一次）
        function parkRefundOld() {
            if (gState.parkRefunded || !gState.id) return;
            gState.parkRefunded = true;
            let back = Object.keys(gState.parkUnlocked || {}).reduce(function (a, k) { return a + (gState.parkUnlocked[k] ? (PARK_BLOCK_PRICE[k] || 0) : 0); }, 0);
            if (back > 0) { coinsAdd(null, back); setTimeout(function () { blazeFlash('乐园积木简化了，买过的积木退你 ' + back + ' 猫盾币'); }, 1500); }
            saveProgress();
        }
        const PARK_BUILTIN = {
            easy: {
                name: '鱼干捕手·简单', blocks: [
                    { type: 'spawn', color: 'orange', every: 1.6 },
                    { type: 'fall', color: 'orange', speed: 7 },
                    { type: 'touch', color: 'orange', effect: 'score' },
                    { type: 'win', score: 8 },
                    { type: 'time', seconds: 90, result: 'lose' }
                ]
            },
            hard: {
                name: '鱼干捕手·挑战', blocks: [
                    { type: 'spawn', color: 'orange', every: 0.9 },
                    { type: 'fall', color: 'orange', speed: 14 },
                    { type: 'spawn', color: 'red', every: 1.8 },
                    { type: 'fall', color: 'red', speed: 6 },
                    { type: 'turnplayer', color: 'red' },
                    { type: 'touch', color: 'orange', effect: 'score' },
                    { type: 'touch', color: 'red', effect: 'lose1' },
                    { type: 'win', score: 15 },
                    { type: 'time', seconds: 90, result: 'lose' }
                ]
            }
        };
        let parkEditorBlocks = [];

        function parkEncode(by, p, details) {
            if (by === gState.id && p && p.length) achBump('parkShare', 1);
            try { return btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign({ by: by, p: p }, details))))); } catch (e) { return ''; }
        }
        function parkDecode(code) {
            try { return JSON.parse(decodeURIComponent(escape(atob(code.trim())))); } catch (e) { return null; }
        }
        function parkCleanGoal(value) {
            return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
        }
        function parkGoal(program, rules) {
            let custom = parkCleanGoal(program.goal);
            if (custom) return custom;
            let time = Math.ceil(rules.duration) + ' 秒';
            let goals = [], spawns = rules.spawners.filter(function (s) { return rules.rules[s.color]; });
            let canScore = spawns.some(function (s) { return rules.rules[s.color].effect === 'score'; }) ||
                rules.npcs.some(function (n) { return n.hit === 'score'; });
            if (canScore && rules.winScore !== null) goals.push('得 ' + rules.winScore + ' 分');
            let winColors = spawns.filter(function (s) { return rules.rules[s.color].effect === 'win'; })
                .map(function (s) { return PARK_COLOR_NAMES[s.color] || '指定颜色'; });
            if (winColors.length) goals.push('碰到' + winColors.join('或') + '物体');
            if (rules.conditions.some(function (c) { return c.result === 'win'; })) goals.push('达成通关条件');
            if (rules.timeUpResult === 'win') return '撑到 ' + time + (goals.length ? '，或先' + goals.join('或') : '');
            return time + '内' + (goals.join('或') || '达成通关条件');
        }
        // 把一串积木"编译"成能跑的小游戏配置。同颜色的 生成/下落/前进/等待/转向 积木
        // 各自归堆——生成决定多久刷一个，下落决定要不要掉，前进/等待/转向拼成这个颜色
        // 反复循环的一套动作（没有下落也没有前进/转向的颜色，就乖乖悬在原地）。
        function parkCompile(blocks) {
            let spawnDefs = {}, scripts = {}, fallSpeeds = {}, rules = {}, vars = {}, conditions = [];
            let winScore = null, duration = 60, timeUpResult = 'lose', theme = 'day', builds = [], npcs = [], npcActs = [], cats = [];
            let arenaHalf = PARK_ARENA_HALF.medium, playerSpeed = PARK_SPEED_VAL.normal;
            (blocks || []).forEach(function (b) {
                let c = b.color || 'orange';
                if (b.type === 'spawn') spawnDefs[c] = Math.max(0.2, +b.every || 1.5);
                else if (b.type === 'fall') fallSpeeds[c] = Math.max(1, +b.speed || 8);
                else if (b.type === 'step') (scripts[c] = scripts[c] || []).push({ op: 'step', n: Math.max(0.5, +b.n || 3) });
                else if (b.type === 'wait') (scripts[c] = scripts[c] || []).push({ op: 'wait', s: Math.max(0.1, +b.s || 1) });
                else if (b.type === 'turnplayer') (scripts[c] = scripts[c] || []).push({ op: 'turnplayer' });
                else if (b.type === 'turnrandom') (scripts[c] = scripts[c] || []).push({ op: 'turnrandom' });
                else if (b.type === 'chase') (scripts[c] = scripts[c] || []).push({ op: 'turnplayer' }, { op: 'step', n: 3 });
                else if (b.type === 'touch') rules[c] = { effect: b.effect || 'score', varName: (b.varName || '').trim(), amount: +b.amount || 1 };
                else if (b.type === 'var') vars[(b.name || '变量').trim()] = +b.initial || 0;
                else if (b.type === 'condition') conditions.push({ varName: (b.varName || '').trim(), op: b.op || 'gt', value: +b.value || 0, result: b.result === 'win' ? 'win' : 'lose' });
                else if (b.type === 'win') winScore = Math.max(1, +b.score || 10);
                else if (b.type === 'time') { duration = Math.max(10, +b.seconds || 60); timeUpResult = b.result === 'win' ? 'win' : 'lose'; }
                else if (b.type === 'arena') arenaHalf = PARK_ARENA_HALF[b.size] || PARK_ARENA_HALF.medium;
                else if (b.type === 'theme') theme = PARK_THEMES[b.theme] ? b.theme : 'day';
                else if (b.type === 'build') builds.push({ kind: PARK_BUILDS[b.kind] ? b.kind : 'wall', x: +b.x || 0, z: +b.z || 0 });
                else if (b.type === 'sleepcat') cats.push({ x: +b.x || 0, z: +b.z || 0, power: Math.max(1, Math.min(10, +b.power || 5)), dir: PARK_CAT_DIRS[b.dir] ? b.dir : 'away' });
                else if (b.type === 'npc') npcs.push({ move: 'stand', hit: 'score', x: +b.x || 0, z: +b.z || 0 });
                else if (b.type === 'npcmove') npcActs.push({ n: Math.floor(+b.n) || 1, k: 'move', v: PARK_NPC_MOVES[b.move] ? b.move : 'stand' });
                else if (b.type === 'npchit') npcActs.push({ n: Math.floor(+b.n) || 1, k: 'hit', v: PARK_NPC_HIT[b.hit] ? b.hit : 'score' });
                else if (b.type === 'speed') playerSpeed = PARK_SPEED_VAL[b.level] || PARK_SPEED_VAL.normal;
            });
            npcActs.forEach(function (a) { let n = npcs[a.n - 1]; if (n) n[a.k] = a.v; });
            // 规则/条件里提到的变量，就算没放"定义变量"积木也从 0 开始，不至于报废整局
            Object.keys(rules).forEach(function (c) { let v = rules[c].varName; if (v && !(v in vars)) vars[v] = 0; });
            conditions.forEach(function (c) { if (c.varName && !(c.varName in vars)) vars[c.varName] = 0; });
            let colors = {};
            Object.keys(spawnDefs).forEach(function (c) { colors[c] = 1; });
            if (!Object.keys(colors).length) colors.orange = 1;
            let spawners = Object.keys(colors).map(function (c) {
                return { color: c, every: spawnDefs[c] || 1.5, script: scripts[c] || [], fallSpeed: fallSpeeds[c] || 0, t: 0 };
            });
            if (!Object.keys(rules).length) rules.orange = { effect: 'score', varName: '', amount: 1 };
            if (winScore === null && !conditions.length) winScore = 10;
            return {
                spawners: spawners, rules: rules, vars: vars, conditions: conditions,
                winScore: winScore, duration: duration, timeUpResult: timeUpResult,
                arenaHalf: arenaHalf, playerSpeed: playerSpeed, theme: theme, builds: builds, npcs: npcs, cats: cats
            };
        }

        function parkImportPlay() {
            let raw = document.getElementById('park-import-code').value;
            let data = parkDecode(raw);
            if (!data || !Array.isArray(data.p) || data.p.some(function (b) { return !b || typeof b.type !== 'string'; })) {
                showSysModal('提示', '这个分享码看不懂，检查一下有没有复制完整', [{ label: '确定' }]); return;
            }
            let name = typeof data.name === 'string' ? data.name.trim().slice(0, 12) : '';
            parkBegin({ name: name || '好友分享的小游戏', blocks: data.p, goal: parkCleanGoal(data.goal), creatorId: data.by });
        }

        function parkFloorTexture(size, theme) {
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
            const g = canvas.getContext('2d'), n = size / 8, cell = 512 / n;
            const base = new THREE.Color(theme.floor);
            const swatches = [base.clone().multiplyScalar(0.77), base.clone().multiplyScalar(0.84)];
            for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
                g.fillStyle = '#' + swatches[(x + z) % 2].getHexString();
                g.fillRect(x * cell, z * cell, cell + 0.4, cell + 0.4);
            }
            const edge = 2 * 512 / size;
            g.strokeStyle = '#43586a'; g.lineWidth = 6;
            g.strokeRect(edge, edge, 512 - edge * 2, 512 - edge * 2);
            g.strokeStyle = '#e5e8c8'; g.lineWidth = 2;
            g.strokeRect(edge, edge, 512 - edge * 2, 512 - edge * 2);
            g.beginPath(); g.arc(256, 256, cell * 1.45, 0, Math.PI * 2); g.stroke();
            return new THREE.CanvasTexture(canvas);
        }
        function parkBoxModel(kind, D) {
            let group = new THREE.Group();
            let box = function (w, h, d, c, x, y, z) {
                let mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c }));
                mesh.position.set(x, y, z); group.add(mesh);
            };
            box(D.w, D.h, D.d, D.col, 0, 0, 0);
            if (kind === 'house') {
                let roof = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.707 * D.w, 3.6, 4)
                    .rotateY(Math.PI / 4), new THREE.MeshLambertMaterial({ color: 0xa7524c }));
                roof.position.y = D.h / 2 + 1.8; group.add(roof);
                let front = D.d / 2 + 0.09;
                box(3.5, 5.7, 0.18, 0x6f4b40, 0, -2.15, front);
                [-4.5, 4.5].forEach(function (x) {
                    box(2.45, 2.8, 0.22, 0xf7dbc1, x, 0.78, front);
                    box(1.65, 2.08, 0.24, 0x496b83, x, 0.78, front + 0.06);
                });
                box(0.3, 0.3, 0.28, 0xf9ce73, 1.11, -2.32, front + 0.08);
            } else {
                const tint = new THREE.Color(D.col).lerp(new THREE.Color(0xffffff), 0.36);
                box(D.w + 0.12, 0.62, D.d + 0.12, tint, 0, D.h / 2 - 0.32, 0);
                box(D.w + 0.12, 0.54, D.d + 0.12, 0x77707a, 0, -D.h / 2 + 0.27, 0);
                if (kind === 'pillar') box(D.w + 0.12, 0.46, D.d + 0.12, 0xa78869, 0, 0.64, 0);
            }
            return group;
        }
        function parkBuildArena() {
            let half = park.compiled.arenaHalf, size = half * 2, theme = PARK_THEMES[park.compiled.theme] || PARK_THEMES.day;
            let floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: parkFloorTexture(size, theme) }));
            floor.rotation.x = -Math.PI / 2; scene.add(floor); park.meshes.push(floor);
            function wall(x, z, w, d) {
                let m = new THREE.Mesh(new THREE.BoxGeometry(w, 10, d), new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.wall).multiplyScalar(0.73) }));
                let rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.55, d + 0.14), new THREE.MeshLambertMaterial({ color: theme.wall }));
                rail.position.y = 4.6; m.add(rail);
                m.position.set(x, 5, z); scene.add(m); park.meshes.push(m);
            }
            wall(0, -half, size, 3); wall(0, half, size, 3); wall(-half, 0, 3, size); wall(half, 0, 3, size);
            // 搭建：墙、柱子、房子，玩家撞得到
            park.solids = [];
            park.compiled.builds.forEach(function (b) {
                let D = PARK_BUILDS[b.kind], pos = parkPlacePos(b, half);
                let m = parkBoxModel(b.kind, D);
                m.position.set(pos.x, D.h / 2, pos.z); scene.add(m); park.meshes.push(m);
                park.solids.push({ x: pos.x, z: pos.z, hw: D.w / 2, hd: D.d / 2 });
            });
            // 角色：放一个，站着、来回走或追我，碰到有结果
            park.npcs = park.compiled.npcs.map(function (n) {
                let pos = parkPlacePos(n, half);
                let mesh = raceMakeBody(aiSkinColor(0xff8a65), 0, false, aiRandomAcc(), aiRandomFace());
                mesh.position.set(pos.x, 0, pos.z); scene.add(mesh); park.meshes.push(mesh);
                return { mesh: mesh, move: n.move, hit: n.hit, hx: pos.x, hz: pos.z, x: pos.x, z: pos.z, t: 0, cool: 2.5 };
            });
            // 睡觉的猫：走上去会被挠一爪弹开，力度和方向是积木里填的
            park.cats = park.compiled.cats.map(function (c) {
                let pos = parkPlacePos(c, half), cat = sleepCatMake(3.2);
                cat.g.position.set(pos.x, 0, pos.z); cat.g.rotation.y = Math.random() * 6.28; scene.add(cat.g); park.meshes.push(cat.g);
                return { cat: cat, x: pos.x, z: pos.z, power: c.power, dir: c.dir, wind: 0, cool: 0 };
            });
            park.knock = null;
            park.pickups = new THREE.Group(); scene.add(park.pickups);
            const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false });
            park.dropMarks = new THREE.InstancedMesh(new THREE.RingGeometry(2.75, 3.3, 20).rotateX(-Math.PI / 2), mat, 80);
            park.dropMarks.count = 0; park.dropMarks.frustumCulled = false;
            park.dropMarks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            park.dropPose = new THREE.Object3D();
            park.dropTint = new THREE.Color();
            park.dropMarks.setColorAt(0, park.dropTint);
            scene.add(park.dropMarks); park.meshes.push(park.dropMarks);
        }
        function parkTokenModel(color, effect) {
            const shade = new THREE.Color(PARK_COLOR_HEX[color]), edge = shade.clone().multiplyScalar(0.42);
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
            const g = canvas.getContext('2d'), x = color === 'orange' ? 74 : 64, y = 64;
            const grad = g.createLinearGradient(24, 17, 110, 118);
            grad.addColorStop(0, '#' + shade.clone().lerp(new THREE.Color(0xfff6d8), 0.45).getHexString());
            grad.addColorStop(1, '#' + shade.getHexString());
            g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
            g.fillStyle = '#' + edge.getHexString();
            g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill();
            g.strokeStyle = '#fff6dc'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
            g.beginPath();
            if (effect === 'win') {
                g.moveTo(x - 11, y); g.lineTo(x - 3, y + 8); g.lineTo(x + 13, y - 9);
            } else if (effect === 'lose') {
                g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.moveTo(x + 9, y - 9); g.lineTo(x - 9, y + 9);
            } else if (effect === 'addtime') {
                g.arc(x, y, 12, 0, Math.PI * 2);
                g.moveTo(x, y - 6); g.lineTo(x, y); g.lineTo(x + 6, y + 3);
            } else if (effect === 'score' || effect === 'varinc' || effect === 'lose1' || effect === 'vardec') {
                g.moveTo(x - 11, y); g.lineTo(x + 11, y);
                if (effect === 'score' || effect === 'varinc') { g.moveTo(x, y - 11); g.lineTo(x, y + 11); }
            } else g.arc(x, y, 6, 0, Math.PI * 2);
            g.stroke();
            const outline = new THREE.Shape(PARK_TOKEN_OUTLINES[color].map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
            const geo = new THREE.ExtrudeGeometry(outline, { depth: 0.9, bevelThickness: 0.22, bevelSize: 0.23, bevelSegments: 1 });
            const cap = geo.groups[0].count, pos = geo.attributes.position, uv = geo.attributes.uv;
            for (let i = 0; i < cap; i++) uv.setXY(i, pos.getX(i) / 8.2 + 0.5, pos.getY(i) / 7 + 0.5);
            geo.translate(0, 0, -0.45);
            return new THREE.Mesh(geo, [
                new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(canvas), emissive: shade, emissiveIntensity: 0.11 }),
                new THREE.MeshLambertMaterial({ color: edge })
            ]);
        }
        // 有下落速度的从天上摔下来；没有下落（只有前进/转向脚本，或者干脆什么运动积木都没放）
        // 的直接生成在够得着的高度，不然一个不会掉的东西生成在天上就永远碰不到了。
        function parkSpawnItem(sp) {
            let range = park.compiled.arenaHalf - 6;
            let x = (Math.random() - 0.5) * range * 2, z = (Math.random() - 0.5) * range * 2;
            let y = sp.fallSpeed > 0 ? 44 : 8;
            const color = Object.prototype.hasOwnProperty.call(PARK_TOKEN_OUTLINES, sp.color) ? sp.color : 'orange';
            const rule = park.compiled.rules[sp.color], effect = rule ? rule.effect : 'remove';
            const key = color + '/' + effect;
            if (!park.tokens.has(key)) park.tokens.set(key, parkTokenModel(color, effect));
            let mesh = park.tokens.get(key).clone();
            mesh.position.set(x, y, z);
            park.pickups.add(mesh);
            let a0 = Math.random() * Math.PI * 2;
            park.items.push({
                mesh: mesh, p: new THREE.Vector3(x, y, z), color: sp.color, fallSpeed: sp.fallSpeed,
                script: sp.script, pc: 0, instrProg: 0, dir: { x: Math.sin(a0), z: Math.cos(a0) }, age: 0,
                tint: PARK_COLOR_HEX[color]
            });
        }
        // 每个物品自己的"前进/等待/转向"小程序——按顺序执行，走到列表末尾就从头再来，
        // 一直循环。这就是"很多小积木拼成一段行为"，不是一个下拉框选死一种运动方式。
        function parkRunItemScript(it, dt) {
            let script = it.script;
            if (!script || !script.length) return;
            let instr = script[it.pc % script.length];
            if (instr.op === 'step') {
                it.p.x += it.dir.x * PARK_STEP_SPEED * dt; it.p.z += it.dir.z * PARK_STEP_SPEED * dt;
                it.instrProg += PARK_STEP_SPEED * dt;
                if (it.instrProg >= instr.n) { it.pc++; it.instrProg = 0; }
            } else if (instr.op === 'wait') {
                it.instrProg += dt;
                if (it.instrProg >= instr.s) { it.pc++; it.instrProg = 0; }
            } else if (instr.op === 'turnplayer') {
                let dx = park.p.x - it.p.x, dz = park.p.z - it.p.z, n = Math.hypot(dx, dz) || 1;
                it.dir = { x: dx / n, z: dz / n };
                it.pc++; it.instrProg = 0;
            } else if (instr.op === 'turnrandom') {
                let a = Math.random() * Math.PI * 2;
                it.dir = { x: Math.sin(a), z: Math.cos(a) };
                it.pc++; it.instrProg = 0;
            }
        }
        function parkPlayerMove(dt) {
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
            let side = new THREE.Vector3(-dir.z, 0, dir.x);
            let fwd = 0, strafe = 0;
            if (keys['w']) fwd += 1; if (keys['s']) fwd -= 1;
            if (keys['a']) strafe -= 1; if (keys['d']) strafe += 1;
            if (fwd === 0 && strafe === 0) { fwd = -tMove.y; strafe = tMove.x; }
            if (fwd || strafe) {
                let mx = dir.x * fwd + side.x * strafe, mz = dir.z * fwd + side.z * strafe, n = Math.hypot(mx, mz) || 1;
                let sp = park.compiled.playerSpeed;
                park.p.x += mx / n * sp * dt; park.p.z += mz / n * sp * dt;
                park.faceDir = { x: mx / n, z: mz / n };
            }
            (park.solids || []).forEach(function (o) {
                let dx = park.p.x - o.x, dz = park.p.z - o.z, ox = o.hw + 3 - Math.abs(dx), oz = o.hd + 3 - Math.abs(dz);
                if (ox > 0 && oz > 0) { if (ox < oz) park.p.x += (dx < 0 ? -ox : ox); else park.p.z += (dz < 0 ? -oz : oz); }
            });
            let half = park.compiled.arenaHalf - 2;
            park.p.x = Math.max(-half, Math.min(half, park.p.x));
            park.p.z = Math.max(-half, Math.min(half, park.p.z));
        }
        function parkHud() {
            let remain = Math.max(0, park.compiled.duration - park.clock);
            let scoreTxt = park.compiled.winScore !== null ? (park.score + ' / ' + park.compiled.winScore) : ('得分 ' + park.score);
            let varNames = Object.keys(park.vars);
            let varTxt = varNames.length ? '　' + varNames.map(function (n) { return n + ':' + park.vars[n]; }).join(' ') : '';
            document.getElementById('blaze-score').innerText = scoreTxt + '　' + Math.ceil(remain) + 's';
            document.getElementById('blaze-round').innerText = (park.program.name || '猫盾乐园') + '　' + park.goal + (padOn() ? '　摇杆移动' : '　WASD 移动') + varTxt;
        }
        // A3：别人玩了你做的乐园游戏，分你一份猫盾币。只认房间里的人，金额 1～30，
        // 同一个人 10 分钟内最多 3 次；不合规矩的整条丢掉。sender 由房主按连接写入（见 netDeliver）。
        const PARK_CREDIT_MAX = 30, PARK_CREDIT_WINDOW = 10 * 60 * 1000, PARK_CREDIT_PER_WINDOW = 3;
        let parkCreditLog = {};
        function parkOnCredit(msg) {
            let from = msg.sender, amt = msg.amount;
            if (!from || from === gState.id || !roomPeers[from]) return;
            if (typeof amt !== 'number' || !isFinite(amt) || amt !== Math.floor(amt) || amt <= 0 || amt > PARK_CREDIT_MAX) return;
            let now = Date.now();
            let log = (parkCreditLog[from] || []).filter(function (t) { return now - t < PARK_CREDIT_WINDOW; });
            if (log.length >= PARK_CREDIT_PER_WINDOW) { parkCreditLog[from] = log; return; }
            log.push(now); parkCreditLog[from] = log;
            coinsAdd('park', amt);
            blazeFlash('有人玩了你做的乐园小游戏，+' + amt + ' 猫盾币！');
        }
        function parkEndMatch(won) {
            if (!park || park.over) return;
            park.over = true;
            let totalSpeed = park.compiled.spawners.reduce(function (s, sp) { return s + sp.fallSpeed; }, 0);
            let baseReward = Math.round(8 + (park.compiled.winScore || 10) * 1.2 + totalSpeed * 0.3);
            let reward = won ? baseReward : Math.max(1, Math.floor(baseReward * 0.3));
            coinsAdd('park', reward);
            if (won) {
                let nm = park.program && park.program.name || '';
                if (nm.indexOf('鱼干捕手') === 0) { let A = achState(); A.c.parkOff = A.c.parkOff || {}; A.c.parkOff[nm] = 1; achCheck('bump'); }
                if (park.program.creatorId && park.program.creatorId !== gState.id) achBump('parkOthers', 1);
            }
            // G1：乐园也算进"全都玩过"（11 个模式）。乐园不走 coinsSettle，这里自己记一局；乐园是最后一个时成就也会弹
            if (typeof achCheck === 'function') achCheck('settle', { mode: 'park', won: won });
            if (park.program.creatorId && park.program.creatorId !== gState.id && roomPeers[park.program.creatorId]) {
                let credit = Math.min(PARK_CREDIT_MAX, Math.round(reward * 0.5));
                if (credit > 0) bc.postMessage({ type: 'PARK_CREDIT', target: '*', sender: gState.id, to: park.program.creatorId, amount: credit });
            }
            showSysModal(won ? '通关！' : '没能达成目标', '获得 ' + reward + ' 猫盾币' + (won ? '' : '，安慰奖'),
                [{ label: '再玩一次', color: '#5cb85c', onClick: function () {
                    let program = park.program;
                    parkExit(true);
                    parkBegin(program);
                } }, { label: makerReturn === 'park' ? '返回创作' : '返回大厅', onClick: function () { parkExit(); } }]);
        }
        function parkCatTick(dt) {
            (park.cats || []).forEach(function (c) {
                sleepCatAnim(c.cat, dt, park.clock);
                c.cool = Math.max(0, c.cool - dt);
                let d = Math.hypot(park.p.x - c.x, park.p.z - c.z);
                if (c.wind > 0) {
                    c.wind -= dt; c.cat.g.position.y = Math.sin((0.35 - c.wind) * 9) * 0.6;
                    if (c.wind <= 0) {
                        c.cat.g.position.y = 0; c.cool = 1.6;
                        let dx = park.p.x - c.x, dz = park.p.z - c.z, n = Math.hypot(dx, dz) || 1, v = { x: dx / n, z: dz / n };
                        if (c.dir === 'n') v = { x: 0, z: -1 }; else if (c.dir === 's') v = { x: 0, z: 1 }; else if (c.dir === 'e') v = { x: 1, z: 0 }; else if (c.dir === 'w') v = { x: -1, z: 0 };
                        achBump('parkCat', 1); if (achState().c.parkCat === 67) achEgg('喵！');
                        park.knock = { vx: v.x * c.power * 9, vz: v.z * c.power * 9, t: 0.4 };
                        try { sfxPlay([440, 220], 0.25, 0.05, 'square'); blazeFlash('被猫挠了一爪'); } catch (e) { }
                    }
                } else if (d < 5.5 && c.cool <= 0) c.wind = 0.35;
            });
            if (park.knock) {
                let k = park.knock; k.t -= dt; park.p.x += k.vx * dt; park.p.z += k.vz * dt;
                let half = park.compiled.arenaHalf - 2; park.p.x = Math.max(-half, Math.min(half, park.p.x)); park.p.z = Math.max(-half, Math.min(half, park.p.z));
                if (k.t <= 0) park.knock = null;
            }
        }
        function parkTick(dt) {
            park.clock += dt;
            parkPlayerMove(dt);
            parkCatTick(dt);
            park.mesh.position.set(park.p.x, park.p.y, park.p.z);
            if (park.faceDir) park.mesh.rotation.y = Math.atan2(park.faceDir.x, park.faceDir.z);
            tickAccStarOrbit(park.mesh.userData, dt);
            if (park.clock < park.compiled.duration) {
                park.compiled.spawners.forEach(function (sp) {
                    sp.t -= dt;
                    if (sp.t <= 0) { parkSpawnItem(sp); sp.t = sp.every; }
                });
            }
            let outcome = null;
            (park.npcs || []).forEach(function (n) {
                n.t += dt; n.cool = Math.max(0, n.cool - dt);
                if (n.move === 'patrol') n.x = n.hx + Math.sin(n.t * 1.2) * 10;
                else if (n.move === 'chase') {
                    let dx = park.p.x - n.x, dz = park.p.z - n.z, d = Math.hypot(dx, dz) || 1;
                    if (d > 4) { n.x += dx / d * 12 * dt; n.z += dz / d * 12 * dt; }
                    n.mesh.rotation.y = Math.atan2(dx, dz);
                }
                n.mesh.position.set(n.x, 0, n.z);
                if (n.cool <= 0 && Math.hypot(n.x - park.p.x, n.z - park.p.z) < 8) {
                    n.cool = 2.5;
                    if (n.hit === 'score') park.score++;
                    else if (n.hit === 'lose1') park.score = Math.max(0, park.score - 1);
                    else if (n.hit === 'lose') outcome = false;
                    if (n.move === 'chase') { n.x = n.hx; n.z = n.hz; }
                }
            });
            let marks = 0;
            park.items = park.items.filter(function (it) {
                it.age += dt;
                if (it.fallSpeed > 0) it.p.y -= it.fallSpeed * dt;
                parkRunItemScript(it, dt);
                it.mesh.position.copy(it.p);
                it.mesh.quaternion.copy(camera.quaternion);
                it.mesh.rotateY(Math.sin(it.age * 2.2) * 0.45);
                // 碰到就算吃到——不用等它掉到脚边贴地才算数，身体+耳朵这一整段高度碰到都数，
                // 耳朵尖大概在 y=14 上下，给到 15 留一点余量。
                let touching = Math.hypot(it.p.x - park.p.x, it.p.z - park.p.z) < 8 && it.p.y >= -1 && it.p.y <= 15;
                if (touching) {
                    let rule = park.compiled.rules[it.color] || { effect: 'remove' };
                    if (rule.effect === 'score') park.score++;
                    else if (rule.effect === 'lose1') park.score = Math.max(0, park.score - 1);
                    else if (rule.effect === 'win') outcome = true;
                    else if (rule.effect === 'lose') outcome = false;
                    else if (rule.effect === 'addtime') park.clock = Math.max(0, park.clock - 10);
                    else if (rule.effect === 'varinc' && rule.varName) park.vars[rule.varName] = (park.vars[rule.varName] || 0) + rule.amount;
                    else if (rule.effect === 'vardec' && rule.varName) park.vars[rule.varName] = (park.vars[rule.varName] || 0) - rule.amount;
                    park.pickups.remove(it.mesh); return false;
                }
                if (it.p.y < -3 || it.p.y > 70 || it.age > 30) { park.pickups.remove(it.mesh); return false; }
                if (it.fallSpeed > 0 && it.p.y > 0 && marks < park.dropMarks.instanceMatrix.count) {
                    let pose = park.dropPose;
                    pose.position.set(it.p.x, 0.085, it.p.z);
                    pose.scale.setScalar(0.8 + Math.min(44, it.p.y) * 0.012);
                    pose.updateMatrix();
                    park.dropMarks.setMatrixAt(marks, pose.matrix);
                    park.dropMarks.setColorAt(marks++, park.dropTint.setHex(it.tint));
                }
                return true;
            });
            park.dropMarks.count = marks;
            if (marks) {
                park.dropMarks.instanceMatrix.needsUpdate = true;
                park.dropMarks.instanceColor.needsUpdate = true;
            }
            // 变量判断积木：每一帧都检查一遍，谁先满足条件谁先算数
            park.compiled.conditions.forEach(function (c) {
                if (outcome !== null || !c.varName) return;
                let val = park.vars[c.varName] || 0;
                let hit = c.op === 'gt' ? val > c.value : c.op === 'lt' ? val < c.value : val === c.value;
                if (hit) outcome = (c.result === 'win');
            });
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0;
            if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1); else dir.normalize();
            camera.position.set(park.p.x - dir.x * 22, park.p.y + 20, park.p.z - dir.z * 22);
            parkHud();
            if (!park.over) {
                if (outcome === true) parkEndMatch(true);
                else if (outcome === false) parkEndMatch(false);
                else if (park.compiled.winScore !== null && park.score >= park.compiled.winScore) parkEndMatch(true);
                else if (park.clock >= park.compiled.duration) parkEndMatch(park.compiled.timeUpResult === 'win');
            }
            renderer.render(scene, camera);
        }
        function parkLoop() {
            if (!park) return;
            let now = performance.now();
            let dt = Math.min(0.05, (now - park.last) / 1000);
            park.last = now;
            if (introFrozen()) { park.raf = requestAnimationFrame(parkLoop); return; }   // R1：单人局，卡片开着整局静止
            if (!park.over) parkTick(dt);
            park.raf = requestAnimationFrame(parkLoop);
        }
        function parkTouchUI(on) {
            ['blaze-jump-btn', 'blaze-skill1-btn', 'blaze-skill2-btn', 'blaze-card-btn', 'blaze-atk-btn',
                'race-dash-btn', 'race-skill-btn', 'race-item-btn', 'race-jump-btn'].forEach(function (id) {
                    let e = document.getElementById(id); if (e) e.style.display = 'none';
                });
            let stats = document.getElementById('blaze-stats-btn'); if (stats) stats.style.display = 'none';
            let skillbar = document.getElementById('blaze-skillbar'); if (skillbar) skillbar.innerHTML = '';
            let skillTxt = document.getElementById('blaze-skill'); if (skillTxt) skillTxt.innerText = '';
            document.getElementById('blaze-bottom').style.display = 'none';
            let cross = document.getElementById('blaze-crosshair-anchor');
            if (cross && cross.previousElementSibling) cross.previousElementSibling.style.display = on ? 'none' : '';
            let ex = document.getElementById('blaze-exit-btn');
            if (ex) ex.onclick = on ? parkExit : blazeExit;
            ['blaze-stats', 'blaze-perk', 'blaze-ffa-cards'].forEach(function (id) {
                let e = document.getElementById(id); if (e && on) e.classList.add('hidden');
            });
        }
        function parkBegin(program) {
            showModeIntroIfFirstTime('park');
            nav('none');
            document.getElementById('ui-layer').classList.add('hidden');
            document.getElementById('night-hud').classList.add('hidden');
            document.getElementById('blaze-hud').classList.remove('hidden');
            let pe = document.getElementById('blaze-perk'); if (pe) pe.classList.add('hidden');
            if (blaze) { try { blazeExit(); } catch (e) { } }
            if (race) { try { raceExit(); } catch (e) { } }
            if (jail) { try { jailExit(); } catch (e) { } }
            if (dodge) { try { dodgeExit(); } catch (e) { } }
            if (escapeRoom) { try { escapeExit(); } catch (e) { } }
            ensureScene();
            let compiled = parkCompile(program.blocks);
            let th0 = PARK_THEMES[compiled.theme] || PARK_THEMES.day;
            scene.background = new THREE.Color(th0.sky);
            scene.fog = new THREE.FogExp2(th0.sky, 0.002);

            let mesh = raceMakeBody(mySkinColor(0xffca28), 0, false, gState.acc, myFace());
            scene.add(mesh);
            park = {
                over: false, clock: 0, program: program, compiled: compiled, score: 0, vars: Object.assign({}, compiled.vars),
                goal: parkGoal(program, compiled),
                meshes: [], items: [], tokens: new Map(),
                p: new THREE.Vector3(0, 0, 0), faceDir: { x: 0, z: 1 }, mesh: mesh,
                last: performance.now(), raf: null
            };
            parkBuildArena();
            camera.rotation.set(-0.25, Math.PI, 0);

            document.body.onmousedown = function (e) {
                if (!park || park.over) return;
                if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#sys-modal'))) return;
                if (!document.pointerLockElement) { safeLockPointer(); }
            };
            document.body.onmouseup = null;
            parkTouchUI(true);
            bgmStart();
            parkLoop();
        }
        function parkExit(replay) {
            if (!park) return;
            park.over = true;
            if (park.raf) cancelAnimationFrame(park.raf);
            if (document.pointerLockElement) document.exitPointerLock();
            (park.meshes || []).forEach(function (m) { scene.remove(m); });
            park.pickups.clear(); scene.remove(park.pickups);
            for (let model of park.tokens.values()) disposeObject(model);
            scene.remove(park.mesh);
            park = null;
            parkTouchUI(false);
            bgmStop();
            document.body.onmousedown = null;
            document.getElementById('blaze-hud').classList.add('hidden');
            if (replay === true) return;
            nav('screen-lobby'); selectGameMode('park');
            makerAfterGame();
        }

