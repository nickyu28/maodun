        // ════════════════════════════════════════════════════════
        //  对战（作者 12-24 点头：丑版好玩，做完整版）
        //  玩法本体在 games/brawl.html（来自 docs/brawl-proto.html，规则和数字以它为准），
        //  这里负责：大厅入口、全屏壳、颜色（你戴自己的皮肤色，AI 按概率换商店皮肤色）、
        //  第一次练习记在 tutSeen.brawl、结束发猫盾币。灵感来自任天堂的大乱斗。
        //  身体是猫盾的：页面借大厅的 raceMakeBody 画，你戴自己的脸、配饰、称号，AI 按概率戴。还没做：宠物、联机。
        // ════════════════════════════════════════════════════════
        var brawlRoot = null, brawlStart = 0;
        function brawlHex(n) { return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6); }
        function brawlEnter(forcePractice) {
            if (brawlRoot) return;
            nav('none');
            document.getElementById('ui-layer').classList.add('hidden');
            let cols = [brawlHex(mySkinColor(0x2f8cff))];
            for (let i = 1; i < 8; i++) cols.push(null);
            let defs = ['#ff9f43', '#4a4f5c', '#f5ead6', '#8d6e63', '#9e9e9e', '#c0392b', '#f4c430'];
            for (let i = 1; i < 8; i++) {
                let d = parseInt(defs[i - 1].slice(1), 16);
                cols[i] = brawlHex(aiSkinColor(d));
            }
            // 每只猫戴的表情、配饰、称号：你戴自己的，AI 按概率戴（跟别的模式一个规矩）。页面里直接借大厅的猫盾身体来画
            let ttl = function (k) { return k && TITLES[k] ? { n: TITLES[k].name, c: TITLES[k].col } : null; };
            let looks = [{ f: myFace(), a: gState.acc || null, t: ttl(myTitle()) }];
            for (let i = 1; i < 8; i++) looks.push({ f: aiRandomFace(), a: aiRandomAcc(), t: ttl(aiRandomTitle()) });
            let practice = forcePractice || tutShouldPlay('brawl') ? 1 : 0;
            brawlRoot = document.createElement('div');
            brawlRoot.id = 'brawl-root';
            brawlRoot.style.cssText = 'position:fixed; inset:0; z-index:60; background:#1b2350;';
            let fr = document.createElement('iframe');
            fr.setAttribute('sandbox', 'allow-scripts allow-same-origin');
            fr.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; border:0;';
            fr.src = 'games/brawl.html?v=' + encodeURIComponent(typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '1') +
                '#' + encodeURIComponent(JSON.stringify({ cols: cols, practice: practice, looks: looks }));
            brawlRoot.appendChild(fr);
            document.body.appendChild(brawlRoot);
            brawlStart = Date.now();
            if (practice) tutMark('brawl');
            addEventListener('message', brawlMsg);
        }
        // 对战里冒出来的小字对应的彩蛋成就（作者 12-26：每个彩蛋都给成就）
        const BRAWL_EGGS = { '喵': '开打喵', '就差一点': '就差一点', 'z': '发呆', '这么快？': '这么快？', '又是我': '又是我', '地板好滑': '地板好滑', '我会回来的': '我会回来的', '六七连！': '六七连！', '够了够了': '够了够了', '腿酸了': '腿酸了', '滑溜溜': '滑溜溜', '空气被你打败了': '空气被你打败了', '剩67血': '六七！' };
        function brawlExit() {
            if (!brawlRoot) return;
            removeEventListener('message', brawlMsg);
            if (brawlRoot.parentNode) brawlRoot.parentNode.removeChild(brawlRoot);
            brawlRoot = null;
            nav('screen-lobby'); selectGameMode('brawl');
        }
        function brawlMsg(e) {
            let m = e.data;
            if (!brawlRoot || !m || m.src !== 'brawl') return;
            if (m.type === 'exit' || m.type === 'esc') { brawlExit(); return; }
            if (m.type === 'egg') { let nm = BRAWL_EGGS[m.t]; if (nm) achEgg(nm); return; }
            if (m.type === 'end') {
                // 打满一分钟才发币，防止开一局马上退来刷；赢了多一点，跟别的模式一个量级
                if (Date.now() - brawlStart < 30000) return;
                brawlStart = Date.now();
                let n = m.win ? 7 : 3;
                coinsAdd('brawl', n);
                try { blazeFlash('+' + n + ' 猫盾币'); } catch (x) { }
            }
        }
        tutRegister('brawl', function () { if (brawlRoot) return; brawlEnter(true); });
        MODE_RULES.brawl = { title: '对战', lines: function () { return [
            '8 只猫在悬空的台子上打，血越少被打得越远。',
            '掉出台子或血到 0 少一条命，每人 3 条，最后活着的赢。',
            '攻击技能和第二技能开局选，能量满了放大招。',
            '灵感来自任天堂的大乱斗。'
        ]; } };
