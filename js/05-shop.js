        // 局间加成的可选项。only 限定角色，null 表示所有人都能选。
        // ══════════════ 平板：左半屏摇杆 ══════════════
        // moveTouch 记着「哪根手指是移动手指」。一旦认定为移动手指，
        // 它跑到屏幕哪边都还是移动，不会突然变成转视角或者触发技能。
        let moveTouch = { id: null, ax: 0, ay: 0 };
        const TOUCH_STICK_MAX = 52;

        function touchIsPad() { return gState.control === 'pad'; }

        // ── 操作提示：电脑说键，平板说按钮 ──
        // 界面上任何一处提到怎么操作，都得从这里取字，
        // 不然选了平板还在告诉人家「左键点击」，屏幕上根本没这个东西。
        function padOn() { return !!(gState && gState.control === 'pad'); }
        function kTxt(pc, pad) { return padOn() ? pad : pc; }
        // 猫盾追逃的按钮名随阵营变，单独一张表
        function nightKey(which) {
            if (!padOn()) return { act: '左键', space: '空格', e: 'E', q: 'Q' }[which];
            let hunter = night && night.side === 'hunter';
            if (which === 'act') return hunter ? '「普攻」' : '「互动」';
            if (which === 'space') return hunter ? '「抓人」' : '「动作」';
            if (which === 'e') return '「破板」';
            return '「切换」';
        }
        function touchInGame() {
            if (gState.backpackOpen || gState.largeMapOpen) return false;
            if (blaze && !blaze.over) return true;
            if (nm && !nm.over) return true;
            if (night && !night.over) return true;
            if (race && !race.over) return true;
            if (jail && !jail.over) return true;
            if (dodge && !dodge.over) return true;
            // 大厅、松饼、密室、乐园之前漏了：只有那个被画布盖住的旧摇杆，按不到，平板上根本走不动
            if (hub) return true;
            if (lab && !lab.over) return true;   // 实验室
            if (cake && !cake.over) return true;
            if (escapeRoom && !escapeRoom.over && !escapeRoom.codeOpen) return true;
            if (park && !park.over) return true;
            return isPlaying && !gState.isDead;
        }
        // 这个点是不是压在按钮之类的 UI 上（那种不该当成摇杆）
        function touchOnUI(t) {
            let el = t.target;
            if (!el || !el.closest) return false;
            return !!(touchOverPanel(el) || el.closest('button') || el.closest('.action-btn') || el.closest('.slot') ||
                el.closest('#blaze-skillbar') || el.closest('#blaze-perk') || el.closest('#blaze-ffa-cards') || el.closest('#blaze-stats') || el.closest('#test-panel') ||
                el.closest('#chat-panel') || el.id === 'minimap' || el.id === 'minimap-container');
        }

        function touchStickShow(x, y) {
            let el = document.getElementById('touch-stick');
            if (!el) return;
            el.style.display = 'block'; el.style.left = x + 'px'; el.style.top = y + 'px';
            let k = document.getElementById('touch-knob');
            if (k) k.style.transform = 'translate(0,0)';
        }
        function touchStickMove(dx, dy) {
            let k = document.getElementById('touch-knob');
            if (k) k.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        }
        function touchStickHide() {
            let el = document.getElementById('touch-stick');
            if (el) el.style.display = 'none';
            tMove.x = 0; tMove.y = 0;
        }

        document.addEventListener('touchstart', function (e) {
            if (!touchIsPad() || !touchInGame()) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (touchOnUI(t)) continue;
                // 左半屏且还没有移动手指 -> 这根就是移动手指，落点就是锚点
                if (moveTouch.id === null && t.clientX < window.innerWidth / 2) {
                    moveTouch.id = t.identifier; moveTouch.ax = t.clientX; moveTouch.ay = t.clientY;
                    touchStickShow(t.clientX, t.clientY);
                    e.preventDefault();
                }
            }
        }, { passive: false });

        document.addEventListener('touchmove', function (e) {
            if (moveTouch.id === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (t.identifier !== moveTouch.id) continue;
                let dx = t.clientX - moveTouch.ax, dy = t.clientY - moveTouch.ay;
                let d = Math.hypot(dx, dy);
                if (d > TOUCH_STICK_MAX) { dx = dx / d * TOUCH_STICK_MAX; dy = dy / d * TOUCH_STICK_MAX; }
                touchStickMove(dx, dy);
                tMove.x = dx / TOUCH_STICK_MAX; tMove.y = dy / TOUCH_STICK_MAX;
                e.preventDefault();
            }
        }, { passive: false });

        let touchStickEnd = function (e) {
            if (moveTouch.id === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === moveTouch.id) {
                    moveTouch.id = null; touchStickHide();
                }
            }
        };
        document.addEventListener('touchend', touchStickEnd, { passive: false });
        document.addEventListener('touchcancel', touchStickEnd, { passive: false });

        // 平板：右半屏空白处按住 = 瞄准普攻，松手放。技能按钮自己有 ontouchstart。
        let atkTouchId = null;
        document.addEventListener('touchstart', function (e) {
            if (!blaze || blaze.over || !touchIsPad()) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (touchOnUI(t)) continue;
                if (moveTouch.id === t.identifier) continue;
                if (t.clientX < window.innerWidth / 2) continue;
                if (atkTouchId === null) { atkTouchId = t.identifier; blazeAimStart(0); }
            }
        }, { passive: false });
        let atkTouchEnd = function (e) {
            if (atkTouchId === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === atkTouchId) {
                    atkTouchId = null; blazeAimRelease(0);
                }
            }
        };
        document.addEventListener('touchend', atkTouchEnd, { passive: false });
        document.addEventListener('touchcancel', atkTouchEnd, { passive: false });

        // ══════════════ 测试开关面板 ══════════════
        // 所有测试用的开关都收在这里，游戏里随时按反引号键呼出来改，不用回去改代码。
        const TEST_TOGGLES = [
            { get: function () { return BLAZE_TEST_NO_CD; }, set: function (v) { BLAZE_TEST_NO_CD = v; }, label: '猫盾竞技：你自己无冷却' },
            { get: function () { return BLAZE_TEST_SKIP_KEY; }, set: function (v) { BLAZE_TEST_SKIP_KEY = v; }, label: '猫盾竞技：Q 跳过本局' },
            { get: function () { return BLAZE_TEST_NO_PERK_TIMER; }, set: function (v) { BLAZE_TEST_NO_PERK_TIMER = v; }, label: '猫盾竞技：选卡不计时' },
            { get: function () { return SFX_ENABLED; }, set: function (v) { SFX_ENABLED = v; }, label: '通用：音效，击杀播报等' },
            {
                get: function () { return false; },
                set: function () {
                    if (blaze && blaze.ffa && !blaze.over) { blaze.ffaLeft = 0; blazeFfaEnd(); }
                    else showSysModal('提示', '现在不在乱斗局里', [{ label: '知道了' }]);
                },
                label: '乱斗：一键结束本局'
            },
            {
                get: function () { return false; },
                set: function () {
                    showSysModal('隐藏分', '猫盾追逃：' + rankOf('night') + ' · ' + rankTierName('night') + '，\n' +
                        '猫盾竞技：' + rankOf('blaze') + ' · ' + rankTierName('blaze') + '，\n\n' +
                        'AI 基准强度：猫盾追逃 ' + Math.round(aiSkillBase('night') * 100) + '%、' +
                        '猫盾竞技 ' + Math.round(aiSkillBase('blaze') * 100) + '%', [{ label: '知道了' }]);
                },
                label: '排位：看一眼当前隐藏分'
            },
            { get: function () { return TEST_INFINITE_COINS; }, set: function (v) { TEST_INFINITE_COINS = v; }, label: '通用：无限猫盾币 / 全解锁' },
            { get: function () { return AI_ACC_CHANCE <= 0; }, set: function (v) { AI_ACC_CHANCE = v ? 0 : 0.3; }, label: '通用：AI/路人不戴配饰，卡的话开这个' },
            {
                get: function () { return BGM_ENABLED; },
                set: function (v) {
                    BGM_ENABLED = v;
                    if (!v) bgmStop();
                    else if ((night && !night.over) || (blaze && !blaze.over) || isPlaying) bgmStart();
                },
                label: '通用：背景音乐'
            },
            { get: function () { return NIGHT_NO_CD; }, set: function (v) { NIGHT_NO_CD = v; }, label: '猫盾追逃：你自己无冷却' },
            { get: function () { return NIGHT_DEBUG_CAM; }, set: function (v) { NIGHT_DEBUG_CAM = v; }, label: '猫盾追逃：相机诊断 HUD' },
            { get: function () { return NIGHT_FRIENDLY_DISABLED_FOR_TESTING; }, set: function (v) { NIGHT_FRIENDLY_DISABLED_FOR_TESTING = v; }, label: '猫盾追逃：关掉友好局' },
            { get: function () { return NIGHT_MATCH_WAIT === 0; }, set: function (v) { NIGHT_MATCH_WAIT = v ? 0 : 15; }, label: '猫盾追逃：跳过匹配等待' },
            { get: function () { return HUNT_TEST_MONEY; }, set: function (v) { HUNT_TEST_MONEY = v; }, label: '猫盾寻宝：无限资金' },
            { get: function () { return HUNT_TEST_GOD; }, set: function (v) { HUNT_TEST_GOD = v; }, label: '猫盾寻宝：血量体力锁满' },
            { get: function () { return HUNT_TEST_NOMOB; }, set: function (v) { HUNT_TEST_NOMOB = v; }, label: '猫盾寻宝：不刷怪' },
            { get: function () { return HUNT_TEST_AI_NOLOOT; }, set: function (v) { HUNT_TEST_AI_NOLOOT = v; }, label: '猫盾寻宝：AI 不抢宝箱' },
            { get: function () { return HUNT_TEST_NOWEIGHT; }, set: function (v) { HUNT_TEST_NOWEIGHT = v; }, label: '猫盾寻宝：无视负重' },
            { get: function () { return RACE_TEST_NO_CD; }, set: function (v) { RACE_TEST_NO_CD = v; }, label: '竞速：冲刺和技能无冷却' },
            { get: function () { return RACE_TEST_NO_PICK_TIMER; }, set: function (v) { RACE_TEST_NO_PICK_TIMER = v; }, label: '竞速：选技能不计时' },
            {
                get: function () { return !!RACE_TEST_CARD; },
                set: function () {
                    showSysModal('竞速 · 自选牌',
                        '这个现在挪到大厅了 —— 选“竞速”模式，在开跑按钮下面选。' +
                        '<br><span style="color:#888; font-size:12px;">放在局内会和轮间选卡抢同一个弹窗。</span>',
                        [{ label: '知道了' }]);
                },
                label: '竞速：自选牌，已挪到大厅'
            }
        ];

        function testPanelRender() {
            let el = document.getElementById('test-panel-list'); if (!el) return;
            el.innerHTML = TEST_TOGGLES.map(function (t, i) {
                let on = t.get();
                return '<div onclick="testPanelToggle(' + i + ')" style="cursor:pointer; display:flex; justify-content:space-between; align-items:center;">' +
                    '<span style="color:' + (on ? '#fff' : '#888') + ';">' + t.label + '</span>' +
                    '<span style="color:' + (on ? '#66bb6a' : '#666') + '; font-weight:bold;">' + (on ? '开' : '关') + '</span></div>';
            }).join('');
        }
        function testPanelToggle(i) {
            TEST_TOGGLES[i].set(!TEST_TOGGLES[i].get());
            testPanelRender();
            if (typeof blazeRenderChars === 'function') blazeRenderChars();
        }
        function testSetWinScore(v) {
            BLAZE.roundsToWin = Math.max(1, parseInt(v, 10) || 1);
            let el = document.getElementById('test-win-val');
            if (el) el.innerText = BLAZE.roundsToWin;
        }

        function testPanelShow() {
            let el = document.getElementById('test-panel'); if (!el) return;
            el.classList.toggle('hidden');
            if (!el.classList.contains('hidden')) {
                testPanelRender();
                let sl = document.getElementById('test-win-slider');
                if (sl) { sl.value = BLAZE.roundsToWin; testSetWinScore(BLAZE.roundsToWin); }
            }
        }
        // A5：测试面板只有网址带 ?dev=1 才有。P5 以后按反引号键打开（原来是 T，跟猫盾工业的元素表快捷键冲突）；
        // 键是登记出来的，所以 ?dev=1 时在设置页的按键表里能看到、能改；不带 ?dev=1 时什么都不登记，玩家看不到
        const DEV_MODE = (function () { try { return new URLSearchParams(location.search).get('dev') === '1'; } catch (e) { return false; } })();
        if (DEV_MODE) keyRegister('dev', 'panel', '`', '开发者面板', function () { testPanelShow(); });

        // ══════════════ 猫盾币 / 角色解锁 ══════════════
        // 全模式通用的一个钱包（猫盾寻宝自己的钱是另一套，不通用）。免费角色：猫盾寻宝全部；
        // 猫盾追逃的 4 号和 1 号；猫盾竞技的远程和剑。其余一律 20 猫盾币。
        // 猫盾币是全模式通用的唯一货币（猫盾寻宝的钱是单独一套，不通用）——
        // 以前猫盾寻宝/猫盾追逃/猫盾竞技解锁角色的"金币"和商店宠物/表情用的"通用币"(gems)
        // 其实一直都是同额度发放的两份重复记账，现在合并成一份，coinsOf/coinsAdd
        // 不再区分 mode，谁存的都是同一个池子。
        const COIN_PRICE = 20;
        const COIN_FREE = {
            night: { mi: 1, cat: 1 },
            blaze: { bow: 1, sword: 1 }
        };
        let TEST_INFINITE_COINS = false;   // 测试用，可以在设置面板里开

        function coinsOf() {
            if (TEST_INFINITE_COINS) return 99999;
            return gState.mcoin || 0;
        }
        // H27：界面上显示的猫盾币。开了“无限”就写“无限”（真实余额不动、不扣）；余额不封顶，多大都照实显示
        function coinsShow() { return TEST_INFINITE_COINS ? '无限' : (gState.mcoin || 0); }
        // 猫盾币图案：金色圆底 + 中间一个猫盾轮廓（圆角身子 + 两只尖耳朵），
        // 跟登录页那个猫盾 Logo 一个造型，只是换成金币配色，一看就知道是"钱"。
        function coinIconShapesSvg() {
            // 圆中间一条小鱼干：椭圆身子 + 三角尾巴，金色填充、黑色描边，眼睛纯黑——
            // 黑边勾一圈才在金色圆底上分得清轮廓，不然金on金糊成一片。
            // 身子和尾巴合并成一条闭合路径一起描边，中间连接处就不会再多出一道黑线。
            // 单独拆出来是因为腰饰里的小鱼干挂件也要用同一张图案做贴图，两边要长得
            // 一模一样（"小鱼干样子改成跟钱币一样"）。
            return '<circle cx="10" cy="10" r="9" fill="#ffd54f" stroke="#f0b90b" stroke-width="1.2"/>' +
                '<path d="M11.5 8.8 A4 3.1 0 1 0 11.5 11.2 L15.5 12.7 L14.3 10 L15.5 7.3 Z" fill="#ffc107" stroke="#000" stroke-width="0.6" stroke-linejoin="round"/>' +
                '<circle cx="6.5" cy="9" r="0.8" fill="#000"/>';
        }
        function coinIconSvg(size) {
            size = size || 18;
            return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 20 20" style="vertical-align:middle; flex-shrink:0;">' +
                coinIconShapesSvg() + '</svg>';
        }
        // 数额 + 图案拼一起的标准格式：xxx（金额）+ 猫盾币图案，买东西的地方统一用这个。
        function coinBadgeHtml(n, size) {
            return '<span style="display:inline-flex; align-items:center; gap:4px;">' + n + coinIconSvg(size) + '</span>';
        }
        function coinsAdd(mode, n) {
            if (typeof CRAZY !== 'undefined' && CRAZY.on) return;   // 疯狂局不给猫盾币
            gState.mcoin = (gState.mcoin || 0) + n;
            saveProgress();
        }
        const NIGHT_PAID = { c3: 1 };   // 猫盾追逃里要花猫盾币解锁的角色（其余都是免费的）
        function charOwned(mode, key) {
            if (TEST_INFINITE_COINS) return true;
            if (mode === 'hunt') return true;                       // 猫盾寻宝的角色全免费
            if (mode === 'night' && !NIGHT_PAID[key]) return true;
            if (COIN_FREE[mode] && COIN_FREE[mode][key]) return true;
            return !!(gState.owned && gState.owned[mode] && gState.owned[mode][key]);
        }
        function charBuy(mode, key) {
            if (charOwned(mode, key)) return true;
            if (coinsOf() < COIN_PRICE) {
                showSysModal('猫盾币不够', '解锁这个角色需要 ' + COIN_PRICE + ' 猫盾币，你现在有 ' + coinsOf() + ' 个。\n打一局 +3，赢了再 +4，连胜、每天首胜还有额外的。', [{ label: '去打一局赚钱', color: '#5cb85c', onClick: function () { nav('screen-lobby'); selectGameMode('hunt'); } }, { label: '知道了' }]);
                return false;
            }
            coinsAdd(mode, -COIN_PRICE);
            if (!gState.owned) gState.owned = {};
            if (!gState.owned[mode]) gState.owned[mode] = {};
            gState.owned[mode][key] = 1;
            saveProgress();
            return true;
        }

        // ══════════════ 隐藏分（排位）══════════════
        // 只有猫盾追逃和猫盾竞技有排位。分数不给你看，它唯一的作用是决定
        // 这局的 AI 有多强 —— 打得越好，队友和对手就越难缠。
        const RANK = {
            start: 1000, min: 200, max: 3000,
            win: 25, lose: 20,
            spread: 0.22        // 每个 AI 在基准强度上下随机抖这么多，免得一队人一个模子
        };
        const RANK_TIERS = [
            { at: 0, name: '木牌' }, { at: 800, name: '铁牌' }, { at: 1100, name: '铜牌' },
            { at: 1400, name: '银牌' }, { at: 1700, name: '金牌' }, { at: 2100, name: '铂金' },
            { at: 2500, name: '钻石' }
        ];
        const RANK_MODES = { night: 1, blaze: 1 };   // 猫盾寻宝没有排位

        function rankAll() {
            if (!gState.rank) gState.rank = {};
            return gState.rank;
        }
        function rankOf(mode) {
            if (!RANK_MODES[mode]) return RANK.start;
            let r = rankAll();
            if (typeof r[mode] !== 'number') r[mode] = RANK.start;
            return r[mode];
        }
        function rankAdd(mode, won) {
            if (!RANK_MODES[mode]) return 0;
            let before = rankOf(mode);
            let delta = won ? RANK.win : -RANK.lose;
            rankAll()[mode] = Math.max(RANK.min, Math.min(RANK.max, before + delta));
            saveProgress();
            return rankAll()[mode] - before;
        }
        function rankTierName(mode) {
            let v = rankOf(mode), name = RANK_TIERS[0].name;
            RANK_TIERS.forEach(function (t) { if (v >= t.at) name = t.name; });
            return name;
        }

        // AI 的基准强度 0~1。0 是新手（反应慢、不会撤、瞄不准），
        // 1 是老手（该放技能就放、残血就跑、指哪打哪）。
        function aiSkillBase(mode) {
            let v = (rankOf(mode) - RANK.min) / (RANK.max - RANK.min);
            return Math.max(0, Math.min(1, v));
        }
        function aiSkillRoll(mode) {
            let v = aiSkillBase(mode) + (Math.random() * 2 - 1) * RANK.spread;
            return Math.max(0, Math.min(1, v));
        }

        // 一局打完的猫盾币（原来只有猫盾竞技给，寻宝/猫盾追逃/竞速/监狱/躲避球/松饼打完一分都没有）：
        //   打完 +3；赢了再 +4；连胜从第 2 连起每多一连 +1（最多 +5）；
        //   每个模式每天第一次赢 +5；本周活动模式整局翻倍。中途退出不给。
        const MODE_CN = { hunt: '猫盾寻宝', night: '猫盾追逃', blaze: '猫盾竞技', race: '竞速', jail: '监狱救援', dodge: '躲避球', escape: '合作密室', cake: '松饼大作战', sumo: '推推乐', tower: '爬塔' };
        const WEEKLY_MODES = ['dodge', 'race', 'jail', 'cake', 'escape', 'night', 'blaze', 'hunt', 'sumo', 'tower'];
        function weekNum() { return Math.floor((localDayNum() + 3) / 7); }   // 周一换
        function weeklyMode() { return WEEKLY_MODES[weekNum() % WEEKLY_MODES.length]; }
        let coinsLast = null;
        let coinsBonus = null;   // 局里额外捡到的币（爬塔路上的币），下一次结算时加进去，不跟着本周活动翻倍
        function coinsSettle(mode, won) {
            if (typeof CRAZY !== 'undefined' && CRAZY.on) { coinsLast = { gain: 0, parts: [['疯狂局不算奖励', '']] }; coinsBonus = null; return 0; }
            if (!gState.streak) gState.streak = {};
            if (!gState.dailyWin) gState.dailyWin = {};
            let parts = [['打完', 3]];
            if (won) {
                parts.push(['赢了', 4]);
                let st = gState.streak[mode] = (gState.streak[mode] || 0) + 1;
                if (st >= 2) parts.push([st + ' 连胜', Math.min(5, st - 1)]);
                let today = localDayNum();
                if (gState.dailyWin[mode] !== today) { gState.dailyWin[mode] = today; parts.push(['今天首胜', 5]); }
            } else gState.streak[mode] = 0;
            let gain = parts.reduce(function (a, p) { return a + p[1]; }, 0);
            if (weeklyMode() === mode) { parts.push(['本周活动', '×2']); gain *= 2; }
            // 每日任务的奖励不跟着翻倍
            questTick(mode, won).forEach(function (p) { parts.push(p); gain += p[1]; });
            if (coinsBonus && coinsBonus.mode === mode && coinsBonus.n > 0) { parts.push(['路上的币', coinsBonus.n]); gain += coinsBonus.n; }
            coinsBonus = null;
            coinsAdd(mode, gain);
            if (typeof achCheck === 'function') achCheck('settle', { mode: mode, won: won });
            coinsLast = { gain: gain, parts: parts };
            saveProgress();
            return gain;
        }
        // ══════════════ 每日任务（告示板）══════════════
        // 每天 3 个：至少 1 个猫盾竞技或猫盾追逃，猫盾寻宝最多 1 个，模式不重复。全世界当天的任务一样（按日期算）。
        // 每个做完 +5，三个都做完再 +10。打完一局时 coinsSettle 顺手检查。
        const QUEST_COIN = 5, QUEST_ALL = 10;
        const QUEST_MODES = ['hunt', 'night', 'blaze', 'race', 'jail', 'dodge', 'escape', 'cake', 'sumo', 'tower'];
        function questToday() {
            let day = localDayNum(), seed = (day * 7919 + 13) % 233280;
            let rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
            let first = rnd() < 0.5 ? 'blaze' : 'night';
            let pool = QUEST_MODES.filter(function (m) { return m !== first; });
            let picks = [first];
            while (picks.length < 3) picks.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
            // 打乱位置，别总是猫盾竞技/猫盾追逃排第一
            for (let i = picks.length - 1; i > 0; i--) { let j = Math.floor(rnd() * (i + 1)); let t = picks[i]; picks[i] = picks[j]; picks[j] = t; }
            return picks.map(function (m) { return { mode: m, kind: rnd() < 0.5 ? 'win' : 'play' }; });
        }
        function questText(t) {
            let n = MODE_CN[t.mode] || t.mode;
            if (t.mode === 'hunt') return n + (t.kind === 'win' ? ' 撤离 1 次' : ' 打完 1 局');
            return n + (t.kind === 'win' ? ' 赢 1 局' : ' 打完 1 局');
        }
        function questState() {
            let day = localDayNum();
            if (!gState.quest || gState.quest.day !== day) gState.quest = { day: day, done: [0, 0, 0], all: 0 };
            return gState.quest;
        }
        function questDoneCount() { return questState().done.filter(Boolean).length; }
        function questTick(mode, won) {
            let q = questState(), parts = [];
            questToday().forEach(function (t, i) {
                if (q.done[i] || t.mode !== mode) return;
                if (t.kind === 'win' && !won) return;
                q.done[i] = 1; parts.push(['每日任务', QUEST_COIN]);
            });
            if (!q.all && q.done.every(Boolean)) { q.all = 1; parts.push(['三个任务全做完', QUEST_ALL]); }
            questBadgeSync();
            return parts;
        }
        function questBadgeSync() {
            let b = document.getElementById('quest-count');
            if (b) b.innerText = questDoneCount() + '/3';
        }
        function openQuests() {
            let q = questState();
            let rows = questToday().map(function (t, i) {
                return '<div style="display:flex; align-items:center; gap:8px; padding:8px 4px; border-top:1px solid #eee; opacity:' + (q.done[i] ? 0.6 : 1) + ';">' +
                    '<div style="font-size:18px; width:22px; color:' + (q.done[i] ? '#43a047' : '#bbb') + ';">' + (q.done[i] ? '√' : '○') + '</div>' +
                    '<div style="flex:1; font-size:14px; text-align:left;">' + questText(t) + '</div>' +
                    '<div>' + coinBadgeHtml('+' + QUEST_COIN, 13) + '</div></div>';
            }).join('');
            let html = '<div style="font-size:12px; color:#777; margin-bottom:6px;">每天换一批。打完一局自动算，奖励自动发。</div>' + rows +
                '<div style="padding:8px 4px; border-top:1px solid #eee; font-size:13px; color:' + (q.all ? '#43a047' : '#e6a23c') + ';">' +
                (q.all ? '三个都做完了' : '三个都做完再 ' + coinBadgeHtml('+' + QUEST_ALL, 13)) + '</div>';
            showSysModal('今日任务 ' + questDoneCount() + '/3', html, [{ label: '关闭', color: '#666' }]);
        }

        function coinsBreakText() {
            if (typeof CRAZY !== 'undefined' && CRAZY.on) return '疯狂局不算奖励';
            if (!coinsLast) return '';
            return '猫盾币 +' + coinsLast.gain + ' · ' + coinsLast.parts.map(function (p) { return p[0] + ' ' + (typeof p[1] === 'number' ? '+' + p[1] : p[1]); }).join('，') + '';
        }
        function coinsLine() {
            return '<div style="margin-top:8px; color:#e6a23c; font-size:13px;">' + coinsBreakText().replace(/^猫盾币 \+(\d+)/, function (m, n) { return coinBadgeHtml('+' + n, 16); }) + '</div>';
        }


        // ══════════════ 成就 + 称号 ══════════════
        // 成就：做到了点「领取」拿猫盾币，有的顺带送一个称号。
        // 称号：显示在头顶名字上面；成就送的免费，其他的拿猫盾币买（猫盾币多一个用处）。
        // 统计都记在 gState.ach.c 里，打完一局 coinsSettle 会调 achCheck('settle')。
        const ACH_LIST = [
            { id: 'g1', name: '初来乍到', desc: '打完 1 局', stat: 'games', goal: 1, coin: 10 },
            { id: 'g50', name: '老玩家', desc: '打完 50 局', stat: 'games', goal: 50, coin: 40, title: 'old' },
            { id: 'w1', name: '第一次赢', desc: '赢 1 局', stat: 'wins', goal: 1, coin: 10 },
            { id: 'w30', name: '常胜猫', desc: '赢 30 局', stat: 'wins', goal: 30, coin: 40, title: 'winner' },
            { id: 'st5', name: '五连胜', desc: '同一个模式连赢 5 局', stat: 'bestStreak', goal: 5, coin: 30, title: 'streak' },
            { id: 'all', name: '全都玩过', desc: '每个模式都打完一局', stat: 'modes', goal: 11, coin: 50, title: 'allround' },
            { id: 'wk5', name: '活动达人', desc: '本周活动模式打 5 局', stat: 'weekly', goal: 5, coin: 20 },
            { id: 'ht10', name: '跑腿专家', desc: '猫盾寻宝小任务完成 10 次', stat: 'huntTask', goal: 10, coin: 30 },
            { id: 'tw10', g: '爬塔', name: '起步', desc: '爬塔爬到第 10 块', stat: 'tower', goal: 10, coin: 10 },
            { id: 'twF', g: '爬塔', name: '摔不怕', desc: '爬塔一共摔下去 100 次', stat: 'towerFall', goal: 100, coin: 40 },
            { id: 'tw30', g: '爬塔', name: '进度条1/2', desc: '爬塔爬到第 30 块', stat: 'tower', goal: 30, coin: 20 },
            { id: 'tw60', g: '爬塔', name: '进度条100%', desc: '爬塔爬到顶', stat: 'tower', goal: 60, coin: 40, title: 'tower' },
            { id: 'es1', g: '合作密室', name: '第一关', desc: '过第一关', stat: 'escLevels', goal: 1, coin: 10 },
            { id: 'esF', g: '合作密室', name: '满星', desc: '一关拿满三颗星', stat: 'escFull', goal: 1, coin: 20 },
            { id: 'esC', g: '合作密室', name: '密码对了', desc: '解开一个密码锁', stat: 'escCode', goal: 1, coin: 10 },
            { id: 'esS', g: '合作密室', name: '一次过', desc: '顺序板一次都没踩错', stat: 'escSeq', goal: 1, coin: 20 },
            { id: 'esL', g: '合作密室', name: '没碰激光', desc: '一关一次激光都没碰', stat: 'escNoLaser', goal: 1, coin: 30 },
            { id: 'es15', g: '合作密室', name: '密室大师', desc: '合作密室所有关都过', stat: 'escLevels', goal: 22, coin: 60, title: 'escape' },
            { id: 'es30', g: '合作密室', name: '星星收集', desc: '合作密室拿到 30 颗星', stat: 'escStars', goal: 30, coin: 40 },
            { id: 'dl7', g: '合作密室', name: '固定打卡', desc: '今日密室通关 7 天', stat: 'escDaily', goal: 7, coin: 30 },
            { id: 'rich', name: '攒钱', desc: '手上攒到 500 猫盾币', stat: 'coins', goal: 500, coin: 20, title: 'rich' },
            { id: 'auG', g: '拍卖行', name: '金色传说！', desc: '拍卖行拍下第一件金色', stat: 'au_gold', goal: 1, coin: 20 },
            { id: 'auR', g: '拍卖行', name: '金色2.0', desc: '拍卖行拍下第一件红色', stat: 'au_red', goal: 1, coin: 40 },
            { id: 'auD', g: '拍卖行', name: '闪耀钻石！', desc: '拍卖行拍下第一件钻石', stat: 'au_diamond', goal: 1, coin: 200 },
            { id: 'auS', g: '拍卖行', name: '钻石2.0', desc: '拍卖行拍下第一件极光钻', stat: 'au_sdiamond', goal: 1, coin: 500 },
            { id: 'auC', g: '拍卖行', name: '集邮达人', desc: '拍卖行拍下一个类别的全部东西', stat: 'au_cat', goal: 1, coin: 100 },
            { id: 'auCG', g: '拍卖行', name: '我是金库', desc: '拍卖行集齐所有金色', stat: 'au_allg', goal: 1, coin: 60 },
            { id: 'hu1', g: '猫盾寻宝', name: '第一箱', desc: '开第一个宝箱', stat: 'huntChest', goal: 1, coin: 10 },
            { id: 'hu2', g: '猫盾寻宝', name: '平安到家', desc: '带着东西回家 1 次', stat: 'huntHome', goal: 1, coin: 20 },
            { id: 'hu3', g: '猫盾寻宝', name: '常回家看看', desc: '一共回家 30 次', stat: 'huntHome', goal: 30, coin: 60 },
            { id: 'hu4', g: '猫盾寻宝', name: '大丰收', desc: '一局带回的东西值 20 万', stat: 'huntBest', goal: 200000, coin: 60 },
            { id: 'hu5', g: '猫盾寻宝', name: '满载而归', desc: '挎包塞满了回家', stat: 'huntFull', goal: 1, coin: 30 },
            { id: 'hu6', g: '猫盾寻宝', name: '吹哨的', desc: '用一次回家哨', stat: 'huntWhistle', goal: 1, coin: 10 },
            { id: 'hu7', g: '猫盾寻宝', name: '猫薄荷上头', desc: '一共用 10 次猫薄荷', stat: 'huntNip', goal: 10, coin: 30 },
            { id: 'hu8', g: '猫盾寻宝', name: '一个人也行', desc: '单人局带东西回家', stat: 'huntSolo', goal: 1, coin: 30 },
            { id: 'hu9', g: '猫盾寻宝', name: '全队到家', desc: '一局里全队都回家', stat: 'huntTeam', goal: 1, coin: 30 },
            { id: 'ni1', g: '猫盾追逃', name: '修好了', desc: '修好第一台机器', stat: 'nightFix', goal: 1, coin: 10 },
            { id: 'ni2', g: '猫盾追逃', name: '修理工', desc: '一共修好 50 台', stat: 'nightFix', goal: 50, coin: 60 },
            { id: 'ni3', g: '猫盾追逃', name: '跑出去了', desc: '逃出去 1 次', stat: 'nightEsc', goal: 1, coin: 20 },
            { id: 'ni4', g: '猫盾追逃', name: '跑路专家', desc: '一共逃出去 20 次', stat: 'nightEsc', goal: 20, coin: 60 },
            { id: 'ni5', g: '猫盾追逃', name: '救人啦', desc: '把队友从椅子上救下来', stat: 'nightSave', goal: 1, coin: 20 },
            { id: 'ni6', g: '猫盾追逃', name: '好队友', desc: '一共救 20 次', stat: 'nightSave', goal: 20, coin: 60 },
            { id: 'ni7', g: '猫盾追逃', name: '抓到了', desc: '当抓人的挂上 1 个', stat: 'nightHang', goal: 1, coin: 20 },
            { id: 'ni8', g: '猫盾追逃', name: '搬运工', desc: '一共把人挂上椅子 30 次', stat: 'nightHang', goal: 30, coin: 60 },
            { id: 'ni9', g: '猫盾追逃', name: '全抓了', desc: '当抓人的，一个都没让跑掉', stat: 'nightAll', goal: 1, coin: 40 },
            { id: 'bl1', g: '猫盾竞技', name: '第一桶金', desc: '开第一个钱箱', stat: 'blazeChest', goal: 1, coin: 10 },
            { id: 'bl2', g: '猫盾竞技', name: '钱箱收割机', desc: '一共开 100 个钱箱', stat: 'blazeChest', goal: 100, coin: 60 },
            { id: 'bl3', g: '猫盾竞技', name: '打掉一只', desc: '第一次把对面打掉', stat: 'blazeKill', goal: 1, coin: 10 },
            { id: 'bl4', g: '猫盾竞技', name: '一局五只', desc: '一局打掉 5 只', stat: 'blazeKillMax', goal: 5, coin: 40 },
            { id: 'bl5', g: '猫盾竞技', name: '团战赢了', desc: '队伍赛赢 1 局', stat: 'blazeTeamWin', goal: 1, coin: 20 },
            { id: 'bl6', g: '猫盾竞技', name: '默契', desc: '队伍赛一共赢 20 局', stat: 'blazeTeamWin', goal: 20, coin: 60 },
            { id: 'bl7', g: '猫盾竞技', name: '乱斗王', desc: '乱斗赢 10 局', stat: 'blazeFfaWin', goal: 10, coin: 60 },
            { id: 'rc1', g: '竞速', name: '跑完了', desc: '跑完一轮', stat: 'raceRound', goal: 1, coin: 10 },
            { id: 'rc2', g: '竞速', name: '进决赛', desc: '撑到最后一轮', stat: 'raceFinal', goal: 1, coin: 30 },
            { id: 'rc3', g: '竞速', name: '第一名', desc: '拿一次第一', stat: 'raceFirst', goal: 1, coin: 20 },
            { id: 'rc4', g: '竞速', name: '跑神', desc: '一共拿 20 次第一', stat: 'raceFirst', goal: 20, coin: 60 },
            { id: 'rc5', g: '竞速', name: '老司机', desc: '打完 50 局竞速', stat: 'raceGames', goal: 50, coin: 60 },
            { id: 'su1', g: '推推乐', name: '推下去一个', desc: '第一次把人推下去', stat: 'sumoPush', goal: 1, coin: 10 },
            { id: 'su2', g: '推推乐', name: '推土机', desc: '一共推下去 100 个', stat: 'sumoPush', goal: 100, coin: 60 },
            { id: 'su3', g: '推推乐', name: '站到最后', desc: '赢 1 局', stat: 'sumoWin', goal: 1, coin: 20 },
            { id: 'su4', g: '推推乐', name: '不倒翁', desc: '一共赢 20 局', stat: 'sumoWin', goal: 20, coin: 60 },
            { id: 'su5', g: '推推乐', name: '苟到最后', desc: '一个人都没推，还赢了', stat: 'sumoLazy', goal: 1, coin: 30 },
            { id: 'jl1', g: '监狱救援', name: '抓进去', desc: '送一个敌人进监狱', stat: 'jailCatch', goal: 1, coin: 10 },
            { id: 'jl2', g: '监狱救援', name: '狱警', desc: '一共送 100 个进监狱', stat: 'jailCatch', goal: 100, coin: 60 },
            { id: 'jl3', g: '监狱救援', name: '救出来', desc: '救一个队友出狱', stat: 'jailSave', goal: 1, coin: 10 },
            { id: 'jl4', g: '监狱救援', name: '劫狱专家', desc: '一共救 50 次', stat: 'jailSave', goal: 50, coin: 60 },
            { id: 'jl5', g: '监狱救援', name: '赢了', desc: '赢 1 局', stat: 'jailWin', goal: 1, coin: 20 },
            { id: 'jl6', g: '监狱救援', name: '没进去过', desc: '一局一次都没进监狱', stat: 'jailClean', goal: 1, coin: 20 },
            { id: 'jl7', g: '监狱救援', name: '老狱友', desc: '打完 30 局监狱救援', stat: 'jailGames', goal: 30, coin: 60 },
            { id: 'dg1', g: '躲避球', name: '砸中了', desc: '第一次砸中人', stat: 'dodgeHit', goal: 1, coin: 10 },
            { id: 'dg2', g: '躲避球', name: '神射手', desc: '一共砸中 100 次', stat: 'dodgeHit', goal: 100, coin: 60 },
            { id: 'dg3', g: '躲避球', name: '赢了', desc: '赢 1 局', stat: 'dodgeWin', goal: 1, coin: 20 },
            { id: 'dg4', g: '躲避球', name: '没被砸过', desc: '一局一次都没被砸中', stat: 'dodgeClean', goal: 1, coin: 30 },
            { id: 'dg5', g: '躲避球', name: '又活了', desc: '被复活球救回来', stat: 'dodgeRevive', goal: 1, coin: 20 },
            { id: 'dg6', g: '躲避球', name: '球场常客', desc: '打完 30 局躲避球', stat: 'dodgeGames', goal: 30, coin: 60 },
            { id: 'ck1', g: '松饼大作战', name: '拍到了', desc: '拍出局一个', stat: 'cakeHit', goal: 1, coin: 10 },
            { id: 'ck2', g: '松饼大作战', name: '拍拍拍', desc: '一共拍出局 100 个', stat: 'cakeHit', goal: 100, coin: 60 },
            { id: 'ck3', g: '松饼大作战', name: '最后一个松饼', desc: '赢 1 局', stat: 'cakeWin', goal: 1, coin: 20 },
            { id: 'ck4', g: '松饼大作战', name: '松饼王', desc: '一共赢 20 局', stat: 'cakeWin', goal: 20, coin: 60 },
            { id: 'ck5', g: '松饼大作战', name: '一局四个', desc: '一局拍出局 4 个', stat: 'cakeBest', goal: 4, coin: 40 },
            { id: 'ck6', g: '松饼大作战', name: '撑到时间到', desc: '时间到还没出局', stat: 'cakeSurv', goal: 1, coin: 20 },
            { id: 'ck7', g: '松饼大作战', name: '松饼常客', desc: '打完 30 局松饼大作战', stat: 'cakeGames', goal: 30, coin: 60 },
            { id: 'pk1', g: '猫盾乐园', name: '拼一个', desc: '做出第一个小游戏', stat: 'parkMade', goal: 1, coin: 10 },
            { id: 'pk2', g: '猫盾乐园', name: '分享出去', desc: '生成一次分享码', stat: 'parkShare', goal: 1, coin: 10 },
            { id: 'pk3', g: '猫盾乐园', name: '官方关全过', desc: '两个官方难度都过', stat: 'parkOffN', goal: 2, coin: 30 },
            { id: 'pk4', g: '猫盾乐园', name: '串门', desc: '玩赢 10 个别人做的', stat: 'parkOthers', goal: 10, coin: 40 },
            { id: 'nope', egg: 1, name: '无效！', desc: '用盾牌挡住猫的一爪', stat: 'nope', goal: 1, coin: 20 },
            { id: 'fatcat', egg: 1, name: '大肥猫', desc: '一天把馋猫喂满 10 次', stat: 'fatcat', goal: 1, coin: 20 },
            { id: 'catlover', egg: 1, name: 'cat lover', desc: '对同一只睡觉的猫连续摸 10 下', stat: 'catlover', goal: 1, coin: 20 },
            { id: 'auK0', g: '拍卖行', name: '干饭王', desc: '拍卖行拍下食盆的全部东西', stat: 'au_k0', goal: 1, coin: 60 },
            { id: 'auK1', g: '拍卖行', name: '很多围巾', desc: '拍卖行拍下颈饰的全部东西', stat: 'au_k1', goal: 1, coin: 60 },
            { id: 'auK2', g: '拍卖行', name: '家的东西', desc: '拍卖行拍下猫玩意的全部东西', stat: 'au_k2', goal: 1, coin: 60 },
            { id: 'auK3', g: '拍卖行', name: '考古学家', desc: '拍卖行拍下猫神遗物的全部东西', stat: 'au_k3', goal: 1, coin: 60 },
            { id: 'auK4', g: '拍卖行', name: '好东西', desc: '拍卖行拍下玩具的全部东西', stat: 'au_k4', goal: 1, coin: 60 },
            { id: 'auK5', g: '拍卖行', name: '杂物堆', desc: '拍卖行拍下窝和杂物的全部东西', stat: 'au_k5', goal: 1, coin: 60 },
            { id: 'auW', g: '拍卖行', name: '第一槌', desc: '拍卖行拍下第一箱', stat: 'auWin', goal: 1, coin: 10 },
            { id: 'auAll', g: '拍卖行', name: '资深收藏家', desc: '拍卖行集齐所有东西，特效道具不算', stat: 'au_all', goal: 1, coin: 300 },
            { id: 'auCR', g: '拍卖行', name: '我是红库', desc: '拍卖行集齐所有红色', stat: 'au_allr', goal: 1, coin: 100 }
        ];
        // buy: 价格；ach: 哪个成就送的
        const TITLES = {
            old: { name: '老玩家', col: '#90caf9', ach: 'g50' },
            winner: { name: '常胜猫', col: '#ffd54f', ach: 'w30' },
            streak: { name: '连胜王', col: '#ff8a65', ach: 'st5' },
            allround: { name: '全能猫盾', col: '#a5d6a7', ach: 'all' },
            tower: { name: '塔顶', col: '#b39ddb', ach: 'tw60' },
            escape: { name: '密室大师', col: '#80cbc4', ach: 'es15' },
            rich: { name: '小富翁', col: '#ffe082', ach: 'rich' },
            nap: { name: '爱睡觉', col: '#ce93d8', buy: 60 },
            fast: { name: '跑得快', col: '#4fc3f7', buy: 80 },
            push: { name: '推人专家', col: '#ffab91', buy: 80 },
            paint: { name: '颜料桶', col: '#f48fb1', buy: 80 },
            fish: { name: '小鱼干爱好者', col: '#ffcc80', buy: 120 },
            shield: { name: '猫盾本盾', col: '#fff176', buy: 200 },
            legend: { name: '传说', col: '#ff5252', buy: 400 },
            bzbook: { name: '竞技百科', col: '#ff7043', book: 1 },
            nighthunter: { name: '夜间猎手', col: '#ef5350', night: 'catch' },
            rocket: { name: '火箭工程师', col: '#b39ddb', grant: '猫盾工业火箭入轨送' },
            lad1: { name: '住猫窝的', col: '#ffcc80', lad: 1 },
            lad2: { name: '爬架一霸', col: '#a5d6a7', lad: 2 },
            lad3: { name: '别墅业主', col: '#90caf9', lad: 3 },
            lad4: { name: '城堡主', col: '#ffd54f', lad: 4 }
        };
        // ── 猫盾追逃奖励（M7）──
        // 逃出 10 次（逃生者撤离成功）解锁「发光眼」表情；当追捕者累计抓 30 人解锁称号「夜间猎手」。
        const NIGHT_ESC_GOAL = 10, NIGHT_CATCH_GOAL = 30;
        function nightStatOf() {
            let n = gState.nightStat;
            return { esc: (n && n.esc) || 0, catch: (n && n.catch) || 0 };
        }
        function nightStatAdd(kind) {
            if (gState.tutorial) return;
            let n = nightStatOf();
            n[kind]++;
            gState.nightStat = n;
            let got = null;
            if (kind === 'esc' && n.esc === NIGHT_ESC_GOAL) { shopState().faces.glow = 1; got = '表情「发光眼」'; }
            if (kind === 'catch' && n.catch === NIGHT_CATCH_GOAL) {
                if (!gState.titles) gState.titles = {};
                gState.titles.nighthunter = 1; got = '称号「夜间猎手」'; roomHello();
            }
            saveProgress();
            // 逃出是打完才算的，结算框里直接写；抓人是局内的，当场提示
            if (got && kind === 'catch') setTimeout(function () { nightFlash('解锁：' + got); sfxChime(2); }, 400);
            return got;
        }
        const ACH_GROUPS = ['猫盾寻宝', '猫盾追逃', '猫盾竞技', '竞速', '推推乐', '监狱救援', '躲避球', '合作密室', '猫盾乐园', '松饼大作战', '拍卖行', '爬塔'];
        // 彩蛋成就：名字和说明在这里登记，没拿到成就页显示 ???。achEgg(名字) 拿到、只有真人拿
        const EGG_ACH = [
            { n: '空着手回来了', d: '一个宝都不捡就回家' },
            { n: '开箱狂', d: '一共开 67 个宝箱' },
            { n: '一个不留', d: '一局开完地图上全部宝箱' },
            { n: '富到流油', d: '一局赚 100 万' },
            { n: '？？？', d: '被抓前 1 秒刚好修完一台机器' },
            { n: '放假', d: '当抓人的，一个都没抓' },
            { n: '你是真无聊', d: '一局只修机器，一次都没被追过' },
            { n: '莫名其妙的赢了', d: '一个人都没淘汰就赢了' },
            { n: '秒了', d: '开局 5 秒内第一下就打掉对面' },
            { n: '卡点冲线', d: '比第一名慢 6.5 到 6.9 秒过线' },
            { n: '这个数好', d: '拍卖行出价正好 676767' },
            { n: '运气！！！', d: '出价是第二名的 5 倍还拍下了，而且最后赚钱' },
            { n: '完美', d: '正好用碾压价拍下，而且赚钱' },
            { n: '摊成饼了', d: '松饼大作战开局 6.7 秒内就被拍出局' },
            { n: '67好吃', d: '松饼大作战一共拍出局 67 个' },
            { n: '从头再来', d: '爬塔从第 30 块以上掉回起点' },
            { n: '崩溃了！', d: '爬塔在第 50 到 60 块之间摔下去' },
            { n: '别催', d: '合作密室里站着不动 67 秒' },
            { n: '67', d: '合作密室过关用时的小数部分正好是 .67 秒' },
            { n: '开打喵', d: '对战里 6 点 7 分开打，全场猫喵一声' },
            { n: '就差一点', d: '对战里只剩一滴血还活着' },
            { n: '发呆', d: '对战里 6.7 秒不碰任何键' },
            { n: '这么快？', d: '对战开打 3 秒内被打倒' },
            { n: '又是我', d: '对战里被同一个人打倒 3 次' },
            { n: '地板好滑', d: '对战里自己连着掉下去 3 次' },
            { n: '我会回来的', d: '对战里被打倒时喊出我会回来的' },
            { n: '六七连！', d: '对战里打出 67 连击' },
            { n: '够了够了', d: '对战里在练习假人身上打 67 下' },
            { n: '腿酸了', d: '对战里一共跳 67 次' },
            { n: '滑溜溜', d: '对战里一共冲刺 67 次' },
            { n: '空气被你打败了', d: '对战里大招打空' },
            { n: '六七！', d: '对战赢的时候正好剩 67 血' },
            { n: '喵！', d: '乐园里一共被猫挠 67 次' },
            { n: '六点零七', d: '大厅的钟走到 6:07' }, { n: '晕了', d: '大厅原地转 67 圈' }, { n: '看风景', d: '对着大厅的窗户站一分钟' },
            { n: '6.7.67', d: '连着点大厅的版本号 7 下' }, { n: '一起睡', d: '在大厅站着不动 2 分钟' }, { n: '赔我 10 元', d: '把拍卖厅的木槌扔出窗外' },
            { n: '换口味了', d: '连着打开同一个小游戏 6 次再换第 7 个' }
        ];
        // 普通成就的计数：achBump 加一，achMax 取最大值；只有真人自己做的事才调，教程里不算
        function achBump(key, n) {
            if (gState.tutorial || (typeof CRAZY !== 'undefined' && CRAZY.on)) return;
            let A = achState(); A.c[key] = (A.c[key] || 0) + (n === undefined ? 1 : n); achCheck('bump');
        }
        function achMax(key, v) {
            if (gState.tutorial || (typeof CRAZY !== 'undefined' && CRAZY.on)) return;
            let A = achState(); if (v > (A.c[key] || 0)) { A.c[key] = v; achCheck('bump'); }
        }
        function achEgg(name) {
            if (typeof CRAZY !== 'undefined' && CRAZY.on) return false;
            let A = achState(); if (A.eggs[name]) return false;
            A.eggs[name] = 1;
            setTimeout(function () { try { blazeFlash('彩蛋成就：' + name); sfxChime(2); } catch (e) { } }, 600);
            saveProgress(); return true;
        }
        function achState() {
            if (!gState.ach || typeof gState.ach !== 'object') gState.ach = { c: {}, done: {}, got: {}, modes: {} };
            ['c', 'done', 'got', 'modes', 'eggs'].forEach(function (k) { if (!gState.ach[k]) gState.ach[k] = {}; });
            try { if (localStorage.getItem('TH_egg_mini') && !gState.ach.eggs['换口味了']) gState.ach.eggs['换口味了'] = 1; } catch (e) { }
            return gState.ach;
        }
        function achStat(key) {
            let A = achState();
            if (key.indexOf('au_') === 0) return typeof auAchStat === 'function' ? auAchStat(key) : 0;
            if (key === 'modes') return Object.keys(A.modes).length;
            if (key === 'parkOffN') return Object.keys(A.c.parkOff || {}).length;
            if (key === 'tower') return gState.towerBest || 0;
            if (key === 'coins') return coinsOf();
            if (key === 'escLevels') { let P = escProg(); return Object.keys(P.best || {}).length; }
            if (key === 'escStars') { let P = escProg(); return Object.keys(P.best || {}).reduce(function (a, k) { return a + ((P.best[k] || {}).s || 0); }, 0); }
            if (key === 'bestStreak') return Math.max(A.c.bestStreak || 0, Math.max.apply(null, [0].concat(Object.keys(gState.streak || {}).map(function (k) { return gState.streak[k] || 0; }))));
            return A.c[key] || 0;
        }
        function achCheck(kind, data) {
            if (typeof CRAZY !== 'undefined' && CRAZY.on) return;   // 疯狂局不算成就
            let A = achState();
            if (kind === 'settle') {
                A.c.games = (A.c.games || 0) + 1;
                if (data.won) A.c.wins = (A.c.wins || 0) + 1;
                if (data.mode) A.modes[data.mode] = 1;
                if (data.mode && weeklyMode() === data.mode) A.c.weekly = (A.c.weekly || 0) + 1;
                A.c.bestStreak = achStat('bestStreak');
            } else if (kind === 'huntTask') A.c.huntTask = (A.c.huntTask || 0) + 1;
            else if (kind === 'escDaily') A.c.escDaily = (A.c.escDaily || 0) + 1;
            let fresh = ACH_LIST.filter(function (a) { return !A.done[a.id] && achStat(a.stat) >= a.goal; });
            fresh.forEach(function (a) { A.done[a.id] = 1; });
            if (fresh.length) {
                fresh.forEach(function (a2) { if ((a2.id === 'auD' || a2.id === 'auS') && typeof auLuxBanner === 'function') auLuxBanner('成就：' + a2.name, a2.desc, a2.id === 'auS' ? 8 : 7); });
                setTimeout(function () { blazeFlash('成就：' + fresh.map(function (a) { return a.name; }).join('、') + ' · 去大厅领猫盾币'); }, 1600);
                sfxChime(2);
            }
            saveProgress();
            achBadgeSync();
        }
        function achClaimable() { let A = achState(); return ACH_LIST.filter(function (a) { return A.done[a.id] && !A.got[a.id]; }); }
        function achBadgeSync() { let b = document.getElementById('ach-badge'); if (b) b.style.display = achClaimable().length ? 'block' : 'none'; }
        function achClaim(id) {
            let A = achState(), a = ACH_LIST.filter(function (x) { return x.id === id; })[0];
            if (!a || !A.done[id] || A.got[id]) return;
            A.got[id] = 1;
            coinsAdd(null, a.coin);
            if (a.title) { if (!gState.titles) gState.titles = {}; gState.titles[a.title] = 1; }
            sfxChime(3);
            saveProgress(); achBadgeSync();
            openAchievements('ach');
        }
        function titleOwned(k) { return !!(TITLES[k] && (TEST_INFINITE_COINS || (gState.titles && gState.titles[k]))); }
        function titleBuy(k) {
            let T = TITLES[k]; if (!T || !T.buy || titleOwned(k)) return;
            if (coinsOf() < T.buy) { blazeFlash('还差 ' + (T.buy - coinsOf()) + ' 个猫盾币'); return; }
            coinsAdd(null, -T.buy);
            if (!gState.titles) gState.titles = {};
            gState.titles[k] = 1; gState.title = k;
            saveProgress(); roomHello();
            openAchievements('title');
        }
        // 别的模式送称号：猫盾工业火箭入轨时调 titleGrant('rocket')
        function titleGrant(k) {
            if (!TITLES[k] || (gState.titles && gState.titles[k])) return false;
            if (!gState.titles) gState.titles = {};
            gState.titles[k] = 1; saveProgress();
            if (typeof blazeFlash === 'function') blazeFlash('得到称号「' + TITLES[k].name + '」');
            return true;
        }
        function titleWear(k) {
            if (k && !titleOwned(k)) return;
            gState.title = k || null; saveProgress(); roomHello();
            openAchievements('title');
        }
        function myTitle() { return gState.title && titleOwned(gState.title) ? gState.title : null; }
        function peerTitleOf(id) { let p = roomPeers[id]; return p && p.title && TITLES[p.title] ? p.title : null; }
        // AI 也按概率挂称号（跟表情/配饰一个规矩）
        function aiRandomTitle() {
            if (Math.random() > 0.2) return null;
            let ks = Object.keys(TITLES);
            return ks[Math.floor(Math.random() * ks.length)];
        }
        function openAchievements(tab) {
            tab = tab || 'ach';
            let A = achState(), html = '';
            let tabBtn = function (k, label) {
                return '<button onclick="openAchievements(\'' + k + '\')" style="margin:0; padding:5px 14px; font-size:13px; border:none; border-radius:5px; background:' + (tab === k ? '#6a1b9a' : '#e1bee7') + '; color:' + (tab === k ? '#fff' : '#6a1b9a') + ';">' + label + '</button>';
            };
            html += '<div style="display:flex; gap:6px; justify-content:center; margin-bottom:10px;">' + tabBtn('ach', '成就') + tabBtn('title', '称号') + '</div>';
            if (tab === 'ach') {
                let achRow = function (a) {
                    let v = Math.min(a.goal, achStat(a.stat)), done = A.done[a.id] || v >= a.goal, got = A.got[a.id];
                    if (a.egg && !done) return '<div style="display:flex; align-items:center; gap:8px; padding:7px 4px; border-top:1px solid #eee;"><div style="flex:1;"><b style="font-size:13px;">???</b><div style="font-size:12px; color:#777;">???</div></div><span style="color:#9e9e9e; font-size:12px;">???</span></div>';
                    let right = got ? '<span style="color:#9e9e9e; font-size:12px;">已领</span>' :
                        done ? '<button onclick="achClaim(\'' + a.id + '\')" style="margin:0; padding:4px 10px; font-size:12px; background:#e6a23c; color:#fff; border:none;">领取</button>' :
                            '<span style="color:#9e9e9e; font-size:12px;">' + v + ' / ' + a.goal + '</span>';
                    return '<div style="display:flex; align-items:center; gap:8px; padding:7px 4px; border-top:1px solid #eee; opacity:' + (got ? 0.6 : 1) + ';">' +
                        '<div style="flex:1;"><b style="font-size:13px;">' + a.name + '</b>' + (a.title ? ' <span style="font-size:11px; color:#8e24aa;">送称号「' + TITLES[a.title].name + '」</span>' : '') +
                        '<div style="font-size:12px; color:#777;">' + a.desc + '　' + coinBadgeHtml('+' + a.coin, 13) + '</div>' +
                        '<div style="height:4px; background:#eee; border-radius:2px; margin-top:3px;"><div style="height:4px; width:' + Math.round(v / a.goal * 100) + '%; background:' + (done ? '#66bb6a' : '#ba68c8') + '; border-radius:2px;"></div></div></div>' +
                        '<div style="white-space:nowrap;">' + right + '</div></div>';
                };
                html += '<div style="max-height:52vh; overflow-y:auto; text-align:left;">' + ACH_LIST.filter(function (a) { return !a.egg && !a.g; }).map(achRow).join('') +
                    ACH_GROUPS.map(function (gn) { let l = ACH_LIST.filter(function (a) { return !a.egg && a.g === gn; }); return l.length ? '<div style="margin-top:10px; padding:4px; font-size:13px; font-weight:bold; color:#2c5d8f;">' + gn + '</div>' + l.map(achRow).join('') : ''; }).join('') +
                    '<div style="margin-top:10px; padding:4px; font-size:13px; font-weight:bold; color:#6a1b9a;">彩蛋</div>' + ACH_LIST.filter(function (a) { return a.egg; }).map(achRow).join('') +
                    EGG_ACH.map(function (e) {
                        return A.eggs[e.n] ? '<div style="display:flex; align-items:center; gap:8px; padding:7px 4px; border-top:1px solid #eee;"><div style="flex:1;"><b style="font-size:13px;">' + e.n + '</b><div style="font-size:12px; color:#777;">' + e.d + '</div></div><span style="color:#66bb6a; font-size:12px;">拿到了</span></div>'
                            : '<div style="display:flex; align-items:center; gap:8px; padding:7px 4px; border-top:1px solid #eee;"><div style="flex:1;"><b style="font-size:13px;">???</b><div style="font-size:12px; color:#777;">???</div></div><span style="color:#9e9e9e; font-size:12px;">???</span></div>';
                    }).join('') + '</div>';
            } else {
                let cur = myTitle();
                html += '<div style="font-size:12px; color:#777; margin-bottom:6px;">戴上以后名字上面会显示。现在有 ' + coinBadgeHtml(coinsShow(), 14) + '</div>';
                html += '<div style="max-height:52vh; overflow-y:auto; text-align:left;">' +
                    '<div style="display:flex; align-items:center; padding:6px 4px; border-top:1px solid #eee;"><span style="flex:1; font-size:13px; color:#999;">不戴</span>' +
                    (cur ? '<button onclick="titleWear(null)" style="margin:0; padding:4px 10px; font-size:12px; background:#90a4ae; color:#fff; border:none;">摘掉</button>' : '<span style="font-size:12px; color:#66bb6a;">✓</span>') + '</div>' +
                    Object.keys(TITLES).map(function (k) {
                        let T = TITLES[k], own = titleOwned(k), on = cur === k;
                        let right = on ? '<span style="font-size:12px; color:#66bb6a;">戴着</span>' :
                            own ? '<button onclick="titleWear(\'' + k + '\')" style="margin:0; padding:4px 10px; font-size:12px; background:#7e57c2; color:#fff; border:none;">戴上</button>' :
                                T.buy ? '<button onclick="titleBuy(\'' + k + '\')" style="margin:0; padding:4px 10px; font-size:12px; background:#e6a23c; color:#fff; border:none;">' + coinBadgeHtml(T.buy, 13) + '</button>' :
                                    T.night ? '<span style="font-size:11px; color:#9e9e9e;">猫盾追逃当追捕者累计抓 ' + NIGHT_CATCH_GOAL + ' 人送，' + Math.min(NIGHT_CATCH_GOAL, nightStatOf().catch) + '/' + NIGHT_CATCH_GOAL + '</span>' :
                                T.book ? '<span style="font-size:11px; color:#9e9e9e;">猫盾竞技加成图鉴点满送，' + perkBookLit() + '/' + BLAZE_PERKS.length + '</span>' :
                                    T.grant ? '<span style="font-size:11px; color:#9e9e9e;">' + T.grant + '</span>' :
                                    T.lad ? '<span style="font-size:11px; color:#9e9e9e;">猫盾竞技段位升到「' + LADDER_TIERS[T.lad].name + '」送</span>' :
                                    T.bz ? '<span style="font-size:11px; color:#9e9e9e;">' + BLAZE_CHARS[T.bz].name + '赢 ' + T.need + ' 场送，' + Math.min(T.need, blazeMasteryOf(T.bz).w) + '/' + T.need + '</span>' :
                                        '<span style="font-size:11px; color:#9e9e9e;">成就「' + ACH_LIST.filter(function (a) { return a.id === T.ach; })[0].name + '」送</span>';
                        return '<div style="display:flex; align-items:center; gap:8px; padding:6px 4px; border-top:1px solid #eee;">' +
                            '<span style="flex:1;"><span style="display:inline-block; padding:1px 8px; border-radius:9px; background:#263238; color:' + T.col + '; font-size:12px; font-weight:bold;">' + T.name + '</span></span>' + right + '</div>';
                    }).join('') + '</div>';
            }
            showSysModal('成就', html, [{ label: '关闭' }]);
        }

        // ══════════════ 商店：宠物 / 表情 / 角色 ══════════════
        // 宠物养成走「你陪它过了多少天」：每个自然日只要开一局就 +1 天。
        // 天数到阈值就进化，模型和加成一起换。加成刻意压得很小，
        // 一张数值卡就是 +100 血 / +20 伤，宠物满级也就一张卡的零头。
        const SHOP_PETS = {
            bud: {
                name: '小芽', price: 30, css: '#7cb342', shape: 'sphere',
                stages: [
                    { day: 0, label: '幼芽', hp: 10, dmg: 1, scale: 0.8 },
                    { day: 3, label: '抽条', hp: 25, dmg: 2, scale: 1.0 },
                    { day: 7, label: '成株', hp: 45, dmg: 4, scale: 1.25 }
                ]
            },
            ember: {
                name: '小火苗', price: 30, css: '#ef6c00', shape: 'cone',
                stages: [
                    { day: 0, label: '火星', hp: 5, dmg: 2, scale: 0.8 },
                    { day: 3, label: '小焰', hp: 10, dmg: 4, scale: 1.0 },
                    { day: 7, label: '太阳', hp: 20, dmg: 7, scale: 1.25 }
                ]
            },
            pebble: {
                name: '石子', price: 30, css: '#78909c', shape: 'box',
                stages: [
                    { day: 0, label: '碎石', hp: 20, dmg: 0, scale: 0.8 },
                    { day: 3, label: '顽石', hp: 45, dmg: 1, scale: 1.0 },
                    { day: 7, label: '巨石', hp: 80, dmg: 2, scale: 1.25 }
                ]
            },
            iron: {
                name: '铁球', price: 25, css: '#8d6e63', shape: 'box',
                fixed: true,
                stages: [
                    { day: 0, label: '固定', hp: 30, dmg: 3, scale: 1.0 }
                ]
            },
            spark: {
                name: '灵光', price: 45, css: '#26c6da', shape: 'octa',
                stages: [
                    { day: 0, label: '微光', hp: 8, dmg: 1, scale: 0.7 },
                    { day: 5, label: '亮光', hp: 20, dmg: 3, scale: 1.0 },
                    { day: 12, label: '极光', hp: 40, dmg: 6, scale: 1.3 }
                ]
            }
        };

        // 表情只改脸，不影响任何数值
        // 「默认」就是游戏里猫盾本来那张脸（圆点眼 + 半涂实的嘴），原来商店里写"默认"的那张
        // 跟游戏里的脸根本不是一张，而且选了哪张都只贴到猫盾竞技宠物身上，角色本身一直是猫盾脸——
        // 所以"换了没用"。现在选哪张，你在所有模式里的身体就贴哪张，联机别人也看得到。
        const SHOP_FACES = {
            cat: { name: '默认', price: 0, special: 'cat' },
            normal: { name: '乖巧', price: 0, eyes: 'dot', mouth: 'line' },
            happy: { name: '开心', price: 15, eyes: 'arc', mouth: 'smile' },
            angry: { name: '生气', price: 15, eyes: 'slant', mouth: 'frown' },
            blank: { name: '发呆', price: 15, eyes: 'big', mouth: 'o' },
            smug: { name: '得意', price: 25, eyes: 'wink', mouth: 'smirk' },
            cry: { name: '哭', price: 25, eyes: 'tear', mouth: 'frown' },
            // 商店买不到：猫盾追逃逃出 10 次解锁（lock）
            glow: { name: '发光眼', price: 0, lock: 'escape', eyes: 'glow', mouth: 'smirk' }
        };

        function shopState() {
            if (!gState.shop) gState.shop = { pets: {}, faces: { cat: 1, normal: 1 }, pet: null, face: 'cat', faceV2: 1, petDays: {}, lastDay: '' };
            let sh = gState.shop;
            if (!sh.pets) sh.pets = {};
            if (!sh.faces) sh.faces = { cat: 1, normal: 1 };
            sh.faces.cat = 1;
            // 老存档里"默认"指的是 normal，而且当时换脸根本没生效——统一回到真正的默认脸
            if (!sh.faceV2) { if (!sh.face || sh.face === 'normal') sh.face = 'cat'; sh.faceV2 = 1; }
            if (!sh.petDays) sh.petDays = {};
            if (!sh.face || !SHOP_FACES[sh.face]) sh.face = 'cat';
            if (!sh.petFace || !SHOP_FACES[sh.petFace]) sh.petFace = 'normal';   // 宠物原来一直是这张
            return sh;
        }

        function gemsOf() { return coinsOf(); }   // 宠物/表情/皮肤用的也是猫盾币，跟别的花销共用一个池子

        // 每个自然日第一次开局，给当前带着的宠物记一天
        function shopTickDay() {
            let sh = shopState();
            let today = new Date().toISOString().slice(0, 10);
            if (sh.lastDay === today) return;
            sh.lastDay = today;
            if (sh.pet) sh.petDays[sh.pet] = (sh.petDays[sh.pet] || 0) + 1;
            saveProgress();
        }

        // 当前宠物走到哪一阶段了
        function petStage(key) {
            let def = SHOP_PETS[key]; if (!def) return null;
            let days = (shopState().petDays[key] || 0);
            let st = def.stages[0];
            def.stages.forEach(function (q) { if (days >= q.day) st = q; });
            return { def: def, st: st, days: days };
        }

        function petBonus() {
            let sh = shopState();
            if (!sh.pet) return { hp: 0, dmg: 0 };
            let p = petStage(sh.pet);
            return p ? { hp: p.st.hp, dmg: p.st.dmg } : { hp: 0, dmg: 0 };
        }

        function openShop() { shopState(); shopTab(gState.shopTab || 'pet'); nav('screen-shop'); }

        function shopTab(t) {
            gState.shopTab = t;
            ['pet', 'face', 'char', 'skin'].forEach(function (k) {
                let b = document.getElementById('shop-tab-' + k);
                if (b) { b.style.background = (k === t) ? '#e6a23c' : ''; b.style.color = (k === t) ? '#fff' : ''; }
            });
            let w = document.getElementById('shop-wallet');
            if (w) w.innerHTML = coinBadgeHtml(coinsShow(), 22);
            let el = document.getElementById('shop-body'); if (!el) return;
            if (t === 'pet') el.innerHTML = shopPetHtml();
            else if (t === 'face') el.innerHTML = shopFaceHtml();
            else if (t === 'skin') el.innerHTML = shopSkinHtml();
            else el.innerHTML = shopCharHtml();
        }

        function shopRow(inner) {
            return '<div style="background:#eee; border-radius:6px; padding:9px 11px; margin-bottom:7px; text-align:left;">' + inner + '</div>';
        }

        // 商店里每只宠物的小图，轻轻上下飘
        function shopPetSvg(k, size) {
            let eyes = function (y, c) { return '<circle cx="15" cy="' + y + '" r="2.2" fill="' + (c || '#263238') + '"/><circle cx="25" cy="' + y + '" r="2.2" fill="' + (c || '#263238') + '"/>'; };
            let body = '';
            if (k === 'bud') body = '<path d="M20 12 C20 6 16 4 12 5 C12 9 15 12 20 12 Z" fill="#9ccc65" stroke="#33691e" stroke-width="1"/><path d="M20 12 C20 7 24 5 28 6 C28 10 25 12 20 12 Z" fill="#7cb342" stroke="#33691e" stroke-width="1"/><circle cx="20" cy="24" r="12" fill="#7cb342" stroke="#33691e" stroke-width="1.2"/><ellipse cx="15" cy="19" rx="3.4" ry="2.2" fill="rgba(255,255,255,.4)"/>' + eyes(24) + '<path d="M17 29 Q20 31.5 23 29" fill="none" stroke="#263238" stroke-width="1.2" stroke-linecap="round"/>';
            else if (k === 'ember') body = '<path d="M20 3 C23 10 31 14 31 24 C31 32 26 36 20 36 C14 36 9 32 9 24 C9 18 13 15 14 10 C16 13 17 14 18 14 C18 10 19 7 20 3 Z" fill="#ef6c00" stroke="#bf360c" stroke-width="1.2"/><path d="M20 16 C22 20 26 22 26 27 C26 31 23 33 20 33 C17 33 14 31 14 27 C14 23 18 21 20 16 Z" fill="#ffca28"/>' + eyes(27) + '<path d="M18 31 Q20 32.6 22 31" fill="none" stroke="#263238" stroke-width="1.1" stroke-linecap="round"/>';
            else if (k === 'pebble') body = '<path d="M8 28 C6 20 10 12 18 10 C26 8 33 14 33 22 C33 30 28 34 20 34 C14 34 9 32 8 28 Z" fill="#90a4ae" stroke="#455a64" stroke-width="1.2"/><path d="M12 16 C14 13 18 12 21 12" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2" stroke-linecap="round"/><path d="M26 26 L29 22 M24 31 L28 29" stroke="#607d8b" stroke-width="1" stroke-linecap="round"/>' + eyes(23) + '<path d="M17 28 Q20 30 23 28" fill="none" stroke="#263238" stroke-width="1.2" stroke-linecap="round"/>';
            else if (k === 'iron') body = '<circle cx="20" cy="23" r="12.5" fill="#6d4c41" stroke="#3e2723" stroke-width="1.2"/><ellipse cx="15.5" cy="18" rx="4" ry="2.6" fill="rgba(255,255,255,.35)"/><path d="M8 23 H32 M20 10.5 V35.5" stroke="#4e342e" stroke-width="1"/><circle cx="14" cy="28" r="1.3" fill="#a1887f"/><circle cx="27" cy="28" r="1.3" fill="#a1887f"/><circle cx="27" cy="18" r="1.3" fill="#a1887f"/><circle cx="20" cy="7" r="3.4" fill="none" stroke="#9e9e9e" stroke-width="1.8"/>';
            else body = '<path d="M20 3 L32 20 L20 37 L8 20 Z" fill="#26c6da" stroke="#00838f" stroke-width="1.2"/><path d="M20 3 L26 20 L20 37 L14 20 Z" fill="#80deea"/><path d="M8 20 H32" stroke="#00838f" stroke-width="1"/><path d="M13 14 L17 10" stroke="rgba(255,255,255,.8)" stroke-width="1.6" stroke-linecap="round"/><path d="M33 8 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2 Z" fill="#fff59d"/>' + eyes(21, '#004d40');
            return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 40 40" style="flex:none"><g>' + body + '<animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="2.2s" repeatCount="indefinite"/></g></svg>';
        }

        function shopPetHtml() {
            let sh = shopState();
            let out = '<div style="font-size:12px; color:#888; margin-bottom:8px; text-align:left;">' +
                '跟着你飞，加一点生命和伤害。每天玩一局它就长大一天，够天数会进化。</div>';
            Object.keys(SHOP_PETS).forEach(function (k) {
                let d = SHOP_PETS[k], owned = !!sh.pets[k], on = sh.pet === k;
                let p = petStage(k);
                if (d.fixed) {
                    let f = d.stages[0];
                    out += shopRow(
                        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                        '<span style="display:flex; align-items:center; gap:8px;">' + shopPetSvg(k, 38) + '<b style="color:' + d.css + ';">' + d.name + '</b></span>' +
                        (owned
                            ? '<button onclick="shopEquipPet(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:' + (on ? '#5cb85c' : '#999') + '; color:#fff; border:none;">' + (on ? '使用中' : '装备') + '</button>'
                            : '<button onclick="shopBuyPet(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:#e6a23c; color:#fff; border:none;">' + coinBadgeHtml(d.price, 14) + '</button>') +
                        '</div>' +
                        '<div style="font-size:11px; color:#666; margin-top:4px;">生命 +' + f.hp + '、伤害 +' + f.dmg + '，不会进化。</div>');
                    return;
                }
                let stageTxt = d.stages.map(function (q) {
                    let cur = (q === p.st) && owned;
                    return '<span style="color:' + (cur ? d.css : '#aaa') + ';">' +
                        q.label + ' · ' + q.day + '天 · 生命+' + q.hp + ' 伤害+' + q.dmg + '</span>';
                }).join(' → ');
                out += shopRow(
                    '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                    '<span style="display:flex; align-items:center; gap:8px;">' + shopPetSvg(k, 38) + '<b style="color:' + d.css + ';">' + d.name + '</b></span>' +
                    (owned
                        ? '<button onclick="shopEquipPet(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:' + (on ? '#5cb85c' : '#999') + '; color:#fff; border:none;">' + (on ? '使用中' : '装备') + '</button>'
                        : '<button onclick="shopBuyPet(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:#e6a23c; color:#fff; border:none;">' + coinBadgeHtml(d.price, 14) + '</button>') +
                    '</div>' +
                    '<div style="font-size:11px; color:#666; margin-top:4px; line-height:1.6;">' + stageTxt + '</div>' +
                    (owned ? '<div style="font-size:11px; color:#999; margin-top:2px;">已陪伴 ' + p.days + ' 天 · 当前 ' + p.st.label + '</div>' : ''));
            });
            if (sh.pet) out += '<button onclick="shopEquipPet(null)" style="width:100%; background:#999; color:#fff; border:none; font-size:12px;">不带宠物</button>';
            return out;
        }

        // 表情分两份：角色戴的、宠物戴的，各选各的（原来只有一份，而且只贴在宠物上）。
        // 上面放一张预览——游戏里镜头都在身后，自己的脸平时看不见，得在这儿能看到换上是什么样。
        let shopFaceTarget = 'me';
        function shopFaceHtml() {
            let sh = shopState();
            let pet = shopFaceTarget === 'pet';
            let cur = pet ? sh.petFace : sh.face;
            let seg = function (t, label) {
                let on = shopFaceTarget === t;
                return '<button onclick="shopFaceTarget=\'' + t + '\'; shopTab(\'face\')" style="flex:1; margin:0; padding:6px 0; font-size:13px; border:none; border-radius:6px; background:' +
                    (on ? '#546e7a' : '#eceff1') + '; color:' + (on ? '#fff' : '#555') + ';">' + label + '</button>';
            };
            let out = '<div style="display:flex; gap:10px; align-items:center; margin-bottom:10px;">' +
                '<img src="' + shopFacePreviewImg() + '" style="width:84px; height:96px; border-radius:8px; background:#dfe8ee; flex-shrink:0;">' +
                '<div style="flex:1; text-align:left;"><div style="display:flex; gap:6px; margin-bottom:6px;">' + seg('me', '角色的脸') + seg('pet', '宠物的脸') + '</div>' +
                '<div style="font-size:12px; color:#888; line-height:1.5;">' +
                (pet ? (sh.pet ? '宠物跟着你的时候戴这张。' : '还没有宠物，先去「宠物」买一只。') : '所有模式里你都戴这张，别人也看得到。') +
                '</div></div></div>';
            Object.keys(SHOP_FACES).forEach(function (k) {
                let d = SHOP_FACES[k], owned = (d.price === 0 && !d.lock) || !!sh.faces[k], on = cur === k;
                out += shopRow(
                    '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                    '<span style="display:flex; align-items:center; gap:8px;"><b style="display:inline-block; width:3em;">' + d.name + '</b><img src="' + facePreview(k) + '" ' +
                    'style="width:34px; height:34px; vertical-align:middle; background:#cfd8dc; border-radius:6px;"></span>' +
                    (owned
                        ? '<button onclick="shopEquipFace(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:' + (on ? '#5cb85c' : '#999') + '; color:#fff; border:none;">' + (on ? '使用中' : '换上') + '</button>'
                        : d.lock ? '<span style="font-size:11px; color:#9e9e9e;">猫盾追逃逃出 ' + NIGHT_ESC_GOAL + ' 次解锁，' + Math.min(NIGHT_ESC_GOAL, nightStatOf().esc) + '/' + NIGHT_ESC_GOAL + '</span>'
                        : '<button onclick="shopBuyFace(\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:#e6a23c; color:#fff; border:none;">' + coinBadgeHtml(d.price, 14) + '</button>') +
                    '</div>');
            });
            return out;
        }
        // 预览图：角色 = 开始页那只猫盾（身体颜色跟皮肤走）；宠物 = 一个圆球。脸直接用游戏里那张贴图。
        function shopFacePreviewImg() {
            let sh = shopState();
            let cv = document.createElement('canvas'); cv.width = 168; cv.height = 192;
            let g = cv.getContext('2d');
            let pet = shopFaceTarget === 'pet';
            let face = faceCanvas(pet ? sh.petFace : sh.face);
            if (pet) {
                let st = sh.pet ? petStage(sh.pet) : null;
                g.fillStyle = st ? st.def.css : '#b0bec5';
                g.beginPath(); g.arc(84, 104, 58, 0, Math.PI * 2); g.fill();
                g.drawImage(face, 34, 50, 100, 100);
            } else {
                let c = mySkinColor(0x66bb6a);
                g.fillStyle = '#' + c.toString(16).padStart(6, '0');
                g.beginPath();   // 两只尖耳朵 + 圆角身体
                g.moveTo(30, 70); g.lineTo(46, 22); g.lineTo(66, 58); g.lineTo(102, 58); g.lineTo(122, 22); g.lineTo(138, 70);
                g.lineTo(138, 164); g.quadraticCurveTo(138, 180, 122, 180); g.lineTo(46, 180); g.quadraticCurveTo(30, 180, 30, 164); g.closePath(); g.fill();
                g.drawImage(face, 42, 62, 84, 84);
            }
            try { return cv.toDataURL(); } catch (e) { return ''; }
        }

        // 商店里的小头像：直接把游戏里那张脸画出来，所见即所得
        function facePreview(k) {
            let cv = faceCanvas(k);
            try { return cv.toDataURL(); } catch (e) { return ''; }
        }

        // 猫盾竞技角色小图：猫头加一个本事的小徽章
        function shopCharSvg(k, css) {
            let w = '#fff', e = {
                bow: '<path d="M26 22 Q34 30 26 38" fill="none" stroke="#5d4037" stroke-width="2"/><path d="M26 30 H40" stroke="#5d4037" stroke-width="1.6"/><path d="M40 30 l-4 -2.4 v4.8 z" fill="#5d4037"/>',
                sword: '<path d="M38 20 L28 36" stroke="#cfd8dc" stroke-width="3.2" stroke-linecap="round"/><path d="M25 30 L33 36" stroke="#8d6e63" stroke-width="2.4"/><circle cx="27" cy="37" r="2" fill="#5d4037"/>',
                heal: '<path d="M33 24 v14 M26 31 h14" stroke="#e53935" stroke-width="4.4" stroke-linecap="round"/>',
                tank: '<path d="M33 21 L41 24 V32 C41 37 37 40 33 41 C29 40 25 37 25 32 V24 Z" fill="#90a4ae" stroke="#37474f" stroke-width="1.4"/><path d="M33 24 V38" stroke="#cfd8dc" stroke-width="1.4"/>',
                guard: '<path d="M33 40 C24 33 24 25 29 24 C31 24 33 26 33 27 C33 26 35 24 37 24 C42 25 42 33 33 40 Z" fill="#e91e63" stroke="#880e4f" stroke-width="1.2"/>',
                control: '<path d="M33 31 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0" fill="none" stroke="#00bcd4" stroke-width="2.2" stroke-linecap="round"/>',
                assassin: '<path d="M40 22 L28 36" stroke="#b0bec5" stroke-width="2.6" stroke-linecap="round"/><path d="M27 33 L31 38" stroke="#263238" stroke-width="3" stroke-linecap="round"/><path d="M24 24 L26 28 M22 28 L26 29" stroke="#78909c" stroke-width="1.4"/>',
                mage: '<path d="M33 20 L35.4 27 L43 27.4 L37 32 L39 39 L33 35 L27 39 L29 32 L23 27.4 L30.6 27 Z" fill="#ffd54f" stroke="#f57f17" stroke-width="1.2" stroke-linejoin="round"/>',
                shift: '<path d="M24 26 H38 M34 22 L39 26 L34 30 M42 36 H28 M32 32 L27 36 L32 40" fill="none" stroke="#26a69a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
                engineer: '<path d="M38 22 a5 5 0 0 0 -6 6 L25 36 a2.2 2.2 0 0 0 3 3 L35 31 a5 5 0 0 0 6 -6 l-3 3 -3 -1 -1 -3 Z" fill="#a1887f" stroke="#4e342e" stroke-width="1.2"/>',
                mirror: '<ellipse cx="33" cy="31" rx="7" ry="9" fill="#e3f2fd" stroke="#3949ab" stroke-width="2"/><path d="M29 26 L33 23" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M33 40 V43" stroke="#3949ab" stroke-width="2.4"/>'
            }[k] || '';
            return '<svg width="44" height="44" viewBox="0 0 44 44" style="flex:none"><path d="M5 20 L7 6 L15 12 Z M25 12 L33 6 L35 20 Z" fill="' + css + '" stroke="rgba(0,0,0,.3)" stroke-width="1"/><ellipse cx="20" cy="24" rx="15" ry="13" fill="' + css + '" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/><circle cx="14" cy="22" r="2" fill="#263238"/><circle cx="26" cy="22" r="2" fill="#263238"/><path d="M18 27 Q20 29 22 27" fill="none" stroke="#263238" stroke-width="1.2" stroke-linecap="round"/><circle cx="33" cy="31" r="10.5" fill="rgba(255,255,255,.88)" stroke="rgba(0,0,0,.2)" stroke-width="1"/>' + e + '</svg>';
        }

        function shopCharHtml() {
            let modes = [{ m: 'blaze', n: '猫盾竞技', list: BLAZE_ORDER, def: BLAZE_CHARS }];
            let out = '';
            modes.forEach(function (g) {
                out += '<div style="font-weight:bold; margin:6px 0 4px; text-align:left;">' + g.n + '</div>';
                g.list.forEach(function (k) {
                    let c = g.def[k], owned = charOwned(g.m, k);
                    out += shopRow(
                        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                        '<span style="display:flex; align-items:center; gap:8px;">' + shopCharSvg(k, c.css) + '<b style="color:' + c.css + ';">' + c.name + '</b></span>' +
                        (owned ? '<span style="font-size:12px; color:#5cb85c;">已拥有</span>'
                            : '<button onclick="shopBuyChar(\'' + g.m + '\',\'' + k + '\')" style="margin:0; font-size:12px; padding:4px 12px; background:#e6a23c; color:#fff; border:none;">' + coinBadgeHtml(COIN_PRICE, 14) + '</button>') +
                        '</div>' +
                        '<div style="font-size:11px; color:#666; margin-top:3px;">' + c.pas + '</div>');
                });
            });
            return out;
        }

        function shopSpend(n) {
            if (TEST_INFINITE_COINS) return true;
            if (coinsOf() < n) {
                showSysModal('猫盾币不够', '还差 ' + (n - coinsOf()) + ' 个。打一局 +3，赢了再 +4。', [{ label: '去打一局赚钱', color: '#5cb85c', onClick: function () { nav('screen-lobby'); selectGameMode('hunt'); } }, { label: '知道了' }]);
                return false;
            }
            gState.mcoin -= n; saveProgress(); return true;
        }

        function shopBuyPet(k) {
            let d = SHOP_PETS[k]; if (!d || !shopSpend(d.price)) return;
            let sh = shopState(); sh.pets[k] = 1; sh.pet = k;
            if (!sh.petDays[k]) sh.petDays[k] = 1;
            saveProgress(); shopTab('pet');
        }
        function shopEquipPet(k) { let sh = shopState(); sh.pet = k; saveProgress(); shopTab('pet'); }
        function shopBuyFace(k) {
            let d = SHOP_FACES[k]; if (!d || d.lock || !shopSpend(d.price)) return;
            let sh = shopState(); sh.faces[k] = 1; saveProgress();
            shopEquipFace(k);
        }
        function shopEquipFace(k) {
            let sh = shopState();
            if (SHOP_FACES[k] && SHOP_FACES[k].lock && !sh.faces[k]) return;
            if (shopFaceTarget === 'pet') sh.petFace = k; else sh.face = k;
            saveProgress(); shopTab('face');
        }
        function shopBuyChar(mode, k) { if (charBuy(mode, k)) { saveProgress(); shopTab('char'); } }

        // 加成卡分两类：
        //   func = 功能卡，改机制的（专属卡、放技能回血、玻璃大炮）—— 单数回合发
        //   stat = 数值卡，纯堆数字的（+生命 +攻击 +攻速…）—— 偶数回合发
        // max 表示整场最多能选几次，选满了就从列表里消失。
        const BLAZE_PERKS = [
            // ── 数值卡（偶数回合）：通用只剩生命和伤害，其余都是专属 ──
            { id: 'hp', kind: 'stat', label: '生命上限 +100', only: null },
            { id: 'dmg', kind: 'stat', label: '伤害 +20', only: null },
            { id: 'as', kind: 'stat', label: '攻速 +10%', only: 'bow' },
            { id: 'swordstun', kind: 'stat', label: '1 技能眩晕 +1 秒', only: 'sword' },
            { id: 'healpct2', kind: 'stat', label: '回血量 +10%', only: 'heal' },
            { id: 'tankmax', kind: 'stat', label: '每回合生命上限 ×1.2', only: 'tank' },
            { id: 'cut', kind: 'stat', label: '减伤 +10%', only: 'tank' },
            { id: 'lifesteal', kind: 'stat', label: '吸血 +15%', only: 'guard' },
            { id: 'ctrltime', kind: 'stat', label: '控制时长 +0.1 秒', only: 'control' },
            { id: 'invisatk', kind: 'stat', label: '隐身期间每秒攻击力 +5，现身后重置', only: 'assassin' },
            { id: 'shiftspeed', kind: 'stat', label: '位移结束后 2 秒内移速 +10%', only: 'shift' },
            { id: 'engtime', kind: 'stat', label: '建筑存在时间 +5 秒', only: 'engineer' },
            { id: 'mirblock', kind: 'stat', label: '格挡时长 +0.3 秒', only: 'mirror' },
            { id: 'cdr', kind: 'stat', label: '冷却缩减 +15%，数值卡这一路最多 60%', only: null },
            { id: 'speed', kind: 'stat', label: '移速 +15%', only: null, max: 1 },
            { id: 'critrate', kind: 'stat', label: '暴击率 +15%', only: null },
            { id: 'critpow', kind: 'stat', label: '暴击倍率 +0.5', only: null },
            { id: 'hppct', kind: 'stat', label: '生命上限 +15%', only: null },
            { id: 'dmgpct', kind: 'stat', label: '伤害 +15%', only: null },
            { id: 'cutuni', kind: 'stat', label: '减伤 +5%', only: null },
            { id: 'laserwide', kind: 'stat', label: '激光变宽 +6', only: 'mage' },
            // ── 功能卡（单数回合）──
            { id: 'healcast', kind: 'func', label: '放技能回 2% 最大生命', only: null, max: 1 },
            { id: 'glass', kind: 'func', label: '伤害 +40%，生命上限 −30%', only: null },
            { id: 'bowstack', kind: 'func', label: '被动层数上限 +3', only: 'bow' },
            { id: 'swordexec', kind: 'func', label: '2 技能命中额外 1% 最大生命伤害，并回等量血', only: 'sword' },
            { id: 'healpct', kind: 'func', label: '治疗量 +15%', only: 'heal' },
            { id: 'tankskill', kind: 'func', label: '技能额外造成 1% 最大生命伤害', only: 'tank' },
            { id: 'guarddash', kind: 'func', label: '闪身距离 +2 身位', only: 'guard' },
            { id: 'ctrlextra', kind: 'func', label: '技能附带 0.2% 最大生命的额外控制', only: 'control', max: 1 },
            { id: 'invisburst', kind: 'func', label: '爆发 ×1.5，隐身中及现身后 3 秒不能用爆发', only: 'assassin', max: 1 },
            { id: 'blinkfar', kind: 'func', label: '瞬移距离 +2 身位', only: 'mage' },
            { id: 'shiftback', kind: 'func', label: '移速 +20%，跑得越快，充能攒得越快', only: 'shift' },
            { id: 'engboom', kind: 'func', label: '炮台被打掉时爆炸，4 身位内 25 伤', only: 'engineer' },
            { id: 'mirwide', kind: 'func', label: '格挡成功时，眩晕和减速范围扩大到 5 身位，不只是打你的人', only: 'mirror' },
            // 通用功能卡（新增）
            { id: 'tough', kind: 'func', label: '生命上限 +30%，伤害 −20%', only: null, max: 1 },
            { id: 'winhp', kind: 'func', label: '每赢一局，生命上限 +100', only: null, max: 1 },
            { id: 'rage', kind: 'func', label: '生命低于 30% 时，造成的伤害 +50%', only: null, max: 1 },
            { id: 'execute', kind: 'func', label: '对生命低于 25% 的敌人伤害 +60%', only: null, max: 1 },
            { id: 'tenacity', kind: 'func', label: '受到的眩晕、定身时长减半', only: null, max: 1 },
            { id: 'regen', kind: 'func', label: '5 秒没挨打后，每秒回 3% 最大生命', only: null, max: 1 },
            { id: 'backstab', kind: 'func', label: '从背后打人伤害 +50%', only: null, max: 1 },
            { id: 'windmg', kind: 'func', label: '每赢一局，伤害 +50', only: null, max: 1 },
            { id: 'crit', kind: 'func', label: '暴击率 +30%，暴击基础 1.5 倍', only: null, max: 1 },
            { id: 'critdmg', kind: 'func', label: '暴击倍率 1.5 倍 → 2 倍', only: null, max: 1 },
            { id: 'critheal', kind: 'func', label: '暴击时 30% 概率回 20% 最大生命', only: null, max: 1 },
            {
                id: 'critswap2', kind: 'func', only: null,
                label: '暴击倍率 + 暴击率 × 1.0，常驻，后面涨暴击率也算'
            },
            { id: 'fullhp', kind: 'func', label: '对生命高于 90% 的敌人伤害 +40%', only: null, max: 1 },
            { id: 'skillup', kind: 'func', label: '技能伤害 +30%，普攻不吃', only: null, max: 1 },
            { id: 'bulk', kind: 'func', label: '生命上限 +200，移速 −10%', only: null, max: 1 },
            { id: 'hpdmg', kind: 'func', label: '每 100 点最大生命，伤害 +5', only: null, max: 1 },
            {
                id: 'dmgcd', kind: 'func', only: null, max: 1,
                label: '固定伤害加成每 10 点，冷却缩减 +5%，最多 +30%'
            },
            {
                id: 'atkcdr', kind: 'func', only: null, max: 1,
                label: '冷却缩减的一半也作用于普攻，最多 −30%'
            },
            { id: 'lifecd', kind: 'func', label: '生命上限 −20%，冷却缩减 +20%', only: null, max: 1 },
            { id: 'armor', kind: 'func', label: '受到的伤害 −15%', only: null },
            { id: 'bastion', kind: 'func', label: '生命高于 80% 时，减伤 +25%', only: null },
            { id: 'triple', kind: 'func', label: '每第 3 次普攻命中，伤害 ×2', only: null },
            { id: 'surge', kind: 'func', label: '技能命中后，下一次普攻伤害 +50%', only: null },
            { id: 'opener', kind: 'func', label: '每局开场 10 秒内，伤害 +30%', only: null },
            { id: 'endure', kind: 'func', label: '本局每过 30 秒，伤害 +10', only: null },
            { id: 'refund', kind: 'func', label: '命中敌人时，所有技能冷却 −0.3 秒', only: null },
            { id: 'dslow', kind: 'func', label: '命中的敌人 3 秒内移速 −30%', only: null },
            { id: 'dwound', kind: 'func', label: '命中的敌人 4 秒内受到的治疗减半', only: null },
            { id: 'dweak', kind: 'func', label: '命中的敌人 3 秒内造成的伤害 −25%', only: null },
            { id: 'gale', kind: 'func', label: '移速 +40%，但生命上限 −25%', only: null, max: 3 },
            { id: 'lastone', kind: 'func', label: '队友全部阵亡时，伤害 +120%、减伤 +30%', only: null },
            { id: 'lucky', kind: 'func', label: '随机获得另外一张牌，且效果 ×1.5', only: null }
        ];

        // 回合数直接由比分推出来：打了几局 = 双方得分之和，当前是第 (和+1) 局。
        // 之前 round 是自己单独 ++ 的，跳过回合和开局那次都会让它跟比分对不上。
        function blazeRoundNo() { return blaze ? (blaze.score[0] + blaze.score[1] + 1) : 1; }

        // 单数回合给功能卡，偶数回合给数值卡。
        // ── 加成图鉴（M5）──
        // 63 张加成卡：出现在你的三选一（或乱斗货架）里就点亮，不用选；没出现过显示问号。
        // 每张记：选过几次，选了赢了几次（选过这张的那一整场赢了算一次）。全部点亮送称号「竞技百科」。
        function perkBookState() {
            if (!gState.perkBook || typeof gState.perkBook !== 'object') gState.perkBook = { seen: {}, pick: {}, win: {} };
            ['seen', 'pick', 'win'].forEach(function (k) { if (!gState.perkBook[k]) gState.perkBook[k] = {}; });
            return gState.perkBook;
        }
        function perkBookLit() { let b = perkBookState(); return BLAZE_PERKS.filter(function (o) { return b.seen[o.id]; }).length; }
        function perkBookSee(list) {
            if (gState.tutorial) return;
            let b = perkBookState(), fresh = 0;
            (list || []).forEach(function (o) { if (o && o.id && !b.seen[o.id]) { b.seen[o.id] = 1; fresh++; } });
            if (!fresh) return;
            if (perkBookLit() >= BLAZE_PERKS.length) {
                if (!gState.titles) gState.titles = {};
                if (!gState.titles.bzbook) {
                    gState.titles.bzbook = 1;
                    setTimeout(function () { blazeFlash('解锁称号「竞技百科」'); sfxChime(2); }, 1800);
                    roomHello();
                }
            }
            saveProgress();
        }
        function perkBookPick(id) {
            if (gState.tutorial) return;
            let b = perkBookState();
            b.seen[id] = 1; b.pick[id] = (b.pick[id] || 0) + 1;
            if (blaze) { blaze.bookPicks = blaze.bookPicks || {}; blaze.bookPicks[id] = 1; }
            saveProgress();
        }
        function perkBookEnd(won) {
            if (!blaze || !blaze.bookPicks) return;
            if (won) { let b = perkBookState(); Object.keys(blaze.bookPicks).forEach(function (id) { b.win[id] = (b.win[id] || 0) + 1; }); saveProgress(); }
            blaze.bookPicks = null;
        }
        function openPerkBook() {
            let b = perkBookState();
            let cells = BLAZE_PERKS.map(function (o) {
                if (!b.seen[o.id]) {
                    return '<div style="background:#eceff1; border-radius:6px; padding:8px 6px; text-align:center; color:#b0bec5; font-size:20px;">？</div>';
                }
                let tag = o.only ? '<span style="font-size:10px; color:#fff; background:' + BLAZE_CHARS[o.only].css + '; border-radius:3px; padding:0 4px; margin-right:4px;">' + BLAZE_CHARS[o.only].name + '</span>' : '';
                return '<div style="background:#fff8e1; border:1px solid #ffe082; border-radius:6px; padding:6px 7px; text-align:left;">' +
                    '<div style="font-size:12px; color:#444; line-height:1.4;">' + tag + o.label + '</div>' +
                    '<div style="font-size:11px; color:#999; margin-top:3px;">选过 ' + (b.pick[o.id] || 0) + ' 次 · 选了赢了 ' + (b.win[o.id] || 0) + ' 次</div></div>';
            }).join('');
            showSysModal('加成图鉴 ' + perkBookLit() + '/' + BLAZE_PERKS.length,
                '<div style="font-size:12px; color:#777; margin-bottom:6px;">在选加成时出现过的卡会点亮，全点亮有称号。</div>' +
                '<div style="max-height:56vh; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px;">' + cells + '</div>',
                [{ label: '关闭', color: '#666' }]);
        }

        function blazePerkKindFor(round) { return (round % 2 === 1) ? 'func' : 'stat'; }

        // 这些常量是门槛、周期或计数，随机强化卡不能拿它们乘 1.5
        const BLAZE_NO_SCALE = {
            perkDrawN: 1, perkRerolls: 1, perkNoRepeat: 1, perkPickTime: 1,
            critMulBase: 1, perkTripleEvery: 1, perkHpDmgPer: 1, perkDmgCdPer: 1,
            perkEndurePer: 1, perkOpenerT: 1, perkBastionAt: 1, perkExecPct: 1,
            perkRagePct: 1, perkFullHpAt: 1, perkRegenDelay: 1, perkLuckyMul: 1,
        };

        // 某张牌在某个人身上的强度倍率。常驻类的牌（护甲、三连、持久……）
        // 是在结算时现算的，选牌那一刻放大常量对它们没用，得靠这个。
        function blazePk(a, id, key) {
            return BLAZE[key] * ((a && a.perkMul && a.perkMul[id]) || 1);
        }

        // 这张牌最多能选几次：功能卡一律只能选一次，数值卡默认不限。
        function blazePerkMax(o) {
            if (o.max) return o.max;
            return o.kind === 'func' ? 1 : Infinity;
        }

        function blazePerkOptions(a) {
            let kind = blazePerkKindFor(blazeRoundNo());
            let list = BLAZE_PERKS.filter(function (o) {
                if (o.kind !== kind) return false;
                if (o.only && o.only !== a.key) return false;
                if ((a.perkCount[o.id] || 0) >= blazePerkMax(o)) return false;   // 选满了就不再出现
                if (o.avail && !o.avail(a)) return false;                        // 现在用不上的也不发
                return true;
            });
            // 功能卡有可能被选光（比如没有专属卡的角色），那就退回数值卡，免得没得选
            if (!list.length) {
                list = BLAZE_PERKS.filter(function (o) {
                    if (o.kind !== 'stat') return false;
                    if (o.only && o.only !== a.key) return false;
                    if ((a.perkCount[o.id] || 0) >= blazePerkMax(o)) return false;
                    if (o.avail && !o.avail(a)) return false;
                    return true;
                });
            }
            return list;
        }

        // 从符合条件的池子里随机发几张。抽完存在 a.perkDraw 上，
        // 这样界面重画、倒计时刷新都不会换牌 —— 每回合就这一手。
        function blazePerkDraw(a) {
            if (a.perkDraw && a.perkDraw.length) return a.perkDraw;
            let all = blazePerkOptions(a);
            // 最近几手发过的先排除掉。池子不够开这么多张的话，
            // 就从最老的那一手开始放宽，实在不够再允许重复。
            let hist = a.perkSeen || [];
            let pool = [];
            for (let skip = 0; skip <= hist.length; skip++) {
                let ban = {};
                hist.slice(skip).forEach(function (g) { g.forEach(function (id) { ban[id] = 1; }); });
                pool = all.filter(function (o) { return !ban[o.id]; });
                if (pool.length >= BLAZE.perkDrawN) break;
            }
            if (!pool.length) pool = all.slice(); else pool = pool.slice();

            let out = [];
            for (let i = 0; i < BLAZE.perkDrawN && pool.length; i++) {
                out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
            }
            a.perkSeen = hist.concat([out.map(function (o) { return o.id; })]).slice(-BLAZE.perkNoRepeat);
            a.perkDraw = out;
            if (a.isPlayer) perkBookSee(out);
            return out;
        }

        // 「奇遇」本身不给数值：选中它等于当场再抽一张，抽到的那张效果 ×1.5。
        // 抽的结果由拥有这个角色的那台机器掷，掷完广播出去，四边才对得上。
        function blazeRollLucky(a) {
            let pool = blazePerkOptions(a).filter(function (o) { return o.id !== 'lucky'; });
            if (!pool.length) return null;
            return pool[Math.floor(Math.random() * pool.length)].id;
        }

        function blazeTakeLucky(a, rolled) {
            a.perkCount['lucky'] = (a.perkCount['lucky'] || 0) + 1;
            if (rolled) blazeApplyPerk(a, rolled, BLAZE.perkLuckyMul);
        }

        // 买到/拿到一张牌并广播。「奇遇」（lucky）不能直接 blazeApplyPerk——它在 blazeApplyPerkBody 里没有分支，
        // 直接套等于白花钱；要先随机抽一张别的牌再按 ×1.5 套上（跟局间选牌那条路一样）。（B2，重做夜间 PR #12）
        function blazeApplyPerkNet(a, id) {
            if (blaze && a === blaze.me) perkBookPick(id);
            if (id === 'lucky') {
                let rolled = blazeRollLucky(a);
                blazeTakeLucky(a, rolled);
                blazeNetEv({ ev: 'perk', i: a.idx, id: 'lucky', r: rolled });
            } else {
                blazeApplyPerk(a, id);
                blazeNetEv({ ev: 'perk', i: a.idx, id: id });
            }
        }

        function blazeLuckyLabel(rolled) {
            let o = BLAZE_PERKS.filter(function (q) { return q.id === rolled; })[0];
            return o ? o.label : '什么都没抽到';
        }

        // 换一批：把这三张丢掉重抽。每回合的次数有限，用完按钮就没了。
        // 乱斗的卡池：只有功能卡（改机制的），一张数值卡都不放 ——
        // 想变强就去拿机制，不是靠堆数字。每张只能拿一次。
        // 开关型的卡（放技能回血、荆棘那一类）复选没有意义，拿过就不再发；
        // 其余加数值的卡在乱斗里都能反复拿。
        const BLAZE_ONCE = {
            healcast: 1, winhp: 1, rage: 1, execute: 1, tenacity: 1, regen: 1, backstab: 1,
            windmg: 1, critheal: 1, fullhp: 1, hpdmg: 1, dmgcd: 1, atkcdr: 1, armor: 1,
            bastion: 1, triple: 1, surge: 1, opener: 1, endure: 1, refund: 1,
            dslow: 1, dwound: 1, dweak: 1, lastone: 1, lucky: 1
        };



        // 乱斗里彻底没意义的牌：这两张都是按「赢了几局」算的，
        // 而乱斗压根没有回合，拿了等于白拿。
        // opener（先锋）在乱斗里也没意思：一局 8 分钟、死了就复活，
        // 「开场十秒」这个窗口太碎，拿了基本用不上。
        const BLAZE_FFA_DEAD = { winhp: 1, windmg: 1, opener: 1 };

        function blazeFfaPrice(o) {
            return o.kind === 'func' ? BLAZE.ffaPriceFunc : BLAZE.ffaPriceStat;
        }

        // 货架一次只上一种：买完一件就换另一种，功能 / 数值来回倒
        function blazeFfaKind() { return blaze.ffaShopKind || 'func'; }

        function blazeFfaPool(a, kind) {
            kind = kind || blazeFfaKind();
            return BLAZE_PERKS.filter(function (o) {
                if (o.kind !== kind) return false;
                if (BLAZE_FFA_DEAD[o.id]) return false;
                // 单排没有队友，「队友全死了」这个条件永远成立，等于白送
                if (o.id === 'lastone' && !blaze.ffaDuo) return false;
                if (o.only && o.only !== a.key) return false;
                if (BLAZE_ONCE[o.id] && (a.perkCount[o.id] || 0) >= 1) return false;
                if (o.avail && !o.avail(a)) return false;
                return true;
            });
        }

        // 商店货架：上架 3 件，同一种卡。锁住的那几件不参与刷新，一直留着。
        function blazeFfaDraw() {
            if (blaze.ffaDraw && blaze.ffaDraw.length) return blaze.ffaDraw;
            let out = [];
            let pool = blazeFfaPool(blaze.me);
            while (out.length < BLAZE.ffaShopN && pool.length) {
                out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
            }
            blaze.ffaDraw = out;
            perkBookSee(out);
            return out;
        }

        // 金箱给的免费 5 选 1：单独一手牌，从两种卡里一起抽
        function blazeFfaFreeDraw() {
            if (blaze.ffaFree && blaze.ffaFree.length) return blaze.ffaFree;
            let pool = blazeFfaPool(blaze.me, 'func').concat(blazeFfaPool(blaze.me, 'stat'));
            let out = [];
            for (let i = 0; i < BLAZE.ffaGoldPickN && pool.length; i++) {
                out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
            }
            blaze.ffaFree = out;
            perkBookSee(out);
            return out;
        }

        function blazeFfaFreePick(id) {
            if (!blaze || !blaze.ffa || (blaze.ffaFreeN || 0) <= 0) return;
            blaze.ffaFreeN--;
            blaze.ffaFree = null;
            blazeApplyPerkNet(blaze.me, id);
            blazeFfaCardRender();
        }

        // 任选一张：整个卡池摊开随便挑，但要一大笔钱
        function blazeFfaCustomToggle() {
            blaze.ffaCustom = !blaze.ffaCustom;
            blazeFfaCardRender();
        }

        function blazeFfaCustomPick(id) {
            if (!blaze || !blaze.ffa) return;
            if (blaze.ffaMoney < BLAZE.ffaCustomPrice) {
                blazeFlash('钱不够，任选要 ' + BLAZE.ffaCustomPrice + ''); return;
            }
            blaze.ffaMoney -= BLAZE.ffaCustomPrice;
            blaze.ffaCustom = false;
            blaze.ffaDraw = null;
            blazeApplyPerkNet(blaze.me, id);
            blazeFfaCardRender();
        }

        function blazeFfaRefreshCost() {
            return BLAZE.ffaRefreshBase + BLAZE.ffaRefreshStep * (blaze.ffaRefreshN || 0);
        }

        // 刷新：换一批货，越刷越贵。每次进账（每 30 秒）把价格重置回底价。
        function blazeFfaRefresh() {
            if (!blaze || !blaze.ffa || blaze.over) return;
            let cost = blazeFfaRefreshCost();
            if (blaze.ffaMoney < cost) { blazeFlash('钱不够刷新，要 ' + cost + ''); return; }
            blaze.ffaMoney -= cost;
            blaze.ffaRefreshN = (blaze.ffaRefreshN || 0) + 1;
            blaze.ffaDraw = null;
            blazeFfaCardRender();
        }

