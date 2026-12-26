        // ══════════════════════════════════════════════════════════
        //  猫盾工业（硬核模式 + 农场）· 第 1～2 阶段
        //  基地永久保留，每次出门远征一张新的开放地图，带东西回基地。设计稿在 docs/industry.md。
        //  这个文件只新增，不改别的模式：大厅按钮是运行时插进去的，selectGameMode / lobbyPrimaryStart 是包了一层，
        //  原来的函数照样调用。整个功能默认藏起来：IND_ENABLED 为 false 时，只有网址带 ?hcdebug=1（记在本机，?hcdebug=0 清掉）才看得到。
        //  存档单独放在浏览器的 IndexedDB（库 maodun_industry），不进主存档白名单，SAVE_VER 不动。
        //  第 1 阶段：隐藏入口、基地、远征地图（七种地貌、资源点、撤离点）、采集、撤离。
        //  第 2 阶段：世界规则（悠闲 / 硬核）、生存值（饱食、口渴、精力、体力、血量）、昼夜、床、种地、浇水、灶台（火候、燃料、做饭、烧开水、烧焦）。
        //  第 2.5 阶段：季节（一季 3 天，作物分季节，暖棚）、体温（气温、衣服、灶台和篝火取暖、下水冷）、工作台（衣服、篝火、暖棚）。
        //  第 2.8 阶段：动物（羊、牛、狗、猫）：远征里喂吃的就跟着你，撤离时一起回家；羊剪毛、牛挤奶，羊毛做毛衣帽围巾，牛奶喝或煮奶酪。
        //  第 3a 阶段（只给硬核）：冶炼（铜锌铁矿、黄铜、钢）、风箱（鼓风 1600°C）、刚出炉的锭是烫的（不拿钳子每秒扣血，泡水马上凉、放地上 30 秒凉）、钳子、铁稿、钢稿、配方查询。
        //  第 3b 阶段（只给硬核）：电。电池组（每节 1.5 V、180 U）、蒸汽发电机（灶台中火以上旁边 3 米，12 V 不限电量）、
        //  用电器（灯 6 V、水泵 12 V、电炉 24 V）、铜线一头接电源一头接用电器；电压超过额定直接炸（3 米内基地的东西都没了）。
        //  第 5 阶段（只给硬核）：压力。钢瓶（60 份，压力 = 份数 × (温度 + 273) ÷ 293，超 100 个大气压炸）、压缩机、二氧化碳、干冰、压力机出钻石、钻石稿。
        //  冬天的菜（悠闲硬核都有）：热汤（番茄汤、萝卜汤、白菜炖萝卜）吃了体温 +1.5°C 最多到 37；腌萝卜（萝卜 2 + 盐 1 + 玻璃瓶 1，吃完还瓶子）；悠闲也能烧玻璃瓶。
        //  第 4 阶段（只给硬核）：化学。灶台烧柴攒草木灰；沙子 + 草木灰 1000°C 出玻璃瓶（沙子单独要 1700°C）；电解槽（12 V）：
        //  水 ≥ 2 V 出 2 氢 1 氧，盐水 ≥ 3 V 出氢氧化钠、氢、氯，熔融盐（灶台 801°C 以上 3 米内）≥ 4 V 出钠和氯；
        //  气瓶放下就是放气：氢气碰到火（灶台开着、篝火 3 米内）就炸，氯气是毒气（45 秒，3 米内每秒扣 8 血）；元素表（拿到一种元素就点亮一格）。
        //  还没有：猫狗带到大厅当装饰（要改主游戏的宠物，以后和 Code 一起做）。
        // ══════════════════════════════════════════════════════════
        // 缩短通关时间（作者 11-29）：等的时间缩短。冒烟网址带 notut=1 时默认关，旧检查的秒数照旧；检查缩短时手动打开
        const IND_PACE = { on: !/[?&]notut\b/.test(location.search), cook: 2, el: 0.5, cap: 4, ore: 1.6, chem: 1.5 };
        function indOreMul() { return IND_PACE.on ? IND_PACE.ore : 1; }   // 第 2 批：矿露头多 60%，跑图的趟数少
        const IND_ENABLED = true;   // 任务 163：按钮对所有人显示，?hcdebug=1 只开调试函数
        const IND_DBG_KEY = 'TH_hcdebug';
        function indDebugRead() {
            let q = null;
            try { let m = /[?&]hcdebug=([01])(&|$)/.exec(location.search); if (m) q = m[1]; } catch (e) { }
            if (q === '1') { try { localStorage.setItem(IND_DBG_KEY, '1'); } catch (e) { } return true; }
            if (q === '0') { try { localStorage.removeItem(IND_DBG_KEY); } catch (e) { } return false; }
            try { return localStorage.getItem(IND_DBG_KEY) === '1'; } catch (e) { return false; }
        }
        let IND_DBG_CACHE = null;
        function indDebugOn() { if (IND_DBG_CACHE === null) IND_DBG_CACHE = indDebugRead(); return IND_DBG_CACHE; }
        function indVisible() { return IND_ENABLED || indDebugOn(); }

        // ── 数值（冒烟测试可以改小）──
        const IND_BELL_R = 30;
        const IND_PICK_HOLD = 1;
        const IND_AIM_COS = Math.cos(30 * Math.PI / 180);
        // 视野：白天看得到 80 米（雾），夜里 40 米；更远的资源点、动物、树不画
        const IND_VIEW = { day: 80, night: 40, margin: 6 };
        function indViewR(d) { if (d === undefined) d = indDark(); return (IND_VIEW.day - (IND_VIEW.day - IND_VIEW.night) * d) * (typeof graphicsViewMul === 'function' ? graphicsViewMul() : 1); }   // 任务 168：乘视野倍数，雾、地形块、树石、动物都跟着
        const IND_T = { extract: 3, pickR: 2.6, gateR: 2.2, exitR: 3, speed: 7, run: 1.6 };
        const IND_BASE = { x: 30, z: 22.5, x0: -30, x1: 30, z0: -22.5, z1: 22.5 };          // 基地半宽、半深（60 × 45 米）
        const IND_FIELD = { x0: -28, x1: -6, z0: -18, z1: 18, tile: 2 };   // 农田（基地左边），2 米一格
        const IND_MAP = 520, IND_K = 3, IND_ZOOM = Math.sqrt(3);   // 远征地图半宽（1040 × 1040 米，任务 92：面积约 3 倍）；数量 × IND_K，群系噪声放大 IND_ZOOM 倍（群系面积约 3 倍）
        const IND_BAG_SLOTS = 36, IND_STACK = 99, IND_CHEST_SLOTS = 30;   // 任务 146：基础背包 24 → 36 格；便宜量大的原料每格 200（物品自己的 stack），别的 99        // 背包 24 格，每格最多 99 个，同一种能占多格；新做的箱子 30 格，原来那个仓库箱不限
        const IND_EYE = 1.8;
        const IND_CAM = { back: 4.4, up: 1.2 };
        // 时间：一天 1200 秒（白天 900、夜里 300）；生存值按"每秒"算
        const IND_DAY = 1200; let IND_DUSK = 900;
        // 每周换规则（排名第一的玩法做深）：按周挑一条，开局改参数，退出还原
        const IND_WK_OLD = { ore: IND_PACE.ore, cook: IND_PACE.cook, dusk: 900 }, IND_WK = [{ k: 'ore', v: 3.2, t: '这周矿多一倍' }, { k: 'cook', v: 4, t: '这周炉子烧得快一倍' }, { k: 'dusk', v: 600, t: '这周天黑得早' }];
        function indWeekRule() { return IND_PACE.on ? IND_WK[weekNum() % IND_WK.length] : null; }
        function indWeekApply() { IND_PACE.ore = IND_WK_OLD.ore; IND_PACE.cook = IND_WK_OLD.cook; IND_DUSK = IND_WK_OLD.dusk; let r = indWeekRule(); if (!r) return null; if (r.k === 'dusk') IND_DUSK = r.v; else IND_PACE[r.k] = r.v; return r; }
        function indWeekReset() { IND_PACE.ore = IND_WK_OLD.ore; IND_PACE.cook = IND_WK_OLD.cook; IND_DUSK = IND_WK_OLD.dusk; }
        const IND_SEASON_DAYS = 3;
        const IND_SEASONS = [{ name: '春', t: 18 }, { name: '夏', t: 28 }, { name: '秋', t: 15 }, { name: '冬', t: -5 }];
        // 体温：等效气温 = 气温 + 衣服保暖 × 2.5；低于 15°C 慢慢变冷、高于 30°C 慢慢变热，每差 1 度每秒变 0.0015°C；不冷不热时每秒回 37°C 0.02
        const IND_BODY = { warmMul: 2.5, cold: 15, hot: 30, rate: 0.0015, back: 0.02, chill: 35, freeze: 33, sweat: 39, boil: 41, fireR: 4, fireHeat: 20, waterCold: 10, waterCool: 0.1, waterMin: 36 };
        const IND_SURV = { food: 2 / 60, water: 4 / 60, energy: 4 / 60, runEnergy: 2, nightOut: 3, sick: 60, sickWater: 3, stamDrain: 28, stamRegen: 16, tiredWalkDrain: 1.6, regen: 0.3, starveHp: 0.25, thirstHp: 1, coldHp: 0.5 };   // 任务 125：掉血速度按"最坏情况下跑到最近的水／撤离点的时间 × 2"定（饿 400 秒、渴 100 秒、冻 200 秒死）

        // ── 物品 ──
        // tool：稿子等级；eat：吃喝的效果 { f 饱食, w 口渴, sick 拉肚子概率, back 吃完还回来什么 }
        // 钢瓶：里面的气体写在物品名里（cyl:h2=20,o2=5 = 氢气 20 份、氧气 5 份），所以不同装法是不同的物品，能叠、能存档；
        // 压力 = 份数 × (温度 + 273) ÷ 293，温度就是它所在位置的温度（灶台上是灶台温度，别处 20°C）
        const IND_CYL_CAP = 60, IND_CYL_MAX_P = 100, IND_CYL_LIQ = 57, IND_CYL_GAS = { h2: '氢气', o2: '氧气', cl2: '氯气', co2: '二氧化碳' };
        function indCylParse(k) {
            if (k === 'cyl') return {};
            if (typeof k !== 'string' || k.indexOf('cyl:') !== 0) return null;
            let g = {}, tot = 0, ok = true;
            k.slice(4).split(',').forEach(function (p) {
                let m = /^(h2|o2|cl2|co2)=(\d{1,3})$/.exec(p);
                if (!m || g[m[1]] || +m[2] < 1) { ok = false; return; }
                g[m[1]] = +m[2]; tot += +m[2];
            });
            return ok && tot > 0 && tot <= IND_CYL_CAP ? g : null;
        }
        function indCylKey(g) {
            let parts = Object.keys(IND_CYL_GAS).filter(function (x) { return g[x] > 0; }).map(function (x) { return x + '=' + g[x]; });
            return parts.length ? 'cyl:' + parts.join(',') : 'cyl';
        }
        function indCylN(g) { let n = 0; Object.keys(g).forEach(function (x) { n += g[x]; }); return n; }
        function indCylP(g, T) { return indCylN(g) * ((T === undefined ? 20 : T) + 273) / 293; }
        function indCylLiquid(g) { return !!g.co2 && g.co2 === indCylN(g) && g.co2 > IND_CYL_LIQ; }   // 纯二氧化碳，20°C 下超过 57 个大气压就是液态
        function indCylName(g, T) {
            let n = indCylN(g); if (!n) return '钢瓶，空';
            let what = indCylLiquid(g) ? '液态二氧化碳 ' + g.co2 + ' 份' : Object.keys(IND_CYL_GAS).filter(function (x) { return g[x] > 0; }).map(function (x) { return IND_CYL_GAS[x] + ' ' + g[x]; }).join('、') + ' 份';
            return '钢瓶，' + what + '，' + Math.round(indCylP(g, T)) + ' 个大气压';
        }
        // 桶分材质：木桶（接水、挤奶、装汤，不能上火）、陶罐（能上火，每次用 1/10 碎掉）、铁桶、黄铜桶（能上火，不碎）。
        // 装了东西的桶记住材质：生水＝木桶（老档的桶都算木桶），生水@jar／@fe／@cu 是另外三种；用完还回同一种空桶
        const IND_MATS = { wood: { name: '木桶', empty: 'bucket', suf: '' }, jar: { name: '陶罐', empty: 'jar', suf: '@jar', fire: true, breaks: 0.1 }, fe: { name: '铁桶', empty: 'bucket_fe', suf: '@fe', fire: true }, cu: { name: '黄铜桶', empty: 'bucket_cu', suf: '@cu', fire: true } };
        const IND_CONT_BASES = ['water_raw', 'water_sea', 'water_boiled', 'milk', 'tomato_soup', 'radish_soup', 'cabbage_stew', 'oil'];
        const IND_TAKE_ORDER = ['fe', 'cu', 'wood', 'jar'];   // 配方先用不会碎的
        function indFilledKey(base, mat) { return base + IND_MATS[mat].suf; }
        function indEmptyKey(mat) { return IND_MATS[mat].empty; }
        // k 是装了东西的桶（{ base, mat, empty: false }）、空桶（{ base: null, mat, empty: true }）还是别的东西（null）
        function indContOf(k) {
            if (typeof k !== 'string') return null;
            let r = IND_ITEMS_RAW[k]; if (r && r.cont) return { base: null, mat: r.cont, empty: true };
            let i = k.indexOf('@'), base = i < 0 ? k : k.slice(0, i), m = i < 0 ? 'wood' : k.slice(i + 1);
            if (IND_CONT_BASES.indexOf(base) < 0 || !IND_MATS[m] || (i >= 0 && m === 'wood')) return null;
            return { base: base, mat: m, empty: false };
        }
        function indIsEmptyCont(k) { let c = indContOf(k); return !!c && c.empty; }
        // 这堆东西里 k 有多少个（k 是装了东西的桶时，各种材质的都算）
        function indHave(items, k) {
            if (IND_CONT_BASES.indexOf(k) < 0) return items[k] || 0;
            let n = 0; Object.keys(IND_MATS).forEach(function (m) { n += items[indFilledKey(k, m)] || 0; }); return n;
        }
        // 配方扣原料；返回装原料的桶各是什么材质（一份一个）
        function indConsume(items, r, n) {
            let mats = [];
            Object.keys(r.in).forEach(function (k) {
                let need = r.in[k] * n;
                if (IND_CONT_BASES.indexOf(k) < 0) { items[k] -= need; if (items[k] <= 0) delete items[k]; return; }
                IND_TAKE_ORDER.forEach(function (m) {
                    let key = indFilledKey(k, m), t = Math.min(need, items[key] || 0);
                    for (let i = 0; i < t; i++) mats.push(m);
                    if (t > 0) { items[key] -= t; if (items[key] <= 0) delete items[key]; need -= t; }
                });
            });
            return mats;
        }
        // 做完出什么：桶按用的材质还回去（陶罐 1/10 碎掉，碎了桶和装在桶里的成品都没了）
        function indCookResult(r, n, mats, burnt) {
            let out = {}, broke = 0;
            for (let i = 0; i < n; i++) {
                let mat = mats[i] || null, lost = false;
                if (mat && IND_MATS[mat].breaks && indRand() < IND_MATS[mat].breaks) { lost = true; broke++; }
                let src = burnt ? (r.out.bucket ? { char: 1, bucket: r.out.bucket } : { char: 1 }) : r.out;
                Object.keys(src).forEach(function (k) {
                    let key = k;
                    if (mat) {
                        if (k === 'bucket') { if (lost) return; key = indEmptyKey(mat); }
                        else if (IND_CONT_BASES.indexOf(k) >= 0) { if (lost) return; key = indFilledKey(k, mat); }
                    }
                    out[key] = (out[key] || 0) + src[k];
                });
            }
            return { out: out, broke: broke };
        }
        const IND_ITEMS_RAW = {
            wood: { name: '木头', col: 0x8d6e63, fuel: 60 },
            stone: { name: '石头', col: 0x9e9e9e },
            sand: { name: '沙子', col: 0xffe082 },
            clay: { name: '黏土', col: 0xbcaaa4 }, dirt: { name: '泥土', col: 0x6d4c41, use: '开农田' },
            salt: { name: '盐', col: 0xf5f5f5 },
            coal: { name: '煤', col: 0x263238, fuel: 150 },
            oil: { name: '石油', col: 0x212121, fuel: 250, use: '能烧，用桶倒进炉子旁的进料漏斗' },   // 桶装液体：key 'oil' = 木桶装的石油，其它材质 oil@jar／@fe／@cu；一桶烧 600（煤 150）
            ore_cu: { name: '铜矿', col: 0xd84315 , use: '加 1 份木炭／煤／焦炭一起进炉子，1085°C 炼成铜锭' },
            ore_zn: { name: '锌矿', col: 0x90a4ae , use: '加 1 份木炭／煤／焦炭一起进炉子，950°C 炼成锌锭' },
            ore_fe: { name: '铁矿', col: 0x795548 , use: '加木炭／煤／焦炭进炉子，1100°C 炼铁' },
            sulfur: { name: '硫', col: 0xfdd835, useLater: '后面的阶段' },
            ore_sn: { name: '锡矿', col: 0xb0bec5 , use: '加 1 份木炭／煤／焦炭一起进炉子，1200°C 炼成锡锭' },
            ore_u: { name: '铀矿', col: 0x7cb342, useLater: '核和火箭' },
            pick_stone: { name: '石稿', col: 0x757575, tool: 1 },
            charcoal: { name: '木炭', col: 0x37474f, fuel: 120 },
            char: { name: '焦炭', col: 0x111111, fuel: 40 },
            bucket: { name: '木桶', col: 0x8d6e63, cont: 'wood', use: '接水、挤奶、装汤' }, jar: { name: '陶罐', col: 0xbf7b4a, cont: 'jar', use: '装水，能上火，用着用着会碎' }, bucket_fe: { name: '铁桶', col: 0x78909c, cont: 'fe', use: '装水，能上火' }, bucket_cu: { name: '黄铜桶', col: 0xfbc02d, cont: 'cu', use: '装水，能上火' }, shears: { name: '剪刀', col: 0xb0bec5, shears: true, use: '剪羊毛' },
            water_raw: { name: '生水', col: 0x4fc3f7, eat: { w: 15, sick: 0.3, back: 'bucket' } },
            water_sea: { name: '海水', col: 0x0288d1, eat: { w: -10, back: 'bucket' } },
            water_boiled: { name: '开水', col: 0xb3e5fc, eat: { w: 40, back: 'bucket' } },
            seed_wheat: { name: '小麦种子', col: 0xd7ccc8, seed: 'wheat' }, wheat: { name: '小麦', col: 0xffca28 },
            seed_potato: { name: '土豆种子', col: 0xd7ccc8, seed: 'potato' }, potato: { name: '土豆', col: 0xa1887f },
            seed_tomato: { name: '番茄种子', col: 0xd7ccc8, seed: 'tomato' }, tomato: { name: '番茄', col: 0xe53935, eat: { f: 8, w: 6 } },
            seed_corn: { name: '玉米种子', col: 0xd7ccc8, seed: 'corn' }, corn: { name: '玉米', col: 0xfdd835 },
            seed_cane: { name: '甘蔗种子', col: 0xd7ccc8, seed: 'cane' }, cane: { name: '甘蔗', col: 0x9ccc65 },
            seed_pumpkin: { name: '南瓜种子', col: 0xd7ccc8, seed: 'pumpkin' }, pumpkin: { name: '南瓜', col: 0xfb8c00 },
            bake_potato: { name: '烤土豆', col: 0x8d6e63, eat: { f: 30 } },
            bake_corn: { name: '烤玉米', col: 0xf9a825, eat: { f: 25 } },
            bread: { name: '面包', col: 0xd7a86e, eat: { f: 40 } },
            tomato_soup: { name: '番茄汤', col: 0xd84315, eat: { f: 25, w: 20, back: 'bucket', hot: 1 } },
            radish_soup: { name: '萝卜汤', col: 0xf5f5dc, eat: { f: 30, w: 20, back: 'bucket', hot: 1 } },
            cabbage_stew: { name: '白菜炖萝卜', col: 0xdce775, eat: { f: 40, w: 10, back: 'bucket', hot: 1 } },
            pickle: { name: '腌萝卜', col: 0xf8bbd0, eat: { f: 15, back: 'bottle' } },
            sugar: { name: '糖', col: 0xffffff, eat: { f: 10 } },
            pumpkin_pie: { name: '南瓜派', col: 0xef6c00, eat: { f: 60 } },
            seed_cotton: { name: '棉花种子', col: 0xd7ccc8, seed: 'cotton' }, cotton: { name: '棉花', col: 0xfafafa },
            seed_cabbage: { name: '白菜种子', col: 0xd7ccc8, seed: 'cabbage' }, cabbage: { name: '白菜', col: 0xc5e1a5, eat: { f: 10, w: 4 } },
            seed_radish: { name: '萝卜种子', col: 0xd7ccc8, seed: 'radish' }, radish: { name: '萝卜', col: 0xffffff, eat: { f: 8, w: 3 } },
            coat: { name: '棉衣', col: 0x5c6bc0, wear: 'body', warm: 6 },
            hat: { name: '棉帽', col: 0x8e24aa, wear: 'head', warm: 2 },
            scarf: { name: '围巾', col: 0xe53935, wear: 'neck', warm: 2 },
            campfire: { name: '篝火', col: 0xff7043, place: true },
            wool: { name: '羊毛', col: 0xf5f5f5 }, yarn: { name: '毛线', col: 0xeeeeee },
            sweater: { name: '毛衣', col: 0xc62828, wear: 'body', warm: 8 },
            wool_hat: { name: '毛帽', col: 0x1565c0, wear: 'head', warm: 3 },
            blast_suit: { name: '防爆服', col: 0x455a64, wear: 'body', warm: 10, blast: 0.5, heavy: 0.6, use: '爆炸伤害少一半，很重，走路 ×0.6' },
            blast_helmet: { name: '防爆头盔', col: 0x607d8b, wear: 'head', warm: 0, blast: 0.2, use: '爆炸伤害少两成' },
            wool_scarf: { name: '毛围巾', col: 0xf9a825, wear: 'neck', warm: 3 },
            milk: { name: '牛奶', col: 0xfffde7, eat: { f: 5, w: 25, back: 'bucket' } },
            cheese: { name: '奶酪', col: 0xffe082, eat: { f: 35 } },
            ingot_cu: { name: '铜锭', col: 0xd84315 }, ingot_zn: { name: '锌锭', col: 0xb0bec5 }, ingot_fe: { name: '铁锭', col: 0x616161 }, ingot_sn: { name: '锡锭', col: 0xcfd8dc }, bronze: { name: '青铜锭', col: 0xb87333 },
            brass: { name: '黄铜锭', col: 0xfbc02d }, brick: { name: '砖', col: 0xbf5b3a }, glass_plate: { name: '玻璃板', col: 0xc5e8f2 }, bellows: { name: '风箱', col: 0x8d6e63, use: '装在炉子上' },
            cook_furnace: { name: '小熔炉', col: 0x6d4c41, cook: 'furnace' }, cook_kiln: { name: '大窑', col: 0x8d4b3a, cook: 'kiln' }, cook_stone: { name: '石炉', col: 0x9e9e9e, cook: 'stone' }, bell: { name: '铃铛', col: 0xffd54f, use: '摇铃叫动物' }, steel: { name: '钢锭', col: 0x90a4ae },
            hot_cu: { name: '铜锭，烫', col: 0xff3d00, hot: 'ingot_cu', needTool: 'tongs' }, hot_zn: { name: '锌锭，烫', col: 0xff6e40, hot: 'ingot_zn', needTool: 'tongs' }, hot_fe: { name: '铁锭，烫', col: 0xff5722, hot: 'ingot_fe', needTool: 'tongs' },
            hot_sn: { name: '锡锭，烫', col: 0xff8a65, hot: 'ingot_sn', needTool: 'tongs' }, hot_bronze: { name: '青铜锭，烫', col: 0xff7043, hot: 'bronze', needTool: 'tongs' },
            hot_brass: { name: '黄铜锭，烫', col: 0xffab00, hot: 'brass', needTool: 'tongs' }, hot_steel: { name: '钢锭，烫', col: 0xff6d00, hot: 'steel', needTool: 'tongs' },
            tongs: { name: '钳子', col: 0x795548, use: '拿烫锭' },
            pick_bronze: { name: '青铜稿', col: 0xb87333, tool: 2 }, pick_iron: { name: '铁稿', col: 0x616161, tool: 3, bonus: 1 }, pick_steel: { name: '钢稿', col: 0x90a4ae, tool: 4 },
            battery: { name: '电池', col: 0x43a047, use: '装进电池组' }, wire: { name: '铜线', col: 0xff7043, use: '接线' },
            dev_bank: { name: '电池组', col: 0x2e7d32, dev: 'bank' }, dev_gen: { name: '蒸汽发电机', col: 0x546e7a, dev: 'gen', use: '自己烧柴烧煤，加水就发电' },
            dev_el: { name: '电解槽', col: 0x00838f, dev: 'el' },
            ash: { name: '草木灰', col: 0x9e9e9e, use: '当肥料' }, bottle: { name: '玻璃瓶', col: 0xb3e5fc },
            b_h2: { name: '氢气瓶', col: 0xf8bbd0, gas: 'h2', use: '压进钢瓶' }, b_o2: { name: '氧气瓶', col: 0x90caf9, gas: 'o2' }, b_cl2: { name: '氯气瓶', col: 0xc6ff00, gas: 'cl2', use: '压进钢瓶' },
            naoh: { name: '氢氧化钠', col: 0xeceff1, useLater: '后面的阶段' }, sodium: { name: '钠', col: 0xcfd8dc, useLater: '后面的阶段' },
            dev_lamp: { name: '电灯', col: 0xfff176, dev: 'lamp' }, dev_pump: { name: '水泵', col: 0x0288d1, dev: 'pump' }, dev_furnace: { name: '电炉', col: 0xbf360c, dev: 'furnace' }
        };
        IND_ITEMS_RAW.chest = { name: '仓库箱', col: 0x6d4c41, furn: 'chest' };
        IND_ITEMS_RAW.furn_bed = { name: '床', col: 0x5c6bc0, furn: 'bed' };
        IND_ITEMS_RAW.furn_bench = { name: '工作台', col: 0xa1887f, furn: 'bench' };
                IND_ITEMS_RAW.magnet = { name: '磁石', col: 0x6a1b9a };
        IND_ITEMS_RAW.compass = { name: '指南针', col: 0xe53935, use: '放在背包里，指向最近的撤离点' };
        IND_ITEMS_RAW.raft = { name: '木筏', col: 0x8d6e63, raft: true, use: '水边放下，上去划着走' };
        IND_ITEMS_RAW.house_hut = { name: '木屋', col: 0x8d6e63, house: 'hut', use: '放下就是一间房' };
        IND_ITEMS_RAW.house_brick = { name: '砖房', col: 0xb55a4a, house: 'brick', use: '放下就是一间房' };
        IND_ITEMS_RAW.house_big = { name: '大砖房', col: 0xa0453a, house: 'big', use: '放下就是一间房' };
        IND_ITEMS_RAW.cyl = { name: '钢瓶，空', col: 0x78909c, cyl: {}, use: '装气' };
        IND_ITEMS_RAW.b_co2 = { name: '二氧化碳瓶', col: 0xcfd8dc, gas: 'co2', use: '压进钢瓶' };
        IND_ITEMS_RAW.dry_ice = { name: '干冰', col: 0xe1f5fe, use: '放进水桶冒白雾' };
        IND_ITEMS_RAW.dev_comp = { name: '压缩机', col: 0x6d4c41, dev: 'comp' };
        IND_ITEMS_RAW.dev_press = { name: '压力机', col: 0x37474f, dev: 'press' };
        IND_ITEMS_RAW.diamond = { name: '钻石', col: 0xb9f6ca };
        IND_ITEMS_RAW.pick_diamond = { name: '钻石稿', col: 0x80deea, tool: 5, bonus: 2 };   // 钻石稿：采一次多拿 2 个（任务 101：镐的等级 石 1、青铜 2、铁 3、钢 4、钻石 5）
        // 搬起来带着东西的家具（装着东西的箱子、灶台、小熔炉、大窑）是一个个独一无二的物品：inst:编号，内容记在存档的 carried 里
        let IND_CTX_BASE = null;   // 读档整理时临时用来认 inst 物品
        function indCarried(k) {
            if (typeof k !== 'string' || k.indexOf('inst:') !== 0) return null;
            let B = IND_CTX_BASE || (typeof ind !== 'undefined' && ind && ind.base);
            return (B && B.carried && B.carried[k.slice(5)]) || null;
        }
        // 动态物品（名字里带参数的）：第 6 阶段的六氟化铀罐、芯块、燃料棒等在 19-industry-nuke.js 里登记 {prefix, get(k)}
        const IND_DYN = [];
        function indDynItem(k) { if (typeof k !== 'string') return undefined; for (let i = 0; i < IND_DYN.length; i++) if (k.indexOf(IND_DYN[i].prefix) === 0) return IND_DYN[i].get(k); return undefined; }
        const IND_ITEMS = new Proxy(IND_ITEMS_RAW, {
            get: function (t, k) {
                if (typeof k === 'string' && IND_DYN.length && t[k] === undefined) { let dy = indDynItem(k); if (dy) return dy; }
                if (typeof k === 'string' && k.indexOf('inst:') === 0) {
                    let c = indCarried(k); if (!c) return undefined;
                    let nm = c.ty === 'chest' ? (c.lead ? '铅箱，' : c.cold ? '冷藏箱，' : '仓库箱，') + (Object.keys(c.items).length ? '装着 ' + Object.keys(c.items).length + ' 样' : '空') + '' : IND_COOK[c.ty].name;
                    return { name: nm, col: c.ty === 'chest' ? 0x6d4c41 : IND_COOK[c.ty].col || 0xb71c1c, furn: c.ty, inst: true };
                }
                if (typeof k === 'string' && k.indexOf('cyl:') === 0) { let g = indCylParse(k); return g ? { name: indCylName(g), col: indCylLiquid(g) ? 0x4fc3f7 : 0x78909c, cyl: g } : undefined; }
                if (typeof k === 'string' && k.indexOf('@') > 0) {   // 陶罐／铁桶／黄铜桶装的东西
                    let c = indContOf(k); if (!c) return undefined;
                    let b = t[c.base], e = b.eat ? Object.assign({}, b.eat, { back: indEmptyKey(c.mat) }) : undefined;
                    return Object.assign({}, b, { eat: e, mat: c.mat });
                }
                return t[k];
            },
            has: function (t, k) { return k in t || !!indDynItem(k) || !!indCarried(k) || !!(typeof k === 'string' && k.indexOf('@') > 0 && indContOf(k)) || (typeof k === 'string' && k.indexOf('cyl:') === 0 && !!indCylParse(k)); }
        });
        // 电：rated 额定电压（超过就炸），minV 低于它不工作，draw 每秒耗电；电源：bank 电池组（节数 × 1.5 V），gen 发电机（灶台中火以上 3 米内 12 V）
        const IND_DEVS = {
            bank: { name: '电池组', col: 0x2e7d32, src: true, size: [1, 0.8, 0.8] },
            gen: { name: '蒸汽发电机', col: 0x546e7a, src: true, volt: 12, size: [1.2, 1, 1] },
            el: { name: '电解槽', col: 0x00838f, rated: 12, minV: 2, draw: 2, size: [1.2, 0.8, 0.9] },
            lamp: { name: '电灯', col: 0xfff176, rated: 6, minV: 1.5, draw: 0.2, size: [0.5, 1.6, 0.5] },
            pump: { name: '水泵', col: 0x0288d1, rated: 12, minV: 6, draw: 1, size: [0.9, 0.9, 0.9] },
            furnace: { name: '电炉', col: 0xbf360c, rated: 24, minV: 18, draw: 4, size: [1.4, 1.2, 1.2] },
            comp: { name: '压缩机', col: 0x6d4c41, rated: 12, minV: 6, draw: 3, size: [1.2, 1, 1] },
            press: { name: '压力机', col: 0x37474f, rated: 24, minV: 18, draw: 6, size: [1.4, 1.4, 1.4] }
        };
        // 新设备（第 6 阶段）在 19-industry-nuke.js 里登记：busy（有活干才耗电）、tick、html（面板）、fix（读档整理）、volt（电源的电压）
        const IND_DEV_BUSY = {}, IND_DEV_TICK = {}, IND_DEV_HTML = {}, IND_DEV_FIX = {}, IND_DEV_VOLT = {}, IND_DEV_INFO = {};
        const IND_WIRE_MAX = 4;   // 一个用电器最多接几个电源（任务 16）
        const IND_BAT_V = 1.5, IND_BAT_U = 180, IND_BOOM_R = 3, IND_DEV_CAP = 200, IND_GEN_R = 3, IND_FURNACE_T = 1800;
        // 名字；装了东西的桶写上材质："生水木桶"。plain = true 不写材质（配方里用）
        function indName(k, plain) {
            let d = IND_ITEMS[k]; if (!d) return k;
            let c = indContOf(k);
            return d.name + (c && c.base && !plain ? IND_MATS[c.mat].name : '');
        }
        // 资源点：每种给几个、要什么稿子；seeds 是野生种子堆（随机一种作物）
        const IND_NODES = {
            wood: { give: [3, 6], tool: 0 }, dirt: { give: [2, 3], tool: 0 }, stone: { give: [3, 5], tool: 1 }, sand: { give: [2, 4], tool: 0 }, clay: { give: [5, 9], tool: 0 },
            salt: { give: [4, 8], tool: 0 }, coal: { give: [1, 3], tool: 1 }, ore_sn: { give: [1, 2], tool: 1 }, oil: { give: [1, 1], tool: 0 },
            sand_sn: { give: [1, 1], tool: 0, out: 'ore_sn', name: '锡砂' },   // 海边的锡砂：空手捡，每次 1 个锡矿
            ore_cu: { give: [1, 2], tool: 1 }, ore_zn: { give: [1, 2], tool: 1 }, ore_fe: { give: [1, 2], tool: 2 },
            sulfur: { give: [1, 3], tool: 1 }, ore_u: { give: [1, 1], tool: 4 }, seeds: { give: [2, 3], tool: 0 }
        };
        const IND_NODE_COL = { seeds: 0x7cb342, sand_sn: 0xb0bec5 };
        IND_NODES.magnet = { give: [1, 2], tool: 0 };
        IND_NODES.cactus = { give: [1, 2], tool: 0, thorn: true, name: '仙人掌' };
        const IND_OUTCROP = { magnet: 1, ore_cu: 1, ore_zn: 1, ore_sn: 1, ore_fe: 1, coal: 1, sulfur: 1, ore_u: 1 };   // 矿是露头：一处 1～2 个，每个能挖 10～30 份
        const IND_ORE_NODES = {};   // 还成片刷的（一处 3～6 个小点）：硝石   // 这几种矿成片刷：一处 3～6 个点挤在 6 米内
        // 悠闲世界的远征只刷这些（没有矿，没有科技原料）
        const IND_CASUAL_RES = { dirt: 1, wood: 1, stone: 1, sand: 1, clay: 1, salt: 1, seeds: 1, cactus: 1, magnet: 1 };
        const IND_TOOL_NAME = ['空手', '石稿', '青铜稿', '铁稿', '钢稿', '钻石稿'];
        // 地貌：名字、地面颜色、会刷什么资源（权重）
        const IND_BIOMES = {
            plain: { name: '平原', col: 0x9ccc65, res: { clay: 3, stone: 2, wood: 1, seeds: 2, coal: 2 } },
            forest: { name: '森林', col: 0x558b2f, res: { wood: 6, clay: 2, seeds: 2, coal: 1 } },
            beach: { name: '海边', col: 0xfff59d, res: { salt: 5, sand_sn: 1, wood: 1 } },
            mountain: { name: '山地', col: 0x8d8d8d, res: { stone: 3, wood: 2, ore_cu: 2, ore_zn: 2, ore_sn: 3, ore_fe: 2, coal: 3 } },
            desert: { name: '盐湖沙漠', col: 0xe6c27a, res: { salt: 5, oil: 1, cactus: 3 } },
            volcano: { name: '火山', col: 0x5d4037, res: { sulfur: 5, stone: 1 } },
            ancient: { name: '古老岩层', col: 0x546e7a, res: { ore_u: 2, stone: 2, ore_fe: 1, coal: 2 } }
        };
        IND_BIOMES.mountain.res.magnet = 1;
        // 作物：生长秒数（游戏时间，浇了水按全速，没浇水半速）、收获几个、留几个种子；番茄熟了以后还能再结
        const IND_CROPS = {
            wheat: { name: '小麦', grow: 120, yield: [2, 3], seeds: [1, 2], col: 0xffca28, s: [0, 1, 2] },
            potato: { name: '土豆', grow: 240, yield: [2, 4], seeds: [1, 1], col: 0x8d6e63, s: [0, 2] },
            tomato: { name: '番茄', grow: 360, yield: [2, 3], seeds: [0, 1], col: 0xe53935, regrow: 180, times: 3, s: [1] },
            corn: { name: '玉米', grow: 480, yield: [2, 2], seeds: [1, 1], col: 0xfdd835, s: [1, 2] },
            cane: { name: '甘蔗', grow: 600, yield: [2, 4], seeds: [1, 1], col: 0x9ccc65, s: [1] },
            pumpkin: { name: '南瓜', grow: 900, yield: [1, 1], seeds: [1, 2], col: 0xfb8c00, s: [1, 2] },
            cotton: { name: '棉花', grow: 600, yield: [2, 3], seeds: [1, 1], col: 0xfafafa, s: [1, 2] },
            cabbage: { name: '白菜', grow: 300, yield: [1, 2], seeds: [1, 1], col: 0xc5e1a5, s: [0, 2, 3] },
            radish: { name: '萝卜', grow: 240, yield: [1, 2], seeds: [1, 1], col: 0xffffff, s: [0, 2, 3] }
        };
        // 暖棚：盖在农田最左边一条（x -28～-20），棚里的作物不管季节都长
        const IND_GH = { x0: -28, x1: -20, z0: -18, z1: 18 };
        // 玻璃暖棚：木暖棚升级，扩大到农田左半边（x -28～-17）
        const IND_GH_GLASS = { x0: -28, x1: -17, z0: -18, z1: 18 };
        function indGhBox() { return ind.base.glass ? IND_GH_GLASS : IND_GH; }
        // 工作台配方（身上的原料够就能做）；gh 是盖暖棚（不出物品）
        const IND_CRAFT = [
            { out: 'coat', in: { cotton: 4 } }, { out: 'hat', in: { cotton: 2 } }, { out: 'scarf', in: { cotton: 2 } },
            { out: 'campfire', in: { wood: 5, stone: 3 } }, { gh: true, name: '暖棚', in: { wood: 10 } }, { glass: true, name: '玻璃暖棚，先要有木暖棚', in: { glass_plate: 6, wood: 6 } },
            { out: 'pickle', in: { radish: 2, salt: 1, bottle: 1 } },
            { out: 'yarn', in: { wool: 2 } }, { out: 'sweater', in: { yarn: 3 } }, { out: 'wool_hat', in: { yarn: 1 } }, { out: 'wool_scarf', in: { yarn: 1 } },
            { out: 'bellows', in: { wood: 6, clay: 4, ingot_cu: 2, rope: 10, hide: 2 }, hard: true, tag: '皮革做法' },   // 任务 44：风箱要人拉，造价贵一点（钢要风箱才炼得出，用铜锭代替；皮或人造革）
            { pot: true, name: '黄铜大锅，装在灶台上', in: { brass: 3 }, hard: true },
            { out: 'tongs', in: { ingot_cu: 2 }, hard: true },
            { out: 'battery', in: { ingot_cu: 1, ingot_zn: 1, salt: 1 }, hard: true }, { out: 'wire', n: 4, in: { ingot_cu: 1 }, hard: true },
            { out: 'dev_bank', in: { ingot_fe: 2, ingot_cu: 1 }, hard: true }, { out: 'dev_gen', in: { ingot_cu: 3, ingot_fe: 2, steel: 1 }, hard: true },
            { out: 'dev_el', in: { ingot_fe: 2, ingot_cu: 2, bottle: 1 }, hard: true },
            { out: 'bulb', in: { wire: 2, glass_plate: 1, battery_li: 1 }, hard: true }, { out: 'dev_pump', in: { ingot_fe: 2, ingot_cu: 1 }, hard: true }, { out: 'dev_furnace', in: { ingot_fe: 4, clay: 4, ingot_cu: 2 }, hard: true }, { out: 'pick_iron', in: { ingot_fe: 3, wood: 2 }, hard: true }, { out: 'pick_steel', in: { steel: 3, wood: 2 }, hard: true },
            { out: 'bucket', in: { wood: 3 } }, { out: 'shears', in: { stone: 2, wood: 1 } },
            { out: 'pick_bronze', in: { bronze: 3, wood: 2 }, hard: true },
            { out: 'bell', in: { brass: 1 }, hard: true },
            { out: 'cook_furnace', in: { brick: 8, stone: 2 }, hard: true }, { out: 'cook_kiln', in: { brick: 30, stone: 6 } },
            { out: 'chest', in: { wood: 8 }, noWild: true }, { out: 'cook_stone', in: { stone: 8 } },
            { out: 'bucket_fe', in: { ingot_fe: 2 }, hard: true }, { out: 'bucket_cu', in: { brass: 2 }, hard: true },
            { out: 'cyl', in: { steel: 2, brass: 1 }, hard: true }, { out: 'dev_comp', in: { steel: 3, ingot_cu: 2, wire: 2, brass: 1 }, hard: true },
            { out: 'dev_press', in: { steel: 4, wire: 2 }, hard: true }, { out: 'pick_diamond', in: { diamond: 2, steel: 2, wood: 1 }, hard: true },
            { out: 'house_hut', in: { wood: 60 } }, { out: 'house_brick', in: { brick: 40, wood: 10 } }, { out: 'house_big', in: { brick: 90, wood: 20 } },
            { out: 'bottle', n: 2, in: { glass_plate: 1 } },
            { out: 'raft', in: { wood: 20 } }, { out: 'compass', in: { magnet: 1, glass_plate: 1, wood: 1 } },
            { out: 'blast_suit', in: { steel: 6, yarn: 4 }, hard: true }, { out: 'blast_helmet', in: { steel: 2, glass_plate: 1 }, hard: true }
        ];
        // 房子：放在基地里，四面墙 + 屋顶 + 一扇门；w×d 是门朝南（+z）时的宽和深，warm 是屋里比外面高几度
        const IND_HOUSE = {
            hut: { name: '木屋', w: 6, d: 6, warm: 6, wall: 0x8d6e63, roof: 0x5d4037 },
            brick: { name: '砖房', w: 6, d: 6, warm: 12, wall: 0xb55a4a, roof: 0x6d4c41 },
            big: { name: '大砖房', w: 10, d: 8, warm: 12, wall: 0xa0453a, roof: 0x4e342e }
        };
        const IND_HOUSE_H = 3, IND_HOUSE_T = 0.3, IND_HOUSE_DOOR = 1.8, IND_HOUSE_CAP = 6, IND_HOUSE_MIN = 18, IND_HOUSE_FIRE = 4, IND_HOUSE_R = 0.45;
        const IND_HOT_SOUP = 1.5, IND_DRY_COLD = 0.05;
        const IND_HOT_COOL = 30, IND_HOT_DPS = 15;   // 烫的锭放 30 秒凉；不拿钳子每秒扣 15 血
        // 动物：饱食每秒掉 1/30（满 100），饿了（< 30）不产东西；羊每 600 秒能剪一次毛，牛每 300 秒能挤一次奶（要空桶）；
        // 驯服：远征里拿着它爱吃的东西对着它左键，喂够就跟着你走，撤离时 10 米内跟着的一起回家
        const IND_ANIMALS = {
            sheep: { name: '羊', col: 0xfafafa, size: [1.2, 0.9, 0.8], food: ['wheat', 'cabbage', 'radish'], tame: 3, biome: ['plain'] },
            cow: { name: '牛', col: 0x6d4c41, size: [1.8, 1.3, 0.9], food: ['wheat', 'cabbage', 'radish'], tame: 4, biome: ['plain'] },
            dog: { name: '狗', col: 0xffb74d, size: [0.9, 0.7, 0.45], food: ['bread', 'bake_potato', 'cheese'], tame: 1, biome: ['forest', 'plain'] },
            cat: { name: '猫', col: 0xff8a65, size: [0.6, 0.45, 0.32], food: ['bread', 'bake_potato', 'cheese', 'milk'], tame: 1, biome: ['forest'] }
        };
        const IND_ANIMAL_CAP = 20, IND_WOOL_EVERY = 600, IND_MILK_EVERY = 300, IND_ANIMAL_HUNGER = 1 / 30;
        // 繁殖：同种两只成年、饱食 ≥ 70、没冷却、3 米内，各被喂一次（30 秒内）→ 20 秒后中间出一只幼崽；幼崽 600 秒长大；配过种的冷却（羊牛 900、狗猫 1200 秒）；数量（幼崽也算）满 20 只不繁殖
        const IND_BREED = { food: 70, near: 3, love: 30, birth: 20, grow: 600, cd: { sheep: 900, cow: 900, dog: 1200, cat: 1200 }, baby: 0.5 };
        function indAnimalState(a) { return indIsBaby(a) ? '，幼崽，还有 ' + indBabyLeft(a) + ' 秒长大' : a.brk > 0 ? '，怀着，' + Math.ceil(a.brk) + ' 秒后生' : a.love > 0 ? '，发情 ' + Math.ceil(a.love) + ' 秒' : a.cd > 0 ? '，冷却 ' + Math.ceil(a.cd) + ' 秒' : '，成年'; }
        function indIsBaby(a) { return a.born !== undefined; }
        function indBabyLeft(a) { return Math.max(0, Math.ceil(a.born + IND_BREED.grow - ind.base.clock)); }
        // 灶台：火候三档；燃料每秒烧掉的量；配方按顺序找第一个原料够的
        const IND_FIRE = [{ name: '关', t: 20, burn: 0 }, { name: '小火', t: 200, burn: 0.5 }, { name: '中火', t: 600, burn: 1 }, { name: '大火', t: 1200, burn: 2 }, { name: '鼓风', t: 1600, burn: 3, bellows: true }];
        const IND_FERT = 1.5, IND_FERT_SP = 2, IND_FERT_K = 1.75;   // 硫酸钾（任务 54）：比硝石弱、比草木灰强
        const IND_FERTS = { ash: true, saltpeter: 2, k2so4: 3 };   // 能撒在农田上的东西 → c.fert 的值
          // 硝石：这一季长成时间减半
        function indFertMul(c) { return c.fert === 2 ? IND_FERT_SP : c.fert === 3 ? IND_FERT_K : c.fert ? IND_FERT : 1; }   // 草木灰肥料：长得快 50%
        const IND_BATCH = 4, IND_BATCH_POT = 8;   // 灶台做吃的：一炉最多几份（装了黄铜大锅 8 份）
        const IND_STOVE_CAP = 8;
        // 灶台、小熔炉、大窑都是"炉子"：rate 温度每秒变几度，burn 燃料烧得多快（1 = 灶台），batch 一炉每类配方最多几份，only 只做哪类配方，top 大火的温度
        // 小熔炉：只做冶炼，大火最高 1300°C，燃料烧 2 倍久，一次炼 2 份；大窑（占 3×3 米）：灶台所有配方，吃的 16 份、砖玻璃木炭 10 份、冶炼 6 份（只给硬核），温度每秒只变 10°C，燃料烧 3 倍久
        const IND_COOK = {
            stove: { name: '灶台', rate: 100, burn: 1, r: 1.5, col: 0xb71c1c },
            furnace: { name: '小熔炉', rate: 100, burn: 0.5, only: 'smelt', top: 1300, batch: { smelt: 2 }, r: 1.2, size: [1.6, 1.4, 1.6], col: 0x6d4c41 },
            stone: { name: '石炉', rate: 100, burn: 1, r: 1.5, size: [2.2, 1.0, 1.5], col: 0x9e9e9e },   // 8 块石头合成：规格跟灶台一样，什么都能做，燃料不限
            kiln: { name: '大窑', rate: 30, burn: 1 / 3, batch: { food: 16, bulk: 10, smelt: 10, chem: 10 }, r: 2.1, size: [3, 2, 3], col: 0x8d4b3a }
        };
        let IND_SPOUT_PLAIN = !/[?&]notut\b/.test(location.search);   // 任务 139：成品也进出料槽。冒烟网址带 notut=1 时默认关，让旧检查照旧在炉膛里取成品；IND186 自己打开
        // 出料槽按格算：每种东西按它的堆叠数占格（99 或 200 一格），所有种类混在一起一共 IND_SPOUT_CAP 格；烫锭按凉了的那种算
        function ckSpoutSlots(S, extra) {
            let cnt = {}; (S.spout || []).forEach(function (e) { let k = indCool(e.k); cnt[k] = (cnt[k] || 0) + 1; });
            if (extra) Object.keys(extra).forEach(function (k) { cnt[k] = (cnt[k] || 0) + extra[k]; });
            let n = 0; Object.keys(cnt).forEach(function (k) { n += Math.ceil(cnt[k] / indStackOf(k)); }); return n;
        }
        function ckSpoutRoom(S, k, n) { let e = {}; e[indCool(k)] = n || 1; return ckSpoutSlots(S, e) <= IND_SPOUT_CAP; }   // 再放 n 个 k 还放得下吗
        const IND_COOK_CAP = 6, IND_WARN_N = 200, IND_TILE_CAP = 2000, IND_SPOUT_CAP = 100;   // 出料槽一共 100 格，不限种类，每格按物品的堆叠规则放（作者 11-19，原来最多 20 块）   // 灶台上最多放几种
        const IND_RECIPES = [
            // 面包排在烧水前面：有小麦和盐的时候，生水也是和面用的
            { in: { flour: 3, salt: 1, water_boiled: 1 }, out: { bread: 3, bucket: 1 }, minT: 200, time: 40, burnT: 300 },   // 任务 56：面包用面粉（原来是小麦 4），原位置改的
            { in: { flour: 3, salt: 1, water_raw: 1 }, out: { bread: 3, bucket: 1 }, minT: 200, time: 40, burnT: 300 },   // 生水和面不拉肚子
            { in: { water_raw: 1 }, out: { water_boiled: 1 }, minT: 100, time: 10 },
            { in: { water_sea: 1 }, out: { salt: 2, bucket: 1 }, minT: 100, time: 15, hard: true },   // 煮海水出盐（只硬核）
            { in: { pumpkin: 1, wheat: 2, sugar: 1 }, out: { pumpkin_pie: 1 }, minT: 180, time: 40, burnT: 300 },
            { in: { tomato: 1, water_boiled: 1, salt: 1 }, out: { tomato_soup: 1 }, minT: 100, time: 20, burnT: 400 },
            { in: { radish: 1, water_boiled: 1, salt: 1 }, out: { radish_soup: 1 }, minT: 100, time: 20, burnT: 400 },
            { in: { cabbage: 1, radish: 1, water_boiled: 1 }, out: { cabbage_stew: 1 }, minT: 100, time: 25, burnT: 400 },
            { in: { cane: 3 }, out: { sugar: 1 }, minT: 100, time: 20, burnT: 250 },
            { in: { potato: 1 }, out: { bake_potato: 1 }, minT: 180, time: 15, burnT: 400 },
            { in: { corn: 1 }, out: { bake_corn: 1 }, minT: 180, time: 15, burnT: 400 },
            { in: { wood: 2 }, out: { charcoal: 1 }, minT: 400, time: 30, cls: 'bulk' },
            { in: { clay: 2 }, out: { brick: 1 }, minT: 900, time: 20, cls: 'bulk' },
            { in: { clay: 2 }, out: { jar: 1 }, minT: 600, time: 20, cls: 'bulk' },
            { in: { milk: 1 }, out: { cheese: 1, bucket: 1 }, minT: 40, time: 90, burnT: 300 },   // 任务 56：奶酪是温热发酵，40°C、90 秒
            // 冶炼（只给硬核）：温度用真实熔点；出来的锭是烫的
            { in: { ingot_fe: 1, charcoal: 1 }, out: { hot_steel: 1 }, cls: 'smelt', minT: 1100, time: 60, hard: true },   // 任务 154：渗碳炼钢 1100°C，要烧得久
            { in: { ingot_cu: 1, ingot_zn: 1 }, out: { hot_brass: 2 }, cls: 'smelt', minT: 950, time: 20, hard: true },
            // 矿要还原剂（任务 53）：每份矿 + 1 份木炭；煤、焦炭的两条在配方表最后（19-industry-real.js），别挪这里的序号
            { in: { ore_fe: 1, charcoal: 1 }, out: { hot_fe: 1 }, cls: 'smelt', minT: 1100, time: 30, hard: true },   // 任务 154：块炼法 1100°C，铁不熔化
            { in: { ore_cu: 1, charcoal: 1 }, out: { hot_cu: 1 }, cls: 'smelt', minT: 1085, time: 20, hard: true },
            { in: { ore_zn: 1, charcoal: 1 }, out: { hot_zn: 1 }, cls: 'smelt', minT: 950, time: 15, hard: true },   // 锌 907°C 沸腾，950 是折中
            { in: { ore_sn: 1, charcoal: 1 }, out: { hot_sn: 1 }, cls: 'smelt', minT: 1200, time: 15, hard: true },
            { in: { ingot_cu: 3, ingot_sn: 1 }, out: { hot_bronze: 4 }, cls: 'smelt', minT: 950, time: 30, hard: true },
            // 玻璃：草木灰当助熔剂（钾碱），1000°C（悠闲也能做，腌萝卜要用瓶子）；只有沙子要 1700°C（电炉）
            { in: { sand: 2, ash: 1 }, out: { glass_plate: 1 }, minT: 1000, time: 20, cls: 'bulk' },
            { in: { sand: 3 }, out: { glass_plate: 1 }, minT: 1700, time: 30, hard: true, cls: 'bulk' },
            // 压力：木炭在氧气里烧成二氧化碳
            { in: { charcoal: 1, b_o2: 1 }, out: { b_co2: 1 }, minT: 400, time: 10, hard: true, cls: 'bulk' },
            // 煤、焦炭也能炼钢：火候、时间、产出和"铁锭 + 木炭"一样，没有质量区别。放在最后，不挪动前面配方的序号（正在烧的灶台存的是序号）
            { in: { ingot_fe: 1, coal: 1 }, out: { hot_steel: 1 }, cls: 'smelt', minT: 1100, time: 60, hard: true },
            { in: { ingot_fe: 1, char: 1 }, out: { hot_steel: 1 }, cls: 'smelt', minT: 1100, time: 60, hard: true }
        ];
        // 电解槽的三种用法（按顺序找第一种原料够、电压够的）
        const IND_EL_RECIPES = [
            { name: '电解盐水', in: { salt: 1, water_raw: 1, bottle: 2 }, out: { naoh: 1, b_h2: 1, b_cl2: 1, bucket: 1 }, minV: 3 },
            { name: '电解水', in: { water_raw: 1, bottle: 3 }, out: { b_h2: 2, b_o2: 1, bucket: 1 }, minV: 2 },
            { name: '电解海水', in: { water_sea: 2, bottle: 2 }, out: { naoh: 1, b_h2: 1, b_cl2: 1, bucket: 2 }, minV: 3, hard: true },   // 贵的那条：2 桶海水 + 2 瓶，不要盐；只硬核
            { name: '电解熔融盐', in: { salt: 2, bottle: 1 }, out: { sodium: 1, b_cl2: 1 }, minV: 4, molten: 801 }
        ];
        const IND_COMP_TIME = 2, IND_PRESS_TIME = 20, IND_PRESS_T = 1200, IND_PRESS_MAXP = 50000, IND_CARBON = ['charcoal', 'coal', 'char'];
        const IND_EL_TIME = IND_PACE.on ? 20 * IND_PACE.el : 20, IND_ASH_PER = 2, IND_GAS = { cloud: 45, dps: 8, r: 3, fireR: 3 };
        // 元素表：拿到这些东西就点亮对应的元素（原子序数）
        const IND_ELEM_OF = { b_h2: 1, charcoal: 6, coal: 6, char: 6, b_o2: 8, sodium: 11, sulfur: 16, b_cl2: 17, diamond: 6, ingot_fe: 26, ingot_cu: 29, ingot_zn: 30, ingot_sn: 50 };
        const IND_ELEM_NAME = ['', '氢', '氦', '锂', '铍', '硼', '碳', '氮', '氧', '氟', '氖', '钠', '镁', '铝', '硅', '磷', '硫', '氯', '氩', '钾', '钙', '钪', '钛', '钒', '铬', '锰', '铁', '钴', '镍', '铜', '锌', '镓', '锗', '砷', '硒', '溴', '氪'];
        // 36 号以后只写游戏里拿得到的：锡 50、铅 82、钚 94（物品点亮元素表用 IND_ELEM_OF，每个号码都得有名字，冒烟 IND113 查）
        IND_ELEM_NAME[50] = '锡'; IND_ELEM_NAME[82] = '铅'; IND_ELEM_NAME[94] = '钚';
        const IND_ELEM_BASE = 36;   // 元素表的基本格子 1～36，再加上面这几个
        function indElemName(z) { return IND_ELEM_NAME[z] || ('第 ' + z + ' 号'); }
        function indElemList() { let L = []; for (let z = 1; z < IND_ELEM_NAME.length; z++) if (z <= IND_ELEM_BASE || IND_ELEM_NAME[z]) L.push(z); return L; }
        const IND_BURN_S = 8;   // 超过烧焦温度累计 8 秒就烧成焦炭

        // ── 随机数和噪声（同一个种子生成同一张图）──
        function indRng(seed) {
            let s = (seed >>> 0) || 1;
            return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
        }
        function indHash(ix, iz, seed) {
            let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
            h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
            return (h >>> 0) / 4294967296;
        }
        function indNoise(x, z, seed) {
            let ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
            let u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
            let a = indHash(ix, iz, seed), b = indHash(ix + 1, iz, seed), c = indHash(ix, iz + 1, seed), d = indHash(ix + 1, iz + 1, seed);
            return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
        }
        function indFbm(x, z, seed) { return indNoise(x, z, seed) * 0.6 + indNoise(x * 2.1, z * 2.1, seed + 7) * 0.28 + indNoise(x * 4.3, z * 4.3, seed + 13) * 0.12; }

        // 一张远征地图：种子 → 地形高度、地貌、火山位置
        function indMakeMap(seed) {
            let r = indRng(seed), M = { seed: seed, volc: [] };
            let nv = IND_K * (2 + Math.floor(r() * 3));
            // 任务 134：火山全图随机分布，离地图边至少 40 米，彼此至少 120 米；第一座一定在离中心 200 到 250 米（出生点最多挪 50 米，还是在 150 到 300 米内）
            { let a0 = r() * Math.PI * 2, d0 = 200 + r() * 50; M.volc.push({ x: Math.cos(a0) * d0, z: Math.sin(a0) * d0, r: 16 + r() * 6 }); }
            for (let i = 1, tries = 0; i < nv && tries < 2000; tries++) {
                let x = (r() * 2 - 1) * (IND_MAP - 40), z = (r() * 2 - 1) * (IND_MAP - 40);
                if (M.volc.some(function (v) { return Math.hypot(v.x - x, v.z - z) < 120; })) continue;
                M.volc.push({ x: x, z: z, r: 16 + r() * 6 }); i++;
            }
            wdMakeRivers(M);   // 河：1～3 条，从山地流到海边（19-industry-world.js）
            return M;
        }
        function indElev(M, x, z) { let d = Math.hypot(x, z) / 160, e = indFbm(x / (70 * IND_ZOOM), z / (70 * IND_ZOOM), M.seed); return d < 1 && e < -0.02 ? e + (-0.02 - e) * Math.min(1, (1 - d) * 3) : e; }   // 任务 132：中心 160 米内只把海抬到刚好是陆地（e ≥ -0.02），不再把出生点周围推成山地
        function indMoist(M, x, z) { return indFbm(x / (90 * IND_ZOOM), z / (90 * IND_ZOOM), M.seed + 101); }
        function indBiome(M, x, z) {
            if (M.moon) return moonBiome(M.moon, x, z);   // 月球（19-industry-moon.js）
            if (M.pins) { let pb = odPinBiome(M, x, z); if (pb) return pb; }
            if (M.test) { let tb = wlTestBiome(x, z); if (tb) return tb; }   // 荒野测试种子 67（19-industry-wild.js）
            for (let i = 0; i < M.volc.length; i++) { let v = M.volc[i]; if (Math.hypot(x - v.x, z - v.z) < v.r) return 'volcano'; }
            let e = indElev(M, x, z), m = indMoist(M, x, z), rr = M.wild ? (indNoise(x / 260, z / 260, M.seed + 55) > 0.5 ? 1 : 0) : Math.hypot(x, z) / IND_MAP;   // 荒野无限图：古老岩层看大噪声，不看离中心的距离
            if (e < -0.05) return 'beach';   // 海边：海岸线上一条沙滩（再往下是海底）
            if (e > 0.32) return rr > 0.78 ? 'ancient' : 'mountain';
            if (m < -0.25) return 'desert';
            if (m > 0.2) return 'forest';
            return 'plain';
        }
        function indHeight(M, x, z) {
            if (M.moon) return moonHeight(M.moon, x, z);   // 月球（19-industry-moon.js）
            let e0 = indElev(M, x, z), h = e0 * 9 + Math.max(0, e0 - 0.32) * 26;   // 山地更陡
            if (M.test) { let w = wlTestW(x, z); if (w > 0) { let hn = Math.max(-3, wlNormalH(M, e0)); h = hn + (wlTestH(x, z) - hn) * w; } }   // 荒野测试种子 67
            if (M.riv) h = wdRiverCarve(M, x, z, h);   // 河（19-industry-world.js）
            if (M.wild) h = wlRiverMix(M, x, z, h, e0);   // 荒野无限图的河（19-industry-wild.js）
            if (M.pads) h = wlPadMix(M, x, z, h);   // 荒野：房子底下整平的地（19-industry-wild.js）
            for (let i = 0; i < M.volc.length; i++) {
                let v = M.volc[i], d = Math.hypot(x - v.x, z - v.z);
                if (d < v.r * 1.6) { let t = 1 - d / (v.r * 1.6); h += t * t * 22 - (d < v.r * 0.3 ? (1 - d / (v.r * 0.3)) * 8 : 0); }
            }
            return M.pins ? odPinMix(M, x, z, Math.max(-3, h)) : Math.max(-3, h);   // 钉住的块（19-industry-outdoor.js）
        }
        const IND_WATER_Y = -1.2;

        // ── 存档（IndexedDB，单独存）──
        const IND_DB = 'maodun_industry', IND_STORE = 'base', IND_SAVE_VER = 12;
        function indDb(cb) {
            try {
                let rq = indexedDB.open(IND_DB, 1);
                rq.onupgradeneeded = function () { try { rq.result.createObjectStore(IND_STORE); } catch (e) { } };
                rq.onsuccess = function () { cb(rq.result); };
                rq.onerror = function () { cb(null); };
            } catch (e) { cb(null); }
        }
        // 存档位（作者 11-29）：悠闲 pc_、硬核 ph_、荒野 w_ 各一份，互不影响。IND_SLOT 为空是老流程（冒烟默认），用老的 p_；老存档永远留着不删
        let IND_SLOT = null;
        function indKey() { return (IND_SLOT === 'casual' ? 'pc_' : IND_SLOT === 'hard' ? 'ph_' : 'p_') + (gState.id || 'guest'); }
        const IND_START_BOX = { pick_stone: 1, shears: 1, compass: 1, bucket: 2, seed_wheat: 6, seed_potato: 4, seed_cotton: 4, seed_cabbage: 3, wood: 8, salt: 2, bake_potato: 3 };
        const IND_V3_GIFT = { seed_cotton: 4, seed_cabbage: 3 };
        const IND_V12_GIFT = { compass: 1 };   // 存档版本 12：新号送一个指南针，老档读档时补一个
        const IND_V9_GIFT = { shears: 1 };   // 存档版本 9：新号送一把剪刀，老档读档时补一把
        function indNewBase() {
            return { ver: IND_SAVE_VER, duraV: 3, rule: null, box: JSON.parse(JSON.stringify(IND_START_BOX)), ground: [], crops: [], trips: 0, clock: 60,
                surv: { hp: 100, food: 80, water: 80, energy: 100, temp: 37 }, wear: {}, gh: false, glass: false, pot: false, cookers: [], cseq: 0, cid: 1, pos: {}, off: {}, carried: {}, chests: null, tiles: [], houses: [], rad: [], bombs: [], fires: [], animals: [], devs: [], wires: [], pipes: [], dseq: 0, elems: {}, sawGoal: false, stove: { items: {}, out: {}, fuel: 0, fire: 0, temp: 20, cook: null } };
        }
        function indNum(v, d, lo, hi) { v = +v; if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, v)); }
        // 炉子的状态（灶台和小熔炉、大窑通用）整理一遍
        // 出料槽：冶炼出来的烫锭进这里，每块自己 30 秒凉。[{ k: 烫锭, t: 还要几秒 }]，最多 10 块
        function indFixSpout(S) {
            S.spout = Array.isArray(S.spout) ? S.spout.filter(function (e) { return e && IND_ITEMS_RAW[e.k] && (IND_ITEMS_RAW[e.k].hot || e.p); }).slice(0, 100000).map(function (e) { return e.p ? { k: e.k, t: 0, p: 1 } : { k: e.k, t: indNum(e.t, 0, 0, 120) }; }) : [];
            Object.keys(S.out || {}).forEach(function (k) {   // 老档：炉子里留着的烫锭挪进出料槽（放不下的当它凉了）；硬核没装槽的炉子烫锭就留在炉膛里
                if (!IND_ITEMS_RAW[k] || !IND_ITEMS_RAW[k].hot || S.spoutTy === null) return;
                for (let i = 0; i < S.out[k]; i++) { if (ckSpoutRoom(S, k)) S.spout.push({ k: k, t: IND_HOT_COOL }); else S.out[IND_ITEMS_RAW[k].hot] = (S.out[IND_ITEMS_RAW[k].hot] || 0) + 1; }
                delete S.out[k];
            });
        }
        function indFixCook(S, b) {
            b = b || ind.base;
            ['items', 'out'].forEach(function (f) { if (!S[f] || typeof S[f] !== 'object') S[f] = {}; Object.keys(S[f]).forEach(function (k) { if (!IND_ITEMS[k] || !(S[f][k] > 0)) delete S[f][k]; }); });
            S.fuel = indNum(S.fuel, 0, 0, 1e6); S.ashT = indNum(S.ashT, 0, 0, 1e6); S.fire = indNum(S.fire, 0, 0, 4) | 0; S.bellows = !!S.bellows; if (S.fire === 4 && !S.bellows) S.fire = 3; indFixSpout(S); ckFix(S, b); S.temp = indNum(S.temp, 20, 20, 2000);
            if (!S.cook || typeof S.cook !== 'object' || !IND_RECIPES[S.cook.i]) S.cook = null; else S.cook.n = indNum(S.cook.n, 1, 1, 16) | 0;
        }
        // 读档整理：先认搬着的家具（carried），再按它整理别的
        function indFixBase(b) {
            if (!b || typeof b !== 'object') b = indNewBase();
            (function drop(o, d) { if (!o || typeof o !== 'object' || d > 6) return; if (!Array.isArray(o)) delete o.prospect; Object.keys(o).forEach(function (k) { drop(o[k], d + 1); }); })(b, 0);   // 找矿盘已删：老存档里的自动去掉
            if (typeof ckPreFix === 'function') ckPreFix(b);   // 任务 94：铁槽换成砖槽、退铁锭
            if (!b.carried || typeof b.carried !== 'object' || Array.isArray(b.carried)) b.carried = {};
            Object.keys(b.carried).forEach(function (id) {
                let c = b.carried[id];
                if (!c || !(c.ty === 'chest' || (IND_COOK[c.ty] && c.ty !== undefined)) || (c.ty === 'chest' ? (!c.items || typeof c.items !== 'object') : (!c.st || typeof c.st !== 'object'))) delete b.carried[id];
            });
            hmApply(b);   // 扩展家园：先按存档里的 ext 定基地边界（19-industry-home.js）
            IND_CTX_BASE = b;
            try { b = indFixBase0(b); } finally { IND_CTX_BASE = null; }
            return b;
        }
        function indFixBase0(b) {
            if (!b || typeof b !== 'object') b = indNewBase();
            let n = indNewBase();
            // 任务 145：认不出的物品 key 不删，原样放进 b.lost（遗失物）；物品表以后认得了再还回箱子
            { let L = {}; if (b.lost && typeof b.lost === 'object' && !Array.isArray(b.lost)) Object.keys(b.lost).forEach(function (k) { let n = Math.floor(+b.lost[k]); if (n > 0 && isFinite(n)) L[k] = n; }); b.lost = L; }
            let lostPut = function (k, n) { n = Math.floor(+n); if (!(n > 0) || !isFinite(n) || /^inst:/.test(k)) return; b.lost[k] = (b.lost[k] || 0) + n; b.lostNew = (b.lostNew || 0) + n; };
            if (b.rule !== 'casual' && b.rule !== 'hard') b.rule = null;
            if (!b.box || typeof b.box !== 'object') b.box = {};
            Object.keys(b.box).forEach(function (k) { if (!IND_ITEMS[k] || !(b.box[k] > 0)) delete b.box[k]; });
            if ((b.ver || 1) < 2) Object.keys(IND_START_BOX).forEach(function (k) { if (k !== 'pick_stone' && !IND_V3_GIFT[k] && !IND_V9_GIFT[k] && !IND_V12_GIFT[k]) b.box[k] = (b.box[k] || 0) + IND_START_BOX[k]; });   // 第 1 阶段的老档补上第 2 阶段的起步物资
            if ((b.ver || 1) < 3) Object.keys(IND_V3_GIFT).forEach(function (k) { b.box[k] = (b.box[k] || 0) + IND_V3_GIFT[k]; });   // 第 2 阶段的老档补上棉花、白菜种子
            if ((b.ver || 1) < 12) Object.keys(IND_V12_GIFT).forEach(function (k) { b.box[k] = (b.box[k] || 0) + IND_V12_GIFT[k]; });
            if ((b.ver || 1) < 9) Object.keys(IND_V9_GIFT).forEach(function (k) { b.box[k] = (b.box[k] || 0) + IND_V9_GIFT[k]; });   // 第 5 阶段之前的老档补上剪刀
            // 家具：位置（可搬）、被收起来的、箱子（原来的仓库箱不限，新做的 30 格）、搬着的
            b.cid = indNum(b.cid, 1, 1, 1e9) | 0;
            if (!b.pos || typeof b.pos !== 'object') b.pos = {};
            ['stove', 'bed', 'bench'].forEach(function (k) { let p = b.pos[k]; if (!p || !isFinite(p.x) || !isFinite(p.z)) delete b.pos[k]; else b.pos[k] = { x: indNum(p.x, 0, IND_BASE.x0 + 1, IND_BASE.x1 - 1), z: indNum(p.z, 0, IND_BASE.z0 + 1, IND_BASE.z1 - 1) }; });
            delete b.pos.pool;   // 水池是挖在地上的，不能搬：以前收起来的读档时放回原位（背包里的 furn_pool 下面按未知物品清掉）
            let off = {}; ['stove', 'bed', 'bench'].forEach(function (k) { if (b.off && b.off[k]) off[k] = true; }); b.off = off;
            if (!Array.isArray(b.chests)) { let bp = b.pos.box; b.chests = [{ id: 1, x: bp ? bp.x : IND_ST_DEF.box.x, z: bp ? bp.z : IND_ST_DEF.box.z, big: true, items: b.box }]; }   // 老档：原来的仓库箱变成不限格数的那个箱子
            b.chests = b.chests.filter(function (c) { return c && isFinite(c.x) && isFinite(c.z) && c.items && typeof c.items === 'object'; });   // 任务 167：箱子不限个数
            let seen = {};
            b.chests.forEach(function (c) {
                c.big = !!c.big; c.lead = !!c.lead; c.cold = !!c.cold; c.x = indNum(c.x, 0, IND_BASE.x0 + 1, IND_BASE.x1 - 1); c.z = indNum(c.z, 0, IND_BASE.z0 + 1, IND_BASE.z1 - 1);
                Object.keys(c.items).forEach(function (k) { if (!IND_ITEMS[k] || !(c.items[k] > 0)) { if (!IND_ITEMS[k]) lostPut(k, c.items[k]); delete c.items[k]; } else c.items[k] = Math.floor(c.items[k]); });
                c.id = indNum(c.id, 0, 0, 1e9) | 0; while (!c.id || seen[c.id]) c.id = ++b.cid; seen[c.id] = 1; b.cid = Math.max(b.cid, c.id);
            });
            Object.keys(b.carried).forEach(function (id) {
                let c = b.carried[id]; b.cid = Math.max(b.cid, +id || 0);
                if (c.ty === 'chest') { c.big = !!c.big; c.lead = !!c.lead; c.cold = !!c.cold; Object.keys(c.items).forEach(function (k) { if (!IND_ITEMS[k] || !(c.items[k] > 0) || k === 'inst:' + id) delete c.items[k]; }); }
                else indFixCook(c.st, b);
            });
            let bigC = b.chests.filter(function (c) { return c.big; })[0]; b.box = bigC ? bigC.items : {};
            if (typeof shFixBase === 'function') shFixBase(b);   // 基地里种的树（19-industry-shade.js）
            b.bin = Array.isArray(b.bin) ? b.bin.filter(function (e) { return e && IND_ITEMS[e.k] && e.n > 0; }).map(function (e) { return { k: e.k, n: Math.floor(e.n) }; }).slice(-IND_BIN_CAP) : [];   // 回收站（作者 11-19）：销毁的东西先进这里
            b.tiles = Array.isArray(b.tiles) ? b.tiles.filter(function (t) { return t && isFinite(t.x) && isFinite(t.z); }).slice(0, IND_TILE_CAP) : [];
            b.houses = Array.isArray(b.houses) ? b.houses.filter(function (h) { return h && IND_HOUSE[h.ty] && isFinite(h.x) && isFinite(h.z); }).slice(0, indHouseCap()) : [];
            b.houses.forEach(function (h) {
                h.x = indNum(h.x, 0, IND_BASE.x0 + 1, IND_BASE.x1 - 1); h.z = indNum(h.z, 0, IND_BASE.z0 + 1, IND_BASE.z1 - 1);
                h.side = indNum(h.side, 0, 0, 3) | 0; h.open = !!h.open;
                h.id = indNum(h.id, 0, 0, 1e9) | 0; while (!h.id || seen[h.id]) h.id = ++b.cid; seen[h.id] = 1; b.cid = Math.max(b.cid, h.id);
            });
            pwFixBase(b);
            nkFixBase(b);   // 辐射区、原子弹（19-industry-nuke.js）
            if (!b.bag || typeof b.bag !== 'object') b.bag = {};
            Object.keys(b.bag).forEach(function (k) { if (!IND_ITEMS[k] || !(b.bag[k] > 0)) { if (!IND_ITEMS[k]) lostPut(k, b.bag[k]); delete b.bag[k]; } else b.bag[k] = Math.floor(b.bag[k]); });
            {   // 任务 145：背包占格超过容量，永远不清空：超出的整堆挪到仓库箱（总数守恒）
                let cap = IND_BAG_SLOTS + (b.wear && IND_ITEMS[b.wear.back] ? IND_ITEMS[b.wear.back].slots || 0 : 0), bigC2 = b.chests.filter(function (c) { return c.big; })[0] || b.chests[0], ks = Object.keys(b.bag);
                while (indSlotsOf(b.bag) > cap && ks.length) { let k = ks.pop(); if (bigC2) bigC2.items[k] = (bigC2.items[k] || 0) + b.bag[k]; else lostPut(k, b.bag[k]); b.bagOver = (b.bagOver || 0) + 1; delete b.bag[k]; }
            }
            Object.keys(b.lost).forEach(function (k) { if (IND_ITEMS[k]) { let bg = b.chests.filter(function (c) { return c.big; })[0] || b.chests[0]; if (bg) { bg.items[k] = (bg.items[k] || 0) + b.lost[k]; delete b.lost[k]; } } });   // 物品表认得了就还回箱子
            if (!Array.isArray(b.ground)) b.ground = [];
            b.ground = b.ground.filter(function (g) { if (g && !IND_ITEMS[g.k] && g.k) lostPut(g.k, 1); return g && IND_ITEMS[g.k] && isFinite(g.x) && isFinite(g.z); });
            b.ground.forEach(function (g) { g.x = indNum(g.x, 0, IND_BASE.x0 + 0.5, IND_BASE.x1 - 0.5); g.z = indNum(g.z, 0, IND_BASE.z0 + 0.5, IND_BASE.z1 - 0.5); });
            if (!Array.isArray(b.crops)) b.crops = [];
            b.crops = b.crops.filter(function (c) { return c && IND_CROPS[c.k] && isFinite(c.x) && isFinite(c.z); });
            b.crops.forEach(function (c) { c.g = indNum(c.g, 0, 0, 1e7); c.wet = indNum(c.wet, 0, 0, 1e9); c.times = indNum(c.times, 0, 0, 10); c.fert = c.fert === 2 || c.fert === 3 ? c.fert : !!c.fert; });
            if (typeof b.trips !== 'number') b.trips = 0;
            b.clock = indNum(b.clock, 60, 0, 1e9);
            if (!(typeof b.away === 'number' && isFinite(b.away) && b.away >= 0 && b.away <= b.clock)) b.away = null;   // 出门的时刻（任务 3），老存档没有就当没出门
            if (!b.surv || typeof b.surv !== 'object') b.surv = n.surv;
            ['hp', 'food', 'water', 'energy'].forEach(function (k) { b.surv[k] = indNum(b.surv[k], n.surv[k], 0, 100); });
            b.surv.temp = indNum(b.surv.temp, 37, 25, 45);
            if (!b.wear || typeof b.wear !== 'object') b.wear = {};
            Object.keys(b.wear).forEach(function (sl) { let k = b.wear[sl]; if (!IND_ITEMS[k] || IND_ITEMS[k].wear !== sl) delete b.wear[sl]; });
            b.gh = !!b.gh; b.glass = b.gh && !!b.glass; b.pot = !!b.pot;   // 旧档没有 glass，默认木暖棚
            if (!Array.isArray(b.devs)) b.devs = [];
            b.devs = b.devs.filter(function (d) { return d && IND_DEVS[d.ty] && isFinite(d.x) && isFinite(d.z) && d.id; }).slice(0, IND_DEV_CAP);
            b.devs.forEach(function (d) { if (!d.st || typeof d.st !== 'object') d.st = {}; Object.keys(d.st).forEach(function (k) { if (!IND_ITEMS[k] || !(d.st[k] > 0)) delete d.st[k]; }); d.et = indNum(d.et, 0, 0, 1e3); d.bats = indNum(d.bats, 0, 0, 128) | 0; d.u = indNum(d.u, 0, 0, 64 * IND_BAT_U); d.on = d.on !== false; d.ft = indNum(d.ft, 20, 20, 2000); });
            if (!Array.isArray(b.cookers)) b.cookers = [];
            b.cookers = b.cookers.filter(function (c) { return c && IND_COOK[c.ty] && c.ty !== 'stove' && isFinite(c.x) && isFinite(c.z) && c.id; }).slice(0, indCookCap());
            b.cookers.forEach(function (c) { indFixCook(c, b); });
            b.cseq = indNum(b.cseq, 0, 0, 1e9) | 0; b.cookers.forEach(function (c) { b.cseq = Math.max(b.cseq, c.id); });
            if (b.me && typeof b.me === 'object' && isFinite(b.me.x) && isFinite(b.me.z) && b.me.x >= IND_BASE.x0 && b.me.x <= IND_BASE.x1 && b.me.z >= IND_BASE.z0 && b.me.z <= IND_BASE.z1) b.me = { x: +b.me.x, z: +b.me.z, ry: isFinite(b.me.ry) ? +b.me.ry : 0 }; else delete b.me;   // 任务 147
            b.devs.forEach(function (d) { d.ser = d.ser === true; if (d.ty === 'bank') { d.li = !!d.li; if (d.bats > (d.li ? 128 : 64)) d.bats = d.li ? 128 : 64; d.ni = indNum(d.ni, 0, 0, 64); if (d.um !== undefined) d.um = indNum(d.um, 0, 0, 128 * 720); } d.cy = typeof d.cy === 'string' && indCylParse(d.cy) ? d.cy : null; d.ct = indNum(d.ct, 0, 0, 100); d.pt = indNum(d.pt, 0, 0, 100); if (IND_DEV_FIX[d.ty]) IND_DEV_FIX[d.ty](d); });
            let ids = {}; b.devs.forEach(function (d) { ids[d.id] = d; });
            if (!Array.isArray(b.wires)) b.wires = [];
            b.wires = b.wires.filter(function (w) { return Array.isArray(w) && ids[w[0]] && ids[w[1]] && IND_DEVS[ids[w[0]].ty].src && !IND_DEVS[ids[w[1]].ty].src; });
            if (!b.elems || typeof b.elems !== 'object') b.elems = {};
            Object.keys(b.elems).forEach(function (z) { if (!(+z >= 1 && +z <= 118)) delete b.elems[z]; });
            b.dseq = indNum(b.dseq, 0, 0, 1e9) | 0; b.devs.forEach(function (d) { b.dseq = Math.max(b.dseq, d.id); });
            if (!Array.isArray(b.fires)) b.fires = [];
            b.fires = b.fires.filter(function (f) { return f && isFinite(f.x) && isFinite(f.z); }).slice(0, 30);
            b.fires.forEach(function (f) { f.fuel = indNum(f.fuel, 0, 0, 1e5); f.ashT = indNum(f.ashT, 0, 0, 1e6); });
            if (!Array.isArray(b.animals)) b.animals = [];
            b.animals = b.animals.filter(function (a) { return a && IND_ANIMALS[a.k] && isFinite(a.x) && isFinite(a.z); }).slice(0, IND_ANIMAL_CAP);
            b.animals.forEach(function (a) {   // 繁殖字段：老档没有的当成年、不发情、不冷却
                if (a.born !== undefined) { if (isFinite(a.born)) a.born = Math.min(a.born, b.clock); else delete a.born; }
                a.love = indNum(a.love, 0, 0, IND_BREED.love); a.cd = indNum(a.cd, 0, 0, 1200); a.brk = indNum(a.brk, 0, 0, IND_BREED.birth);
                if (a.brk > 0) { a.bx = indNum(a.bx, a.x, IND_BASE.x0 + 1, IND_BASE.x1 - 1); a.bz = indNum(a.bz, a.z, IND_BASE.z0 + 1, IND_BASE.z1 - 1); } else { delete a.bx; delete a.bz; }
            });
            b.animals.forEach(function (a) { a.food = indNum(a.food, 60, 0, 100); a.woolAt = Math.min(indNum(a.woolAt, 0, 0, 1e9), b.clock + IND_WOOL_EVERY); a.milkAt = Math.min(indNum(a.milkAt, 0, 0, 1e9), b.clock + IND_MILK_EVERY);   // 旧档里记的下次时间比新间隔晚，改成现在 + 新间隔
             a.x = indNum(a.x, 0, IND_BASE.x0 + 1, IND_BASE.x1 - 1); a.z = indNum(a.z, 0, IND_BASE.z0 + 1, IND_BASE.z1 - 1); });
            if (b.surv.hp <= 0) b.surv.hp = 100;
            if (!b.stove || typeof b.stove !== 'object') b.stove = n.stove;
            if (b.bellows) b.stove.bellows = true;   // 老档：基地装过风箱，算装在原来的灶台上
            b.bellows = false;
            indFixCook(b.stove, b);
            rlFixBase(b);   // 管道（任务 57）
            b.sawGoal = b.sawGoal !== false;   // 开场那句话（任务 60）：只有新档是 false，老档没有这个字段就当弹过了
            b.ver = IND_SAVE_VER;
            return b;
        }
        // 存档导出导入（换设备，作者 11-20）：猫盾工业存在 IndexedDB，登记给 js/02d-saveport.js。out 先存一次再读，带上名字；inn 写进导入的名字下，存档版本比这个版本新就不收
        function indPortRead(id) {
            return new Promise(function (res) {
                indDb(function (db) {
                    if (!db) { res(null); return; }
                    try { let q = db.transaction(IND_STORE, 'readonly').objectStore(IND_STORE).get('p_' + id); q.onsuccess = function () { res(q.result || null); db.close(); }; q.onerror = function () { res(null); db.close(); }; } catch (e) { res(null); }
                });
            });
        }
        saveportRegister('industry', {
            out: function () {
                let id = gState.id;
                return (ind && ind.base ? new Promise(function (r) { indSave(r); }) : Promise.resolve()).then(function () { return indPortRead(id); }).then(function (b) { return b ? { id: saveportName(), v: IND_SAVE_VER, base: b } : undefined; });
            },
            inn: function (d) {
                if (!d || !d.id || !d.base || typeof d.base !== 'object') return false;
                if (!(d.v <= IND_SAVE_VER)) return Promise.reject(new Error('猫盾工业存档版本太新'));
                window.__saveportReload = true;
                return new Promise(function (res, rej) {
                    indDb(function (db) {
                        if (!db) { rej(new Error('写不进猫盾工业存档')); return; }
                        try { let tx = db.transaction(IND_STORE, 'readwrite'); tx.objectStore(IND_STORE).put(d.base, 'p_' + d.id); tx.oncomplete = function () { db.close(); res(true); }; tx.onerror = function () { db.close(); rej(new Error('写不进猫盾工业存档')); }; } catch (e) { rej(e); }
                    });
                });
            }
        });
        function indLoad(cb) {
            let key = indKey(), slot = IND_SLOT;
            if (slot === 'wild') { cb(indFixBase(null)); return; }   // 荒野自己有存档（w_），这里只要一份不存盘的空基地撑起场景
            indDb(function (db) {
                if (!db) { cb(indNewBase()); return; }
                try {
                    let q = db.transaction(IND_STORE, 'readonly').objectStore(IND_STORE).get(key);
                    q.onsuccess = function () {
                        if (q.result || (slot !== 'casual' && slot !== 'hard')) { cb(indFixBase(q.result)); db.close(); return; }
                        // 这个存档位还没有存档：老的 p_ 存档规则对得上就拿来当这个位的存档（老的留着不动），对不上就是新世界
                        let q2 = db.transaction(IND_STORE, 'readonly').objectStore(IND_STORE).get('p_' + (gState.id || 'guest'));
                        q2.onsuccess = function () { let o = q2.result; cb(indFixBase(o && o.rule === slot ? JSON.parse(JSON.stringify(o)) : null)); db.close(); };
                        q2.onerror = function () { cb(indFixBase(null)); db.close(); };
                    };
                    q.onerror = function () { cb(indNewBase()); db.close(); };
                } catch (e) { cb(indNewBase()); }
            });
        }
        let IND_SAVING = 0, IND_SAVE_SEQ = 0, IND_SAVE_PUT = 0;   // IND_SAVE_SEQ：第几次存；IND_SAVE_PUT：已经开始写的最新一次
        function indSave(cb) {
            if (!ind || !ind.base || window.__saveportReload) { if (cb) cb(false); return; }   // 导入存档的时候别把内存里的旧档写回去（js/02d-saveport.js）
            if (ind.where === 'base' && !ind.loading && ind.p) ind.base.me = { x: Math.round(ind.p.x * 100) / 100, z: Math.round(ind.p.z * 100) / 100, ry: Math.round(camera.rotation.y * 1000) / 1000 };   // 任务 147：基地里记下人站的位置和朝向
            let data = JSON.parse(JSON.stringify(ind.base)), key = indKey();
            data.bag = ind.where === 'base' ? JSON.parse(JSON.stringify(ind.bag)) : {};   // 基地里背包跟着存；在远征里的不存（回不来就丢了）
            IND_SAVING++;
            let seq = ++IND_SAVE_SEQ;
            indDb(function (db) {
                let done = function (ok) { IND_SAVING--; if (db) try { db.close(); } catch (e) { } if (cb) cb(ok); };
                if (!db) { done(false); return; }
                if (seq < IND_SAVE_PUT) { done(true); return; }   // 后存的那次已经先写了：旧的不再盖上去（两次存档几乎同时，库打开的先后不一定）
                IND_SAVE_PUT = seq;
                try {
                    let tx = db.transaction(IND_STORE, 'readwrite');
                    tx.objectStore(IND_STORE).put(data, key);
                    tx.oncomplete = function () { done(true); };
                    tx.onerror = function () { done(false); };
                } catch (e) { done(false); }
            });
        }

        // ── 背包（24 格，每格最多 99，同一种能占多格）──
        // ind.bag 是 { 物品: 总数 }，格子是算出来的：每种按 99 一格切开，按放进来的先后排
        function indStackOf(k) { let d = IND_ITEMS[k]; return d && d.stack || IND_STACK; }   // 这种东西一格最多放几个（任务 146）
        function indSlotsOf(B) { let n = 0; Object.keys(B).forEach(function (k) { n += Math.ceil(B[k] / indStackOf(k)); }); return n; }
        // 往 B（cap 格，0 = 不限）里最多还能放几个 k
        function indFits(B, cap, k, n) {
            if (!cap) return n;
            let c = B[k] || 0, free = cap - indSlotsOf(B);
            let st = indStackOf(k); return Math.max(0, Math.min(n, (Math.ceil(c / st) + free) * st - c));
        }
        // 任务 122：带耐久的东西，格子下面一条细耐久条。满的不显示，用过才出现；断了的是空红框。每种只在第一格显示，别的格是没用过的
        function indDuraFrac(k) {
            if (/^broken_/.test(k)) return 0;
            let T = typeof mbDurTab === 'function' ? mbDurTab(k) : null; if (!T || !ind.base || !ind.base.dura) return null;
            let cur = ind.base.dura[k]; if (!(cur > 0)) return null;
            let mx = mbMax(k); if (!(mx > 0) || cur >= mx) return null;
            return Math.max(0, Math.min(1, cur / mx));
        }
        function indDuraBar(k, i, SL, abs) {
            for (let j = 0; j < i; j++) if (SL[j] && SL[j].k === k) return '';
            let f = indDuraFrac(k); if (f === null) return '';
            let col = f > 0.5 ? '#43a047' : f >= 0.2 ? '#fbc02d' : '#e53935';
            return '<span class="ind-dura" style="' + (abs ? 'position:absolute;left:3px;right:3px;bottom:2px;' : 'display:block;margin-top:2px;') + 'height:3px;border-radius:2px;background:#e0e0e0;' + (f === 0 ? 'outline:1px solid #e53935;' : '') + '"><span style="display:block;height:3px;border-radius:2px;width:' + Math.round(f * 100) + '%;background:' + col + ';"></span></span>';
        }
        // 任务 123：背包刚变满的那一刻弹红字，剩 2 格弹一次橙字；回到有空位再满才再弹
        function indBagWatch() {
            let free = indBagSlots() - indSlots().length, W = ind.bagW = ind.bagW || { f: free, warned: false, fullShown: false };
            if (free > 2) { W.warned = false; W.fullShown = false; }
            else if (free > 0) { W.fullShown = false; if (free <= 2 && !W.warned && W.f > free) { W.warned = true; indFlash('<b style="color:#ef6c00">背包快满了</b>'); } }
            else if (!W.fullShown) { W.fullShown = true; W.warned = true; if (W.f > free) indFlash('<b style="color:#e53935">背包满了</b>'); }
            W.f = free;
        }
        // 不认识的物品 key 跳过（任务 61）
        function indSlots() { let L = []; Object.keys(ind.bag).forEach(function (k) { if (!IND_ITEMS[k]) return; let c = ind.bag[k], st = indStackOf(k); while (c > 0) { L.push({ k: k, n: Math.min(st, c) }); c -= st; } }); return L; }
        function indBagAdd(k, n) {
            if (IND_ELEM_OF[k] && ind.base && !ind.base.elems[IND_ELEM_OF[k]]) { ind.base.elems[IND_ELEM_OF[k]] = 1; indFlash('元素表点亮了：' + indElemName(IND_ELEM_OF[k])); }
            let B = ind.bag, take = indFits(B, indBagSlots(), k, n);
            if (take > 0) { B[k] = (B[k] || 0) + take; if (ind.base) (ind.base.seenK = ind.base.seenK || {})[k] = 1; }   // 见过的东西（任务 105：准星信息里没见过的产物写"？"）
            return take;
        }
        function indBagDel(k, n) { let B = ind.bag; if (!B[k]) return 0; let t = Math.min(n, B[k]); B[k] -= t; if (B[k] <= 0) delete B[k]; return t; }
        const IND_HOTBAR = 10;   // 快捷栏 = 背包前 10 格（任务 17）
        function indSel() { let L = indSlots(); if (!L.length) return null; ind.selIdx = Math.max(0, Math.min(ind.selIdx, L.length - 1)); return L[ind.selIdx].k; }
        function indSelect(k) { let L = indSlots(), i = L.findIndex(function (x) { return x.k === k; }); if (i >= 0) ind.selIdx = i; }
        function indToolBonus(need) { let b = 0; Object.keys(ind.bag).forEach(function (k) { let d = IND_ITEMS[k]; if (d.tool && d.tool >= need && d.bonus) b = Math.max(b, d.bonus); }); return b; }
        function indTool() { let t = 0; Object.keys(ind.bag).forEach(function (k) { if (IND_ITEMS[k].tool) t = Math.max(t, IND_ITEMS[k].tool); }); return t; }
        function indCool(k) { return (IND_ITEMS[k] && IND_ITEMS[k].hot) || k; }
        // 把东西放回仓库箱（设备里的东西这类）：优先不限格数的那个，没有就任意一个箱子，都没有放进背包
        function indBoxTarget() { let C = ind.base.chests; return C.filter(function (c) { return c.big; })[0] || C[0] || null; }
        // 返回 { box, bag, ground }：放进仓库箱几个、背包几个、掉在地上几个，总数守恒。
        // 东西"收进来"的统一顺序（任务 26）：背包 → 仓库箱（不限格的先，再有空格的 30 格箱子）→ 脚边地上。玩家自己点"放进箱子"的另算
        function indBoxAdd(k, n) {
            k = indCool(k);   // 仓库箱里的烫锭当它凉了
            let r = { box: 0, bag: 0, ground: 0 }; if (!(n > 0)) return r;
            { let t = indBagAdd(k, n); r.bag = t; n -= t; }
            let C = ind.base.chests, order = C.filter(function (c) { return c.big; }).concat(C.filter(function (c) { return !c.big; }));
            for (let i = 0; i < order.length && n > 0; i++) {
                let c = order[i], t = c.big ? n : indFits(c.items, IND_CHEST_SLOTS, k, n);
                if (t > 0) { c.items[k] = (c.items[k] || 0) + t; r.box += t; n -= t; }
            }
            if (n > 0) { indDropAtFeet(k, n); r.ground = n; }
            return r;
        }
        // 任务 141：给玩家东西、绝不让东西凭空没了。顺序：背包 → 仓库箱（只在基地）→ 脚边地上；返回给了几个（总是 n）。
        // 用在"先从来源扣掉、再给玩家"的地方（桶装水、收家具、钻木取火……）；需要"装不下就不执行"的地方（采集、捡东西、合成、雕刻）先查再做，不走这里。
        function indGive(k, n) {
            if (!(n > 0)) return 0;
            if (ind.where === 'base') { indBoxAdd(k, n); return n; }
            let t = indBagAdd(k, n); if (t < n) indDropAtFeet(k, n - t);
            return n;
        }
        // 放不下的东西掉在脚边（不限 IND_ITEM_CAP：宁可地上多，也不能让东西凭空没了）
        function indDropAtFeet(k, n) {
            let G = ind.where === 'trip' ? (ind.tripGround || (ind.tripGround = [])) : ind.base.ground, f = indFace();
            for (let i = 0; i < n; i++) {
                let a = (G.length + i) * 2.399, rr = 0.25 * Math.sqrt((G.length + i) % 12);
                G.push({ k: k, x: ind.p.x + f.x * 1.0 + Math.cos(a) * rr, z: ind.p.z + f.z * 1.0 + Math.sin(a) * rr });
            }
            ind.itemDirty = true;
        }
        function indRand() { return ind && ind.rng ? ind.rng() : Math.random(); }
        function indRoll(a) { return a[0] + Math.floor(indRand() * (a[1] - a[0] + 1)); }

        // ── 时间 ──
        function indDayNo() { return Math.floor(ind.base.clock / IND_DAY) + 1; }
        function indTod() { return ind.base.clock % IND_DAY; }
        function indIsNight() { return indTod() >= IND_DUSK; }
        // 白天 0～900 秒 = 06:00～21:00，夜里 900～1200 = 21:00～06:00
        function indClockTxt() {
            let t = indTod(), h = t < IND_DUSK ? 6 + t / 60 : 21 + (t - IND_DUSK) / (300 / 9);
            h = h % 24; let hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
            return '第 ' + indDayNo() + ' 天 ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
        }
        function indDark() {
            let t = indTod();
            if (t < IND_DUSK - 60) return t < 30 ? 1 - t / 30 : 0;
            if (t < IND_DUSK) return (t - (IND_DUSK - 60)) / 60;
            return 1;
        }

        // 季节：一季 3 天，春夏秋冬轮
        function indSeason() { return Math.floor((indDayNo() - 1) / IND_SEASON_DAYS) % 4; }
        function indSeasonTxt() { return IND_SEASONS[indSeason()].name + '天，第 ' + ((indDayNo() - 1) % IND_SEASON_DAYS + 1) + '/' + IND_SEASON_DAYS + ' 天'; }
        function indInGh(x, z) { let G = indGhBox(); return ind.base.gh && x >= G.x0 && x <= G.x1 && z >= G.z0 && z <= G.z1; }
        function indCropSeasonOK(c) { return indInGh(c.x, c.z) || IND_CROPS[c.k].s.indexOf(indSeason()) >= 0; }
        // 火：基地的篝火存档，远征的篝火只在这一趟
        function indFires() { return ind.where === 'base' ? ind.base.fires : (ind.tripFires || []); }
        // 气温：季节 + 昼夜 + 地貌 + 火 + 下水
        function indOnMoon() { return !!(ind && ind.map && ind.map.moon && ind.where === 'trip'); }   // 月球（任务 127）：没有生存系统，气温固定 20°C、没有水、不因冷热掉血，M5 才做真的
        function indAirTemp() {
            if (indOnMoon()) return 20;
            let t = IND_SEASONS[indSeason()].t, tod = indTod();
            if (indIsNight()) t -= 8; else if (tod > 300 && tod < 700) t += 3;
            if (ind.where === 'trip') {
                let bm = indBiome(ind.map, ind.p.x, ind.p.z);
                if (bm === 'desert') t += indIsNight() ? -4 : 10;
                else if (bm === 'mountain' || bm === 'ancient') t -= 5;
                ind.map.volc.forEach(function (v) { let d = Math.hypot(ind.p.x - v.x, ind.p.z - v.z); if (d < v.r * 1.6) t += 25 * (1 - d / (v.r * 1.6)); });
                if (indInWater() && !ind.onRaft) t -= IND_BODY.waterCold;
            } else {
                let hot = 0;   // 灶台、小熔炉、大窑 4 米内取暖，取最热的一个
                indCooks().forEach(function (c) { if (c.C.temp > 100 && Math.hypot(ind.p.x - c.x, ind.p.z - c.z) < IND_BODY.fireR + (c.ty === 'kiln' ? 1 : 0)) hot = Math.max(hot, Math.min(12, c.C.temp / 80)); });
                if (rlGenHeat(ind.p.x, ind.p.z)) hot = Math.max(hot, 600 / 80);   // 任务 151：自带炉膛的蒸汽发电机烧着，4 米内取暖，按中火 600°C 算
                t += hot;
                if (typeof shShadeAt === 'function' && !indIsNight() && shShadeAt(ind.p.x, ind.p.z)) t -= 3;   // 站在树荫里体感低 3 度
            }
            if (indFires().some(function (f) { return f.fuel > 0 && Math.hypot(ind.p.x - f.x, ind.p.z - f.z) < IND_BODY.fireR; })) t += IND_BODY.fireHeat;
            if (ind.where === 'base' || ind.wildMode) {   // 屋里比外面暖；屋里 4 米内有火在烧，至少 18°C
                let h = indHouseAt(ind.p.x, ind.p.z);
                if (h) { t += (ind.wildMode && WL_WARM[h.ty]) || IND_HOUSE[h.ty].warm; if (indHouseFireIn(h)) t = Math.max(t, IND_HOUSE_MIN); }
            }
            return t;
        }
        // 取暖范围（任务 116）：烧着的篝火 4 米内；基地里点着的灶台／小熔炉／石炉 4 米内、大窑 5 米内
        const IND_WARM = { back: 0.15 };
        function indNearHeat() {
            if (!ind || !ind.p) return false;
            if (indFires().some(function (f) { return f.fuel > 0 && Math.hypot(ind.p.x - f.x, ind.p.z - f.z) < IND_BODY.fireR; })) return true;
            if (ind.where !== 'base') return false;
            if (typeof rlGenHeat === 'function' && rlGenHeat(ind.p.x, ind.p.z)) return true;
            return indCooks().some(function (c) { return c.C.fire > 0 && c.C.temp > 100 && Math.hypot(ind.p.x - c.x, ind.p.z - c.z) < IND_BODY.fireR + (c.ty === 'kiln' ? 1 : 0); });
        }
        function indHeavy() { let f = 1; Object.keys(ind.base.wear).forEach(function (sl) { f *= IND_ITEMS[ind.base.wear[sl]].heavy || 1; }); return f; }   // 防爆服 ×0.6
        function indWarmth() { let w = 0; Object.keys(ind.base.wear).forEach(function (sl) { w += IND_ITEMS[ind.base.wear[sl]].warm || 0; }); return w; }
        // 站在水里：基地的水池（2×2）、自己挖的有水的池子格、井，或者出门地图的浅水（深水游泳不算）
        function indInPondWater() {
            let x = ind.p.x, z = ind.p.z;
            if (ind.where === 'trip') { let d = indWaterDepth(x, z); return d > IND_WATER.wet && d < IND_WATER.shallow; }
            if (ind.where !== 'base') return false;
            let P = IND_BASE_ST.pool, B = ind.base;
            if (!B.off.pool && Math.abs(x - P.x) <= 1 && Math.abs(z - P.z) <= 1 && plW() > 0) return true;
            if (pdCells().some(function (c) { return c.w > 0.05 && Math.abs(x - c.i) <= 0.5 && Math.abs(z - c.j) <= 0.5; })) return true;
            return wlList().some(function (w) { return Math.abs(x - w.i) <= 0.5 && Math.abs(z - w.j) <= 0.5; });
        }
        function indBodyTick(dt) {
            let S = ind.base.surv, B = IND_BODY, eff = indAirTemp() + indWarmth() * B.warmMul; if (typeof fnEff === 'function') { eff = fnEff(eff); fnBodyCool(S, dt); }   // 电风扇（19-industry-fan.js）
            if (eff < B.cold) S.temp -= (B.cold - eff) * B.rate * dt;
            else if (eff > B.hot) S.temp += (eff - B.hot) * B.rate * dt;
            else { let bk = B.back * (S.temp > 39 ? 3 : 1) * dt; S.temp += Math.max(-bk, Math.min(bk, 37 - S.temp)); }
            if (indNearHeat() && S.temp < 37) S.temp = Math.min(37, S.temp + IND_WARM.back * dt);   // 任务 116：站在烧着的火边，体温每秒多回 0.15°C
            if (S.temp < B.chill && (ind.coldWarn || 0) < 1) { ind.coldWarn = 1; indFlash('冷，找火取暖'); }   // 任务 116：掉血前预警
            if (S.temp < B.freeze && (ind.coldWarn || 0) < 2) { ind.coldWarn = 2; indFlash('快冻死了'); }
            if (S.temp >= B.chill + 0.5) ind.coldWarn = 0;
            if (indInPondWater() && S.temp > IND_BODY.waterMin) S.temp = Math.max(IND_BODY.waterMin, S.temp - IND_BODY.waterCool * dt);   // 站在池子、井、浅水里体温每秒 −0.1°C，最低 36（任务 90）
            S.temp = Math.max(25, Math.min(ind.cave && typeof MB !== 'undefined' ? Math.max(38, MB.caveTempMax) : 45, S.temp));   // 任务 84：洞里体温最高 38
            if (typeof shFarmHeat === 'function') shFarmHeat(dt);   // 夏天农田边干活会中暑（19-industry-shade.js）
            if (S.temp > 38.5 && !ind.heatHint) { ind.heatHint = true; indFlash('太热了，离窑远点，喝点水'); } else if (S.temp < 38) ind.heatHint = false;
        }
        // 基地外面的草地按季节换颜色（冬天是雪）
        const IND_GRASS = [0xa5d6a7, 0x81c784, 0xd7c27a, 0xeceff1];
        function indSeasonLook() {
            if (!ind.grass || ind.where !== 'base') return;
            let se = indSeason(); if (se === ind.grassSeason) return;
            ind.grassSeason = se; ind.grass.material.color.setHex(IND_GRASS[se]);
        }
        // 篝火烧掉燃料：和灶台一样，每烧掉 2 根木头的燃料（120）攒 1 份草木灰，灭了灰掉在原地，左键捡（基地里的才有，远征的篝火灰不留）
        function indFireBurn(f, secs) {
            let b = Math.min(secs, f.fuel); if (b <= 0) return;
            f.fuel -= b; f.ashT = (f.ashT || 0) + b;
            if (f.fuel <= 0) {
                f.fuel = 0; ind.fireDirty = true;
                let n = Math.floor(f.ashT / (IND_ASH_PER * 60)); f.ashT -= n * IND_ASH_PER * 60;
                if (ind.where === 'base' && n > 0) {
                    for (let i = 0; i < n && ind.base.ground.length < IND_ITEM_CAP; i++) { let a = i * 2.4; ind.base.ground.push({ k: 'ash', x: f.x + Math.cos(a) * 0.35 * (i % 3), z: f.z + Math.sin(a) * 0.35 * (i % 3) }); }
                    ind.itemDirty = true; if (!ind.sleeping) indFlash('篝火灭了，留下 ' + n + ' 份草木灰');
                }
            }
        }
        function indFireTick(dt) { indFires().forEach(function (f) { if (f.fuel > 0) indFireBurn(f, dt); }); }

        // ── 动物 ──
        function indAnimals() { return ind.where === 'base' ? ind.base.animals : (ind.wild || []); }
        function indFoodTxt(k) { return IND_ANIMALS[k].food.map(indName).join('、'); }
        // 繁殖和长大：只在基地里、时间在走的时候进行；出远征的时候幼崽的长大时间停着（回来不会多出一圈动物）
        function indBreedTick(dt) {
            let B = ind.base.animals, clock = ind.base.clock;
            if (ind.where !== 'base') { B.forEach(function (a) { if (indIsBaby(a)) a.born += dt; }); return; }
            B.forEach(function (a) {
                if (a.love > 0) a.love = Math.max(0, a.love - dt);
                if (a.cd > 0) a.cd = Math.max(0, a.cd - dt);
                if (indIsBaby(a)) {
                    if (a.food <= 0) a.born += dt;   // 饿着不长
                    else if (clock >= a.born + IND_BREED.grow) { delete a.born; a.woolAt = clock + IND_WOOL_EVERY; a.milkAt = clock + IND_MILK_EVERY; ind.animalDirty = true; indFlash(IND_ANIMALS[a.k].name + '长大了'); }
                }
                if (a.brk > 0) {
                    a.brk -= dt;
                    if (a.brk <= 0) {
                        a.brk = 0;
                        if (B.length < IND_ANIMAL_CAP) B.push({ k: a.k, x: a.bx, z: a.bz, food: 60, born: clock, woolAt: clock + IND_WOOL_EVERY, milkAt: clock + IND_MILK_EVERY, love: 0, cd: 0, brk: 0 }), indFlash(IND_ANIMALS[a.k].name + '生了一只幼崽');
                        delete a.bx; delete a.bz; indSave();
                    }
                }
            });
            // 配对：两只都在发情、同种、成年、3 米内
            for (let i = 0; i < B.length; i++) {
                let a = B[i]; if (!(a.love > 0) || indIsBaby(a) || a.brk > 0) continue;
                for (let j = i + 1; j < B.length; j++) {
                    let b = B[j];
                    if (b.k !== a.k || !(b.love > 0) || indIsBaby(b) || b.brk > 0 || Math.hypot(a.x - b.x, a.z - b.z) > IND_BREED.near) continue;
                    a.love = b.love = 0; a.cd = b.cd = IND_BREED.cd[a.k]; a.brk = IND_BREED.birth; a.bx = (a.x + b.x) / 2; a.bz = (a.z + b.z) / 2;
                    break;
                }
            }
        }
        function indAnimalTick(dt, live) {
            let A = indAnimals(), base = ind.where === 'base';
            if (live) indBreedTick(dt);
            A.forEach(function (a, i) {
                if (base && live) { a.food = Math.max(0, a.food - (a.k === 'dog' || a.k === 'cat' ? MB.petFood : IND_ANIMAL_HUNGER) * dt); mbPetLife(a, a.x, a.z, dt, false); }   // 狗猫每分钟 −1、保湿度（任务 70）
                if (a.fight || mbAsleep(a)) return;   // 在打怪（位置在 19-industry-mob.js 里动）、睡着了：不走
                let sp = 1.2, tx, tz;
                if (a.call > 0) {   // 听到铃铛：走到玩家身边
                    a.call -= dt;
                    let d = Math.hypot(ind.p.x - a.x, ind.p.z - a.z);
                    if (d > 2) { tx = ind.p.x; tz = ind.p.z; sp = Math.min(9, 2 + d); } else { tx = a.x; tz = a.z; a.call = 0; }
                } else if (!base && a.follow) {
                    let d = Math.hypot(ind.p.x - a.x, ind.p.z - a.z);
                    if (d > 2.5) { tx = ind.p.x; tz = ind.p.z; sp = Math.min(9, 2 + d); } else { tx = a.x; tz = a.z; }
                } else if (!base && fmFlee(a, dt)) {   // 野兔、野鹿见人就跑（19-industry-farm.js）
                    tx = a.tx; tz = a.tz; sp = FM.fleeSp;
                } else {
                    a.wt = (a.wt || 0) - dt;
                    if (a.wt <= 0 || a.tx === undefined) {
                        a.wt = 3 + indHash(i, Math.floor(ind.t), 7) * 5;
                        let ang = indHash(i, Math.floor(ind.t * 3), 11) * Math.PI * 2, r = indHash(i, Math.floor(ind.t * 5), 13) * 5;
                        a.tx = a.x + Math.cos(ang) * r; a.tz = a.z + Math.sin(ang) * r;
                    }
                    tx = a.tx; tz = a.tz;
                }
                let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
                if (d > 0.1) { let st = Math.min(d, sp * dt); a.x += dx / d * st; a.z += dz / d * st; a.ry = Math.atan2(dx, dz); }
                if (base) { a.x = Math.max(IND_BASE.x0 + 1, Math.min(IND_BASE.x1 - 1, a.x)); a.z = Math.max(IND_BASE.z0 + 1, Math.min(IND_BASE.z1 - 1, a.z)); }
                else if (!ind.wildMode) { a.x = Math.max(-IND_MAP + 2, Math.min(IND_MAP - 2, a.x)); a.z = Math.max(-IND_MAP + 2, Math.min(IND_MAP - 2, a.z)); }
            });
        }
        function indSyncAnimals() {
            if (!ind.animalMesh) return;
            indModelBegin(ind.animalMesh);
            let A = indAnimals(), n; if (ind.where === 'trip') { let vr = indViewR() + IND_VIEW.margin; A = A.filter(function (a) { return Math.hypot(a.x - ind.p.x, a.z - ind.p.z) <= vr; }); } n = Math.min(A.length, 120);
            for (let i = 0; i < n; i++) {
                let a = A[i], D = IND_ANIMALS[a.k], y = indGround(a.x, a.z);
                let sc = ind.where === 'base' && indIsBaby(a) ? IND_BREED.baby : 1;
                indModelPut(ind.animalMesh, a.k, a.love > 0 ? 0xffb9d0 : 0xffffff, a.x, y, a.z, a.ry || 0, D.size[2] * sc, D.size[1] * sc, D.size[0] * sc);
            }
            indModelEnd(ind.animalMesh);
        }
        // 左键对着动物：野生的喂它爱吃的（喂够就跟着你）；基地里的喂食、剪羊毛、拿空桶挤牛奶
        function indAnimalAct(a) {
            let D = IND_ANIMALS[a.k], k = indSel(), clock = ind.base.clock;
            mbBark(a);   // 点驯服的狗它叫一声（任务 70），再接着原来的
            if (D.wildOnly) { indFlash(D.name + '不能驯：拿着工具对着它按住右键 1 秒'); return false; }
            if (ind.where === 'trip') {
                if (a.follow) { indFlash(D.name + '跟着你呢，走回撤离点就一起回家'); return false; }
                if (!k || D.food.indexOf(k) < 0) { indFlash('野生的' + D.name + '，爱吃：' + indFoodTxt(a.k)); return false; }
                indBagDel(k, 1); a.fed = (a.fed || 0) + 1;
                if (a.fed >= D.tame) { a.follow = true; indFlash(D.name + '跟着你了！'); achTame(a.k); }
                else indFlash(D.name + '吃了，还要喂 ' + (D.tame - a.fed) + ' 次');
                return true;
            }
            if (k && D.food.indexOf(k) >= 0) {
                // 能不能喂成发情：成年、饱食 ≥ 70、没冷却、没在发情／怀着
                let canLove = !indIsBaby(a) && a.food >= IND_BREED.food && !(a.cd > 0) && !(a.love > 0) && !(a.brk > 0);
                if (canLove && ind.base.animals.length >= IND_ANIMAL_CAP) { indFlash('圈满了，' + IND_ANIMAL_CAP + ' 只'); return false; }   // 吃的不扣
                if (a.food >= 95 && !canLove) { indFlash(D.name + '吃饱了'); return false; }
                indBagDel(k, 1); a.food = Math.min(100, a.food + 30);
                if (canLove) { a.love = IND_BREED.love; indSave(); indFlash('喂了' + D.name + '，它发情了，' + IND_BREED.love + ' 秒内再喂旁边同种的一只'); return true; }
                indSave(); indFlash('喂了' + D.name + '，饱食 ' + Math.round(a.food) + ''); return true;
            }
            if (a.k === 'cow' && indIsEmptyCont(k)) {
                if (indIsBaby(a)) { indFlash('还小，挤不了奶'); return false; }
                if (a.food < 30) { indFlash(D.name + '饿了，爱吃：' + indFoodTxt(a.k)); return false; }
                if (clock < a.milkAt) { indFlash('牛奶还要等 ' + Math.ceil(a.milkAt - clock) + ' 秒'); return false; }
                let mm = indContOf(k).mat; indBagDel(k, 1); indGive(indFilledKey('milk', mm), 1); a.milkAt = clock + IND_MILK_EVERY; indSave(); indFlash('挤了一桶牛奶'); return true;
            }
            if (a.k === 'sheep' && tlKind(k) === 'shears') {
                if (indIsBaby(a)) { indFlash('还小，没有毛'); return false; }
                if (a.food < 30) { indFlash(D.name + '饿了，爱吃：' + indFoodTxt(a.k)); return false; }
                if (clock < a.woolAt) { indFlash('羊毛还要等 ' + Math.ceil(a.woolAt - clock) + ' 秒'); return false; }
                if (indFits(ind.bag, indBagSlots(), 'wool', 2) <= 0) { indFlash('背包满了'); return false; }
                if (ind.shear && ind.shear.a === a) { indFlash('正在剪 ' + Math.floor(ind.shear.t / IND_SHEAR_T * 100) + '%'); return false; }
                ind.shear = { a: a, t: 0 }; indFlash('开始剪毛：拿着剪刀，别离羊太远，3 米'); return true;   // 边走边剪（任务 2.6）
            }
            // 手里的东西对它没用：只显示状态，不吃东西、不剪毛
            indFlash(D.name + indAnimalState(a) + '　饱食 ' + Math.round(a.food) + (a.food < 30 ? '，饿了' : '') + (a.k === 'sheep' ? '，' + (clock >= a.woolAt ? '能剪毛了，拿剪刀' : '毛还要 ' + Math.ceil(a.woolAt - clock) + ' 秒') : a.k === 'cow' ? '，' + (clock >= a.milkAt ? '能挤奶了，拿空桶' : '奶还要 ' + Math.ceil(a.milkAt - clock) + ' 秒') : '') + '，爱吃：' + indFoodTxt(a.k));
            return false;
        }

        // ── 进出 ──
        let ind = null;
        document.addEventListener('visibilitychange', function () { if (document.hidden && ind && !ind.over && !ind.loading) indSave(); });
        window.addEventListener('pagehide', function () { if (ind && !ind.loading) indSave(); }); window.addEventListener('beforeunload', function () { if (ind && !ind.loading) indSave(); });   // 任务 145：关页面前也存   // 切走或关页面前存一次
        // 任务 110："背包满了"停 2.5 秒，期间别的提示接在它后面，不把它盖掉
        // 任务 104：点了第一个设备之后取消连线（不耗线）。Esc、点空地、HUD 上"取消连线"按钮
        function indCancelWire() {
            if (!ind || !(ind.wirePend || ind.sigPend)) return false;
            ind.wirePend = null; ind.sigPend = null; ind.devDirty = true; indFlash('取消连线'); return true;
        }
        // 提示里的数字不留长尾小数：三位以上小数一律四舍五入到两位，末尾的零去掉（1.0499999999999998 → 1.05）
        function indTidyNum(s) { return typeof s === 'string' ? s.replace(/\d+\.\d{3,}/g, function (m) { return String(Math.round(parseFloat(m) * 100) / 100); }) : s; }
        function indFlash(t) {
            t = indTidyNum(t);
            try {
                let full = /^背包满了/.test(String(t)), now = performance.now();
                if (!full && indFlash.fullUntil > now && indFlash.fullTxt) t = indFlash.fullTxt + '　' + t;
                blazeFlash(t);
                if (full) { indFlash.fullUntil = now + 2500; indFlash.fullTxt = t; }
                if (full || indFlash.fullUntil > now) { let el = document.getElementById('blaze-flash'); clearTimeout(blazeFlash._t); clearTimeout(indFlash._hide); indFlash._hide = setTimeout(function () { if (el) el.style.opacity = '0'; }, Math.max(1100, indFlash.fullUntil - now)); }
                else clearTimeout(indFlash._hide);
            } catch (e) { }
        }
        // ── 任务 105：准星对着的东西，信息显示在屏幕顶部：名字（最大）、能做出的东西（主线的排前面，最多 4 个，没见过的写"？"）、要什么镐、还剩几份、状态、饱食；最后一行是操作 ──
        const IND_MAINLINE = ['ingot_cu', 'bronze', 'ingot_fe', 'steel', 'brick_fire', 'ingot_al', 'dev_el', 'dev_asu'];   // 到火箭那条路上的（docs/achievements.md 主线、docs/rocket-steps.md）
        function indSeen(k) { let B = ind.base; return !!((B.seenK && B.seenK[k]) || ind.bag[k] || (B.box && B.box[k]) || (B.chests || []).some(function (c) { return c.items && c.items[k]; })); }
        function indMakes(k) {
            let out = [];
            IND_RECIPES.forEach(function (r) { if (r.in[k] && indCookAllowed(r)) Object.keys(r.out).forEach(function (o) { if (o !== k && out.indexOf(o) < 0 && IND_ITEMS[o]) out.push(o); }); });
            IND_CRAFT.forEach(function (r) { if (r.in[k] && r.out && IND_ITEMS[r.out] && indCraftShow(r) && out.indexOf(r.out) < 0 && r.out !== k) out.push(r.out); });
            return out.map(function (o, i) { return { k: o, m: IND_MAINLINE.indexOf(indCool(o)), i: i }; }).sort(function (a, b) { return (a.m < 0 ? 99 : a.m) - (b.m < 0 ? 99 : b.m) || a.i - b.i; }).map(function (x) { return x.k; });
        }
        function indTopExtra(a) {
            if (!a || !a.o) return [];
            let k = null, X = [];
            if (a.kind === 'item') k = a.o.k;
            else if (a.kind === 'node') { let nd = IND_NODES[a.o.key]; if (!nd) return X; k = a.o.tree ? 'wood' : a.o.key === 'seeds' ? a.o.seed : (nd.out || a.o.key); if (!a.o.tree && nd.tool >= 1 && !a.o.hard && !a.o.crack) X.push((indTool() >= nd.tool ? '' : '<b style="color:#ffab91">') + '要' + IND_TOOL_NAME[nd.tool] + '或更好' + (indTool() >= nd.tool ? '' : '</b>')); }
            if (k && IND_ITEMS[k]) { let M = indMakes(k); if (M.length) { let known = M.filter(function (o) { return indSeen(o) || IND_MAINLINE.indexOf(indCool(o)) >= 0 && indSeen(indCool(o)); }), unk = M.length - known.length; X.unshift('能做：' + (known.length ? known.slice(0, 4).map(function (o) { return indName(o); }).join('、') + (known.length > 4 ? '等' : '') + (unk ? '，还有 ' + unk + ' 样没发现' : '') : '还有 ' + unk + ' 样没发现')); } }   // 没见过的不再写一串问号
            return X;
        }
        function indTopHtml(a, hint) {
            if (!hint) return '';
            hint = indTidyNum(hint);
            let i = hint.indexOf('<br>'), head = i >= 0 ? hint.slice(0, i) : hint, ops = i >= 0 ? hint.slice(i + 4) : '';
            if (/^<small>/.test(head)) { ops = hint; head = ''; }
            ops = ops.replace(/<small>要[^<]*(稿|镐)<\/small>/g, '');   // 要什么镐写在信息那一行
            let name = head, rest = '';
            if (a && head && head.charAt(0) !== '<') { let m = head.match(/^([^　 （(：]+)(.*)$/); if (m) { name = m[1]; rest = m[2].replace(/^[　 ]+/, ''); } }
            let info = [rest].concat(a ? indTopExtra(a) : []).filter(function (x) { return x; }).join('　');
            return (name ? '<div style="font-size:21px;font-weight:bold;">' + name + '</div>' : '') + (info ? '<div style="font-size:14px;">' + info + '</div>' : '') + (ops ? '<div style="font-size:13px;opacity:.95;">' + ops + '</div>' : '');
        }
        // 背包放不下这次采到的东西（任务 110）：准星提示改成红字"背包满了"
        function indNodeFull(o) {
            let nd = IND_NODES[o.key]; if (!nd || o.hard || o.crack || o.key === 'oil' || o.key === 'vent_ng') return false;
            let key = o.tree ? 'wood' : o.key === 'seeds' ? o.seed : (nd.out || o.key);
            return !!IND_ITEMS[key] && indFits(ind.bag, indBagSlots(), key, 1) <= 0;
        }
        const IND_FULL_TXT = '<b style="color:#e53935">背包满了</b>';
        const IND_GUARD = 60;
        function indEnter() {
            if (!indVisible() || ind) return;
            ind = { loading: true };
            indLoad(function (base) {
                if (!ind || !ind.loading) return;
                indStart(base);
            });
        }
        // 任务 147：基地里的站位。回来时站在上次退出的地方，不安全（压在设备家具上、水池里、墙里）就找最近的空地，找不到用默认位置
        function indMeFree(x, z) {
            let B = ind.base, S = IND_BASE_ST, bad = false;
            if (x < IND_BASE.x0 + 0.6 || x > IND_BASE.x1 - 0.6 || z < IND_BASE.z0 + 0.6 || z > IND_BASE.z1 - 0.6) return false;
            if (!B.off.pool && Math.hypot(x - S.pool.x, z - S.pool.z) < S.pool.r + 0.4) return false;
            [['stove', 1.5], ['bed', 1.6], ['bench', 1.4]].forEach(function (q) { if (!B.off[q[0]] && Math.hypot(x - S[q[0]].x, z - S[q[0]].z) < q[1]) bad = true; });
            B.devs.forEach(function (d) { if (Math.hypot(x - d.x, z - d.z) < 0.9) bad = true; });
            B.chests.forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) < 1.1) bad = true; });
            indCooks().forEach(function (c) { if (c.id !== 'stove' && Math.hypot(x - c.x, z - c.z) < (IND_COOK[c.ty] ? IND_COOK[c.ty].r : 1.5) + 0.4) bad = true; });
            if (bad) return false;
            let p = { x: x, z: z, y: 0 }; if (B.houses.length) indHouseCollide(p); hmCollide(p);
            return Math.hypot(p.x - x, p.z - z) < 0.05;
        }
        function indRestoreMe() {
            let m = ind.base.me; if (!m || ind.where !== 'base') return false;
            let spot = null;
            for (let r = 0; r <= 4 && !spot; r += 0.5) for (let a = 0; a < (r ? 16 : 1) && !spot; a++) { let x = m.x + Math.cos(a * Math.PI / 8) * r, z = m.z + Math.sin(a * Math.PI / 8) * r; if (indMeFree(x, z)) spot = { x: x, z: z }; }
            if (!spot) return false;
            ind.p.x = spot.x; ind.p.z = spot.z; ind.p.y = 0; camera.rotation.y = m.ry || 0; camera.updateMatrixWorld();
            return true;
        }
        function indStart(base) {
            let wkr = indWeekApply();
            if (wkr) setTimeout(function () { if (ind) indFlash(wkr.t); }, 2600);
            nav('none');
            document.getElementById('ui-layer').classList.add('hidden');
            ensureScene();
            ind = {
                loading: false, over: false, t: 0, last: performance.now(), raf: null, base: base, bag: JSON.parse(JSON.stringify(base.bag || {})), selIdx: 0,
                where: 'base', map: null, nodes: [], exits: [], exitT: 0, k: {}, p: { x: 0, y: 0, z: 0, vy: 0 }, stam: 100, sickT: 0, saveT: 10,
                objs: [], geos: [], mats: [], hudT: 0, hudSig: '', panel: null, oldBg: scene.background, oldFog: scene.fog, itemMesh: null, nodeMesh: null, cropMesh: null
            };
            { let S0 = base.surv; if (S0 && (S0.hp < 20 || S0.food <= 0 || S0.water <= 0 || S0.temp < IND_BODY.freeze)) ind.guardT = IND_GUARD; }   // 任务 117：进来就快死了，给 60 秒出生保护
            indApplyPos(base);
            indBuildPlayer();
            indGoBase(null);
            indBuildHud(); indBindKeys();
            camera.rotation.set(-0.3, 0, 0, 'YXZ');
            indRestoreMe();   // 任务 147：回到上次退出时站的地方
            document.body.onmousedown = function (e) {
                if (!ind || ind.over || ind.paused) return;
                if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#sys-modal') || e.target.closest('#ind-panel') || e.target.closest('#ind-moonpick'))) return;
                if (ind.panel || document.getElementById('ind-moonpick')) return;   // 选落点时不锁鼠标（任务 127）
                if (!document.pointerLockElement) safeLockPointer();
            };
            ind.onMouse = function (e) {
                if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;   // 触屏点一下浏览器会补发鼠标事件，那是触屏万能点管的（indTapEnd），别算两次
                if (!ind || ind.over || ind.paused || !document.pointerLockElement) return;
                if (e.target && e.target.closest && e.target.closest('button, #ind-panel, #sys-modal, #ind-moonpick')) return;
                if (e.button === 0) { indAction(); indDigHoldStart(); } else if (e.button === 2) indRightDown();
            };
            ind.onMouseUp = function (e) { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; if (ind && !ind.over && e.button === 0) indDigStop(); if (ind && !ind.over && e.button === 2) indRightUp(); };
            ind.onCtx = function (e) { if (ind) e.preventDefault(); };
            document.addEventListener('mousedown', ind.onMouse); document.addEventListener('mouseup', ind.onMouseUp); document.addEventListener('contextmenu', ind.onCtx);
            if (base.bagOver) { setTimeout(function () { if (ind) indFlash('背包装不下的放到箱子里了'); }, 600); delete base.bagOver; }   // 任务 145
            if (base.lostNew) { let nn = base.lostNew; setTimeout(function () { if (ind) indFlash('有 ' + nn + ' 件东西认不出来，先放在遗失物里'); }, 1800); delete base.lostNew; }
            if (IND_SLOT === 'wild') { } else if (typeof indTutMaybe === 'function' && indTutMaybe(base)) { } else if (!base.rule) indRuleAsk();
            else if (base.sawGoal === false) indGoalShow();
            else if (gState.control !== 'pad') indFlash('左键，或 F，采集／拿／种／打开，右键 吃喝／浇水／接水／浇凉烫的东西，Q 放下，1～0 选快捷栏，E 背包，Shift 跑');
            ind.last = performance.now();
            ind.raf = requestAnimationFrame(indLoop);
        }
        // 第一次进来选世界规则（只能从悠闲升级到硬核）
        function indRuleAsk() { if (IND_SLOT === 'casual' || IND_SLOT === 'hard') indSetRule(IND_SLOT); else indAskRule(); }   // 选了存档位就不再问规则
        function indAskRule() {
            showSysModal('猫盾工业：选一种玩法', '<div style="margin:7px 0;padding:7px 10px;border-left:5px solid #43a047;background:rgba(0,0,0,.05);border-radius:4px;text-align:left;"><b style="color:#43a047;">悠闲</b>　种地做饭养动物，饿了渴了只会变慢，不会死。</div><div style="margin:7px 0;padding:7px 10px;border-left:5px solid #d84315;background:rgba(0,0,0,.05);border-radius:4px;text-align:left;"><b style="color:#d84315;">硬核</b>　全部内容，饿死渴死都会死，有冶炼、电、核和火箭。</div><div style="margin:7px 0;padding:7px 10px;border-left:5px solid #37474f;background:rgba(0,0,0,.05);border-radius:4px;text-align:left;"><b style="color:#37474f;">荒野</b>　空手上路，没有基地，自己盖房子过冬，一个人玩。</div><div style="font-size:12px;color:#888;text-align:left;">悠闲以后能升级成硬核，硬核不能退回。</div>', [
                { label: '悠闲', color: '#43a047', onClick: function () { indSetRule('casual'); } },
                { label: '硬核', color: '#d84315', onClick: function () { indSetRule('hard'); } },
                { label: '荒野', color: '#37474f', onClick: function () { wlEnter(); } }   // 荒野 W2（19-industry-wild.js）
            ]);
        }
        function indSetRule(r) {
            if (!ind || !ind.base) return;
            if (ind.base.rule === 'hard') return;            // 硬核不能退回
            if (ind.base.rule === 'casual' && r !== 'hard') return;
            let from = ind.base.rule; ind.base.rule = r; ckRuleChanged(from, r);
            if (from === null && r === 'hard') indHardStartBox();
            if (from === null) indGoalShow();
            indSave();
            indFlash(r === 'hard' ? '硬核世界：小心别饿死' : '悠闲世界：慢慢种地吧');
        }
        // 开场一句话（任务 60）：新档第一次进基地，屏幕中间一行大字，4 秒淡出，以后再也不弹
        function indGoalShow() {
            if (!ind || !ind.base || ind.base.sawGoal !== false) return;
            ind.base.sawGoal = true; indSave();
            let o = document.getElementById('ind-goal'); if (o && o.parentNode) o.parentNode.removeChild(o);
            let g = document.createElement('div'); g.id = 'ind-goal'; g.textContent = '去外太空';
            g.style.cssText = 'position:fixed;left:0;right:0;top:38%;text-align:center;z-index:45;pointer-events:none;color:#fff;font-size:64px;font-weight:bold;letter-spacing:12px;text-shadow:0 0 12px #000,0 2px 4px #000;opacity:1;transition:opacity 0.8s;';
            document.body.appendChild(g);
            setTimeout(function () { g.style.opacity = '0'; }, 3200);
            setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 4000);
        }
        // 新号第一次选硬核：箱子里没动过的起步礼包清空（任务 77：什么都不送；老存档、升级成硬核的不动）
        function indHardStartBox() {
            let B = ind.base, c = (B.chests || []).filter(function (x) { return x.big; })[0], it = c ? c.items : B.box;
            if (!it || B.trips || JSON.stringify(Object.keys(it).sort().map(function (k) { return [k, it[k]]; })) !== JSON.stringify(Object.keys(IND_START_BOX).sort().map(function (k) { return [k, IND_START_BOX[k]]; }))) return false;
            Object.keys(it).forEach(function (k) { delete it[k]; });
            return true;
        }
        function indHard() { return ind.base.rule === 'hard'; }
        // 悠闲升级成硬核：弹确认窗，确认才升，升了不能退回
        function indAskHard() {
            if (!ind || !ind.base || ind.base.rule !== 'casual') return;
            showSysModal('升级成硬核', '升级后饿死渴死会死，能做冶炼和电，升了不能退回悠闲。', [{ label: '升级', color: '#e65100', onClick: indUpgradeHard }, { label: '再想想' }]);
        }
        function indUpgradeHard() {
            if (!ind || !ind.base || ind.base.rule !== 'casual') return;
            indSetRule('hard'); ind.hudSig = ''; if (ind.panel === 'bench') indPanelBench();
        }
        // 半路回大厅：在基地里身上的东西收回仓库箱；在远征里身上的东西丢掉（和寻宝队一样，没撤离就不算）
        function indExit(confirmed) {
            indWeekReset();
            if (!ind) return;
            if (ind.loading) { ind = null; return; }
            if (ind.where === 'trip' && !ind.dead) { try { indGoBase(true); } catch (e) { } }   // 任务 145：远征、月球、矿洞里回大厅，按撤离处理，东西带回基地（死亡仍然丢）
            let R = ind; R.over = true; R.paused = false;
            { let pe = document.getElementById('ind-pause'); if (pe && pe.parentNode) pe.parentNode.removeChild(pe); }
            if (R.raf) cancelAnimationFrame(R.raf);
            let leaving = false, leave = function () { if (leaving) return; leaving = true; nav('screen-lobby'); selectGameMode('industry'); };   // 任务 145：等存档写完（tx.oncomplete，最多 2 秒）再切到大厅
            indSave(function (ok) { if (!ok) console.log('indExit：存档没写成功'); leave(); }); setTimeout(function () { if (!leaving) console.log('indExit：存档等了 2 秒还没完，先离开'); leave(); }, 2000);
            indUnbindKeys(); indPanelClose();
            document.body.onmousedown = null;
            if (R.onMouse) { document.removeEventListener('mouseup', R.onMouseUp); document.removeEventListener('mousedown', R.onMouse); document.removeEventListener('contextmenu', R.onCtx); }
            if (document.pointerLockElement) document.exitPointerLock();
            ['ind-touch-css', 'ind-hud', 'ind-night', 'ind-red', 'ind-dead', 'ind-compass', 'ind-rad', 'ind-geiger', 'ind-flash', 'ind-undo', 'ind-goal', 'ind-carve'].forEach(function (id) { let e = document.getElementById(id); if (e && e.parentNode) e.parentNode.removeChild(e); });
            document.body.classList.remove('ind-touch');
            indClearWorld();
            if (R.me) scene.remove(R.me);
            scene.background = R.oldBg; scene.fog = R.oldFog;
            R.bag = {}; ind = null;
        }

        // ── 场景 ──
        function indAdd(o) { scene.add(o); ind.objs.push(o); return o; }
        function indGeo(g) { ind.geos.push(g); return g; }
        function indMat(m) { ind.mats.push(m); return m; }
        function indClearWorld() {
            ind.objs.forEach(function (o) { scene.remove(o); if (o.isInstancedMesh && o.dispose) o.dispose(); });
            ind.geos.forEach(function (g) { g.dispose(); });
            ind.mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
            ind.badges = {}; ind.furnMesh = {}; ind.furnDirty = true; ind.objs = []; ind.geos = []; ind.mats = []; ind.fertMesh = null; ind.tileMesh = null; ind.itemMesh = null; ind.nodeMesh = null; ind.cropMesh = null; ind.fireMesh = null; ind.ghMesh = null; ind.grass = null; ind.animalMesh = null; ind.devMesh = null; ind.wireLine = null; ind.pipeLine = null; ind.booms = []; ind.clouds = []; ind.nodes = []; ind.exits = [];
            ind.pickupLabel = null;
        }
        function indBox(w, h, d, col, x, y, z) {
            let m = new THREE.Mesh(indGeo(new THREE.BoxGeometry(w, h, d)), indMat(new THREE.MeshLambertMaterial({ color: col })));
            m.position.set(x, y, z); return indAdd(m);
        }
        function indPlane(w, d, col, x, y, z) {
            let m = new THREE.Mesh(indGeo(new THREE.PlaneGeometry(w, d)), indMat(new THREE.MeshLambertMaterial({ color: col })));
            m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return indAdd(m);
        }
        function indSign(text, x, y, z, w, h) {
            let cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
            let g = cv.getContext('2d'); g.font = 'bold 80px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#111'; g.strokeText(text, 256, 68);
            g.fillStyle = '#fff'; g.fillText(text, 256, 68);
            let m = new THREE.Sprite(indMat(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })));
            m.scale.set(w * 1.3, h * 1.3, 1); m.position.set(x, y, z);
            return indAdd(m);
        }
        function indBuildPlayer() {
            let me = raceMakeBody(mySkinColor(0x42a5f5), 0, true, gState.acc, myFace());
            me.scale.setScalar(0.2); scene.add(me); ind.me = me;
        }
        // 同造型的掉落物、作物和资源一起画。
        const IND_ITEM_CAP = 1800, IND_CROP_CAP = 200;   // 任务 132：地上的东西撒遍全图，上限从 600 提到 1800
        function indInst(geo, cap) {
            let m = new THREE.InstancedMesh(indGeo(geo), indMat(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: !!geo.attributes.color })), cap);
            m.setColorAt(0, new THREE.Color(0xffffff));   // 先建好每个实例的颜色，第一次画之前着色器就带上实例颜色（不然后面设颜色也是白的）
            m.count = 0; m.frustumCulled = false; indAdd(m); return m;
        }
        let IND_DUMMY = null, IND_COL = null;
        function indDummy() { if (!IND_DUMMY) { IND_DUMMY = new THREE.Object3D(); IND_COL = new THREE.Color(); } }
        const IND_ITEM_SCALE = 0.55;
        function indSyncItems() {
            if (!ind.itemMesh || !ind.itemDirty) return;
            indModelBegin(ind.itemMesh);
            let G = ind.where === 'trip' ? (ind.tripGround || []) : ind.base.ground, n = Math.min(G.length, IND_ITEM_CAP);
            for (let i = 0; i < n; i++) {
                let item = G[i], style = indItemShape(item.k), color = IND_ITEMS[item.k].col;
                if (style.startsWith('device:')) color = 0xffffff;
                let big = /^(device|vehicle):/.test(style) || style === 'house';   // 设备、车、房子按自己的尺寸，其余掉在地上的东西缩到 0.55（铁锭 0.37 米、石头 0.4 米，原来 0.7 米太大，12-11 测试员）
                indModelPut(ind.itemMesh, style, color, item.x, indGround(item.x, item.z), item.z, (i * 0.7) % (2 * Math.PI), big ? 1 : IND_ITEM_SCALE);
            }
            indModelEnd(ind.itemMesh);
            ind.itemDirty = false;
        }
        function indCropRipe(c) { return c.g >= IND_CROPS[c.k].grow; }
        function indSyncCrops() {
            if (!ind.cropMesh) return;
            ind.cropT = (ind.cropT || 0) - 1; if (ind.cropT > 0 && !ind.cropDirty) return;
            ind.cropT = 20; ind.cropDirty = false;   // 长势变化慢，20 帧更新一次
            indModelBegin(ind.cropMesh);
            let C = ind.base.crops, n = Math.min(C.length, IND_CROP_CAP);
            for (let i = 0; i < n; i++) {
                let c = C[i], f = Math.min(1, c.g / IND_CROPS[c.k].grow), s = 0.25 + 0.75 * f;
                let style = c.k + (f >= 1 ? ':ripe' : ':growing');
                let color = f < 1 && c.wet <= ind.base.clock ? 0xe5dcba : 0xffffff;
                indModelPut(ind.cropMesh, style, color, c.x, 0.06, c.z, i % 6, s);
            }
            indModelEnd(ind.cropMesh);
            if (ind.fertMesh) {   // 施过肥的地上有一个小白标记
                let m = 0;
                for (let i = 0; i < n; i++) { if (!C[i].fert) continue; IND_DUMMY.position.set(C[i].x + 0.55, 0.12, C[i].z + 0.55); IND_DUMMY.rotation.set(0, 0.6, 0); IND_DUMMY.scale.set(1, 1, 1); IND_DUMMY.updateMatrix(); ind.fertMesh.setMatrixAt(m, IND_DUMMY.matrix); ind.fertMesh.setColorAt(m, IND_COL.setHex(0xeeeeee)); m++; }
                ind.fertMesh.count = m; ind.fertMesh.instanceMatrix.needsUpdate = true;
                if (ind.fertMesh.instanceColor) ind.fertMesh.instanceColor.needsUpdate = true;
            }
        }

        // 暖棚：半透明的顶和四根柱子
        function indBuildGh() {
            if (ind.ghObjs) ind.ghObjs.forEach(function (o) { scene.remove(o); let i = ind.objs.indexOf(o); if (i >= 0) ind.objs.splice(i, 1); });   // 升级玻璃棚时重盖
            let before = ind.objs.length;
            let G = indGhBox(), w = G.x1 - G.x0, d = G.z1 - G.z0, cx = (G.x0 + G.x1) / 2, cz = (G.z0 + G.z1) / 2;
            let roof = new THREE.Mesh(indGeo(new THREE.BoxGeometry(w, 0.1, d)), indMat(new THREE.MeshLambertMaterial({ color: ind.base.glass ? 0xb3e5fc : 0xe0f7fa, transparent: true, opacity: ind.base.glass ? 0.3 : 0.35 })));
            roof.position.set(cx, 3, cz); indAdd(roof); ind.ghMesh = roof;
            [[G.x0, G.z0], [G.x1, G.z0], [G.x0, G.z1], [G.x1, G.z1]].forEach(function (p) { indBox(0.2, 3, 0.2, ind.base.glass ? 0x90a4ae : 0x8d6e63, p[0], 1.5, p[1]); });
            indSign(ind.base.glass ? '玻璃暖棚' : '暖棚', cx, 3.8, G.z0, 2.6, 0.5);
            ind.ghObjs = ind.objs.slice(before);
        }
        function indSyncFires() {
            if (!ind.fireMesh || !ind.fireDirty) return;
            indDummy();
            let F = indFires(), n = Math.min(F.length, 30);
            for (let i = 0; i < n; i++) {
                let f = F[i], y = ind.where === 'trip' ? indGround(f.x, f.z) : 0;
                IND_DUMMY.position.set(f.x, y + 0.45, f.z); IND_DUMMY.rotation.set(0, 0, 0); IND_DUMMY.scale.setScalar(f.fuel > 0 ? 1 : 0.6); IND_DUMMY.updateMatrix();
                ind.fireMesh.setMatrixAt(i, IND_DUMMY.matrix); ind.fireMesh.setColorAt(i, IND_COL.setHex(f.fuel > 0 ? 0xff7043 : 0x5d4037));
            }
            ind.fireMesh.count = n; ind.fireMesh.instanceMatrix.needsUpdate = true;
            if (ind.fireMesh.instanceColor) ind.fireMesh.instanceColor.needsUpdate = true;
            ind.fireDirty = false;
        }

        // 基地：一块地、一圈矮篱笆、农田、仓库箱、灶台、床、水池、出发门
        const IND_BASE_ST = {
            box: { x: -2, z: -19, name: '仓库箱' }, stove: { x: 8, z: -19, name: '灶台' }, bed: { x: 22, z: -18, name: '床' }, bench: { x: 15, z: -19, name: '工作台' },
            pool: { x: 20, z: 10, r: 2.2, name: '水池' }, gate: { x: 0, z: IND_BASE.z0, name: '出发' }
        };
        // 家具能搬：IND_BASE_ST 里的坐标跟着存档走（base.pos），默认位置在这里
        const IND_ST_DEF = JSON.parse(JSON.stringify(IND_BASE_ST));
        const IND_FURN_R = { stove: 1.5, bed: 2.0, bench: 1.4, pool: 2.4, chest: 1.2, furnace: 1.2, kiln: 2.1, stone: 1.5 };
        function indApplyPos(b) { ['stove', 'bed', 'bench', 'pool'].forEach(function (k) { let p = b.pos && b.pos[k]; IND_BASE_ST[k].x = p ? p.x : IND_ST_DEF[k].x; IND_BASE_ST[k].z = p ? p.z : IND_ST_DEF[k].z; }); }
        function indGoBase(fromTrip) {
            if (ind && ind.carve) ctCarveExit(true);
            odLeave();   // 户外的块：把树石矿记下来，没钉住的基站回背包
            let fol = fromTrip && ind.wild ? ind.wild.filter(function (a) { return a.follow && !a.petRef && Math.hypot(a.x - ind.p.x, a.z - ind.p.z) <= 10; }) : [];   // 跟出去的宠物本来就是基地的（任务 70）
            ind.wild = []; ind.rafts = []; ind.onRaft = null; ind.tripGround = []; ind.tripBench = []; ind.tripBombs = []; ind.tripRad = []; ind.mush = null; ind.cave = null; ind.caves = []; mbReset();
            indClearWorld();
            ind.where = 'base'; ind.map = null; ind.exitT = 0; ind.speed = 1;
            scene.background = new THREE.Color(0xcfe8ff); scene.fog = null;
            let X0 = IND_BASE.x0, X1 = IND_BASE.x1, Z0 = IND_BASE.z0, Z1 = IND_BASE.z1, F = IND_FIELD, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
            ind.grass = indPlane(W + 30, D + 30, 0xa5d6a7, CX, 0, CZ); ind.grassSeason = -1;
            indPlane(W, D, 0xbcaaa4, CX, 0.01, CZ);
            indPlane(F.x1 - F.x0, F.z1 - F.z0, 0x6d4c41, (F.x0 + F.x1) / 2, 0.02, (F.z0 + F.z1) / 2);
            indSign('农田', (F.x0 + F.x1) / 2, 2.5, F.z0 - 1, 2.4, 0.6);
            indBox(W, 0.6, 0.2, 0x6d4c41, CX, 0.3, Z1); indBox(0.2, 0.6, D, 0x6d4c41, X0, 0.3, CZ); indBox(0.2, 0.6, D, 0x6d4c41, X1, 0.3, CZ);
            indBox(-2.5 - X0, 0.6, 0.2, 0x6d4c41, (X0 - 2.5) / 2, 0.3, Z0); indBox(X1 - 2.5, 0.6, 0.2, 0x6d4c41, (X1 + 2.5) / 2, 0.3, Z0);
            let S = IND_BASE_ST;   // 仓库箱、灶台、床、工作台、水池、小熔炉、大窑能搬，画在 indSyncFurn 里
            if (ind.base.gh) indBuildGh();
            let g = S.gate; indBox(0.4, 3.2, 0.4, 0x5d4037, g.x - 2.4, 1.6, g.z); indBox(0.4, 3.2, 0.4, 0x5d4037, g.x + 2.4, 1.6, g.z); indBox(5.2, 0.5, 0.5, 0x5d4037, g.x, 3.3, g.z);
            indSign('出发，远征', g.x, 4.3, g.z, 3.2, 0.8);
            ind.itemMesh = indModelBatch(IND_ITEM_CAP, indItemGeo); ind.itemDirty = true;
            ind.cropMesh = indModelBatch(IND_CROP_CAP, indCropGeo); ind.cropDirty = true;
            ind.fertMesh = indInst(new THREE.BoxGeometry(0.3, 0.2, 0.3), IND_CROP_CAP);
            ind.tileMesh = indInst(indPlotGeo(), IND_TILE_CAP); ind.tileDirty = true;
            indSyncFurn();   // 家具马上画出来（不等第一帧），进出时物体数每次一样
            ind.pdMesh = null; pdSync(); hmSync();   // 自己挖的水池也马上画（19-industry-pond.js）；石墙石地板（19-industry-home.js）
            ind.animalMesh = indModelBatch(120, indAnimalGeo);
            { let sp = [[-27, 19.6], [-12, 20.5], [0, 20.5], [12, 20.5], [27.5, 19.5], [27.5, -6], [27.5, 4], [3, -8], [-3, 10], [10, -8]].sort(function () { return Math.random() - 0.5; });   // 每次进基地位置随机
                for (let q = 0, put = 0; q < sp.length && put < 2; q++) { if (put && Math.hypot(sp[q][0] - sp[0][0], sp[q][1] - sp[0][1]) < 15) continue; slcAdd(indAdd, sp[q][0], 0, sp[q][1], Math.random() * 6.28, 1.6); put++; } }   // 睡觉的猫（19-industry-sleepcat.js）
            ind.fireMesh = indInst(new THREE.ConeGeometry(0.45, 0.9, 7), 30); ind.fireDirty = true;
            ind.devMesh = indModelBatch(IND_DEV_CAP, indDeviceGeo); ind.devDirty = true;
            ind.wireLine = new THREE.LineSegments(indGeo(new THREE.BufferGeometry()), indMat(new THREE.LineBasicMaterial({ color: 0xff7043 }))); ind.wireLine.frustumCulled = false; indAdd(ind.wireLine); ind.wireDirty = true;
            ind.pipeLine = new THREE.LineSegments(indGeo(new THREE.BufferGeometry()), indMat(new THREE.LineBasicMaterial({ color: 0x29b6f6 }))); ind.pipeLine.frustumCulled = false; indAdd(ind.pipeLine);   // 管道（任务 57），跟电线一起重画
            ind.cropT = 0; ind.cropDirty = true; indSyncItems(); indSyncCrops(); indSyncFires(); indSyncAnimals(); indSyncDevs();   // 模型批次按种类第一次放才建网格，进基地时先放一遍：不等第一帧才多出东西（冒烟 IND1）
            try { renderer.render(scene, camera); } catch (e) { }   // 先渲染一次，新网格的几何体马上登记到 GPU，不等第一帧才多出来
            ind.p.x = 0; ind.p.z = fromTrip ? IND_BASE.z0 + 4 : 4; ind.p.y = 0; ind.p.vy = 0;
            if (fromTrip) {
                let got = Object.keys(ind.bag).map(function (k) { return indName(k) + '×' + ind.bag[k]; });
                fol.forEach(function (a, i) {
                    if (ind.base.animals.length >= IND_ANIMAL_CAP) return;
                    ind.base.animals.push({ k: a.k, x: 6 + i * 1.5, z: IND_BASE.z0 + 6, food: 60, woolAt: ind.base.clock + IND_WOOL_EVERY, milkAt: ind.base.clock });
                    got.push(IND_ANIMALS[a.k].name);
                });
                ind.base.trips++;
                indSave();
                indFlash(got.length ? '撤离成功，带回：' + got.join('、') + '，都在背包里' : '撤离成功，这次空手回来');
            }
            if (indCatchUp()) indSave();
        }
        // 回家补算（任务 3）：出门这段时间（最多 30 分钟游戏时间）家里照常过——炉子烧燃料、升降温、做东西进出料槽，作物长、浇水过期，
        // 篝火烧，动物饿，电池和设备耗电干活。用现有的 tick 函数每 1 秒一段快进；时钟按当时的时刻走，补完回到现在。
        // 不算玩家身上的（饱食、口渴、体温），也不推进繁殖和长大（任务 15）。烧焦、火灭这些照常发生，没有保护
        const IND_AWAY = { cap: 1800, step: 1 };
        // 一秒一秒快进家里（回家补算和睡觉共用，任务 35）：时钟按当时的时刻走，补完回到 end；作物、篝火、动物饿、电和设备（反应堆、离心机、电解槽、汽轮发电机）、灶台一起走。
        // o.animal：动物饿的倍数；o.bombs：原子弹倒计时也走（睡觉时走，出门不算）；o.quiet：快进期间不弹一条条提示。辐射伤害不算（人在床上／在外面）
        function indFastForward(span, end, o) {
            let B = ind.base, oldFlash = indFlash, ff = {};
            ind.sleeping = true; ind.catching = true;
            if (o.quiet) indFlash = function () { };
            try {
                for (let t = 0; t < span - 1e-9; t += IND_AWAY.step) {
                    let h = Math.min(IND_AWAY.step, span - t);
                    B.clock = end - span + t + h;
                    indCropTick(h); indFireTick(h);
                    B.animals.forEach(function (a) { a.food = Math.max(0, a.food - IND_ANIMAL_HUNGER * (o.animal === undefined ? 1 : o.animal) * h); });
                    indElecTick(h); indStoveTick(h);
                    if (o.bombs) nkBombTick(h);
                    rcAdvance(h, ff); clStep(h, o.spBag !== false, true); pdTick(h); odStep(h);
                    if (!ind || ind.over) return;
                }
            } finally { if (o.quiet) indFlash = oldFlash; if (ind) { B.clock = end; ind.sleeping = false; ind.catching = false; } }
        }
        function indCatchUp() {
            let B = ind.base; if (typeof B.away !== 'number') return 0;
            let now = B.clock, span = Math.max(0, Math.min(IND_AWAY.cap, now - B.away)); B.away = null;
            if (!(span > 0) || !B.rule) return 0;
            indFastForward(span, now, { animal: 1, spBag: false });
            ind.cropDirty = true; ind.fireDirty = true; ind.devDirty = true; ind.itemDirty = true;
            indCooks().forEach(indCookBadge);
            return span;
        }

        // 远征：地形（一个网格，颜色按地貌）、水面、资源点（一个 InstancedMesh）、两个撤离点
        const IND_SEG = 420, IND_SEG_Q = [210, 420, 520, 630], IND_NODE_N = 1680 * IND_K, IND_WILD_N = 56 * IND_K;   // 地图 1040 × 1040：资源点和动物按面积（原来 600 × 600 的 3 倍）
        const IND_SEED_KINDS = ['seed_wheat', 'seed_potato', 'seed_tomato', 'seed_corn', 'seed_cane', 'seed_pumpkin', 'seed_cotton', 'seed_cabbage', 'seed_radish'];
        function indGoTrip(seed) {
            if (ind && ind.carve) ctCarveExit(true);
            if (ind.base.rule && typeof ind.base.away !== 'number') ind.base.away = ind.base.clock;   // 记下出门时刻，回家补算（任务 3）
            indClearWorld(); mbReset();
            ind.where = 'trip'; ind.speed = 1; ind.exitT = 0; ind.tripFires = []; ind.rafts = []; ind.onRaft = null; ind.tripGround = []; ind.tripBench = []; ind.tripBombs = []; ind.tripRad = []; ind.mush = null; ind.seen = null; ind.nodeView = null;
            let M = ind.map = indMakeMap(seed === undefined ? ((Date.now() ^ (Math.random() * 1e9)) >>> 0) : seed); odApplyMap(M);   // 钉住的块盖上去（19-industry-outdoor.js）
            scene.background = new THREE.Color(0xbfe3ff); scene.fog = new THREE.Fog(0xbfe3ff, 30, IND_VIEW.day);
            wdTerrain(M);   // 地形分成 10 × 10 块，视野外的块不画（19-industry-world.js）
            let wat = new THREE.Mesh(indGeo(new THREE.PlaneGeometry(IND_MAP * 2, IND_MAP * 2)), indMat(new THREE.MeshLambertMaterial({ color: 0x1565c0, transparent: true, opacity: 0.8 })));   // 海水深蓝；淡水（池子、井）浅蓝
            wat.rotation.x = -Math.PI / 2; wat.position.y = IND_WATER_Y; indAdd(wat);
            // 资源点：按地貌的权重挑；悠闲世界只刷 IND_CASUAL_RES 里的
            let r = indRng(M.seed ^ 0x9e3779b9), casual = ind.base.rule === 'casual';
            for (let i = 0; i < IND_NODE_N; i++) {
                let x = (r() * 2 - 1) * (IND_MAP - 4), z = (r() * 2 - 1) * (IND_MAP - 4);
                if (Math.hypot(x, z) < 8) continue;
                let h = indHeight(M, x, z); if (h < -1.0) continue;
                let res = IND_BIOMES[indBiome(M, x, z)].res, tot = 0, ks = Object.keys(res).filter(function (k) { return !casual || IND_CASUAL_RES[k]; });
                ks.forEach(function (k) { tot += res[k]; });
                let pick = r() * tot, key = null;
                ks.some(function (k) { pick -= res[k]; if (pick <= 0) { key = k; return true; } return false; });
                let roll = r();
                if (!key) continue;
                let nd = IND_NODES[key];
                if (IND_OUTCROP[key]) {   // 矿是露头：抽到矿有 1/6 的机会在这里刷 1～2 个露头（4 米内），每个能挖 10～30 份
                    if (r() > (!casual && OR_EARLY[key] ? OR.early : 1 / 6) * indOreMul()) continue;
                    if (!orKeep(key, x, z, casual)) continue;   // 矿只留 30% 在地面（19-industry-ore.js）
                    let want = 1 + Math.floor(r() * 2), got = 0;
                    for (let t = 0; t < 30 && got < want; t++) {
                        let a = r() * Math.PI * 2, d = got ? 2 + r() * 2 : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, ph = indHeight(M, px, pz);
                        if (ph < -1.0 || Math.abs(px) > IND_MAP - 2 || Math.abs(pz) > IND_MAP - 2 || Math.hypot(px, pz) < 8) continue;
                        let n = (10 + Math.floor(r() * 21)) * (key === 'coal' ? 2 : 1);   // 任务 136：煤露头份数 ×2（20～60）
                        ind.nodes.push({ key: key, x: px, z: pz, y: ph, n: n, n0: n, out: true, seed: IND_SEED_KINDS[0], dead: false }); got++;
                    }
                    continue;
                }
                if (IND_ORE_NODES[key]) {   // 成片：抽到有 1/4 的机会在这里刷一片（3～6 个点，中心 3 米内），其余作废
                    if (r() > 0.25 * indOreMul()) continue;
                    let want = 3 + Math.floor(r() * 4), got = 0;
                    for (let t = 0; t < 40 && got < want; t++) {
                        let a = r() * Math.PI * 2, d = Math.sqrt(r()) * 3, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, ph = indHeight(M, px, pz);
                        if (ph < -1.0 || Math.abs(px) > IND_MAP - 2 || Math.abs(pz) > IND_MAP - 2 || Math.hypot(px, pz) < 8) continue;
                        ind.nodes.push({ key: key, x: px, z: pz, y: ph, n: nd.give[0] + Math.floor(r() * (nd.give[1] - nd.give[0] + 1)), seed: IND_SEED_KINDS[0], dead: false }); got++;
                    }
                    continue;
                }
                let node = { key: key, x: x, z: z, y: h, n: nd.give[0] + Math.floor(roll * (nd.give[1] - nd.give[0] + 1)), seed: IND_SEED_KINDS[Math.floor(r() * IND_SEED_KINDS.length)], dead: false };
                if (key === 'oil') { node.n = CK.oilMax; node.max = CK.oilMax; node.t0 = 0; }   // 油点：存量 4 桶
                if (key === 'wood') { node.tree = trKind(M, x, z, indBiome(M, x, z) === 'mountain' ? 'pine' : indBiome(M, x, z) === 'beach' ? 'palm' : 'oak'); }   // 树：森林阔叶、山地松树、海边椰子树
                else if (key === 'stone') node.rock = true;   // 大石头
                ind.nodes.push(node);
            }
            wdExtraNodes(M, casual); if (!casual) { rkGen(M); orCrackGen(M); } odApplyNodes(M); if (!casual) cvGen(M); else { ind.caves = []; ind.cave = null; }   // 矿洞洞口（19-industry-cave.js，任务 66）   // 硬岩（19-industry-rock.js）   // 河边的黏土和锡砂、火山周围的黑石头
            ind.nodeMesh = indModelBatch((ind.nodes.length || 1) + 12, indItemGeo); ind.nodeDirty = true; wdMakeMeshes(); wdScatter(M);
            // 头一小时少走路：出生点 60 米内保证有煤和常用的几种矿（硬核；悠闲本来就没有矿）
            if (!casual) {
                let sp0 = M.spawn || { x: 0, z: -4 };
                ['coal', 'ore_cu', 'ore_sn', 'ore_zn', 'ore_fe'].forEach(function (key) {
                    if (ind.nodes.some(function (q) { return q.key === key && !q.dead && Math.hypot(q.x - sp0.x, q.z - sp0.z) < 60; })) return;
                    for (let t = 0; t < 300; t++) {
                        let a = r() * Math.PI * 2, d = 12 + r() * (t < 100 ? 38 : 45), px = sp0.x + Math.cos(a) * d, pz = sp0.z + Math.sin(a) * d, ph = indHeight(M, px, pz);
                        if (ph < -1.0 || Math.abs(px) > IND_MAP - 2 || Math.abs(pz) > IND_MAP - 2) continue;
                        let n = (10 + Math.floor(r() * 21)) * (key === 'coal' ? 2 : 1);
                        ind.nodes.push({ key: key, x: px, z: pz, y: ph, n: n, n0: n, out: true, seed: IND_SEED_KINDS[0], dead: false }); break;
                    }
                });
            }
            ind.nodeDirty = true;
            if (!M.moon) {   // 睡觉的猫摆设（19-industry-sleepcat.js）：出生点旁边两只，用 Math.random，不动地图的随机序列
                let sp1 = M.spawn || { x: 0, z: -4 }, put = 0;
                for (let t = 0; t < 120 && put < 2; t++) {
                    let a = Math.random() * Math.PI * 2, d = 9 + Math.random() * 6, px = sp1.x + Math.cos(a) * d, pz = sp1.z + Math.sin(a) * d, ph = indHeight(M, px, pz);
                    if (pz - sp1.z > -6 || Math.abs(px - sp1.x) < 0.25 * Math.abs(pz - sp1.z) || Math.abs(px - sp1.x) > 0.6 * Math.abs(pz - sp1.z)) continue;   // 摆在前面偏左偏右一点：不被玩家挡住，也在画面里
                    if (ph < IND_WATER_Y + 0.6 || ph > 3 + (M.wild ? 30 : 0)) continue;
                    if (Math.min(indHeight(M, px + 1, pz), indHeight(M, px - 1, pz), indHeight(M, px, pz + 1), indHeight(M, px, pz - 1)) < IND_WATER_Y + 0.4) continue;
                    slcAdd(indAdd, px, ph + 0.15, pz, Math.random() * 6.28, 1.6); put++;
                }
            }
            ind.fireMesh = indInst(new THREE.ConeGeometry(0.45, 0.9, 7), 30); ind.fireDirty = true;
            // 野生动物：平原有羊和牛，森林有狗和猫
            ind.wild = [];
            for (let i = 0, tries = 0; ind.wild.length < IND_WILD_N && tries < 1600 * IND_K; tries++) {
                let x = (r() * 2 - 1) * (IND_MAP - 10), z = (r() * 2 - 1) * (IND_MAP - 10), bm = indBiome(M, x, z);
                if (Math.hypot(x, z) < 12 || indHeight(M, x, z) < -0.8) continue;
                let ks = Object.keys(IND_ANIMALS).filter(function (k) { return IND_ANIMALS[k].biome.indexOf(bm) >= 0; });
                if (!ks.length) continue;
                ind.wild.push({ k: ks[Math.floor(r() * ks.length)], x: x, z: z, fed: 0, follow: false }); i++;
            }
            fmSpawnWild(M);   // 野兔、野鹿（另用一个随机数，不打乱上面的）
            ind.animalMesh = indModelBatch(120, indAnimalGeo);
            // 撤离点：4 个。1 个就在出生点脚下（走开一次才生效，不然一出生就回家了），另外 3 个每趟随机散在地图里（离出生点和彼此都 ≥ 150 米，找不到就一点点放宽）
            let SP = M.spawn || { x: 0, z: -4 };
            ind.exits = [{ x: SP.x, z: SP.z, name: '撤离点', armed: false }];
            for (let tries = 0, minD = 260; ind.exits.length < 4 && tries < 2000; tries++) {
                if (tries && tries % 300 === 0) minD = Math.max(60, minD - 20);
                let x = (r() * 2 - 1) * (IND_MAP - 20), z = (r() * 2 - 1) * (IND_MAP - 20);
                if (indHeight(M, x, z) < -0.3 || ind.exits.some(function (e) { return Math.hypot(e.x - x, e.z - z) < minD; })) continue;
                ind.exits.push({ x: x, z: z, name: '撤离点' });
            }
            ind.exits.forEach(function (e) {
                let y = indHeight(M, e.x, e.z);
                let ring = new THREE.Mesh(indGeo(new THREE.CylinderGeometry(IND_T.exitR, IND_T.exitR, 0.2, 24)), indMat(new THREE.MeshLambertMaterial({ color: 0x66bb6a, transparent: true, opacity: 0.55 })));
                ring.position.set(e.x, y + 0.1, e.z); indAdd(ring);
                let beam = new THREE.Mesh(indGeo(new THREE.CylinderGeometry(0.3, 0.3, 30, 8)), indMat(new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.35 })));
                beam.position.set(e.x, y + 15, e.z); indAdd(beam);
                indSign(e.name, e.x, y + 3.2, e.z, 2.6, 0.65);
            });
            ind.p.x = SP.x; ind.p.z = SP.z; ind.p.y = indHeight(M, SP.x, SP.z); ind.p.vy = 0;
            mbPetsOut();   // 装了刀的宠物跟着出门（任务 70）
            indSave();
            indFlash('出发了！走回绿色撤离圈里站 ' + IND_T.extract + ' 秒才算带回来');
        }
        function indSyncNodes() { wdSyncNodes(); }   // 19-industry-world.js：视野内的树、石头、露头、坑、树桩

        // ── 主循环 ──
        // 暂停（P）：生存值、火、作物、动物、昼夜、毒气、辐射、反应堆、倒计时全停；继续时 ind.last 重置，不把暂停的时间补成一帧
        function indPause() {
            if (ind && ind.carve) ctCarveExit(true);   // 暂停清掉雕模具（任务 138）
            if (!ind || ind.over || ind.loading || ind.dead || ind.paused) return;
            if (ind.panel) indPanelClose();
            ind.paused = true; ind.k = {};
            if (document.pointerLockElement) document.exitPointerLock();
            let d = document.createElement('div'); d.id = 'ind-pause';
            d.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-family:"Microsoft YaHei",sans-serif;';
            d.innerHTML = '<div style="position:relative;background:#fff;border-radius:14px;padding:26px 40px;text-align:center;">' + (typeof indCrossBtn === 'function' ? indCrossBtn('indResume()') : '') + '<div style="font-size:30px;font-weight:bold;color:#222;">已暂停</div>' +
                '<div style="margin-top:20px;"><button id="ind-pause-go" style="' + IND_BTN + 'background:#2e7d32;font-size:20px;padding:12px 26px;" onclick="indResume()">继续</button>' +
                '<button id="ind-pause-tut" style="' + IND_BTN + 'background:#546e7a;font-size:20px;padding:12px 26px;" onclick="indResume(); indTutPlay()">重播教程</button>' +
                '<button id="ind-pause-exit" style="' + IND_BTN + 'background:#d84315;font-size:20px;padding:12px 26px;" onclick="indExit()">返回大厅</button>' + '' + '</div><div style="margin-top:12px;font-size:14px;color:#888;">按 P 或 Esc 继续　Z 倍速，只在基地　C 配方　T 元素表　H 成就</div></div>';
            document.body.appendChild(d);
        }
        function indResume() {
            if (!ind || !ind.paused) return;
            ind.paused = false; ind.last = performance.now();
            let e = document.getElementById('ind-pause'); if (e && e.parentNode) e.parentNode.removeChild(e);
        }
        function indLoop() {
            if (!ind || ind.over) return;
            if (introFrozen() || ind.tutOpen) { ind.raf = requestAnimationFrame(indLoop); return; }   // R1：提示卡片开着时静止；教程卡片也一样
            let now = performance.now(), dt = Math.min(0.05, (now - ind.last) / 1000);
            ind.last = now;
            if (!ind.paused) { indTick(dt); if (ind && !ind.over && ind.speed > 1) spTick(dt); }   // 暂停：世界静止，只画画面；倍速在后面补时间（任务 144，19-industry-speed.js）
            if (ind && !ind.over) { indRender(); ind.raf = requestAnimationFrame(indLoop); }
        }
        function indGround(x, z) { return ind.where === 'trip' ? Math.max(IND_WATER_Y, indHeight(ind.map, x, z)) : 0; }
        // 在水里：水深 > 0.05 米（岸边湿地不算，任务 12）。接水、喝水、泡水放凉还用"站在水边"（indAtWater，岸上 0.2 米内也行）
        function indInWater() { return ind.where === 'trip' && indWaterDepth(ind.p.x, ind.p.z) > IND_WATER.wet; }
        function indAtWater() { return indInWater() || (ind.where === 'trip' && indHeight(ind.map, ind.p.x, ind.p.z) < IND_WATER_Y + 0.2); }
        // 水深：水面比脚下地面高多少（陆地 0）。浅水 < 0.6 米能跑、走跑都 ×0.85、体力照常（跑才掉）；
        // 深水游泳 0.6 倍速不能跑，动的时候体力每秒掉 5，站着不掉、停 3 秒后每秒回 8，没体力 0.3 倍速；进深水 ≥ 0.6、出深水 ≤ 0.5（滞回，不来回抖）；木筏上 2 倍速
        const IND_WATER = { wet: 0.05, shallow: 0.6, deepOut: 0.5, shallowSp: 0.85, deepSp: 0.7, tiredSp: 0.3, stillT: 3, raftSp: 2 };
        function indWaterDepth(x, z) { return ind.where === 'trip' && !(ind.map && ind.map.moon) ? Math.max(0, IND_WATER_Y - indHeight(ind.map, x, z)) : 0; }
        function indDeep() {
            if (ind.onRaft || ind.where !== 'trip') { ind.deepSt = false; return false; }
            let d = indWaterDepth(ind.p.x, ind.p.z);
            if (ind.deepSt) { if (d <= IND_WATER.deepOut) ind.deepSt = false; } else if (d >= IND_WATER.shallow) ind.deepSt = true;
            return !!ind.deepSt;
        }
        function indWaterSpeed() {
            if (ind.onRaft) return IND_WATER.raftSp;
            if (indDeep()) return IND_WATER.deepSp;   // 任务 107：深水走跑都 ×0.7，体力 0 也一样
            if (!indInWater()) return 1;
            return IND_WATER.shallowSp;
        }
        // 木筏：水边右键放下（远征的只在这一趟），左键上去／下来；水上不能上岸
        function indPlaceRaft(k) {
            if (ind.where !== 'trip') { indFlash('木筏只能在远征的水边放'); return false; }
            if (ind.onRaft) { indFlash('先下筏'); return false; }
            let f = indFace(), x = ind.p.x + f.x * 2.6, z = ind.p.z + f.z * 2.6;
            if (indWaterDepth(x, z) <= 0.05) { indFlash('对着水面放'); return false; }
            ind.rafts = ind.rafts || [];
            if (ind.rafts.some(function (r) { return Math.hypot(r.x - x, r.z - z) < 2.4; })) { indFlash('这里已经有筏了'); return false; }
            let r = { x: x, z: z, mesh: indModelProp(indVehicleGeo('raft', 0x645039), x, IND_WATER_Y, z) };
            ind.rafts.push(r); indBagDel(k, 1); indFlash('放好了木筏：左键上去');
            return true;
        }
        function indRaftMove(r, x, z) { r.x = x; r.z = z; r.mesh.position.set(x, IND_WATER_Y, z); }
        function indRaftToggle(r) {
            if (ind.onRaft) {   // 下筏：4 米内有岸就上岸，没有就留在水里
                let best = null, bd = 1e9;
                for (let a = 0; a < 16; a++) for (let d = 2; d <= 4.01; d += 1) {
                    let x = ind.p.x + Math.cos(a * Math.PI / 8) * d, z = ind.p.z + Math.sin(a * Math.PI / 8) * d;
                    if (indHeight(ind.map, x, z) >= IND_WATER_Y + 0.2 && d < bd) { bd = d; best = { x: x, z: z }; }
                }
                ind.onRaft = null;
                if (best) { ind.p.x = best.x; ind.p.z = best.z; ind.p.y = indGround(best.x, best.z); indFlash('上岸了'); }
                else indFlash('下了筏，在水里');
                return true;
            }
            ind.onRaft = r; ind.p.x = r.x; ind.p.z = r.z; ind.p.vy = 0; indFlash('上筏了：左键下筏');
            return true;
        }
        function indTick(dt) {
            if (ind.wildMode) axTick('wild', dt);
            egTick(dt);
            slcTick(dt, ind.p, !!(ind.panel || ind.paused || ind.dead), {   // 睡觉的猫（19-industry-sleepcat.js）
                calm: !(ind.redT > 0.05) && !(ind.mobs || []).some(function (m) { return !m.child && !m.dead && Math.hypot(m.x - ind.p.x, m.z - ind.p.z) < 14; }),   // 被打、旁边有怪的时候不出
                scratch: true,
                push: function (x, z) { ind.p.x = x; ind.p.z = z; },
                ok: function (x, z, pp) {   // 推出去的地方得是平地：不是水、岩浆、墙、家具
                    try {
                        if (lvDist(x, z) < 2) return false;
                        if (ind.where === 'base') return indMeFree(x, z) && !indWallBlocked(pp.x, pp.z, x, z);
                        let h = indHeight(ind.map, x, z); return h > IND_WATER_Y + 0.3 && Math.abs(h - pp.y) < 1.2 && !indWallBlocked(pp.x, pp.z, x, z);
                    } catch (e) { return false; }
                }
            });
            if (ind.paused) return;
            if (ind.dead) return;   // 死亡画面：游戏暂停，点"回基地"才继续
            ind.t += dt;
            let live = !!ind.base.rule;   // 还没选规则时时间不走
            if (live) { ind.base.clock += dt; indBodyTick(dt); indSurvTick(dt); if (ind.where === 'base') { indCropTick(dt); pdTick(dt); odStep(dt); } clStep(dt, true, ind.where === 'base'); achTick(); scTick(dt); trTick(dt); fhTripTick(dt); odTick(dt); orTntTick(dt); mbBodyTick(dt); fiTick(dt); }   // 出门时家里不在这里跑，回家补算（任务 3）
            indFireTick(dt); indAnimalTick(dt, live);
            indHotTick(dt);
            if (!ind || ind.over || ind.dead) return;
            if (live) indElecTick(dt);
            if (!ind || ind.over || ind.dead) return;
            indBoomTick(dt); indCloudTick(dt); indFogTick(dt);
            if (!ind || ind.over || ind.dead) return;
            indHurtTick(dt);
            nkTick(dt);   // 第 6 阶段（19-industry-nuke.js）：原子弹倒计时、辐射
            if (!ind || ind.over || ind.dead) return;
            if (ind.where === 'base') indStoveTick(dt);
            if (!ind || ind.over) return;
            indRightHoldTick(dt); indDigHoldTick(dt); wdChTick(dt); wdPeelTick(dt); indShearTick(dt); pwCrankTick(dt); fmPullTick(dt); rkTick(dt); pwFxTick(dt); rdTick(dt); rcTick(dt); rcDrawSigs(); mbTick(dt);   // 怪、盾、宠物打怪（19-industry-mob.js，任务 70）
            if (!ind || ind.over) return;
            indMove(dt);
            if (ind.where === 'base') {
                let g = IND_BASE_ST.gate;
                if (Math.abs(ind.p.x - g.x) < IND_T.gateR && ind.p.z < g.z + 0.3) indGoTrip();
            } else {
                cvTick(dt); if (!ind || ind.over || ind.dead) return;   // 矿洞：进出、火把、灯泡、瓦斯（任务 66）
                wdTripTick(dt);   // 19-industry-world.js：脚下的撤离点走开才生效、看见过的撤离点、走过的地方、指南针
                let inExit = ind.exits.some(function (e) { return e.armed !== false && Math.hypot(ind.p.x - e.x, ind.p.z - e.z) <= IND_T.exitR; });
                ind.exitT = inExit ? ind.exitT + dt : 0;
                if (ind.exitT >= IND_T.extract) indGoBase(true);
            }
            if (typeof shDraw === 'function') shDraw();
            indSyncItems(); indSyncNodes(); indSyncCrops(); indSyncFires(); indSyncAnimals(); indSyncDevs(); indSyncFurn(); hmSync(); indHouseFadeTick(dt); indSyncTiles(); mbSync(); if (ind.carve) ctBar(); pdSync();
            camera.position.set(ind.p.x, ind.p.y + IND_EYE, ind.p.z);
            ind.saveT -= dt; if (ind.saveT <= 0) { ind.saveT = 10; indSave(); }   // 每 10 秒存一次（生存值、时间、作物）
            ind.hudT -= dt; if (ind.hudT <= 0) { ind.hudT = 0.2; indHudUpdate(); spBtn(); srBtn(); indUndoBtnSync(); indSeasonLook(); }
        }
        // 生存值：饱食、口渴、精力按时间掉；拉肚子口渴掉 3 倍；夜里在外面精力掉 3 倍；
        // 到 0：悠闲只是变慢；硬核饿了每秒扣 1 血、渴了每秒扣 2 血，血到 0 就死
        function indSurvTick(dt) {
            let S = ind.base.surv, Q = IND_SURV;
            if (ind.sickT > 0) ind.sickT -= dt;
            if (ind.guardT > 0) { ind.guardT = Math.max(0, ind.guardT - dt); return; }   // 出生保护（任务 117）：进游戏时快死了，前 60 秒不掉血、不扣饱食口渴
            S.food = Math.max(0, S.food - Q.food * dt);
            S.water = Math.max(0, S.water - Q.water * (ind.sickT > 0 ? Q.sickWater : 1) * indHeatThirst(S.temp) * dt);
            let em = (ind.running ? Q.runEnergy : 1) * (ind.where === 'trip' && indIsNight() ? Q.nightOut : 1);
            S.energy = Math.max(0, S.energy - Q.energy * em * dt);
            if (S.food < 10 && !ind.hungerHint) { ind.hungerHint = true; indFlash('快饿死了'); } else if (S.food >= 20) ind.hungerHint = false;   // 任务 125：每个死因都要有预警
            if (S.water < 10 && !ind.thirstHint) { ind.thirstHint = true; indFlash('快渴死了'); } else if (S.water >= 20) ind.thirstHint = false;   // 任务 90：口渴 < 10 提示一次，回到 20 以上才能再提示
            if (indSel() === 'dry_ice') S.temp = Math.max(25, S.temp - IND_DRY_COLD * dt);   // 干冰拿在手上，体温每秒 −0.05°C
            if (indHard()) {
                let cold = S.temp < IND_BODY.freeze && !indNearHeat() && !indOnMoon() ? 1 : 0;   // 任务 116：站在火边不再冻伤掉血
                if (S.temp >= IND_BODY.boil) indAch('roast');   // 任务 89：体温 ≥ 41°C 算中暑；热只让口渴掉得快，不直接扣血
                let dmg = (S.food <= 0 ? Q.starveHp : 0) + (S.water <= 0 ? Q.thirstHp : 0) + cold;
                if (dmg > 0) {
                    if (S.food <= 0 && indHurt(Q.starveHp * dt, 'starve', '饱食到 0')) return;
                    if (S.water <= 0 && indHurt(Q.thirstHp * dt, 'thirst', '口渴到 0')) return;
                    if (cold && indHurt(Q.coldHp * dt, 'cold', '体温 ' + S.temp.toFixed(1) + '°C')) return;
                }
                else if (S.food > 30 && S.water > 30 && !ind.radHurt && !(ind.wildMode && ind.wl && ind.wl.fever)) S.hp = Math.min(100, S.hp + Q.regen * dt);   // 受辐射的时候不自己恢复
            }
        }
        function indSlow() { let S = ind.base.surv; return S.food <= 0 || S.water <= 0 || S.energy <= 0; }
        // 鞋的第二个用途（任务 43）：草鞋透气，"热"阈值 +2；皮鞋保暖，"冷"阈值 −2
        function indChillT() { let w = ind.base.wear.foot; return IND_BODY.chill - (w && IND_ITEMS[w].chillCut || 0); }
        function indHeatThirst(t) { let w = ind.base.wear.foot, add = w && IND_ITEMS[w].sweatAdd || 0; return 1 + Math.max(0, t - 37 - add) * 0.5; }   // 任务 89：超过 37°C 每度口渴多掉 0.5 倍（草鞋少算 2 度）
        function indSweatT() { let w = ind.base.wear.foot; return IND_BODY.sweat + (w && IND_ITEMS[w].sweatAdd || 0); }
        function indShiver() { return ind.base.surv.temp < indChillT(); }
        // ── 受伤和死亡：所有掉血都走 indHurt，记下来源（死因、飘字、血条旁的字都用它） ──
        const IND_HURT = { starve: { die: '饿死', tag: '饥饿' }, thirst: { die: '渴死', tag: '口渴' }, cold: { die: '冻死', tag: '冻伤' }, heat: { die: '热死', tag: '中暑' }, burn: { die: '烫伤', tag: '烫伤' }, gas: { die: '中毒', tag: '中毒' }, boom: { die: '爆炸', tag: '爆炸' }, rad: { die: '辐射', tag: '辐射' }, thorn: { die: '仙人掌扎的', tag: '扎伤' }, kick: { die: '踹了烫炉子', tag: '烫脚' } };
        function indHurt(n, key, detail, instant) {
            if (!ind || ind.over || ind.dead || !(n > 0)) return false;
            if (ind.guardT > 0) return false;   // 出生保护（任务 117）：前 60 秒不掉血
            let S = ind.base.surv, R = ind.hurt = ind.hurt || { rec: [], acc: {}, ft: {} };
            S.hp -= n; ind.redT = 1; ind.lastHurt = IND_HURT[key].die; achHurt(key);
            R.rec.push({ t: ind.t, key: key, n: n, detail: detail || '' });
            R.rec = R.rec.filter(function (r) { return ind.t - r.t <= 2; });
            R.acc[key] = (R.acc[key] || 0) + n;
            if (instant) indHurtFloat(key);
            if (S.hp > 0) return false;
            let sum = {}, best = key; R.rec.forEach(function (r) { sum[r.key] = (sum[r.key] || 0) + r.n; if (sum[r.key] > (sum[best] || 0)) best = r.key; });
            let last = R.rec.filter(function (r) { return r.key === best; }).pop();
            indDie(IND_HURT[best].die, last ? last.detail : '');
            return true;
        }
        function indHurtFloat(key) {
            let R = ind.hurt, a = R.acc[key] || 0; R.acc[key] = 0; R.ft[key] = 0;
            if (a >= 0.5) indFloat('−' + Math.round(a) + ' ' + IND_HURT[key].tag);
        }
        function indHurtTick(dt) {
            let R = ind.hurt; if (!R) return;
            Object.keys(R.acc).forEach(function (k) { R.ft[k] = (R.ft[k] || 0) + dt; if (R.ft[k] >= 1) indHurtFloat(k); });
            R.rec = R.rec.filter(function (r) { return ind.t - r.t <= 2; });
            ind.redT = Math.max(0, (ind.redT || 0) - dt * 1.5);
            let e = document.getElementById('ind-red'); if (e) e.style.opacity = Math.min(1, ind.redT).toFixed(2);
        }
        // 头顶飘字
        function indFloat(text) {
            ind.floatLog = ind.floatLog || []; ind.floatLog.push(text); if (ind.floatLog.length > 50) ind.floatLog.shift();
            let h = document.getElementById('ind-hud'); if (!h) return;
            let e = document.createElement('div');
            e.style.cssText = 'position:absolute;left:50%;top:36%;transform:translateX(-50%);color:#ff5252;font-size:26px;font-weight:bold;text-shadow:0 0 4px #000,0 0 4px #000;white-space:nowrap;';
            e.textContent = text; h.appendChild(e);
            let done = function () { if (e.parentNode) e.parentNode.removeChild(e); };
            if (e.animate) e.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-70px)', opacity: 0 }], { duration: 1300 }).onfinish = done; else setTimeout(done, 1300);
        }
        function indHotDetail() {
            let L = Object.keys(ind.bag).filter(function (k) { return IND_ITEMS[k].hot; }).map(function (k) { return indName(k).replace('烫', ''); });
            return L.length ? '背包里有烫的' + L.join('、') + '，没有钳子' : '背包里有烫的东西';
        }
        // 死：身上的东西没了、状态恢复先存好，停在死亡画面（游戏暂停），点"回基地"才继续
        function indDie(cause, detail) {
            if (ind && ind.carve) ctCarveExit(true);
            if (!ind || ind.over || ind.dead) return;
            let lost = Object.keys(ind.bag).length + Object.keys(ind.base.wear).length, scattered = 0;
            // 死亡规则（作者 11-19）：在基地里死，身上的东西散落在地上，回来能捡；在外面远征死，身上的东西直接没了
            if ((ind.where === 'base' || ind.wildMode) && lost) {
                let loot = {}; Object.keys(ind.bag).forEach(function (k) { if (IND_ITEMS[k] && ind.bag[k] > 0) loot[k] = (loot[k] || 0) + ind.bag[k]; });
                Object.keys(ind.base.wear).forEach(function (sl) { let k = ind.base.wear[sl]; if (IND_ITEMS[k]) loot[k] = (loot[k] || 0) + 1; });
                Object.keys(loot).forEach(function (k) { indDropAtFeet(indCool(k), loot[k]); scattered += loot[k]; });
            }
            ind.bag = {}; ind.base.wear = {}; ind.hotT = {};
            let S = ind.base.surv; S.hp = 100; S.temp = 37; S.food = Math.max(S.food, 50); S.water = Math.max(S.water, 50); S.energy = Math.max(S.energy, 50);   // 任务 117：死了重置到能活的值（存档里也是这些）
            ind.dead = { cause: cause, detail: detail || '', lost: lost, scattered: scattered };
            ind.rh = null; ind.hurt = null; ind.redT = 0; if (ind.panel) indPanelClose();
            if (document.pointerLockElement) document.exitPointerLock();
            let d = document.createElement('div'); d.id = 'ind-dead';
            d.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.85);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:"Microsoft YaHei",sans-serif;text-align:center;padding:20px;';
            d.innerHTML = '<div style="font-size:44px;font-weight:bold;color:#ff5252;">' + cause + '</div>' + (detail ? '<div style="font-size:22px;margin-top:12px;">' + detail + '</div>' : '') +
                '<div style="font-size:18px;margin-top:14px;color:#ccc;">' + (!lost ? '身上没带东西' : scattered ? (ind.wildMode ? '身上的东西散落在你倒下的地方，重生后走回去，点全捡一次拿完' : '身上的东西散落在你倒下的地方，点回基地后就在脚下，点全捡一次拿完') : '身上的东西都没了') + '</div>' +
                '<button onclick="indRespawn()" style="margin-top:26px;padding:12px 34px;font-size:20px;border:none;border-radius:8px;background:#fff;color:#222;cursor:pointer;">' + (ind.wildMode ? '重生' : '回基地') + '</button>';
            document.body.appendChild(d);
            indSave();
        }
        function indRespawn() {
            if (!ind || !ind.dead) return;
            let e = document.getElementById('ind-dead'); if (e && e.parentNode) e.parentNode.removeChild(e);
            ind.dead = null;
            indGoBase(null); indSave();
        }
        // 作物：浇过水（当天）全速长，没浇水半速
        function indCropTick(dt) {
            let clock = ind.base.clock, ch = false;
            ind.base.crops.forEach(function (c) {
                let C = IND_CROPS[c.k]; if (c.g >= C.grow || !indCropSeasonOK(c)) return;
                let was = c.g; c.g = Math.min(C.grow, c.g + dt * (c.wet > clock ? 1 : 0.5) * indFertMul(c));   // 草木灰肥料：这一季长得快 50%，和浇水叠加
                if (Math.floor(was / C.grow * 4) !== Math.floor(c.g / C.grow * 4)) ch = true;
            });
            if (ch) ind.cropDirty = true;
        }
        // 精神足时走路每秒回 16，约 6.25 秒回满。精力见底时走路仍然会慢慢耗体力。
        function indStamWalk(stam, moving, energy, dt) {
            let f = Math.min(1, Math.max(0, energy) / 60), Q = IND_SURV;
            let d = moving ? f * (Q.stamRegen + Q.tiredWalkDrain) - Q.tiredWalkDrain : Q.stamRegen * (0.4 + 0.6 * f);
            return Math.max(0, Math.min(100, stam + d * dt));
        }
        function indMove(dt) {
            let R = ind, k = R.k, blocked = !!R.panel;
            let cd = new THREE.Vector3(); camera.getWorldDirection(cd); cd.y = 0;
            if (cd.lengthSq() < 1e-6) cd.set(0, 0, -1); cd.normalize();
            let fwd = blocked ? 0 : (k.w ? 1 : 0) - (k.s ? 1 : 0), strafe = blocked ? 0 : (k.d ? 1 : 0) - (k.a ? 1 : 0);
            if (!blocked && !fwd && !strafe && gState.control === 'pad') { fwd = -tMove.y; strafe = tMove.x; }
            let mx = cd.x * fwd - cd.z * strafe, mz = cd.z * fwd + cd.x * strafe, moving = !!(mx || mz);
            if (R.ride && R.ride.dest) { let ap = rdAuto(moving); if (ap) { mx = ap.x; mz = ap.z; moving = true; } }   // 自动驾驶（任务 50）
            let S = R.base.surv, deep = R.where === 'trip' && indDeep(), canRun = (k.run || R.runLock) && moving && R.stam > 0 && S.energy > 0 && !R.onRaft;   // 任务 107：深水里也能跑；游泳的体力跟地面一样（走不耗、跑才耗），只是速度 ×0.7
            if (R.ride && deep) rdDismount('掉进深水，下车了');   // 骑进深水掉下车（任务 46）
            R.running = canRun;
            if (R.ride && R.ride.ty === 'bike') { R.stillT = 0; R.stam = moving ? Math.max(0, R.stam - RD.pedal * dt) : Math.min(100, R.stam + IND_SURV.stamRegen * dt); }   // 脚踏吃体力
            else if (R.effort > 0) { R.stillT = 0; R.stam = Math.max(0, R.stam - R.effort * dt); }   // 拉风箱、扇扇子吃体力（任务 44）
            else { R.stillT = 0; R.stam = canRun ? Math.max(0, R.stam - IND_SURV.stamDrain * (typeof indArStam === 'function' ? indArStam() : 1) * dt) : indStamWalk(R.stam, moving, S.energy, dt); }   // 任务 143：走路也耗体力，恢复略高于消耗；精神影响恢复
            let sp = IND_T.speed * (canRun ? IND_T.run : 1) * (indSlow() ? 0.5 : 1) * (indShiver() ? 0.7 : 1) * indHeavy() * (R.where === 'trip' ? indWaterSpeed() : 1) * pwMoveMul() * mbMoveMul();   // 举着盾 ×0.6   // 鞋和药的跑速加成，合起来不超过 ×2.0（19-industry-power.js）
            if (R.ride) sp = rdMoveSpeed(dt, moving);   // 载具速度固定，鞋药不乘（19-industry-ride.js）
            if (moving) {
                let n = Math.hypot(mx, mz), run = Math.min(1, n); mx /= n; mz /= n;
                let len = sp * run * dt, hs = (R.where === 'base' || R.wildMode) && R.base.houses.length, steps = hs ? Math.max(1, Math.ceil(len / 0.2)) : 1;   // 有房子时一小步一小步走，不穿墙
                let ox = R.p.x, oz = R.p.z;
                for (let i = 0; i < steps; i++) { R.p.x += mx * len / steps; R.p.z += mz * len / steps; if (hs) indHouseCollide(R.p); }
                if (R.ride && rdBlocked(R.p.x, R.p.z)) { R.p.x = ox; R.p.z = oz; }   // 撞树、石头、水就停
                if (R.onRaft) {   // 筏在水上走，不能上岸：碰到岸就沿着岸滑，实在不行停住
                    let wet = function (x, z) { return indHeight(R.map, x, z) < IND_WATER_Y - 0.05; };
                    let nx = R.p.x, nz = R.p.z;
                    if (!wet(nx, nz)) { if (wet(nx, oz)) nz = oz; else if (wet(ox, nz)) nx = ox; else { nx = ox; nz = oz; } }
                    R.p.x = nx; R.p.z = nz; indRaftMove(R.onRaft, nx, nz);
                }
                R.me.rotation.y = Math.atan2(mx, mz);
            }
            let lim = R.where === 'base' ? { x0: IND_BASE.x0 + 0.6, x1: IND_BASE.x1 - 0.6, z0: IND_BASE.z0 + 0.6, z1: IND_BASE.z1 - 0.6 } : (R.wildMode ? { x0: -1e8, x1: 1e8, z0: -1e8, z1: 1e8 } : { x0: -IND_MAP + 1, x1: IND_MAP - 1, z0: -IND_MAP + 1, z1: IND_MAP - 1 });
            if (R.cave) cvClamp(R.p);   // 矿洞里只能在洞里走（任务 66）
            else {
                R.p.x = Math.max(lim.x0, Math.min(lim.x1, R.p.x));
                let zMin = R.where === 'base' && Math.abs(R.p.x) < IND_T.gateR ? IND_BASE.z0 - 1 : lim.z0;
                R.p.z = Math.max(zMin, Math.min(lim.z1, R.p.z));
            }
            if ((R.where === 'base' || R.wildMode) && R.base.houses.length) indHouseCollide(R.p);
            if (R.where === 'base') hmCollide(R.p);   // 石墙挡路（19-industry-home.js）
            let gy = R.cave ? cvFloorY(R.cave, R.p.z - R.cave.z) : indGround(R.p.x, R.p.z);   // 洞里走洞底（19-industry-cave.js）
            if (R.jumpQ > 0) R.jumpQ -= dt;
            if ((k.jump || R.jumpQ > 0) && R.p.y <= gy + 0.001 && !blocked && !R.onRaft) { R.p.vy = 9; R.jumpQ = 0; }
            R.p.vy -= 25 * dt; R.p.y += R.p.vy * dt;
            if (R.p.y < gy) { R.p.y = gy; R.p.vy = 0; }
            R.me.position.set(R.p.x, R.p.y, R.p.z);
        }
        function indRender() {
            lvSmokeTick();
            // 夜里：天空和雾变暗，屏幕盖一层半透明黑（不改场景里原有的灯）
            let d = indDark(), nightEl = document.getElementById('ind-night');
            if (nightEl) nightEl.style.opacity = (d * 0.55 * (indLampNear() ? 0.35 : 1)).toFixed(3);
            if (ind.cave) cvRender(nightEl);   // 矿洞里按离洞口多深、身上的光（任务 66）
            else if (ind.where === 'trip' && scene.fog) { scene.fog.far = indViewR(d); scene.fog.near = indViewR(d) * 0.35; }
            let eye = camera.position.clone(), rx = camera.rotation.x, ry = camera.rotation.y, rz = camera.rotation.z;
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir);
            let dd = IND_CAM.back, cx = eye.x - dir.x * dd, cz = eye.z - dir.z * dd;
            let cy = Math.max(indGround(cx, cz) + 0.6, eye.y - dir.y * dd + IND_CAM.up);
            camera.position.set(cx, cy, cz);
            camera.lookAt(eye.x + dir.x * 60, eye.y + dir.y * 60, eye.z + dir.z * 60);
            renderer.render(scene, camera);
            camera.position.copy(eye); camera.rotation.set(rx, ry, rz); camera.updateMatrixWorld();
        }

        // ── 瞄准和动作 ──
        function indFace() { let f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); return f.normalize(); }
        // 农田：基地左边那一片，加上用泥土开出来的单格（base.tiles，2 米一格，基地哪都能开）
        function indInField(x, z) {
            let F = IND_FIELD;
            if (x >= F.x0 && x <= F.x1 && z >= F.z0 && z <= F.z1) return true;
            if (!ind || !ind.base) return false;
            let t = indTileAt(x, z);
            return ind.base.tiles.some(function (q) { return Math.abs(q.x - t.x) < 0.01 && Math.abs(q.z - t.z) < 0.01; });
        }
        function indPlaceTile() {
            if (ind.where !== 'base') { indFlash('泥土只能在基地里开农田'); return false; }
            if (ind.base.tiles.length >= IND_WARN_N && ind.base.tiles.length % 50 === 0) indFlash('放太多了，会卡');   // 任务 167：农田格不再有 100 的上限，只提示
            if (ind.base.tiles.length >= IND_TILE_CAP) { indFlash('农田开满了'); return false; }
            let f = indFace(), t = indTileAt(ind.p.x + f.x * 2.2, ind.p.z + f.z * 2.2);
            if (t.x < IND_BASE.x0 + 1 || t.x > IND_BASE.x1 - 1 || t.z < IND_BASE.z0 + 1 || t.z > IND_BASE.z1 - 1) { indFlash('这里开不了'); return false; }
            if (indInField(t.x, t.z)) { indFlash('这里已经是农田了'); return false; }
            if (!indSpotFree(t.x, t.z, 1.0)) { indFlash('这里放不下，换个空地'); return false; }
            indBagDel('dirt', 1); ind.base.tiles.push({ x: t.x, z: t.z }); ind.tileDirty = true; indSave(); indFlash('开了一格农田');
            return true;
        }
        function indSyncTiles() {
            if (!ind.tileMesh || !ind.tileDirty) return;
            indDummy();
            let T = ind.base.tiles, n = Math.min(T.length, IND_TILE_CAP);
            for (let i = 0; i < n; i++) { IND_DUMMY.position.set(T[i].x, 0.04, T[i].z); IND_DUMMY.rotation.set(0, 0, 0); IND_DUMMY.scale.set(1, 1, 1); IND_DUMMY.updateMatrix(); ind.tileMesh.setMatrixAt(i, IND_DUMMY.matrix); ind.tileMesh.setColorAt(i, IND_COL.setHex(0x6d4c41)); }
            ind.tileMesh.count = n; ind.tileMesh.instanceMatrix.needsUpdate = true;
            if (ind.tileMesh.instanceColor) ind.tileMesh.instanceColor.needsUpdate = true;
            ind.tileDirty = false;
        }
        function indTileAt(x, z) { let F = IND_FIELD, t = F.tile; return { x: F.x0 + (Math.floor((x - F.x0) / t) + 0.5) * t, z: F.z0 + (Math.floor((z - F.z0) / t) + 0.5) * t }; }
        function indCropAt(x, z) { return ind.base.crops.filter(function (c) { return Math.abs(c.x - x) < 0.01 && Math.abs(c.z - z) < 0.01; })[0] || null; }
        // 准星对着的东西：从玩家沿镜头方向（水平）射一条线，每样东西有一个比外观大一圈的点击范围（hit），
        // 线碰到的最近一个就是目标；什么都没碰到才退回"面前最近"（30° 以内，贴身 0.6 米内不看角度），动物没有距离优待。
        // noAnimal：不算动物（拿着工具对着动物时，找别的目标用）
        function indAim(noAnimal) {
            let R = ind, f = indFace(), cand = [];
            let consider = function (o, x, z, kind, hit, edge) {
                if (noAnimal && kind === 'animal') return;
                if (kind !== 'door' && (R.where === 'base' || R.wildMode) && R.base.houses.length && indWallBlocked(R.p.x, R.p.z, x, z)) return;   // 隔着墙的不算
                let dx = x - R.p.x, dz = z - R.p.z, dist = Math.hypot(dx, dz), fd = dx * f.x + dz * f.z, lat = Math.abs(dx * f.z - dz * f.x);
                edge = edge || 0;   // 大东西（水池）从边上算距离
                cand.push({ kind: kind, o: o, dist: dist - edge, fd: fd - edge, lat: lat, hit: hit || 0.6 });
            };
            indFires().forEach(function (f) { consider(f, f.x, f.z, 'fire', 0.7); });
            indAnimals().forEach(function (a) { consider(a, a.x, a.z, 'animal', 0.7); });
            if (R.where === 'base' || R.wildMode) R.base.devs.forEach(function (d) { consider(d, d.x, d.z, 'dev', Math.max(0.7, IND_DEVS[d.ty].size[0] / 2 + 0.2), IND_DEVS[d.ty].size[0] > 2 ? IND_DEVS[d.ty].size[0] / 2 : 0); });
            if (R.where === 'base' || R.wildMode) R.base.cookers.forEach(function (c) { consider(c, c.x, c.z, 'cook', IND_COOK[c.ty].r + 0.4, IND_COOK[c.ty].r * 0.7); });
            if (R.where === 'base' || R.wildMode) indCooks().forEach(function (c) { if (ckSpoutOn(c.C)) { let sp = indSpoutPos(c); consider(c, sp.x, sp.z, 'spout', 0.8); } if (c.C.funnel) { let fp = ckFunnelPos(c); consider(c, fp.x, fp.z, 'funnel', 0.8); } });
            nkAim(consider);
            if (R.where === 'trip') {
                R.nodes.forEach(function (o) { if (!o.dead) consider(o, o.x, o.z, 'node', 0.8); });
                if (!R.onRaft) (R.rafts || []).forEach(function (o) { consider(o, o.x, o.z, 'raft', 1.3, 0.8); });
                (R.tripGround || []).forEach(function (o) { consider(o, o.x, o.z, 'item', 0.5); });
                (R.tripBench || []).forEach(function (o) { consider(o, o.x, o.z, 'bench', 1.2); });   // 外面放的工作台（任务 108）
            } else {
                R.base.ground.forEach(function (o) { consider(o, o.x, o.z, 'item', 0.5); });
                R.base.crops.forEach(function (c) { consider(c, c.x, c.z, 'crop', 0.6); });
                R.base.tiles.forEach(function (t) { consider(t, t.x, t.z, 'tile', 0.9); });
                let S = IND_BASE_ST, off = R.base.off;
                R.base.chests.forEach(function (c) { consider(c, c.x, c.z + 0.8, 'chest', 1.2); });
                if (!off.stove) consider(S.stove, S.stove.x, S.stove.z + 0.8, 'stove', 1.2);
                if (!off.bed) consider(S.bed, S.bed.x, S.bed.z + 1.6, 'bed', 1.6);
                if (!off.pool) consider(S.pool, S.pool.x, S.pool.z, 'pool', S.pool.r + 0.3, S.pool.r);
                if (!off.bench) consider(S.bench, S.bench.x, S.bench.z + 0.8, 'bench', 1.2);
            }
            if (R.where === 'base' || R.wildMode) R.base.houses.forEach(function (h) {
                let dr = indHouseDoor(h), L = IND_T.pickR + 0.5, hitT = -1;
                consider(h, dr.x, dr.z, 'door', 0.95);
                indHouseRects(h).forEach(function (rc) { if (rc.door) return; let t = indSegRect(R.p.x, R.p.z, R.p.x + f.x * L, R.p.z + f.z * L, rc); if (t >= 0 && (hitT < 0 || t < hitT)) hitT = t; });
                if (hitT >= 0) cand.push({ kind: 'house', o: h, dist: hitT * L, fd: hitT * L, lat: 0, hit: 1 });
            });
            if (R.wildMode) wlAimExtra(consider);   // 荒野的箱子和床
            let best = null, bd = 1e9;
            cand.forEach(function (c) { if (c.fd > -0.5 && c.fd <= IND_T.pickR + 0.5 && c.lat <= c.hit && c.fd < bd) { bd = c.fd; best = c; } });   // 射线碰到的，取最近
            if (best && (best.kind === 'cook' || best.kind === 'stove')) {   // 任务 115：射线同时碰到炉子和它旁边的出料槽、漏斗，算槽（以前炉子的点击范围大，总是开面板，槽里的东西拿不起来）
                let side = cand.filter(function (c) { return (c.kind === 'spout' || c.kind === 'funnel') && c.fd > -0.5 && c.fd <= IND_T.pickR + 0.5 && c.lat <= c.hit; }).sort(function (a, b) { return a.fd - b.fd; })[0];
                if (side) best = side;
            }
            if (best) return { kind: best.kind, o: best.o, ray: true };
            cand.forEach(function (c) {
                if (c.dist > IND_T.pickR) return;
                if (c.dist > 0.6 && c.fd / Math.max(0.01, c.dist) < IND_AIM_COS) return;
                if (c.dist < bd) { bd = c.dist; best = c; }
            });
            return best ? { kind: best.kind, o: best.o, ray: false } : null;
        }
        // 出料槽：凉了的左键取进背包；拿着钳子（背包里有钳子）烫的也能取
        function indSpoutTake(c) {
            if (!(c.C.spout || []).length && ctTake(c)) return true;   // 槽里是模具：取零件（铸造）；槽里还有锭先取锭（任务 115：烫的零件不再挡着锭）
            if ((c.C.spout || []).length && c.C.mold && c.C.mold.part && !(c.C.mold.t > 0)) ctTake(c);
            let sp = c.C.spout, tongs = !!ind.bag.tongs, took = [], hotLeft = 0, full = false;
            c.C.spout = sp.filter(function (e) {
                let hot = e.t > 0;
                if (hot && !tongs) { hotLeft++; return true; }
                let k = hot || e.p ? e.k : IND_ITEMS_RAW[e.k].hot;
                if (indBagAdd(k, 1) > 0) { took.push(indName(k)); return false; }
                full = true; return true;
            });
            if (took.length) { indSave(); indFlash('取出了：' + took.join('、')); }
            else if (full) indFlash('背包满了');
            else if (hotLeft) indFlash('都还烫着，等凉了再取，拿钳子随时能取，一桶水能马上浇凉');
            else indFlash('出料槽是空的');
            if (ind.panel === 'stove') ind.panelDirty = true;
            return took.length > 0;
        }
        // 拿一桶水对着出料槽右键：槽里的锭马上全凉，桶变空，炉温不变
        function indQuenchSpout(c, k) {
            if (!c.C.spout.some(function (e) { return e.t > 0; })) { indFlash('出料槽里没有烫的'); return false; }
            c.C.spout.forEach(function (e) { e.t = 0; });
            indBagDel(k, 1); indGive(indEmptyKey(indContOf(k).mat), 1); indSave();
            indFlash('滋——出料槽里的锭都凉了');
            return true;
        }
        // 风箱：每个炉子单独装（现实里风箱对着一个炉子吹），拿着风箱左键点灶台／小熔炉／大窑，装上多一档「鼓风」1600°C
        function indInstallBellows(a) {
            let c = a && a.kind === 'stove' ? indCookById('stove') : a && a.kind === 'cook' ? indCookById(a.o.id) : (a && a.id !== undefined ? a : null);
            if (!c) { indFlash('风箱要装在炉子上：对着灶台、小熔炉或大窑左键'); return false; }
            if (c.C.bellows) { indFlash(IND_COOK[c.ty].name + '已经装了风箱'); return false; }
            if (fmHasBlower(c)) { indFlash(IND_COOK[c.ty].name + '旁边有电动鼓风机了，风箱和鼓风机只能装一个'); return false; }
            indBagDel('bellows', 1); c.C.bellows = true; indSave();
            indFlash('风箱装好了：' + IND_COOK[c.ty].name + '烧着时对着它点右键拉，每下 +10°C');
            return true;
        }
        // 铃铛：拿着左键摇，30 米内跟着你的动物、基地里的动物都走到你身边
        function indRing() {
            let n = 0;
            indAnimals().forEach(function (a) {
                if (ind.where === 'trip' && !a.follow) return;
                if (Math.hypot(a.x - ind.p.x, a.z - ind.p.z) > IND_BELL_R) return;
                a.call = 12; n++;
            });
            indFlash(n ? '叮铃——' + n + ' 只动物走过来了' : '叮铃——附近没有动物');
            return true;
        }
        // 剪羊毛（任务 2.6）：拿着剪刀、离羊 3 米内进度就走；换走剪刀就停着（进度留着），羊跑远了才断、进度清零
        const IND_SHEAR_T = 4, IND_SHEAR_R = 3;
        function indShearTick(dt) {
            let S = ind.shear; if (!S) return;
            let a = S.a, L = ind.where === 'trip' ? ind.wild : ind.base.animals;
            if (!L || L.indexOf(a) < 0 || Math.hypot(ind.p.x - a.x, ind.p.z - a.z) > IND_SHEAR_R) { ind.shear = null; indFlash('羊跑远了，没剪成'); return; }
            if (!tlHas('shears')) { ind.shear = null; indFlash('剪刀没了'); return; }
            if (tlKind(indSel()) !== 'shears') return;
            a.tx = a.x; a.tz = a.z; a.wt = Math.max(a.wt || 0, 1);   // 剪着的时候羊站着不乱走
            S.t += dt / tlMul(indSel()); if (S.t < IND_SHEAR_T) return;   // 剪刀分档：4 秒 × 倍数
            ind.shear = null; tlUse(indSel());
            if (ind.base.clock < a.woolAt) return;
            if (indBagAdd('wool', 2) <= 0) { indFlash('背包满了'); return; }
            a.woolAt = ind.base.clock + IND_WOOL_EVERY; indSave(); indFlash('剪了 2 份羊毛');
        }
        // 手里的东西是不是工具（稿子、铜线、钳子、剪刀）：工具永远当工具用，不拿去喂动物
        function indToolish(k) { return !!k && (!!IND_ITEMS[k].tool || k === 'wire' || k === 'tongs' || tlKind(k) === 'shears'); }
        // 左键：采集、拿、收菜、打开；对着空的农田格子、手里拿着种子：种下
        function indAction() {
            if (!ind || ind.paused) return;
            if (ind.over || ind.dead || ind.panel) return;
            if (ind.ch) { ind.ch = null; indFlash('停了'); return false; }
            if (mbAttack()) return true;   // 拿着刀左键：打面前的怪（任务 70）
            if (ind.ride || (indSel() && IND_ITEMS[indSel()].veh)) { if (rdBlockAction(indAim())) return false; }   // 骑着只能做单手的事（任务 46）；拿着车左键开面板
            if (ind.onRaft) return indRaftToggle(ind.onRaft);
            if (clIceAct()) return true;   // 冬天站水边拿镐凿冰（19-industry-cold.js）
            if (indSel() === 'bell') return indRing();
            if (indSel() === 'bellows') return indInstallBellows(indAim());
            let a = indAim();
            if (!a && (ind.wirePend || ind.sigPend)) return indCancelWire();   // 任务 104：连线状态下点空地＝取消（触屏也能用）
            if (a && a.kind === 'animal' && indToolish(indSel()) && tlKind(indSel()) !== 'shears') {   // 稿子、铜线、钳子对着动物：找别的目标，没有就只看状态
                let b = indAim(true);
                if (b) a = b;
            }
            if (a && a.kind === 'raft') return indRaftToggle(a.o);
            if (a && a.kind === 'bomb') return nkBombAct(a.o);
            if (odAct()) return true;   // 拿着可充电电池左键户外设备：放进充电槽
            if (a && a.kind === 'node' && a.o.sap) return odSapTake(a.o);
            if (a && a.kind === 'node' && a.o.tree === 'palm' && trShakeHand(indSel())) return false;   // 任务 109：摇椰子改成右键，空手左键椰子树没反应
            if (a && a.kind === 'node' && a.o.tree) return wdChop(a.o);
            if (a && a.kind === 'node') return indGather(a.o);
            if (a && a.kind === 'item' && indSel() === 'wire' && IND_ITEMS[a.o.k] && IND_ITEMS[a.o.k].dev) { indFlash('这是掉在地上的' + indName(a.o.k) + '，不是放好的设备。要放好，拿着它按右键'); return false; }   // 拿铜线左键点到地上的设备物品，别当成收起来（任务 13）
            if (a && a.kind === 'item') return indPickItem(a.o);
            if (a && a.kind === 'crop' && indCropRipe(a.o)) return indHarvest(a.o);
            if (a && a.kind === 'spout') return indSpoutTake(a.o);
            if (a && a.kind === 'funnel') { indFlash('进料漏斗：油 ' + Math.round(a.o.C.funnel.oil) + ' / ' + CK.funnelCap + '，拿装了油的桶右键倒进去'); return false; }
            if (a && a.kind === 'door') return indDoorToggle(a.o);
            if (a && a.kind === 'chest') return indPanelBox(a.o.id);
            if (a && (a.kind === 'stove' || a.kind === 'cook') && indSel() === 'pipe') return rlPipeClick(a.kind === 'stove' ? 'kstove' : 'k' + a.o.id);   // 拿钢管点炉子：接管道（任务 58）
            if (a && fiLightCook(a)) return true;   // 硬核拿火源左键点炉子（起火，19-industry-fire.js）
            if (a && stkLeft(a)) return true;   // 叠了 2 台以上：左键先看堆叠清单（任务 68）
            if (a && a.kind === 'stove') return indPanelStove('stove');
            if (a && a.kind === 'cook') return indPanelStove(a.o.id);
            if (a && a.kind === 'bed') return indSleep();
            if (a && a.kind === 'bench') return indPanelBench();
            if (a && a.kind === 'fire') return indFeedFire(a.o);
            if (a && a.kind === 'animal') return indAnimalAct(a.o);
            if (a && a.kind === 'dev') return indDevAct(a.o);
            let k = indSel();
            if (ind.where === 'base' && !a && !tlKind(k) && fhCatch()) return true;   // 空手左键池子：捞鱼
            if (ind.where === 'base' && !a && tlKind(k) === 'shovel') return pdDig();   // 拿铲子对着空地：挖水池（19-industry-pond.js）
            if (ind.where === 'base' && k && IND_ITEMS[k].seed) return indPlant(k);
            if (ind.where === 'trip' && !a) return wdDig();   // 对着地面左键：挖
        }
        // 右键：对着能搬的东西，按住 1 秒收起来，没按够就松开是原来的右键（吃喝、浇水、接水）；别的东西按下就是右键
        function indRightDown() {
            if (!ind || ind.over || ind.dead || ind.panel) return;
            { let pa = indAim(); if (pa && pa.kind === 'node' && pa.o.tree === 'palm' && trShake(pa.o)) return; }   // 右键摇椰子，手上拿什么都一样，比别的右键用法优先（任务 109，19-industry-tree.js）
            if (lvTankUse()) return;   // 岩浆罐：装满、喂火苗仔（19-industry-lava.js）
            if (lvTorchUse()) return;   // 没点着的火把：靠近火苗仔、岩浆点着（19-industry-lava.js）
            if (mbShieldDown()) return;   // 选中盾：举盾，不拉风箱（任务 70）
            { let aa = indAim(); if (aa && aa.kind === 'animal' && (mbPetUse(aa.o, indSel()) || mbBark(aa.o))) return; }   // 右键狗猫：装刀盾、喂水，不然就叫一声
            { let ks = indSel(), pk = ks && IND_ITEMS[ks]; if (pk && (pk.attach || pk.dev || pk.furn || pk.cook || pk.house || pk.raft || pk.nuke) && indUse()) return; }   // 手上拿着能放的东西（出料槽、漏斗、设备这些）：右键先放，放得下就放，放不下再往下走鼓风（作者 11-20：出料槽和鼓风的右键冲突）
            if (fmPullDown(indAim())) return;   // 拉风箱、扇扇子（任务 44）：要在"按住收起炉子"前面
            if (fmPumpDown(indAim())) return;   // 任务 150：装了风箱的炉子，右键一律是鼓风，按住连着拉，不再长按收起
            let f = ind.ride ? null : indFurnOf(indAim());   // 骑着不能搬东西
            if (f) { ind.rh = { f: f, t: 0, done: false, pump: fmPumpCook(indAim()) }; return; }   // 装了风箱的烧着的炉子：短按是拉风箱（任务 114），长按还是收起
            if (!ind.ride && pwCrankDown(indAim())) return;   // 手摇发电机：按住右键摇（19-industry-power.js）
            if (indSel() === 'cactus') { wdPeelStart(); return; }   // 选中仙人掌点一下右键开始拔刺（R 键是生吃）
            if (trTap(indAim())) return;   // 松树割松脂、橡胶树割胶（19-industry-tree.js）
            if (fmKillStart(indAim())) return;   // 拿着工具对着动物按住右键 1 秒：宰（19-industry-farm.js）
            indUse();
        }
        function indRightUp() {
            if (fmPumpUp()) return;
            if (pwCrankUp()) return;
            if (fmPullUp()) return;
            if (ind && ind.ch && ind.ch.right) { let quick = ind.ch.t < 0.25; ind.ch = null; if (quick) indUse(); return; }
            if (!ind || !ind.rh) return;
            let rh = ind.rh; ind.rh = null;
            if (!rh.done && rh.pump && fmPump(rh.pump)) return;   // 短按：拉一下风箱
            if (!rh.done) indUse();
        }
        function indRightHoldTick(dt) {
            let rh = ind.rh; if (!rh || rh.done) return;
            let f = indFurnOf(indAim());
            if (!f || f.o !== rh.f.o || f.ty !== rh.f.ty) { ind.rh = null; return; }   // 准星移开了
            rh.t += dt;
            if (rh.t >= IND_PICK_HOLD) { rh.done = true; indPickFurn(rh.f); }
        }
        // 右键：吃喝、浇水、接水
        function indUse() {
            if (!ind || ind.paused) return;
            if (ind.over || ind.dead || ind.panel) return;
            let k = indSel(), a = indAim();
            if (k && IND_ITEMS[k].veh) return rdToggle(k);   // 右键：上车／下车
            if (k === 'tnt' && orTntPlace()) return true;   // TNT：右键放下（19-industry-ore.js）
            if (typeof shUse === 'function' && shUse(k, a)) return true;   // 基地里种树苗（19-industry-shade.js）
            if (odUse(k, a)) return true;   // 户外：放设备钉一块、种树苗、空手收起（19-industry-outdoor.js）
            if (ind.ride && !rdOneHand(k, a)) { indFlash('骑着没法用'); return false; }
            if (k && IND_ITEMS[k].potion) return pwDrink(k);   // 右键喝药
            if (k === 'gunpowder' && a && a.kind === 'node' && a.o.hard) return rkFuse(a.o);   // 火药对着硬岩：点引线
            if (k === 'cyl' && a && a.kind === 'node' && a.o.key === 'vent_ng') return rkFillVent(a.o);   // 空钢瓶对着喷口：装天然气
            if (k === 'b_n2' && asuFire(k, a)) return true;   // 氮气瓶对着篝火：灭火（19-industry-asu.js）
            if (k === 'torch') return cvLightTorch();   // 右键点火把（任务 66）
            if (a && a.kind === 'dev' && a.o.ty === 'bank' && (k === 'battery' || k === 'battery_ni' || k === 'battery_li' || k === 'battery_rc_full')) { indPanelBank(a.o.id); return true; }   // 拿着电池右键电池组：弹框选放几个
            if (k && stkTryStack(k, a)) return true;   // 拿着同种设备右键已经放下的那台：叠上去（任务 68）
            if (fhRod(k) || fhNet(k)) return true;   // 钓竿、渔网
            if (ind.where === 'base' && hmUse(k, a)) return true;   // 石头右键栅栏扩展家园、石墙石地板放下／收起（19-industry-home.js）
            if (ind.where === 'base' && !a && pdUse(k)) return true;   // 对着自己挖的水池：接水、倒水、喝、铺、盖、填回
            if (a && a.kind === 'dev' && !(k && IND_ITEMS[k].dev)) return indPickDev(a.o);
            if (!k) return indSip(a);
            if (k === 'dev_gen' && rlGenAttach(a)) return true;   // 蒸汽发电机对着炉子：贴上去（任务 106）
            if (IND_ITEMS[k].dev) return indPlaceDev(k);
            if (k === 'dirt') return indPlaceTile();
            if (IND_ITEMS[k].furn) return indPlaceFurn(k);
            if (IND_ITEMS[k].house) return indPlaceHouse(k);
            if (IND_ITEMS[k].raft) return indPlaceRaft(k);
            if (IND_ITEMS[k].nuke) return nkPlaceBomb(k);
            if (IND_ITEMS[k].cook) return indPlaceCook(k);
            if (IND_ITEMS[k].attach) return ckAttach(k, a);   // 19-industry-cook.js：装出料槽、进料漏斗
            if (indIsEmptyCont(k)) {   // 空桶：水池接生水，海里接海水（桶是什么材质，水就装在什么材质里）；油点装一桶石油
                let m = indContOf(k).mat;
                if (a && a.kind === 'node' && a.o.key === 'oil') return ckFillOil(k, a.o);
                if (a && a.kind === 'pool') { if (!plTake(1)) return true; let w = indFilledKey('water_raw', m); indBagDel(k, 1); indGive(w, 1); return true; }
                if (indAtWater() && wdRiverNear(ind.map, ind.p.x, ind.p.z, 1)) { let w = indFilledKey('water_raw', m); indBagDel(k, 1); indGive(w, 1); indFlash('接了一桶河水，生水'); return true; }
                if (indAtWater()) { let w = indFilledKey('water_sea', m); indBagDel(k, 1); indGive(w, 1); indFlash('接了一桶海水'); return true; }
                indFlash('到水池、河里或海边才能接水'); return false;
            }
            if (IND_FERTS[k] && a && a.kind === 'crop') return indFertilize(a.o, k);
            let kc = indContOf(k), kb = kc && kc.base;
            if (kb === 'oil') return ckPourOil(k, a);   // 装了油的桶：硬核对着漏斗倒，悠闲对着炉子倒
            if ((kb === 'water_raw' || kb === 'water_boiled' || kb === 'water_sea') && a && a.kind === 'spout') return indQuenchSpout(a.o, k);
            if ((kb === 'water_raw' || kb === 'water_boiled') && a && a.kind === 'crop') return indWater(a.o, k);
            if (kb === 'water_raw' && !a && indCoolBag(k)) return true;   // 拿生水桶对着空地：浇凉背包里烫的东西
            if (k === 'dry_ice') return indDryIceBucket();
            if (IND_ITEMS[k].hot) return indQuench(k);
            if (mbUse(k, a)) return true;   // 云絮浇地、胶水倒地上（任务 70）
            if (k === 'wood_dry' && indHard()) return fiDrillStart();   // 钻木取火（起火）
            if (k === 'lighter') return fiFillLighter();
            if (IND_ITEMS[k].eat) return indEat(k);
            if (IND_ITEMS[k].wear) return indWear(k);
            if (k === 'campfire') return indPlaceFire();
            if (tlKind(k) === 'knife' && ctCarveMenu()) return true;   // 拿小刀右键：雕模具（铸造，背包里有 2 黏土）
            return indSip(a);
        }
        // 手里没有能用的东西，对着水池右键喝一口生水（口渴 +10，30% 拉肚子，和桶装生水一样）；在海里喝一口海水（越喝越渴，同桶装海水）
        function indSip(a) {
            let S = ind.base.surv;
            if (ind.where === 'base' && a && a.kind === 'pool') {
                if (!plTake(0.1)) return true;
                S.water = Math.min(100, S.water + 10);
                let sick = indRand() < 0.3; if (sick) ind.sickT = IND_SURV.sick;
                indFlash('喝了一口生水' + (sick ? '，肚子不舒服' : '')); return true;
            }
            if (indAtWater() && wdRiverNear(ind.map, ind.p.x, ind.p.z, 1)) {   // 河水算生水
                S.water = Math.min(100, S.water + 10);
                let sick = indRand() < 0.3; if (sick) ind.sickT = IND_SURV.sick;
                indFlash('喝了一口河水' + (sick ? '，肚子不舒服，下次煮开再喝' : '')); return true;
            }
            if (indAtWater()) { S.water = Math.max(0, S.water - 10); indFlash('喝了一口海水，越喝越渴'); return true; }
            return false;
        }
        function indEat(k) {
            let e = IND_ITEMS[k].eat, S = ind.base.surv;
            indBagDel(k, 1);
            if (k === 'cactus' && indHard() && indHurt(60, 'thorn', '生吃了带刺的仙人掌')) return true;
            if (e.f) S.food = Math.max(0, Math.min(100, S.food + e.f));
            if (e.cure && ind.wildMode) wlCure();   // 荒野：蒿草治伤口和发烧（19-industry-wild.js）
            achEat(k); mbAte(k); egEat();
            if (e.w) { S.water = Math.max(0, Math.min(100, S.water + e.w)); if (e.w > 0 && !e.hot && S.temp > 38) S.temp = Math.max(37, S.temp - 0.5); }
            if (e.back) indGive(e.back, 1);
            let warm = false;
            if (e.cool && S.temp > 37) S.temp = Math.max(37, S.temp - e.cool);   // 冰块 −1°C、冰淇淋冰棍 −1.5°C，最低 37
            if (e.hot && S.temp < 37) { S.temp = Math.min(37, S.temp + IND_HOT_SOUP); warm = true; }   // 热汤：体温立刻 +1.5°C，最多到 37
            let sick = e.sick && indRand() < e.sick;
            if (sick) ind.sickT = IND_SURV.sick;
            let ache = e.ache && indRand() < e.ache;   // 生肉：一半可能肚子疼，口渴 −10
            if (ache) S.water = Math.max(0, S.water - 10);
            indFlash((ache ? '肚子疼，' : '') + (e.w && !e.f ? '喝了' : '吃了') + indName(k) + (e.w < 0 ? '，越喝越渴' : '') + (warm ? '，身上暖和了' : '') + (sick ? '，肚子不舒服' : ''));
            return true;
        }
        // 任务 98：露头挖一次出 4 个（铁稿 +1、钻石稿 +2，按次数加），露头的量不变，所以点的次数是原来的 1/4；露头上写"还剩 N 份"（N = 还能挖几次）
        const IND_DIG_N = 4;
        function indDigLeft(o) { let nd = IND_NODES[o.key]; return Math.ceil(o.n / (IND_DIG_N + (nd ? indToolBonus(nd.tool) : 0))); }
        function indGather(o) {
            if (o.key === 'oil') { indFlash('得拿桶来装：拿空桶对着油点右键'); return false; }
            if (o.hard) { indFlash('太硬，得炸，2 份火药，右键放下'); return false; }
            if (o.crack) { indFlash('裂纹岩，挖不动，得用 TNT'); return false; }
            if (o.key === 'vent_ng') { indFlash('拿空钢瓶对着喷口右键装天然气，别点火'); return false; }
            let nd = IND_NODES[o.key], tool = indTool();
            if (tool < nd.tool) return false;   // 任务 105：挖不动不弹字，什么也拿不到、不扣耐久（要什么镐写在准星信息里）
            let key = o.key === 'seeds' ? o.seed : (nd.out || o.key);
            if (nd.thorn && wdThorn()) return true;   // 空手摘仙人掌被扎
            let amt = o.out ? Math.min(o.n, IND_DIG_N + indToolBonus(nd.tool)) : (o.tree ? Math.round(o.n * wdChopTool().mult) : o.n) + indToolBonus(nd.tool);   // 铁稿 +1、钻石稿 +2：采一次多拿几个；露头一次只出 1 份
            let got = indBagAdd(key, amt);
            if (got <= 0) { indFlash('背包满了'); return false; }
            o.n -= got; ind.nodeDirty = true; if (o.n <= 0) { o.dead = true; wdNodeGone(o); }
            indFlash('+' + got + ' ' + indName(key));
            return true;
        }
        function indPickItem(o) {
            if (indHard() && ckHotOf(o.k) && !ind.bag.tongs) { indFlash('太烫了，得有钳子才能捡'); return; }
            if (indBagAdd(o.k, 1) <= 0) { indFlash('背包满了'); return; }
            let G = ind.where === 'trip' ? (ind.tripGround || []) : ind.base.ground, i = G.indexOf(o); if (i >= 0) G.splice(i, 1);
            ind.itemDirty = true; indSave();
        }
        // 一次全捡（测试员 11-20：死后散落的 9 个东西要一个一个点）：脚下 3 米内的东西一起捡，背包满了就停，烫的没钳子不捡
        function indGroundNear() { let G = ind.where === 'trip' ? (ind.tripGround || []) : ind.base.ground; return G.filter(function (o) { return Math.hypot(o.x - ind.p.x, o.z - ind.p.z) <= 3; }); }
        function indPickAllNear() {
            if (!ind || ind.over || ind.dead || ind.panel) return false;
            let L = indGroundNear(), n = 0, full = false, hot = 0;
            L.forEach(function (o) {
                if (full) return;
                if (indHard() && ckHotOf(o.k) && !ind.bag.tongs) { hot++; return; }
                if (indBagAdd(o.k, 1) <= 0) { full = true; return; }
                let G = ind.where === 'trip' ? (ind.tripGround || []) : ind.base.ground, i = G.indexOf(o); if (i >= 0) G.splice(i, 1);
                n++;
            });
            if (n) { ind.itemDirty = true; indSave(); }
            indFlash(n ? '捡了 ' + n + ' 个' + (full ? '，背包满了' : '') + (hot ? '，' + hot + ' 个太烫要钳子' : '') : (full ? '背包满了' : hot ? '太烫了，得有钳子才能捡' : '脚下没东西'));
            return n > 0;
        }
        function indPlant(k) {
            let f = indFace(), x = ind.p.x + f.x * 1.4, z = ind.p.z + f.z * 1.4;
            if (!indInField(x, z)) { indFlash('种子要种在农田里'); return false; }
            let t = indTileAt(x, z);
            if (indCropAt(t.x, t.z)) { indFlash('这一格已经种了'); return false; }
            if (ind.base.crops.length >= IND_CROP_CAP) { indFlash('种满了'); return false; }
            indBagDel(k, 1);
            ind.base.crops.push({ k: IND_ITEMS[k].seed, x: t.x, z: t.z, g: 0, wet: 0, times: 0 });
            ind.cropDirty = true; indSave();
            return true;
        }
        // 一桶水浇 2.5 米内的作物，管到当天结束
        // 草木灰当肥料（右键对着有作物的农田用 1 份）：这一格这一季长得快 50%，收获后失效，不能重复施
        function indFertilize(c, k) {
            if (c.fert) { indFlash('已经施过肥了'); return false; }
            if (indCropRipe(c)) { indFlash('已经熟了，不用施肥'); return false; }
            k = k || 'ash'; indBagDel(k, 1); c.fert = IND_FERTS[k] || true; ind.cropDirty = true; indSave(); indFlash(IND_FERTS[k] === 3 ? '撒了' + indName(k) + '，这一季长得快 75%' : k === 'saltpeter' ? '撒了硝石，这一季长得快一倍' : '施了肥，这一季长得快 50%');
            return true;
        }
        function indWater(c, k) {
            indBagDel(k, 1); indGive(indEmptyKey(indContOf(k).mat), 1);
            let end = (Math.floor(ind.base.clock / IND_DAY) + 1) * IND_DAY, n = 0;
            ind.base.crops.forEach(function (o) { if (Math.hypot(o.x - c.x, o.z - c.z) <= 2.5) { o.wet = end; n++; } });
            ind.cropDirty = true; indSave();
            indFlash('浇了 ' + n + ' 棵');
            return true;
        }
        function indHarvest(c) {
            let C = IND_CROPS[c.k], y = indRoll(C.yield), s = indRoll(C.seeds);
            if (indBagAdd(c.k, y) <= 0) { indFlash('背包满了'); return false; }
            if (s > 0) indGive('seed_' + c.k, s);
            c.times++; c.fert = false;   // 肥料收获后失效（番茄每结一次算一季）
            if (C.regrow && c.times < C.times) c.g = C.grow - C.regrow;   // 番茄：再长一阵还能结
            else { let i = ind.base.crops.indexOf(c); if (i >= 0) ind.base.crops.splice(i, 1); }
            ind.cropDirty = true; indSave();
            indFlash('收了 ' + y + ' 个' + C.name + (s > 0 ? '，留了 ' + s + ' 颗种子' : ''));
            return true;
        }
        // 睡觉：只在基地的床上；睡到下一个早上，精力补满；睡着的时间饱食口渴按三成掉；作物和灶台照样过时间
        function indSleep() {
            if (ind.wildMode) return wlSleep();   // 荒野的睡觉（19-industry-wild.js）
            let S = ind.base.surv;
            if (!indIsNight() && S.energy > 70) { indFlash('还不困，夜里或者累了才能睡'); return false; }
            if (Object.keys(ind.bag).some(function (k) { return nkRadOf(k); }) && ind.base.wear.body !== 'lead_apron') { indFlash('身上有放射性的东西，睡不着'); return false; }   // 睡着不算辐射的漏洞：带着燃料棒、乏燃料、钚这些（没放进铅箱、没穿铅围裙）不让睡（任务 61）
            let B = ind.base, skip = (Math.floor(B.clock / IND_DAY) + 1) * IND_DAY - B.clock, end = B.clock + skip;
            S.food = Math.max(0, S.food - IND_SURV.food * 0.3 * skip); S.water = Math.max(0, S.water - IND_SURV.water * 0.3 * skip);
            S.energy = 100; S.temp = 37;
            let devs0 = B.devs.length, rad0 = B.rad.length, cooks0 = ind.doneCount || 0;
            // 睡着这段时间家里照常运转（作物、篝火、动物、灶台、设备、反应堆、原子弹倒计时），不弹一条条的提示
            indFastForward(skip, end, { animal: 0.5, bombs: true, quiet: true });
            ind.fireDirty = ind.cropDirty = ind.devDirty = ind.itemDirty = true; indCooks().forEach(indCookBadge);
            if (!ind || ind.over) return true;
            indSave();
            let done = (ind.doneCount || 0) - cooks0, boomed = Math.max(0, devs0 - B.devs.length), melt = B.rad.length > rad0;
            indFlash('一觉睡到' + indClockTxt() + (done ? '，做好了 ' + done + ' 样' : '') + (boomed ? '，炸了 ' + boomed + ' 个设备' : '') + (melt ? '，反应堆熔毁了！' : ''));
            return true;
        }
        // Q：把选中的东西放在脚边。基地里永久保存；远征里这一趟一直在（走开再回来还在、能捡），撤离后留在外面
        function indDrop() {
            if (!ind || ind.paused) return;
            if (ind.over || ind.panel) return;
            let k = indSel(); if (!k) return;
            if (IND_ITEMS[k].dev && ind.ride) { indFlash('骑着没法用'); return; }
            if (IND_ITEMS[k].dev) return indPlaceDev(k);   // 设备类物品按 Q 等于右键放设备，不丢在地上（任务 13）
            if (IND_ITEMS[k].gas) { let f = indFace(); indReleaseGas(k, ind.p.x + f.x, ind.p.z + f.z); return; }
            if (IND_ITEMS[k].poison) { let f = indFace(); nkReleasePoison(k, ind.p.x + f.x, ind.p.z + f.z); return; }
            if (IND_ITEMS[k].cyl && indCylN(IND_ITEMS[k].cyl) > 0) { let f = indFace(); indReleaseCyl(k, ind.p.x + f.x, ind.p.z + f.z); return; }
            if (ind.where === 'trip') {   // 任务 111：远征里也放在脚边（以前是直接删掉，东西就没了）；这一趟里看得见、捡得起，撤离回基地不带回去
                if ((ind.tripGround || []).length >= IND_ITEM_CAP) { indFlash('地上放太多了'); return; }
                indBagDel(k, 1); indDropAtFeet(k, 1); indFlash('放下了 1 个' + indName(k)); return;
            }
            if (ind.base.ground.length >= IND_ITEM_CAP) { indFlash('地上放太多了'); return; }
            indBagDel(k, 1);
            let a = ind.base.ground.length * 2.399, rr = 0.25 * Math.sqrt(ind.base.ground.length % 12), f = indFace();
            let x = ind.p.x + f.x * 1.0 + Math.cos(a) * rr, z = ind.p.z + f.z * 1.0 + Math.sin(a) * rr;
            x = Math.max(IND_BASE.x0 + 0.5, Math.min(IND_BASE.x1 - 0.5, x)); z = Math.max(IND_BASE.z0 + 0.5, Math.min(IND_BASE.z1 - 0.5, z));
            ind.base.ground.push({ k: k, x: x, z: z });
            ind.itemDirty = true; indSave();
        }

        // ── 电 ──
        function indDev(id) { return ind.base.devs.filter(function (d) { return d.id === id; })[0] || null; }
        // 灶台、小熔炉、大窑都算"灶台"：发电机、电炉、压力机、电解熔融盐、氢气碰火的判定都看它们
        function indNearStove(x, z, r) { return indCooks().some(function (c) { return Math.hypot(x - c.x, z - c.z) <= r + (c.ty === 'kiln' ? 1 : 0); }); }
        function indHeatNear(x, z, r) { let t = 0, f = 0; indCooks().forEach(function (c) { if (Math.hypot(x - c.x, z - c.z) <= r + (c.ty === 'kiln' ? 1 : 0)) { t = Math.max(t, c.C.temp); f = Math.max(f, c.C.fire); } }); return { temp: t, fire: f }; }
        function indSrcVolt(d) {
            if (d.ty === 'bank') return stkBankU(d) > 0 ? indBankV(d) : 0;   // 叠成一组的电池组：组里还有电就有电压（任务 68）
            if (d.ty === 'gen') return rlGenOn(d) ? IND_DEVS.gen.volt : 0;   // 蒸汽发电机（任务 55）：旁边有点着的炉子而且水箱里有水
            if (IND_DEV_VOLT[d.ty]) return IND_DEV_VOLT[d.ty](d);
            return 0;
        }
        // 每帧：按电线算电压；超过额定就炸；够电压、开着、电池有电就工作并耗电
        // 任务 69：电按现实来。过压是烧坏不是爆炸（冒烟 3 秒，变一个烧坏的设备，旁边有木头、作物就起火），只有装着气的电解槽、压缩机还会炸；
        // 并联的电压差超过 1 V，高的灌低的，低的电池组 3 秒后烧坏、旁边起火。短路（电池两端连同一条线）没做：电源和电源不能直接接线
        const IND_BURN_T = 3, IND_PAR_DV = 1;
        function indGasDev(d) { return (d.ty === 'el' || d.ty === 'comp') && Object.keys(d.st || {}).some(function (k) { return d.st[k] > 0 && (/^b_(h2|o2)$|^cyl:/.test(k) || (IND_ITEMS[k] && IND_ITEMS[k].cyl)); }); }
        function indBurnFire(x, z) {
            let B = ind.base, near = B.crops.some(function (c) { return Math.hypot(c.x - x, c.z - z) < 2.5; }) || B.chests.some(function (c) { return !c.lead && Math.hypot(c.x - x, c.z - z) < 2.5; }) || B.ground.some(function (g) { return (g.k === 'wood' || g.k === 'wheat') && Math.hypot(g.x - x, g.z - z) < 2.5; });
            if (!near || B.fires.length >= 30) return false;
            B.fires.push({ x: x, z: z, fuel: 60 }); ind.fireDirty = true; return true;
        }
        function indBurnDrop(d, extra) {
            let B = ind.base, loot = {}, add = function (k, n) { if (n > 0) loot[indCool(k)] = (loot[indCool(k)] || 0) + n; };
            if (d.st) Object.keys(d.st).forEach(function (k) { add(k, d.st[k]); });
            if (d.rods) d.rods.forEach(function (r) { add(nkRodKeyOf(r), 1); });
            if (d.cy) add(d.cy, 1);
            if (d.ty === 'fridge' && d.items) Object.keys(d.items).forEach(function (k) { add(k, d.items[k]); });
            Object.keys(extra || {}).forEach(function (k) { add(k, extra[k]); });
            let li = 0; Object.keys(loot).forEach(function (k) { for (let i = 0; i < loot[k]; i++, li++) { let a = li * 2.399, rr = 0.5 + 0.3 * Math.sqrt(li); B.ground.push({ k: k, x: d.x + Math.cos(a) * rr, z: d.z + Math.sin(a) * rr }); } });
            B.devs = B.devs.filter(function (x) { return x !== d; }); B.wires = B.wires.filter(function (w) { return w[0] !== d.id && w[1] !== d.id; });
            if (ind.wirePend === d.id) ind.wirePend = null;
            let fire = indBurnFire(d.x, d.z);
            ind.itemDirty = ind.devDirty = ind.wireDirty = true; indSave();
            return { n: li, fire: fire };
        }
        function indBurnEnd(d) {
            if (!ind || ind.over || !indDev(d.id)) return;
            let x = d.x, z = d.z, nm = IND_DEVS[d.ty].name, r = indBurnDrop(d, { scrap_dev: 1 });
            if (!ind.sleeping) indFlash(nm + '烧坏了' + (r.fire ? '，旁边起火了' : ''));
        }
        function indBurnBank(d) {
            if (!ind || ind.over || !indDev(d.id)) return;
            let n = (d.bats || 0) + (d.grp || []).reduce(function (t, m) { return t + (m.bats || 0); }, 0), r = indBurnDrop(d, { battery_burnt: n });   // 一组一起烧（任务 68）
            if (!ind.sleeping) indFlash('电池组烧坏了，' + n + ' 节电池报废' + (r.fire ? '，旁边起火了' : ''));
        }
        function indElecTick(dt) {
            if (ind.where !== 'base' && !ind.wildMode) return;   // 荒野里设备也通电
            let B = ind.base, booms = [];
            B.devs.forEach(function (d) { d.pwPrev = d.pw; d.pw = false; d.lowNow = false; });
            B.devs.forEach(function (d) { if (d.burn > 0) { d.burn -= dt; if (d.burn <= 0) booms.push({ end: d }); } });   // 任务 69：过压的设备冒烟 3 秒后烧坏
            // 一个用电器可以接好几个电源（并联，任务 16）：电压 = 还有电的电源里最高的；耗电平分给还有电的电池组；有发电机在发电时电池组不扣电
            let seen = {};
            B.wires.forEach(function (w) {
                let d = indDev(w[1]); if (!d || seen[d.id] || d.burn > 0) return; seen[d.id] = 1;
                let D = IND_DEVS[d.ty], live = indDevSrcs(d).filter(function (s) { return indSrcVolt(s) > 0; });
                let ser = srOn(d), V = ser ? srVolt(indDevSrcs(d)) : live.reduce(function (m, s) { return Math.max(m, indSrcVolt(s)); }, 0);   // 任务 152：串联电压相加，有一个没电整条断
                if (ser && !V) live = [];
                if (V > D.rated + 1e-6) { booms.push({ d: d, V: V, live: live }); return; }
                d.v = V;
                if (!ser) live.forEach(function (s) { if (s.ty === 'bank' && indSrcVolt(s) < V - IND_PAR_DV - 1e-6) { s.lowNow = true; s.low = (s.low || 0) + dt; if (!s.lowWarned) { s.lowWarned = true; if (!ind.sleeping) indFlash('两个电池电压不一样，会烧。'); } } });   // 并联电压差超过 1 V：高的往低的灌电，低的 3 秒后烧坏
                if (!live.length || !d.on || V < D.minV) return;
                if (d.ty === 'el' && indElRecipe(d, V) < 0) return;   // 电解槽没活干不耗电
                if (d.ty === 'comp' && !indCompBusy(d)) return;   // 压缩机、压力机也是有活干才耗电
                if (d.ty === 'press' && !indPressBusy(d)) return;
                if (IND_DEV_BUSY[d.ty] && !IND_DEV_BUSY[d.ty](d)) return;
                if (ser) {   // 串联：耗电按电压占比分给每个电源，发电机不扣，电池组扣自己那份
                    live.forEach(function (s) { let u = pwUpstream([s]), bs = u.filter(function (q) { return q.ty === 'bank'; }); if (bs.length === u.length) bs.forEach(function (q) { stkDrain(q, D.draw * stkN(d) * dt * pwAccelMultDev(d) * (indSrcVolt(s) / V) / bs.length); }); });
                    d.pw = true; return;
                }
                let up = pwUpstream(live), banks = up.filter(function (s) { return s.ty === 'bank'; });   // 变压器后面的用电器，耗电算回变压器输入端的电池组
                if (banks.length === up.length) banks.forEach(function (s) { stkDrain(s, D.draw * stkN(d) * dt * pwAccelMultDev(d) / banks.length); });   // 叠了 n 台耗电 ×n；电池组叠成一组按电量分担（任务 68）
                d.pw = true;
            });
            B.devs.forEach(function (d) { if (d.ty === 'bank' && !d.lowNow) { d.low = 0; d.lowWarned = false; } else if (d.ty === 'bank' && d.low >= IND_BURN_T) booms.push({ endBank: d }); });
            booms.forEach(function (b) {
                if (b.end) { indBurnEnd(b.end); return; }
                if (b.endBank) { indBurnBank(b.endBank); return; }
                let d = b.d; if (!(ind && !ind.over && ind.where === 'base' && indDev(d.id))) return;
                // 说清楚是谁炸的：设备名、电压、额定，以及电压最高的电源
                let srcs = b.live.slice().sort(function (p, q) { return indSrcVolt(q) - indSrcVolt(p); }).map(function (s) { return IND_DEVS[s.ty].name + (s.ty === 'bank' ? ' ' + s.bats + ' 节' : '') + ' ' + indSrcVolt(s).toFixed(1) + ' V'; });
                let msg = IND_DEVS[d.ty].name + ' ' + b.V.toFixed(1) + ' V，额定 ' + IND_DEVS[d.ty].rated + ' V，炸了' + (srcs.length ? '，电源：' + srcs.slice(0, 4).join('、') + (srcs.length > 4 ? ' 等' : '') + '' : '');
                if (indGasDev(d)) { indBoom(d.x, d.z, 0, msg); if (ind && !ind.over) indFlash(msg + (ind.lastBoomLoot ? '；里面的 ' + ind.lastBoomLoot + ' 个东西掉在了地上' : '')); }   // 充了气的才炸
                else { d.burn = IND_BURN_T; d.pw = false; indFlash(msg.replace('炸了', '冒烟了，3 秒后烧坏')); ind.devDirty = true; }
            });
            if (!ind || ind.over || ind.where !== 'base') return;
            odWindmill();   // 风转盘带动旁边的粉碎机、水泵
            B.devs.forEach(function (d) { let h = dt * pwAccelMultDev(d) * (d.wf || 1); if (d.ty === 'el') indElTick(d, h); else if (d.ty === 'comp') indCompTick(d, h); else if (d.ty === 'press') indPressTick(d, h); else if (IND_DEV_TICK[d.ty]) IND_DEV_TICK[d.ty](d, h); });
            if (!ind || ind.over || ind.where !== 'base') return;
            if (B.devs.some(function (d) { return d.ty === 'pump' && d.pw; })) {
                let end = (Math.floor(B.clock / IND_DAY) + 1) * IND_DAY;
                B.crops.forEach(function (c) { if (c.wet < end) { c.wet = end; ind.cropDirty = true; } });
            }
            ind.devDirty = true;
        }
        // 爆炸：3 米内基地里的东西（设备、电线、地上的东西、篝火、作物）全没了，仓库箱不动；人在范围里扣 40 血
        // 爆炸伤害按离中心的距离：≤ 1 米 150，范围边上 60，中间线性递减；防爆服 −50%、防爆头盔 −20%（只给硬核）
        const IND_BOOM_NEAR = 150, IND_BOOM_EDGE = 60, IND_BOOM_CLOSE = 1;
        function indBoomDmg(d, R, near, close) { near = near || IND_BOOM_NEAR; close = close || IND_BOOM_CLOSE; if (d > R) return 0; if (d <= close || R <= close) return near; return near - (near - IND_BOOM_EDGE) * (d - close) / (R - close); }
        function indBlastCut() { let c = 0; Object.keys(ind.base.wear).forEach(function (sl) { c += IND_ITEMS[ind.base.wear[sl]].blast || 0; }); return Math.min(0.9, c); }
        function indBoomHurt(x, z, R, why) {
            let d = Math.hypot(ind.p.x - x, ind.p.z - z), dmg = indBoomDmg(d, R) * (1 - indBlastCut());
            if (dmg <= 0 || !indHard()) return false;
            return indHurt(dmg, 'boom', (why || '爆炸') + '，离爆炸点 ' + d.toFixed(1) + ' 米' + (indBlastCut() > 0 ? '，穿了防爆装备' : ''), true);
        }
        function indBoom(x, z, rad, why) {
            let B = ind.base, R = rad || IND_BOOM_R, gone = {};
            ind.lastBoom = { x: x, z: z, R: R };
            // 被炸掉的设备、炉子里的东西先记下来，炸完（范围内的地上东西清掉以后）撒在爆炸点附近（任务 29）
            let loot = {}, add = function (k, n) { if (n > 0) loot[indCool(k)] = (loot[indCool(k)] || 0) + n; };
            B.devs.forEach(function (d) {
                if (Math.hypot(d.x - x, d.z - z) > R) return;
                if (d.st) Object.keys(d.st).forEach(function (k) { add(k, d.st[k]); });
                if (d.ty === 'bank') indBankCells(d).forEach(function (c) { add(c[0], c[1]); });
                if (d.ty === 'bank' && d.grp) d.grp.forEach(function (m) { indBankCells(m).forEach(function (c) { add(c[0], c[1]); }); });   // 叠成一组的：每个电池组各自掉电池（任务 68）
                if (d.rods) d.rods.forEach(function (r) { add(nkRodKeyOf(r), 1); });
                if (d.cy) add(d.cy, 1);
                if (d.ty === 'fridge' && d.items) Object.keys(d.items).forEach(function (k) { add(k, d.items[k]); });
            });
            B.cookers.forEach(function (c) {
                if (Math.hypot(c.x - x, c.z - z) > R) return;
                [c.items, c.out].forEach(function (m) { if (m) Object.keys(m).forEach(function (k) { add(k, m[k]); }); });
                (c.spout || []).forEach(function (e) { add(e.k, 1); });
            });
            rlBoomPipes(x, z, R);   // 炸到的管道没了，不退（任务 57）；要在设备、炉子删掉之前算
            B.devs = B.devs.filter(function (d) { if (Math.hypot(d.x - x, d.z - z) <= R) { gone[d.id] = 1; return false; } return true; });
            B.wires = B.wires.filter(function (w) { return !gone[w[0]] && !gone[w[1]]; });
            let powder = nkPowderNear(x, z, R);   // 地上的火药碰到爆炸也炸
            B.ground = B.ground.filter(function (g) { return Math.hypot(g.x - x, g.z - z) > R; });
            B.fires = B.fires.filter(function (f) { return Math.hypot(f.x - x, f.z - z) > R; });
            B.crops = B.crops.filter(function (c) { return Math.hypot(c.x - x, c.z - z) > R; });
            B.cookers = B.cookers.filter(function (c) { return Math.hypot(c.x - x, c.z - z) > R; }); ind.furnDirty = true;   // 小熔炉、大窑也会被炸掉（连里面的东西）
            B.houses = B.houses.filter(function (h) { let b = indHouseBox(h); return !(x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1); }); ind.furnDirty = true;   // 炸在房子里或贴着墙，房子也塌了
            if (ind.wirePend && gone[ind.wirePend]) ind.wirePend = null;
            let nLoot = 0, li = 0;
            Object.keys(loot).forEach(function (k) {
                for (let i = 0; i < loot[k]; i++, li++) { let a = li * 2.399, rr = Math.min(R, 0.5 + 0.35 * Math.sqrt(li)); B.ground.push({ k: k, x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr }); nLoot++; }
            });
            ind.lastBoomLoot = nLoot;
            ind.itemDirty = ind.cropDirty = ind.fireDirty = ind.devDirty = ind.wireDirty = true;
            indBoomFx(x, z);
            indSave();
            if (Math.hypot(ind.p.x - x, ind.p.z - z) <= R && indHard()) {
                if (indBoomHurt(x, z, R, why)) return;
            }
            if (powder.length) nkChain(powder);
            indFlash('轰！' + (nLoot > 0 ? '设备炸了，里面的 ' + nLoot + ' 个东西掉在了地上' : ''));
        }
        function indBoomFx(x, z) {
            let m = new THREE.Mesh(indGeo(new THREE.SphereGeometry(1, 12, 8)), indMat(new THREE.MeshBasicMaterial({ color: 0xff6d00, transparent: true, opacity: 0.7 })));
            m.position.set(x, 1, z); indAdd(m); ind.booms = ind.booms || []; ind.booms.push({ m: m, t: 0 });
        }
        function indBoomTick(dt) {
            (ind.booms || []).forEach(function (b) { b.t += dt; b.m.scale.setScalar(1 + b.t * 6); b.m.material.opacity = Math.max(0, 0.7 - b.t * 1.4); b.m.visible = b.t < 0.5; });
            if (ind.booms) ind.booms = ind.booms.filter(function (b) { return b.t < 0.5; });
        }
        function indPlaceDev(k) {
            if (ind.wildMode) return wlPlaceDev(k);   // 荒野：设备放在任何平地（19-industry-wild.js）
            if (ind.where !== 'base') { indFlash('设备只能放在基地里'); return false; }
            if (ind.base.devs.length >= IND_DEV_CAP) { indFlash('设备太多了'); return false; }
            if (IND_ITEMS[k].dev === 'anchor') { indFlash('只能放在出门的地图上'); return false; }
            if (!rcPlaceOk(IND_ITEMS[k].dev)) return false;   // 电路上限：40 个芯片、400 个元件
            let f = indFace(), x = ind.p.x + f.x * 1.6, z = ind.p.z + f.z * 1.6;
            x = Math.max(IND_BASE.x0 + 0.8, Math.min(IND_BASE.x1 - 0.8, x)); z = Math.max(IND_BASE.z0 + 0.8, Math.min(IND_BASE.z1 - 0.8, z));
            if (indCooks().some(function (c) { let sp = indSpoutPos(c); return Math.hypot(x - sp.x, z - sp.z) < 1.2; })) { indFlash('这里是出料槽的位置，换个地方'); return false; }
            if (IND_ITEMS[k].dev === 'pad' && typeof rkPadOk === 'function' && !rkPadOk(x, z)) return false;   // 发射台：周围 8 米空地、只能一个（19-industry-launch.js）
            if (IND_ITEMS[k].dev === 'reactor' && !indSpotFree(x, z, 2.2)) { indFlash('反应堆占 3×3 米，这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            { let nd = { id: ++ind.base.dseq, ty: IND_ITEMS[k].dev, x: x, z: z, bats: 0, u: 0, on: true, ft: 20, st: {} }; if (nd.ty === 'fan' && typeof fnPlaced === 'function') fnPlaced(nd, f); if (nd.ty === 'gen') { nd.self = true; nd.fi = {}; nd.fu = 0; nd.lit = false; nd.wt = 0; nd.wm = 'wood'; } ind.base.devs.push(nd); }   // 任务 151：新放的蒸汽发电机自带炉膛
            ind.devDirty = true; indSave(); 
            return true;
        }
        // ── 房子：墙是几块薄长方形（门口留一个缺口，门关着时缺口里再放一块），人、瞄准、放东西都按这几块算 ──
        function indHouseDim(h) { let D = IND_HOUSE[h.ty], sw = h.side >= 2; return { w: sw ? D.d : D.w, d: sw ? D.w : D.d }; }
        function indHouseBox(h) { let m = indHouseDim(h); return { x0: h.x - m.w / 2, x1: h.x + m.w / 2, z0: h.z - m.d / 2, z1: h.z + m.d / 2 }; }
        function indHouseDoor(h) { let b = indHouseBox(h); return h.side === 0 ? { x: h.x, z: b.z1 } : h.side === 1 ? { x: h.x, z: b.z0 } : h.side === 2 ? { x: b.x1, z: h.z } : { x: b.x0, z: h.z }; }
        function indHouseRects(h) {
            let b = indHouseBox(h), T = IND_HOUSE_T / 2, G = IND_HOUSE_DOOR / 2, L = 0.08, R = [];
            [[0, b.z1, 'x'], [1, b.z0, 'x'], [2, b.x1, 'z'], [3, b.x0, 'z']].forEach(function (w) {
                let horiz = w[2] === 'x', c = w[1], a0 = horiz ? b.x0 - T : b.z0 - T, a1 = horiz ? b.x1 + T : b.z1 + T, mid = horiz ? h.x : h.z;
                let mk = function (u0, u1, e, door) { R.push(horiz ? { x0: u0, x1: u1, z0: c - e, z1: c + e, door: !!door } : { x0: c - e, x1: c + e, z0: u0, z1: u1, door: !!door }); };
                if (h.side !== w[0]) { mk(a0, a1, T); return; }
                mk(a0, mid - G, T); mk(mid + G, a1, T);
                if (!h.open) mk(mid - G, mid + G, L, true);
            });
            return R;
        }
        function indHouseAt(x, z) { return ind.base.houses.filter(function (h) { let b = indHouseBox(h); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; })[0] || null; }
        function indRectDist(x, z, rc) { let dx = x - Math.max(rc.x0, Math.min(rc.x1, x)), dz = z - Math.max(rc.z0, Math.min(rc.z1, z)); return Math.hypot(dx, dz); }
        // 线段 (ax,az)→(bx,bz) 碰到长方形的位置（0～1），没碰到 -1
        function indSegRect(ax, az, bx, bz, rc) {
            let t0 = 0, t1 = 1, d = [bx - ax, bz - az], lo = [rc.x0, rc.z0], hi = [rc.x1, rc.z1], a = [ax, az];
            for (let i = 0; i < 2; i++) {
                if (Math.abs(d[i]) < 1e-9) { if (a[i] < lo[i] || a[i] > hi[i]) return -1; continue; }
                let u0 = (lo[i] - a[i]) / d[i], u1 = (hi[i] - a[i]) / d[i];
                if (u0 > u1) { let q = u0; u0 = u1; u1 = q; }
                t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
                if (t0 > t1) return -1;
            }
            return t0;
        }
        function indWallBlocked(ax, az, bx, bz) {
            return ind.base.houses.some(function (h) { return indHouseRects(h).some(function (rc) { return indSegRect(ax, az, bx, bz, rc) >= 0; }); });
        }
        function indHouseCollide(p) {
            let rs = []; ind.base.houses.forEach(function (h) { rs = rs.concat(indHouseRects(h)); });
            for (let pass = 0; pass < 3; pass++) rs.forEach(function (rc) {
                let cx = Math.max(rc.x0, Math.min(rc.x1, p.x)), cz = Math.max(rc.z0, Math.min(rc.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
                if (d >= IND_HOUSE_R) return;
                if (d > 1e-6) { p.x = cx + dx / d * IND_HOUSE_R; p.z = cz + dz / d * IND_HOUSE_R; return; }
                let o = [p.x - rc.x0, rc.x1 - p.x, p.z - rc.z0, rc.z1 - p.z], m = Math.min.apply(null, o), i = o.indexOf(m);
                if (i === 0) p.x = rc.x0 - IND_HOUSE_R; else if (i === 1) p.x = rc.x1 + IND_HOUSE_R; else if (i === 2) p.z = rc.z0 - IND_HOUSE_R; else p.z = rc.z1 + IND_HOUSE_R;
            });
        }
        // 屋里的东西：中心点落在房子里的家具、设备、农田、作物、篝火、地上的东西
        function indHouseHas(h) {
            let b = indHouseBox(h), B = ind.base, S = IND_BASE_ST, n = 0;
            let ins = function (o) { if (o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1) n++; };
            ['stove', 'bed', 'bench', 'pool'].forEach(function (k) { if (!B.off[k]) ins(S[k]); });
            [B.chests, B.cookers, B.devs, B.tiles, B.crops, B.fires, B.ground].forEach(function (L) { L.forEach(ins); });
            return n;
        }
        function indHouseFireIn(h) {
            let b = indHouseBox(h), ins = function (o) { return o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1 && Math.hypot(o.x - ind.p.x, o.z - ind.p.z) < IND_HOUSE_FIRE; };
            return indFires().some(function (f) { return f.fuel > 0 && ins(f); }) || indCooks().some(function (c) { return c.C.fire > 0 && ins(c); });
        }
        function indDoorToggle(h) {
            h.open = !h.open; ind.furnDirty = true; indSave(); indFlash(h.open ? '门开了' : '门关了');
            return true;
        }
        // 放房子：门朝着你，房子放在面前；整块地方要是空的（不压家具、农田、出发门，不贴着人）
        function indHouseFree(h) {
            if (ind.wildMode) return wlHouseFree(h);
            let b = indHouseBox(h), B = ind.base, S = IND_BASE_ST, ok = true, m = 0.5;
            if (b.x0 < IND_BASE.x0 + 0.5 || b.x1 > IND_BASE.x1 - 0.5 || b.z0 < IND_BASE.z0 + 0.5 || b.z1 > IND_BASE.z1 - 0.5) return false;
            let box = { x0: b.x0 - m, x1: b.x1 + m, z0: b.z0 - m, z1: b.z1 + m };
            let hit = function (o, r) { if (indRectDist(o.x, o.z, box) < r) ok = false; };
            [['stove', 1.5], ['bed', 2.0], ['bench', 1.4], ['pool', S.pool.r + 0.3]].forEach(function (q) { if (!B.off[q[0]]) hit(S[q[0]], q[1]); });
            B.chests.forEach(function (c) { hit(c, 1.2); });
            B.cookers.forEach(function (c) { hit(c, IND_COOK[c.ty].r + 0.2); let sp = indSpoutPos({ ty: c.ty, x: c.x, z: c.z }); hit(sp, 0.8); });
            B.devs.forEach(function (d) { hit(d, 0.8); });
            B.tiles.forEach(function (t) { hit(t, 1.0); });
            B.fires.forEach(function (f) { hit(f, 0.8); });
            B.crops.forEach(function (c) { hit(c, 0.5); });
            B.ground.forEach(function (g) { hit(g, 0.5); });
            B.houses.forEach(function (o) { if (o !== h) { let q = indHouseBox(o); if (b.x0 < q.x1 + 1 && b.x1 > q.x0 - 1 && b.z0 < q.z1 + 1 && b.z1 > q.z0 - 1) ok = false; } });
            let F = IND_FIELD; if (b.x0 < F.x1 + 0.5 && b.x1 > F.x0 - 0.5 && b.z0 < F.z1 + 0.5 && b.z1 > F.z0 - 0.5) ok = false;
            if (b.x1 > S.gate.x - 4 && b.x0 < S.gate.x + 4 && b.z0 < IND_BASE.z0 + 5) ok = false;
            [{ x: 0, z: 4 }, { x: 0, z: IND_BASE.z0 + 4 }].forEach(function (q) { hit(q, 1.5); });
            if (indRectDist(ind.p.x, ind.p.z, box) < 0.3) ok = false;
            return ok;
        }
        function indPlaceHouse(k) {
            if (ind.where !== 'base' && !ind.wildMode) { indFlash('只能放在基地里'); return false; }
            let B = ind.base, ty = IND_ITEMS[k].house;
            if (B.houses.length >= indHouseCap()) { indFlash('房子太多了'); return false; }
            let f = indFace(), alongZ = Math.abs(f.z) >= Math.abs(f.x), sx = alongZ ? 0 : (f.x > 0 ? 1 : -1), sz = alongZ ? (f.z > 0 ? 1 : -1) : 0;
            let h = { id: 0, ty: ty, x: 0, z: 0, side: alongZ ? (sz > 0 ? 1 : 0) : (sx > 0 ? 3 : 2), open: false };
            let m = indHouseDim(h), ext = (alongZ ? m.d : m.w) / 2 + 1.2;
            h.x = ind.p.x + sx * ext; h.z = ind.p.z + sz * ext;
            h.x = Math.round(h.x * 2) / 2; h.z = Math.round(h.z * 2) / 2;
            if (!indHouseFree(h)) { indFlash('这里放不下，换个空地'); return false; }
            h.id = ++B.cid; indBagDel(k, 1); B.houses.push(h); if (ind.wildMode) wlPad(h);   // 荒野：房子底下的地整平
            ind.furnDirty = true; indSave(); indFlash('放好了' + IND_HOUSE[ty].name + '：左键开关门');
            return true;
        }
        function indPickHouse(h) {
            let k = 'house_' + h.ty;
            if (indHouseHas(h) > 0) { indFlash('先把里面的东西搬出来'); return false; }
            if (indFits(ind.bag, indBagSlots(), k, 1) < 1) { indFlash('背包满了'); return false; }
            ind.base.houses = ind.base.houses.filter(function (x) { return x !== h; });
            indGive(k, 1); ind.furnDirty = true; indSave(); indFlash('收起了' + IND_HOUSE[h.ty].name);
            return true;
        }
        // 小熔炉、大窑：放在面前，不能压在别的东西上；左键打开
        function indSpotFree(x, z, r, skip) {
            let S = IND_BASE_ST, B = ind.base, ok = true;
            B.houses.forEach(function (h) { indHouseRects(h).forEach(function (rc) { if (indRectDist(x, z, rc) < r + 0.1) ok = false; }); });
            [['stove', 1.5], ['bed', 2.0], ['bench', 1.4], ['pool', S.pool.r + 0.3]].forEach(function (p) { if (!B.off[p[0]] && Math.hypot(x - S[p[0]].x, z - S[p[0]].z) < r + p[1]) ok = false; });
            B.chests.forEach(function (c) { if (c !== skip && Math.hypot(x - c.x, z - c.z) < r + 1.2) ok = false; });
            if (Math.abs(x - S.gate.x) < 4 + r && z < IND_BASE.z0 + 4 + r) ok = false;
            if (indInField(x, z)) ok = false;
            if (pdNear(x, z, r)) ok = false;   // 自己挖的水池上不能放东西
            B.cookers.forEach(function (c) { if (c !== skip && Math.hypot(x - c.x, z - c.z) < r + IND_COOK[c.ty].r + 0.2) ok = false; });
            B.devs.forEach(function (d) { if (Math.hypot(x - d.x, z - d.z) < r + 0.8) ok = false; });
            return ok;
        }
        // ── 搬东西：长按右键 1 秒把仓库箱、灶台、床、工作台、水池、小熔炉、大窑收进背包，右键放在面前（不能压在别的东西上）；出发门不能搬 ──
        function indFurnOf(a) {
            if (!a) return null;
            if (a.kind === 'chest') return { ty: 'chest', o: a.o };
            if (a.kind === 'cook') return { ty: a.o.ty, o: a.o };
            if (a.kind === 'tile') return { ty: 'tile', o: a.o };
            if (a.kind === 'door' || a.kind === 'house') return { ty: 'house', o: a.o };
            if (a.kind === 'bomb') return { ty: 'bomb', o: a.o };
            if (a.kind === 'spout' && a.o.C.spoutTy && a.o.C.spoutTy !== 'auto') return { ty: 'spoutblk', o: a.o.C, cid: a.o.id };   // 装上的砖槽、耐火砖槽、漏斗长按右键收起（里面空的才行）
            if (a.kind === 'funnel') return { ty: 'funnelblk', o: a.o.C, cid: a.o.id };
            if (a.kind === 'bench' && ind.where === 'trip') return { ty: 'tripbench', o: a.o };   // 外面放的工作台（任务 108）
            if (a.kind === 'stove' || a.kind === 'bed' || a.kind === 'bench') return { ty: a.kind, o: null };   // 水池不能搬
            return null;
        }
        function indFurnName(ty, o) { return ty === 'tripbench' ? '工作台' : ty === 'spoutblk' ? '出料槽' : ty === 'funnelblk' ? '进料漏斗' : ty === 'bomb' ? '原子弹' : ty === 'house' ? (o ? IND_HOUSE[o.ty].name : '房子') : ty === 'tile' ? '农田' : ty === 'chest' ? '仓库箱' : ty === 'bed' ? '床' : ty === 'bench' ? '工作台' : ty === 'pool' ? '水池' : IND_COOK[ty].name; }
        function indFurnHot(ty, o) { let S = ty === 'stove' ? ind.base.stove : o; if (S && !Array.isArray(S.spout)) S.spout = []; return !!S && (S.fire > 0 || !!S.cook || S.temp > 60 || S.spout.some(function (e) { return e.t > 0; })); }   // 出料槽里还有烫的也算
        // 收不起来的原因（空串＝能收）：火没关、正在烧配方、还没凉到 60°C 以下（写出现在多少度、大约还要几秒）、出料槽里还有没凉的锭
        function indFurnCoolSecs(ty, S) { let K = IND_COOK[ty], rate = Math.min(K ? K.rate : 10, 10); return Math.max(0, Math.ceil((S.temp - 60) / rate)); }
        function indFurnHotWhy(ty, o) {
            let S = ty === 'stove' ? ind.base.stove : o; if (!S) return '';
            if (!Array.isArray(S.spout)) S.spout = [];
            if (S.fire > 0) return '火没关，面板里点"熄火并降温"';
            if (S.cook) return '正在烧配方';
            if (S.temp > 60) return '现在 ' + Math.round(S.temp) + '°C，要降到 60°C 以下，约 ' + indFurnCoolSecs(ty, S) + ' 秒';
            if (S.spout.some(function (e) { return e.t > 0; })) return '出料槽里还有没凉的锭';
            return '';
        }
        function indPickFromPanel() {
            let c = indCookCur(); if (!c) return;
            indPickFurn(c.id === 'stove' ? { ty: 'stove', o: null } : { ty: c.ty, o: c.C });
        }
        function indPickFurn(f) {
            let B = ind.base, ty = f.ty, key, id;
            if (ty === 'house') return indPickHouse(f.o);
            if (ty === 'bomb') return nkPickBomb(f.o);
            if (ty === 'spoutblk' || ty === 'funnelblk') return ckPickPart(f);
            if (ty === 'tripbench') return wdBenchPick(f.o);   // 任务 108
            if (ty === 'tile') {   // 空农田收回：还 1 份泥土
                if (indCropAt(f.o.x, f.o.z)) { indFlash('上面种着东西'); return false; }
                if (indFits(ind.bag, indBagSlots(), 'dirt', 1) < 1) { indFlash('背包满了'); return false; }
                B.tiles = B.tiles.filter(function (t) { return t !== f.o; }); indGive('dirt', 1); ind.tileDirty = true; indSave(); indFlash('收回了一格农田');
                return true;
            }
            if ((ty === 'stove' || IND_COOK[ty]) && stkN(ty === 'stove' ? B.stove : f.o) > 1) { indFlash('叠在一起的，左键点它选一台收'); return false; }   // 任务 68
            if ((ty === 'stove' || IND_COOK[ty]) && indFurnHotWhy(ty, f.o)) { indFlash('还烫着：' + indFurnHotWhy(ty, f.o)); return false; }
            if (ty === 'chest' || ty === 'stove' || IND_COOK[ty]) {
                id = ++B.cid; key = 'inst:' + id;
                if (indFits(ind.bag, indBagSlots(), key, 1) < 1) { indFlash('背包满了'); return false; }
                if (ty === 'chest') { B.carried[id] = { ty: 'chest', big: f.o.big, lead: !!f.o.lead, cold: !!f.o.cold, iceT: f.o.iceT || 0, age: f.o.age || {}, items: f.o.items }; B.chests = B.chests.filter(function (c) { return c !== f.o; }); }
                else if (ty === 'stove') { B.carried[id] = { ty: 'stove', st: B.stove }; B.stove = ckNewState(); B.off.stove = true; }
                else { let c = f.o, st = {}; ['items', 'out', 'fuel', 'fire', 'temp', 'cook', 'ashT', 'bellows', 'spout', 'spoutTy', 'funnel'].forEach(function (k) { st[k] = c[k]; }); B.carried[id] = { ty: ty, st: st }; B.cookers = B.cookers.filter(function (x) { return x !== c; }); }
            } else {
                key = 'furn_' + ty;
                if (indFits(ind.bag, indBagSlots(), key, 1) < 1) { indFlash('背包满了'); return false; }
                B.off[ty] = true;
            }
            let np = (ty === 'stove' || IND_COOK[ty]) ? rlPickPipes(ty === 'stove' ? 'kstove' : 'k' + f.o.id) : 0;   // 炉子接着的管道退段数（任务 58）
            let big = ty === 'chest' && f.o.big; B.box = (B.chests.filter(function (c) { return c.big; })[0] || { items: {} }).items;
            indGive(key, 1); ind.furnDirty = true; if (ind.panel) indPanelClose();
            indSave(); indFlash('收起了' + indFurnName(ty) + (big ? '，里面的东西一起' : '') + (np > 0 ? '，还回了 ' + np + ' 段管道' : ''));
            return true;
        }
        function indPlaceFurn(k) {
            if (k === 'furn_bench' && ind.where === 'trip') return wdBenchPlace();   // 外面也能放工作台（任务 108，19-industry-world.js）
            if (ind.wildMode) return wlPlaceFurn(k);   // 荒野：箱子、床放在任何平地（19-industry-wild.js）
            if (ind.where !== 'base') { indFlash('只能放在基地里'); return false; }
            let B = ind.base, d = IND_ITEMS[k], ty = d.furn, pay = d.inst ? B.carried[k.slice(5)] : null, r = IND_FURN_R[ty];
            if (ty === 'bench' && !B.off.bench) { indFlash('基地里已经有一个工作台了'); return false; }   // 任务 108：做出来的工作台在基地里只能顶替收起来的那个
            // 任务 167：箱子、炉子、农田不再有个数上限，同一种超过 200 个只提示不阻止
            if (ty === 'chest' ? B.chests.length >= IND_WARN_N : IND_COOK[ty] && ty !== 'stove' ? B.cookers.filter(function (c) { return c.ty === ty; }).length >= IND_WARN_N : false) indFlash('放太多了，会卡');
            let f = indFace(), x = ind.p.x + f.x * (r + 1.2), z = ind.p.z + f.z * (r + 1.2);
            x = Math.max(IND_BASE.x0 + r, Math.min(IND_BASE.x1 - r, x)); z = Math.max(IND_BASE.z0 + r, Math.min(IND_BASE.z1 - r, z));
            if (!indSpotFree(x, z, r)) { indFlash('这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            if (ty === 'chest') B.chests.push({ id: pay ? +k.slice(5) : ++B.cid, x: x, z: z, big: pay ? pay.big : false, lead: pay ? !!pay.lead : !!d.lead, cold: pay ? !!pay.cold : !!d.cold, iceT: pay ? pay.iceT || 0 : 0, age: pay && pay.age ? pay.age : {}, items: pay ? pay.items : {} });
            else if (ty === 'stove') { B.off.stove = false; B.pos.stove = { x: x, z: z }; if (pay) B.stove = pay.st; indApplyPos(B); }
            else if (ty === 'bed' || ty === 'bench' || ty === 'pool') { B.off[ty] = false; B.pos[ty] = { x: x, z: z }; indApplyPos(B); }
            else B.cookers.push(Object.assign({ id: ++B.cseq, ty: ty, x: x, z: z }, pay ? pay.st : ckNewState()));
            if (pay) delete B.carried[k.slice(5)];
            B.box = (B.chests.filter(function (c) { return c.big; })[0] || { items: {} }).items;
            ind.furnDirty = true; indSave(); indFlash('放好了' + indFurnName(ty));
            return true;
        }
        function indPlaceCook(k) {
            if (ind.wildMode) return wlPlaceCook(k);   // 荒野：炉子放在任何平地（19-industry-wild.js）
            if (ind.where !== 'base') { indFlash('只能放在基地里'); return false; }
            let ty = IND_ITEMS[k].cook, D = IND_COOK[ty];
            if (ind.base.cookers.filter(function (c) { return c.ty === ty; }).length >= IND_WARN_N) indFlash('放太多了，会卡');   // 任务 167：炉子不限个数，超过 200 个只提示
            let f = indFace(), x = ind.p.x + f.x * (D.r + 1.2), z = ind.p.z + f.z * (D.r + 1.2);
            x = Math.max(IND_BASE.x0 + D.r, Math.min(IND_BASE.x1 - D.r, x)); z = Math.max(IND_BASE.z0 + D.r, Math.min(IND_BASE.z1 - D.r, z));
            if (!indSpotFree(x, z, D.r)) { indFlash('这里放不下，换个空地'); return false; }
            indBagDel(k, 1);
            ind.base.cookers.push(Object.assign({ id: ++ind.base.cseq, ty: ty, x: x, z: z }, ckNewState()));
            ind.furnDirty = true; indSave(); indFlash('放好了' + D.name + '：左键打开，加燃料调火候');
            return true;
        }
        // 家具（可搬的）一起画：位置变了、被收起来、新放下，都在这里重画
        function indFurnList() {
            let L = [], S = IND_BASE_ST, B = ind.base;
            ['stove', 'bed', 'bench', 'pool'].forEach(function (k) { if (!B.off[k] && !ind.wildMode) L.push({ key: k, ty: k, x: S[k].x, z: S[k].z, C: k === 'stove' ? B.stove : undefined, sig: k === 'stove' ? ckSig(B.stove) : undefined }); });
            B.chests.forEach(function (c) { L.push({ key: 'chest' + c.id, ty: 'chest', big: c.big, lead: c.lead, cold: c.cold, x: c.x, z: c.z }); });
            B.cookers.forEach(function (c) { L.push({ key: 'cook' + c.id, ty: c.ty, x: c.x, z: c.z, C: c, sig: ckSig(c) }); });
            B.houses.forEach(function (h) { L.push({ key: 'house' + h.id, ty: 'house', h: h, x: h.x, z: h.z, sig: h.ty + h.side + (h.open ? 'o' : 'c') }); });
            return L;
        }
        function indFurnBuild(f) {
            let m = [], x = f.x, z = f.z;
            if (f.ty === 'house') return indHouseBuild(f);
            let defs = {
                chest: { name: f.lead ? '铅箱' : f.cold ? '冷藏箱' : '仓库箱', col: f.lead ? 0x667888 : f.cold ? 0x9ed9e5 : f.big ? 0x667160 : 0x9c6a46, size: f.big ? [2.2, 1.2, 1.6] : [1.6, 1.0, 1.2] },
                pool: { name: '水池', size: [2, 0.16, 2], col: 0x81d4fa },
                bed: { name: '床', size: [2.2, 0.55, 3.2], col: 0x687eaa },
                bench: { name: '工作台', size: [2.4, 1.0, 1.4], col: 0xad845e },
                stove: { name: '灶台', size: [2.4, 1.0, 1.6], col: 0xa65848 }
            };
            let D = defs[f.ty] || IND_COOK[f.ty], size = D.size;
            m.push(indModelProp(indFurnitureGeo(f.ty, D.col, f.big || f.lead || f.cold).scale(size[0], size[1], size[2]), x, 0, z));
            m.push(indSign(D.name, x, Math.max(1.55, size[1] + 0.85), z, 2.2, 0.52));
            if (IND_COOK[f.ty] && f.C && ckSpoutOn(f.C)) {   // 炉子外面的出料槽（悠闲自带、硬核装砖槽／铁槽）：冶炼出来的烫锭进这里
                let sp = indSpoutPos({ ty: f.ty, x: x, z: z }), SD = ckSpoutDef(f.C), brick = f.C.spoutTy === 'brick';
                m.push(indBox(1.1, 0.35, 0.8, brick ? 0xbf5b3a : 0x607d8b, sp.x, 0.18, sp.z)); m.push(indBox(1.1, 0.18, 0.1, brick ? 0x8d4b3a : 0x37474f, sp.x, 0.42, sp.z - 0.4)); m.push(indBox(1.1, 0.18, 0.1, brick ? 0x8d4b3a : 0x37474f, sp.x, 0.42, sp.z + 0.4));
                m.push(indSign(SD.name, sp.x, 1.0, sp.z, 1.3, 0.38));
            }
            if (IND_COOK[f.ty] && f.C && f.C.funnel) {   // 进料漏斗（贴着炉子另一边）
                let fp = ckFunnelPos({ ty: f.ty, x: x, z: z }), fb = f.C.funnel.ty === 'brick';
                m.push(indBox(0.9, 0.7, 0.9, fb ? 0xa1887f : 0x90a4ae, fp.x, 0.35, fp.z)); m.push(indBox(1.2, 0.18, 1.2, fb ? 0x8d6e63 : 0x607d8b, fp.x, 0.8, fp.z));
                m.push(indSign(CK_FUNNEL[f.C.funnel.ty].name, fp.x, 1.5, fp.z, 1.6, 0.42));
            }
            return m;
        }
        function indHouseBuild(f) {
            let h = f.h, D = IND_HOUSE[h.ty], b = indHouseBox(h), m = [], fx = { roof: null, walls: [] };
            let box = function (rc, y0, y1, col, wall) {
                let o = indBox(rc.x1 - rc.x0, y1 - y0, rc.z1 - rc.z0, col, (rc.x0 + rc.x1) / 2, (y0 + y1) / 2, (rc.z0 + rc.z1) / 2);
                o.material.transparent = true;
                if (wall) {
                    o.material.map = indWallMap(col === D.wall ? h.ty : 'hut');
                    fx.walls.push(o);
                }
                m.push(o); return o;
            };
            m.push(indBox(b.x1 - b.x0, 0.05, b.z1 - b.z0, 0xd7ccc8, h.x, 0.03, h.z));
            indHouseRects(h).forEach(function (rc) { box(rc, 0, rc.door ? 2.2 : IND_HOUSE_H, rc.door ? 0x4e342e : D.wall, true); });
            let dr = indHouseDoor(h), G = IND_HOUSE_DOOR / 2, T = IND_HOUSE_T / 2, hz = h.side < 2;
            box(hz ? { x0: dr.x - G, x1: dr.x + G, z0: dr.z - T, z1: dr.z + T } : { x0: dr.x - T, x1: dr.x + T, z0: dr.z - G, z1: dr.z + G }, 2.2, IND_HOUSE_H, D.wall, true);   // 门楣
            if (h.open) box(hz ? { x0: dr.x - G, x1: dr.x - G + 0.12, z0: dr.z, z1: dr.z + 1.7 } : { x0: dr.x, x1: dr.x + 1.7, z0: dr.z - G, z1: dr.z - G + 0.12 }, 0, 2.2, 0x4e342e, true);   // 开着的门板
            let w = b.x1 - b.x0 + 0.8, d = b.z1 - b.z0 + 0.8;
            let section = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, Math.min(1.35, w * 0.18))]);
            let roofGeo = indGeo(new THREE.ExtrudeGeometry(section, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2));
            let roofMat = indMat(new THREE.MeshLambertMaterial({ color: D.roof, transparent: true }));
            fx.roof = new THREE.Mesh(roofGeo, roofMat);
            fx.roof.position.set(h.x, IND_HOUSE_H, h.z);
            m.push(indAdd(fx.roof), indSign(D.name, h.x, IND_HOUSE_H + 1.85, h.z, 2.4, 0.6));
            ind.houseFx = ind.houseFx || {}; ind.houseFx[f.key] = fx;
            return m;
        }
        // 人在屋里：屋顶和墙变半透明，镜头看得到里面
        function indHouseFadeTick(dt) {
            if (!ind.houseFx || (ind.where !== 'base' && !ind.wildMode)) return;
            let k = Math.min(1, dt * 8);
            ind.base.houses.forEach(function (h) {
                let fx = ind.houseFx['house' + h.id]; if (!fx || !ind.furnMesh['house' + h.id]) return;
                let inside = indHouseAt(ind.p.x, ind.p.z) === h, tr = inside ? 0.1 : 1, tw = inside ? 0.45 : 1;
                fx.roof.material.opacity += (tr - fx.roof.material.opacity) * k;
                fx.walls.forEach(function (o) { o.material.opacity += (tw - o.material.opacity) * k; });
            });
        }
        function indSyncFurn() {
            if (!ind.furnDirty || (ind.where !== 'base' && !ind.wildMode)) return;
            ind.furnDirty = false; ind.furnMesh = ind.furnMesh || {};
            let want = {};
            indFurnList().forEach(function (f) { want[f.key] = f; });
            Object.keys(ind.furnMesh).forEach(function (key) {
                let w = want[key], e = ind.furnMesh[key];
                if (w && e.x === w.x && e.z === w.z && e.sig === w.sig) return;
                e.m.forEach(indReleaseProp);
                delete ind.furnMesh[key];
                if (ind.badges) { if (ind.badges[key]) ind.badges[key].mesh.visible = false; if (ind.badges['cook' + key]) ind.badges['cook' + key].mesh.visible = false; let sid = key.indexOf('cook') === 0 ? key.slice(4) : key; if (ind.badges['spout' + sid]) ind.badges['spout' + sid].mesh.visible = false; }
            });
            Object.keys(want).forEach(function (key) { if (!ind.furnMesh[key]) { let mm = indFurnBuild(want[key]); if (ind.wildMode) { let dy = indGround(want[key].x, want[key].z); mm.forEach(function (o) { o.position.y += dy; }); } ind.furnMesh[key] = { x: want[key].x, z: want[key].z, sig: want[key].sig, m: mm }; } });
        }
        function indPickDev(d) {
            if (stkN(d) > 1 || (d.grp && d.grp.length)) { indFlash('叠在一起的，左键点它选一台收'); return false; }   // 任务 68
            let k = 'dev_' + d.ty; if (indBagAdd(k, 1) <= 0) { indFlash('背包满了'); return false; }
            let tot = { box: 0, bag: 0, ground: 0 }, put = function (key, n) { let r = indBoxAdd(key, n); tot.box += r.box; tot.bag += r.bag; tot.ground += r.ground; };
            if (d.ty === 'bank') indBankCells(d).forEach(function (c) { put(c[0], c[1]); })   ;   // 电池先还背包，放不下的走仓库箱／地上
            if (d.st) Object.keys(d.st).forEach(function (k) { put(k, d.st[k]); });   // 电解槽里的东西放回仓库箱（放不下进背包，再放不下掉在地上，不会没）
            if (d.rods) d.rods.forEach(function (r) { put(nkRodKeyOf(r), 1); });   // 反应堆里的燃料棒
            if (d.cy) put(d.cy, 1);
            rcPickHook(d, put); odPick(d, put); if (d.ty === 'fridge' && d.items) Object.keys(d.items).forEach(function (k) { put(k, d.items[k]); });   // 电路元件：信号线退回、芯片里的元件退回
            if (d.ty === 'gen' && d.wt > 0) put(indFilledKey('water_raw', d.wm || 'wood'), 1);
            if (d.ty === 'gen' && d.fi) Object.keys(d.fi).forEach(function (k) { put(k, d.fi[k]); });   // 任务 151：没烧完的柴还回来   // 蒸汽发电机水箱里没用完的水还回成一桶
            let N = tot.box + tot.bag + tot.ground;
            ind.base.devs = ind.base.devs.filter(function (x) { return x !== d; });
            let nw = ind.base.wires.length;
            ind.base.wires = ind.base.wires.filter(function (w) { return w[0] !== d.id && w[1] !== d.id; });
            nw -= ind.base.wires.length;
            if (nw > 0) indBoxAdd('wire', nw);
            let np = rlPickPipes(d.id);   // 相连的管道退段数（任务 57）   // 每根线退 1 根铜线（背包 → 仓库箱 → 地上，跟里面的东西一样；同一根线只在收起它的这个设备时退一次，因为收起后线就没了）
            if (ind.wirePend === d.id) ind.wirePend = null;
            ind.devDirty = ind.wireDirty = true; indSave();
            let where = [tot.box ? '放进了仓库箱' + (tot.bag || tot.ground ? ' ' + tot.box + ' 个' : '') : '', tot.bag ? '放进了背包' + (tot.box || tot.ground ? ' ' + tot.bag + ' 个' : '') : '', tot.ground ? '掉在了地上' + (tot.box || tot.bag ? ' ' + tot.ground + ' 个' : '') : ''].filter(Boolean);
            indFlash('收起了' + IND_DEVS[d.ty].name + (nw > 0 ? '，还回了 ' + nw + ' 根铜线' : '') + (np > 0 ? '，还回了 ' + np + ' 段管道' : '') + (N > 0 ? '，里面的 ' + N + ' 个东西' + where.join('、') : ''));
            return true;
        }
        // 电池组装电池：先补电再加节。有用完的（电量 < 节数 × 180）就是替换，节数、电压不变；满电了才加一节（上限 64）；
        // 加一节之前看接着的用电器：电压会超过哪个的额定就不装。一次放 n 个，到上限或会超压就停；返回放了几个
        // 电池组容量：普通电池一节 180 U，镍电池一节 360 U（d.um 记总容量，没有就按 180 × 节数；d.ni 记镍电池几节）
        // 锂电池组（任务 38）：每节 3 V、720 U，上限 128 节，一个电池组只能装一种（锂的或普通／镍的）；电压 = 节数 × 每节电压
        function indBankV(d, extra) { return (d.bats + (extra || 0)) * (d.li ? 3 : IND_BAT_V); }
        function indBankCap(d) { return d.li ? 128 : 64; }
        function indBankMax(d) { return d.um !== undefined ? d.um : d.bats * IND_BAT_U; }
        // 收起时还回哪些电池：先还镍电池（按电量），剩下的电量按普通电池算
        function indBankCells(d) {
            if (d.li) { let b = Math.ceil(d.u / 720 - 1e-9); return b > 0 ? [['battery_li', b]] : []; }
            let u = d.u, out = [], n = Math.min(d.ni || 0, Math.ceil(u / 360 - 1e-9));
            if (n > 0) { out.push(['battery_ni', n]); u = Math.max(0, u - 360 * n); }
            let b = Math.ceil(u / IND_BAT_U - 1e-9); if (b > 0) out.push(['battery', b]);
            return out;
        }
        function indBankOver(d, isLi) {   // 再加一节会超过哪个用电器的额定？返回 { dev, V } 或 null
            let V = (d.bats + 1) * (isLi ? 3 : IND_BAT_V), hit = null;
            ind.base.wires.forEach(function (w) { if (w[0] !== d.id || hit) return; let x = indDev(w[1]); if (x && V > IND_DEVS[x.ty].rated + 1e-6) hit = { dev: x, V: V }; });
            return hit;
        }
        function indBankPut(d, n, key) {
            key = key || 'battery'; let cellU = IND_ITEMS[key].cellU || IND_BAT_U, isLi = key === 'battery_li' || key === 'battery_rc_full';
            if (d.bats > 0 && !!d.li !== isLi) { indFlash('一个电池组只能装一种电池，' + (d.li ? '这个是锂电池组' : '这个装的是普通／镍电池') + ''); return 0; }
            let done = 0, why = '', repl = 0, add = 0;
            while (done < n && ind.bag[key] > 0) {
                if (d.u < indBankMax(d) - 1e-6) { d.u = Math.min(indBankMax(d), d.u + cellU); indBagDel(key, 1); done++; repl++; continue; }
                if (d.bats >= indBankCap(d)) { why = '装满了，' + indBankCap(d) + ' 节'; break; }
                let o = indBankOver(d, isLi);
                if (o) { why = '再装一节就 ' + o.V.toFixed(1) + ' V，会超过' + IND_DEVS[o.dev.ty].name + '的额定 ' + IND_DEVS[o.dev.ty].rated + ' V，装不进去'; break; }
                indBagDel(key, 1); if (isLi) d.li = true; d.um = indBankMax(d) + cellU; d.bats++; d.u += cellU; if (key === 'battery_ni') d.ni = (d.ni || 0) + 1; done++; add++;
            }
            if (done > 0) indSave();
            let st = d.bats + ' 节 ' + indBankV(d).toFixed(1) + ' V　电量 ' + Math.ceil(d.u) + ' / ' + indBankMax(d);
            if (done === 0) indFlash(why || '背包里没有电池');
            else indFlash((repl ? '换了 ' + repl + ' 节用完的' : '') + (repl && add ? '，' : '') + (add ? '加了 ' + add + ' 节' : '') + '，' + st + '，' + (done < n && why ? '。' + why : ''));
            if (ind.panel === 'bank') indPanelBank(d.id);
            return done;
        }
        function indPanelBank(id) {
            let d = indDev(id); if (!d || d.ty !== 'bank') return;
            ind.panelEl = id;
            indPanelShow('bank', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">电池组</div>' +
                '<div style="line-height:1.7;">' + d.bats + ' 节　' + indBankV(d).toFixed(1) + ' V　电量 ' + Math.ceil(d.u) + ' / ' + indBankMax(d) + (d.grp ? '　<b>一组 ' + (d.grp.length + 1) + ' 个，总电量 ' + Math.ceil(stkBankU(d)) + ' / ' + stkBankMax(d) + '</b>，左键看每一个' : '') + '<br>背包里有电池 ' + (ind.bag.battery || 0) + ' 节' + (ind.bag.battery_ni ? '，镍电池 ' + ind.bag.battery_ni + ' 节' : '') + (ind.bag.battery_li ? '，锂电池 ' + ind.bag.battery_li + ' 节' : '') + (d.li ? '　锂电池组，只能装锂电池，最多 128 节' : '') + '</div>' +
                '<div style="margin-top:8px;"><button style="' + IND_BTN + '" onclick="indBankPutBtn(' + id + ',1)">放 1</button><button style="' + IND_BTN + '" onclick="indBankPutBtn(' + id + ',999)">全放</button>' +
                '<input id="ind-bank-n" data-def="' + indBankHave() + '" value="' + indBankHave() + '" type="text" inputmode="numeric" style="width:64px;padding:6px;font-size:15px;margin:3px;" onfocus="this.select()"><button style="' + IND_BTN + 'background:#2e7d32;" onclick="indBankPutBtn(' + id + ',+document.getElementById(\'ind-bank-n\').value)">放 n</button></div>' +
                '<div style="margin-top:6px;font-size:12px;color:#888;">先替换用完的电池，满电了才加节；加节会超过接着的用电器额定就不装</div>' +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
        }
        function indBankHave() { let k = indSel(); return k && /^battery/.test(k) && ind.bag[k] ? ind.bag[k] : (ind.bag.battery || 0); }   // 放 n 的默认数：手上的电池，没拿就是普通电池（任务 93）
        function indBankPutBtn(id, n) { let d = indDev(id); if (!d) return; n = Math.max(0, Math.floor(+n || 0)); if (n > 0) indBankPut(d, n, indSel() === 'battery_ni' || indSel() === 'battery_li' || indSel() === 'battery_rc_full' ? indSel() : ind.bag.battery ? 'battery' : ind.bag.battery_ni ? 'battery_ni' : ind.bag.battery_li ? 'battery_li' : 'battery'); }
        // 左键对着设备：拿铜线就接线；电池组拿电池就装；用电器就开关
        function indDevAct(d) {
            let k = indSel(), D = IND_DEVS[d.ty];
            { let r = odDevAct(d, k); if (r !== undefined) return r; }
            { let r = lvDevAct(d, k); if (r !== undefined) return r; }
            { let r = clDevAct(d); if (r !== undefined) return r; }   // 冰箱（19-industry-cold.js）
            { let r = rcDevAct(d, k); if (r !== undefined) return r; }   // 电路元件（19-industry-circuit.js）
            { let r = rlDevAct(d, k); if (r !== undefined) return r; }   // 管道、水塔（19-industry-real.js）
            if (k === 'wire') {
                if (D.nowire) { indFlash(D.name + '不用接线'); return false; }
                if (!ind.wirePend) { ind.wirePend = d.id; ind.devDirty = true; indFlash('选了' + D.name + '，再点另一个'); return true; }
                if (ind.wirePend === d.id) { if (scShortTry(d)) return true; ind.wirePend = null; ind.devDirty = true; indFlash('自己连自己：接上了，没有效果'); return true; }   // 任务 104：连自己允许（电池组连自己是短路），别的不耗线
                let a = indDev(ind.wirePend); ind.wirePend = null; ind.devDirty = true;
                if (!a) return false;
                let src = D.src ? d : a, dev = D.src ? a : d;
                let xr = pwWireRoles(a, d);   // 变压器两头都能接（19-industry-power.js）
                if (xr) { src = xr.src; dev = xr.dev; }
                else if (!IND_DEVS[src.ty].src || IND_DEVS[dev.ty].src) { indFlash('一头接电源，电池组、发电机，一头接用电器'); return false; }
                let mine = ind.base.wires.filter(function (w) { return w[1] === dev.id; });   // 一个用电器最多接 4 个电源（并联，任务 16）
                if (mine.some(function (w) { return w[0] === src.id; })) { indFlash('已经接了'); return false; }
                if (mine.length >= IND_WIRE_MAX) { indFlash('最多接 ' + IND_WIRE_MAX + ' 个电源'); return false; }
                ind.base.wires.push([src.id, dev.id]); indBagDel('wire', 1);
                ind.wireDirty = true; indSave(); indFlash('接上了：' + IND_DEVS[src.ty].name + ' → ' + IND_DEVS[dev.ty].name);
                return true;
            }
            if (d.ty === 'xfmr') { if (k !== 'wire') return pwXfmrCycle(d); }
            if (d.ty === 'gen') return rlGenAct(d, k);
            if (d.ty === 'bank' && (k === 'battery' || k === 'battery_ni' || k === 'battery_li' || k === 'battery_rc_full')) { return indBankPut(d, 1, k) > 0; }
            if (d.ty === 'el') { indPanelEl(d.id); return true; }
            if (d.ty === 'comp') { indPanelComp(d.id); return true; }
            if (d.ty === 'press') { indPanelPress(d.id); return true; }
            if (IND_DEV_HTML[d.ty]) { indPanelNk(d.id); return true; }
            if (!D.src) { d.on = !d.on; indSave(); indFlash(D.name + (d.on ? '开了' : '关了')); return true; }
            indFlash(D.name + (d.ty === 'bank' ? '：拿电池左键装电池' : '：放在点着的灶台 3 米内，中火以上，就发电'));
            return false;
        }
        function indDevInfo(d) {
            let D = IND_DEVS[d.ty];
            if (IND_DEV_INFO[d.ty]) return IND_DEV_INFO[d.ty](d);
            if (d.ty === 'bank') return D.name + ' ' + d.bats + ' 节 ' + indBankV(d).toFixed(1) + ' V　电量 ' + Math.ceil(stkBankU(d)) + ' / ' + stkBankMax(d) + (d.grp ? '，一组 ' + (d.grp.length + 1) + ' 个' : '');
            if (d.ty === 'gen') return rlGenInfo(d);
            let ss = indDevSrcs(d);
            let wired = ss.length ? '　接着 ' + ss.length + ' 个电源：' + ss.map(function (s) { let v = indSrcVolt(s); return IND_DEVS[s.ty].name + ' ' + (s.ty === 'bank' ? v.toFixed(1) : String(Math.round(v * 10) / 10)) + ' V'; }).join('、') + '，工作电压 ' + (Math.round(indDevVolt(d) * 10) / 10) + ' V' : '　没接电';
            return D.name + (stkN(d) > 1 ? ' ×' + stkN(d) : '') + '，额定 ' + D.rated + ' V，' + wired + srInfo(d) + (d.on ? (d.pw ? '　工作中' : '　没在工作') : '　关着');
        }
        // 画设备（一组画完，有电的亮）和电线（一组线段）
        function indSyncDevs() {
            if (!ind.devMesh || !ind.devDirty) return;
            indModelBegin(ind.devMesh);
            let A = ind.where === 'base' || ind.wildMode ? ind.base.devs : [], n = Math.min(A.length, IND_DEV_CAP), wy = ind.wildMode;
            for (let i = 0; i < n; i++) {
                let d = A[i], D = IND_DEVS[d.ty];
                let c = !D.src && !d.pw && !D.always ? 0xb6b4b1 : 0xffffff;
                if (ind.wirePend === d.id || ind.pipePend === d.id) c = 0xf797f4;
                indModelPut(ind.devMesh, d.ty, c, d.x, wy ? indGround(d.x, d.z) : 0, d.z, 0, D.size[0], D.size[1], D.size[2]);
            }
            indModelEnd(ind.devMesh);
            ind.devDirty = false;
            if (ind.wireDirty && ind.wireLine) {
                let W = ind.where === 'base' || ind.wildMode ? ind.base.wires : [], arr = new Float32Array(Math.max(1, W.length) * 6), k = 0;
                W.forEach(function (w) { let a = indDev(w[0]), b = indDev(w[1]); if (!a || !b) return; arr.set([a.x, 0.15 + (wy ? indGround(a.x, a.z) : 0), a.z, b.x, 0.15 + (wy ? indGround(b.x, b.z) : 0), b.z], k); k += 6; });
                ind.wireLine.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3));
                ind.wireLine.geometry.setDrawRange(0, k / 3);
                rlSyncPipes();
                ind.wireDirty = false;
            }
        }
        function indLampNear() { return ind.where === 'base' && ind.base.devs.some(function (d) { return d.ty === 'lamp' && d.pw && Math.hypot(d.x - ind.p.x, d.z - ind.p.z) < 12; }); }

        // ── 电解槽、气体、元素表 ──
        function indElRecipe(d, V) {
            let pw = rlElPipeWater(d), have = function (k) { return indHave(d.st, k) + (k === 'water_raw' ? pw : 0); };   // 接了水管的电解槽：管道里的水也算（任务 58）
            for (let i = 0; i < IND_EL_RECIPES.length; i++) {
                let r = IND_EL_RECIPES[i];
                if (V < r.minV || (r.hard && !indHard())) continue;
                if (!Object.keys(r.in).every(function (k) { return have(k) >= r.in[k]; })) continue;
                if (r.in.salt && !r.in.water_raw && have('water_raw') > 0) continue;   // 有水的时候不算熔融盐
                if (r.molten && !(indHeatNear(d.x, d.z, IND_GEN_R).temp >= r.molten)) continue;
                return i;
            }
            return -1;
        }
        function indElTick(d, dt) {
            if (!d.pw) return;
            let i = indElRecipe(d, d.v || 0); if (i < 0) { d.et = 0; return; }
            d.et = (d.et || 0) + dt;
            if (d.et < IND_EL_TIME) return;
            d.et = 0;
            let r = IND_EL_RECIPES[i];
            if (r.in.water_raw && rlElPipeWater(d) >= r.in.water_raw) {   // 先用管道里的水：不扣水桶，也不还桶
                let r2 = { in: Object.assign({}, r.in), out: Object.assign({}, r.out) }; d.wb -= r.in.water_raw; r2.out.bucket = (r2.out.bucket || 0) - r.in.water_raw; delete r2.in.water_raw; if (!(r2.out.bucket > 0)) delete r2.out.bucket; r = r2;
            }
            let mats = indConsume(d.st, r, 1);
            let bi = 0;
            Object.keys(r.out).forEach(function (k) {
                if (k === 'bucket') { for (let j = 0; j < r.out[k]; j++) { let key = mats[bi] ? indEmptyKey(mats[bi]) : k; bi++; d.st[key] = (d.st[key] || 0) + 1; } return; }
                d.st[k] = (d.st[k] || 0) + r.out[k];
            });   // 电解槽里不上火：桶原样还回来
            Object.keys(r.out).forEach(function (k) { if (IND_ELEM_OF[k] && !ind.base.elems[IND_ELEM_OF[k]]) { ind.base.elems[IND_ELEM_OF[k]] = 1; indFlash('元素表点亮了：' + indElemName(IND_ELEM_OF[k])); } });
            if (ind.panel === 'el') ind.panelDirty = true;
            indSave();
        }
        function indElPut(id, k) {
            let d = indDev(id); if (!d || !ind.bag[k]) return;
            if (!d.st[k] && Object.keys(d.st).length >= 8) { indFlash('电解槽里放不下了'); return; }
            indBagDel(k, 1); d.st[k] = (d.st[k] || 0) + 1; indSave(); indPanelEl(id);
        }
        function indElTake(id) {
            let d = indDev(id); if (!d) return; let left = 0;
            Object.keys(d.st).forEach(function (k) { let t = indBagAdd(k, d.st[k]); d.st[k] -= t; if (d.st[k] <= 0) delete d.st[k]; else left += d.st[k]; });
            d.et = 0;
            if (left) indFlash('背包满了，还剩 ' + left + ' 个');
            indSave(); indPanelEl(id);
        }
        function indElHtml(d) {
            let V = indDevVolt(d);
            let i = indElRecipe(d, V);
            let st = '电压 <b>' + V.toFixed(1) + ' V</b>，额定 12 V' + (i >= 0 && d.pw ? '　正在' + IND_EL_RECIPES[i].name + ' ' + Math.floor((d.et || 0) / IND_EL_TIME * 100) + '%' : '');
            let has = Object.keys(d.st).map(function (k) { return indName(k) + '×' + d.st[k]; }).join('、') || '空';
            let put = Object.keys(ind.bag).map(function (k) { return indRow(indName(k) + ' × ' + ind.bag[k], indPutOpts('el', d.id, k, '放', '全放', '放')); }).join('') || '<div style="color:#999;padding:6px 0;">身上没东西</div>';
            let how = IND_EL_RECIPES.filter(function (r) { return !r.hard || indHard(); }).map(function (r) { return r.name + '：' + Object.keys(r.in).map(function (k) { return indName(k) + '×' + r.in[k]; }).join(' + ') + '，' + r.minV + ' V 以上' + (r.molten ? '，灶台 ' + r.molten + '°C 以上 3 米内' : ''); }).join('<br>');
            return '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">电解槽</div><div style="line-height:1.7;">' + st + '</div><div style="margin-top:4px;">里面：' + has + '</div>' +
                '<div style="margin-top:6px;color:#888;font-size:13px;line-height:1.6;">' + how + '</div>' +
                '<div style="margin-top:6px;font-weight:bold;">身上的东西</div>' + put +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + 'background:#2e7d32;" onclick="indElTake(' + d.id + ')">全部拿出来</button><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>';
        }
        function indPanelEl(id) { let d = indDev(id); if (!d) return; indPanelShow('el', indElHtml(d)); ind.panelEl = id; }
        // ── 压缩机、压力机 ──
        // 压缩机：左键打开，放一个钢瓶和若干气瓶；通电（≥ 6 V，额定 12 V）有活干时每秒 3 U，每 2 秒把 1 瓶气压进钢瓶（1 瓶 = 1 份），空玻璃瓶留在机器里
        function indCompBusy(d) { let g = d.cy ? indCylParse(d.cy) : null; return !!g && indCylN(g) < IND_CYL_CAP && Object.keys(d.st).some(function (k) { return IND_ITEMS[k] && IND_ITEMS[k].gas && d.st[k] > 0; }); }
        function indCompTick(d, dt) {
            if (!d.pw) { d.ct = 0; return; }
            d.ct = (d.ct || 0) + dt;
            if (d.ct < IND_COMP_TIME) return;
            d.ct = 0;
            let k = Object.keys(d.st).filter(function (x) { return IND_ITEMS[x] && IND_ITEMS[x].gas && d.st[x] > 0; })[0];
            if (!k || !d.cy) return;
            let g = indCylParse(d.cy), gas = IND_ITEMS[k].gas;
            if (!g || indCylN(g) >= IND_CYL_CAP) return;
            g[gas] = (g[gas] || 0) + 1; d.cy = indCylKey(g);
            d.st[k]--; if (d.st[k] <= 0) delete d.st[k];
            d.st.bottle = (d.st.bottle || 0) + 1;
            if (ind.panel === 'comp') ind.panelDirty = true;
            indSave();
        }
        // 压力机：左键打开放碳（木炭、煤、焦炭），旁边 3 米内要有 1200°C 以上的灶台；通电（≥ 18 V，额定 24 V）20 秒出 1 颗钻石，吃掉 5 个碳，有活干时每秒 6 U
        function indCarbonN(d) { let n = 0; IND_CARBON.forEach(function (k) { n += d.st[k] || 0; }); return n; }
        function indPressBusy(d) { return indCarbonN(d) >= 5 && indHeatNear(d.x, d.z, IND_GEN_R).temp >= IND_PRESS_T; }   // 旁边 3 米内有 1200°C 以上的灶台（小熔炉、大窑也算）
        function indPressTick(d, dt) {
            if (!d.pw) { d.pt = 0; return; }
            d.pt = (d.pt || 0) + dt;
            if (d.pt < IND_PRESS_TIME) return;
            d.pt = 0;
            let need = 5;
            IND_CARBON.forEach(function (k) { let t = Math.min(need, d.st[k] || 0); if (t > 0) { d.st[k] -= t; need -= t; if (d.st[k] <= 0) delete d.st[k]; } });
            d.st.diamond = (d.st.diamond || 0) + 1;
            if (!ind.base.elems[IND_ELEM_OF.diamond]) { ind.base.elems[IND_ELEM_OF.diamond] = 1; indFlash('元素表点亮了：' + indElemName(IND_ELEM_OF.diamond)); }
            indFlash('出了一颗钻石'); if (ind.panel === 'press') ind.panelDirty = true;
            indSave();
        }
        // 用电器接着的电源（最多 4 个，任务 16）；工作电压 = 还有电的里面最高的那个
        function indDevSrcs(d) { return ind.base.wires.filter(function (x) { return x[1] === d.id; }).map(function (x) { return indDev(x[0]); }).filter(function (s) { return !!s; }); }
        function indDevVolt(d) { if (srOn(d)) return srVolt(indDevSrcs(d)); return indDevSrcs(d).reduce(function (m, s) { return Math.max(m, indSrcVolt(s)); }, 0); }
        function indDevPut(id, k, n) {
            let d = indDev(id); if (!d || !ind.bag[k]) return;
            if (k && IND_ITEMS[k].cyl && d.ty === 'comp') {
                if (d.cy) { indFlash('里面已经有一个钢瓶了'); return; }
                indBagDel(k, 1); d.cy = k; indSave(); indPanelDev(id); return;
            }
            if (!d.st[k] && Object.keys(d.st).length >= 8) { indFlash('里面放不下了'); return; }
            let t = indBagDel(k, n || 1); d.st[k] = (d.st[k] || 0) + t; indSave(); indPanelDev(id);
        }
        function indDevTake(id) {
            let d = indDev(id); if (!d) return; let left = 0;
            if (d.cy) { if (indBagAdd(d.cy, 1) > 0) d.cy = null; else left++; }
            Object.keys(d.st).forEach(function (k) { let t = indBagAdd(k, d.st[k]); d.st[k] -= t; if (d.st[k] <= 0) delete d.st[k]; else left += d.st[k]; });
            d.ct = 0; d.pt = 0;
            if (left) indFlash('身上放不下了，还剩 ' + left + ' 个');
            indSave(); indPanelDev(id);
        }
        function indPanelDev(id) { let d = indDev(id); if (!d) return; if (d.ty === 'comp') indPanelComp(id); else if (d.ty === 'press') indPanelPress(id); else if (IND_DEV_HTML[d.ty]) indPanelNk(id); }
        function indCompHtml(d) {
            let V = indDevVolt(d), g = d.cy ? indCylParse(d.cy) : null;
            let st = '电压 <b>' + V.toFixed(1) + ' V</b>，额定 12 V' + (d.pw ? '　正在压 ' + Math.floor((d.ct || 0) / IND_COMP_TIME * 100) + '%' : '');
            let has = Object.keys(d.st).map(function (k) { return indName(k) + '×' + d.st[k]; }).join('、') || '空';
            let put = Object.keys(ind.bag).filter(function (k) { return IND_ITEMS[k].gas || IND_ITEMS[k].cyl; }).map(function (k) {
                return indRow(indName(k) + ' × ' + ind.bag[k], indPutOpts('dev', d.id, k, '放', '全放', '放'));
            }).join('') || '<div style="color:#999;padding:6px 0;">身上没有气瓶和钢瓶</div>';
            return '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">压缩机</div><div style="line-height:1.7;">' + st + '</div>' +
                '<div style="margin-top:4px;">钢瓶：' + (g ? indCylName(g) : '没放') + '<br>气瓶：' + has + '</div>' +
                '<div style="margin-top:6px;color:#888;font-size:13px;">每 ' + IND_COMP_TIME + ' 秒把 1 瓶气压进钢瓶，空玻璃瓶留在这里。</div>' +
                '<div style="margin-top:6px;font-weight:bold;">身上的东西</div>' + put +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + 'background:#2e7d32;" onclick="indDevTake(' + d.id + ')">全部拿出来</button><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>';
        }
        function indPressHtml(d) {
            let V = indDevVolt(d), H = indHeatNear(d.x, d.z, IND_GEN_R), near = H.temp > 0;
            let P = Math.round((d.pt || 0) / IND_PRESS_TIME * IND_PRESS_MAXP);
            let st = '电压 <b>' + V.toFixed(1) + ' V</b>，额定 24 V，　旁边灶台 ' + (near ? Math.round(H.temp) + '°C' : '没有，3 米内') + '<br>压力 <b>' + P + '</b> / ' + IND_PRESS_MAXP + ' 个大气压' + (d.pw ? '　' + Math.floor((d.pt || 0) / IND_PRESS_TIME * 100) + '%' : '');
            let has = Object.keys(d.st).map(function (k) { return indName(k) + '×' + d.st[k]; }).join('、') || '空';
            let put = Object.keys(ind.bag).filter(function (k) { return IND_CARBON.indexOf(k) >= 0; }).map(function (k) {
                return indRow(indName(k) + ' × ' + ind.bag[k], indPutOpts('dev', d.id, k, '放', '全放', '放'));
            }).join('') || '<div style="color:#999;padding:6px 0;">身上没有碳，木炭、煤、焦炭</div>';
            return '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">压力机</div><div style="line-height:1.7;">' + st + '</div>' +
                '<div style="margin-top:4px;">里面：' + has + '</div>' +
                '<div style="margin-top:6px;color:#888;font-size:13px;">5 个碳，旁边 3 米内 ' + IND_PRESS_T + '°C 以上的灶台，通电 ' + IND_PRESS_TIME + ' 秒出 1 颗钻石。</div>' +
                '<div style="margin-top:6px;font-weight:bold;">身上的东西</div>' + put +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + 'background:#2e7d32;" onclick="indDevTake(' + d.id + ')">全部拿出来</button><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>';
        }
        function indPanelComp(id) { let d = indDev(id); if (!d) return; indPanelShow('comp', indCompHtml(d)); ind.panelEl = id; }
        function indPanelPress(id) { let d = indDev(id); if (!d) return; indPanelShow('press', indPressHtml(d)); ind.panelEl = id; }
        // 气瓶放下就是放气；瓶子还给你
        function indFireNear(x, z) {
            if (ind.where === 'base' && indCooks().some(function (c) { return c.C.fire > 0 && Math.hypot(x - c.x, z - c.z) <= IND_GAS.fireR + (c.ty === 'kiln' ? 1 : 0); })) return true;
            return indFires().some(function (f) { return f.fuel > 0 && Math.hypot(f.x - x, f.z - z) <= IND_GAS.fireR; });
        }
        function indReleaseGas(k, x, z) {
            let g = IND_ITEMS[k].gas;
            indBagDel(k, 1); indGive('bottle', 1);
            if (g === 'h2') {
                if (indFireNear(x, z)) { if (ind.where === 'base') indBoom(x, z, 0, '氢气遇到火'); else indTripBoom(x, z, '氢气遇到火'); }
                else indFlash('氢气飘走了');
            } else if (g === 'cl2') {
                ind.clouds = ind.clouds || [];
                let m = new THREE.Mesh(indGeo(new THREE.SphereGeometry(IND_GAS.r, 12, 8)), indMat(new THREE.MeshBasicMaterial({ color: 0xc6ff00, transparent: true, opacity: 0.4, depthWrite: false })));
                m.position.set(x, 1, z); indAdd(m);
                ind.clouds.push({ x: x, z: z, t: IND_GAS.cloud, m: m, n: '氯气' });
                indFlash('一团黄绿色的气飘出来了');
            } else if (g === 'co2') indFlash('二氧化碳散了');
            else indFlash(indFireNear(x, z) ? '火一下子旺了' : '氧气散了');
            return true;
        }
        // 钢瓶放气（Q）：液态二氧化碳放出来是干冰（每 10 份一块）；氢气碰火炸、氯气是毒气；钢瓶清空还给你
        function indReleaseCyl(k, x, z) {
            let g = IND_ITEMS[k].cyl; indBagDel(k, 1); indGive('cyl', 1);
            if (indCylLiquid(g)) {
                let m = Math.floor(g.co2 / 10); indGive('dry_ice', m);
                indFlash('放气放出了干冰 ×' + m); return true;
            }
            if (g.h2 && indFireNear(x, z)) { if (ind.where === 'base') indBoom(x, z, 0, '氢气遇到火'); else indTripBoom(x, z, '氢气遇到火'); return true; }
            if (g.cl2) {
                ind.clouds = ind.clouds || [];
                let m = new THREE.Mesh(indGeo(new THREE.SphereGeometry(IND_GAS.r, 12, 8)), indMat(new THREE.MeshBasicMaterial({ color: 0xc6ff00, transparent: true, opacity: 0.4, depthWrite: false })));
                m.position.set(x, 1, z); indAdd(m); ind.clouds.push({ x: x, z: z, t: IND_GAS.cloud, m: m, n: '氯气' });
                indFlash('一团黄绿色的气飘出来了'); return true;
            }
            indFlash('钢瓶里的气放光了'); return true;
        }
        // 干冰放进装水的桶（右键）：冒白雾 30 秒，纯好看
        function indDryIceBucket() {
            let w = Object.keys(ind.bag).filter(function (k) { let c = indContOf(k); return c && (c.base === 'water_raw' || c.base === 'water_boiled' || c.base === 'water_sea'); })[0];
            if (!w) { indFlash('干冰：身上要有一桶水'); return false; }
            indBagDel('dry_ice', 1);
            ind.fogs = ind.fogs || [];
            let f = indFace(), x = ind.p.x + f.x * 1.2, z = ind.p.z + f.z * 1.2, ms = [];
            for (let i = 0; i < 6; i++) {
                let m = new THREE.Mesh(indGeo(new THREE.SphereGeometry(0.28, 8, 6)), indMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })));
                m.position.set(x, 0.3, z); indAdd(m); ms.push(m);
            }
            ind.fogs.push({ x: x, z: z, t: 30, ms: ms, y: ind.where === 'trip' ? indGround(x, z) : 0 });
            indFlash('冒白雾了'); return true;
        }
        function indFogTick(dt) {
            if (!ind.fogs || !ind.fogs.length) return;
            ind.fogs.forEach(function (fg) {
                fg.t -= dt;
                fg.ms.forEach(function (m, i) {
                    let ph = (ind.t * 0.5 + i / 6) % 1;
                    m.position.set(fg.x + Math.sin(ind.t + i * 2) * 0.35, fg.y + 0.3 + ph * 1.4, fg.z + Math.cos(ind.t * 0.8 + i) * 0.35);
                    m.scale.setScalar(0.6 + ph); m.material.opacity = fg.t <= 0 ? 0 : 0.5 * (1 - ph); m.visible = fg.t > 0;
                });
            });
            ind.fogs = ind.fogs.filter(function (fg) { return fg.t > 0; });
        }
        function indTripBoom(x, z, why) {
            indBoomFx(x, z);
            ind.lastBoom = { x: x, z: z, R: IND_BOOM_R };
            if (Math.hypot(ind.p.x - x, ind.p.z - z) <= IND_BOOM_R && indHard()) { if (indBoomHurt(x, z, IND_BOOM_R, why)) return; }
            indFlash('轰！');
        }
        function indCloudTick(dt) {
            ind.inGas = null;
            if (!ind.clouds || !ind.clouds.length) return;
            let hit = null;
            ind.clouds.forEach(function (c) { c.t -= dt * fmCloudMul(c); if (c.t <= 0) { c.m.visible = false; return; } if (Math.hypot(ind.p.x - c.x, ind.p.z - c.z) <= IND_GAS.r) hit = c; });
            ind.clouds = ind.clouds.filter(function (c) { return c.t > 0; });
            if (hit) { ind.inGas = hit.n || '毒气'; if (indHard()) indHurt(IND_GAS.dps * dt, 'gas', '站在' + ind.inGas + '里'); }
        }
        function indPanelElems() {
            if (!ind) return;
            let E = ind.base.elems, L = indElemList(), N = L.length, n = L.filter(function (z) { return E[z]; }).length, cells = '';   // 1～36 号，再加锡、铅、钚（拿得到的）
            L.forEach(function (z) { cells += '<span style="display:inline-block;width:36px;margin:2px;padding:3px 0;text-align:center;border-radius:5px;font-size:12px;' + (E[z] ? 'background:#ffca28;color:#222;font-weight:bold;' : 'background:#eee;color:#bbb;') + '">' + z + '<br>' + indElemName(z) + '</span>'; });
            indPanelShow('elems', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">元素表　' + n + ' / ' + N + '</div><div>' + cells + '</div><div style="margin-top:6px;color:#888;font-size:13px;">拿到一种元素的纯东西就点亮一格，比如铁锭、氢气瓶</div>' +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
        }

        // ── 烫的锭 ──
        // 身上的烫锭 30 秒后凉；硬核没拿钳子每秒扣 15 血；基地地上的烫锭 30 秒后凉；泡水马上凉
        function indHotTick(dt) {
            ind.hotT = ind.hotT || {};
            let hot = false;
            Object.keys(ind.bag).forEach(function (k) {
                let c = IND_ITEMS[k] && IND_ITEMS[k].hot; if (!c) return;   // 不认识的东西（老档里删掉的、测试塞的）跳过，别让整帧报错
                hot = true;
                if (ind.hotT[k] === undefined) ind.hotT[k] = IND_HOT_COOL;
                ind.hotT[k] -= dt * (typeof fnCoolMul === 'function' ? fnCoolMul(ind.p.x, ind.p.z) : 1);
                if (ind.hotT[k] <= 0) { let n = ind.bag[k]; delete ind.bag[k]; delete ind.hotT[k]; indGive(c, n); }
            });
            Object.keys(ind.hotT).forEach(function (k) { if (!ind.bag[k]) delete ind.hotT[k]; });
            if (hot && indHard() && !ind.bag.tongs) indHurt(IND_HOT_DPS * dt, 'burn', indHotDetail());
            if (ind && ind.where === 'base') ind.base.ground.forEach(function (g) {
                let c = IND_ITEMS[g.k] && IND_ITEMS[g.k].hot; if (!c) return;
                g.ht = (g.ht === undefined ? IND_HOT_COOL : g.ht) - dt * (typeof fnCoolMul === 'function' ? fnCoolMul(g.x, g.z) : 1);
                if (g.ht <= 0) { g.k = c; delete g.ht; ind.itemDirty = true; }
            });
        }
        // 一桶生水浇凉背包里烫的东西，最多 8 个，桶用完变空桶；没有烫的不动（作者 11-19）
        function indCoolBag(k) {
            let hot = Object.keys(ind.bag).filter(function (x) { return IND_ITEMS[x] && IND_ITEMS[x].hot && ind.bag[x] > 0; });
            if (!hot.length) return false;
            let left = 8, m = indContOf(k).mat, done = 0;
            hot.forEach(function (x) {
                if (left <= 0) return;
                let n = Math.min(left, ind.bag[x]), c = IND_ITEMS[x].hot;
                indBagDel(x, n); indGive(c, n); left -= n; done += n;
                if (!ind.bag[x] && ind.hotT) delete ind.hotT[x];
            });
            indBagDel(k, 1); indGive(indEmptyKey(m), 1);
            indFlash('滋——浇凉了 ' + done + ' 个烫的东西');
            try { sfxNoise(0.25, 0.05, 3000, 800, 1.2); } catch (e) { }
            return true;
        }
        function indQuench(k) {
            let a = indAim();
            if (!((a && a.kind === 'pool') || indAtWater())) { indFlash(indName(k) + '：放凉要泡水，或者放地上等一会儿'); return false; }
            let c = IND_ITEMS[k].hot, n = ind.bag[k]; delete ind.bag[k]; if (ind.hotT) delete ind.hotT[k]; indGive(c, n);
            indFlash('滋——' + indName(c) + '凉了'); return true;
        }

        // ── 衣服、篝火、工作台 ──
        // 背包格数：24 + 戴着的背包（背部）加的格数（任务 31）。脱下或换小的之前，多出来的格子必须是空的
        function indBagSlots() { let k = ind.base && ind.base.wear && ind.base.wear.back; return IND_BAG_SLOTS + (k && IND_ITEMS[k] && IND_ITEMS[k].slots || 0); }
        function indWear(k) {
            let sl = IND_ITEMS[k].wear, old = ind.base.wear[sl];
            if (sl === 'back') {   // 换背包：新的格数不够装现在的东西就不让换
                let cap = IND_BAG_SLOTS + (IND_ITEMS[k].slots || 0), after = indSlotsOf(ind.bag) - 1 + (old ? 1 : 0);
                if (after > cap) { indFlash('先把多出来的格子清空'); return false; }
            }
            indBagDel(k, 1); ind.base.wear[sl] = k;
            if (old) indGive(old, 1);
            indSave(); indFlash('穿上了' + indName(k) + (IND_ITEMS[k].blast ? '：' + IND_ITEMS[k].use : ''));
            return true;
        }
        function indTakeOff(sl) {
            if (!ind) return;
            let k = ind.base.wear[sl]; if (!k) return;
            if (sl === 'back' && indSlotsOf(ind.bag) + 1 > IND_BAG_SLOTS) { indFlash('先把多出来的格子清空'); return; }
            if (indBagAdd(k, 1) <= 0) { indFlash('背包满了'); return; }
            delete ind.base.wear[sl]; indSave(); indFlash('脱下了' + indName(k));
        }
        function indPlaceFire() {
            let F = indFires(); if (F.length >= 30) { indFlash('火太多了'); return false; }
            if (!fiCampfireOk()) return false;   // 硬核：要火源（起火）
            let f = indFace(), x = ind.p.x + f.x * 1.6, z = ind.p.z + f.z * 1.6;
            if (ind.where === 'base') { x = Math.max(IND_BASE.x0 + 0.5, Math.min(IND_BASE.x1 - 0.5, x)); z = Math.max(IND_BASE.z0 + 0.5, Math.min(IND_BASE.z1 - 0.5, z)); }
            indBagDel('campfire', 1); F.push({ x: x, z: z, fuel: 120 });
            ind.fireDirty = true; indSave(); indFlash('篝火点上了，拿着木头对着它左键加柴');
            return true;
        }
        function indFeedFire(f) {
            let k = ['wood', 'charcoal', 'coal'].filter(function (x) { return ind.bag[x]; })[0];
            if (!k) { indFlash('篝火还能烧 ' + Math.ceil(f.fuel) + ' 秒，拿木头来加柴'); return false; }
            indBagDel(k, 1); f.fuel += IND_ITEMS[k].fuel; ind.fireDirty = true; indSave();
            indFlash('加了 1 个' + indName(k) + '，还能烧 ' + Math.ceil(f.fuel) + ' 秒');
            return true;
        }
        function indCraftShow(r) { return !r.off && (!r.wild || !!ind.wildMode) && !(r.noWild && ind.wildMode) && (!r.hard || indHard()) && !(r.casual && indHard()); }   // off：换成别的做法了，留着下标   // casual：只在悠闲出现的简单配方
        function indHasNeed(n) { return (ind.bag[n] || 0) > 0 || (n === 'hammer' && typeof hmHave === 'function' && hmHave()); }   // 任务 158：锤子类，铁锤石锤都行
        function indCraftCan(r) { return indCraftShow(r) && (!r.need || indHasNeed(r.need)) && Object.keys(r.in).every(function (k) { return (ind.bag[k] || 0) >= r.in[k]; }) && !(r.gh && ind.base.gh) && !(r.glass && (!ind.base.gh || ind.base.glass)) && !(r.pot && ind.base.pot); }
        function indCraft(i) {
            if (!ind) return false;
            let r = IND_CRAFT[i]; if (!r || !indCraftCan(r)) { indFlash('原料不够'); return false; }
            if (ind.ride && !rdKnitOk(r)) { indFlash('骑着没法用，只能做编织的活'); return false; }
            if (r.time && !ind.craftNow) return wdCraftWait(i, r);   // 要花几秒的合成（敲尖石片）：先站着别动
            if (!r.gh && !r.glass && !r.pot) {   // 先把材料扣掉再看放不放得下成品
                let B = Object.assign({}, ind.bag);
                Object.keys(r.in).forEach(function (k) { B[k] -= r.in[k]; if (B[k] <= 0) delete B[k]; });
                if (indFits(B, indBagSlots(), r.out, r.n || 1) < (r.n || 1)) { indFlash('背包满了'); return false; }
                B[r.out] = (B[r.out] || 0) + (r.n || 1);   // 任务 141：还回来的东西（空桶空瓶）也要放得下，不然整个不做
                let okBack = Object.keys(r.back || {}).every(function (k) { if (indFits(B, indBagSlots(), k, r.back[k]) < r.back[k]) return false; B[k] = (B[k] || 0) + r.back[k]; return true; });
                if (!okBack) { indFlash('背包满了'); return false; }
            }
            Object.keys(r.in).forEach(function (k) { indBagDel(k, r.in[k]); });
            if (r.gh) { ind.base.gh = true; if (ind.where === 'base') indBuildGh(); indFlash('暖棚盖好了，棚里的作物不管季节都长'); }
            else if (r.glass) { ind.base.glass = true; if (ind.where === 'base') indBuildGh(); indFlash('玻璃暖棚盖好了，棚子变大了'); }
            else if (r.pot) { ind.base.pot = true; indFlash('黄铜大锅装好了，灶台做吃的一炉最多 ' + IND_BATCH_POT + ' 份'); }
            else { indGive(r.out, r.n || 1); if (r.back) Object.keys(r.back).forEach(function (k) { indGive(k, r.back[k]); }); indFlash('做好了：' + indName(r.out) + (r.n ? '×' + r.n : '')); }   // back：还回来的东西（空桶）
            indSave(); if (ind.panel === 'bench') indPanelBench(); else if (ind.panel === 'bag') indPanelBag();
            return true;
        }
        // 做最多：身上的原料够几次就做几次（背包放不下就停）
        function indCraftMax(i) {
            if (!ind) return;
            let r = IND_CRAFT[i], n = 0;
            if (!r || r.gh || r.glass || r.pot) return;
            if (r.time) { indCraft(i); return; }
            while (n < 500 && indCraftCan(r)) {
                let before = JSON.stringify(ind.bag);
                if (!indCraft(i)) break;
                n++; if (JSON.stringify(ind.bag) === before) break;
            }
            if (n) indFlash('一共做了 ' + n + ' 次'); else indFlash('原料不够');
            if (ind.panel === 'bench') indPanelBench();
        }
        function indPanelBench() {
            if (!ind) return;
            // 任务 103：材料够、能马上做的排前面，带绿勾；两组里各自保持原来的顺序（只改显示顺序，IND_CRAFT 的下标不动）
            let order = IND_CRAFT.map(function (r, i) { return i; }), canOf = IND_CRAFT.map(function (r) { return indCraftShow(r) && indCraftCan(r); });
            order = order.filter(function (i) { return canOf[i]; }).concat(order.filter(function (i) { return !canOf[i]; }));
            let rows = order.map(function (i) {
                let r = IND_CRAFT[i];
                if (!indCraftShow(r)) return '';
                let nm = (canOf[i] ? '<b class="ind-can" style="color:#2e7d32;">✓</b> ' : '') + (r.gh ? r.name + (ind.base.gh ? '，已经盖了' : '') : r.glass ? r.name + (ind.base.glass ? '，已经盖了' : '') : r.pot ? r.name + (ind.base.pot ? '，已经装了' : '') : indName(r.out) + (r.tag ? '，' + r.tag : '') + (IND_ITEMS[r.out].warm ? '，保暖 ' + IND_ITEMS[r.out].warm + '' : ''));
                let need = Object.keys(r.in).map(function (k) { return indName(k) + '×' + r.in[k]; }).join(' + ') + (r.need ? ' + ' + indName(r.need) + '在身上' : '') + (r.out && IND_ITEMS[r.out] ? '　→ ' + indName(r.out) + ' ×' + (r.n || 1) : '');
                if (r.out && ind.bag[r.out] > 0) need += '　现有 ' + ind.bag[r.out];   // 任务 135：背包里现有几个
                let can = indCraftCan(r), once = r.gh || r.glass || r.pot;   // 盖暖棚、装大锅只能一次
                return indRow('<span data-ci="' + i + '" style="' + (can ? '' : 'color:#999;') + '">' + nm + '</span><br><small style="color:#888">' + need + '</small>', '<span style="white-space:nowrap;"><button style="' + IND_BTN + (can ? 'background:#2e7d32;' : 'background:#bbb;') + '" onclick="indCraft(' + i + ')">做</button>' + (once ? '' : '<button style="' + IND_BTN + (can ? 'background:#1b5e20;' : 'background:#bbb;') + '" onclick="indCraftMax(' + i + ')">做最多</button>') + '</span>');
            }).join('');
            indPanelShow('bench', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">工作台</div><div style="color:#888;margin-bottom:4px;">用身上的原料做</div>' + rows +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
        }

        // ── 灶台 ──
        // 温度每秒往火候的温度靠 50°C（关火每秒降 10°C）；燃料按火候烧；原料够了、温度到了就开始做，
        // 做的时候温度超过烧焦线累计 8 秒，出来的就是焦炭
        // 炉子列表：灶台 + 放在基地里的小熔炉、大窑。每个 { id, ty, C 状态, x, z }
        function indCooks() {
            let St = IND_BASE_ST.stove, L = ind.base.off.stove ? [] : [{ id: 'stove', ty: 'stove', C: ind.base.stove, x: St.x, z: St.z }];
            ind.base.cookers.forEach(function (c) { L.push({ id: c.id, ty: c.ty, C: c, x: c.x, z: c.z }); });
            L.forEach(function (c) { if (!Array.isArray(c.C.spout)) c.C.spout = []; });
            return L;
        }
        function indCookById(id) { return indCooks().filter(function (c) { return c.id === id; })[0] || null; }
        function indCookCur() { return indCookById(ind.cookId || 'stove') || indCookById('stove'); }
        // C：炉子的状态。叠了 n 台（任务 68）：一炉的份数 ×n、燃料 ×n，升降温速度不变
        function indCookK(ty, C) {
            let D = IND_COOK[ty], n = stkN(C), b0 = ty === 'stove' || ty === 'stone' ? { food: ind.base.pot ? IND_BATCH_POT : IND_BATCH, smelt: 1, bulk: 1, chem: 1 } : D.batch, b = {};
            Object.keys(b0).forEach(function (k) { b[k] = b0[k] * n; });
            return { rate: D.rate, burn: D.burn * n, only: D.only || null, top: D.top || 0, batch: b, n: n };
        }
        function indFireDef(ty, lv) { let F = IND_FIRE[lv]; return ty === 'furnace' && lv === 3 ? { name: F.name, t: IND_COOK.furnace.top, burn: F.burn } : F; }
        function indCookAllowed(r, K) {
            return !r.off && (!r.hard || indHard()) && (!r.casual || !indHard()) &&
                (!K || ((!K.only || K.only === (r.cls || 'food')) && indBatchCap(K, r) > 0));
        }
        // 找第一个原料够、这个炉子做得了的配方
        // targetT：火候定下的温度。原料一样的配方（2 黏土：烧砖要 900°C、烧陶罐 600°C）按火候挑，大火出砖、中火出陶罐；火候不够哪个都挑不到就先等着第一个
        // 灶里还没拿出来的、不烫的出料（草木灰一类）也算原料：先用放进去的，不够再用出料里的。装了东西的桶不算
        function ckPool(S) {
            let p = Object.assign({}, S.items);
            Object.keys(S.out || {}).forEach(function (k) { if (S.out[k] > 0 && !ckHotOf(k) && !indContOf(k)) p[k] = (p[k] || 0) + S.out[k]; });
            return p;
        }
        // 开烧前把不够的那部分从出料挪进原料栏，再照常扣
        function ckPullOut(S, r, n) {
            Object.keys(r.in).forEach(function (k) {
                if (IND_CONT_BASES.indexOf(k) >= 0) return;
                let short = r.in[k] * n - (S.items[k] || 0), t = Math.min(short, S.out[k] || 0);
                if (short > 0 && t > 0) { S.out[k] -= t; if (S.out[k] <= 0) delete S.out[k]; S.items[k] = (S.items[k] || 0) + t; }
            });
        }
        function indCookFind(items, K, targetT, must) {
            let first = -1;
            for (let j = 0; j < IND_RECIPES.length * 2; j++) {   // 先看带 pri 的配方（第 6 阶段的化学配方，原料里有水也不被"烧水"抢走），再看别的
                let i = j % IND_RECIPES.length, r = IND_RECIPES[i];
                if (!!r.pri !== (j < IND_RECIPES.length)) continue;
                if (!indCookAllowed(r, K)) continue;
                if (!Object.keys(r.in).every(function (k) { return indHave(items, k) >= r.in[k]; })) continue;
                if (must && !Object.keys(r.in).some(function (k) { return indHave(must, k) > 0; })) continue;   // 光靠出料里的东西不开烧（免得产物又被当原料，转圈）
                if (targetT === undefined || targetT >= r.minT) return i;
                if (first < 0) first = i;
            }
            return first;
        }
        function indStoveFind(items) { return indCookFind(items, indCookK('stove', ind.base.stove)); }
        // 灶台一炉多份：做吃的（和烧水、煮盐）原料够几份就同时做几份，最多 4 份（装了黄铜大锅 8 份），时间和 1 份一样，燃料不多烧；
        // 冶炼、木炭、玻璃、砖还是一次 1 份。烧焦就整炉焦（每份出 1 焦炭，桶照样还）
        function indBatchCap(K, r) { return (K.batch[r.cls || 'food']) || 0; }
        function indBatchN(r, items, K) {
            let n = indBatchCap(K, r);
            Object.keys(r.in).forEach(function (k) { n = Math.min(n, Math.floor(indHave(items, k) / r.in[k])); });
            let hotPer = 0; Object.keys(r.out).forEach(function (k) { if (IND_ITEMS_RAW[k] && IND_ITEMS_RAW[k].hot) hotPer += r.out[k]; });
            if (hotPer) n = Math.min(n, Math.floor(IND_SPOUT_CAP * 50 / hotPer));   // 一炉烫锭要放得进出料槽（100 格够放好几千块，实际放不放得下在 indCookOut 里按格查）
            return Math.max(0, n);
        }
        // 做之前就写清楚出多少（连还回的空瓶、空桶）：任务 36
        function indOutAll(r, n) { return Object.keys(r.out).map(function (k) { return indName(k, true) + ' ×' + r.out[k] * n; }).join('、'); }
        function indOutTxt(r, n) { return Object.keys(r.out).filter(function (k) { return k !== 'bucket'; }).map(function (k) { return indName(k, true) + (r.out[k] * n > 1 ? ' ×' + r.out[k] * n : ''); }).join('、'); }
        // 头顶飘的字（进度这类）：同一个 key 只画一张，字变了才重画
        function indBadge(key, x, y, z, text) {
            ind.badges = ind.badges || {};
            let b = ind.badges[key];
            if (!text) { if (b && b.mesh.visible) b.mesh.visible = false; return; }
            if (!b) {
                let cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
                let tex = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(indMat(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })));
                sp.scale.set(5, 0.94, 1); indAdd(sp); b = ind.badges[key] = { mesh: sp, cv: cv, tex: tex, text: null };
            }
            b.mesh.position.set(x, y, z); b.mesh.visible = true;
            if (b.text === text) return;
            b.text = text;
            let g = b.cv.getContext('2d'); g.clearRect(0, 0, 512, 96); g.font = 'bold 54px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#111'; g.strokeText(text, 256, 50); g.fillStyle = '#fff'; g.fillText(text, 256, 50);
            b.tex.needsUpdate = true;
        }
        function indStoveTick(dt) {
            indCooks().forEach(function (c) { if (ind && !ind.over) indCookTick(c, dt * pwAccelMult(c.x, c.z)); });   // 时间加速器 6 米内 ×3（19-industry-power.js）
        }
        // 电炉（电器）放在炉子 3 米内：这个炉子的温度顶到 1800°C
        function indElecBoost(x, z) { return ind.where === 'base' && ind.base.devs.some(function (d) { return d.ty === 'furnace' && d.pw && Math.hypot(d.x - x, d.z - z) <= IND_GEN_R; }); }
        // 炉子里做好的某样东西有几个（烫锭在出料槽里，别的在"做好的"里）
        function indOutCount(C, k) { return (C.out[k] || 0) + (C.spout || []).filter(function (e) { return e.k === k; }).length; }
        function indSpoutTick(c, dt) { c.C.spout.forEach(function (e) { if (e.t > 0) e.t = Math.max(0, e.t - dt); }); }
        function indSpoutPos(c) { return { x: c.x + IND_COOK[c.ty].r + 0.9, z: c.z }; }
        function indSpoutTxt(c) {
            let by = {}, order = [];
            c.C.spout.forEach(function (e) { let k = e.p ? e.k : IND_ITEMS_RAW[e.k].hot; if (!by[k]) { by[k] = { n: 0, t: 0, p: !!e.p }; order.push(k); } by[k].n++; by[k].t = Math.max(by[k].t, e.t); });
            return order.map(function (k) { let b = by[k]; return indName(k) + ' ×' + b.n + (b.p ? '' : '　' + (b.t > 0 ? '烫，还要 ' + Math.ceil(b.t) + ' 秒' : '已凉')); }).join('　');
        }
        // 炉温比配方要的最低温度高，做得更快：1 + 高出来的度数 / 200，最多 ×3。烧焦的算法不变（作者 11-19）
        let IND_HEAT_FAST = !/[?&]notut\b/.test(location.search);   // 冒烟网址带 notut=1 时默认关，旧检查的秒数照旧；检查炉温加速时手动打开
        function indHeatMul(T, r) { let cm = IND_PACE.on && r.cls === 'chem' ? IND_PACE.chem : 1, m = (IND_PACE.on ? IND_PACE.cook : 1) * cm; if (!IND_HEAT_FAST) return m; return Math.min((IND_PACE.on ? IND_PACE.cap : 3) * cm, m * Math.min(3, 1 + Math.max(0, T - (r.minT || 0)) / 200)); }   // 第 3 批：化工段（氯、钠、钛、石油这些手点最多的）再快一半
        function indCookTick(c, dt) {
            indSpoutTick(c, dt * (typeof fnCoolMul === 'function' ? fnCoolMul(indSpoutPos(c).x, indSpoutPos(c).z) : 1)); ckTick(c, dt); rlCookWaterTick(c);   // 接了水管：空桶自动装生水（任务 58）
            let S = c.C, K = indCookK(c.ty, c.C), F = fmFireEff(c, dt);   // 鼓风要有人拉风箱（任务 44），扇子扇到 1400
            if (S.fire > 0) {
                let burn = F.burn * K.burn * dt * (c.ty === 'kiln' && S.cook && IND_RECIPES[S.cook.i] && (IND_RECIPES[S.cook.i].cls === 'smelt' || IND_RECIPES[S.cook.i].cls === 'chem') ? (S.cook.n || 1) : 1);   // 任务 164：大窑一炉冶炼、化工多份，燃料按份数扣
                S.fuel -= burn;
                S.ashT = (S.ashT || 0) + burn;   // 烧掉 2 根木头的燃料攒出 1 份草木灰
                if (S.ashT >= IND_ASH_PER * 60) { S.ashT -= IND_ASH_PER * 60; S.out.ash = (S.out.ash || 0) + 1; }
                if (S.fuel <= 0) { S.fuel = 0; S.fire = 0; if (ind.panel === 'stove') ind.panelDirty = true; }
            }
            let target = Math.max(F.t, indElecBoost(c.x, c.z) ? IND_FURNACE_T : 20) + (typeof fnTargetAdd === 'function' ? fnTargetAdd(c, dt) : 0);   // 电风扇慢慢吹旺炉子
            if (S.temp < target) S.temp = Math.min(target, S.temp + K.rate * dt); else S.temp = Math.max(target, S.temp - (S.fire > 0 ? (S.bellows && S.pumpT !== undefined ? FM_PUMP.decay : K.rate) : Math.min(K.rate, 10)) * dt);   // 风箱拉上去的温度慢慢掉回火候（任务 114）
            if (S.pumpT !== undefined && S.temp <= target) delete S.pumpT;
            if (S.flare > 0) S.flare = Math.max(0, S.flare - dt);
            if (ind.where === 'base') {   // 钢瓶放在炉子上就是炉子的温度：压力超过 100 个大气压，或者氢气氧气混装超过 500°C，就炸
                let boomR = 0;
                Object.keys(S.items).forEach(function (k) {
                    let g = IND_ITEMS[k] && IND_ITEMS[k].cyl; if (!g || !indCylN(g)) return;
                    let P = indCylP(g, S.temp);
                    if (P > IND_CYL_MAX_P || (g.h2 && g.o2 && S.temp > 500)) { boomR = Math.max(boomR, 1 + P / 50); delete S.items[k]; S.cook = null; }
                });
                if (boomR) { if (ind.panel === 'stove') ind.panelDirty = true; indBoom(c.x, c.z, boomR, '钢瓶炸了'); return; }
            }
            if (typeof stkLaneOn === 'function' && stkLaneOn(c)) { stkLaneTick(c, dt, Math.max(F.t, indElecBoost(c.x, c.z) ? IND_FURNACE_T : 20)); indCookBadge(c); return; }   // 堆叠石炉平均烧、自定义（任务 99，19-industry-stack.js）
            if (!S.cook) {
                let pool = ckPool(S), i = indCookFind(pool, K, Math.max(F.t, indElecBoost(c.x, c.z) ? IND_FURNACE_T : 20), S.items);
                if (i >= 0 && S.temp >= IND_RECIPES[i].minT) S.cook = { i: i, t: 0, burn: 0, n: indBatchN(IND_RECIPES[i], pool, K) };
                else if (i >= 0 && IND_RECIPES[i].minT >= 1500 && S.fire > 0 && !ind.sleeping && !(S.hintT > ind.t)) { S.hintT = ind.t + 20; indFlash('温度不够，要鼓风或者用电炉'); }   // 钢、铁这类 1500°C 以上的：第一次缺条件给一句短提示（任务 62）
                indCookBadge(c);
                return;
            }
            let r = IND_RECIPES[S.cook.i], n = S.cook.n || 1;
            { let pool = ckPool(S); if (Object.keys(r.in).some(function (k) { return indHave(pool, k) < r.in[k] * n; })) { S.cook = null; if (rlNeedReducer(S) && !ind.sleeping) indFlash('炼矿要加木炭、煤或焦炭'); indCookBadge(c); return; } }   // 原料被拿走了（老档里只放了矿的：停下提示，东西不丢）
            if (S.temp >= r.minT) S.cook.t += dt * indHeatMul(S.temp, r);
            if (r.burnT && S.temp > r.burnT) S.cook.burn += dt;
            if (S.cook.t >= r.time || S.cook.burn >= IND_BURN_S) {
                let burnt = S.cook.burn >= IND_BURN_S;
                if (!indCookOut(c, r, n, burnt)) { S.cook.full = true; if (ind.panel === 'stove') ind.panelDirty = true; indCookBadge(c); return; }   // 出料槽满了，先停着不出料
                S.cook = null;
            }
            indCookBadge(c);
        }
        // 一批做好：出料（烫锭进出料槽、别的进"做好的"）。出料槽放不下返回 false（先停着）。堆叠石炉的分开烧（任务 99）也用它
        function indCookOut(c, r, n, burnt) {
            let S = c.C;
            let hotN = 0, hotX = {}; if (!burnt) Object.keys(r.out).forEach(function (k) { if (IND_ITEMS_RAW[k] && IND_ITEMS_RAW[k].hot && ckSpoutTakes(S, k)) { hotN += r.out[k] * n; hotX[indCool(k)] = (hotX[indCool(k)] || 0) + r.out[k] * n; } });   // 只算进得了出料槽的（没装槽、槽耐温不够的留在炉膛）
            if (hotN && ckSpoutSlots(S, hotX) > IND_SPOUT_CAP) return false;   // 槽按格算放不下，先停着，炉子写出料槽满了，腾出位置再继续
            if (S.cook) S.cook.full = false;
            ckPullOut(S, r, n);
            let mats = indConsume(S.items, r, n), res = indCookResult(r, n, mats, burnt), out = res.out;   // 桶按用的材质还回去，陶罐有 1/10 碎掉
            Object.keys(out).forEach(function (k) {
                if (IND_ITEMS_RAW[k] && IND_ITEMS_RAW[k].hot) { for (let i = 0; i < out[k]; i++) { if (ckSpoutTakes(S, k)) S.spout.push({ k: k, t: ckSpoutDef(S).cool }); else S.out[k] = (S.out[k] || 0) + 1; } }   // 烫锭进出料槽；没槽或槽耐温不够就留在炉膛里
                else {   // 任务 139：别的成品也进出料槽（熔池里的熔融金属不走这里）；槽满了、槽被模具占着、没装槽的留在炉膛
                    for (let i = 0; i < out[k]; i++) { if (IND_SPOUT_PLAIN && ckSpoutTakes(S, k) && ckSpoutRoom(S, k)) S.spout.push({ k: k, t: 0, p: 1 }); else S.out[k] = (S.out[k] || 0) + 1; }
                }
            });
            if (res.broke && !ind.sleeping) indFlash('陶罐碎了' + (res.broke > 1 ? '' + res.broke + ' 个' : ''));
            if (ind.panel === 'stove') ind.panelDirty = true;
            if (ind.sleeping) ind.doneCount = (ind.doneCount || 0) + 1;
            if (!ind.sleeping) indFlash(burnt ? '烧焦了！' + (n > 1 ? '整炉 ' + n + ' 份都焦了' : '') : '做好了：' + indOutTxt(r, n));
            return true;
        }
        function indCookBadge(c) {
            if (ind.where !== 'base' || ind.catching) return;
            let S = c.C, txt = '';
            if (S.cook) { let r = IND_RECIPES[S.cook.i]; txt = indOutTxt(r, S.cook.n || 1) + '　' + Math.min(99, Math.floor(S.cook.t / r.time * 100)) + '%'; }
            else if (S.lanes && S.lanes.length && stkLaneOn(c)) txt = S.lanes.map(function (l) { return indOutTxt(IND_RECIPES[l.i], l.n) + ' ' + Math.min(99, Math.floor(l.t / IND_RECIPES[l.i].time * 100)) + '%'; }).join('　');   // 任务 99
            else if (indHard() && rlNeedReducer(S)) txt = '要加木炭／煤／焦炭';
            indBadge('cook' + c.id, c.x, c.ty === 'kiln' ? 3.6 : 3.1, c.z, txt);
            let sp = indSpoutPos(c), t2 = S.spout.length ? indSpoutTxt(c) : (S.cook && S.cook.full ? '出料槽满了' : '');
            indBadge('spout' + c.id, sp.x, 1.5, sp.z, t2);
        }
        // 设备、燃料棒、电池不是原料，炉子面板里没有「放」按钮，也放不进去（手摇发电机别放进大窑，任务 61）
        function indNotForStove(k) { let d = IND_ITEMS[k]; return !d || (!!d.dev || !!d.cellU || k === 'battery' || k === 'rod_spent' || k === 'rod_dep' || k === 'rod_irr' || /^rod:/.test(k) || (typeof nkRod === 'function' && !!nkRod(k))); }
        // 水装在木桶里不能上火：告诉玩家换什么装、从哪来
        function indWoodHint() { return '木桶不能上火，换陶罐、铁桶或黄铜桶装。陶罐用黏土烧，铁桶、黄铜桶在工作台做'; }
        function indStovePut(k, n) {
            if (!ind || !ind.bag[k]) return;
            if (typeof ctIsMold === 'function' && ctIsMold(k)) { ctMoldPut(k); return; }   // 模具跟别的材料一样放，自动装到出料槽位置（19-industry-cast.js）
            if (k === 'gunpowder') { nkPowderInCooker(indCookCur()); return; }   // 火药放进炉子就炸
            if (indNotForStove(k)) { indFlash('这个不能放进炉子'); return; }
            let S = indCookCur().C, kc = indContOf(k);
            if (indHard() && kc && kc.base === 'oil') { indFlash('油桶得用进料漏斗：工作台做一个装在炉子旁，拿桶对着漏斗右键倒'); return; }   // 硬核：油桶不能直接放进炉子
            if (kc && kc.mat === 'wood') { indFlash(indWoodHint()); return; }
            if (indHard() && kc && kc.empty) { indFlash('空桶不用放进炉子'); return; }   // 装水、牛奶、汤的桶做菜还要放，不拦   // 硬核：油桶和空桶不能直接放进炉子（装水、牛奶、汤的桶做菜还要放，不拦）
            if (!S.items[k] && Object.keys(S.items).length >= IND_STOVE_CAP) { indFlash('放不下了'); return; }
            let t = indBagDel(k, n || 1); S.items[k] = (S.items[k] || 0) + t;
            indSave(); indPanelStove();
        }
        // 放满一炉：按配方把原料放够最多份数（炉子里已经有的算数；炉子是空的就挑背包里原料齐的第一个配方）
        function indBagFire(k) {   // 背包里能上火的 k（装在桶里的要不是木桶）
            if (IND_CONT_BASES.indexOf(k) < 0) return ind.bag[k] || 0;
            let n = 0; Object.keys(IND_MATS).forEach(function (m) { if (IND_MATS[m].fire) n += ind.bag[indFilledKey(k, m)] || 0; }); return n;
        }
        function indStoveFill() {
            if (!ind) return;
            let c = indCookCur();
            if (!c) return;
            let S = c.C, K = indCookK(c.ty, S), pool = ckPool(S);
            let ri = S.cook ? S.cook.i : indCookFind(pool, K, undefined, S.items);
            if (ri < 0 || (!S.cook && Object.keys(S.items).length === 0)) {
                ri = -1;
                for (let i = 0; i < IND_RECIPES.length && ri < 0; i++) {
                    let r = IND_RECIPES[i];
                    if (!indCookAllowed(r, K)) continue;
                    if (Object.keys(r.in).every(function (k) { return indBagFire(k) + indHave(pool, k) >= r.in[k]; })) ri = i;
                }
            }
            if (ri < 0) {
                let woodOnly = IND_RECIPES.some(function (r) { return indCookAllowed(r, K) && Object.keys(r.in).every(function (k) { return IND_CONT_BASES.indexOf(k) >= 0 ? indHave(ind.bag, k) + indHave(pool, k) >= r.in[k] : indBagFire(k) + indHave(pool, k) >= r.in[k]; }); });
                indFlash(woodOnly ? indWoodHint() : '背包里的原料凑不出配方'); return;
            }
            let r = IND_RECIPES[ri], N = indBatchCap(K, r), hotPer = 0;
            Object.keys(r.out).forEach(function (k) { if (IND_ITEMS_RAW[k] && IND_ITEMS_RAW[k].hot) hotPer += r.out[k]; });
            if (hotPer) N = Math.min(N, Math.floor(IND_SPOUT_CAP * 50 / hotPer));
            Object.keys(r.in).forEach(function (k) { N = Math.min(N, Math.floor((indBagFire(k) + indHave(pool, k)) / r.in[k])); });
            if (N <= 0) { indFlash('原料不够一份'); return; }
            Object.keys(r.in).forEach(function (k) {
                let need = r.in[k] * N - indHave(pool, k);
                if (need <= 0) return;
                let keys = IND_CONT_BASES.indexOf(k) < 0 ? [k] : IND_TAKE_ORDER.filter(function (m) { return IND_MATS[m].fire; }).map(function (m) { return indFilledKey(k, m); });
                keys.forEach(function (key) { let t = Math.min(need, ind.bag[key] || 0); if (t > 0) { indStovePut(key, t); need -= t; } });
            });
            indFlash('放了 ' + N + ' 份的原料：' + indOutTxt(r, N));
            indPanelStove();
        }
        function indStoveFuel(k) {
            if (!ind || !ind.bag[k] || !IND_ITEMS[k].fuel) return;
            let cc = indContOf(k);
            if (cc && cc.base === 'oil') {   // 桶装的油：硬核得用进料漏斗；悠闲直接倒，空桶还你
                if (indHard()) { indFlash('油桶得用进料漏斗：工作台做一个装在炉子旁，拿桶对着漏斗右键倒'); return; }
                indBagDel(k, 1); indGive(indEmptyKey(cc.mat), 1); indCookCur().C.fuel += IND_ITEMS[k].fuel;
                indSave(); indPanelStove(); return;
            }
            indBagDel(k, 1); indCookCur().C.fuel += IND_ITEMS[k].fuel; if (IND_ITEMS[k].back) indGive(IND_ITEMS[k].back, 1);   // 天然气烧完钢瓶还你
            indSave(); indPanelStove();
        }
        function indStoveFire(lv) {
            if (!ind) return;
            let S = indCookCur().C;
            if (lv > 0 && S.fuel <= 0) { indFlash('先加燃料，木头、木炭、煤'); return; }
            if (fiStoveBlocked(S, lv)) { indFlash('先点火'); return; }   // 硬核起火
            if (lv === 4 && !S.bellows && !fmHasBlower(indCookCur())) return;
            S.fire = lv; indSave(); indPanelStove();
        }
        function indStoveTakeAll() {
            if (!ind) return;
            let S = indCookCur().C, left = 0, hotLeft = 0;
            [S.out, S.items].forEach(function (st) { Object.keys(st).forEach(function (k) {
                if (st === S.out && ckHotOf(k) && !ind.bag.tongs) { hotLeft += st[k]; return; }   // 炉膛里烫着的锭只能用钳子取，等炉火灭了凉下来就能直接取
                let t = indBagAdd(k, st[k]); st[k] -= t; if (st[k] <= 0) delete st[k]; else left += st[k];
            }); });
            if (S.mold && typeof ctMoldOut === 'function') ctMoldOut();   // 全部拿出来也包括槽里的模具
            S.cook = null;
            if (hotLeft) indFlash('炉膛里的锭还烫着：拿钳子取，或者等炉火灭了凉下来');
            if (left) indFlash('背包满了，还剩 ' + left + ' 个在' + IND_COOK[indCookCur().ty].name + '上');
            indSave(); indPanelStove();
        }

        // ── 面板：仓库箱、灶台 ──
        const IND_BTN = 'margin:3px;padding:7px 12px;border:none;border-radius:6px;background:#455a64;color:#fff;font-size:14px;cursor:pointer;';
        const IND_PANEL_CSS = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;background:#fff;border-radius:10px;padding:14px;width:min(92vw,440px);max-height:76vh;overflow:auto;font-family:"Microsoft YaHei",sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.3);';
        function indPanelClose() { let p = document.getElementById('ind-panel'); let had = !!p; if (p && p.parentNode) p.parentNode.removeChild(p); if (ind && had && typeof indRelockSoon === 'function') indRelockSoon(); if (ind) { ind.panel = null; ind.cookId = null; ind.boxId = null; ind.panelKey = null; ind.boxSel = null; ind.boxMulti = { bag: [], box: [] }; } indDragEnd(); }
        // 面板换内容不回顶部（任务 14.1）：同一个面板刷新时记下自己和里面有滚动条的子元素的 scrollTop，换完还原；换了别的面板才回顶部
        function indPanelKey(kind) { return kind + '|' + (ind.boxId == null ? '' : ind.boxId) + '|' + (ind.cookId == null ? '' : ind.cookId); }
        function indPanelSet(p, html) {
            html = indTidyNum(html);
            let keep = [{ i: -1, t: p.scrollTop }], all = p.querySelectorAll('*');
            for (let i = 0; i < all.length; i++) if (all[i].scrollTop > 0) keep.push({ i: i, t: all[i].scrollTop });
            // 填数字的框（任务 18）：刷新时打了一半的数字、光标都留着
            let vals = {}, act = document.activeElement, focus = act && act.id && p.contains(act) && act.tagName === 'INPUT' ? { id: act.id, a: act.selectionStart, b: act.selectionEnd } : null;
            p.querySelectorAll('input[id]').forEach(function (e) { if (e.getAttribute('data-def') === null || e.value !== e.getAttribute('data-def')) vals[e.id] = e.value; });   // 没改过的数量框用新的默认值（任务 93）
            p.innerHTML = (typeof indPanelCross === 'function' ? indPanelCross() : '') + html;
            all = p.querySelectorAll('*');
            keep.forEach(function (o) { let e = o.i < 0 ? p : all[o.i]; if (e) e.scrollTop = o.t; });
            Object.keys(vals).forEach(function (id) { let e = document.getElementById(id); if (e && p.contains(e)) e.value = vals[id]; });
            if (focus) { let e = document.getElementById(focus.id); if (e) { e.focus(); try { e.setSelectionRange(focus.a, focus.b); } catch (x) { } } }
        }
        // 放东西、拿东西、加燃料、扔东西的统一格式（任务 93）：1 个、全部（选中的那一种整堆）、自定义（最后；默认是现在有的数，超过取全部），回车也行
        function indNumId(kind, id, k) { return 'ind-n-' + kind + '-' + id + '-' + k; }
        function indNumHave(kind, id, k) { if (kind === 'box') { let c = indChestCur(); return c && c.items[k] || 0; } return ind.bag[k] || 0; }
        function indNumBox(kind, id, k, verb) {
            let nid = indNumId(kind, id, k), go = 'indNumGo(\'' + kind + '\',' + JSON.stringify(id).replace(/"/g, '&quot;') + ',\'' + k + '\')', have = indNumHave(kind, id, k);
            return '<input id="' + nid + '" class="ind-num" data-def="1" value="1" type="text" inputmode="numeric" pattern="\\d*" maxlength="4" placeholder="几个" style="width:46px;padding:5px 4px;margin:3px 1px 3px 3px;font-size:14px;border:1px solid #bbb;border-radius:6px;" onpointerdown="event.stopPropagation()" onfocus="this.select()" onkeydown="if (event.key === \'Enter\') { event.preventDefault(); ' + go + '; }">' +
                '<button style="' + IND_BTN + 'margin-left:1px;" onpointerdown="event.stopPropagation()" onclick="' + go + '">' + verb + ' n</button>';
        }
        // 一行的三个选项：X 1、全 X、X n（自定义放最后）
        function indPutOpts(kind, id, k, v1, vAll, vN) {
            let q = JSON.stringify(id).replace(/"/g, '&quot;'), go = function (n) { return 'indPutN(\'' + kind + '\',' + q + ',\'' + k + '\',' + n + ')'; }, goAll = 'indPutAllBtn(\'' + kind + '\',' + q + ',\'' + k + '\')';
            return '<button style="' + IND_BTN + '" onpointerdown="event.stopPropagation()" onclick="' + go(1) + '">' + v1 + ' 1</button><button style="' + IND_BTN + '" onpointerdown="event.stopPropagation()" onclick="' + goAll + '">' + vAll + '</button>' + indNumBox(kind, id, k, vN);
        }
        function indNumGo(kind, id, k) {
            if (!ind) return false;
            let el = document.getElementById(indNumId(kind, id, k)), raw = el ? String(el.value).trim() : '';
            if (raw === '') return indPutN(kind, id, k, 1);
            if (!/^\d+$/.test(raw)) { indFlash('填个数字'); return false; }
            let n = parseInt(raw, 10); if (!(n > 0)) { indFlash('填个数字'); return false; }
            return indPutN(kind, id, k, n);
        }
        // 带数量的放、拿：全拿、全放要连点两次才生效（作者 11-19）；每次操作前后拍照，能 Ctrl+Z 撤销
        function indPutN(kind, id, k, n) {
            if (!ind) return false;
            let snap = indUSnap(), r = indPutN0(kind, id, k, n); indURecord(snap); return r;
        }
        // 全拿、全放的按钮：第一次点只提示，3 秒内再点同一个才生效
        function indPutAllBtn(kind, id, k) {
            if (!ind) return false;
            let key = kind + '|' + id + '|' + k, A = ind.allArm;
            if (!A || A.key !== key || Date.now() > A.until) {
                ind.allArm = { key: key, until: Date.now() + 3000 }; indFlash('再点一次才会全部放或拿');
                // 按钮自己变字：第一次点只提示的话，看起来像按钮失效（作者 11-19），所以按钮上直接写"再点一次确认"，3 秒后变回去
                let b = window.event && window.event.target; if (b && b.tagName === 'BUTTON') { let t0 = b.textContent, c0 = b.style.background; b.textContent = '再点一次确认'; b.style.background = '#e65100'; setTimeout(function () { if (b.isConnected && b.textContent === '再点一次确认') { b.textContent = t0; b.style.background = c0; } }, 3000); }
                return false;
            }
            ind.allArm = null; return indPutN(kind, id, k, 'all');
        }
        function indPutN0(kind, id, k, n) {
            if (!ind) return false;
            let have = indNumHave(kind, id, k); if (!(have > 0)) return false;
            n = n === 'all' ? have : Math.min(n, have);
            if (kind === 'box') {
                let c = indChestCur(); if (!c || !c.items[k]) return false;
                let t = indBagAdd(k, n); if (t > 0) clMv(c, k, false);
                if (t < n) indFlash(t > 0 ? '背包满了，只拿了 ' + t + ' 个' : '背包满了');
                c.items[k] -= t; if (c.items[k] <= 0) delete c.items[k];
                indSave(); if (ind.panel === 'box') indPanelBox(); return t > 0;
            }
            if (kind === 'boxput') {
                let c = indChestCur(); if (!c || ind.where !== 'base') return false;
                let fit = indFits(c.items, indChestCap(c), k, n); if (fit < n) indFlash('箱子放不下了'); n = fit; if (!(n > 0)) return false;
                clMv(c, k, true); indBagDel(k, n); c.items[k] = (c.items[k] || 0) + n; indSave(); if (ind.panel === 'box') indPanelBox(); return true;
            }
            if (kind === 'stove') { indStovePut(k, n); return true; }
            if (kind === 'el') { for (let i = 0; i < n && ind.bag[k]; i++) indElPut(id, k); return true; }
            if (kind === 'dev') { indDevPut(id, k, n); return true; }
            if (kind === 'fuel') { if (IND_ITEMS[k].fuelMade) { indStoveFuel(k); return true; } for (let i = 0; i < n && ind.bag[k]; i++) { let b0 = ind.bag[k]; indStoveFuel(k); if (ind.bag[k] === b0) break; } return true; }   // 任务 133：做好的东西先问一声，一次烧一个
            if (kind === 'drop') { return indDropN(k, n); }
            return false;
        }
        // 从背包扔 n 个到地上（设备、气体、钢瓶这些有自己的放法，不走这里）
        function indDropN(k, n) {
            if (!ind || ind.over || !IND_ITEMS[k] || IND_ITEMS[k].dev || IND_ITEMS[k].gas || IND_ITEMS[k].poison || (IND_ITEMS[k].cyl && indCylN(IND_ITEMS[k].cyl) > 0)) return false;
            n = Math.min(n, ind.bag[k] || 0); if (!(n > 0)) return false;
            if (ind.where === 'trip') { let room = IND_ITEM_CAP - (ind.tripGround || []).length; if (room <= 0) { indFlash('地上放太多了'); return false; } n = Math.min(n, room); indBagDel(k, n); indDropAtFeet(k, n); indFlash('放下了 ' + n + ' 个' + indName(k)); }   // 任务 111：远征里也放在地上，不再删掉
            else { let room = IND_ITEM_CAP - ind.base.ground.length; if (room <= 0) { indFlash('地上放太多了'); return false; } n = Math.min(n, room); indBagDel(k, n); indDropAtFeet(k, n); indFlash('扔了 ' + n + ' 个' + indName(k)); }
            indSave(); if (ind.panel === 'bag') indPanelBag(); return true;
        }
        function indPanelShow(kind, html) {
            if (!ind) return;
            if (ind.carve) ctCarveExit(true);   // 开面板时雕模具退出
            let old = document.getElementById('ind-panel'), key = indPanelKey(kind);
            if (old && ind.panel === kind && ind.panelKey === key) { ind.panelDirty = false; indPanelSet(old, html); return; }
            indPanelClose(); if (!ind) return;
            if (document.pointerLockElement) document.exitPointerLock();
            ind.panel = kind; ind.panelDirty = false; ind.panelKey = key;
            let p = document.createElement('div'); p.id = 'ind-panel'; p.style.cssText = IND_PANEL_CSS; p.innerHTML = (typeof indPanelCross === 'function' ? indPanelCross() : '') + html;
            document.body.appendChild(p);
        }
        function indRow(left, right) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 0;border-bottom:1px solid #eee;"><span style="flex:1;min-width:0;">' + left + '</span><span style="white-space:nowrap;">' + right + '</span></div>'; }
        function indChestCur() { let C = ind.base.chests; if (typeof ind.boxId === 'string') { let f = clFridgeOf(ind.boxId); if (f) return f; } return C.filter(function (c) { return c.id === ind.boxId; })[0] || indBoxTarget(); }
        function indChestCap(c) { return c.big ? 0 : IND_CHEST_SLOTS; }
        // 格子：{ 物品: 总数 } 按 99 一格切开（和背包一样）
        function indSlotsIn(B) { let L = []; Object.keys(B).forEach(function (k) { let c = B[k], st = indStackOf(k); while (c > 0) { L.push({ k: k, n: Math.min(st, c) }); c -= st; } }); return L; }
        const IND_X_BTN = 'margin-left:16px;padding:6px 10px;min-width:44px;min-height:44px;border:none;border-radius:8px;background:#a1665f;color:#fff;font-size:12px;cursor:pointer;';   // 销毁按钮：灰红、离别的按钮远一点、触屏不小于 44 像素（作者 11-19）
        // 身上的格子（样子照屏幕下方的物品栏）；箱子面板和背包面板共用
        // 箱子面板多选（任务 93）：点一格选中，再点别的格也选中，再点已选中的取消；两边（背包、箱子）各自记
        function indSelSet(from) { let M = ind.boxMulti = ind.boxMulti || { bag: [], box: [] }; return M[from]; }
        function indSelToggle(from, i) { let a = indSelSet(from), at = a.indexOf(i); if (at >= 0) a.splice(at, 1); else a.push(i); ind.boxSel = a.length ? { from: from, i: a[a.length - 1] } : null; }
        function indSelClear() { ind.boxMulti = { bag: [], box: [] }; ind.boxSel = null; }
        function indBagChips(zone) {
            let SL = indSlots(), S = ind.boxSel;
            if (!SL.length) return '<div style="color:#999;padding:6px 0;">身上没东西</div>';
            return SL.map(function (it, i) {
                let on = indSelSet('bag').indexOf(i) >= 0, hot = IND_ITEMS[it.k].hot;
                let pre = i === 0 ? '<div style="font-size:12px;color:#5e35b1;margin:2px 0;">快捷栏，1～9、0' + (ind.panel === 'bag' ? '　点一格：换到手上那格' : '') + '</div>' : i === IND_HOTBAR ? '<div style="font-size:12px;color:#888;margin:6px 0 2px;">其余</div>' : '';
                return pre + '<span class="ind-slot" data-from="bag" data-i="' + i + '" onpointerdown="indDragDown(event,\'bag\',' + i + ')" style="display:inline-block;margin:2px;padding:3px 6px;border-radius:10px;cursor:grab;font-size:13px;user-select:none;touch-action:manipulation;border:2px solid ' + (on ? '#5e35b1' : hot ? '#c62828' : '#cfd8dc') + ';background:' + (on ? '#ede7f6' : hot ? '#ffcdd2' : '#fff') + ';">' + (i < IND_HOTBAR ? '<b style="color:#5e35b1;margin-right:3px;">' + (i === 9 ? 0 : i + 1) + '</b>' : '') + indIconImg(it.k, 28) + indName(it.k) + '×' + it.n +
                    indDuraBar(it.k, i, SL, false) + '<button style="' + IND_X_BTN + 'margin-left:3px;" onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();indItemInfo(\'' + it.k.replace(/'/g, '') + '\')">用途</button>' + '<button class="ind-trash" style="' + IND_X_BTN + '" onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();indTrash(\'bag\',' + i + ')">销毁</button></span>';
            }).join('');
        }
        function indPanelBox(id) {
            if (!ind) return;
            if (id !== undefined) ind.boxId = id;
            let cid = ind.boxId, c = indChestCur();
            if (!c) { indFlash('没有仓库箱'); return; }
            let box = c.items, SL = indSlotsIn(box), S = ind.boxSel;
            { let BL = indSlots(); ['bag', 'box'].forEach(function (f) { let a = indSelSet(f), L = f === 'bag' ? BL : SL; ind.boxMulti[f] = a.filter(function (i) { return !!L[i]; }); }); S = ind.boxSel = ind.boxMulti.bag.length ? { from: 'bag', i: ind.boxMulti.bag[ind.boxMulti.bag.length - 1] } : ind.boxMulti.box.length ? { from: 'box', i: ind.boxMulti.box[ind.boxMulti.box.length - 1] } : null; }
            let rows = SL.length ? SL.map(function (it, i) {
                let on = indSelSet('box').indexOf(i) >= 0;
                return '<div class="ind-slot" data-from="box" data-i="' + i + '" onpointerdown="indDragDown(event,\'box\',' + i + ')" style="cursor:grab;user-select:none;touch-action:manipulation;' + (on ? 'background:#ede7f6;outline:2px solid #5e35b1;' : '') + '">' +
                    indRow(indIconImg(it.k, 28) + indName(it.k) + ' × ' + it.n, indPutOpts('box', i, it.k, '拿', '全拿', '拿') + '<button style="' + IND_BTN + 'background:#78909c;" onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();indItemInfo(\'' + it.k.replace(/'/g, '') + '\')">用途</button><button class="ind-trash" style="' + IND_BTN + 'background:#e53935;" onpointerdown="event.stopPropagation()" onclick="indTrash(\'box\',' + i + ')">销毁</button>') + '</div>';
            }).join('') : '<div style="color:#999;padding:8px 0;">空的</div>';
            let nb = ind.boxMulti.bag.length, nx = ind.boxMulti.box.length, selBtn = '';
            if (nb === 1) { let k1 = (indSlots()[ind.boxMulti.bag[0]] || {}).k; if (k1) selBtn += indPutOpts('boxput', 0, k1, '放', '全放', '放'); }   // 只选了一格：放 1、全放、放 n
            if (nx === 1) { let k2 = (SL[ind.boxMulti.box[0]] || {}).k; if (k2) selBtn += indPutOpts('box', 0, k2, '拿', '全拿', '拿'); }
            if (nb > 0) selBtn += '<button id="ind-box-selput" style="' + IND_BTN + 'background:#5e35b1;" onclick="indBoxMoveMulti(\'bag\')">放进箱子' + (nb > 1 ? '，选中 ' + nb + ' 格' : '') + '</button>';
            if (nx > 0) selBtn += '<button id="ind-box-seltake" style="' + IND_BTN + 'background:#5e35b1;" onclick="indBoxMoveMulti(\'box\')">拿出来' + (nx > 1 ? '，选中 ' + nx + ' 格' : '') + '</button>';
            indPanelShow('box', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">' + (c.ty === 'fridge' ? '冰箱' + (c.pw ? '，通电' : '，没电') : c.cold ? '冷藏箱' + (c.iceT > 0 ? '，有冰' : c.items.ice ? '' : '，没冰') : '仓库箱') + (c.big ? '' : '　' + indSlotsOf(box) + ' / ' + IND_CHEST_SLOTS + ' 格') + '</div>' +
                '<div id="ind-box-zone" style="min-height:40px;border-radius:6px;">' + rows + '</div>' +
                '<div style="margin-top:8px;font-weight:bold;">身上　<small style="color:#888;font-weight:normal;">按住一格拖进箱子；点一下选中再点按钮也行</small></div>' +
                '<div id="ind-bag-zone" style="min-height:40px;border-radius:6px;padding:2px;">' + indBagChips() + '</div>' + indBinHtml() +
                '<div style="margin-top:8px;text-align:right;">' + selBtn + '<button id="ind-box-putall" style="' + IND_BTN + 'background:#2e7d32;" onclick="indBoxPutAll()">全部放进去</button><button id="ind-box-putsame" style="' + IND_BTN + 'background:#00838f;" onclick="indBoxPutSame()">同类放进去</button><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
            ind.boxId = cid;
        }
        // 背包面板（B）：列出身上的格子，可以销毁
        function indPanelBag() {
            if (!ind) return;
            indPanelShow('bag', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">背包　' + indSlots().length + ' / ' + indBagSlots() + ' 格</div><div id="ind-bag-zone">' + indBagChips() + '</div>' +
                (function () { let hk = indSel(); return hk && IND_ITEMS[hk] && !IND_ITEMS[hk].dev && !IND_ITEMS[hk].gas ? '<div style="margin-top:6px;">手上：' + indName(hk) + '　' + indPutOpts('drop', 0, hk, '扔', '全扔', '扔') + '</div>' : ''; })() + '' + wdHandCraftHtml() + (function () { let L = ind.base.lost || {}, ks = Object.keys(L); return ks.length ? '<div style="margin-top:6px;color:#c62828;font-size:13px;">遗失物，认不出来的：' + ks.map(function (k) { return k + ' ×' + L[k]; }).join('，') + '</div>' : ''; })() + '<div style="margin-top:6px;color:#888;font-size:13px;">Ctrl+Q：销毁手上那一格　点销毁后 5 秒内能撤销</div>' + indBinHtml() + '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
        }
        // 背包格子换位置（任务 17）：背包存的是"种类 → 数量"，格子按种类放进来的先后排，所以换两格 = 换两种东西在里面的先后（存档格式不变）
        function indBagSwap(i, j) {
            let SL = indSlots(), a = SL[i], b = SL[j]; if (!a || !b || a.k === b.k) return false;
            let ks = Object.keys(ind.bag), ia = ks.indexOf(a.k), ib = ks.indexOf(b.k); ks[ia] = b.k; ks[ib] = a.k;
            let cp = Object.assign({}, ind.bag); ks.forEach(function (k) { delete ind.bag[k]; }); ks.forEach(function (k) { ind.bag[k] = cp[k]; });
            return true;
        }
        // 背包面板里点一格：跟手上那格（快捷栏选中的）互换，手上就是它了
        function indBagToHand(i) {
            let h = Math.min(ind.selIdx, IND_HOTBAR - 1), SL = indSlots();
            if (!SL[i]) return false;
            if (i !== h && SL[h] && SL[i].k === SL[h].k) ind.selIdx = h;
            else if (i !== h && SL[h]) {
                let k = SL[i].k, hk = SL[h].k, multi = ind.bag[k] > indStackOf(k) || ind.bag[hk] > indStackOf(hk);
                if (!multi) indBagSwap(i, h);   // 两边都只占一格：直接换
                else {   // 有占好几格的：只把点的这种东西挪到手上那种前面，别的东西的先后不动（任务 61）
                    let ks = Object.keys(ind.bag).filter(function (x) { return x !== k; }); ks.splice(ks.indexOf(hk), 0, k);
                    let cp = Object.assign({}, ind.bag); Object.keys(cp).forEach(function (x) { delete ind.bag[x]; }); ks.forEach(function (x) { ind.bag[x] = cp[x]; });
                }
                let L2 = indSlots(), ni = L2.findIndex(function (x) { return x.k === k; }); ind.selIdx = ni >= 0 && ni < IND_HOTBAR ? ni : h;
            }
            else ind.selIdx = Math.min(i, IND_HOTBAR - 1);
            indSave(); if (ind.panel === 'bag') indPanelBag(); return true;
        }
        function indPanelRefresh() { if (!ind) return; if (ind.panel === 'box') indPanelBox(); else if (ind.panel === 'bag') indPanelBag(); else if (ind.panel === 'stove') indPanelStove(); }

        // ── 整格搬（任务 14.3）：背包一格 ↔ 箱子；放不下就不动 ──
        function indBoxMove(from, i) {
            if (!ind || ind.where !== 'base') return false;
            let c = indChestCur(); if (!c) return false;
            if (from === 'bag') {
                let it = indSlots()[i]; if (!it) return false;
                if (indFits(c.items, indChestCap(c), it.k, it.n) < it.n) { indFlash('箱子放不下了'); return false; }
                clMv(c, it.k, true); indBagDel(it.k, it.n); c.items[it.k] = (c.items[it.k] || 0) + it.n;
            } else {
                let it = indSlotsIn(c.items)[i]; if (!it) return false;
                if (indFits(ind.bag, indBagSlots(), it.k, it.n) < it.n) { indFlash('背包放不下了'); return false; }
                clMv(c, it.k, false); indBagAdd(it.k, it.n); c.items[it.k] -= it.n; if (c.items[it.k] <= 0) delete c.items[it.k];
            }
            indSelClear(); indSave(); indPanelBox(); return true;
        }
        // 选中的几格一次整堆搬：放不下的留在原地，提示搬了几格、几格没搬（任务 93）
        function indBoxMoveMulti(from) {
            if (!ind || ind.where !== 'base') return false;
            let c = indChestCur(); if (!c) return false;
            let idx = indSelSet(from).slice(), L = from === 'bag' ? indSlots() : indSlotsIn(c.items), items = idx.map(function (i) { return L[i]; }).filter(Boolean), done = 0, left = 0;
            items.forEach(function (it) {
                if (from === 'bag') {
                    let have = ind.bag[it.k] || 0, n = Math.min(it.n, have); if (!(n > 0)) return;
                    let fit = indFits(c.items, indChestCap(c), it.k, n); if (fit <= 0) { left++; return; }
                    clMv(c, it.k, true); indBagDel(it.k, fit); c.items[it.k] = (c.items[it.k] || 0) + fit; if (fit < n) left++; else done++;
                } else {
                    let have = c.items[it.k] || 0, n = Math.min(it.n, have); if (!(n > 0)) return;
                    let fit = indFits(ind.bag, indBagSlots(), it.k, n); if (fit <= 0) { left++; return; }
                    clMv(c, it.k, false); indBagAdd(it.k, fit); c.items[it.k] -= fit; if (c.items[it.k] <= 0) delete c.items[it.k]; if (fit < n) left++; else done++;
                }
            });
            if (left > 0) indFlash((from === 'bag' ? '箱子' : '背包') + '放不下了：搬了 ' + done + ' 格，' + left + ' 格留在原地');
            indSelClear(); indSave(); indPanelBox(); return done > 0;
        }
        function indBoxMoveSel() { let S = ind && ind.boxSel; if (S) indBoxMove(S.from, S.i); }
        // 鼠标拖：按住一格，半透明跟着走，松开在另一块里就搬过去；触屏只能点选
        let indDrag = null;
        function indDragDown(e, from, i) {
            if (!ind || (e.button !== undefined && e.button !== 0)) return;
            indDragEnd();
            indDrag = { from: from, i: i, x: e.clientX, y: e.clientY, on: false, mouse: e.pointerType === 'mouse' || !e.pointerType, ghost: null };
            window.addEventListener('pointermove', indDragMove); window.addEventListener('pointerup', indDragUp);
        }
        function indDragZoneAt(x, y) {
            let el = document.elementFromPoint(x, y), z = el && el.closest && el.closest('#ind-box-zone,#ind-bag-zone');
            return z ? (z.id === 'ind-box-zone' ? 'box' : 'bag') : null;
        }
        function indDragMove(e) {
            let D = indDrag; if (!D) return;
            if (!D.on) {
                if (!D.mouse || Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return;
                let src = document.querySelector('#ind-panel .ind-slot[data-from="' + D.from + '"][data-i="' + D.i + '"]'); if (!src) return indDragEnd();
                D.on = true; D.src = src; src.style.opacity = '0.4';
                let g = src.cloneNode(true); g.id = 'ind-drag-ghost'; g.style.cssText += ';position:fixed;z-index:70;pointer-events:none;opacity:0.7;background:#fff;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.3);width:' + Math.min(src.offsetWidth, 300) + 'px;';
                document.body.appendChild(g); D.ghost = g;
            }
            D.ghost.style.left = (e.clientX + 8) + 'px'; D.ghost.style.top = (e.clientY + 8) + 'px';
            let z = indDragZoneAt(e.clientX, e.clientY), want = D.from === 'bag' ? 'box' : 'bag';
            ['box', 'bag'].forEach(function (k) { let el = document.getElementById('ind-' + k + '-zone'); if (el) el.style.background = (k === want && z === want) ? '#e8f5e9' : ''; });
        }
        function indDragUp(e) {
            let D = indDrag; if (!D) return;
            let on = D.on, z = on ? indDragZoneAt(e.clientX, e.clientY) : null;
            indDragEnd();
            if (!on) {   // 没拖动：点选（触屏就靠这个）
                if (ind && ind.panel === 'bag' && D.from === 'bag') { indBagToHand(D.i); return; }   // 背包面板：点一格换到手上那格（任务 17）
                if (ind && ind.panel === 'box') { indSelToggle(D.from, D.i); indPanelBox(); }
                return;
            }
            if (ind && ind.panel === 'bag' && D.from === 'bag') {   // 背包面板里拖到另一格：两格互换（任务 17）
                let el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest && el.closest('.ind-slot[data-from="bag"]');
                if (t && +t.getAttribute('data-i') !== D.i) indBagSwap(D.i, +t.getAttribute('data-i'));
                indPanelBag(); return;
            }
            if (z && z !== D.from) indBoxMove(D.from, D.i); else if (ind && ind.panel === 'box') indPanelBox();
        }
        function indDragEnd() {
            window.removeEventListener('pointermove', indDragMove); window.removeEventListener('pointerup', indDragUp);
            let D = indDrag; indDrag = null; if (!D) return;
            if (D.ghost && D.ghost.parentNode) D.ghost.parentNode.removeChild(D.ghost);
            if (D.src) D.src.style.opacity = '';
            ['box', 'bag'].forEach(function (k) { let el = document.getElementById('ind-' + k + '-zone'); if (el) el.style.background = ''; });
        }

        // ── 一键销毁（任务 14.2）：整格没了，5 秒内能撤销 ──
        const IND_UNDO_MS = 5000;
        // ── 回收站和多步撤销（作者 11-19：老是误触，东西就毁了）──
        const IND_BIN_CAP = 20, IND_UNDO_STEPS = 10, IND_UNDO_SECS = 60;
        function indBinAdd(k, n) {
            let B = ind.base.bin = ind.base.bin || [], e = B.filter(function (x) { return x.k === k; })[0];
            if (e) e.n += n; else { B.push({ k: k, n: n }); while (B.length > IND_BIN_CAP) B.shift(); }   // 满了先进先出
        }
        function indBinTake(i) {
            if (!ind) return false; let B = ind.base.bin || [], e = B[i]; if (!e) return false;
            let r = indBoxAdd(e.k, e.n); B.splice(i, 1);
            indFlash('拿回了 ' + indName(e.k) + ' × ' + e.n + (r.ground ? '，放不下的在脚下' : '')); indSave(); indPanelRefresh(); return true;
        }
        function indBinHtml() {
            let B = (ind.base.bin || []);
            return '<div style="margin-top:10px;font-weight:bold;">回收站　<small style="color:#888;font-weight:normal;">销毁的东西先到这里，最多 ' + IND_BIN_CAP + ' 种，满了先扔最早的</small></div>' +
                (B.length ? B.map(function (e, i) { return indRow(indIconImg(e.k, 22) + indName(e.k) + ' × ' + e.n, '<button class="ind-bin-take" style="' + IND_BTN + 'background:#2e7d32;" onclick="indBinTake(' + i + ')">拿回</button>'); }).join('') : '<div style="color:#999;padding:4px 0;">空的</div>');
        }
        // 撤销：每个改变背包、箱子、设备里东西的操作前后各拍一张照，记下差；Ctrl+Z 把最近一步的差反过来做，最多 10 步、60 秒内
        function indUSnap() {
            let o = { bag: Object.assign({}, ind.bag), ch: {}, dv: {} };
            (ind.base.chests || []).forEach(function (c) { o.ch[c.id] = Object.assign({}, c.items); });
            (ind.base.devs || []).forEach(function (d) { if (d.st) o.dv[d.id] = Object.assign({}, d.st); });
            return o;
        }
        function indUDiff(a, b) {
            let d = { bag: {}, ch: {}, dv: {} }, any = false, one = function (x, y, out) { let ks = {}; Object.keys(x || {}).concat(Object.keys(y || {})).forEach(function (k) { ks[k] = 1; }); Object.keys(ks).forEach(function (k) { let v = ((y || {})[k] || 0) - ((x || {})[k] || 0); if (v) { out[k] = v; any = true; } }); };
            one(a.bag, b.bag, d.bag);
            ['ch', 'dv'].forEach(function (f) { let ids = {}; Object.keys(a[f]).concat(Object.keys(b[f])).forEach(function (i) { ids[i] = 1; }); Object.keys(ids).forEach(function (i) { let o = {}; one(a[f][i], b[f][i], o); if (Object.keys(o).length) d[f][i] = o; }); });
            return any ? d : null;
        }
        function indURecord(before) {
            if (!ind || !before) return;
            let d = indUDiff(before, indUSnap()); if (!d) return;
            let S = ind.ustack = ind.ustack || []; S.push({ d: d, t: Date.now() }); while (S.length > IND_UNDO_STEPS) S.shift();
            indUndoBtnSync();
        }
        function indUndoStep() {
            if (!ind || ind.over || ind.dead) return false;
            let S = ind.ustack = (ind.ustack || []).filter(function (e) { return Date.now() - e.t <= IND_UNDO_SECS * 1000; });
            let e = S.pop(); if (!e) { indFlash('没有能撤销的'); indUndoBtnSync(); return false; }
            let d = e.d, ground = 0;
            Object.keys(d.bag).forEach(function (k) { let v = d.bag[k]; if (v < 0) { let r = indBoxAdd(k, -v); ground += r.ground; } else { indBagDel(k, Math.min(v, ind.bag[k] || 0)); } });
            ['ch', 'dv'].forEach(function (f) {
                Object.keys(d[f]).forEach(function (id) {
                    let c = f === 'ch' ? (ind.base.chests || []).filter(function (x) { return String(x.id) === id; })[0] : (ind.base.devs || []).filter(function (x) { return String(x.id) === id; })[0], store = c && (f === 'ch' ? c.items : c.st);
                    Object.keys(d[f][id]).forEach(function (k) {
                        let v = d[f][id][k];
                        if (v < 0) { if (store && (f === 'dv' || indFits(store, indChestCap(c), k, -v) >= -v)) store[k] = (store[k] || 0) - v; else { let r = indBoxAdd(k, -v); ground += r.ground; } }
                        else if (store) { store[k] = (store[k] || 0) - Math.min(v, store[k] || 0); if (store[k] <= 0) delete store[k]; }
                    });
                });
            });
            ind.hudSig = ''; indSave(); indPanelRefresh(); indUndoBtnSync(); indFlash('撤销了' + (ground ? '，放不下的在脚下' : ''));
            return true;
        }
        function indUndoBtnSync() { let b = document.getElementById('ind-btn-undo'); if (b) { let n = (ind && ind.ustack || []).filter(function (e) { return Date.now() - e.t <= IND_UNDO_SECS * 1000; }).length; b.style.opacity = n ? '1' : '0.45'; b.textContent = '撤销　Ctrl+Z' + (n ? '　' + n : ''); } }
        // 销毁要先确认（作者 11-19：误触销毁太多）：弹窗写清东西名和数量，默认选"取消"，Esc 等于取消；确认以后 0.8 秒内不响应连点
        function indTrash(where, i) {
            if (!ind || ind.trashAsk) return false;
            if (Date.now() - (ind.trashLast || 0) < 800) return false;
            let it = null, c = null;
            if (where === 'bag') it = indSlots()[i]; else { c = indChestCur(); if (c) it = indSlotsIn(c.items)[i]; }
            if (!it) return false;
            ind.trashAsk = { where: where, i: i, k: it.k, n: it.n };
            if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
            let d = document.createElement('div'); d.id = 'ind-trash-ask';
            d.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-family:"Microsoft YaHei",sans-serif;';
            d.innerHTML = '<div style="position:relative;background:#fff;border-radius:12px;padding:20px 22px;max-width:86vw;text-align:center;">' + (typeof indCrossBtn === 'function' ? indCrossBtn('indCloseAll()') : '') + '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">销毁 ' + indName(it.k) + ' × ' + it.n + '？</div><div style="font-size:13px;color:#888;margin-bottom:14px;">销毁后 5 秒内能撤销</div>' +
                '<button id="ind-trash-no" style="margin:4px 10px;padding:10px 26px;min-height:44px;min-width:96px;font-size:16px;border:none;border-radius:8px;background:#455a64;color:#fff;cursor:pointer;" onclick="indTrashAnswer(false)">取消</button>' +
                '<button id="ind-trash-yes" style="margin:4px 10px;padding:10px 26px;min-height:44px;min-width:96px;font-size:16px;border:none;border-radius:8px;background:#a1665f;color:#fff;cursor:pointer;" onclick="indTrashAnswer(true)">确定销毁</button></div>';
            document.body.appendChild(d);
            try { document.getElementById('ind-trash-no').focus(); } catch (e) { }
            return true;
        }
        function indTrashAnswer(yes) {
            let A = ind && ind.trashAsk; if (!A) return;
            ind.trashAsk = null; ind.trashLast = Date.now();
            let e = document.getElementById('ind-trash-ask'); if (e && e.parentNode) e.parentNode.removeChild(e);
            if (!yes) return;
            let it = A.where === 'bag' ? indSlots()[A.i] : (indChestCur() ? indSlotsIn(indChestCur().items)[A.i] : null);
            if (!it || it.k !== A.k) { indFlash('东西变了，没销毁'); return; }
            indTrashDo(A.where, A.i);
        }
        function indTrashDo(where, i) {
            if (!ind) return false;
            let it, c = null;
            if (where === 'bag') { it = indSlots()[i]; if (!it) return false; indBagDel(it.k, it.n); }
            else { c = indChestCur(); if (!c) return false; it = indSlotsIn(c.items)[i]; if (!it) return false; c.items[it.k] -= it.n; if (c.items[it.k] <= 0) delete c.items[it.k]; }
            if (ind.hotT && !ind.bag[it.k]) delete ind.hotT[it.k];
            indBinAdd(it.k, it.n);
            ind.undo = { where: where, cid: c ? c.id : null, k: it.k, n: it.n, until: Date.now() + IND_UNDO_MS };
            indSelClear(); ind.hudSig = ''; indSave(); indPanelRefresh(); indUndoBar();
            return true;
        }
        function indTrashHand() { let SL = indSlots(), i = ind ? ind.selIdx : -1; if (!SL[i]) { indFlash('手上没东西'); return false; } return indTrashDo('bag', i); }   // Ctrl+Q 是自己按的快捷键，不弹确认，5 秒内能撤销
        function indUndoBar() {
            let U = ind && ind.undo, el = document.getElementById('ind-undo');
            if (!U || Date.now() >= U.until) { if (el && el.parentNode) el.parentNode.removeChild(el); if (ind && U) { ind.undo = null; indFlash(indName(U.k) + ' 还在回收站里，打开背包或箱子能拿回'); } return; }   // 撤销条消失时说一声东西在哪（测试员 11-20）
            if (!el) { el = document.createElement('div'); el.id = 'ind-undo'; el.style.cssText = 'position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:75;background:rgba(0,0,0,.8);color:#fff;font-family:"Microsoft YaHei",sans-serif;font-size:16px;padding:6px 10px 6px 16px;border-radius:18px;'; document.body.appendChild(el); }
            el.innerHTML = '销毁了 ' + indName(U.k) + ' × ' + U.n + '　<button id="ind-undo-btn" style="' + IND_BTN + 'background:#ffb300;color:#000;" onclick="indUndo()">撤销</button>';
            clearTimeout(indUndoBar.t); indUndoBar.t = setTimeout(indUndoBar, U.until - Date.now() + 20);
        }
        function indUndo() {
            let U = ind && ind.undo; if (!U || Date.now() >= U.until) { indUndoBar(); return false; }
            if (U.where === 'bag') {
                if (indFits(ind.bag, indBagSlots(), U.k, U.n) < U.n) { indFlash('放不下了'); return false; }
                indGive(U.k, U.n);
            } else {
                let c = ind.base.chests.filter(function (x) { return x.id === U.cid; })[0];
                if (!c) { indFlash('箱子没了'); return false; }
                if (indFits(c.items, indChestCap(c), U.k, U.n) < U.n) { indFlash('放不下了'); return false; }
                c.items[U.k] = (c.items[U.k] || 0) + U.n;
            }
            { let B = ind.base.bin || [], j = B.map(function (e) { return e.k; }).lastIndexOf(U.k); if (j >= 0) { B[j].n -= U.n; if (B[j].n <= 0) B.splice(j, 1); } }   // 撤销销毁，回收站里也扣掉
            ind.undo = null; ind.hudSig = ''; indSave(); indUndoBar(); indPanelRefresh(); indFlash('撤销了');
            return true;
        }
        function indBoxTake(k, n) {
            let c = ind && indChestCur(); if (!c || !c.items[k]) return;
            let t = indBagAdd(k, Math.min(n, c.items[k])); if (t > 0) clMv(c, k, false);
            if (t <= 0) indFlash('背包满了');
            c.items[k] -= t; if (c.items[k] <= 0) delete c.items[k];
            indSave(); if (ind.panel === 'box') indPanelBox();
        }
        // 背包里的放进箱子：全部，或者只放箱子里已经有的那几种；箱子放不下的留在背包里
        function indBoxPut(only) {
            if (!ind || ind.where !== 'base') return;
            let c = indChestCur(); if (!c) return;
            let cap = indChestCap(c), left = 0, moved = 0;
            Object.keys(ind.bag).forEach(function (k) {
                if (only && !c.items[k]) return;
                let t = indFits(c.items, cap, k, ind.bag[k]);
                if (t > 0) { clMv(c, k, true); c.items[k] = (c.items[k] || 0) + t; indBagDel(k, t); moved += t; }
                left += ind.bag[k] || 0;
            });
            if (!only && left) indFlash('箱子放满了，还剩 ' + left + ' 个在背包里');
            else if (only && !moved) indFlash('箱子里没有同类的');
            indSave(); indPanelBox();
        }
        function indBoxPutAll() { indBoxPut(false); }
        function indBoxPutSame() { indBoxPut(true); }
        // 升温估计（任务 71）：火候定的目标温度（旁边有电炉就是电炉的），按这个炉子现在的升温速度（每秒几度）估还要几秒；到了、没点火就不写
        function indHeatEta(c) {
            let S = c.C; if (!(S.fire > 0)) return null;
            let X = Math.max(indFireDef(c.ty, S.fire).t, indElecBoost(c.x, c.z) ? IND_FURNACE_T : 20);
            if (S.temp >= X - 1) return null;
            return { t: X, s: Math.max(1, Math.round((X - S.temp) / IND_COOK[c.ty].rate)) };
        }
        let IND_STOVE_USEFUL = !/[?&]notut\b/.test(location.search);   // 炉子放入列表只显示有用的；冒烟网址带 notut=1 时默认关（老检查拿石头测放入按钮），IND225 手动打开
        function ctIsMoldSafe(k) { return typeof ctIsMold === 'function' && ctIsMold(k); }
        function indStoveHtml() {
            let c = indCookCur(), S = c.C, D = IND_COOK[c.ty], F = indFireDef(c.ty, S.fire);
            let sn = stkN(S), st = fiPanelLine(S) + stkModeHtml(c) + (sn > 1 ? '<b>×' + sn + '，' + sn + ' 台叠在一起</b><br>' : '') + '火候：<b>' + F.name + '</b>　温度 <b>' + Math.round(S.temp) + '°C</b>　燃料 ' + Math.ceil(S.fuel) + (sn > 1 ? '　每秒烧 ×' + sn : '') + '<br>';
            if (S.fire === 4 && !S.blow && !fmBlowerOn(c)) st += '<br><span style="color:#888">鼓风要装电动鼓风机　实际：大火</span>';
            if (S.bellows) st += '<span style="color:#888">装了风箱：烧着时对着炉子右键拉风箱，每下 +10°C，最高 1600°C</span><br>';
            { let eta = indHeatEta(c); if (eta) st += '<br><span style="color:#888">现在 ' + Math.round(S.temp) + '°C，升到 ' + eta.t + '°C 约要 ' + eta.s + ' 秒</span>'; }   // 升温估计（任务 71）
            if (S.cook) { let r = IND_RECIPES[S.cook.i]; st += '正在做：' + indOutTxt(r, S.cook.n || 1) + (S.cook.n > 1 ? '，' + S.cook.n + ' 份' : '') + ' ' + Math.floor(S.cook.t / r.time * 100) + '%'; }
            else st += '<span style="color:#888">原料放够、温度到了就自己开始做' + (D.only ? '，只做冶炼' : '') + '</span>';
            if (!S.cook && indHard() && rlNeedReducer(S)) st += '<br><b style="color:#c62828">炼矿要加木炭、煤或焦炭，每份矿 1 份</b>';
            // 鼓风档只给电动鼓风机（风箱改成右键拉，任务 114；老存档开着鼓风档的照样显示）
            let fire = IND_FIRE.map(function (f, i) { if (f.bellows && !fmHasBlower(c) && !(S.bellows && S.fire === 4)) return ''; let fd = indFireDef(c.ty, i); return '<button style="' + IND_BTN + (S.fire === i ? 'background:#d84315;' : '') + '" onclick="indStoveFire(' + i + ')">' + fd.name + '</button>'; }).join('');
            if (fiOn() && !(S.fire > 0)) fire = '<div style="color:#c62828;font-size:13px;">灭了，要先点火</div><span style="opacity:.4;pointer-events:none;">' + fire + '</span>';   // 硬核灭着：火候按钮灰的，"点火"按钮在面板顶上（任务 113）
            fire += '<button id="ind-stove-off" style="' + IND_BTN + 'background:#455a64;" onclick="indStoveFire(0)">熄火并降温</button><button id="ind-stove-pick" style="' + IND_BTN + 'background:#6d4c41;" onclick="indPickFromPanel()">收起炉子</button>' + (S.temp > 60 ? '<div style="font-size:13px;color:#888;">降到 60°C 还要约 ' + indFurnCoolSecs(c.ty, S) + ' 秒，收起要 60°C 以下</div>' : '');
            let on = Object.keys(S.items).map(function (k) { let g = IND_ITEMS[k] && IND_ITEMS[k].cyl; return (g && indCylN(g) ? indCylName(g, S.temp) : indName(k)) + '×' + S.items[k]; }).join('、') || '空';
            let out = Object.keys(S.out).map(function (k) { return indName(k) + '×' + S.out[k]; }).join('、') || '无';
            let spt = !ckSpoutOn(S) ? '没装出料槽，冶炼出的锭留在炉膛里，凉了直接取，烫的要钳子' : S.spout.length ? ckSpoutDef(S).name + ' ' + indSpoutTxt(c) + '，左键点炉子旁边的出料槽取出' : ckSpoutDef(S).name + ' 空';
            if (ckSpoutOn(S) && Object.keys(S.out).some(function (k) { return ckHotOf(k) && !ckSpoutTakes(S, k); })) spt += '这种锭槽接不住，留在炉膛里';
            spt += ctHtml(c);   // 熔池、模具（铸造）
            if (indHard() && !S.funnel) spt += '<br><span style="color:#888">石油要用进料漏斗：工作台做一个装在炉子旁，拿桶对着漏斗右键倒</span>';
            if (S.funnel) spt += '<br>进料漏斗：油 ' + Math.round(S.funnel.oil) + ' / ' + CK.funnelCap + '，每秒流 ' + CK.funnelRate + '';
            if (S.cook && S.cook.full) st += '<br><b style="color:#c62828">出料槽满了</b>';
            if (ckSpoutOn(S) && S.spout.length) spt += ' <button id="ind-spout-take" style="' + IND_BTN + '" onclick="indSpoutTake(indCookCur()); indPanelStove()">取出槽里的</button>';   // 任务 115：面板里也能取
            { let pool = ckPool(S), K0 = indCookK(c.ty, S), ri = S.cook ? S.cook.i : indCookFind(pool, K0, undefined, S.items);   // 这次出多少（任务 36）：现在放进去的东西能做几份，连空瓶空桶一起写
              if (ri >= 0) { let r0 = IND_RECIPES[ri], n0 = S.cook ? (S.cook.n || 1) : indBatchN(r0, pool, K0); st += '<br>这次出：<b>' + indOutAll(r0, n0) + '</b>' + (n0 > 1 ? '，' + n0 + ' 份' : '') + (!S.cook && S.temp < r0.minT ? '<br><span style="color:#c62828">温度不够：要 ' + r0.minT + '°C，现在 ' + Math.round(S.temp) + '°C' + (r0.minT > 1200 ? '，要鼓风或者电炉' : '') + '</span>' : ''); } }
            // 任务 135：面板分"燃料"和"炉料"两块。煤、木炭、焦炭两块里都有，按钮字不一样：加柴、放进去炼
            let isFuel = function (k) { return IND_ITEMS[k].fuel && !(k === indSel() && IND_ITEMS[k].fuelMade) && !(indHard() && indContOf(k) && indContOf(k).base === 'oil'); };
            let fuelRows = Object.keys(ind.bag).filter(function (k) { return !indNotForStove(k) && isFuel(k); }).map(function (k) {
                return indRow(indName(k) + ' × ' + ind.bag[k], indPutOpts('fuel', 0, k, indContOf(k) ? '倒' : '加柴', indContOf(k) ? '全倒' : '全加柴', indContOf(k) ? '倒' : '加柴'));
            }).join('') || '<div style="color:#999;padding:6px 0;">身上没有能烧的</div>';
            if (indHard()) {   // 任务 135 补充 2：装了油的桶也列在燃料里，倒进漏斗；没装漏斗灰着写缺什么
                Object.keys(ind.bag).filter(function (k) { let q = indContOf(k); return q && q.base === 'oil'; }).forEach(function (k) {
                    fuelRows += indRow(indName(k) + ' × ' + ind.bag[k], S.funnel ? '<button style="' + IND_BTN + '" onclick="indPourOilPanel(\'' + k + '\')">倒进漏斗</button>' : '<span style="color:#999;font-size:13px;">要先装进料漏斗：3 块砖或 2 个铁锭，工作台做</span>');
                });
                if (S.funnel) fuelRows += '<div style="font-size:13px;color:#666;">漏斗里还有 ' + Math.round(S.funnel.oil) + ' / ' + CK.funnelCap + ' 份油，一桶 ' + CK.oilFuel + ' 份</div>';
            }
            // 作者 11-20：炉子的放入列表只显示放进去有用的（直接用现有配方、燃料、铸造数据判断，新加配方自动跟着变）：配方原料、还原剂（煤、木炭、焦炭）、模具、能熔的锭和坏工具
            let K1 = indCookK(c.ty, S), wanted = function (k) {
                if (ctIsMoldSafe(k)) return true;
                if (k === 'coal' || k === 'charcoal' || k === 'char') return true;
                if (k === 'ingot_ni') return true;   // 钢镐头铸造要 1 份镍锭放进炉膛（作者 11-21：镍锭放不进去，原来被"只显示有用的"滤掉了）
                let q = indContOf(k), base = q && q.base ? q.base : k;
                if (IND_RECIPES.some(function (r) { return indCookAllowed(r, K1) && (r.in[k] > 0 || r.in[base] > 0); })) return true;
                try { if (indHard() && typeof ctMeltUnit === 'function' && ctMeltUnit({ items: (function () { let o = {}; o[k] = 1; return o; })() })) return true; } catch (e) { }
                return false;
            };
            let moldRow = ''; if (S.mold && typeof CT_SHAPE !== 'undefined' && CT_SHAPE[S.mold.s]) { let mk = 'mold_' + S.mold.s + (S.mold.f ? '_f' : ''); moldRow = indRow(indName(mk) + '，在出料槽里' + (S.mold.part ? '，' + indName(S.mold.part) : ''), '<button style="' + IND_BTN + '" onclick="ctMoldOut(); indPanelStove()">拿出来</button>'); }   // 模具在槽里的样子，取出走普通的拿出来
            let put = moldRow + Object.keys(ind.bag).filter(function (k) { return !indNotForStove(k) && (!IND_STOVE_USEFUL || wanted(k)); }).map(function (k) {
                return indRow(indName(k) + ' × ' + ind.bag[k], indPutOpts('stove', 0, k, '放进去炼', '全放进去炼', '放进去炼'));
            }).join('') || (moldRow ? '' : '<div style="color:#999;padding:6px 0;">背包里没有能放的东西</div>');
            return '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">' + D.name + '</div><div style="line-height:1.7;">' + st + '</div><div>' + fire + '</div>' +
                '<div style="margin-top:6px;">锅里：' + on + '<br>做好的：' + out + '<br>出料槽：' + spt + '</div>' +
                '<div style="margin-top:6px;font-weight:bold;">燃料　烧火用的　<button style="' + IND_BTN + 'background:#8d6e63;" onclick="indStoveFuelOut()">取出燃料</button></div>' + fuelRows +
                '<div style="margin-top:6px;font-weight:bold;">炉料　要炼要烤要烧的，煤木炭焦炭放这里是还原剂　<button style="' + IND_BTN + 'background:#00838f;" onclick="indStoveFill()">放满一炉</button></div>' + put +
                '<div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + 'background:#2e7d32;" onclick="indStoveTakeAll()">全部拿出来</button><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>';
        }
        function indPanelStove(id) { if (!ind) return; let cid = id !== undefined ? id : ind.cookId; ind.cookId = cid; indPanelShow('stove', indStoveHtml()); ind.cookId = cid; }
        function indPanelCook(id) { indPanelStove(id); }

        // ── 配方查询：搜一样东西，看它怎么做、能做什么 ──
        function indCookWhere(r) {
            let names = Object.keys(IND_COOK).filter(function (ty) { return indCookAllowed(r, indCookK(ty)); })
                .map(function (ty) { return IND_COOK[ty].name; });
            return names.join('、') + ' ' + r.minT + '°C 以上，' + r.time + ' 秒';
        }
        function indBookLines() {
            let L = [];
            IND_RECIPES.forEach(function (r) {
                if (!indCookAllowed(r)) return;
                L.push({ ins: Object.keys(r.in), outs: Object.keys(r.out), red: ['charcoal', 'coal', 'char'].some(function (q) { return r.in[q]; }) && Object.keys(r.in).some(function (q) { return /^ore_/.test(q); }), txt: Object.keys(r.in).map(function (k) { return indName(k, true) + (IND_CONT_BASES.indexOf(k) >= 0 ? '，要能上火的容器装的' : '') + '×' + r.in[k]; }).join(' + ') + ' → ' + Object.keys(r.out).map(function (k) { return (k === 'bucket' ? '空容器，陶罐有 1/10 碎掉' : indName(k, true)) + '×' + r.out[k]; }).join(' + '), where: indCookWhere(r) + (r.burnT ? '，超过 ' + r.burnT + '°C 会烧焦' : '') });
            });
            IND_CRAFT.forEach(function (r) {
                if (!indCraftShow(r)) return;
                let out = r.gh ? '暖棚' : r.glass ? '玻璃暖棚' : r.pot ? '黄铜大锅' : indName(r.out);
                L.push({ ins: Object.keys(r.in), outs: r.out ? [r.out] : [], name: out, txt: Object.keys(r.in).map(function (k) { return indName(k) + '×' + r.in[k]; }).join(' + ') + ' → ' + out + (r.n > 1 ? '×' + r.n : ''), where: '工作台' + (r.need ? '，身上要有' + (r.need === 'hammer' ? '锤子' : indName(r.need)) : '') });
            });
            if (indHard()) {   // 压力：不在 IND_RECIPES / IND_CRAFT 里的做法
                IND_EL_RECIPES.forEach(function (r) { L.push({ ins: Object.keys(r.in), outs: Object.keys(r.out), name: r.name, txt: r.name + '：' + Object.keys(r.in).map(function (k) { return indName(k, true) + ' ×' + r.in[k]; }).join(' + ') + ' → ' + Object.keys(r.out).map(function (k) { return indName(k, true) + ' ×' + r.out[k]; }).join(' + '), where: '电解槽，' + r.minV + ' V 以上' + (r.molten ? '，旁边 3 米内 ' + r.molten + '°C 以上' : '') }); });
                L.push({ ins: ['b_h2', 'b_o2', 'b_cl2', 'b_co2', 'cyl'], outs: ['cyl'], txt: '气瓶 + 钢瓶 → 装了气的钢瓶，每 ' + IND_COMP_TIME + ' 秒压 1 瓶，最多 ' + IND_CYL_CAP + ' 份，压力 = 份数 × ，温度 + 273 ÷ 293', where: '压缩机，12 V，有活干时每秒 3 U' });
                L.push({ ins: ['cyl', 'b_co2'], outs: ['dry_ice'], txt: '液态二氧化碳钢瓶，20°C 超过 ' + IND_CYL_LIQ + ' 个大气压→ 干冰，每 10 份一块', where: '拿着按 Q' });
                L.push({ ins: IND_CARBON.concat(['diamond']), outs: ['diamond'], txt: '碳×5，木炭、煤、焦炭，→ 钻石×1', where: '压力机，24 V，旁边 3 米内 ' + IND_PRESS_T + '°C 以上的灶台，通电 ' + IND_PRESS_TIME + ' 秒，有活干时每秒 6 U' });
            }
            Object.keys(IND_CROPS).forEach(function (k) {
                let C = IND_CROPS[k];
                L.push({ ins: ['seed_' + k], outs: [k, 'seed_' + k], txt: indName('seed_' + k) + ' → ' + C.name + ' + 种子', where: '农田，' + C.grow + ' 秒，' + C.s.map(function (i) { return IND_SEASONS[i].name; }).join('') + '天长' });
            });
            return L.concat(wdBookLines());
        }
        // 搜索的别名：搜"鼓风"要搜到风箱、扇子、电动鼓风机（作者 11-19）
        const IND_SEARCH_ALIAS = { '鼓风': ['bellows', 'fan', 'dev_blower'], '吹风': ['bellows', 'fan', 'dev_blower'] };
        function indAliasHit(q, k) { let a = IND_SEARCH_ALIAS[q]; return !!a && a.indexOf(k) >= 0; }
        function indRecipeQuery(s) { return s.trim().replace(/稿/g, '镐').replace(/锤子/g, '锤'); }
        function indRecipeMatches(query, k) { return indRecipeQuery(indName(k)).includes(query) || indAliasHit(query, k); }
        function indPanelBook(q) {
            if (!ind) return;
            q = q || '';
            let query = indRecipeQuery(q);
            let L = indBookLines().filter(function (l) {
                if (!query) return true;
                return indRecipeQuery(l.name || '').includes(query) || l.ins.concat(l.outs).some(function (k) { return indRecipeMatches(query, k); });
            });
            let rows = L.map(function (l) { return '<div style="padding:4px 0;border-bottom:1px solid #eee;"><div>' + l.txt + '</div><small style="color:#888">' + l.where + (l.red ? '　煤、木炭、焦炭在这里是还原剂，不是燃料' : '') + '</small></div>'; }).join('') || '<div style="color:#999;padding:8px 0;">没找到</div>';
            indPanelShow('book', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">配方</div>' +
                '<input id="ind-book-q" value="' + chatEscape(q) + '" placeholder="搜东西，比如：铁" style="width:100%;box-sizing:border-box;padding:6px;font-size:15px;margin-bottom:6px;" oninput="indBookSearch(this.value)">' +
                (typeof bkChainHtml === 'function' ? bkChainHtml(q) : '') + '<div id="ind-book-list">' + rows + '</div><div style="margin-top:8px;text-align:right;"><button style="' + IND_BTN + '" onclick="indPanelClose()">关上</button></div>');
            let inp = document.getElementById('ind-book-q'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        }
        function indBookSearch(q) { indPanelBook(q); }

        // ── 键盘、界面 ──
        const IND_KEYMAP = { w: 'w', a: 'a', s: 's', d: 'd', arrowup: 'w', arrowleft: 'a', arrowdown: 's', arrowright: 'd' };
        // Esc：一次关掉所有开着的东西（作者 11-19，改了 11-13 一次关一层的规矩）。销毁确认关掉算取消
        function indCloseAll() {
            if (!ind) return false;
            let any = false;
            if (ind.trashAsk) { indTrashAnswer(false); any = true; }
            if (ind.carve) { ctCarveExit(); any = true; }
            if (document.getElementById('ind-moonpick') && typeof indMoonPickClose === 'function') { indMoonPickClose(); any = true; }   // 月球选落点界面 Esc 也关（测试员 11-20）
            if (indCancelWire()) any = true;
            if (ind.panel) { indPanelClose(); any = true; }
            try { let m = document.getElementById('sys-modal'); if (m && !m.classList.contains('hidden') && typeof sysModalCloseNormal === 'function') { sysModalCloseNormal(); any = true; } } catch (x) { }
            try { let a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) a.blur(); } catch (x) { }
            return any;
        }
        function indKeyDown(e) {
            if (!ind || ind.over || ind.dead || ind.tutOpen) return;
            let t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') { if ((e.key || '') === 'Escape' && !e.repeat) { try { e.target.blur(); } catch (x) { } e.preventDefault(); indCloseAll(); } return; }   // 输入框里按 Esc：输入框和所有窗口一起关（作者 11-19 改了一次关一层）
            let k = (e.key || '').toLowerCase();
            if (ind.trashAsk) { if (!e.repeat && k === 'escape') indCloseAll(); e.preventDefault(); return; }   // 销毁确认开着：Esc 一次全关，确认算取消，别的键不管用
            if (ind.paused) { if (!e.repeat && (k === 'p' || k === 'escape')) indResume(); e.preventDefault(); return; }
            if (ind.relockWait && k !== 'escape' && !ind.panel) indRelock();   // 任务 140：Esc 关面板 Chrome 不让立刻锁，下一次按键补锁
            if (k === 'p' && !e.repeat && !ind.panel) { indPause(); return; }
            if (k === ' ' && ind.carve && !ind.panel) { e.preventDefault(); if (!e.repeat) ctHit(); return; }   // 雕模具：红区按空格（任务 95）
            if (IND_KEYMAP[k]) { ind.k[IND_KEYMAP[k]] = true; e.preventDefault(); return; }
            if (k === ' ') { ind.k.jump = true; e.preventDefault(); return; }
            if (k === 'shift') { ind.k.run = true; return; }
            if (e.repeat) return;
            if (k === 'escape') { indCloseAll(); return; }   // 作者 11-19：Esc 一次关掉所有窗口（面板、弹窗、确认框、雕模具、连线、输入框），不再一层一层关
            if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (ind.undo && Date.now() < ind.undo.until && !((ind.ustack || []).length && ind.ustack[ind.ustack.length - 1].t > ind.undo.until - IND_UNDO_MS)) indUndo(); else indUndoStep(); return; }   // Ctrl+Z 撤销最近一步
            if (k === 'tab') { e.preventDefault(); if (typeof rkProgToggle === 'function') rkProgToggle(); return; }   // 进度表（火箭，19-industry-launch.js）
            if (k === 'z' && !e.ctrlKey && !e.metaKey) { spCycle(); return; }   // 倍速（任务 144）；11-19 起面板开着也管用，输入框里打字不触发（上面已经挡掉）
            if (k === 'm' && (!ind.panel || ind.panel === 'map')) { wdMapToggle(); return; }
            if (k === 't' && e.shiftKey && !e.ctrlKey && !e.metaKey) { if (typeof indPanelGrab === 'function') indPanelGrab(); return; }   // Shift+T 自取材料，设置里的开关没开就什么也不做（19-industry-grab.js）
            if (k === 'c' && !e.ctrlKey && !e.metaKey && (!ind.panel || ind.panel === 'book')) { if (ind.panel) indPanelClose(); else indPanelBook(''); return; }   // 任务 126：C 配方查询，只能看，不能合成
            if (k === 't' && !e.shiftKey && !e.ctrlKey && !e.metaKey && (!ind.panel || ind.panel === 'elems')) { if (ind.panel) indPanelClose(); else indPanelElems(); return; }   // T 元素表
            if (k === 'h' && !e.ctrlKey && !e.metaKey && (!ind.panel || ind.panel === 'ach' || ind.panel === 'achw')) { if (ind.panel) indPanelClose(); else if (ind.wildMode) axPanel('wild'); else achPanel(); return; }   // H 成就
            if (k === 'j' && !ind.panel) { srToggleAim(); return; }   // 任务 152：切并联串联
            if (k === 'v' && !ind.panel) { ckKick(); return; }   // 踹炉子（硬核）
            if (k === 'q' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); indTrashHand(); return; }   // Ctrl+Q：销毁手上那一格（5 秒能撤销）
            if ((k === 'b' || k === 'e') && (!ind.panel || ind.panel === 'bag')) { if (ind.panel) indPanelClose(); else indPanelBag(); return; }   // E 和 B 开同一个背包面板（任务 17）
            if (ind.panel) return;
            if (k === 'q' || k === 'g') indDrop(); else if (k === 'f') indAction(); else if (k === 'r') indUse();   // E 不再是左键动作（任务 17）
            else if (/^[0-9]$/.test(k)) ind.selIdx = k === '0' ? 9 : +k - 1;   // 快捷栏 1～9、0 是第 10 格
        }
        function indKeyUp(e) {
            if (!ind) return;
            let k = (e.key || '').toLowerCase();
            if (IND_KEYMAP[k]) ind.k[IND_KEYMAP[k]] = false; else if (k === ' ') ind.k.jump = false; else if (k === 'shift') ind.k.run = false;
        }
        // 触屏的万能点（作者 11-20）：右半屏短点一下（不拖）= 左键动作，对着准星指的东西自动判断，能交互就交互，不能就挖、砍、打、放、拿；
        // 按住不动 0.35 秒 = 一直挖（跟按住左键一样）；拖动是转视角，不算点；左半屏是摇杆；按钮、面板、教程上的点不穿透。有歧义用"换动作"按钮（右键），不做双击。
        let IND_TAP = null; const IND_TAP_MS = { hold: 350, tap: 260 };   // 按住多久算按住、多短算点（冒烟机器慢，测试里会放宽）
        function indTapOk(el) { return !(el && el.closest && el.closest('button, input, select, textarea, #ind-panel, #sys-modal, #ind-bag, #ind-toprow, #ind-actrow, .joystick-zone, #tut-cards, #ind-end, #ind-count, #ind-moonpick, #ind-carve, #ind-undo, #ind-hud .ind-hot')); }
        function indTapOn() { return !!ind && !ind.over && !ind.dead && !ind.paused && !ind.tutOpen && !ind.panel && !ind.carve; }   // 只有触屏才有 touch 事件，不用看 gState.control
        function indTapStart(e) {
            if (!indTapOn() || IND_TAP) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                if (t.clientX < window.innerWidth / 2 || !indTapOk(t.target)) continue;
                let T = IND_TAP = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now(), moved: false, hold: false };
                T.timer = setTimeout(function () { if (IND_TAP === T && !T.moved && indTapOn()) { T.hold = true; indAction(); indDigHoldStart(); } }, IND_TAP_MS.hold);
                return;
            }
        }
        function indTapMove(e) {
            if (!IND_TAP) return;
            for (let i = 0; i < e.changedTouches.length; i++) { let t = e.changedTouches[i]; if (t.identifier === IND_TAP.id && Math.hypot(t.clientX - IND_TAP.x, t.clientY - IND_TAP.y) > 14) { IND_TAP.moved = true; clearTimeout(IND_TAP.timer); if (IND_TAP.hold) { IND_TAP.hold = false; indDigStop(); } } }
        }
        function indTapEnd(e) {
            if (!IND_TAP) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i]; if (t.identifier !== IND_TAP.id) continue;
                let T = IND_TAP; IND_TAP = null; clearTimeout(T.timer);
                if (T.hold) { indDigStop(); return; }
                if (!T.moved && performance.now() - T.t < IND_TAP_MS.tap && indTapOn()) indAction();
                return;
            }
        }
        function indBindKeys() { window.addEventListener('keydown', indKeyDown); window.addEventListener('keyup', indKeyUp); window.addEventListener('wheel', indWheel, { passive: true }); document.addEventListener('touchstart', indTapStart, { passive: true }); document.addEventListener('touchmove', indTapMove, { passive: true }); document.addEventListener('touchend', indTapEnd, { passive: true }); document.addEventListener('touchcancel', indTapEnd, { passive: true }); }
        function indUnbindKeys() { window.removeEventListener('keydown', indKeyDown); window.removeEventListener('keyup', indKeyUp); window.removeEventListener('wheel', indWheel); document.removeEventListener('touchstart', indTapStart); document.removeEventListener('touchmove', indTapMove); document.removeEventListener('touchend', indTapEnd); document.removeEventListener('touchcancel', indTapEnd); IND_TAP = null; }
        // 鼠标滚轮：只在快捷栏 10 格里转（任务 17）；开着面板不转
        function indWheel(e) { if (!ind || ind.over || ind.paused || ind.panel || !e.deltaY) return; let n = Math.max(1, Math.min(IND_HOTBAR, indSlots().length)); ind.selIdx = ((Math.min(ind.selIdx, n - 1) + (e.deltaY > 0 ? 1 : -1)) % n + n) % n; }
        // 跑：点一下开、再点一下关，不用同时按着（触屏只有点和按钮，作者 11-20）；键盘 Shift 还是按着跑
        function indRunToggle() { if (!ind) return; ind.runLock = !ind.runLock; indHudUpdate(); }
        function indHold(dir, on) { if (!ind) return; ind.k[dir] = !!on; if (dir === 'jump' && on) ind.jumpQ = 0.15; }   // 触屏点一下很短，按下后至少算按着 0.15 秒，不然一帧没赶上就没跳
        function indBuildHud() {
            // 窗口窄时顶上一排按钮换行、缩小，不压住左边的状态栏
            if (!document.getElementById('ind-narrow-css')) { let st = document.createElement('style'); st.id = 'ind-narrow-css'; st.textContent = '#ind-toprow{display:flex;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 300px);}#ind-toprow button{margin:2px!important;}@media (max-width:1100px){#ind-toprow button{font-size:13px!important;padding:6px 9px!important;}}@media (max-width:700px){#ind-toprow{max-width:calc(100vw - 16px);}#ind-status{font-size:12px!important;}}'; document.head.appendChild(st); }
            if (!document.getElementById('ind-touch-css')) { let st = document.createElement('style'); st.id = 'ind-touch-css'; st.textContent = 'body.ind-touch #ind-hud button,body.ind-touch #ind-panel button,body.ind-touch #ind-pause button,body.ind-touch #ind-trash-ask button,body.ind-touch #tut-cards button,body.ind-touch #ind-end button,body.ind-touch #ind-carve button{min-height:44px!important;min-width:44px!important;touch-action:manipulation;}body.ind-touch #ind-hud button{padding:7px 14px!important;font-size:15px!important;}body.ind-touch .ind-x{width:44px!important;height:44px!important;}body.ind-touch #ind-bottom{width:min(98vw,880px)!important;}body.ind-touch #ind-actrow,body.ind-touch #ind-toprow{scale:var(--pad-scale,1);opacity:var(--pad-alpha,1);display:flex;flex-wrap:wrap;}body.ind-touch #ind-toprow{justify-content:flex-end;max-width:calc((100vw - 360px) / var(--pad-scale,1));}body.ind-touch #ind-actrow{justify-content:center;max-width:calc(100% / var(--pad-scale,1));margin-left:auto;margin-right:auto;}'; document.head.appendChild(st); }
            let n = document.createElement('div'); n.id = 'ind-night';
            n.style.cssText = 'position:fixed;inset:0;z-index:39;pointer-events:none;background:#0a1030;opacity:0;';
            document.body.appendChild(n);
            let rd = document.createElement('div'); rd.id = 'ind-red';
            rd.style.cssText = 'position:fixed;inset:0;z-index:41;pointer-events:none;opacity:0;box-shadow:inset 0 0 140px 50px rgba(229,57,53,.85);';
            document.body.appendChild(rd);
            if (!document.getElementById('ind-style')) { let st = document.createElement('style'); st.id = 'ind-style'; st.textContent = '@keyframes indblink{50%{opacity:.25}}.ind-low{animation:indblink .6s infinite}'; document.head.appendChild(st); }
            let d = document.createElement('div'); d.id = 'ind-hud';
            d.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;font-family:"Microsoft YaHei",sans-serif;color:#222;';
            d.innerHTML =
                '<div style="position:absolute;left:8px;top:8px;"><div id="ind-status" style="background:rgba(255,255,255,.92);padding:7px 12px;border-radius:8px;font-size:14px;font-weight:bold;line-height:1.55;"></div>' +
                '<div id="ind-wear" style="margin-top:4px;background:rgba(255,255,255,.92);padding:4px 10px;border-radius:8px;font-size:13px;pointer-events:auto;"></div></div>' +
                '<div id="ind-toprow" style="position:absolute;right:8px;top:8px;pointer-events:auto;transform-origin:100% 0;"><button id="ind-btn-book" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="indPanelBook(\'\')">配方　C</button><button id="ind-btn-bag" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="if (ind && !ind.paused) { if (ind.panel === \'bag\') indPanelClose(); else indPanelBag(); }">背包</button><button id="ind-btn-up" style="' + IND_BTN + 'background:#e65100;font-size:16px;padding:10px 14px;display:none;" onclick="indAskHard()">升级成硬核</button><button id="ind-btn-map" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="if (ind && !ind.paused) wdMapToggle()">地图</button><button id="ind-btn-speed" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="spCycle()">倍速 ×1　Z</button><button id="ind-btn-elems" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="indPanelElems()">元素表　T</button><button id="ind-btn-prog" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="rkProgToggle()">进度　Tab</button><button id="ind-btn-ach" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="ind.wildMode ? axPanel(\'wild\') : achPanel()">成就　H</button><button id="ind-btn-undo" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;opacity:.45;" onclick="if (ind && !ind.paused) { if (ind.undo && Date.now() < ind.undo.until) indUndo(); else indUndoStep(); }">撤销　Ctrl+Z</button><button id="ind-btn-pause" style="' + IND_BTN + 'font-size:16px;padding:10px 14px;" onclick="indPause()">暂停</button><button id="ind-btn-exit" style="' + IND_BTN + 'background:#d84315;font-size:18px;padding:10px 16px;" onclick="indExit()">返回大厅</button></div>' +
                '<div id="ind-hint" style="position:fixed;left:50%;top:6px;transform:translateX(-50%);max-width:70vw;color:#fff;padding:3px 12px;font-size:15px;line-height:1.35;white-space:nowrap;text-align:center;text-shadow:0 0 4px #000,0 0 4px #000;background:rgba(0,0,0,.28);border-radius:8px;pointer-events:none;z-index:6;"></div>' +
                '<div id="ind-cross" style="position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.7);pointer-events:none;z-index:6;"></div>' +
                '<div style="position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #000;"></div>' +
                '<div id="ind-bottom" style="position:absolute;left:50%;bottom:6px;transform:translateX(-50%);width:min(96vw,720px);text-align:center;pointer-events:auto;">' +
                '<div style="display:flex;align-items:stretch;gap:4px;"><div id="ind-bag" style="flex:1;background:rgba(255,255,255,.92);border-radius:8px;padding:4px;min-height:34px;font-size:14px;"></div><button id="ind-btn-bag2" style="' + IND_BTN + 'margin:0;font-size:15px;" onclick="if (ind && !ind.paused) { if (ind.panel === \'bag\') indPanelClose(); else indPanelBag(); }">背包　E</button></div>' +
                '<div id="ind-actrow" style="margin-top:2px;transform-origin:50% 100%;"><button id="ind-btn-act" style="' + IND_BTN + '" onpointerdown="indActDown()" onpointerup="indDigStop()" onpointerleave="indDigStop()" onpointercancel="indDigStop()" onclick="indActClick()">左键动作</button><button id="ind-btn-use" style="' + IND_BTN + '" onpointerdown="indRightDown()" onpointerup="indRightUp()" onpointercancel="indRightUp()">右键</button><button id="ind-btn-put" style="' + IND_BTN + '" onclick="indDrop()">放下　Q</button><button id="ind-btn-pickall" style="' + IND_BTN + 'display:none;background:#2e7d32;" onclick="indPickAllNear()">全捡</button><button id="ind-btn-ser" style="' + IND_BTN + 'display:none;background:#00838f;" onclick="srToggleAim()">接法</button><button id="ind-btn-kick" style="' + IND_BTN + 'display:none;" onclick="ckKick()">踹炉子　V</button><button id="ind-btn-unwire" style="' + IND_BTN + 'display:none;background:#455a64;" onclick="indCancelWire()">取消连线　Esc</button>' +
                '<button style="' + IND_BTN + '" ontouchstart="event.preventDefault();indHold(\'jump\',true)" ontouchend="indHold(\'jump\',false)" onmousedown="indHold(\'jump\',true)" onmouseup="indHold(\'jump\',false)">跳</button>' +
                '<button id="ind-btn-run" style="' + IND_BTN + '" onclick="indRunToggle()">跑　Shift</button></div></div>';
            document.body.appendChild(d);
        }
        function indBar(name, v, col) {
            return '<span style="display:inline-block;margin-right:8px;">' + name + ' <span style="display:inline-block;width:46px;height:8px;background:#ddd;border-radius:4px;vertical-align:middle;overflow:hidden;"><span style="display:block;height:100%;width:' + Math.round(Math.max(0, Math.min(100, v))) + '%;background:' + (v <= 15 ? '#e53935' : col) + ';"></span></span> ' + Math.round(v) + '</span>';
        }
        function indHudUpdate() {
            let R = ind; if (!R || R.over) return;
            let sec = Math.floor(R.t), tick = sec !== R.panelSec; if (tick) R.panelSec = sec;   // 面板每秒刷新一次：按整秒变没变算，帧率低也不会漏（原来是 t % 1 < 0.21，一帧超过 0.2 秒会一直跳过）
            if (R.panel === 'stove' && (R.panelDirty || tick)) { let p = document.getElementById('ind-panel'); if (p) { indPanelSet(p, indStoveHtml()); R.panelDirty = false; } }
            if (R.panel === 'el' && (R.panelDirty || tick)) { let p = document.getElementById('ind-panel'), d = indDev(R.panelEl); if (p && d) { indPanelSet(p, indElHtml(d)); R.panelDirty = false; } }
            if (IND_DEV_HTML[R.panel] && (R.panelDirty || tick)) { let p = document.getElementById('ind-panel'), d = indDev(R.panelEl); if (p && d) { indPanelSet(p, IND_DEV_HTML[R.panel](d)); R.panelDirty = false; } }
            if ((R.panel === 'comp' || R.panel === 'press') && (R.panelDirty || tick)) { let p = document.getElementById('ind-panel'), d = indDev(R.panelEl); if (p && d) { indPanelSet(p, R.panel === 'comp' ? indCompHtml(d) : indPressHtml(d)); R.panelDirty = false; } }
            wdCompassTick(); if (R.panel === 'map') wdMapDraw();   // 指南针、地图（19-industry-world.js）
            { let rb = document.getElementById('ind-btn-run'); if (rb) { rb.textContent = R.runLock ? '跑　开' : '跑　Shift'; rb.style.background = R.runLock ? '#2e7d32' : '#455a64'; }
              if (!R.aimT || R.t - R.aimT > 0.2 || R.t < R.aimT) { R.aimT = R.t; if (typeof indTouchHud === 'function') indTouchHud(); let ab = document.getElementById('ind-btn-act'); if (ab) { let on = false; try { on = !R.panel && !!indAim(); } catch (e) { } ab.style.background = on ? '#2e7d32' : '#455a64'; } }
              if (!R.pickT || R.t - R.pickT > 0.3 || R.t < R.pickT) { R.pickT = R.t; let pb = document.getElementById('ind-btn-pickall'); if (pb) { let n = 0; try { n = indGroundNear().length; } catch (e) { } pb.style.display = n >= 2 ? '' : 'none'; } }
              document.body.classList.toggle('ind-touch', gState.control === 'pad'); }   // 靠近能动的东西时左键动作亮绿；触屏时按钮放大，跟着手柄大小和透明度设置
            let kb2 = document.getElementById('ind-btn-kick'); if (kb2) kb2.style.display = R.base.rule === 'hard' && R.where === 'base' ? '' : 'none';
            if (R.panel === 'bench') { let sig = JSON.stringify(R.bag); if (sig !== R.benchSig) { R.benchSig = sig; indPanelBench(); } }   // 任务 103：背包变了，工作台的排序跟着变
            { let uw = document.getElementById('ind-btn-unwire'); if (uw) uw.style.display = R.wirePend || R.sigPend ? '' : 'none'; }
            let upb = document.getElementById('ind-btn-up'); if (upb) upb.style.display = R.base.rule === 'casual' && !IND_SLOT ? '' : 'none';
            let S = R.base.surv, rule = R.wildMode ? '荒野' : R.base.rule === 'hard' ? '硬核' : R.base.rule === 'casual' ? '悠闲' : '未选';
            let st = indClockTxt() + (indIsNight() ? '，夜里' : '') + '　' + indSeasonTxt() + '　' + rule + '<br>';
            st += (indHard() ? (S.hp < 30 ? '<span class="ind-low">' + indBar('血', S.hp, '#e53935') + '</span>' : indBar('血', S.hp, '#e53935')) : '') + indBar('饱食', S.food, '#fb8c00') + indBar('口渴', S.water, '#039be5') + '<br>' + indBar('精力', S.energy, '#8e24aa') + indBar('体力', R.stam, '#43a047') + (R.where === 'trip' && R.deepSt && !R.onRaft ? '<b style="color:#0277bd">游泳中</b>' : '');
            let tc = S.temp < indChillT() ? '#1565c0' : S.temp > indSweatT() ? '#c62828' : '#2e7d32';
            st += '<br>体温 <b style="color:' + tc + '">' + S.temp.toFixed(1) + '°C</b>　气温 ' + (indOnMoon() ? '—' : Math.round(indAirTemp()) + '°C') + '　保暖 ' + indWarmth();
            if (indNearHeat() && S.temp < 37) st += '　<b style="color:#e65100">取暖中</b>';
            if (R.guardT > 0) st += '<br><b style="color:#2e7d32">出生保护 ' + Math.ceil(R.guardT) + ' 秒：先去吃喝、取暖</b>';
            if (S.temp < indChillT()) st += '　<b style="color:#1565c0">冷得发抖</b>'; else if (S.temp > indSweatT()) st += '　<b style="color:#c62828">热得冒汗</b>';
            if (indHard() && S.hp < 30 && R.hurt) {
                let tags = {}; R.hurt.rec.forEach(function (r) { if (R.t - r.t <= 1.5) tags[IND_HURT[r.key].tag] = 1; });
                if (Object.keys(tags).length) st += '<br><b style="color:#e53935">正在掉血：' + Object.keys(tags).join('、') + '</b>';
            }
            if (R.inGas) st += '<br><b style="color:#c62828">' + (indHard() ? '中毒' : R.inGas + '，悠闲不扣血') + '</b>';
            if (R.sickT > 0) st += '<br><b style="color:#c62828">拉肚子 ' + Math.ceil(R.sickT) + ' 秒</b>';
            if (indSlow()) st += '<br><b style="color:#c62828">' + (S.energy <= 0 ? '累得走不动' : '饿得/渴得走不动') + '</b>';
            if (R.where === 'base') st += '<br>基地　远征过 ' + R.base.trips + ' 次';
            else {
                let bm = IND_BIOMES[indBiome(R.map, R.p.x, R.p.z)].name;
                let near = R.exits.reduce(function (a, e) { let dd = Math.hypot(R.p.x - e.x, R.p.z - e.z); return dd < a ? dd : a; }, 1e9);
                st += '<br>' + (R.wildMode ? '荒野　' + bm + indBaseTxt() + wlHudTxt() : R.map && R.map.moon ? '月球　' + bm + indBaseTxt() : '远征　' + bm + '　最近的撤离点 ' + Math.round(near) + ' 米') + (R.exitT > 0 ? '　<b style="color:#2e7d32">撤离中 ' + Math.ceil(IND_T.extract - R.exitT) + '</b>' : '');
            }
            if (R.cave) st += '<br>' + cvHint();   // 矿洞（任务 66）
            { let mh = mbHud(); if (mh) st += '<br>' + mh; }   // 刀盾耐久（任务 70）
            { let fh = fiHud(); if (fh) st += '<br>' + fh; }   // 钻木取火、火种、打火机
            if (R.peel) st += '<br>' + wdPeelTxt();
            if (R.shear) st += '<br>剪羊毛 ' + Math.min(99, Math.floor(R.shear.t / IND_SHEAR_T * 100)) + '%' + (tlKind(indSel()) === 'shears' ? '' : '　<b style="color:#c62828">停着：拿上剪刀</b>');
            let SL = indSlots(), sel = indSel(), bag = '';
            for (let i = 0; i < IND_HOTBAR; i++) {   // 快捷栏：背包前 10 格（任务 17），方格上写 1～9、0
                let it = SL[i], lab = '<b style="position:absolute;left:3px;top:1px;font-size:11px;color:#777;">' + (i === 9 ? 0 : i + 1) + '</b>';
                let box = 'position:relative;display:inline-block;vertical-align:top;width:66px;height:46px;margin:1px;padding:14px 2px 0;box-sizing:border-box;border-radius:6px;font-size:11px;line-height:1.2;text-align:center;overflow:hidden;';
                if (!it) { bag += '<span class="ind-hot" style="' + box + 'border:2px dashed #e0e0e0;color:#ccc;">' + lab + '</span>'; continue; }
                let on = i === ind.selIdx, hotS = IND_ITEMS[it.k].hot ? Math.ceil(ind.hotT && ind.hotT[it.k] !== undefined ? ind.hotT[it.k] : IND_HOT_COOL) : 0;
                bag += '<span class="ind-hot" onclick="ind.selIdx=' + i + '" style="' + box + 'cursor:pointer;border:2px solid ' + (on ? '#5e35b1' : hotS ? '#c62828' : '#cfd8dc') + ';background:' + (hotS ? '#ffcdd2;color:#b71c1c' : on ? '#ede7f6' : '#fff') + ';">' + lab + indIconImg(it.k, 32) + indName(it.k) + (hotS ? '<br>烫 ' + hotS + ' 秒' : '') + '<b class="ind-cnt" style="position:absolute;right:2px;bottom:3px;font-size:12px;line-height:1;padding:1px 4px;border-radius:7px;background:rgba(55,71,79,.88);color:#fff;">×' + it.n + '</b>' + indDuraBar(it.k, i, SL, true) + '</span>';   // 数量放右下角，格子装不下图标加名字再加数量，写在文字里会被裁掉
            }
            indBagWatch();
            { let free = indBagSlots() - SL.length, warn = free <= 2;   // 任务 110：背包只剩 2 格以内变橙色，满了写红字
              if (SL.length > IND_HOTBAR || warn) bag += '<span id="ind-bag-free" style="display:inline-block;vertical-align:top;margin:1px 4px;font-size:12px;color:' + (free <= 0 ? '#e53935;font-weight:bold' : warn ? '#ef6c00;font-weight:bold' : '#888') + ';line-height:46px;">' + (SL.length > IND_HOTBAR ? '还有 ' + (SL.length - IND_HOTBAR) + ' 格，E' : '') + (free <= 0 ? '　背包满了' : warn ? '　只剩 ' + free + ' 格空' : '') + '</span>'; }
            let a = indAim(), hint = '';
            indUpdatePickupLabel(a);
            let rh = R.rh && !R.rh.done ? R.rh : null;
            if (R.ch) hint = R.ch.label + ' ' + Math.min(99, Math.floor(R.ch.t / R.ch.need * 100)) + '%<br><small>站着别动</small>';
            else if (rh) hint = '收起' + indFurnName(rh.f.ty, rh.f.o) + ' ' + Math.min(99, Math.floor(rh.t / IND_PICK_HOLD * 100)) + '%';
            else if (a && a.kind === 'node') { hint = wdNodeHint(a.o); if (indNodeFull(a.o)) hint = hint.replace(/左键：(挖|采集|敲|砍)[^<]*/, IND_FULL_TXT); }
            else if (R.onRaft) hint = '木筏<br><small>左键：下筏，水上 2 倍速，不能上岸</small>';
            else if (a && a.kind === 'raft') hint = '木筏<br><small>左键：上去</small>';
            else if (a && a.kind === 'bomb') hint = a.o.t >= 0 ? '原子弹：' + Math.ceil(a.o.t) + ' 秒后爆炸，半径 40 米<br><small>左键：拆掉</small>' : '原子弹<br><small>左键：启动，30 秒后爆炸，半径 40 米，　长按右键：收起</small>';
            else if (a && a.kind === 'item') hint = indName(a.o.k) + '<br><small>' + (indFits(ind.bag, indBagSlots(), a.o.k, 1) <= 0 ? IND_FULL_TXT : '左键：拿') + '</small>' + (typeof bkHowShort === 'function' && indHard() && bkHowShort(a.o.k) ? '<br><small style="color:#bbb">' + bkHowShort(a.o.k) + '</small>' : '');
            else if (a && a.kind === 'crop') { let C = IND_CROPS[a.o.k], ripe = indCropRipe(a.o); hint = C.name + (ripe ? '，熟了' : ' ' + Math.floor(a.o.g / C.grow * 100) + '%' + (!indCropSeasonOK(a.o) ? '　这个季节不长' : a.o.wet > R.base.clock ? '' : '　没浇水') + (a.o.fert ? '　施过肥了' : '')) + '<br><small>' + (ripe ? '左键：收' : '拿着水右键：浇水　拿草木灰或硝石右键：施肥') + '</small>'; }
            else if (a && a.kind === 'fire') hint = a.o.fuel > 0 ? '篝火 还能烧 ' + Math.ceil(a.o.fuel) + ' 秒<br><small>拿着木头，左键：加柴</small>' : '篝火<br><small style="color:#ff8a65">没柴了，左键加木头</small>';   // 任务 116
            else if (a && a.kind === 'door') hint = IND_HOUSE[a.o.ty].name + '的门，' + (a.o.open ? '开着' : '关着') + '<br><small>左键：' + (a.o.open ? '关门' : '开门') + '　长按右键：收起房子</small>';
            else if (a && a.kind === 'house') hint = IND_HOUSE[a.o.ty].name + '<br><small>' + (indHouseHas(a.o) ? '里面有东西，先搬出来才能收' : '长按右键：收起') + '</small>';
            else if (a && a.kind === 'bench') hint = '工作台<br><small>左键：打开　长按右键：收起</small>';
            else if (a && a.kind === 'tile') hint = '空农田<br><small>拿种子，左键：种　长按右键：收回</small>';
            else if (a && a.kind === 'funnel') hint = CK_FUNNEL[a.o.C.funnel.ty].name + '　油 ' + Math.round(a.o.C.funnel.oil) + ' / ' + CK.funnelCap + '<br><small>拿装了油的桶右键：倒进去　长按右键：收起，空的才行</small>';
            else if (a && a.kind === 'spout') hint = ckSpoutDef(a.o.C).name + ' ' + (a.o.C.spout.length ? indSpoutTxt(a.o) : '空') + '<br><small>左键：取出，烫的要钳子，　拿水桶右键：浇凉</small>';
            else if (a && a.kind === 'cook') hint = IND_COOK[a.o.ty].name + ' ' + Math.round(a.o.temp) + '°C' + (a.o.temp > 60 && !a.o.fire ? '　降到 60°C 还要约 ' + indFurnCoolSecs(a.o.ty, a.o) + ' 秒' : '') + '<br><small>左键：打开' + fmPumpHint(a) + '</small>';
            else if (a && a.kind === 'dev') { let D = IND_DEVS[a.o.ty]; hint = indDevInfo(a.o) + '<br><small>' + (sel === 'wire' ? '左键：接线　' : sel === 'pipe' ? '左键：接管道，先水源再目的地，　' : a.o.ty === 'bank' ? '拿电池左键：装一节　右键：选放几个　' : (!D.src && !D.nowire && !D.always) ? '左键：开关　' : '') + '右键：收起</small>'; }
            else if (a && a.kind === 'animal') {
                let o = a.o, D = IND_ANIMALS[o.k];
                if (R.where === 'trip') hint = (o.follow ? D.name + '，跟着你' : '野生的' + D.name + (o.fed ? '，还要喂 ' + (D.tame - o.fed) + ' 次' : '')) + '<br><small>爱吃：' + indFoodTxt(o.k) + '</small>';
                else hint = D.name + indAnimalState(o) + '　饱食 ' + Math.round(o.food) + (o.k === 'sheep' ? '　' + (R.base.clock >= o.woolAt ? '能剪毛了' : '毛还要 ' + Math.ceil(o.woolAt - R.base.clock) + ' 秒') : o.k === 'cow' ? '　' + (R.base.clock >= o.milkAt ? '能挤奶了' : '奶还要 ' + Math.ceil(o.milkAt - R.base.clock) + ' 秒') : '') + '<br><small>左键：' + (o.k === 'sheep' ? '喂／拿剪刀剪毛' : o.k === 'cow' ? '喂／拿空桶挤奶' : '喂') + '</small>';
            }
            else if (a && a.kind === 'chest') hint = '仓库箱' + (a.o.big ? '' : '，' + indSlotsOf(a.o.items) + '/' + IND_CHEST_SLOTS + ' 格') + '<br><small>左键：打开　长按右键：收起</small>';
            else if (a && a.kind === 'stove') hint = '灶台 ' + Math.round(R.base.stove.temp) + '°C<br><small>左键：打开' + fmPumpHint(a) + '</small>';
            else if (a && a.kind === 'bed') hint = '床<br><small>左键：睡觉，夜里或累了</small>';
            else if (a && a.kind === 'pool') hint = '水池　' + (Math.round(plW() * 10) / 10) + ' / ' + plCap() + ' 桶';
            else if (R.where === 'base' && sel && IND_ITEMS[sel].seed && indInField(R.p.x + indFace().x * 1.4, R.p.z + indFace().z * 1.4)) hint = '左键：种' + indName(sel);
            else if (R.where === 'base' && !a && pdAimCell()) hint = pdHint();
            else if (R.where === 'base' && !a && hmHint()) hint = hmHint();   // 拿石头靠近栅栏：还能扩几次   // 自己挖的水池（19-industry-pond.js）
            else if (R.where === 'base' && !a && tlKind(sel) === 'shovel') hint = '<small>左键：挖一格水池</small>';
            else if (R.where === 'base' && Math.hypot(R.p.x - IND_BASE_ST.gate.x, R.p.z - IND_BASE_ST.gate.z) < 6) hint = '从门里走出去就是远征';
            else if (sel === 'bell') hint = '<small>左键：摇铃，30 米内的动物走过来</small>';
            else if (sel && IND_ITEMS[sel].eat) hint = '<small>右键：' + (IND_ITEMS[sel].eat.f ? '吃' : '喝') + indName(sel) + '</small>';
            else if (sel && IND_ITEMS[sel].wear) hint = '<small>右键：穿上' + indName(sel) + '</small>';
            else if (sel === 'dirt') hint = '<small>右键：在面前开一格农田</small>';
            else if (sel && IND_ITEMS[sel].nuke) hint = '<small>右键：在面前放下原子弹</small>';
            else if (sel && IND_ITEMS[sel].raft) hint = '<small>右键：对着水面放下木筏</small>';
            else if (sel && IND_ITEMS[sel].house) hint = '<small>右键：在面前放下' + indName(sel) + '，门朝着你</small>';
            else if (sel && IND_ITEMS[sel].furn) hint = '<small>右键：放下' + indName(sel) + '</small>';
            else if (sel && IND_ITEMS[sel].cook) hint = '<small>右键：放下' + indName(sel) + '</small>';
            else if (sel === 'campfire') hint = '<small>右键：在面前点篝火</small>';
            else if (sel && IND_ITEMS[sel].gas) hint = '<small>Q：打开放气</small>';
            else if (sel && IND_ITEMS[sel].cyl && indCylN(IND_ITEMS[sel].cyl)) hint = '<small>Q：放气' + (indCylLiquid(IND_ITEMS[sel].cyl) ? '，液态二氧化碳放出干冰' : '') + '</small>';
            else if (sel === 'dry_ice') hint = '<small>拿在手上体温每秒 −0.05°C　右键：放进装水的桶</small>';
            else if (sel && IND_ITEMS[sel].dev) hint = '<small>右键或 Q：放下' + indName(sel) + '</small>';
            else if (sel === 'wire' && R.wirePend) hint = '<small>再点另一个设备接线</small>';
            let wr = ['body', 'head', 'neck', 'foot', 'back', 'ahead', 'abody', 'aleg', 'afoot'].filter(function (sl) { return R.base.wear[sl]; }).map(function (sl) { return '<span onclick="indTakeOff(\'' + sl + '\')" style="cursor:pointer;margin-right:6px;border-bottom:1px dashed #999;">' + indName(R.base.wear[sl]) + '</span>'; }).join('');
            wr = '穿着：' + (wr || '<span style="color:#999">什么都没穿</span>') + (wr ? '<small style="color:#999">点一下脱下</small>' : '');
            let sig = st + '|' + bag + '|' + hint + '|' + wr + '|' + (R.panel ? 1 : 0);
            if (sig === R.hudSig) return; R.hudSig = sig;
            let we = document.getElementById('ind-wear'); if (we) we.innerHTML = wr;
            let s = document.getElementById('ind-status'); if (s) s.innerHTML = st;
            if (s && innerWidth <= 700) { let tr = document.getElementById('ind-toprow'), bt = s.parentNode.getBoundingClientRect().bottom + 56; if (tr) tr.style.top = Math.round(bt - 48) + 'px'; } else { let tr2 = document.getElementById('ind-toprow'); if (tr2 && tr2.style.top !== '8px') tr2.style.top = '8px'; }   // 窄窗口：顶上一排按钮挪到状态栏下面
            let b = document.getElementById('ind-bag'); if (b) b.innerHTML = bag;
            let h = document.getElementById('ind-hint'); if (h) { h.innerHTML = indTopHtml(a, hint); h.style.display = hint && !R.panel ? '' : 'none'; }   // 任务 105：准星信息在屏幕顶部，面板开着不显示
            let cr = document.getElementById('ind-cross'); if (cr) cr.style.display = R.panel ? 'none' : '';
        }

        // ── 大厅入口（运行时插按钮、包一层选模式和开始游戏；原函数照样调用）──
        function indRefreshButton(m) {
            let b = document.getElementById('btn-mode-industry');
            if (b) { b.style.display = indVisible() ? '' : 'none'; b.style.borderColor = m === 'industry' ? '#ef6c00' : '#ccc'; b.style.color = m === 'industry' ? '#ef6c00' : '#333'; }
        }
        (function indHookLobby() {
            try {
                let grid = document.getElementById('game-mode-select');
                if (grid && !document.getElementById('btn-mode-industry')) {
                    let b = document.createElement('button'); b.id = 'btn-mode-industry'; b.textContent = '猫盾工业 测试版';
                    b.style.cssText = 'display:none; margin:0; font-size:11px; padding:7px 2px;';
                    b.onclick = function () { selectGameMode('industry'); };
                    let lb = document.getElementById('btn-mode-lab');
                    if (lb && lb.nextSibling) grid.insertBefore(b, lb.nextSibling); else grid.appendChild(b);
                    indRefreshButton(typeof gState !== 'undefined' ? gState.gameMode : null);   // 任务 162：插进去马上同步一次可见状态
                }
            } catch (e) { }
        })();
        const IND_ORIG_SELECT = selectGameMode;
        selectGameMode = function (m) {
            if (m === 'industry' && !indVisible()) m = 'hunt';
            IND_ORIG_SELECT(m);
            indRefreshButton(m);
            if (m === 'industry') {
                let t = document.getElementById('lobby-title'); if (t) t.innerText = '猫盾工业';
                let mb = document.getElementById('mode-bar-current'); if (mb) mb.innerText = '猫盾工业';
            }
        };
        const IND_ORIG_START = lobbyPrimaryStart;
        lobbyPrimaryStart = function () {
            if (gState.gameMode === 'industry') { if (typeof indSlotPick === 'function' && IND_SLOTS_ON) indSlotPick(); else indEnter(); return; }
            return IND_ORIG_START.apply(this, arguments);
        };

        // ── 调试（只在 ?hcdebug=1 时有用，冒烟测试用）──
        function indAdvance(secs, step) {
            if (!indDebugOn() || !ind || ind.loading) return;
            step = step || 0.05;
            for (let t = 0; t < secs - 1e-9 && ind && !ind.over; t += step) indTick(step);
        }
        function indTeleport(x, z) { if (!indDebugOn() || !ind || ind.loading) return; ind.p.x = x; ind.p.z = z; ind.p.y = indGround(x, z); }
        // 面朝某个点（让瞄准对上）
        function indLookAt(x, z) { if (!indDebugOn() || !ind) return; camera.rotation.set(-0.3, Math.atan2(-(x - ind.p.x), -(z - ind.p.z)), 0, 'YXZ'); camera.updateMatrixWorld(); }
