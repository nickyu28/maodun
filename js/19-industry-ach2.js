        // ── 实验室和荒野的成就（作者 12-26：每个模式 10 到 20 个）。猫盾工业自己的在 19-industry-ach.js，这里不动它。
        // 存档：实验室放 gState.lab.ach（跟着 gState.lab 整个存）；荒野放荒野存档的 base.achW（achFixBase 里按这里的 id 过滤）。
        // 条件每半秒查一次，拿到弹一条；只有真人拿（单人模式，联机各算各的）。图标是画的 svg，不用 emoji。
        const AX_GL = {   // 小图案，24 × 24，颜色在 AX 里给
            star: '<path d="M12 2l3 7 7 .6-5.4 4.7 1.7 7.2L12 17.8 5.7 21.5l1.7-7.2L2 9.6 9 9z"/>',
            bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
            flask: '<path d="M9 2h6v2h-1v6l5 9a2 2 0 01-1.8 3H6.8A2 2 0 015 19l5-9V4H9z"/>',
            house: '<path d="M2 12L12 3l10 9h-3v9h-5v-6h-4v6H5v-9z"/>',
            flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-7 1 1 1 2 2 2 0-3 0-5 1-7z"/>',
            paw: '<circle cx="6" cy="10" r="2.2"/><circle cx="10" cy="6" r="2.2"/><circle cx="14" cy="6" r="2.2"/><circle cx="18" cy="10" r="2.2"/><path d="M12 11c-4 0-7 4-6 7 1 2 4 1 6 1s5 1 6-1c1-3-2-7-6-7z"/>',
            boat: '<path d="M3 15h18l-3 5H6zM12 3v10M12 4l7 8h-7z"/>',
            hill: '<path d="M1 20L9 6l4 7 3-4 7 11z"/>',
            gear: '<circle cx="12" cy="12" r="4"/><path d="M10 2h4l1 3 3 1.5 3-1 2 3.5-2 2.5v3l2 2.5-2 3.5-3-1-3 1.5-1 3h-4l-1-3-3-1.5-3 1-2-3.5 2-2.5v-3L1 8l2-3.5 3 1L9 5z" opacity=".5"/>',
            drop: '<path d="M12 2s7 8 7 13a7 7 0 01-14 0c0-5 7-13 7-13z"/>',
            box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" opacity=".9"/>',
            moon: '<path d="M20 14A9 9 0 119 3a7 7 0 0011 11z"/>',
            atom: '<circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(120 12 12)"/>'
        };
        const AX = {
            lab: [
                { id: 'l_dev1', g: 'gear', c: '#78909c', name: '摆上了', desc: '往地上放第一个设备' },
                { id: 'l_dev5', g: 'box', c: '#8d6e63', name: '一桌子', desc: '同时摆着 5 个设备' },
                { id: 'l_bulb', g: 'bolt', c: '#fbc02d', name: '开灯', desc: '放一个灯泡' },
                { id: 'l_elec', g: 'drop', c: '#29b6f6', name: '电水', desc: '放一个电解槽' },
                { id: 'l_accel', g: 'atom', c: '#7e57c2', name: '撞一撞', desc: '放一个加速器' },
                { id: 'l_centri', g: 'gear', c: '#26a69a', name: '甩甩甩', desc: '放一个离心机' },
                { id: 'l_air', g: 'drop', c: '#90caf9', name: '抽空气', desc: '放一个空气分离机' },
                { id: 'l_reactor', g: 'atom', c: '#546e7a', name: '别炸别炸', desc: '放一个核反应堆' },
                { id: 'l_all', g: 'star', c: '#ffb300', name: '设备全家桶', desc: '十种设备都放过', hide: 1 },
                { id: 'l_o1', g: 'flask', c: '#66bb6a', name: '接单了', desc: '完成 1 张订单' },
                { id: 'l_o10', g: 'flask', c: '#2e7d32', name: '打工人', desc: '完成 10 张订单' },
                { id: 'l_m10', g: 'atom', c: '#5e35b1', name: '十样了', desc: '做出 10 种东西' },
                { id: 'l_m30', g: 'atom', c: '#d81b60', name: '三十样了', desc: '做出 30 种东西' },
                { id: 'l_box', g: 'box', c: '#ef6c00', name: '仓库快爆了', desc: '仓库箱里放了 20 种东西' },
                { id: 'l_egg', g: 'star', c: '#fdd835', name: '一起闪', desc: '摆 6 个一样的设备再加 1 个别的', egg: 1, hide: 1 }
            ],
            wild: [
                { id: 'w_pick', g: 'hill', c: '#8d6e63', name: '有镐了', desc: '身上有一把镐' },
                { id: 'w_fire', g: 'flame', c: '#f4511e', name: '会生火了', desc: '点着一堆火' },
                { id: 'w_d2', g: 'moon', c: '#5c6bc0', name: '天亮了', desc: '熬过第一天' },
                { id: 'w_d5', g: 'moon', c: '#3949ab', name: '还没死', desc: '活到第 5 天' },
                { id: 'w_d20', g: 'moon', c: '#1a237e', name: '老住户', desc: '活到第 20 天' },
                { id: 'w_house', g: 'house', c: '#e53935', name: '有家了', desc: '盖好一间房子' },
                { id: 'w_house3', g: 'house', c: '#b71c1c', name: '村长', desc: '盖好 3 间房子' },
                { id: 'w_tame', g: 'paw', c: '#ffa726', name: '捡了只猫', desc: '有一只动物跟着你走' },
                { id: 'w_bronze', g: 'hill', c: '#bf8040', name: '青铜时代', desc: '身上有青铜镐' },
                { id: 'w_far', g: 'hill', c: '#43a047', name: '走丢了', desc: '离出生点超过 400 米' },
                { id: 'w_far2', g: 'hill', c: '#1b5e20', name: '出国了', desc: '离出生点超过 1000 米', hide: 1 },
                { id: 'w_boat', g: 'boat', c: '#0288d1', name: '水上漂', desc: '坐上筏子' },
                { id: 'w_cave', g: 'hill', c: '#455a64', name: '钻洞', desc: '进一个矿洞' },
                { id: 'w_bag', g: 'box', c: '#fb8c00', name: '杂货铺', desc: '身上有 15 种东西' },
                { id: 'w_egg', g: 'star', c: '#e53935', name: '我是猫（牛）顿！', desc: '在同一棵树下睡 3 晚', egg: 1, hide: 1 }
            ]
        };
        const AX_BY = {}; Object.keys(AX).forEach(function (m) { AX[m].forEach(function (a) { AX_BY[a.id] = a; }); });
        function axStore(mode) {   // 存成就的那个对象
            if (mode === 'lab') { let L = typeof labSt === 'function' ? labSt() : null; if (!L) return null; if (!L.ach || typeof L.ach !== 'object') L.ach = {}; return L.ach; }
            if (!ind || !ind.base) return null; if (!ind.base.achW || typeof ind.base.achW !== 'object') ind.base.achW = {}; return ind.base.achW;
        }
        function axFixBase(b) {   // 荒野存档读档时只留认得的
            let A = {}; if (b && b.achW && typeof b.achW === 'object') Object.keys(b.achW).forEach(function (k) { if (AX_BY[k] && /^w_/.test(k)) A[k] = 1; });
            if (b) b.achW = A;
        }
        function axGot(mode, id) { let A = axStore(mode); return !!(A && A[id]); }
        function axGive(mode, id) {
            let A = axStore(mode); if (!A || A[id] || !AX_BY[id]) return false;
            A[id] = 1;
            try { if (mode === 'lab') { labFlash('成就：' + AX_BY[id].name); saveProgress(); } else indFlash('成就：' + AX_BY[id].name); } catch (e) { }
            return true;
        }
        function axSvg(a, size, got) {
            return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + (got ? a.c : '#bdbdbd') + '" style="color:' + (got ? a.c : '#bdbdbd') + '">' + AX_GL[a.g] + '</svg>';
        }
        function axPanel(mode) {
            let list = AX[mode], A = axStore(mode) || {};
            let vis = list.filter(function (a) { return !a.hide || A[a.id]; }), eggs = list.filter(function (a) { return a.egg && !A[a.id]; });
            let n = list.filter(function (a) { return A[a.id]; }).length;
            let html = '<div style="font-size:14px;color:#777;margin-bottom:8px;">已获得 ' + n + ' / ' + vis.length + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;">' + vis.map(function (a) {
                let got = !!A[a.id];
                return '<div style="display:flex;gap:8px;align-items:center;padding:8px;border-radius:8px;background:' + (got ? '#fff8e1' : '#f3f3f3') + ';border:1px solid ' + (got ? '#ffd54f' : '#e0e0e0') + ';">' +
                    '<div style="flex:none;width:36px;height:36px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;">' + axSvg(a, 24, got) + '</div>' +
                    '<div style="min-width:0;"><b style="font-size:14px;color:' + (got ? '#222' : '#888') + ';">' + a.name + '</b><br><span style="font-size:12px;color:#777;">' + a.desc + '</span></div></div>';
            }).join('') + eggs.map(function (a) {
                return '<div style="display:flex;gap:8px;align-items:center;padding:8px;border-radius:8px;background:#f3f3f3;border:1px dashed #cfcfcf;"><div style="flex:none;width:36px;height:36px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:#bbb;font:700 18px system-ui;">?</div><div><b style="font-size:14px;color:#aaa;">？？？</b><br><span style="font-size:12px;color:#bbb;">彩蛋</span></div></div>';
            }).join('') + '</div>';
            if (mode === 'lab') labPanelOpen('ach', '成就', html); else indPanelShow('achw', '<div style="font-size:18px;font-weight:bold;margin-bottom:6px;">成就</div>' + html);
        }
        // 条件：每半秒查一次
        let AX_T = 0;
        function axTick(mode, dt) {
            AX_T -= dt; if (AX_T > 0) return; AX_T = 0.5;
            let A = axStore(mode); if (!A) return;
            let g = function (id) { if (!A[id]) axGive(mode, id); };
            if (mode === 'lab') {
                if (!lab) return; let L = labSt(), devs = lab.devs || [], types = {}; devs.forEach(function (d) { types[d.ty] = 1; });
                if (devs.length >= 1) g('l_dev1'); if (devs.length >= 5) g('l_dev5');
                if (types.bulb) g('l_bulb'); if (types.elec) g('l_elec'); if (types.accel) g('l_accel'); if (types.centri) g('l_centri'); if (types.airsep) g('l_air'); if (types.reactor) g('l_reactor');
                Object.keys(types).forEach(function (k) { A['s_' + k] = 1; });
                if (Object.keys(LAB_DEV).every(function (k) { return A['s_' + k]; })) g('l_all');
                let od = L.ordersDone || 0; if (od >= 1) g('l_o1'); if (od >= 10) g('l_o10');
                let mk = Object.keys(L.made || {}).length; if (mk >= 10) g('l_m10'); if (mk >= 30) g('l_m30');
                if (Object.keys(L.box || {}).length >= 20) g('l_box');
            } else {
                if (!ind || !ind.wildMode || !ind.base) return;
                let bag = ind.bag || {}, keys = Object.keys(bag).filter(function (k) { return bag[k] > 0; });
                if (keys.some(function (k) { return /^pick_/.test(k); })) g('w_pick');
                if (bag.pick_bronze > 0) g('w_bronze');
                if ((ind.tripFires || []).length > 0) g('w_fire');
                let day = indDayNo(); if (day >= 2) g('w_d2'); if (day >= 5) g('w_d5'); if (day >= 20) g('w_d20');
                let hs = (ind.wl && ind.wl.houses ? ind.wl.houses.length : 0); if (hs >= 1) g('w_house'); if (hs >= 3) g('w_house3');
                if ((ind.wild || []).some(function (a) { return a.follow; })) g('w_tame');
                let far = Math.hypot(ind.p.x, ind.p.z); if (far > 400) g('w_far'); if (far > 1000) g('w_far2');
                if (ind.onRaft) g('w_boat'); if (ind.cave) g('w_cave');
                if (keys.length >= 15) g('w_bag');
            }
        }
