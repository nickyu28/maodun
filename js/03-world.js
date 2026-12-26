        // ── 猫盾寻宝 / 猫盾追逃的第三人称 ──
        // 这两个模式原来是第一人称，而且整套逻辑（碰撞、开箱、修机、联机同步……）都把 camera.position
        // 当成"人"站的位置。那些一概不动：只在画这一帧的时候把镜头沿视线往身后挪，碰到墙就停在墙前面，
        // 朝向对准"眼睛"视线远处那一点——准星指的还是原来那个地方。画完把镜头原样放回去。
        // 竖着拿平板/手机时画面很窄，65° 的视角下自己的角色占掉大半个屏幕、左右什么都看不到。
        // 竖屏按"横向大约 70°"来算纵向视角（最多 95°），横屏还是原来的 65°。
        function camFovFor(aspect) {
            if (!(aspect < 1)) { let f = +SETTINGS.fov; return isFinite(f) && f >= 50 && f <= 100 ? f : 65; }   // 视野可以在设置里调，竖屏照老办法算
            return Math.min(95, 2 * Math.atan(Math.tan(35 * Math.PI / 180) / aspect) * 180 / Math.PI);
        }
        let tpLastD = 0;
        function tpRender(o) {
            let eye = camera.position.clone();
            let rx = camera.rotation.x, ry = camera.rotation.y, rz = camera.rotation.z;
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir);
            let back = o.back, up = o.up, d = 0;
            for (let st = 1; st <= back; st++) {
                if (o.blocked(eye.x - dir.x * st, eye.z - dir.z * st, eye.y - dir.y * st + up * st / back)) break;
                d = st;
            }
            d = Math.max(0, d - 2);   // 跟墙留点空，不然镜头贴着墙面会穿进墙里
            // 离墙近了立刻收进来（不然会穿墙）；离开墙往外退的时候慢慢退，不会一跳一跳的
            tpLastD = d < tpLastD ? d : tpLastD + (d - tpLastD) * 0.15;
            d = tpLastD;
            let cy = eye.y - dir.y * d + up * d / back;
            if (o.yMin !== undefined) cy = Math.max(o.yMin, Math.min(o.yMax, cy));
            if (o.self) o.self.visible = d > (o.hideBelow || 6);   // 被墙挤到贴着自己后背的时候不画自己，不然满屏都是后背
            camera.position.set(eye.x - dir.x * d, cy, eye.z - dir.z * d);
            camera.lookAt(eye.x + dir.x * 60, eye.y + dir.y * 60, eye.z + dir.z * 60);
            renderer.render(scene, camera);
            camera.position.copy(eye); camera.rotation.set(rx, ry, rz); camera.updateMatrixWorld();
        }
        // 自己的身体摆到"眼睛"下面：朝向跟视线一致，走起来摆腿（raceMakeBody 的腿/胳膊）
        function tpPoseSelf(mesh, footY, faceRotY, dt) {
            let u = mesh.userData;
            let px = camera.position.x, pz = camera.position.z;
            let sp = u.tpLast ? Math.hypot(px - u.tpLast.x, pz - u.tpLast.z) / Math.max(dt, 0.001) : 0;
            u.tpLast = { x: px, z: pz };
            mesh.position.set(px, footY, pz);
            mesh.rotation.y = faceRotY;
            let run = Math.min(1, sp / 30);
            u.tpT = (u.tpT || 0) + dt * (2 + run * 14);
            if (u.legs) { u.legs[0].rotation.x = Math.sin(u.tpT) * 0.9 * run; u.legs[1].rotation.x = -Math.sin(u.tpT) * 0.9 * run; }
            if (u.arms) { u.arms[0].rotation.x = -Math.sin(u.tpT) * 0.7 * run; u.arms[1].rotation.x = Math.sin(u.tpT) * 0.7 * run; }
        }

        // 各模式各有各的「在局内」标志：猫盾寻宝看 isPlaying，猫盾追逃看 night，猫盾竞技看 blaze……
        // 大厅广场（hub）、松饼大作战（cake）当时加的时候漏加了，导致触屏在这两个模式里转不动视角。
        function touchLookActive() {
            if (gState.backpackOpen || gState.largeMapOpen) return false;
            if (blaze && !blaze.over) return true;
            if (nm && !nm.over) return true;
            if (night && !night.over) return true;
            if (race && !race.over) return true;
            if (jail && !jail.over) return true;
            if (dodge && !dodge.over) return true;
            if (hub) return true;
            if (lab && !lab.over) return true;   // 实验室
            if (typeof ind !== 'undefined' && ind && !ind.over && !ind.loading) return true;   // 猫盾工业：之前漏了，触屏进去转不了视角（作者 11-20）
            if (cake && !cake.over) return true;
            if (escapeRoom && !escapeRoom.over) return true;   // 合作密室之前也漏了，平板上转不了视角
            if (park && !park.over) return true;
            return isPlaying && !gState.isDead;
        }
        // 大厅/局内那些可以点、可以滑的面板：手指按在上面不算摇杆也不算转视角
        function touchOverPanel(el) {
            return !!(el && el.closest && el.closest('input, select, textarea, a, #lobby-bottom, #lobby-tl, #lobby-tr, #mode-detail-panel, #sys-modal, #esc-code-panel, #chat-panel, #shop-modal, #nm-spectate-bar, #race-spectate-bar, #spectate-bar, #lab-bag, #lab-panel, #lab-book'));
        }
        function touchLookSkip(t) {
            return touchOverPanel(t.target) || t.target.closest('.joystick-zone') || t.target.closest('.action-btn') ||
                t.target.closest('.slot') || t.target.closest('button') ||
                t.target.closest('#blaze-skillbar') || t.target.closest('#blaze-perk') || t.target.closest('#blaze-ffa-cards') || t.target.closest('#blaze-stats') ||
                t.target.id === 'minimap-container' || t.target.id === 'minimap';
        }

        document.addEventListener('touchstart', function (e) {
            if (!touchLookActive()) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (touchLookSkip(t)) continue;
                // 移动手指归摇杆管，转视角不能抢；左半屏起手的一律不当作转视角
                if (moveTouch.id === t.identifier) continue;
                if (gState.control === 'pad' && t.clientX < window.innerWidth / 2) continue;
                if (camTouchId === null) { camTouchId = t.identifier; lastCamX = t.clientX; lastCamY = t.clientY; isDraggingCamera = true; }
            }
        }, { passive: false });

        document.addEventListener('touchmove', function (e) {
            if (!isDraggingCamera || !touchLookActive() || introHolds()) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (t.identifier === camTouchId) {
                    let dx = t.clientX - lastCamX; let dy = t.clientY - lastCamY;
                    if (camera) { let s = mouseSens(); camera.rotation.y -= dx * 0.01 * s; camera.rotation.x -= dy * 0.01 * s * lookY(); camera.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, camera.rotation.x)); }
                    lastCamX = t.clientX; lastCamY = t.clientY;
                }
            }
        }, { passive: false });

        let mouseLook = false;
        window.addEventListener('mousedown', function (e) {
            if ((!isPlaying && !night) || gState.backpackOpen || gState.largeMapOpen) return;
            if (e.target.closest('button') || e.target.closest('.slot') || e.target.closest('.action-btn') || e.target.closest('#minimap-container')) return;
            if (!document.pointerLockElement) mouseLook = true;
        });
        window.addEventListener('mouseup', function () { mouseLook = false; });

        document.addEventListener('mousedown', function (e) {
            if (chatMode === 0) return;
            let panel = document.getElementById('chat-panel');
            if (panel && !panel.contains(e.target)) chatSetMode(0);
        }, true);
        window.addEventListener('mousemove', function (e) {
            if (!mouseLook || document.pointerLockElement || !camera) return;
            if (gState.backpackOpen || gState.largeMapOpen || introHolds()) return;
            let mx = Math.max(-100, Math.min(100, e.movementX || 0)); let my = Math.max(-100, Math.min(100, e.movementY || 0));
            let s = mouseSens();
            camera.rotation.y -= mx * 0.005 * s; camera.rotation.x -= my * 0.005 * s * lookY();
            camera.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, camera.rotation.x));
        });

        function handleTouchEnd(e) { for (let i = 0; i < e.changedTouches.length; i++) { if (e.changedTouches[i].identifier === camTouchId) { camTouchId = null; isDraggingCamera = false; } } }
        document.addEventListener('touchend', handleTouchEnd); document.addEventListener('touchcancel', handleTouchEnd);

        function getHiddenSpawnPos() {
            if (camera) { camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); viewProjMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); viewFrustum.setFromProjectionMatrix(viewProjMatrix); }
            for (let i = 0; i < 100; i++) {
                let fx = 3 + Math.floor(seededRandom() * (mSize - 4)); let fz = 3 + Math.floor(seededRandom() * (mSize - 4)); let fl = Math.floor(seededRandom() * FLOORS);
                if (maze[fl] && maze[fl][fz] && maze[fl][fz][fx] && maze[fl][fz][fx].type === 0) {
                    let pt = new THREE.Vector3(fx * TILE, fl * TILE + 4.5, fz * TILE);
                    if (!camera || (!viewFrustum.containsPoint(pt) && pt.distanceTo(camera.position) > TILE * 3)) return { fx, fz, fl };
                }
            }
            return { fx: mSize - 3, fz: mSize - 3, fl: 0 };
        }

        // D1：释放显存。从场景里拿下来的东西，几何体、材质、贴图一起 dispose（GPU 里那份才会真的释放）。
        // 拿下来又放回去的会在下一帧自动重新上传，只是多花一点点时间，所以不用逐个模式去判断谁还要用。
        function disposeObject(root) {
            if (!root || !root.traverse) return;
            root.traverse(function (c) {
                if (c.isInstancedMesh && c.dispose) c.dispose();
                if (c.geometry && c.geometry.dispose) c.geometry.dispose();
                let ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : [];
                ms.forEach(function (m) {
                    if (!m) return;
                    Object.keys(m).forEach(function (k) { let v = m[k]; if (v && v.isTexture && v.dispose) v.dispose(); });
                    if (m.dispose) m.dispose();
                });
            });
        }
        // 兜底：进大厅前，把场景里除了灯和镜头以外的东西全扫掉并释放（某个模式退出时漏清的也一起收走）
        function sceneSweep() {
            if (!scene) return;
            scene.children.slice().forEach(function (c) {
                if (c.isLight || c.isCamera || (c.userData && c.userData.__gfxOwn)) return;   // __gfxOwn：画质超高的太阳光晕，不能被清掉再释放
                scene.remove(c);
            });
        }
        function ensureScene() {
            if (scene) return;
            if (GFXDEAD.dead) throw gfxDeadError();
            // 渲染器先建：画面打不开时不留一个没有渲染器的半个场景，免得下次调用以为好了、开局又撞第二个错
            let rendererNew = null;
            try { rendererNew = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas'), antialias: graphicsQuality() >= 1 }); }
            catch (e) { gfxDeadMark(e); throw gfxDeadError(); }
            scene = new THREE.Scene(); scene.background = new THREE.Color(0xf0f0f5); scene.fog = new THREE.FogExp2(0xf0f0f5, 0.004);
            // scene.remove 一律顺手释放（D1）
            scene.remove = function () { for (let i = 0; i < arguments.length; i++) { let o = arguments[i]; THREE.Scene.prototype.remove.call(this, o); disposeObject(o); } return this; };
            camera = new THREE.PerspectiveCamera(camFovFor(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.5, 1600); camera.rotation.order = 'YXZ';
            renderer = rendererNew; renderer.setPixelRatio(graphicsPixelRatio()); gfxHookRenderer(renderer); gfxFitCanvas(true);
            if (window.settingsApplyDisplay) window.settingsApplyDisplay();   // 视角宽度等按设置套上
            gfxApplyAll();   // 画质、视野按设置套上
            // 缩放和转屏由 02c-graphics.js 的 gfxFitCanvas 管
            clock = new THREE.Clock(); raycaster = new THREE.Raycaster();
            pVel = new THREE.Vector3();
            viewFrustum = new THREE.Frustum(); viewProjMatrix = new THREE.Matrix4();
            const amb = new THREE.AmbientLight(0xffffff, 0.95); scene.add(amb);
            const sunLight = new THREE.DirectionalLight(0xffffff, 0.4); sunLight.position.set(30, 60, 30); scene.add(sunLight); scene.add(camera);

            document.addEventListener('mousemove', function (e) {
                if (document.pointerLockElement && !gState.backpackOpen && !gState.largeMapOpen && !introHolds()) {
                    let mx = Math.max(-100, Math.min(100, e.movementX)); let my = Math.max(-100, Math.min(100, e.movementY));
                    let s = mouseSens();
                    camera.rotation.y -= mx * 0.005 * s; camera.rotation.x -= my * 0.005 * s * lookY(); camera.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, camera.rotation.x));
                }
            });

            const mmCanvas = document.getElementById('minimap'); mmCanvas.addEventListener('click', function (e) { e.stopPropagation(); let rect = mmCanvas.getBoundingClientRect(); generateFootprintGuide(Math.floor(((e.clientX - rect.left) / rect.width) * mSize), Math.floor(((e.clientY - rect.top) / rect.height) * mSize)); });
            const lmCanvas = document.getElementById('largemap'); lmCanvas.addEventListener('click', function (e) { let rect = lmCanvas.getBoundingClientRect(); generateFootprintGuide(Math.floor(((e.clientX - rect.left) / rect.width) * mSize), Math.floor(((e.clientY - rect.top) / rect.height) * mSize)); });
        }

        function startGameMap(seed, syncSpawns) {
            if (!gState.tutorial) stashLootBeforeRun();   // 宝物留在仓库，只带工具进图
            mSize = gState.tutorial ? TUT_SIZE : HUNT_SIZE;
            if (!gState.tutorial) showModeIntroIfFirstTime('hunt');
            gameSeed = seed || 1; nav('none'); document.getElementById('ui-layer').classList.remove('hidden'); document.getElementById('ui-id').innerText = dispNameText(gState.id);
            gState.selectedSlot = 0; gState.selectedContainer = 'inv';   // 仓库和局内快捷栏共用这两个
            if (!gState.tutorial) { gState.huntRunActive = true; saveProgress(); }   // H5：没结算就关页面，下次读档按撤离失败算
            huntLog = gState.tutorial ? [] : [{ type: 'START_MAP', seed: gameSeed, spawns: syncSpawns || null, mapDiff: gState.mapDifficulty, boss: huntBossRun === true }];   // 卡掉线回来要靠它重开同一张图
            isPlaying = true; gState.isDead = false; gState.submittedItems = []; gState.hp = 100; timeSecs = 8 * 3600; gState.totalSubmitted = 0; gState.runCash = 0; gState.aiSubmitted = 0; gState.aiChestsTaken = 0; stamina = 100;
            // abilityCd/abilityActive 之前是全局变量，从来没在开新一局的时候清零过——
            // 上一局技能刚用完、冷却还没走完就退出，下一局技能会一直显示"还在冷却"，
            // 看着就跟坏掉了一样，实际是上一局的残留状态。
            abilityCd = 0; abilityActive = 0; gHpRegenAcc = 0;
            gState.safeOpenedThisGame = false; gState.backpackOpen = false; gState.largeMapOpen = false; gState.monstersSpawned = false; gState.inSafeZone = true; gState.needsLock = false; gState.pAtkCd = 0; gState.timeStop = 0;
            gState.debuff = { type: 0, timer: 0, cooldown: 0 };
            gState.maxHp = 100; gState.hp = effectiveMaxHp(); huntMaxHpSync(true);
            huntMergeReset(); gState.godcatUsed = false; gState.speedT = 0; gState.springT = 0; gState.stimT = 0; gState.reviveT = 0; gState.whistle = null; gState.whistleT = 0;   // H22：护身符本局用过没有、加速药剂、弹簧鞋的剩余秒数，每局归零
            huntLure = null;
            huntLureFx.forEach(function (f) { scene.remove(f.o); }); huntLureFx = [];
            gState.hasLeft = false; gState.deathPos = null; gState.spectating = null; gState.spectateIdx = -1; gState.peerState = {}; hideDeathUI();
            gState.signal = { active: false, timer: 0, mesh: null }; signalRouteClear();
            for (let wi = 0; wi < MOB_WAVES_AT.length; wi++) gState['wave' + (wi + 1) + 'Spawned'] = false;
            document.getElementById('backpack-overlay-page').classList.add('hidden'); document.getElementById('large-map-panel').classList.add('hidden'); document.getElementById('time-stop-overlay').style.display = 'none'; document.getElementById('debuff-msg').style.display = 'none';
            explored = Array(FLOORS).fill().map(function () { return Array(mSize).fill().map(() => Array(mSize).fill(false)); });

            document.getElementById('submit-progress').innerText = `上交进度: 0 / ${gState.extractTarget}`; document.getElementById('submit-progress').style.color = '#ffeb3b';
            document.getElementById('btn-submit').classList.remove('hidden');
            if (gState.mapDifficulty === 'hard') document.getElementById('btn-lottery').classList.remove('hidden'); else document.getElementById('btn-lottery').classList.add('hidden');
            document.getElementById('btn-extract').classList.add('hidden');

            ensureScene();
            currentNavPath = [];

            buildProceduralMaze();
            if (gState.tutorial) tutSetupMap(); else spawnLobbyAgents();
            // 保底用在"这一局"身上——不管这局最后撤没撤出去，用过就是用过了，不然连
            // 续几局都失败/没撤出去的人会一直卡在保底状态，每局都重复吃保底。放在生
            // 成地图之后清零：这局造图的时候两个标记还是 true，能正常生效。
            // 组队局里保底不生效，标记留到下一次自己打的时候
            if (!gState.tutorial && !gState.chemHunt && !huntHasHumanMates()) { if (!gState.huntDiffPlayed) gState.huntDiffPlayed = {}; gState.huntDiffPlayed[gState.mapDifficulty] = true; saveProgress(); }

            if (syncSpawns) gState.preGenSpawns = syncSpawns;

            if (gState.control === 'laptop') { document.body.onclick = function (e) { if (isPlaying && !gState.backpackOpen && !gState.largeMapOpen && !e.target.closest('.action-btn') && !e.target.closest('button')) { safeLockPointer(); gState.needsLock = false; } }; }
            updateHUD(); bgmStart(); animate();
            // 第一次进猫盾寻宝才弹——新手不知道"捡了东西不代表到手"，得回安全区上交、撤离出去、回仓库卖掉才有钱，
            // 死了/没上交就白捡了，这个规则不解释一下容易被当成 bug。
            if (!gState.huntTutorialShown && !gState.tutorial) {
                gState.huntTutorialShown = true; saveProgress();
                setTimeout(function () {
                    showSysModal('新手提示', '捡到的东西拿回出生点，站在安全区里按「上交」。撤离出去以后东西进仓库，卖掉才有钱。没撤出去，东西全没。', [{ label: '知道了' }]);
                }, 400);
            }
        }

        // 各模式退出时该拿掉的场景残留统一走这——之前 cakeExit() 只删了角色/增益/特效，
        // 松饼地图自己搭的建筑（塞进 maze 网格里）跟跳台完全没清，回大厅之后这些楼房/台子
        // 一直杵在场景里没人管，谁都看得见（大厅明明没有 maze，看到的却是上一局松饼的楼）。
        // 不进 maze 网格的地图装饰（火拼图的楼梯标记/传送门/竖井光柱这类）：搭图时往这里一塞，
        // 退出和下一局开图时跟 maze 一起拿掉，之前没人管，每打一局就在场景里多留二十几个。
        let mapExtraMeshes = [];
        function mapExtraAdd(m) { scene.add(m); mapExtraMeshes.push(m); return m; }
        function clearMazeMeshes() {
            huntBossClear();
            mapExtraMeshes.forEach(function (m) { scene.remove(m); }); mapExtraMeshes = [];
            // 寻宝图的墙/地板在开局后会合并成几块大网格（huntMergeStatic），原来的格子早就
            // 从场景里拿掉了，只清 maze 清不到它们——寻宝撤离/离开回大厅，整张迷宫还罩在
            // 大厅广场上，镜头直接卡在安全区的墙里，满屏一片青色。
            huntDropMerged();
            maze.forEach(function (fRows) { if (fRows) fRows.forEach(function (row) { if (row) row.forEach(function (m) { if (m) ['mesh', 'roof', 'roof2', 'roof3', 'roof4', 'roof5', 'roof6'].forEach(function (k) { if (m[k]) scene.remove(m[k]); }); }); }); });
            chests.forEach(function (c) { scene.remove(c); }); groundItems.forEach(function (g) { scene.remove(g); }); entities.forEach(function (e) { scene.remove(e); });
            cakePlatformMeshes.forEach(function (m) { scene.remove(m); }); cakePlatformMeshes = []; cakePlatforms = [];
            // 猫盾追逃的椅子/机子/门/板子——之前只在"开新的一局"时清（buildNightMap/buildProceduralMaze
            // 开头那份一样的逻辑），退出到大厅这条路完全没走到，椅子会一直杵在场景里。
            [gState.machines, gState.chairs, gState.doors, gState.pallets].forEach(function (list) {
                (list || []).forEach(function (o) { if (o.mesh) scene.remove(o.mesh); if (o.lintel) scene.remove(o.lintel); });
            });
            gState.machines = []; gState.chairs = []; gState.doors = []; gState.pallets = [];
            chests = []; groundItems = []; entities = []; maze = []; walkableMeshes = [];
        }
        // 带颜色的零件合成一份网格。准星和碰撞仍使用原本的方盒。
        function huntAsset(draw) {
            const positions = [], normals = [], colors = [];
            const part = function (geo, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
                if (rx) geo.rotateX(rx);
                if (ry) geo.rotateY(ry);
                if (rz) geo.rotateZ(rz);
                geo.translate(x, y, z);
                const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index, c = new THREE.Color(hex);
                for (let i = 0, end = ix ? ix.count : p.count; i < end; i++) {
                    const j = ix ? ix.getX(i) : i;
                    positions.push(p.getX(j), p.getY(j), p.getZ(j));
                    normals.push(n.getX(j), n.getY(j), n.getZ(j));
                    colors.push(c.r, c.g, c.b);
                }
                geo.dispose();
            };
            draw({
                part,
                box: (c, x, y, z, w, h, d, rx, ry, rz) => part(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz),
                tube: (c, x, y, z, t, b, h, rx, ry, rz, sides = 12) => part(new THREE.CylinderGeometry(t, b, h, sides), c, x, y, z, rx, ry, rz),
                gem: (c, x, y, z, w, h, d, rx, ry, rz) => part(new THREE.IcosahedronGeometry(0.5, 0).scale(w, h, d), c, x, y, z, rx, ry, rz),
                ring: (c, x, y, z, r, t, rx, ry, rz) => part(new THREE.TorusGeometry(r, t, 6, 14), c, x, y, z, rx, ry, rz)
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
        }
        function huntChestModel(kind) {
            const safe = kind === 'safe', wood = kind === 'wood', silver = kind === 'silver';
            const [body, top, edge, accent] = {
                wood: [0x946540, 0xba8652, 0x423938, 0xeab46a],
                silver: [0x526678, 0x8298aa, 0xc4d5d7, 0x286072],
                gold: [0x8d632e, 0xc2944d, 0xf6cb73, 0xa74139],
                secret: [0x42385e, 0x635177, 0xc6a878, 0xb68cf8],
                safe: [0x26353b, 0x536771, 0x819399, 0xe9bf72]
            }[kind];
            const root = new THREE.Mesh(new THREE.BoxGeometry(safe ? 10 : 5, safe ? 10 : 4, safe ? 10 : 4),
                new THREE.MeshLambertMaterial({ visible: false }));
            root.userData = { isChest: true, type: kind === 'secret' ? 'gold' : kind, opened: false };
            const hinge = new THREE.Group(); hinge.name = 'hunt_chest_hinge';
            if (safe) {
                root.add(huntAsset(function ({ box }) {
                    box(body, 0, -0.05, -3.53, 9.72, 9.76, 2.75);
                    for (const s of [-1, 1]) {
                        box(body, 4.55 * s, -0.05, 0, 0.62, 9.76, 9.8);
                        box(body, 0, 4.59 * s, 0, 8.75, 0.64, 9.8);
                        box(edge, 4.42 * s, 0, 4.83, 0.76, 9.60, 0.22);
                        box(edge, 0, 4.42 * s, 4.83, 8.10, 0.76, 0.22);
                    }
                    box(0x252a2b, 0, -3.9, 0.1, 8.45, 0.30, 9.37);
                    box(0x252a2b, 0, -0.85, -0.9, 8.44, 0.27, 7.5);
                }));
                hinge.position.set(-4.05, 0, 4.72);
                hinge.add(huntAsset(function ({ box, tube, ring }) {
                    box(top, 4.07, 0, -0.12, 8.15, 8.27, 0.60);
                    box(body, 4.07, 0.08, 0.20, 7.18, 7.22, 0.13);
                    tube(edge, 4.6, 0, 0.34, 0.93, 1.05, 0.30, Math.PI / 2);
                    ring(accent, 4.6, 0, 0.63, 1.31, 0.13);
                    for (let i = 0; i < 3; i++) box(edge, 4.6, 0, 0.62, 0.17, 2.53, 0.19, 0, 0, i * Math.PI / 3);
                    for (const y of [-2.65, 2.65]) tube(edge, 0.12, y, 0.18, 0.29, 0.29, 0.97);
                }));
            } else {
                root.add(huntAsset(function ({ box, gem }) {
                    box(body, 0, -1.65, 0, 4.82, 0.55, 3.78);
                    for (const s of [-1, 1]) {
                        box(body, s * 2.21, -0.54, 0, 0.38, 1.83, 3.8);
                        box(body, 0, -0.54, s * 1.72, 4.41, 1.83, 0.35);
                        box(edge, 0, -1.70, s * 1.92, 4.8, 0.17, 0.12);
                        if (wood) for (const y of [-1.04, -0.38]) box(0x503628, 0, y, s * 1.91, 4.55, 0.07, 0.045);
                        for (const x of [-1.71, 1.71]) {
                            box(edge, x, -0.58, s * 1.92, 0.30, 1.93, 0.13);
                            box(accent, x, -1.05, s * 2, 0.10, 0.11, 0.05);
                        }
                        if (wood || silver) box(edge, s * 2.485, -0.62, 0, 0.16, 0.21, 1.22);
                        else gem(accent, 0, -0.53, s * 1.99, 1.21, 0.84, 0.22);
                    }
                    box(0x2e282e, 0, -1.28, 0, 4.06, 0.13, 3.05);
                    if (wood) box(accent, 0, -0.16, 1.99, 0.64, 0.65, 0.20);
                    else if (silver) for (const x of [-0.83, 0.83]) box(accent, x, -0.18, 2.0, 0.32, 0.66, 0.20);
                }));
                hinge.position.set(0, 0.40, -1.95);
                hinge.add(huntAsset(function ({ part, box, tube, gem }) {
                    box(edge, 0, 0.04, 1.95, 5.02, 0.26, 3.94);
                    if (wood || silver) {
                        const h = wood ? 0.8 : 0.49;
                        box(top, 0, 0.41, 1.95, 4.87, h, 3.79);
                        for (const x of [-1.71, 1.71]) box(edge, x, 0.41, 1.95, 0.32, h + 0.04, 3.87);
                        if (silver) box(0x385261, 0, 0.68, 1.95, 1.22, 0.16, 0.32);
                    } else {
                        const arch = (r, w) => new THREE.CylinderGeometry(r, r, w, 16, 1, false, 0, Math.PI)
                            .rotateZ(Math.PI / 2).scale(1, 0.74, 1);
                        part(arch(1.98, 4.84), top, 0, 0.12, 1.95);
                        for (const x of [-1.71, 1.71]) part(arch(2.01, 0.34), edge, x, 0.12, 1.95);
                        tube(edge, 0, 0.41, 3.87, 0.43, 0.44, 0.18, Math.PI / 2);
                        gem(accent, 0, 0.42, 4.0, 0.59, 0.58, 0.19);
                    }
                }));
            }
            root.add(hinge);
            return root;
        }
        function huntOpenChestVisual(chest) {
            chest.userData.opened = true;
            const hinge = chest.getObjectByName('hunt_chest_hinge');
            if (!hinge) { chest.material.color.setHex(0x1a1a1a); return; }
            if (chest.userData.type === 'safe') hinge.rotation.y = -Math.PI * 0.51;
            else hinge.rotation.x = -Math.PI * 0.57;
        }
        function huntTableModel() {
            const root = new THREE.Mesh(new THREE.BoxGeometry(TILE, 8, TILE), new THREE.MeshLambertMaterial({ visible: false }));
            const frame = huntAsset(function ({ box }) {
                for (const x of [-9.3, 9.3]) for (const z of [-9.3, 9.3]) {
                    box(0x354a4f, x, -0.54, z, 2.1, 6.92, 2.1);
                    box(0x63777a, x, -3.75, z, 2.50, 0.50, 2.50);
                }
                box(0x354a4f, 0, 2.72, 0, TILE - 1.3, 1.45, TILE - 1.3);
                for (let i = 0; i < 5; i++) box(i % 2 ? 0xb7956b : 0xa9875f, 0, 3.48, (i - 2) * 4.8, TILE, 1.04, 4.75);
            });
            frame.name = 'hunt_table_surface'; root.add(frame);
            return root;
        }
        function huntSurfaceTexture(kind, base, seam, highlight) {
            const key = ['hunt', kind, base, seam, highlight].join('|');
            if (textureCache[key]) return textureCache[key];
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = seam; ctx.fillRect(0, 0, 128, 128);
            if (kind === 'wall') {
                for (let row = 0; row < 4; row++) for (let x = row % 2 ? -32 : 0; x < 128; x += 64) {
                    const y = row * 32;
                    ctx.fillStyle = base; ctx.fillRect(x + 2, y + 2, 60, 28);
                    ctx.fillStyle = highlight; ctx.fillRect(x + 3, y + 3, 58, 2);
                    ctx.fillStyle = 'rgba(27,33,39,.15)'; ctx.fillRect(x + 3, y + 28, 59, 2);
                }
                ctx.fillStyle = seam; ctx.fillRect(0, 115, 128, 13);
                ctx.fillStyle = highlight; ctx.fillRect(0, 114, 128, 2);
            } else if (kind === 'stair') {
                ctx.fillStyle = base; ctx.fillRect(2, 2, 124, 124);
                ctx.fillStyle = highlight; ctx.fillRect(0, 0, 128, 7); ctx.fillRect(0, 121, 128, 7);
                ctx.fillStyle = 'rgba(28,38,50,.17)';
                for (let x = 10; x < 127; x += 16) ctx.fillRect(x, 57, 9, 2);
            } else {
                for (let y = 0; y < 128; y += 64) for (let x = 0; x < 128; x += 64) {
                    ctx.fillStyle = base; ctx.fillRect(x + 2, y + 2, 60, 60);
                    ctx.fillStyle = highlight; ctx.fillRect(x + 3, y + 3, 58, 2); ctx.fillRect(x + 3, y + 5, 2, 54);
                    ctx.fillStyle = 'rgba(27,33,39,.12)'; ctx.fillRect(x + 5, y + 59, 56, 2);
                }
                if (kind === 'inlay') {
                    ctx.strokeStyle = highlight; ctx.lineWidth = 3; ctx.strokeRect(10, 10, 108, 108);
                    ctx.beginPath(); ctx.moveTo(64, 22); ctx.lineTo(106, 64); ctx.lineTo(64, 106); ctx.lineTo(22, 64);
                    ctx.closePath(); ctx.stroke();
                }
            }
            return textureCache[key] = new THREE.CanvasTexture(canvas);
        }

        // H15：造完图验证从出生点能走到每个箱子、每层都有能走到的空格；不过就按固定规则换种子重造
        // （新种子只由原种子和第几次决定，各端一样）。只有坏图才会重造，好图跟以前一模一样。
        const HUNT_REBUILD_MAX = 20;
        function buildProceduralMaze() {
            let seed0 = gameSeed;
            for (let attempt = 0; ; attempt++) {
                huntBuildMazeOnce();
                if (huntMapReachable() || attempt >= HUNT_REBUILD_MAX) break;
                // 合并之前台阶、桌子这些小 mesh 还在场景里，清图清不到，先拿掉
                walkableMeshes.forEach(function (m) { scene.remove(m); });
                gameSeed = (seed0 + 7919 * (attempt + 1)) % 233280 || 1;
            }
            huntAssignLoot(chests, seededRandom, Math.max(1, (gState.team || []).length));
            huntPlaceGodCat();
            gState.signalN = 0;
            huntMergeStatic();
            huntMap4Setup();   // 地图 4：药剂房里放一瓶药水、造水池
            if (gState.chemHunt) chemSetupMap();   // 化学寻宝：没怪、石油、暗室和隐藏宝箱、灯
            huntBossSetup();   // Boss 测试版：中等／困难图在最远的金箱子旁放 1 个（没开就什么都不做）
            if (gState.tutorial) { gState.huntTask = null; huntTaskHud(); } else huntTaskNew();
            camera.position.set(TILE, 9, TILE); camera.rotation.set(0, 0, 0);
            // 出生点在角落的安全屋里，原来一律面朝 -Z——那边正好是地图边墙，开局第一眼
            // 就是贴脸一整面青色的墙，得自己转一圈才找得到路。四个方向各打一条射线，
            // 朝最空旷的那边站。
            let best = 0, bestD = -1, rc = new THREE.Raycaster();
            [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach(function (yaw) {
                let dir = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
                rc.set(camera.position, dir);
                let hit = rc.intersectObjects(huntMerged, false)[0];
                let d = hit ? hit.distance : Infinity;
                if (d > bestD + 0.01) { bestD = d; best = yaw; }
            });
            camera.rotation.set(0, best, 0);
        }
        // 从出生点按真实走法（huntRouteNbrs，跟信号接收器的路线一样）能走到的格子
        function huntReachFrom(from) {
            let key = function (n) { return (n.f * 64 + n.z) * 64 + n.x; }, seen = {}, q = [from];
            seen[key(from)] = true;
            for (let h = 0; h < q.length; h++) huntRouteNbrs(q[h]).forEach(function (m) { let k = key(m); if (!seen[k]) { seen[k] = true; q.push(m); } });
            return { has: function (f, x, z) { return !!seen[key({ f: f, x: x, z: z })]; }, list: q };
        }
        function huntMapReachable() {
            let r = huntReachFrom({ f: 0, x: 1, z: 1 });
            for (let f = 0; f < FLOORS; f++) if (!r.list.some(function (n) { return n.f === f && huntCellKind(n.f, n.x, n.z) === 'floor'; })) return false;
            return chests.every(function (c) {
                let p = c.position, to = { f: Math.floor((p.y - 0.5) / TILE), x: Math.floor((p.x + TILE / 2) / TILE), z: Math.floor((p.z + TILE / 2) / TILE) };
                return !!huntRouteFind({ f: 0, x: 1, z: 1 }, to);
            });
        }
        function huntBuildMazeOnce() {
            mSize = gState.tutorial ? TUT_SIZE : HUNT_SIZE;
            clearFootprints3D();
            huntDropMerged();
            // 从躲猫猫/火拼图/松饼切过来时，上一张图的屋顶(roof…roof6)、松饼的楼房/跳台
            // 也得一起拿掉，不然留在场景里白白多画几百个 mesh。
            clearMazeMeshes();

            const wallTex = huntSurfaceTexture('wall', '#7e969c', '#596b76', '#a4b6b8');
            const floorTex = [
                huntSurfaceTexture('floor', '#a7aaa0', '#777a74', '#b7bbac'),
                huntSurfaceTexture('floor', '#91a9ad', '#6d838d', '#aebec3'),
                huntSurfaceTexture('floor', '#b5a184', '#857760', '#c7b79d')
            ];
            const safeFloorTex = huntSurfaceTexture('inlay', '#479787', '#2d635e', '#abe0bd');
            const safeWallTex = huntSurfaceTexture('wall', '#437c7d', '#294a51', '#74aaa3');
            const potionWallTex = huntSurfaceTexture('wall', '#716184', '#4a3f62', '#a594b2');
            const potionFloorTex = huntSurfaceTexture('inlay', '#8973a1', '#635276', '#cdb4df');
            const goldShopWallTex = huntSurfaceTexture('wall', '#96744b', '#5c4b35', '#d5aa6c');
            const goldShopFloorTex = huntSurfaceTexture('inlay', '#b39a65', '#71664a', '#f1cf86');
            const stairTex = huntSurfaceTexture('stair', '#647980', '#495c63', '#cbb584');

            let conf = mapConfigs[gState.mapDifficulty];
            let allLeaves = []; let goldShopLoc = { x: -1, z: -1 }; let potionLoc = { x: -1, z: -1 };   // potionLoc：地图 4 的药剂房（一层的一个死角，墙和地板是紫色）

            for (let fl = 0; fl < FLOORS; fl++) {
                let grid = Array(mSize).fill().map(function () { return Array(mSize).fill(1); }); let stack = [{ x: 1, z: 1 }], leaves = []; grid[1][1] = 0;
                while (stack.length > 0) {
                    let curr = stack[stack.length - 1];
                    let dirs = [{ dx: 0, dz: -2 }, { dx: 0, dz: 2 }, { dx: -2, dz: 0 }, { dx: 2, dz: 0 }];
                    for (let i = dirs.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let temp = dirs[i]; dirs[i] = dirs[j]; dirs[j] = temp; }
                    let moved = false;
                    for (let d of dirs) { let nx = curr.x + d.dx, nz = curr.z + d.dz; if (nx > 0 && nx < mSize - 1 && nz > 0 && nz < mSize - 1 && grid[nz][nx] === 1) { grid[curr.z + d.dz / 2][curr.x + d.dx / 2] = 0; grid[nz][nx] = 0; stack.push({ x: nx, z: nz }); moved = true; break; } }
                    if (!moved) { let popped = stack.pop(); let paths = 0;[{ dx: 0, dz: -1 }, { dx: 0, dz: 1 }, { dx: -1, dz: 0 }, { dx: 1, dz: 0 }].forEach(function (d) { if (grid[popped.z + d.dz][popped.x + d.dx] === 0) paths++; }); if (paths === 1) { leaves.push(popped); allLeaves.push({ f: fl, x: popped.x, z: popped.z }); } }
                }

                if (fl === 0 && conf.hasGoldShop && leaves.length > 1) { goldShopLoc = leaves[1]; }
                if (fl === 0 && conf.hasPotionRoom && leaves.length > 1) { potionLoc = leaves[1]; }

                maze[fl] = Array(mSize).fill().map(function () { return Array(mSize).fill(null); });

                for (let z = 0; z < mSize; z++) {
                    for (let x = 0; x < mSize; x++) {
                        let px = x * TILE, py = fl * TILE, pz = z * TILE;
                        let isGoldShopCell = (fl === 0 && x === goldShopLoc.x && z === goldShopLoc.z);
                        let isAdjacentToGoldShop = (fl === 0 && conf.hasGoldShop && goldShopLoc.x !== -1 && Math.abs(x - goldShopLoc.x) <= 1 && Math.abs(z - goldShopLoc.z) <= 1);
                        let isPotionCell = (fl === 0 && x === potionLoc.x && z === potionLoc.z);
                        let isNearPotion = (fl === 0 && potionLoc.x !== -1 && Math.abs(x - potionLoc.x) <= 1 && Math.abs(z - potionLoc.z) <= 1);
                        let isHomeCell = (fl === 0 && x === 1 && z === 1);
                        let isHomeWall = (fl === 0 && x <= 2 && z <= 2 && grid[z][x] === 1);

                        if (grid[z][x] === 1) {
                            let tex = isAdjacentToGoldShop ? goldShopWallTex : (isNearPotion ? potionWallTex : (isHomeWall ? safeWallTex : wallTex));
                            let m = new THREE.Mesh(new THREE.BoxGeometry(TILE, 24, TILE), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(px, py + TILE / 2, pz); scene.add(m); maze[fl][z][x] = { type: 1, mesh: m };
                        } else {
                            let tex = isGoldShopCell ? goldShopFloorTex : (isPotionCell ? potionFloorTex : (isHomeCell ? safeFloorTex : floorTex[fl]));

                            let f;
                            if (fl === 0) {
                                f = new THREE.Mesh(new THREE.PlaneGeometry(TILE, TILE), new THREE.MeshLambertMaterial({ map: tex }));
                                f.rotation.x = -Math.PI / 2; f.position.set(px, py, pz);
                            } else {
                                f = new THREE.Mesh(new THREE.BoxGeometry(TILE, FLOOR_SLAB, TILE), new THREE.MeshLambertMaterial({ map: tex }));
                                f.position.set(px, py - FLOOR_SLAB / 2, pz);
                            }
                            scene.add(f); maze[fl][z][x] = { type: 0, mesh: f, isLeaf: false, isGoldShop: isGoldShopCell, isPotionRoom: isPotionCell }; walkableMeshes.push(f);

                            if (conf.hasTables && seededRandom() < 0.08 && !isGoldShopCell && !isHomeCell) {

                                let tableM = huntTableModel();
                                tableM.position.set(px, py + 4, pz); scene.add(tableM); walkableMeshes.push(tableM);
                                maze[fl][z][x].type = 2; maze[fl][z][x].table = tableM;
                            }
                        }
                    }
                }
            }

            const STAIRS_PER_FLOOR = 2, STAIR_STEPS = 8, STAIR_DEPTH = 2, STAIR_RISE = TILE / STAIR_STEPS;
            let stairOpen = function (fl, st) {
                for (let d of [{ dx: 0, dz: -1 }, { dx: 0, dz: 1 }, { dx: -1, dz: 0 }, { dx: 1, dz: 0 }]) {
                    let nz = st.z + d.dz, nx = st.x + d.dx;
                    if (maze[fl][nz] && maze[fl][nz][nx] && maze[fl][nz][nx].type === 0) return d;
                }
                return null;
            };
            let dropTable = function (c) {   // H15：放宽条件时把桌子改回地板
                if (!c || c.type !== 2) return;
                if (c.table) { scene.remove(c.table); let wi = walkableMeshes.indexOf(c.table); if (wi > -1) walkableMeshes.splice(wi, 1); c.table = null; }
                c.type = 0;
            };
            for (let fl = 0; fl < FLOORS - 1; fl++) {
                let cand = allLeaves.filter(function (l) {
                    return l.f === fl && maze[fl][l.z][l.x].type === 0 && maze[fl + 1][l.z][l.x].type === 0 && !(fl === 0 && l.x <= 2 && l.z <= 2) && !(fl === 0 && l.x === potionLoc.x && l.z === potionLoc.z);   // 药剂房（地图 4）那一格不放楼梯，不然药水放在楼梯上、走不到
                });
                let placed = 0;
                for (let s = 0, fb = false; (s < STAIRS_PER_FLOOR && cand.length > 0) || (placed === 0 && !fb); s++) {
                    let st;
                    if (cand.length > 0 && s < STAIRS_PER_FLOOR) st = cand.splice(Math.floor(seededRandom() * cand.length), 1)[0];
                    else {
                        // H15：死胡同里一座都没放上。按固定顺序扫全层：先找上下都是空地、下层有口的格子；
                        // 还没有就允许上下是桌子（把桌子拿掉）。离出生点那 3×3 和金店那一格不放。
                        let pick = function (allowTable) {
                            let list = [];
                            for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) {
                                if (fl === 0 && ((x <= 2 && z <= 2) || (x === goldShopLoc.x && z === goldShopLoc.z) || (x === potionLoc.x && z === potionLoc.z))) continue;
                                let lo = maze[fl][z][x], up = maze[fl + 1][z][x], ok = function (c) { return c.type === 0 || (allowTable && c.type === 2); };
                                if (ok(lo) && ok(up) && stairOpen(fl, { x: x, z: z })) list.push({ x: x, z: z });
                            }
                            return list;
                        };
                        let list = pick(false); if (!list.length) list = pick(true);
                        if (!list.length) break;
                        st = list[Math.floor(seededRandom() * list.length)];
                        dropTable(maze[fl][st.z][st.x]); dropTable(maze[fl + 1][st.z][st.x]);
                        fb = true;   // 补一座就够了
                    }
                    if (maze[fl][st.z][st.x].type !== 0 || maze[fl + 1][st.z][st.x].type !== 0) continue;

                    let open = stairOpen(fl, st);
                    if (!open) continue;
                    placed++;

                    let ax = -open.dx, az = -open.dz;
                    let axis = az !== 0 ? 'z' : 'x', sign = az !== 0 ? az : ax;
                    let center = axis === 'z' ? st.z * TILE : st.x * TILE;
                    let meta = { base: fl, axis: axis, sign: sign, edge: center - sign * TILE / 2, depth: STAIR_DEPTH, rise: STAIR_RISE, count: STAIR_STEPS };
                    maze[fl][st.z][st.x].type = 3; maze[fl][st.z][st.x].stair = meta;
                    maze[fl + 1][st.z][st.x].type = 3; maze[fl + 1][st.z][st.x].stair = meta;

                    for (let i = 0; i < STAIR_STEPS; i++) {
                        let h = STAIR_RISE * (i + 1);
                        let geo = axis === 'z' ? new THREE.BoxGeometry(TILE, h, STAIR_DEPTH) : new THREE.BoxGeometry(STAIR_DEPTH, h, TILE);
                        let step = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: stairTex }));
                        let along = -TILE / 2 + i * STAIR_DEPTH + STAIR_DEPTH / 2;
                        step.position.set(st.x * TILE + ax * along, fl * TILE + h / 2, st.z * TILE + az * along);
                        scene.add(step); walkableMeshes.push(step);
                    }

                    let upper = maze[fl + 1][st.z][st.x];
                    if (upper.mesh) {
                        let flatDepth = TILE - STAIR_STEPS * STAIR_DEPTH;
                        let flatOffset = TILE / 2 - flatDepth / 2;
                        scene.remove(upper.mesh);
                        let wi = walkableMeshes.indexOf(upper.mesh); if (wi > -1) walkableMeshes.splice(wi, 1);
                        let fGeo = axis === 'z' ? new THREE.BoxGeometry(TILE, FLOOR_SLAB, flatDepth) : new THREE.BoxGeometry(flatDepth, FLOOR_SLAB, TILE);
                        let fMesh = new THREE.Mesh(fGeo, new THREE.MeshLambertMaterial({ map: floorTex[fl + 1] }));
                        fMesh.position.set(st.x * TILE + ax * flatOffset, (fl + 1) * TILE - FLOOR_SLAB / 2, st.z * TILE + az * flatOffset);
                        scene.add(fMesh); walkableMeshes.push(fMesh); upper.mesh = fMesh;
                    }
                }
            }

            let openNbrs = function (fl, x, z) {
                let n = 0;
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { let c = maze[fl][z + d[1]] && maze[fl][z + d[1]][x + d[0]]; if (c && c.type !== 1) n++; });
                return n;
            };
            let pathOnFloor = function (fl, from, to) {
                let prev = Array(mSize).fill().map(function () { return Array(mSize).fill(null); });
                let seen = Array(mSize).fill().map(function () { return Array(mSize).fill(false); });
                let q = [from]; seen[from.z][from.x] = true;
                while (q.length) {
                    let c = q.shift();
                    if (c.x === to.x && c.z === to.z) { let p = [], cur = c; while (cur) { p.unshift(cur); cur = prev[cur.z][cur.x]; } return p; }
                    for (let d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        let nx = c.x + d[0], nz = c.z + d[1];
                        if (nx < 1 || nx >= mSize - 1 || nz < 1 || nz >= mSize - 1) continue;
                        if (!maze[fl][nz][nx] || maze[fl][nz][nx].type === 1 || seen[nz][nx]) continue;
                        seen[nz][nx] = true; prev[nz][nx] = c; q.push({ x: nx, z: nz });
                    }
                }
                return null;
            };
            let countOpen = function (skip) {
                let n = 0;
                for (let f = 0; f < FLOORS; f++) for (let z = 0; z < mSize; z++) for (let x = 0; x < mSize; x++) {
                    if (skip && skip.fl === f && skip.x === x && skip.z === z) continue;
                    if (maze[f][z][x] && maze[f][z][x].type !== 1) n++;
                }
                return n;
            };
            let reachableCount = function (skip) {
                let seen = [];
                for (let f = 0; f < FLOORS; f++) seen[f] = Array(mSize).fill().map(function () { return Array(mSize).fill(false); });
                let ok = function (f, x, z) {
                    if (x < 0 || x >= mSize || z < 0 || z >= mSize) return false;
                    if (skip && skip.fl === f && skip.x === x && skip.z === z) return false;
                    let c = maze[f][z][x]; return c && c.type !== 1;
                };
                let q = [{ f: 0, x: 1, z: 1 }]; seen[0][1][1] = true; let n = 1;
                while (q.length) {
                    let c = q.shift();
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                        let nx = c.x + d[0], nz = c.z + d[1];
                        if (ok(c.f, nx, nz) && !seen[c.f][nz][nx]) { seen[c.f][nz][nx] = true; n++; q.push({ f: c.f, x: nx, z: nz }); }
                    });
                    let here = maze[c.f][c.z][c.x];
                    if (here.type === 3 && here.stair) {
                        [c.f - 1, c.f + 1].forEach(function (nf) {
                            if (nf < 0 || nf >= FLOORS) return;
                            let o = maze[nf][c.z][c.x];
                            if (o && o.type === 3 && o.stair === here.stair && !seen[nf][c.z][c.x]) { seen[nf][c.z][c.x] = true; n++; q.push({ f: nf, x: c.x, z: c.z }); }
                        });
                    }
                }
                return n;
            };

            for (let fl = 0; fl < FLOORS; fl++) {
                let stairCells = [];
                for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) if (maze[fl][z][x].type === 3) stairCells.push({ x: x, z: z });
                for (let i = stairCells.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let t = stairCells[i]; stairCells[i] = stairCells[j]; stairCells[j] = t; }

                let floorOpen = 0;
                for (let z = 0; z < mSize; z++) for (let x = 0; x < mSize; x++) if (maze[fl][z][x] && maze[fl][z][x].type !== 1) floorOpen++;
                let minPocket = 8, maxPocket = Math.floor(floorOpen * 0.35);

                let regionSize = function (from, skip) {
                    let seen = Array(mSize).fill().map(function () { return Array(mSize).fill(false); });
                    let q = [from]; seen[from.z][from.x] = true; let n = 1;
                    while (q.length) {
                        let c = q.shift();
                        for (let d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                            let nx = c.x + d[0], nz = c.z + d[1];
                            if (nx < 0 || nx >= mSize || nz < 0 || nz >= mSize) continue;
                            if (skip.x === nx && skip.z === nz) continue;
                            let m = maze[fl][nz][nx];
                            if (m && m.type !== 1 && !seen[nz][nx]) { seen[nz][nx] = true; n++; q.push({ x: nx, z: nz }); }
                        }
                    }
                    return n;
                };

                let best = null;
                for (let s of stairCells) {
                    if (best) break;
                    let p = pathOnFloor(fl, { x: 1, z: 1 }, s);
                    if (!p || p.length < 5) continue;
                    for (let i = p.length - 2; i >= 2; i--) {
                        let c = p[i];
                        if (maze[fl][c.z][c.x].type !== 0) continue;
                        if (fl === 0 && c.x <= 2 && c.z <= 2) continue;
                        if (openNbrs(fl, c.x, c.z) !== 2) continue;
                        let skip = { fl: fl, x: c.x, z: c.z };
                        let size = regionSize(s, skip);
                        if (size < minPocket || size > maxPocket) continue;
                        if (reachableCount(skip) !== countOpen(skip)) continue;
                        best = c; break;
                    }
                }
                if (best) {
                    let cell = maze[fl][best.z][best.x];
                    if (cell.mesh) { scene.remove(cell.mesh); let wi = walkableMeshes.indexOf(cell.mesh); if (wi > -1) walkableMeshes.splice(wi, 1); }
                    let wm = new THREE.Mesh(new THREE.BoxGeometry(TILE, 24, TILE), new THREE.MeshLambertMaterial({ map: wallTex }));
                    wm.position.set(best.x * TILE, fl * TILE + TILE / 2, best.z * TILE);
                    scene.add(wm); maze[fl][best.z][best.x] = { type: 1, mesh: wm };
                }
            }

            allLeaves.forEach(function (l) { if (maze[l.f] && maze[l.f][l.z] && maze[l.f][l.z][l.x]) maze[l.f][l.z][l.x].isLeaf = true; });

            let validLeaves = allLeaves.filter(l => !(l.f === 0 && l.x <= 2 && l.z <= 2) && maze[l.f][l.z][l.x].type === 0 && !(l.f === 0 && l.x === goldShopLoc.x && l.z === goldShopLoc.z));
            for (let i = validLeaves.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let temp = validLeaves[i]; validLeaves[i] = validLeaves[j]; validLeaves[j] = temp; }

            // H17：每种图第一次单人打：多 1 个金箱子、大金概率翻倍（所有图一样）。只在没有真人队友的局里生效
            // （标记是各人自己的，组队时每人的地图要一模一样，不能因为谁的标记多一个箱子）。
            let pity = huntPityActive() && !gState.tutorial;
            huntPityMul = pity ? 2 : 1;
            let cTypes = [];
            if (pity) cTypes.push('gold');
            for (let i = 0; i < conf.gold; i++) cTypes.push('gold'); for (let i = 0; i < conf.silver; i++) cTypes.push('silver'); for (let i = 0; i < conf.wood; i++) cTypes.push('wood');

            for (let i = cTypes.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let t = cTypes[i]; cTypes[i] = cTypes[j]; cTypes[j] = t; }

            let leavesByFloor = [], placedByFloor = [];
            for (let f = 0; f < FLOORS; f++) { leavesByFloor[f] = validLeaves.filter(function (l) { return l.f === f; }); placedByFloor[f] = []; }
            let floorCursor = 0;
            let takeSpreadLeaf = function () {
                for (let tries = 0; tries < FLOORS; tries++) {
                    let f = floorCursor % FLOORS; floorCursor++;
                    let pool = leavesByFloor[f]; if (pool.length === 0) continue;
                    let placed = placedByFloor[f], pickIdx = 0;
                    if (placed.length > 0) {
                        let best = -1;
                        for (let i = 0; i < pool.length; i++) {
                            let minD = Infinity;
                            for (let p of placed) { let d = Math.abs(pool[i].x - p.x) + Math.abs(pool[i].z - p.z); if (d < minD) minD = d; }
                            if (minD > best) { best = minD; pickIdx = i; }
                        }
                    }
                    let picked = pool.splice(pickIdx, 1)[0]; placed.push(picked); return picked;
                }
                return null;
            };

            cTypes.forEach(function (ctype) {
                let l = takeSpreadLeaf(); if (!l) return;
                const c = huntChestModel(ctype); c.position.set(l.x * TILE, l.f * TILE + 2, l.z * TILE); scene.add(c); chests.push(c);
            });

            if (conf.hasGoldShop && goldShopLoc.x !== -1) {
                const c = huntChestModel('gold'); c.position.set(goldShopLoc.x * TILE - 8, 2, goldShopLoc.z * TILE + 8); scene.add(c); chests.push(c);
            }

            // 简单图（地图 1）永远不出保险柜——作者的决定（10-05）。别的图按 huntSafeProb：基础概率 + 死亡累加（S4，见 js/01-core.js）。
            let safeProb = gState.tutorial ? 0 : huntSafeProb();
            if (safeProb > 0) {
                let prob = safeProb;
                let roll = seededRandom();
                let l = roll < prob ? takeSpreadLeaf() : null;
                if (l) {
                    const safeBox = huntChestModel('safe'); safeBox.position.set(l.x * TILE, l.f * TILE + 5, l.z * TILE); safeBox.userData.hidden = true; scene.add(safeBox); chests.push(safeBox);
                }
            }

        }

        // 反馈「游戏有点卡」：寻宝图每一格墙/地板/台阶都是单独一个 mesh + 单独一个材质，
        // 三层加起来一千四百多个，一帧平均四百次、最多一千一百次 draw call，低配机器直接掉帧。
        // 地图建好以后就不会再变，所以按贴图把它们合成几块大 mesh 来画。
        // 原来那些小 mesh 从场景里拿掉，但对象留着：walkableMeshes 往下打射线还用它们，
        // 各处清图的代码 scene.remove 它们也照样不出错。
        let huntMerged = [];
        function huntDropMerged() {
            huntMerged.forEach(function (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
            huntMerged = [];
        }
        function huntMergeStatic() {
            huntDropMerged();
            let set = new Set(walkableMeshes);
            maze.forEach(function (rows) { rows.forEach(function (row) { row.forEach(function (c) { if (c && c.mesh) set.add(c.mesh); }); }); });
            let byTex = new Map();
            set.forEach(function (m) {
                if (!m.parent) return;
                const visual = m.getObjectByName('hunt_table_surface') || m, mat = visual.material;
                if (!mat || (!mat.map && !mat.vertexColors)) return;
                m.updateMatrixWorld(true);
                let g = visual.geometry.clone();
                g.applyMatrix4(visual.matrixWorld);
                let k = mat.map;
                if (!byTex.has(k)) byTex.set(k, []);
                byTex.get(k).push(g);
                scene.remove(m);
            });
            byTex.forEach(function (geos, tex) {
                let nv = 0, ni = 0;
                geos.forEach(function (g) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
                let pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
                const detail = tex ? 'uv' : 'color', stride = tex ? 2 : 3;
                const surface = new Float32Array(nv * stride);
                let vo = 0, io = 0;
                geos.forEach(function (g) {
                    let n = g.attributes.position.count;
                    pos.set(g.attributes.position.array, vo * 3);
                    nor.set(g.attributes.normal.array, vo * 3);
                    surface.set(g.attributes[detail].array, vo * stride);
                    if (g.index) { let a = g.index.array; for (let i = 0; i < a.length; i++) idx[io++] = a[i] + vo; }
                    else { for (let i = 0; i < n; i++) idx[io++] = vo + i; }
                    vo += n; g.dispose();
                });
                let geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
                geo.setAttribute(detail, new THREE.BufferAttribute(surface, stride));
                geo.setIndex(new THREE.BufferAttribute(idx, 1));
                geo.computeBoundingSphere();
                let mm = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, vertexColors: !tex }));
                scene.add(mm); huntMerged.push(mm);
            });
        }

        // 猫盾追逃的 AI 强度：反应快慢、追捕视野、队友修机效率，三样跟着隐藏分走。
        // 你打得越好，追捕看得越远反应越快，AI 队友也修得越快。
        function nightSkillK() {
            let sk = (night && night.aiSkill !== undefined) ? night.aiSkill : aiSkillBase('night');
            return {
                react: 1.6 - sk * 1.0,     // 1.6 倍慢 -> 0.6 倍快
                sight: 0.7 + sk * 0.6,     // 视野 0.7 -> 1.3
                repair: 0.7 + sk * 0.6     // 队友修机 0.7 -> 1.3
            };
        }

        const NIGHT = {
            surv: 36, hunter: 41.4, crawl: 18, hunterSpdMul: 1.15,
            aiReact: 0.55, hunterSight: 260, hunterFov: Math.cos(Math.PI * 0.42), hunterMemory: 6, hunterSwitchT: 14,
            aiTurnRate: 4.2,
            aiFleeHold: 1.2,

            gamePerReal: 1 / 0.7,
            chairStage: 30,
            hitBoost: 1.5, hitBoostTime: 1,
            hitRecover: 2, whiffRecover: 1,
            atkRange: 16, spearRange: 80, spearSpeed: 72, spearCd: 20,
            machines: 7, needed: 5, doors: 2, chairs: 7,
            baseRateEarly: 0.5, baseRateLate: 0.75, rateBoostAt: 11 * 60,
            firstCalibDelay: 1,
            aiRepairFactor: 0.8,
            doorOpenTime: 20, escapeTime: 0,
            chairElim: 60, rescueTime: 1, pickupTime: 15, selfHealTime: 20, selfHealCap: 0.9, bleedOut: 180,
            struggleNeed: 30, struggleGap: 0.6,
            calibInterval: 10, calibSweep: 2.0, calibStun: 2.0, calibBuffAt: 240, calibMiss: -5,
            palletStun: 3, palletBreak: 2.5, palletVault: 1.1, palletHitRange: 4,
            palletBreakRange: 22,
            palletVaultLift: 11,
            limit: 15 * 60, winEscapes: 3
        };
        const NIGHT_MACHINES = NIGHT.machines, NIGHT_MACHINES_NEEDED = NIGHT.needed;

        function pickSpread(pool, placed) {
            if (pool.length === 0) return null;
            let pick = 0;
            if (placed.length > 0) {
                let best = -1;
                for (let i = 0; i < pool.length; i++) {
                    let minD = Infinity;
                    for (let p of placed) { let d = Math.abs(pool[i].x - p.x) + Math.abs(pool[i].z - p.z); if (d < minD) minD = d; }
                    if (minD > best) { best = minD; pick = i; }
                }
            }
            let cell = pool.splice(pick, 1)[0]; placed.push(cell); return cell;
        }

        // 猫盾追逃每局路线不一样：楼房、箱子堆这些骨架固定，机子、椅子、出口门的位置按这局的种子重新摆。
        // 摆完检查一遍：机子和椅子不能把地面切成两半，不行就换个种子重摆（所有人用同一个起点和同样的检查，摆出来一样）。
        function nightLayoutOk() {
            let blockers = {};
            (gState.machines || []).concat(gState.chairs || []).forEach(function (o) { blockers[o.x + ',' + o.z] = 1; });
            let comps = function (useBlock) {
                let seen = {}, n = 0;
                for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) {
                    let k = x + ',' + z;
                    if (seen[k] || !nightWalkable(x, z) || (useBlock && blockers[k])) continue;
                    n++; let q = [[x, z]]; seen[k] = 1;
                    while (q.length) {
                        let c = q.pop();
                        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
                            let nx = c[0] + d[0], nz = c[1] + d[1], nk = nx + ',' + nz;
                            if (seen[nk] || !nightWalkable(nx, nz) || (useBlock && blockers[nk])) return;
                            seen[nk] = 1; q.push([nx, nz]);
                        });
                    }
                }
                return n;
            };
            if (comps(true) !== comps(false)) return false;
            // 出口门口那格不能被机子、椅子堵住：门四周能走的格子里，至少一个是空的
            return (gState.doors || []).every(function (d) {
                return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (v) {
                    let x = d.x + v[0], z = d.z + v[1];
                    return nightWalkable(x, z) && !blockers[x + ',' + z];
                });
            });
        }
        function buildNightMap() {
            let s0 = gameSeed || 1;
            for (let t = 0; t < 8; t++) {
                buildNightMapOnce((s0 + 7919 * t) % 233280 || 1);
                if (nightLayoutOk()) break;
            }
        }
        function buildNightMapOnce(roundSeed) {
            mSize = NIGHT_SIZE;
            clearFootprints3D();
            huntDropMerged();
            clearMazeMeshes();
            if (night) {
                (night.survivors || []).forEach(function (a) { if (a.mesh) scene.remove(a.mesh); });
                if (night.hunter && night.hunter.mesh) scene.remove(night.hunter.mesh);
            }

            const wallTex = createProceduralTexture('wall', '#e5e5ea', '#cccccc');
            const floorTex = createProceduralTexture('floor', '#ffffff', '#e5e5ea');
            const tableTex = createProceduralTexture('table', '#7f8c8d', '#95a5a6');

            gameSeed = NIGHT_SKELETON_SEED;

            let grid = Array(mSize).fill().map(function () { return Array(mSize).fill(0); });
            for (let i = 0; i < mSize; i++) { grid[0][i] = 1; grid[mSize - 1][i] = 1; grid[i][0] = 1; grid[i][mSize - 1] = 1; }

            const BLD_H = DECK_H * 2;
            let deck = { cells: {}, stairs: {}, covered: {}, y: DECK_H };
            let roofed = {}, gates = [], blds = [], deckGate = null, deckSpare = null, bldHalves = [];
            let deckWin = null;

            let bldEdge = function (x, z) {
                return blds.some(function (b) {
                    let onRect = x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.h;
                    let inner = x > b.x && x < b.x + b.w - 1 && z > b.z && z < b.z + b.h - 1;
                    return onRect && !inner;
                });
            };
            let inMap = function (x, z) { return x >= 1 && x < mSize - 1 && z >= 1 && z < mSize - 1; };
            let areaClear = function (x0, z0, w, h) {
                for (let z = z0 - 1; z <= z0 + h; z++) for (let x = x0 - 1; x <= x0 + w; x++) {
                    if (!inMap(x, z)) return false;
                    if (grid[z][x] !== 0) return false;
                }
                return true;
            };
            for (let n = 0, tries = 0; n < 1 && tries < 1500; tries++) {
                let bw = 9 + Math.floor(seededRandom() * 3), bh = 8 + Math.floor(seededRandom() * 3);
                let bx = 2 + Math.floor(seededRandom() * (mSize - 4 - bw)), bz = 2 + Math.floor(seededRandom() * (mSize - 4 - bh));
                if (!areaClear(bx, bz, bw, bh)) continue;

                for (let z = bz; z < bz + bh; z++) for (let x = bx; x < bx + bw; x++) {
                    if (x === bx || x === bx + bw - 1 || z === bz || z === bz + bh - 1) grid[z][x] = 1;
                }

                let px0, hole, doors, pz1 = 0;
                if (bw >= bh) {

                    px0 = bx + 2 + Math.floor(seededRandom() * Math.max(1, bw - 4));
                    hole = bz + 1 + Math.floor(seededRandom() * (bh - 2));
                    for (let z = bz + 1; z < bz + bh - 1; z++) if (z !== hole) grid[z][px0] = 1;
                    gates.push({ x: px0, z: hole, axis: 'x', indoor: true });
                    deckGate = { x: px0, z: hole, axis: 'x' };

                    let leftX = bx + 1 + Math.floor(seededRandom() * Math.max(1, px0 - bx - 1));
                    let rightX = px0 + 1 + Math.floor(seededRandom() * Math.max(1, bx + bw - 2 - px0));
                    doors = [{ x: leftX, z: bz, axis: 'z' }, { x: rightX, z: bz + bh - 1, axis: 'z' }];
                } else {

                    let pz0 = bz + 2 + Math.floor(seededRandom() * Math.max(1, bh - 4)); pz1 = pz0;
                    hole = bx + 1 + Math.floor(seededRandom() * (bw - 2));
                    for (let x = bx + 1; x < bx + bw - 1; x++) if (x !== hole) grid[pz0][x] = 1;
                    gates.push({ x: hole, z: pz0, axis: 'z', indoor: true });
                    deckGate = { x: hole, z: pz0, axis: 'z' };
                    px0 = bx + Math.floor(bw / 2);
                    let topZ = bz + 1 + Math.floor(seededRandom() * Math.max(1, pz0 - bz - 1));
                    let botZ = pz0 + 1 + Math.floor(seededRandom() * Math.max(1, bz + bh - 2 - pz0));
                    doors = [{ x: bx, z: topZ, axis: 'x' }, { x: bx + bw - 1, z: botZ, axis: 'x' }];
                }

                doors.forEach(function (d) { grid[d.z][d.x] = 0; });

                for (let z = bz; z < bz + bh; z++) for (let x = bx; x < bx + bw; x++) {
                    deck.cells[x + ',' + z] = 1; roofed[x + ',' + z] = 1;
                }

                let flight = Math.max(1, Math.floor(STAIR_STEPS / 2));
                let rest = STAIR_STEPS - flight;

                let keepClear = {};
                gates.forEach(function (g) { keepClear[g.x + ',' + g.z] = 1; });

                doors.forEach(function (d) { keepClear[d.x + ',' + d.z] = 1; });
                let freeCell = function (cx, cz) {
                    return inMap(cx, cz) && grid[cz][cx] === 0 &&
                        deck.stairs[cx + ',' + cz] === undefined && !keepClear[cx + ',' + cz];
                };

                let stairsOk = function (list) {
                    if (!list || !list.length) return false;
                    let blocked = {};
                    list.forEach(function (c) { blocked[c.x + ',' + c.z] = 1; });
                    let inside = [];
                    for (let z2 = bz + 1; z2 <= bz + bh - 2; z2++) {
                        for (let x2 = bx + 1; x2 <= bx + bw - 2; x2++) {
                            if (grid[z2][x2] === 0 && !blocked[x2 + ',' + z2]) inside.push({ x: x2, z: z2 });
                        }
                    }
                    if (!inside.length) return false;
                    let seen = {}, q = [inside[0]];
                    seen[inside[0].x + ',' + inside[0].z] = 1;
                    let head = 0;
                    while (head < q.length) {
                        let c = q[head++];
                        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) {
                            let nx = c.x + v[0], nz = c.z + v[1], kk = nx + ',' + nz;
                            if (seen[kk]) return;
                            if (nx < bx + 1 || nx > bx + bw - 2 || nz < bz + 1 || nz > bz + bh - 2) return;
                            if (grid[nz][nx] !== 0 || blocked[kk]) return;
                            seen[kk] = 1; q.push({ x: nx, z: nz });
                        });
                    }
                    if (q.length !== inside.length) return false;

                    return doors.every(function (d) {
                        return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (v) {
                            return seen[(d.x + v[0]) + ',' + (d.z + v[1])];
                        });
                    });
                };
                let tryL = function (x0, z0, dx, dz, xFirst) {
                    let out = [];
                    let put = function (cx, cz, h) {
                        if (!freeCell(cx, cz)) return false;
                        if (out.some(function (o) { return o.x === cx && o.z === cz; })) return false;
                        out.push({ x: cx, z: cz, h: h });
                        return true;
                    };
                    for (let i2 = 0; i2 < flight; i2++) {
                        let ax = xFirst ? x0 + dx * i2 : x0;
                        let az = xFirst ? z0 : z0 + dz * i2;
                        if (!put(ax, az, STAIR_RISE * (i2 + 1))) return null;
                    }
                    let lx2 = xFirst ? x0 + dx * flight : x0;
                    let lz2 = xFirst ? z0 : z0 + dz * flight;
                    if (!put(lx2, lz2, STAIR_RISE * flight)) return null;
                    for (let i2 = 0; i2 < rest; i2++) {
                        let bx2 = xFirst ? lx2 : lx2 + dx * (i2 + 1);
                        let bz2 = xFirst ? lz2 + dz * (i2 + 1) : lz2;
                        if (!put(bx2, bz2, STAIR_RISE * (flight + i2 + 1))) return null;
                    }
                    return out;
                };
                let cells = null;
                let corners = [
                    [bx + 1, bz + 1, 1, 1], [bx + bw - 2, bz + 1, -1, 1],
                    [bx + 1, bz + bh - 2, 1, -1], [bx + bw - 2, bz + bh - 2, -1, -1]
                ];
                let pick = function (r) { if (r && stairsOk(r)) cells = r; };
                for (let ci = 0; ci < corners.length && !cells; ci++) {
                    let c = corners[ci];
                    pick(tryL(c[0], c[1], c[2], c[3], true));
                    if (!cells) pick(tryL(c[0], c[1], c[2], c[3], false));
                }

                for (let z2 = bz + 1; z2 <= bz + bh - 2 && !cells; z2++) {
                    for (let x2 = bx + 1; x2 <= bx + bw - 2 && !cells; x2++) {
                        for (let d1 = 0; d1 < 2 && !cells; d1++) {
                            for (let d2 = 0; d2 < 2 && !cells; d2++) {
                                let ddx = d1 ? -1 : 1, ddz = d2 ? -1 : 1;
                                pick(tryL(x2, z2, ddx, ddz, true));
                                if (!cells) pick(tryL(x2, z2, ddx, ddz, false));
                            }
                        }
                    }
                }
                if (!cells) {

                    let minN = Math.ceil(DECK_H / NIGHT_STEP_UP);
                    let runs = [];
                    [true, false].forEach(function (horiz) {
                        let o1 = horiz ? bz + 1 : bx + 1, e1 = horiz ? bz + bh - 2 : bx + bw - 2;
                        let o2 = horiz ? bx + 1 : bz + 1, e2 = horiz ? bx + bw - 2 : bz + bh - 2;
                        for (let a1 = o1; a1 <= e1; a1++) {
                            for (let st = o2; st <= e2; st++) {
                                [1, -1].forEach(function (dir) {
                                    let run = [], a2 = st;
                                    while (run.length < STAIR_STEPS) {
                                        let cx = horiz ? a2 : a1, cz = horiz ? a1 : a2;
                                        if (!freeCell(cx, cz)) break;
                                        run.push({ x: cx, z: cz }); a2 += dir;
                                    }
                                    if (run.length >= minN) runs.push(run);
                                });
                            }
                        }
                    });
                    runs.sort(function (a2, b2) { return b2.length - a2.length; });
                    for (let ri = 0; ri < runs.length && !cells; ri++) {
                        let n2 = runs[ri].length;
                        let line = runs[ri].map(function (c, i2) {
                            return { x: c.x, z: c.z, h: DECK_H * (i2 + 1) / n2 };
                        });
                        if (stairsOk(line)) cells = line;
                    }
                }
                if (cells) {
                    cells.forEach(function (c) {
                        deck.stairs[c.x + ',' + c.z] = c.h;

                    });
                }

                {
                    let hA = [], hB = [];
                    for (let z2 = bz + 1; z2 <= bz + bh - 2; z2++) {
                        for (let x2 = bx + 1; x2 <= bx + bw - 2; x2++) {
                            if (grid[z2][x2] !== 0) continue;
                            if (deck.stairs[x2 + ',' + z2] !== undefined) continue;
                            let firstHalf = (bw >= bh) ? (x2 < px0) : (z2 < pz1);
                            (firstHalf ? hA : hB).push({ x: x2, z: z2 });
                        }
                    }
                    if (hA.length) bldHalves.push(hA);
                    if (hB.length) bldHalves.push(hB);
                }
                blds.push({ x: bx, z: bz, w: bw, h: bh });
                n++;
            }

            if (deckGate) {
                let along = (deckGate.axis === 'x') ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
                for (let vi = 0; vi < along.length && !deckSpare; vi++) {
                    let nx = deckGate.x + along[vi][0], nz = deckGate.z + along[vi][1];

                    let ok2 = blds.some(function (b) {
                        return nx > b.x && nx < b.x + b.w - 1 && nz > b.z && nz < b.z + b.h - 1;
                    });
                    if (ok2) deckSpare = { x: nx, z: nz };
                }
            }

            let reachAll = function () {
                let start = null, total = 0;
                for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) {
                    if (grid[z][x] === 0) { total++; if (!start) start = { x: x, z: z }; }
                }
                if (!start) return false;
                let seen = {}, q = [start], n = 0; seen[start.x + ',' + start.z] = 1;
                while (q.length) {
                    let c = q.pop(); n++;
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) {
                        let nx = c.x + v[0], nz = c.z + v[1], k = nx + ',' + nz;
                        if (!inMap(nx, nz) || grid[nz][nx] !== 0 || seen[k]) return;
                        seen[k] = 1; q.push({ x: nx, z: nz });
                    });
                }
                return n === total;
            };

            let groupLens = [3, 5, 5];
            let variantLen = groupLens[gState.nightVariant || 0];
            let crateGroups = [];

            let groupTarget = Math.round(10 * (mSize * mSize) / (21 * 21));
            for (let tries = 0; tries < 4000 && crateGroups.length < groupTarget; tries++) {
                let axis = seededRandom() < 0.5 ? 'x' : 'z';
                let x0 = 2 + Math.floor(seededRandom() * (mSize - 4));
                let z0 = 2 + Math.floor(seededRandom() * (mSize - 4));

                if ((gState.nightVariant || 0) === 2) { if (axis === 'x') x0 += 1; else z0 += 1; }
                let cells = [], ok = true;
                for (let i = 0; i < variantLen && ok; i++) {
                    let cx = axis === 'x' ? x0 + i : x0, cz = axis === 'z' ? z0 + i : z0;
                    if (!inMap(cx, cz) || grid[cz][cx] !== 0) { ok = false; break; }
                    if (deck.cells[cx + ',' + cz] || deck.stairs[cx + ',' + cz] !== undefined) { ok = false; break; }

                    cells.push({ x: cx, z: cz, slot: (i % 2 === 1) });
                }
                if (!ok) continue;

                let vaultAxis = axis === 'x' ? 'z' : 'x';
                let pOk = cells.every(function (c) {
                    if (!c.slot) return true;

                    let n1 = vaultAxis === 'z' ? { x: c.x, z: c.z - 1 } : { x: c.x - 1, z: c.z };
                    let n2 = vaultAxis === 'z' ? { x: c.x, z: c.z + 1 } : { x: c.x + 1, z: c.z };
                    return inMap(n1.x, n1.z) && grid[n1.z][n1.x] === 0 && inMap(n2.x, n2.z) && grid[n2.z][n2.x] === 0;
                });
                if (!pOk) continue;

                let pad = 2;
                let clash = crateGroups.some(function (g) {
                    return g.cells.some(function (a) { return cells.some(function (b) { return Math.abs(a.x - b.x) <= pad && Math.abs(a.z - b.z) <= pad; }); });
                }) || gates.some(function (g) { return cells.some(function (c) { return Math.abs(g.x - c.x) + Math.abs(g.z - c.z) < 3; }); });
                if (clash) continue;

                cells.forEach(function (c) { grid[c.z][c.x] = 2; });
                crateGroups.push({ cells: cells, vaultAxis: vaultAxis });
            }

            while (crateGroups.length > 0 && !reachAll()) {
                let g = crateGroups.pop();
                g.cells.forEach(function (c) { grid[c.z][c.x] = 0; });
            }

            let slotCellKeys = {};
            crateGroups.forEach(function (g) {
                g.cells.forEach(function (c) {
                    if (!c.slot) return;
                    slotCellKeys[c.x + ',' + c.z] = 1;
                    grid[c.z][c.x] = 0;
                    gates.push({ x: c.x, z: c.z, axis: g.vaultAxis });
                });
            });

            gates = gates.filter(function (g) {
                let was = grid[g.z][g.x];
                grid[g.z][g.x] = 1;
                let ok = reachAll();
                grid[g.z][g.x] = was;
                return ok;
            });
            gState.nightDeck = deck;

            maze[0] = Array(mSize).fill().map(function () { return Array(mSize).fill(null); });
            for (let z = 0; z < mSize; z++) for (let x = 0; x < mSize; x++) {
                let px = x * TILE, pz = z * TILE, k = x + ',' + z;
                let outer = (x === 0 || x === mSize - 1 || z === 0 || z === mSize - 1);
                if (grid[z][x] === 1) {

                    let wh = outer ? 24 : BLD_H;
                    let m = new THREE.Mesh(new THREE.BoxGeometry(TILE, wh, TILE), new THREE.MeshLambertMaterial({ map: wallTex }));
                    m.position.set(px, wh / 2, pz); scene.add(m); maze[0][z][x] = { type: 1, mesh: m };
                } else if (grid[z][x] === 2) {

                    let c = new THREE.Mesh(new THREE.BoxGeometry(CRATE_SIDE, CRATE_H, CRATE_SIDE),
                        new THREE.MeshLambertMaterial({ color: 0xc99a5b }));
                    c.position.set(px, CRATE_H / 2, pz); scene.add(c);
                    let f0 = new THREE.Mesh(new THREE.PlaneGeometry(TILE, TILE), new THREE.MeshLambertMaterial({ map: floorTex, side: THREE.DoubleSide }));
                    f0.rotation.x = -Math.PI / 2; f0.position.set(px, 0, pz); scene.add(f0);
                    maze[0][z][x] = { type: 1, crate: true, mesh: c, roof: f0 };
                } else {
                    let f = new THREE.Mesh(new THREE.PlaneGeometry(TILE, TILE), new THREE.MeshLambertMaterial({ map: floorTex, side: THREE.DoubleSide }));
                    f.rotation.x = -Math.PI / 2; f.position.set(px, 0, pz);
                    scene.add(f);
                    maze[0][z][x] = { type: 0, mesh: f }; walkableMeshes.push(f);
                }
                if (deck.stairs[k] !== undefined) {
                    let sh = deck.stairs[k];
                    let st = new THREE.Mesh(new THREE.BoxGeometry(TILE, sh, TILE), new THREE.MeshLambertMaterial({ map: wallTex }));
                    st.position.set(px, sh / 2, pz); scene.add(st); maze[0][z][x].roof2 = st;

                    let rails = new THREE.Group();
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) {
                        let nx2 = x + v[0], nz2 = z + v[1];
                        if (deck.stairs[nx2 + ',' + nz2] !== undefined) return;
                        let nh = (deck.cells[nx2 + ',' + nz2] && grid[nz2] && grid[nz2][nx2] === 1) ? sh : 0;
                        if (Math.abs(sh - nh) <= NIGHT_STEP_UP) return;
                        let bar = new THREE.Mesh(
                            new THREE.BoxGeometry(v[0] ? 1.2 : TILE, 6, v[1] ? 1.2 : TILE),
                            new THREE.MeshLambertMaterial({ color: 0xbfae9b }));
                        bar.position.set(v[0] * (TILE / 2 - 0.6), sh + 3, v[1] * (TILE / 2 - 0.6));
                        rails.add(bar);
                    });
                    if (rails.children.length) {
                        rails.position.set(px, 0, pz); scene.add(rails);
                        maze[0][z][x].roof5 = rails;
                    }

                    if (deck.covered[k]) {
                        let dk2 = new THREE.Mesh(new THREE.BoxGeometry(TILE, 2.5, TILE), new THREE.MeshLambertMaterial({ map: floorTex }));
                        dk2.position.set(px, DECK_H - 1.25, pz); scene.add(dk2); maze[0][z][x].roof4 = dk2;
                    }
                } else if (deck.cells[k] && grid[z][x] !== 1) {
                    let dk = new THREE.Mesh(new THREE.BoxGeometry(TILE, 2.5, TILE), new THREE.MeshLambertMaterial({ map: floorTex }));
                    dk.position.set(px, DECK_H - 1.25, pz); scene.add(dk); maze[0][z][x].roof2 = dk;
                }
                if (roofed[k]) {
                    let r = new THREE.Mesh(new THREE.PlaneGeometry(TILE, TILE),
                        new THREE.MeshLambertMaterial({ color: 0xb9b2c4, side: THREE.DoubleSide }));
                    r.rotation.x = Math.PI / 2; r.position.set(px, BLD_H, pz);
                    scene.add(r); maze[0][z][x].roof3 = r;
                }
            }

            for (let fl = 1; fl < FLOORS; fl++) {
                maze[fl] = [];
                for (let z = 0; z < mSize; z++) {
                    let row = [];
                    for (let x = 0; x < mSize; x++) {
                        let g0 = maze[0][z][x];

                        let spare = (fl === 1) && deckSpare && deckSpare.x === x && deckSpare.z === z;
                        row.push((fl === 1 && !spare && (g0 && g0.type === 1 && !g0.crate)) ? { type: 1 } : { type: 0 });
                    }
                    maze[fl].push(row);
                }
            }

            gameSeed = roundSeed;   // 骨架用固定种子，下面摆机子、椅子、门用这局的种子
            let open = [];
            for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) {
                if (grid[z][x] !== 0) continue;
                if (slotCellKeys[x + ',' + z]) continue;
                open.push({ x: x, z: z });
            }
            for (let i = open.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let t = open[i]; open[i] = open[j]; open[j] = t; }

            let occupied = gates.filter(function (g) { return g.indoor; }).map(function (g) { return { x: g.x, z: g.z }; })
                .concat(crateGroups.map(function (g) { return { x: g.cells[2].x, z: g.cells[2].z }; }));
            open = open.filter(function (c) {
                if (gates.some(function (g) { return g.x === c.x && g.z === c.z; })) return false;
                return deck.stairs[c.x + ',' + c.z] === undefined;
            });

            let corner = Math.max(3, Math.floor(mSize * 0.18));
            let palletCells = crateGroups.map(function (g) { return g.cells[1]; }).filter(Boolean);
            let nearPallet = function (c) {
                return palletCells.some(function (q) { return Math.abs(q.x - c.x) + Math.abs(q.z - c.z) <= 4; });
            };
            let notCorner = function (c) {
                let ex = Math.min(c.x - 1, mSize - 2 - c.x), ez = Math.min(c.z - 1, mSize - 2 - c.z);
                return !(ex < corner && ez < corner);
            };
            let mPool = open.filter(function (c) { return notCorner(c) && nearPallet(c); });
            if (mPool.length < NIGHT.machines) mPool = open.filter(notCorner);
            if (mPool.length < NIGHT.machines) mPool = open.slice();

            let takeCell = function (cell) {
                open = open.filter(function (c) { return !(c.x === cell.x && c.z === cell.z); });
                mPool = mPool.filter(function (c) { return !(c.x === cell.x && c.z === cell.z); });
            };
            let addMachine = function (cell) {
                takeCell(cell);
                let mm = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 10), new THREE.MeshLambertMaterial({ map: tableTex }));
                mm.position.set(cell.x * TILE, 6, cell.z * TILE); scene.add(mm);
                gState.machines.push({ x: cell.x, z: cell.z, progress: 0, done: false, mesh: mm });
            };

            let placedIn = 0;
            bldHalves.forEach(function (half) {
                let pool = half.filter(function (c) {
                    return open.some(function (o) { return o.x === c.x && o.z === c.z; });
                });
                if (!pool.length) return;
                let cell = pickSpread(pool, occupied); if (!cell) return;
                addMachine(cell); placedIn++;
            });
            for (let n = placedIn; n < NIGHT.machines; n++) {
                let cell = pickSpread(mPool, occupied); if (!cell) break;
                addMachine(cell);
            }

            let chairPlaced = 0;
            if (bldHalves.length) {
                let pool = bldHalves[0].filter(function (c) {
                    return open.some(function (o) { return o.x === c.x && o.z === c.z; });
                });
                if (pool.length) {
                    let cell = pickSpread(pool, occupied);
                    if (cell) {
                        open = open.filter(function (c) { return !(c.x === cell.x && c.z === cell.z); });
                        let cm0 = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 9), new THREE.MeshLambertMaterial({ color: 0xd32f2f }));
                        cm0.position.set(cell.x * TILE, 11, cell.z * TILE); scene.add(cm0);
                        gState.chairs.push({ x: cell.x, z: cell.z, used: false, occupant: null, mesh: cm0 });
                        chairPlaced = 1;
                    }
                }
            }
            for (let n = chairPlaced; n < NIGHT.chairs; n++) {
                let cell = pickSpread(open, occupied); if (!cell) break;

                let cm = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 9), new THREE.MeshLambertMaterial({ color: 0xd32f2f }));
                cm.position.set(cell.x * TILE, 11, cell.z * TILE); scene.add(cm);
                gState.chairs.push({ x: cell.x, z: cell.z, used: false, occupant: null, mesh: cm });
            }

            let doorCands = [];
            for (let i = 2; i < mSize - 2; i++) {
                if (grid[1][i] === 0) doorCands.push({ x: i, z: 0 });
                if (grid[mSize - 2][i] === 0) doorCands.push({ x: i, z: mSize - 1 });
                if (grid[i][1] === 0) doorCands.push({ x: 0, z: i });
                if (grid[i][mSize - 2] === 0) doorCands.push({ x: mSize - 1, z: i });
            }
            for (let i = doorCands.length - 1; i > 0; i--) { let j = Math.floor(seededRandom() * (i + 1)); let t = doorCands[i]; doorCands[i] = doorCands[j]; doorCands[j] = t; }
            let doorPlaced = [];
            for (let n = 0; n < NIGHT.doors; n++) {
                let d = pickSpread(doorCands, doorPlaced); if (!d) break;

                let cell = maze[0][d.z][d.x];
                if (cell && cell.mesh) { scene.remove(cell.mesh); cell.mesh = null; }
                let dm = new THREE.Mesh(new THREE.BoxGeometry(TILE - 3, 21, TILE - 3),
                    new THREE.MeshLambertMaterial({ color: 0xc2185b }));
                dm.position.set(d.x * TILE, 10.5, d.z * TILE); scene.add(dm);

                let lintel = new THREE.Mesh(new THREE.BoxGeometry(TILE - 1, 3, TILE - 1),
                    new THREE.MeshLambertMaterial({ color: 0xff80ab, emissive: 0x4a0025 }));
                lintel.position.set(d.x * TILE, 22.5, d.z * TILE); scene.add(lintel);
                gState.doors.push({ x: d.x, z: d.z, openProgress: 0, open: false, mesh: dm, lintel: lintel });
            }

            let cellFree = function (x, z) {
                return x >= 1 && x < mSize - 1 && z >= 1 && z < mSize - 1 && grid[z][x] === 0;
            };

            let detourCost = function (c) {
                let sideA, sideB;
                if (c.axis === 'x') { sideA = { x: c.x - 1, z: c.z }; sideB = { x: c.x + 1, z: c.z }; }
                else { sideA = { x: c.x, z: c.z - 1 }; sideB = { x: c.x, z: c.z + 1 }; }
                if (!cellFree(sideA.x, sideA.z) || !cellFree(sideB.x, sideB.z)) return Infinity;
                let seen = {}, q = [{ x: sideA.x, z: sideA.z, d: 0 }];
                seen[sideA.x + ',' + sideA.z] = 1;
                seen[c.x + ',' + c.z] = 1;
                let head = 0;
                while (head < q.length) {
                    let cur = q[head++];
                    if (cur.x === sideB.x && cur.z === sideB.z) return cur.d;
                    if (cur.d > PALLET_DETOUR_CELLS) break;
                    let nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                    for (let v of nb) {
                        let nx = cur.x + v[0], nz = cur.z + v[1], k = nx + ',' + nz;
                        if (seen[k] || !cellFree(nx, nz)) continue;
                        seen[k] = 1; q.push({ x: nx, z: nz, d: cur.d + 1 });
                    }
                }
                return Infinity;
            };
            let hardCount = 0;
            gates.forEach(function (c) {
                let cost = detourCost(c);
                if (cost > PALLET_DETOUR_CELLS) {

                    if (hardCount >= PALLET_HARD_MAX) return;
                    hardCount++;
                }
                let pm = nightMakePallet(c.axis, !!c.indoor);
                pm.position.set(c.x * TILE, 0, c.z * TILE); scene.add(pm);
                gState.pallets.push({
                    x: c.x, z: c.z, axis: c.axis, state: 'up', mesh: pm,
                    gy: 0, indoor: !!c.indoor, hard: cost > PALLET_DETOUR_CELLS
                });
            });

            (function () {
                if (!blds.length) return;
                let b = blds[0];
                let stairPts = Object.keys(deck.stairs).map(function (kk) {
                    let q = kk.split(','); return { x: +q[0], z: +q[1] };
                });
                let best = null, bestD = -1;
                let edges = [];
                for (let x2 = b.x + 1; x2 <= b.x + b.w - 2; x2++) {
                    edges.push({ x: x2, z: b.z, ox: 0, oz: -1 });
                    edges.push({ x: x2, z: b.z + b.h - 1, ox: 0, oz: 1 });
                }
                for (let z2 = b.z + 1; z2 <= b.z + b.h - 2; z2++) {
                    edges.push({ x: b.x, z: z2, ox: -1, oz: 0 });
                    edges.push({ x: b.x + b.w - 1, z: z2, ox: 1, oz: 0 });
                }
                edges.forEach(function (e) {

                    if (gState.doors.some(function (o) { return o.x === e.x && o.z === e.z; })) return;
                    let ox = e.x + e.ox, oz = e.z + e.oz;
                    if (!inMap(ox, oz) || grid[oz][ox] !== 0) return;
                    let ix = e.x - e.ox, iz = e.z - e.oz;
                    if (!inMap(ix, iz) || grid[iz][ix] !== 0) return;
                    let d = stairPts.reduce(function (mn, sp) {
                        return Math.min(mn, Math.abs(sp.x - e.x) + Math.abs(sp.z - e.z));
                    }, 999);
                    if (d > bestD) { bestD = d; best = e; }
                });
                if (!best) return;
                deckWin = { x: best.x, z: best.z };
                let axis = best.ox ? 'x' : 'z';
                let pm3 = nightMakePallet(axis, true);
                pm3.position.set(best.x * TILE, DECK_H, best.z * TILE); scene.add(pm3);
                gState.pallets.push({
                    x: best.x, z: best.z, axis: axis, state: 'up',
                    mesh: pm3, gy: DECK_H, indoor: true, hard: false
                });

                let fr = new THREE.Mesh(new THREE.BoxGeometry(TILE - 1, 3, TILE - 1),
                    new THREE.MeshLambertMaterial({ color: 0xff80ab, emissive: 0x4a0025 }));
                fr.position.set(best.x * TILE, DECK_H + 8, best.z * TILE); scene.add(fr);
                maze[0][best.z][best.x].roof6 = fr;
            })();

            if (deckGate) {
                let pm2 = nightMakePallet(deckGate.axis, true);
                pm2.position.set(deckGate.x * TILE, DECK_H, deckGate.z * TILE); scene.add(pm2);
                gState.pallets.push({
                    x: deckGate.x, z: deckGate.z, axis: deckGate.axis, state: 'up',
                    mesh: pm2, gy: DECK_H, indoor: true, hard: false
                });
            }

            (function () {
                let up = [];
                blds.forEach(function (b) {
                    for (let z2 = b.z + 1; z2 <= b.z + b.h - 2; z2++) {
                        for (let x2 = b.x + 1; x2 <= b.x + b.w - 2; x2++) {
                            let kk = x2 + ',' + z2;
                            if (deck.stairs[kk] !== undefined) continue;
                            if (grid[z2][x2] === 1) continue;
                            if (deckGate && deckGate.x === x2 && deckGate.z === z2) continue;
                            up.push({ x: x2, z: z2 });
                        }
                    }
                });
                let placed = [];
                for (let n = 0; n < 2; n++) {
                    let c = pickSpread(up, placed); if (!c) break;
                    let mm = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 10), new THREE.MeshLambertMaterial({ map: tableTex }));
                    mm.position.set(c.x * TILE, DECK_H + 6, c.z * TILE); scene.add(mm);
                    gState.machines.push({ x: c.x, z: c.z, gy: DECK_H, progress: 0, done: false, mesh: mm });
                }
                for (let n = 0; n < 2; n++) {
                    let c = pickSpread(up, placed); if (!c) break;
                    let cm = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 9), new THREE.MeshLambertMaterial({ color: 0xd32f2f }));
                    cm.position.set(c.x * TILE, DECK_H + 11, c.z * TILE); scene.add(cm);
                    gState.chairs.push({ x: c.x, z: c.z, gy: DECK_H, used: false, occupant: null, mesh: cm });
                }
            })();

            gState.nightBlds = blds;
            gState.nightBldH = BLD_H;
            if (typeof nightInstallPropVisuals === 'function') nightInstallPropVisuals();

            gameSeed = Math.floor(Math.random() * 1000000) || 1;
            camera.position.set(TILE, 9, TILE); camera.rotation.set(0, 0, 0);
        }

        const EGG_RESET_VER = 2;
        const EGG_PAIRS = { cat: 'hunter', dog: 'hgou', meow: 'hmeow', mi: 'hmi', c1: 'hgou', c2: 'hmi', c3: 'hmeow' };
        const GOLD_EGG_NAMES = ['黄金书', '金苹果', '黄金圣杯', '黄金小鱼干', '黄金猫盾', '至臻猫盾', '外星信号接收器']
            .concat(HUNT_GEMS.map(function (g) { return g.n; }));   // 六颗宝石也算金色物品
        // 传说宝物：整个游戏里只有这三件，价值都在金色天花板（红心权杖 100 万）之上
        const RED_EGG_NAMES = ['皇冠', '皇家马车', '保护钻石'];

        const EGGS = (function () {
            let list = {};

            Object.keys(EGG_PAIRS).forEach(function (s) {
                let h = EGG_PAIRS[s];
                list['pair_' + s] = {
                    name: '同类相和 · ' + NIGHT_CHARS[s].name + ' × ' + NIGHT_CHARS[h].name,
                    kind: '成就', hidden: true,
                    text: '两个同类的影子在黑暗里对视了三秒。谁也没有先动手。'
                };
            });
            list['blaze_flawless'] = {
                name: '一次都没倒下', kind: '成就', hidden: true,
                text: '猫盾竞技打完一整场，你的名字一次都没出现在击杀播报里。'
            };
            list['chair_alone'] = {
                name: '无人来救', kind: '成就', hidden: true,
                text: '椅子很高。你数着秒，听见远处矿机的声音一直没停。'
            };
            list['chat_67'] = {
                name: '67', kind: '彩蛋', hidden: true,
                text: '你在公共聊天里打出了「67」。没人知道为什么，但猫盾币到账了。'
            };

            GOLD_EGG_NAMES.forEach(function (n) {
                list['gold_' + n] = {
                    name: '藏品记录 · ' + n, kind: '藏品',
                    how: '在猫盾寻宝里拿到「' + n + '」',
                    text: '「' + n + '」被登记入册。柜台后面的人看了它很久，才盖下印章。'
                };
            });
            RED_EGG_NAMES.forEach(function (n) {
                list['red_' + n] = {
                    name: '传说宝物 · ' + n, kind: '藏品',
                    how: '在猫盾寻宝里拿到传说宝物「' + n + '」',
                    text: '「' + n + '」不该出现在这种地方。册子上没有它的编号，只能新起一页。'
                };
            });
            return list;
        })();

        function loadEggs() {
            try { gState.eggs = JSON.parse(localStorage.getItem('TH_eggs') || '{}') || {}; }
            catch (e) { gState.eggs = {}; }

            let ver = 0;
            try { ver = +(localStorage.getItem('TH_eggs_ver') || 0); } catch (e) { }
            if (ver !== EGG_RESET_VER) {
                gState.eggs = {};
                try { localStorage.setItem('TH_eggs_ver', String(EGG_RESET_VER)); } catch (e) { }
                saveEggs();
            }
        }
        function saveEggs() { try { localStorage.setItem('TH_eggs', JSON.stringify(gState.eggs || {})); } catch (e) { } }

        let nightEggQueue = [];
        function unlockEgg(id) {
            if (!EGGS[id]) return;
            if (!gState.eggs) loadEggs();
            if (gState.eggs[id]) return;
            gState.eggs[id] = Date.now(); saveEggs();
            if (nightEggQueue.indexOf(id) === -1) nightEggQueue.push(id);
        }

        function nightFlushEggs(after) {
            if (nightEggQueue.length === 0) { if (after) after(); return; }
            let ids = nightEggQueue.slice(); nightEggQueue = [];
            let body = ids.map(function (id) {
                let e = EGGS[id];
                let how = e.how || (e.kind === '成就' ? '隐藏成就' : '');
                return '<div style="margin:8px 0;"><b>' + e.name + '</b>' +
                    (how ? '<br><span style="color:#666; font-size:13px;">' + how + '</span>' : '') + '</div>';
            }).join('');
            showSysModal('本局解锁 ' + ids.length + ' 个彩蛋', body,
                [{ label: '收下', color: '#9b59b6', onClick: function () { if (after) after(); } }]);
        }

        function eggCount() { if (!gState.eggs) loadEggs(); return Object.keys(gState.eggs).length; }

        function nightTreasureEgg(name) {
            if (GOLD_EGG_NAMES.indexOf(name) !== -1) unlockEgg('gold_' + name);
            if (RED_EGG_NAMES.indexOf(name) !== -1) unlockEgg('red_' + name);
        }

        let NIGHT_FRIENDLY_DISABLED_FOR_TESTING = false;

        function nightIsFriendly() {
            if (NIGHT_FRIENDLY_DISABLED_FOR_TESTING) { gState.nightFriendlyStreak = 0; return false; }

            let h = gState.nightHistory || [];
            let wins = h.filter(function (w) { return w; }).length;
            let rate = h.length > 0 ? wins / h.length : 1;
            let streak = 0;
            for (let i = h.length - 1; i >= 0 && !h[i]; i--) streak++;

            let want = false;
            if (h.length >= 3 && rate < 0.3) want = true;
            else if (streak >= 5) want = true;
            else want = Math.random() < 0.04;

            let streakSoFar = gState.nightFriendlyStreak || 0;
            if (want && streakSoFar >= 2) want = false;

            gState.nightFriendlyStreak = want ? streakSoFar + 1 : 0;
            saveProgress();
            return want;
        }

        function nightRecordResult(won) {
            if (!gState.nightHistory) gState.nightHistory = [];
            gState.nightHistory.push(!!won);
            if (gState.nightHistory.length > 30) gState.nightHistory.shift();
            saveProgress();
        }

        // 更新公告规则（CLAUDE.md）：每次发版只写一条，最多 5 句，每句一行、口语、越短越好；同一次发版的多项改动合并进这一条；
        // 只留最新 3 条，旧的删掉。新条目往数组最前面加（下标 0 永远是最新的）。
        (function () { let v = document.getElementById('lobby-version'); if (v) v.innerText = '版本 ' + GAME_VERSION; })();
        const CHANGELOG = [
            {
                id: '2026.11.5-298', date: '12 月 26 日', title: '最近更新', items: [
                    '大厅广场里有睡觉的猫，走近站一会儿，点摸摸或按 Enter',
                    '同一只猫连摸十下有成就',
                    '猫盾追逃的停电、猫罐头雨、多来一只追捕者，影响调大了'
                ]
            },
            {
                id: '2026.11.5-297', date: '12 月 25 日', title: '最近更新', items: [
                    '猫盾追逃每局的机子、椅子、出口门都换位置，路线不一样了',
                    '猫盾追逃偶尔会停电、多来一只追捕者、下猫罐头雨',
                    '猫盾竞技有段位了，赢一场加一颗星，五颗星升段，升段送称号',
                    '拍卖行的 67 摆件正好值 676767',
                    '对战里的猫换成了猫盾，戴着你的脸和配饰'
                ]
            },
            {
                id: '2026.11.5-276', date: '12 月 24 日', title: '最近更新', items: [
                    '大厅多了对战，8 只猫在台子上互相打飞',
                    '第一次进来先练一小会，再正式开打',
                    '竞速联机时，别的玩家放的技能你也看得到了',
                    '猫猫卡牌的敌人和血条合进一张画面，猫猫地牢的方向键放进地图里'
                ]
            }
        ];
        function changelogHasUnseen() {
            try { return localStorage.getItem('TH_changelog_seen') !== CHANGELOG[0].id; } catch (e) { return false; }
        }
        function changelogBadgeSync() {
            let b = document.getElementById('changelog-badge');
            if (b) b.style.display = changelogHasUnseen() ? 'inline-block' : 'none';
            if (typeof achBadgeSync === 'function') achBadgeSync();
        }
        function openChangelog() {
            let html = '<div style="max-height:320px; overflow-y:auto; text-align:left;">';
            CHANGELOG.forEach(function (e) {
                html += '<div style="padding:8px 10px; margin-bottom:8px; border-radius:5px; background:#eef6ff;">' +
                    '<div style="font-size:11px; color:#999;">' + e.date + '</div>' +
                    '<div style="font-weight:bold; color:#2c5d8f; margin:2px 0 5px;">' + e.title + '</div>' +
                    '<ul style="margin:0; padding-left:18px; font-size:12px; color:#555; line-height:1.7;">' +
                    e.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
                    '</div>';
            });
            html += '</div>';
            try { localStorage.setItem('TH_changelog_seen', CHANGELOG[0].id); } catch (e) { }
            changelogBadgeSync();
            showSysModal('更新公告', html, [{ label: '关闭', color: '#666' }]);
        }

        // 每日签到：7 天一循环，连续签到奖励递增；断签（隔了不止一天没签）从第 1 天重来。
        // 用本地时区的"第几天"整数判断是不是新的一天，比存时间戳再算时差简单也不怕跨天误判。
        const CHECKIN_REWARDS = [5, 8, 10, 12, 15, 20, 30];
        function localDayNum() {
            let d = new Date();
            return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
        }
        function checkinAvailable() {
            return gState.checkinLastDay !== localDayNum();
        }
        function checkinBadgeSync() {
            let b = document.getElementById('checkin-badge');
            if (b) b.style.display = checkinAvailable() ? 'inline-block' : 'none';
        }
        function openCheckin() {
            let today = localDayNum();
            if (gState.checkinLastDay === today) {
                let next = CHECKIN_REWARDS[gState.checkinStreak % 7];
                showSysModal('每日签到', '今天已经签到过啦，当前连续签到 <b>' + gState.checkinStreak + '</b> 天。<br>明天签到 +' + next + ' 猫盾币。', [{ label: '知道了' }]);
                return;
            }
            let hadPrev = gState.checkinLastDay !== -1;
            let continuing = gState.checkinLastDay === today - 1;
            let broke = hadPrev && !continuing && gState.checkinStreak > 1;
            let streak = continuing ? (gState.checkinStreak + 1) : 1;
            let reward = CHECKIN_REWARDS[(streak - 1) % 7];
            gState.checkinStreak = streak; gState.checkinLastDay = today;
            coinsAdd('checkin', reward);
            checkinBadgeSync();
            let nextReward = CHECKIN_REWARDS[streak % 7];
            showSysModal('每日签到', (broke ? '断签啦，从第 1 天重新开始～<br>' : '') +
                '签到成功！连续签到 <b>' + streak + '</b> 天，获得 <b>' + reward + '</b> 猫盾币，当前共 ' + coinsShow() + ' 个。<br>' +
                '明天继续签到 +' + nextReward + ' 猫盾币。', [{ label: '太好了' }]);
        }

        // 模式的中文名（大厅里"推荐给房主"用）
        const MODE_NAME_LIST = [
            ['hunt', '猫盾寻宝'], ['night', '猫盾追逃'], ['blaze', '猫盾竞技'], ['race', '竞速'],
            ['jail', '监狱救援'], ['dodge', '躲避球'], ['escape', '密室'], ['park', '猫盾乐园'],
            ['cake', '松饼大作战'], ['sumo', '推推乐'], ['tower', '爬塔']
        ];

        function openEggBook() {
            if (!gState.eggs) loadEggs();
            let total = Object.keys(EGGS).length, got = eggCount();
            let html = '<div style="font-size:13px; color:#666; margin-bottom:10px;">已解锁 ' + got + ' / ' + total + '</div>';
            html += '<div style="max-height:320px; overflow-y:auto; text-align:left;">';
            Object.keys(EGGS).forEach(function (id) {
                let e = EGGS[id], has = !!gState.eggs[id];

                let hint = has ? '' : (e.hidden ? '<div style="font-size:11px; color:#bbb; margin-top:3px;">？？？成就</div>'
                    : '<div style="font-size:11px; color:#888; margin-top:3px;">' + e.how + '</div>');
                html += '<div style="padding:8px 10px; margin-bottom:6px; border-radius:5px; background:' + (has ? '#f3e9fb' : '#f0f0f0') + ';">' +
                    '<div style="font-weight:bold; color:' + (has ? '#7b3fa0' : '#aaa') + ';">' + (has ? e.name : '？？？') +
                    '<span style="font-size:11px; font-weight:normal; color:#999;">　' + (e.kind || '') + '</span></div>' +
                    hint +
                    (has ? '<div style="font-size:12px; color:#555; margin-top:5px;">' + e.text + '</div>' : '') +
                    '</div>';
            });
            html += '</div>';
            showSysModal('彩蛋图鉴', html, [{ label: '关闭', color: '#666' }]);
        }

        // 测试用：只有你自己的技能没有冷却（AI 照常吃冷却，不然对面无限放技能没法打）。
        let BLAZE_TEST_NO_CD = false;
        // 测试用：按 Q 直接跳过这一局，判给目前赢得少的那一方。
        let BLAZE_TEST_SKIP_KEY = false;
        // 测试用：选卡不计时，想看多久看多久。
        let BLAZE_TEST_NO_PERK_TIMER = false;

