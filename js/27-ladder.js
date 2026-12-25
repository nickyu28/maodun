        // ════════════════════════════════════════════════════════
        //  猫盾竞技段位（作者 12-25 定）：赢一场加 1 星，输一场扣 1 星，5 星升一段。
        //  纸箱、猫窝、猫爬架、猫别墅、猫城堡。每升一段送一个称号，称号在 TITLES 里，AI 也会按概率戴。
        //  只算自己这一局的输赢，AI 不算进任何人的段位。星星扣到 0 为止，不掉段。
        //  存档在 gState.ladder = { t: 段, s: 星 }。
        // ════════════════════════════════════════════════════════
        const LADDER_TIERS = [
            { name: '纸箱', col: '#bcaaa4' }, { name: '猫窝', col: '#ffcc80' }, { name: '猫爬架', col: '#a5d6a7' },
            { name: '猫别墅', col: '#90caf9' }, { name: '猫城堡', col: '#ffd54f' }
        ];
        const LADDER_STARS = 5;
        function ladderOf() {
            let l = gState.ladder;
            let t = Math.max(0, Math.min(LADDER_TIERS.length - 1, (l && l.t) | 0)), s = Math.max(0, Math.min(LADDER_STARS, (l && l.s) | 0));
            return { t: t, s: s };
        }
        // 打完一场调一次，返回这场的变化，给结算画面用
        function ladderResult(win) {
            if (gState.tutorial) return null;
            let b = ladderOf(), t = b.t, s = b.s, up = false, reward = null, top = t === LADDER_TIERS.length - 1;
            if (win) {
                if (top) s = Math.min(LADDER_STARS, s + 1);
                else { s++; if (s >= LADDER_STARS) { t++; s = 0; up = true; } }
            } else s = Math.max(0, s - 1);
            gState.ladder = { t: t, s: s };
            if (up && TITLES['lad' + t]) { titleGrant('lad' + t); reward = TITLES['lad' + t].name; }
            saveProgress();
            return { t0: b.t, s0: b.s, t1: t, s1: s, win: !!win, up: up, reward: reward };
        }
        // 结算框里的段位条：星星一颗颗亮起来，赢了有新星飞进条里，升段整条闪一下、段位名放大
        function ladderHtml(r) {
            if (!r) return '';
            let T = LADDER_TIERS[r.t1], col = T.col;
            let star = function (on, anim, i) {
                return '<svg width="30" height="30" viewBox="0 0 24 24" style="margin:0 2px; ' + (anim ? 'animation:' + anim + '; animation-delay:' + (0.15 + i * 0.08) + 's; ' : '') + '"><path d="M12 2l3 6.5 7 .9-5.1 4.9 1.3 7L12 17.8 5.8 21.3l1.3-7L2 9.4l7-.9z" fill="' + (on ? '#ffca28' : '#cfd8dc') + '" stroke="' + (on ? '#b8860b' : '#90a4ae') + '" stroke-width="1.2" stroke-linejoin="round"/></svg>';
            };
            let row = '';
            for (let i = 0; i < LADDER_STARS; i++) {
                let on = r.up || i < r.s1, fresh = r.win && !r.up && i === r.s1 - 1, lost = !r.win && i === r.s1;
                row += star(on, fresh ? 'ladStarIn .7s cubic-bezier(.2,1.5,.4,1) both' : (r.up ? 'ladStarUp .9s ease both' : (lost ? 'ladStarOut .6s ease both' : '')), i);
            }
            let head = r.up ? '升段了，现在是 <b style="color:' + col + '; display:inline-block; animation:ladBig 1s cubic-bezier(.2,1.6,.4,1) both;">' + T.name + '</b>' : '<b style="color:' + col + '">' + T.name + '</b>';
            let note = r.up ? '得到称号「' + r.reward + '」' : (r.win ? '星星加 1' : (r.s0 > 0 ? '星星少 1' : '星星没了，不掉段'));
            return '<style>@keyframes ladStarIn{0%{transform:translateY(-70px) scale(2.2);opacity:0}100%{transform:none;opacity:1}}' +
                '@keyframes ladStarUp{0%{transform:scale(1)}40%{transform:scale(1.5) rotate(20deg)}100%{transform:scale(1)}}' +
                '@keyframes ladStarOut{0%{transform:scale(1.3);opacity:1}100%{transform:scale(1);opacity:1}}' +
                '@keyframes ladBig{0%{transform:scale(.4);opacity:0}100%{transform:scale(1.25);opacity:1}}</style>' +
                '<div style="margin:12px 0 4px; padding:10px 6px; border-radius:10px; background:#263238; color:#eceff1; text-align:center;' + (r.up ? ' box-shadow:0 0 18px ' + col + ';' : '') + '">' +
                '<div style="font-size:16px; margin-bottom:6px;">' + head + '</div><div>' + row + '</div>' +
                '<div style="font-size:12px; color:#b0bec5; margin-top:4px;">' + note + '</div></div>';
        }
