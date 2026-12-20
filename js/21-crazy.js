// ══════════════ 疯狂合集 ══════════════
// 所有恶搞、超标的玩法放在这里，以后再加也加在 CRAZY_PLAYS 里。
// 跟正常进度完全不互通：开局存一份快照，不给猫盾币，不算任务、成就、排位、图鉴，不存档；结束时把快照还原回去。
var CRAZY = { on: false, key: null, snap: null, old: null };
var CRAZY_PLAYS = [
    { key: 'sumoBig', name: '推推乐超大力', desc: '一推就飞，推的力气是七倍，冷却很短。', mode: 'sumo',
      set: function () { return [[SUMO, 'pushPower', SUMO.pushPower * 7], [SUMO, 'pushCd', 0.4], [SUMO, 'chargeTap', 0.1]]; } },
    { key: 'sumoTiny', name: '推推乐秒缩台', desc: '台子一开始就在缩，缩得飞快，站稳别掉。', mode: 'sumo',
      set: function () { return [[SUMO, 'shrinkAt', 2], [SUMO, 'shrinkRate', 4], [SUMO, 'r0', 70]]; } },
    { key: 'raceFast', name: '竞速赛跑', desc: '跑得快三倍，跳得更高，赛道一晃就过。', mode: 'race',
      set: function () { return [[RACE, 'moveSpeed', RACE.moveSpeed * 3], [RACE, 'jumpV', RACE.jumpV * 1.4]]; } }
];
function crazyOpen() {
    if (CRAZY.on || isPlaying) return;
    let list = CRAZY_PLAYS.map(function (p) {
        return '<button onclick="crazyStart(\'' + p.key + '\')" style="display:block; width:100%; margin:6px 0; padding:10px; text-align:left; border:none; border-radius:10px; background:#6a1b9a; color:#fff; cursor:pointer;"><b style="font-size:15px;">' + p.name + '</b><br><span style="font-size:12px; opacity:.85;">' + p.desc + '</span></button>';
    }).join('');
    showSysModal('疯狂', '<div style="font-size:12px; color:#777; margin-bottom:6px;">疯狂局不算奖励，也不存档，打完一切照旧。</div>' + list, [{ label: '返回' }]);
}
function crazyStart(key) {
    if (CRAZY.on) return;
    let p = CRAZY_PLAYS.filter(function (x) { return x.key === key; })[0]; if (!p) return;
    if (typeof sysModalCloseNormal === 'function') sysModalCloseNormal();
    CRAZY.snap = JSON.stringify(gState); CRAZY.key = key; CRAZY.on = true;
    CRAZY.old = p.set().map(function (t) { let was = t[0][t[1]]; t[0][t[1]] = t[2]; return [t[0], t[1], was]; });
    // 疯狂局只有自己加 AI，不走联机匹配
    try { if (p.mode === 'race') raceStart(false, racePlan([{ id: gState.id }]), gState.id); else nmBegin(p.mode, [{ id: gState.id }], gState.id, Math.floor(Math.random() * 1000000) || 1, {}); }
    catch (e) { crazyEnd(); }
}
// 回到大厅时调：参数还原，进度整份还原成开局那一刻的样子
function crazyEnd() {
    if (!CRAZY.on) return;
    (CRAZY.old || []).forEach(function (t) { t[0][t[1]] = t[2]; });
    let o = null; try { o = JSON.parse(CRAZY.snap); } catch (e) { }
    if (o) { Object.keys(gState).forEach(function (k) { if (!(k in o)) delete gState[k]; }); Object.assign(gState, o); }
    CRAZY.on = false; CRAZY.key = null; CRAZY.snap = null; CRAZY.old = null;
}
