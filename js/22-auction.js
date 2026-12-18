// ══════════════ 拍卖行：第一步，数据和规则（没有界面）══════════════
// 物品表和图鉴、箱子生成、仓库和挂机、角色和任务解锁、破产金、存档。
// 界面和动画是第二步，大厅按钮先不放。规则以 docs/queue-code1.md 第 2 条为准。
const AU_COLS = 30, AU_ROWS = 15, AU_WH_ROWS = 8;   // 一箱固定 15 行 30 列；仓库是 8 行
const AU_QN = ['灰', '白', '绿', '蓝', '紫', '金', '红'];
const AU_QCOL = ['#9e9e9e', '#eceff1', '#66bb6a', '#42a5f5', '#ab47bc', '#ffb300', '#e53935'];
const AU_QRANGE = [[100, 400], [300, 1500], [1000, 5000], [4000, 20000], [15000, 80000], [60000, 400000], [300000, 2000000]];
const AU_MIN_VALUE = 100, AU_BOX_CAP = 20000000;
// 轮廓：用字符串行画，# 是占格。长方形 1×1 到 4×6，再加 L、T、U 这类怪形状
const AU_ODD = [
    ['#.', '#.', '##'], ['.#', '.#', '##'], ['###', '.#.'], ['###', '.#.', '.#.'], ['#.#', '###'], ['##.', '.##'], ['.##', '##.'],
    ['#..', '###'], ['..#', '###'], ['####', '#...'], ['####', '...#'], ['.#.', '###', '.#.'], ['##', '#.', '#.', '#.'], ['#.#', '#.#', '###']
];
function auRect(a, b) { let r = []; for (let i = 0; i < a; i++) r.push('#'.repeat(b)); return r; }
const AU_SHAPES = (function () { let s = []; for (let a = 1; a <= 4; a++) for (let b = 1; b <= 6; b++) s.push(auRect(a, b)); return s.concat(AU_ODD); })();
function auCells(shape) { let n = 0; shape.forEach(function (r) { for (let i = 0; i < r.length; i++) if (r[i] === '#') n++; }); return n; }
// 每件东西：[名字, 品质 0-6, 轮廓, 系列, 画法]。轮廓 [行,列] 是长方形，数字是 AU_ODD 里的怪形状。
// 画法是一串图元，坐标 0 到 1 铺满外框：r 方块 c 圆 e 椭圆 p 多边形 l 线 a 弧线。每件都是单独画的。
const AU_SERIES = ['猫咪王朝', '深海宝藏', '太空垃圾', '古城遗迹', '乐园怀旧'];
const AU_AC = { W: '#fafafa', K: '#263238', R: '#e53935', O: '#fb8c00', Y: '#fdd835', G: '#43a047', L: '#80cbc4', B: '#1e88e5', C: '#81d4fa', P: '#8e24aa', N: '#795548', T: '#26a69a', M: '#f48fb1', S: '#b0bec5', Z: '#757575', D: '#ffc107', E: '#ffe0b2', F: '#3e2723', I: '#1a237e' };
const AU_DEF = [
    // 灰
    ['破铁罐', 0, '#', null, [['r', .28, .25, .44, .6, 'S'], ['e', .5, .25, .22, .07, 'Z'], ['l', 'Z', 2, .3, .5, .7, .5], ['l', 'R', 2, .35, .7, .65, .62]]],
    ['旧报纸', 0, '##/##', null, [['r', .1, .1, .8, .8, 'W'], ['r', .18, .18, .64, .14, 'K'], ['l', 'Z', 2, .18, .45, .82, .45], ['l', 'Z', 2, .18, .58, .82, .58], ['l', 'Z', 2, .18, .71, .6, .71]]],
    ['断铅笔', 0, '###', null, [['r', .1, .35, .6, .3, 'Y'], ['p', 'E', .7, .35, .7, .65, .92, .5], ['p', 'K', .82, .43, .82, .57, .92, .5], ['l', 'R', 3, .1, .35, .1, .65]]],
    ['碎瓷片', 0, '##', null, [['p', 'W', .1, .3, .45, .1, .9, .3, .75, .85, .3, .8], ['l', 'B', 2, .25, .4, .7, .4], ['l', 'B', 2, .3, .6, .65, .6]]],
    ['空瓶子', 0, '#/#', null, [['r', .3, .4, .4, .5, 'L'], ['r', .42, .1, .16, .32, 'L'], ['r', .4, .06, .2, .08, 'N'], ['r', .3, .55, .4, .12, 'W']]],
    ['烂雨伞', 0, '##/##/##', null, [['p', 'R', .1, .45, .2, .2, .5, .1, .8, .2, .9, .45, .75, .4, .6, .46, .4, .4, .25, .46], ['l', 'N', 3, .5, .45, .5, .85], ['a', 'N', 3, .65, .85, .15, 0, 3.1]]],
    ['生锈钉子', 0, '##', null, [['r', .2, .45, .6, .1, 'N'], ['e', .2, .5, .1, .14, 'O'], ['p', 'S', .8, .43, .95, .5, .8, .57]]],
    ['旧电池', 0, '##', null, [['r', .12, .28, .7, .44, 'G'], ['r', .82, .4, .08, .2, 'S'], ['r', .12, .28, .2, .44, 'Z'], ['l', 'W', 2, .5, .4, .5, .6]]],
    ['瘪皮球', 0, '##/##', null, [['c', .5, .55, .38, 'R'], ['p', 'W', .2, .5, .8, .5, .78, .62, .22, .62], ['l', 'K', 2, .3, .3, .7, .3]]],
    ['破草帽', 0, '###/###', null, [['e', .5, .7, .45, .15, 'Y'], ['p', 'Y', .25, .7, .3, .3, .5, .18, .7, .3, .75, .7], ['r', .28, .52, .44, .08, 'R'], ['l', 'N', 2, .4, .3, .55, .7]]],
    ['断梳子', 0, '##', null, [['r', .1, .2, .8, .25, 'N'], ['l', 'N', 3, .15, .45, .15, .85], ['l', 'N', 3, .3, .45, .3, .85], ['l', 'N', 3, .45, .45, .45, .7], ['l', 'N', 3, .75, .45, .75, .85]]],
    ['旧拖鞋', 0, '###/###', null, [['e', .5, .55, .45, .3, 'B'], ['p', 'M', .35, .35, .65, .35, .7, .6, .3, .6]]],
    ['空火柴盒', 0, '##', null, [['r', .1, .2, .8, .6, 'R'], ['r', .15, .3, .7, .4, 'Y'], ['l', 'K', 2, .25, .5, .75, .5]]],
    // 白
    ['旧闹钟', 1, '##/##', null, [['c', .5, .55, .36, 'S'], ['c', .5, .55, .28, 'W'], ['l', 'K', 2, .5, .55, .5, .38], ['l', 'K', 2, .5, .55, .62, .6], ['c', .25, .2, .1, 'R'], ['c', .75, .2, .1, 'R']]],
    ['铁勺', 1, '###', null, [['e', .78, .5, .16, .3, 'S'], ['l', 'S', 4, .1, .5, .62, .5]]],
    ['竹篮子', 1, '###/###', null, [['p', 'N', .1, .45, .9, .45, .8, .9, .2, .9], ['a', 'N', 3, .5, .45, .4, 3.14, 6.28], ['l', 'E', 2, .25, .6, .75, .6], ['l', 'E', 2, .3, .75, .7, .75]]],
    ['搪瓷杯', 1, '##/##', null, [['r', .22, .3, .5, .55, 'W'], ['a', 'W', 4, .74, .55, .14, -1.57, 1.57], ['r', .22, .3, .5, .1, 'B'], ['r', .22, .76, .5, .09, 'B']]],
    ['旧课本', 1, '##/##', null, [['r', .15, .1, .7, .8, 'B'], ['r', .15, .1, .1, .8, 'I'], ['r', .35, .25, .4, .18, 'W'], ['l', 'W', 2, .35, .55, .7, .55]]],
    ['木尺子', 1, '####', null, [['r', .05, .25, .9, .5, 'E'], ['l', 'K', 2, .2, .25, .2, .45], ['l', 'K', 2, .35, .25, .35, .38], ['l', 'K', 2, .5, .25, .5, .45], ['l', 'K', 2, .65, .25, .65, .38], ['l', 'K', 2, .8, .25, .8, .45]]],
    ['铜钥匙', 1, '###/###', null, [['c', .17, .3, .2, 'D'], ['c', .17, .3, .09, 'W'], ['r', .25, .62, .68, .1, 'D'], ['r', .72, .72, .07, .2, 'D'], ['r', .86, .72, .07, .16, 'D']]],
    ['白瓷盘', 1, '##/##', null, [['c', .5, .5, .4, 'W'], ['c', .5, .5, .28, 'S'], ['c', .5, .5, .2, 'W'], ['a', 'B', 2, .5, .5, .34, 0, 6.3]]],
    ['老茶壶', 1, '###/###', null, [['e', .45, .6, .3, .28, 'N'], ['r', .35, .25, .2, .1, 'N'], ['p', 'N', .7, .5, .92, .35, .9, .45, .72, .62], ['a', 'N', 3, .15, .55, .12, 1.57, 4.7]]],
    ['折叠扇', 1, '##/##', null, [['p', 'M', .5, .9, .1, .3, .3, .15, .5, .1, .7, .15, .9, .3], ['l', 'K', 1.5, .5, .9, .2, .25], ['l', 'K', 1.5, .5, .9, .5, .12], ['l', 'K', 1.5, .5, .9, .8, .25]]],
    ['旧毛线球', 1, '##/##', null, [['c', .5, .5, .4, 'M'], ['a', 'W', 2, .5, .5, .28, .5, 3], ['a', 'W', 2, .5, .5, .2, 3.5, 6], ['l', 'M', 3, .8, .8, .95, .95]]],
    ['瓷娃娃', 1, '##/##/##', null, [['c', .5, .22, .18, 'E'], ['p', 'R', .25, .4, .75, .4, .85, .9, .15, .9], ['c', .43, .2, .025, 'K'], ['c', .57, .2, .025, 'K']]],
    ['蜡烛', 1, '#/#', null, [['r', .35, .35, .3, .55, 'W'], ['p', 'O', .5, .08, .4, .3, .6, .3], ['l', 'K', 2, .5, .3, .5, .36]]],
    ['旧口琴', 1, '###', null, [['r', .05, .25, .9, .5, 'S'], ['r', .05, .25, .9, .1, 'Z'], ['l', 'K', 3, .2, .5, .2, .68], ['l', 'K', 3, .35, .5, .35, .68], ['l', 'K', 3, .5, .5, .5, .68], ['l', 'K', 3, .65, .5, .65, .68], ['l', 'K', 3, .8, .5, .8, .68]]],
    ['铜铃铛', 1, '#', null, [['p', 'D', .25, .7, .3, .4, .5, .2, .7, .4, .75, .7], ['c', .5, .8, .08, 'N']]],
    // 绿
    ['老收音机', 2, '###/###', null, [['r', .08, .2, .84, .65, 'N'], ['c', .3, .52, .2, 'S'], ['c', .3, .52, .1, 'K'], ['r', .58, .3, .28, .18, 'Y'], ['l', 'K', 2, .6, .65, .84, .65], ['l', 'S', 2, .7, .2, .85, .05]]],
    ['皮手套', 2, '##/##', null, [['r', .25, .45, .5, .45, 'N'], ['r', .25, .15, .1, .35, 'N'], ['r', .38, .1, .1, .4, 'N'], ['r', .5, .12, .1, .38, 'N'], ['r', .62, .18, .1, .32, 'N'], ['p', 'N', .1, .55, .28, .55, .28, .75, .12, .7]]],
    ['银戒指', 2, '#', null, [['a', 'S', 4, .5, .62, .25, 0, 6.3], ['p', 'C', .5, .2, .62, .34, .5, .42, .38, .34]]],
    ['铜烛台', 2, '##/##', null, [['r', .44, .3, .12, .55, 'D'], ['e', .5, .88, .28, .07, 'D'], ['r', .35, .2, .3, .1, 'D'], ['p', 'O', .5, .02, .44, .2, .56, .2]]],
    ['旧相机', 2, '###/###', null, [['r', .08, .3, .84, .55, 'K'], ['c', .5, .57, .22, 'S'], ['c', .5, .57, .12, 'B'], ['r', .2, .2, .2, .12, 'Z'], ['r', .7, .38, .1, .08, 'R']]],
    ['铁皮机器人', 2, '##/##/##', null, [['r', .28, .15, .44, .25, 'S'], ['r', .22, .42, .56, .35, 'S'], ['c', .4, .27, .05, 'R'], ['c', .6, .27, .05, 'R'], ['r', .3, .78, .12, .18, 'Z'], ['r', .58, .78, .12, .18, 'Z'], ['l', 'S', 3, .22, .5, .06, .6]]],
    ['蓝花碗', 2, '##/##', null, [['p', 'W', .1, .4, .9, .4, .75, .8, .25, .8], ['l', 'B', 2, .2, .5, .8, .5], ['c', .5, .62, .07, 'B']]],
    ['小提琴', 2, '##/##/##', null, [['e', .5, .68, .3, .22, 'N'], ['e', .5, .42, .22, .17, 'N'], ['r', .47, .05, .06, .4, 'F'], ['l', 'S', 1, .4, .5, .4, .85]]],
    ['铜喇叭', 2, '###/###', null, [['p', 'D', .1, .45, .5, .45, .9, .15, .9, .85, .5, .55, .1, .55]]],
    ['旧地球仪', 2, '##/##', null, [['c', .5, .45, .34, 'C'], ['p', 'G', .3, .35, .5, .3, .55, .5, .4, .6], ['l', 'K', 2, .5, .78, .5, .92], ['e', .5, .92, .2, .05, 'N']]],
    ['手摇留声机', 2, '###/###', null, [['r', .05, .62, .6, .3, 'N'], ['p', 'D', .62, .55, .92, .05, .98, .5, .8, .55], ['e', .35, .6, .25, .07, 'K']]],
    ['红灯笼', 2, '##/##', null, [['e', .5, .5, .32, .38, 'R'], ['r', .38, .1, .24, .08, 'K'], ['r', .38, .88, .24, .08, 'K'], ['l', 'Y', 2, .5, .15, .5, .85]]],
    ['铁风铃', 2, '#/#', null, [['l', 'S', 2, .5, .05, .5, .35], ['l', 'S', 3, .3, .35, .3, .7], ['l', 'S', 3, .5, .35, .5, .85], ['l', 'S', 3, .7, .35, .7, .65], ['r', .15, .3, .7, .06, 'N']]],
    ['油灯', 2, '##/##', null, [['e', .5, .72, .3, .2, 'D'], ['r', .4, .3, .2, .3, 'C'], ['p', 'O', .5, .1, .42, .3, .58, .3], ['r', .35, .56, .3, .06, 'D']]],
    ['彩色积木', 2, '##/##', null, [['r', .1, .5, .38, .38, 'R'], ['r', .52, .5, .38, .38, 'B'], ['r', .3, .12, .38, .38, 'Y']]],
    // 蓝
    ['青瓷瓶', 3, '##/##/##', null, [['p', 'T', .4, .1, .6, .1, .58, .3, .78, .5, .72, .9, .28, .9, .22, .5, .42, .3], ['l', 'W', 2, .35, .55, .65, .55]]],
    ['黄铜望远镜', 3, '####', null, [['r', .05, .35, .4, .3, 'D'], ['r', .45, .28, .3, .44, 'D'], ['r', .75, .2, .2, .6, 'D'], ['r', .3, .35, .03, .3, 'N']]],
    ['老怀表', 3, '##/##', null, [['c', .5, .58, .34, 'D'], ['c', .5, .58, .26, 'W'], ['l', 'K', 2, .5, .58, .5, .42], ['l', 'K', 2, .5, .58, .62, .62], ['c', .5, .18, .07, 'D'], ['l', 'D', 2, .5, .22, .5, .28]]],
    ['绣花屏风', 3, '######/######/######', null, [['r', .05, .1, .28, .8, 'N'], ['r', .36, .1, .28, .8, 'N'], ['r', .67, .1, .28, .8, 'N'], ['c', .19, .4, .07, 'M'], ['c', .5, .4, .07, 'M'], ['c', .81, .4, .07, 'M'], ['l', 'G', 2, .19, .5, .19, .8], ['l', 'G', 2, .5, .5, .5, .8], ['l', 'G', 2, .81, .5, .81, .8]]],
    ['玉镯子', 3, '##/##', null, [['a', 'L', 9, .5, .5, .28, 0, 6.3], ['a', 'W', 1, .5, .5, .35, .3, 1.2]]],
    ['古地图', 3, '###/###', null, [['r', .1, .15, .8, .7, 'E'], ['l', 'R', 2, .2, .3, .45, .6], ['l', 'R', 2, .45, .6, .8, .35], ['c', .8, .35, .04, 'R'], ['l', 'N', 1.5, .2, .7, .5, .7]]],
    ['铜镜', 3, '##/##', null, [['c', .5, .45, .36, 'D'], ['c', .5, .45, .28, 'C'], ['r', .44, .78, .12, .18, 'D']]],
    ['手摇电话', 3, '##/##', null, [['r', .15, .5, .7, .4, 'K'], ['c', .5, .65, .12, 'S'], ['p', 'K', .1, .35, .9, .35, .85, .48, .15, .48], ['l', 'S', 2, .2, .15, .2, .35]]],
    ['蒸汽小火车', 3, '#####/#####', null, [['r', .1, .35, .5, .35, 'K'], ['r', .6, .25, .3, .45, 'R'], ['r', .2, .15, .1, .2, 'K'], ['c', .22, .78, .1, 'S'], ['c', .5, .78, .1, 'S'], ['c', .78, .78, .1, 'S']]],
    ['水晶球', 3, '##/##', null, [['c', .5, .45, .34, 'C'], ['p', 'P', .5, .3, .56, .45, .7, .5, .56, .55, .5, .7, .44, .55, .3, .5, .44, .45], ['r', .3, .8, .4, .12, 'N']]],
    ['黄铜算盘', 3, '###/###', null, [['r', .1, .15, .8, .7, 'N'], ['l', 'F', 2, .1, .5, .9, .5], ['l', 'F', 1.5, .3, .15, .3, .85], ['l', 'F', 1.5, .5, .15, .5, .85], ['l', 'F', 1.5, .7, .15, .7, .85], ['c', .3, .35, .07, 'D'], ['c', .5, .65, .07, 'D'], ['c', .7, .35, .07, 'D']]],
    ['沙漏', 3, '#/#', null, [['p', 'C', .2, .1, .8, .1, .55, .5, .8, .9, .2, .9, .45, .5], ['r', .12, .04, .76, .08, 'N'], ['r', .12, .88, .76, .08, 'N'], ['p', 'Y', .4, .8, .6, .8, .5, .65]]],
    ['编钟', 3, '####/####/####/....', null, [['r', .1, .1, .8, .1, 'N'], ['p', 'D', .2, .2, .38, .2, .42, .55, .16, .55], ['p', 'D', .55, .2, .75, .2, .82, .7, .5, .7], ['l', 'N', 2, .3, .2, .3, .1]]],
    ['古铜酒杯', 3, '##/##', null, [['p', 'D', .15, .2, .85, .2, .65, .55, .55, .65, .55, .8, .7, .88, .3, .88, .45, .8, .45, .65, .35, .55]]],
    ['蓝宝石', 3, '##', null, [['p', 'B', .5, .12, .85, .4, .5, .88, .15, .4], ['p', 'C', .5, .12, .35, .4, .65, .4]]],
    // 紫
    ['琉璃盏', 4, '##/##', null, [['p', 'P', .15, .2, .85, .2, .7, .7, .3, .7], ['r', .4, .7, .2, .12, 'P'], ['e', .5, .9, .25, .05, 'P'], ['l', 'W', 2, .3, .35, .5, .55]]],
    ['青铜鼎', 4, '###/###/###', null, [['r', .2, .3, .6, .4, 'T'], ['r', .28, .7, .1, .22, 'T'], ['r', .62, .7, .1, .22, 'T'], ['r', .15, .2, .1, .2, 'T'], ['r', .75, .2, .1, .2, 'T'], ['l', 'K', 2, .28, .5, .72, .5]]],
    ['翡翠白菜', 4, '##/##/##', null, [['p', 'W', .35, .2, .65, .2, .8, .6, .65, .9, .35, .9, .2, .6], ['p', 'G', .15, .5, .3, .3, .5, .9, .25, .85], ['p', 'G', .85, .5, .7, .3, .5, .9, .75, .85], ['c', .5, .18, .1, 'G']]],
    ['唐三彩马', 4, '..#/###/###', null, [['e', .45, .55, .32, .2, 'O'], ['p', 'O', .65, .45, .85, .2, .95, .3, .8, .6], ['r', .25, .65, .07, .28, 'G'], ['r', .55, .65, .07, .28, 'G'], ['l', 'P', 3, .15, .5, .05, .7]]],
    ['珐琅钟', 4, '##/##/##', null, [['r', .2, .3, .6, .65, 'B'], ['c', .5, .55, .2, 'W'], ['p', 'D', .2, .3, .5, .05, .8, .3], ['l', 'K', 2, .5, .55, .5, .45], ['l', 'K', 2, .5, .55, .58, .6]]],
    ['骨瓷棋盘', 4, '###/###/###', null, [['r', .1, .1, .8, .8, 'E'], ['l', 'K', 1.5, .1, .37, .9, .37], ['l', 'K', 1.5, .1, .63, .9, .63], ['l', 'K', 1.5, .37, .1, .37, .9], ['l', 'K', 1.5, .63, .1, .63, .9], ['c', .25, .25, .06, 'K'], ['c', .5, .5, .06, 'W']]],
    ['紫水晶簇', 4, '###/###', null, [['p', 'P', .15, .9, .25, .4, .35, .9], ['p', 'P', .35, .9, .5, .15, .65, .9], ['p', 'P', .6, .9, .75, .35, .88, .9]]],
    ['凤冠', 4, '.#./###/###', null, [['r', .15, .6, .7, .25, 'D'], ['p', 'D', .25, .6, .35, .2, .5, .5, .65, .2, .75, .6], ['c', .5, .7, .07, 'R'], ['c', .3, .72, .05, 'C'], ['c', .7, .72, .05, 'C']]],
    ['云纹玉佩', 4, '##/##', null, [['c', .5, .55, .34, 'L'], ['c', .5, .55, .14, 'K'], ['l', 'R', 2, .5, .2, .5, .05], ['c', .5, .07, .05, 'R']]],
    ['宫廷花瓶', 4, '##/##/##/##', null, [['p', 'M', .4, .05, .6, .05, .6, .25, .8, .45, .78, .85, .65, .95, .35, .95, .22, .85, .2, .45, .4, .25], ['l', 'P', 2, .3, .55, .7, .55], ['c', .5, .75, .07, 'R']]],
    ['古战鼓', 4, '###/###/###', null, [['p', 'R', .15, .2, .85, .2, .85, .85, .15, .85], ['e', .5, .2, .35, .1, 'E'], ['l', 'D', 2, .15, .5, .85, .5]]],
    ['紫金香炉', 4, '##/##', null, [['e', .5, .55, .35, .22, 'P'], ['r', .3, .28, .4, .14, 'D'], ['p', 'S', .5, .02, .42, .28, .58, .28], ['r', .2, .8, .1, .15, 'D'], ['r', .7, .8, .1, .15, 'D']]],
    // 金红，每个系列 4 件
    ['金猫摆件', 5, '##/##/##', 0, [['e', .5, .62, .28, .3, 'D'], ['c', .5, .28, .2, 'D'], ['p', 'D', .33, .15, .38, .02, .45, .12], ['p', 'D', .55, .12, .62, .02, .67, .15], ['c', .43, .28, .025, 'K'], ['c', .57, .28, .025, 'K'], ['l', 'D', 4, .74, .75, .9, .5]]],
    ['猫王冠', 5, '###/###', 0, [['r', .1, .65, .8, .2, 'D'], ['p', 'D', .1, .65, .1, .3, .3, .5, .5, .15, .7, .5, .9, .3, .9, .65], ['c', .5, .75, .06, 'R'], ['c', .2, .28, .04, 'C'], ['c', .8, .28, .04, 'C']]],
    ['猫玉玺', 6, '##/##', 0, [['r', .2, .45, .6, .4, 'R'], ['p', 'R', .35, .45, .4, .15, .6, .15, .65, .45], ['l', 'Y', 2, .3, .65, .7, .65], ['c', .5, .28, .07, 'Y']]],
    ['九命龙椅', 6, '.##./####/####/#..#', 0, [['r', .2, .1, .6, .4, 'R'], ['r', .1, .5, .8, .15, 'D'], ['r', .15, .65, .12, .3, 'D'], ['r', .73, .65, .12, .3, 'D'], ['c', .5, .28, .1, 'D'], ['l', 'D', 2, .1, .1, .1, .5], ['l', 'D', 2, .9, .1, .9, .5]]],
    ['珍珠贝', 5, '##/##', 1, [['p', 'M', .1, .7, .2, .35, .5, .2, .8, .35, .9, .7, .5, .85], ['c', .5, .52, .14, 'W'], ['l', 'M', 1.5, .5, .2, .5, .8]]],
    ['珊瑚杖', 5, '##/##/##/##', 1, [['l', 'R', 4, .5, .95, .5, .2], ['l', 'R', 3, .5, .5, .25, .3], ['l', 'R', 3, .5, .4, .75, .2], ['l', 'R', 3, .5, .7, .78, .55]]],
    ['海神三叉戟', 6, '###/###/.#.', 1, [['l', 'D', 3, .5, .95, .5, .2], ['l', 'D', 3, .2, .2, .8, .2], ['p', 'D', .15, .05, .22, .35, .1, .3], ['p', 'D', .5, .02, .56, .25, .44, .25], ['p', 'D', .85, .05, .9, .3, .78, .35]]],
    ['沉船金箱', 6, '###/###', 1, [['r', .1, .35, .8, .5, 'N'], ['p', 'D', .1, .35, .2, .15, .8, .15, .9, .35], ['r', .44, .45, .12, .2, 'D'], ['l', 'D', 2, .1, .6, .9, .6], ['c', .7, .78, .05, 'C']]],
    ['卫星残片', 5, '###/###', 2, [['r', .35, .35, .3, .3, 'S'], ['r', .05, .38, .28, .24, 'B'], ['r', .67, .38, .28, .24, 'B'], ['l', 'K', 2, .35, .5, .33, .5]]],
    ['宇航头盔', 5, '##/##', 2, [['c', .5, .5, .4, 'W'], ['e', .5, .48, .27, .2, 'Y'], ['r', .2, .78, .6, .12, 'S']]],
    ['月球样本', 6, '##/##', 2, [['p', 'Z', .2, .7, .25, .4, .5, .25, .8, .4, .85, .75, .5, .85], ['c', .4, .5, .06, 'S'], ['c', .62, .62, .05, 'S'], ['c', .6, .4, .04, 'S']]],
    ['飞船核心', 6, '###/###/.#.', 2, [['c', .5, .5, .38, 'C'], ['c', .5, .5, .22, 'B'], ['c', .5, .5, .1, 'W'], ['a', 'D', 3, .5, .5, .38, 0, 6.3], ['l', 'D', 2, .5, .1, .5, .9]]],
    ['石碑拓片', 5, '##/##/##', 3, [['r', .2, .1, .6, .8, 'E'], ['l', 'K', 2, .3, .3, .7, .3], ['l', 'K', 2, .3, .45, .7, .45], ['l', 'K', 2, .3, .6, .55, .6]]],
    ['黄金面具', 5, '##/##/##', 3, [['p', 'D', .2, .15, .8, .15, .78, .6, .5, .92, .22, .6], ['p', 'K', .3, .35, .45, .4, .35, .48], ['p', 'K', .7, .35, .55, .4, .65, .48], ['l', 'K', 2, .4, .7, .6, .7]]],
    ['祭司权杖', 6, '##/##/##/##', 3, [['l', 'D', 3, .5, .95, .5, .25], ['c', .5, .2, .18, 'R'], ['c', .5, .2, .08, 'W'], ['l', 'D', 2, .35, .5, .65, .5]]],
    ['太阳神像', 6, '##./###/###/.#.', 3, [['c', .5, .5, .28, 'D'], ['c', .5, .5, .18, 'O'], ['p', 'D', .5, .02, .45, .2, .55, .2], ['p', 'D', .5, .98, .45, .8, .55, .8], ['p', 'D', .02, .5, .2, .45, .2, .55], ['p', 'D', .98, .5, .8, .45, .8, .55], ['c', .43, .47, .025, 'K'], ['c', .57, .47, .025, 'K']]],
    ['像素游戏机', 5, '##/##', 4, [['r', .2, .1, .6, .8, 'Z'], ['r', .3, .18, .4, .3, 'G'], ['c', .37, .68, .07, 'K'], ['c', .62, .7, .06, 'R'], ['c', .72, .62, .06, 'B']]],
    ['水晶光盘', 5, '##/##', 4, [['c', .5, .5, .4, 'C'], ['c', .5, .5, .12, 'W'], ['a', 'M', 2, .5, .5, .28, .5, 2.5], ['a', 'Y', 2, .5, .5, .28, 3.6, 5.6]]],
    ['古董街机', 6, '###/###/###/###/###', 4, [['r', .2, .05, .6, .9, 'R'], ['r', .28, .15, .44, .3, 'K'], ['r', .3, .2, .4, .2, 'G'], ['c', .4, .62, .06, 'D'], ['l', 'Y', 3, .62, .55, .62, .7], ['r', .2, .82, .6, .1, 'K']]],
    ['传说卡带', 6, '##/##', 4, [['r', .12, .15, .76, .7, 'Z'], ['r', .22, .22, .56, .25, 'E'], ['r', .35, .62, .3, .18, 'S'], ['c', .3, .35, .05, 'R']]]
];
// 特效道具：开箱以后统一结算，值 100 上下。tier 的先算，price 的后算
const AU_FX = [
    { id: 'fx_gold', name: '点金石', desc: '箱里随机一件升一档', shape: '#', d: [['p', 'D', .5, .1, .85, .4, .7, .85, .3, .85, .15, .4], ['p', 'Y', .5, .1, .3, .4, .7, .4]] },
    { id: 'fx_luck', name: '幸运符', desc: '每件有小机会升一档', shape: '##', d: [['c', .3, .35, .12, 'G'], ['c', .5, .35, .12, 'G'], ['c', .3, .6, .12, 'G'], ['c', .5, .6, .12, 'G'], ['l', 'G', 2, .4, .6, .55, .9]] },
    { id: 'fx_spray', name: '掉漆喷雾', desc: '箱里随机一件降一档', shape: '#/#', d: [['r', .3, .35, .4, .55, 'Z'], ['r', .38, .2, .24, .18, 'S'], ['r', .44, .1, .12, .12, 'R'], ['c', .75, .15, .04, 'W'], ['c', .85, .25, .03, 'W']] },
    { id: 'fx_hammer', name: '估价锤', desc: '某个品质的东西都涨三成', shape: '##/##', d: [['l', 'N', 4, .3, .85, .65, .35], ['p', 'S', .5, .2, .85, .1, .92, .3, .57, .4]] },
    { id: 'fx_cert', name: '鉴定证书', desc: '箱里最贵那件价值翻倍', shape: '##/##', d: [['r', .12, .15, .76, .7, 'E'], ['l', 'K', 2, .22, .32, .7, .32], ['l', 'K', 2, .22, .46, .7, .46], ['c', .68, .7, .1, 'R']] },
    { id: 'fx_sieve', name: '淘金筛', desc: '箱里最便宜那件升一档', shape: '##/##', d: [['c', .5, .5, .38, 'N'], ['c', .5, .5, .28, 'E'], ['l', 'N', 1.5, .25, .5, .75, .5], ['l', 'N', 1.5, .5, .25, .5, .75]] },
    { id: 'fx_lens', name: '放大镜', desc: '箱里最小那件涨五成', shape: '##/##', d: [['a', 'N', 3, .42, .42, .28, 0, 6.3], ['c', .42, .42, .22, 'C'], ['l', 'N', 5, .62, .62, .88, .88]] },
    { id: 'fx_table', name: '行情表', desc: '灰白绿的东西都涨两成', shape: '##/##', d: [['r', .12, .12, .76, .76, 'W'], ['l', 'B', 2, .2, .7, .4, .5], ['l', 'B', 2, .4, .5, .55, .6], ['l', 'B', 2, .55, .6, .8, .25]] },
    { id: 'fx_stain', name: '水渍', desc: '箱里最贵那件降一档', shape: '##', d: [['e', .5, .55, .38, .3, 'C'], ['e', .4, .5, .15, .12, 'W'], ['c', .8, .25, .05, 'C']] },
    { id: 'fx_thread', name: '红绳', desc: '带系列的东西都涨两成', shape: '###', d: [['a', 'R', 3, .25, .5, .18, 0, 6.3], ['a', 'R', 3, .5, .5, .18, 3.14, 9.4], ['a', 'R', 3, .75, .5, .18, 0, 6.3]] }
];
// 每件东西的价值只能是两种数：两位有效数字的整数，比如 500、1200、25 万；或者重复数字，比如 666、8888。随机出来的价值吸到最近的这种数上
const AU_NICE = (function () {
    let set = {}, out = [];
    for (let k = 1; k <= 7; k++) for (let m = 10; m <= 99; m++) set[m * Math.pow(10, k)] = 1;
    for (let d = 1; d <= 9; d++) for (let n = 3; n <= 8; n++) set[Number(String(d).repeat(n))] = 1;
    Object.keys(set).forEach(function (k) { out.push(Number(k)); });
    return out.sort(function (a, b) { return a - b; });
})();
function auNiceVal(v) {
    if (v <= AU_NICE[0]) return AU_NICE[0];
    let lo = 0, hi = AU_NICE.length - 1;
    while (hi - lo > 1) { let mid = (lo + hi) >> 1; if (AU_NICE[mid] <= v) lo = mid; else hi = mid; }
    return v - AU_NICE[lo] <= AU_NICE[hi] - v ? AU_NICE[lo] : AU_NICE[hi];
}
function auQBase(q, cells) { let r = AU_QRANGE[q], t = (cells - 1) / 23; return Math.round(r[0] + (r[1] - r[0]) * (0.1 + 0.8 * t)); }
function auShapeOf(sp) { return typeof sp === 'string' ? sp.split('/') : typeof sp === 'number' ? AU_ODD[sp] : auRect(sp[0], sp[1]); }
const AU_CATS = ['器皿', '首饰', '机械', '古玩', '玩乐', '杂物'];
const AU_CAT_OF = {'破铁罐': '器皿', '碎瓷片': '器皿', '空瓶子': '器皿', '铁勺': '器皿', '搪瓷杯': '器皿', '白瓷盘': '器皿', '老茶壶': '器皿', '铜烛台': '器皿', '蓝花碗': '器皿', '青瓷瓶': '器皿', '古铜酒杯': '器皿', '琉璃盏': '器皿', '青铜鼎': '器皿', '宫廷花瓶': '器皿', '紫金香炉': '器皿', '沉船金箱': '器皿', '破草帽': '首饰', '断梳子': '首饰', '皮手套': '首饰', '银戒指': '首饰', '玉镯子': '首饰', '铜镜': '首饰', '蓝宝石': '首饰', '紫水晶簇': '首饰', '凤冠': '首饰', '云纹玉佩': '首饰', '猫王冠': '首饰', '珍珠贝': '首饰', '黄金面具': '首饰', '祭司权杖': '首饰', '旧电池': '机械', '旧闹钟': '机械', '老收音机': '机械', '旧相机': '机械', '手摇留声机': '机械', '黄铜望远镜': '机械', '老怀表': '机械', '手摇电话': '机械', '沙漏': '机械', '珐琅钟': '机械', '卫星残片': '机械', '宇航头盔': '机械', '飞船核心': '机械', '月球样本': '机械', '旧报纸': '古玩', '断铅笔': '古玩', '旧课本': '古玩', '木尺子': '古玩', '折叠扇': '古玩', '旧地球仪': '古玩', '绣花屏风': '古玩', '古地图': '古玩', '水晶球': '古玩', '黄铜算盘': '古玩', '翡翠白菜': '古玩', '唐三彩马': '古玩', '金猫摆件': '古玩', '珊瑚杖': '古玩', '石碑拓片': '古玩', '猫玉玺': '古玩', '九命龙椅': '古玩', '海神三叉戟': '古玩', '太阳神像': '古玩', '瘪皮球': '玩乐', '瓷娃娃': '玩乐', '旧口琴': '玩乐', '铜铃铛': '玩乐', '铁皮机器人': '玩乐', '小提琴': '玩乐', '铜喇叭': '玩乐', '彩色积木': '玩乐', '蒸汽小火车': '玩乐', '编钟': '玩乐', '骨瓷棋盘': '玩乐', '古战鼓': '玩乐', '像素游戏机': '玩乐', '水晶光盘': '玩乐', '古董街机': '玩乐', '传说卡带': '玩乐', '烂雨伞': '杂物', '生锈钉子': '杂物', '旧拖鞋': '杂物', '空火柴盒': '杂物', '竹篮子': '杂物', '铜钥匙': '杂物', '旧毛线球': '杂物', '蜡烛': '杂物', '红灯笼': '杂物', '铁风铃': '杂物', '油灯': '杂物'};
const AU_ITEMS = (function () {
    let a = AU_DEF.map(function (d, i) {
        let shape = auShapeOf(d[2]), cells = auCells(shape), base = auQBase(d[1], cells);
        return { id: 'it' + i, name: d[0], q: d[1], shape: shape, cells: cells, vmin: auNiceVal(Math.max(AU_MIN_VALUE, base * 0.8)), vmax: auNiceVal(Math.max(AU_MIN_VALUE + 1, base * 1.2)), series: d[3], draw: d[4], cat: AU_CAT_OF[d[0]] };
    });
    AU_FX.forEach(function (f) { let shape = auShapeOf(f.shape), cells = auCells(shape); a.push({ id: f.id, name: f.name, q: 0, shape: shape, cells: cells, vmin: 100, vmax: 120, series: null, draw: f.d, fx: true, desc: f.desc, cat: '特效' }); });
    return a;
})();
const AU_BY_ID = (function () { let m = {}; AU_ITEMS.forEach(function (i) { m[i.id] = i; }); return m; })();
// 场次。bid: shout 喊价 / round 每轮出价；blind 不亮价
const AU_SITES = [
    { key: 'flea', cnt: [11, 14], lo: 500, name: '跳蚤市场', bid: 'shout', tier: '低', need: 0, entry: 0, maxVal: 5000, maxQ: 3, start: 100, steps: [50, 100, 200], info: [0, 0], crush: 0 },
    { key: 'junk', cnt: [12, 16], lo: 1000, name: '废品回收场', bid: 'shout', tier: '低', need: 2000, entry: 200, maxVal: 10000, maxQ: 4, start: 300, steps: [100, 200, 500], info: [0], crush: 0 },
    { key: 'normal', cnt: [14, 18], lo: 5000, name: '普通拍卖会', bid: 'shout', tier: '中', need: 10000, entry: 1000, maxVal: 50000, maxQ: 4, start: 1000, steps: [500, 1000, 2000], info: [0, 0, 0], crush: 0 },
    { key: 'fast', cnt: [15, 20], lo: 10000, name: '快拍场', bid: 'round', tier: '中', need: 20000, entry: 2000, maxVal: 100000, maxQ: 5, rounds: 1, info: [1], crush: 0 },
    { key: 'blind', cnt: [16, 22], lo: 10000, name: '盲盒场', bid: 'round', blind: true, tier: '中', need: 40000, entry: 4000, maxVal: 200000, maxQ: 5, rounds: 3, info: [], crush: 2.5 },
    { key: 'antique', cnt: [18, 24], lo: 50000, name: '古董场', bid: 'round', tier: '中高', need: 100000, entry: 10000, maxVal: 500000, maxQ: 5, rounds: 4, info: [1, 3], crush: 2 },
    { key: 'jewel', cnt: [20, 27], lo: 100000, name: '珠宝场', bid: 'round', tier: '中高', need: 200000, entry: 20000, maxVal: 1000000, maxQ: 6, rounds: 4, info: [2, 3], crush: 2 },
    { key: 'lux', cnt: [24, 32], lo: 500000, name: '豪华拍卖会', bid: 'round', tier: '高', need: 1000000, entry: 100000, maxVal: 5000000, maxQ: 6, rounds: 4, info: [1, 2, 3], crush: 1.8 },
    { key: 'black', cnt: [28, 36], lo: 2000000, name: '黑市', bid: 'round', blind: true, tier: '极高', need: 3000000, entry: 300000, maxVal: 15000000, maxQ: 6, rounds: 5, info: [3], crush: 1.6 },
    { key: 'night', cnt: [30, 39], lo: 5000000, name: '传说夜场', bid: 'round', blind: true, tier: '极高', need: 4000000, entry: 400000, maxVal: 20000000, maxQ: 6, rounds: 5, info: [1, 3, 5], crush: 1.5 }
];
function auSite(key) { return AU_SITES.filter(function (s) { return s.key === key; })[0]; }
function auRng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 各档品质权重，灰白绿蓝紫金红。越高的场次红金越多
const AU_QW = { low: [40, 30, 18, 8, 3, 0.8, 0.2], mid: [25, 25, 22, 15, 9, 3, 1], midhigh: [10, 14, 20, 22, 18, 10, 6], high: [1, 3, 8, 15, 24, 26, 23], black: [0, 1, 2, 5, 12, 30, 50], night: [0, 0, 0, 2, 6, 27, 65] };
const AU_SITE_QW = { flea: 'low', junk: 'low', normal: 'mid', fast: 'mid', blind: 'mid', antique: 'midhigh', jewel: 'midhigh', lux: 'high', black: 'black', night: 'night' };
// 一箱：15 行 30 列，东西不转方向。东西件数在 11 到 39 件之间，越高的场次件数越多（每个场次有自己的范围 cnt）。
// 先抽一个目标总值（lo 到上限之间），多摆几份挑最接近的；总值不超过场次上限，品质不超过场次上限，每件不低于 100
function auGenBox(siteKey, seed) {
    let site = auSite(siteKey), rnd = auRng(seed);
    let w = AU_QW[AU_SITE_QW[siteKey]].slice(0, site.maxQ + 1);
    let pickQ = function (cap) { let ww = w.slice(0, cap + 1), t = ww.reduce(function (a, b) { return a + b; }, 0) * rnd(), q = 0; while (q < ww.length - 1 && t >= ww[q]) { t -= ww[q]; q++; } return q; };
    let target = site.lo + (site.maxVal - site.lo) * Math.pow(rnd(), site.maxQ === 6 ? 0.6 : 1.5), best = null;
    for (let attempt = 0; attempt < 24; attempt++) {
        let n = site.cnt[0] + Math.floor(rnd() * (site.cnt[1] - site.cnt[0] + 1)), grid = [], items = [], total = 0, tries = 0;
        for (let r = 0; r < AU_ROWS; r++) grid.push(new Array(AU_COLS).fill(false));
        let fits = function (it, r0, c0) {
            for (let r = 0; r < it.shape.length; r++) for (let c = 0; c < it.shape[r].length; c++) if (it.shape[r][c] === '#') { let rr = r0 + r, cc = c0 + c; if (rr >= AU_ROWS || cc >= AU_COLS || grid[rr][cc]) return false; }
            return true;
        };
        while (items.length < n && tries++ < 1200) {
            let cap = site.maxQ, it, v, ok = false;
            for (let k = 0; k < 10 && !ok; k++) {
                let q = pickQ(cap), pool = AU_ITEMS.filter(function (i) { return !i.fx && i.q === q; });
                if (rnd() < 0.1) pool = AU_FX.map(function (f) { return AU_BY_ID[f.id]; });
                it = pool[Math.floor(rnd() * pool.length)]; v = auNiceVal(it.vmin + (it.vmax - it.vmin) * rnd());
                // 还够放：后面还要放的件数各留一份最低价
                if (total + v + (n - items.length - 1) * 100 <= site.maxVal) ok = true; else cap = Math.max(0, cap - 1);
            }
            if (!ok) { it = AU_BY_ID.it0; v = 100; }
            let r0 = Math.floor(rnd() * AU_ROWS), c0 = Math.floor(rnd() * AU_COLS);
            if (!fits(it, r0, c0)) continue;
            for (let r = 0; r < it.shape.length; r++) for (let c = 0; c < it.shape[r].length; c++) if (it.shape[r][c] === '#') grid[r0 + r][c0 + c] = true;
            items.push({ id: it.id, r: r0, c: c0, v: v, q: it.q }); total += v;
        }
        if (items.length < 11) continue;
        let score = Math.abs(total - target) + (total > site.maxVal ? 1e12 : 0);
        if (!best || score < best.score) best = { score: score, box: { site: siteKey, seed: seed, items: items, total: total } };
        if (score < target * 0.1) break;
    }
    return best.box;
}
// 亮开的节奏：品质越高，这一件亮得越慢（毫秒）。界面按这个排期一件件扫过去，从上到下
const AU_REVEAL_MS = [150, 250, 400, 650, 1000, 1600, 2400];
function auRevealPlan(items) {
    let t = 0, list = items.map(function (e, i) { return { i: i, r: e.r, c: e.c, q: AU_BY_ID[e.id].fx ? 0 : e.q }; });
    list.sort(function (a, b) { return a.r - b.r || a.c - b.c; });
    return list.map(function (x) { let o = { i: x.i, at: t, dur: AU_REVEAL_MS[x.q] }; t += o.dur; return o; });
}
// 结算：先一件一件亮开（从上到下，从左到右），全部亮开以后，特效道具也按这个顺序一个个生效。
// 不同种类的特效可以叠在同一件上，同一种特效不会改同一件两次。
// 返回 order 亮开顺序，steps 每个特效干了什么，rows 每件结算后的样子，total 总值
function auSettleBox(box, rnd) {
    rnd = rnd || auRng(box.seed ^ 0x9e3779b9);
    let rows = box.items.map(function (e, i) { return { i: i, id: e.id, q: e.q, v: e.v, r: e.r, c: e.c, notes: [], used: {} }; });
    rows.sort(function (a, b) { return a.r - b.r || a.c - b.c; });
    let order = rows.map(function (r) { return r.i; });
    let reveal = auRevealPlan(box.items);
    let real = rows.filter(function (r) { return !AU_BY_ID[r.id].fx; });
    let free = function (id) { return real.filter(function (r) { return !r.used[id]; }); };
    let steps = [];
    let shift = function (r, d) {
        let q2 = Math.max(0, Math.min(6, r.q + d)); if (q2 === r.q) return false;
        let a = AU_QRANGE[r.q], b = AU_QRANGE[q2], t = (r.v - a[0]) / Math.max(1, a[1] - a[0]);
        r.v = auNiceVal(Math.max(AU_MIN_VALUE, b[0] + (b[1] - b[0]) * Math.max(0, Math.min(1, t)))); r.q = q2; r.notes.push(d > 0 ? '升一档' : '降一档'); return true;
    };
    let mul = function (r, k, note) { r.v = auNiceVal(r.v * k); r.notes.push(note); };
    let pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
    let low = function (arr) { return arr.reduce(function (a, b) { return b.v < a.v ? b : a; }); };
    let top = function (arr) { return arr.reduce(function (a, b) { return b.v > a.v ? b : a; }); };
    rows.filter(function (r) { return AU_BY_ID[r.id].fx; }).forEach(function (f) {
        let hit = [], pool = free(f.id), t;
        if (pool.length) {
            if (f.id === 'fx_gold') { t = pick(pool); if (shift(t, 1)) hit.push(t); }
            else if (f.id === 'fx_luck') { pool.forEach(function (r) { if (rnd() < 0.15 && shift(r, 1)) hit.push(r); }); }
            else if (f.id === 'fx_spray') { t = pick(pool); if (shift(t, -1)) hit.push(t); }
            else if (f.id === 'fx_sieve') { t = low(pool); if (shift(t, 1)) hit.push(t); }
            else if (f.id === 'fx_stain') { t = top(pool); if (shift(t, -1)) hit.push(t); }
            else if (f.id === 'fx_hammer') { let q = pick(pool).q; pool.forEach(function (r) { if (r.q === q) { mul(r, 1.3, '涨三成'); hit.push(r); } }); }
            else if (f.id === 'fx_lens') { t = pool.reduce(function (a, b) { return AU_BY_ID[b.id].cells < AU_BY_ID[a.id].cells ? b : a; }); mul(t, 1.5, '涨五成'); hit.push(t); }
            else if (f.id === 'fx_table') { pool.forEach(function (r) { if (r.q <= 2) { mul(r, 1.2, '涨两成'); hit.push(r); } }); }
            else if (f.id === 'fx_thread') { pool.forEach(function (r) { let sr = AU_BY_ID[r.id].series; if (sr !== null && sr !== undefined) { mul(r, 1.2, '涨两成'); hit.push(r); } }); }
            else if (f.id === 'fx_cert') { t = top(pool); mul(t, 2, '翻倍'); hit.push(t); }
        }
        hit.forEach(function (r) { r.used[f.id] = 1; });
        steps.push({ fx: f.id, from: f.i, targets: hit.map(function (r) { return r.i; }) });
    });
    let sum = rows.reduce(function (a, r) { return a + r.v; }, 0);
    rows.sort(function (a, b) { return a.i - b.i; });
    return { rows: rows, total: sum, order: order, reveal: reveal, steps: steps };
}
// ── 存档：gState.au ──
function auState() {
    if (!gState.au || typeof gState.au !== 'object') gState.au = {};
    let a = gState.au, d = { assets: 2000, wh: [], store: [], lastClaim: 0, games: 0, boxes: 0, bestGain: 0, totalGain: 0, goldRed: 0, roles: ['appraiser', 'counter'], bankDay: 0, bankN: 0, seen: {}, series: {}, lastSite: '', lastLoss: 0 };
    Object.keys(d).forEach(function (k) { if (!(k in a)) a[k] = d[k]; });
    return a;
}
// 仓库扩大靠任务：每完成一个任务多一列，最多 8×30。不能花资产扩
const AU_TASKS = [
    { n: '打满 3 局', p: function (a) { return [a.games, 3]; } }, { n: '打满 10 局', p: function (a) { return [a.games, 10]; } },
    { n: '打满 20 局', p: function (a) { return [a.games, 20]; } }, { n: '打满 50 局', p: function (a) { return [a.games, 50]; } }, { n: '打满 100 局', p: function (a) { return [a.games, 100]; } },
    { n: '拍下 3 箱', p: function (a) { return [a.boxes, 3]; } }, { n: '拍下 10 箱', p: function (a) { return [a.boxes, 10]; } }, { n: '拍下 25 箱', p: function (a) { return [a.boxes, 25]; } },
    { n: '一局赚到 1000', p: function (a) { return [a.bestGain, 1000]; } }, { n: '一局赚到 2 万', p: function (a) { return [a.bestGain, 20000]; } }, { n: '一局赚到 20 万', p: function (a) { return [a.bestGain, 200000]; } },
    { n: '一共赚到 10 万', p: function (a) { return [a.totalGain, 100000]; } }, { n: '一共赚到 100 万', p: function (a) { return [a.totalGain, 1000000]; } },
    { n: '仓库进第一件金', p: function (a) { return [a.gold, 1]; } }, { n: '仓库进第一件红', p: function (a) { return [a.red, 1]; } },
    { n: '凑齐 1 个系列', p: function (a) { return [Object.keys(a.serDone || {}).length, 1]; } }, { n: '凑齐 3 个系列', p: function (a) { return [Object.keys(a.serDone || {}).length, 3]; } },
    { n: '仓库进 8 件金红', p: function (a) { return [a.goldRed, 8]; } }
];
function auTaskList() { let a = auState(); return AU_TASKS.map(function (t) { let p = t.p(a); return { name: t.n, have: Math.min(p[0], p[1]), need: p[1], done: p[0] >= p[1] }; }); }
function auCols() { return Math.min(30, 12 + auTaskList().filter(function (t) { return t.done; }).length); }
// ── 仓库：8 行 × cols 列，金红自动找空位，摆不下进库房；可转方向 ──
function auRot(shape, rot) {
    let g = shape.map(function (r) { return r.split(''); });
    for (let k = 0; k < (rot & 3); k++) { let h = g.length, w = g[0].length, n = []; for (let c = 0; c < w; c++) { let row = []; for (let r = h - 1; r >= 0; r--) row.push(g[r][c]); n.push(row); } g = n; }
    return g.map(function (r) { return r.join(''); });
}
function auWhGrid() {
    let a = auState(), cols = auCols(), g = []; for (let r = 0; r < AU_WH_ROWS; r++) g.push(new Array(cols).fill(-1));
    a.wh.forEach(function (p, i) { let sh = auRot(AU_BY_ID[p.id].shape, p.rot || 0); for (let r = 0; r < sh.length; r++) for (let c = 0; c < sh[r].length; c++) if (sh[r][c] === '#' && p.r + r < AU_WH_ROWS && p.c + c < cols) g[p.r + r][p.c + c] = i; });
    return g;
}
function auCanPlace(id, r0, c0, rot, ignore) {
    let cols = auCols(), g = auWhGrid(), sh = auRot(AU_BY_ID[id].shape, rot || 0);
    for (let r = 0; r < sh.length; r++) for (let c = 0; c < sh[r].length; c++) if (sh[r][c] === '#') { let rr = r0 + r, cc = c0 + c; if (rr >= AU_WH_ROWS || cc >= cols || rr < 0 || cc < 0) return false; if (g[rr][cc] !== -1 && g[rr][cc] !== ignore) return false; }
    return true;
}
function auAutoPlace(id) {
    let a = auState(), cols = auCols();
    for (let rot = 0; rot < 4; rot++) for (let c = 0; c < cols; c++) for (let r = 0; r < AU_WH_ROWS; r++) if (auCanPlace(id, r, c, rot)) { a.wh.push({ id: id, r: r, c: c, rot: rot }); return true; }
    a.store.push(id); return false;
}
// 金红东西进仓库：自动摆，摆不下进库房；顺带记图鉴、系列、解锁行数
function auStash(id) {
    let a = auState(), it = AU_BY_ID[id]; if (!it || it.q < 5 || it.fx) return;
    if (it.q === 5) a.gold = (a.gold || 0) + 1; else a.red = (a.red || 0) + 1;
    a.goldRed++; a.seen[id] = 1;
    if (it.series !== null && it.series !== undefined) {
        a.series[it.series] = a.series[it.series] || {}; a.series[it.series][id] = 1;
        if (Object.keys(a.series[it.series]).length >= 4) { a.serDone = a.serDone || {}; a.serDone[it.series] = 1; }
    }
    auAutoPlace(id);
}
// ── 挂机：价值越高越多，离线最多 8 小时，同一件摆两个不叠加；系列摆够 2、3、全套各加一截 ──
const AU_IDLE_MAX_H = 8, AU_SER_BONUS = { 2: 0.1, 3: 0.25, 4: 0.5 };
// 类别套装：一个类别里所有金色（或所有红色）都摆进仓库，整份挂机收入再乘一截。金每件 5%，红每件 8%。库房里的不算
const AU_CSET_BONUS = { 5: 0.05, 6: 0.08 };
function auCatSets() {
    let a = auState(), have = {}, out = [];
    a.wh.forEach(function (p) { have[p.id] = 1; });
    AU_CATS.forEach(function (c) {
        [5, 6].forEach(function (q) {
            let list = AU_ITEMS.filter(function (i) { return !i.fx && i.cat === c && i.q === q; });
            if (!list.length) return;
            let own = list.filter(function (i) { return have[i.id]; }).length;
            out.push({ cat: c, q: q, items: list, own: own, total: list.length, done: own === list.length, bonus: list.length * AU_CSET_BONUS[q] });
        });
    });
    return out;
}
function auIdlePerHour() {
    let a = auState(), seen = {}, per = {}, sum = 0;
    a.wh.forEach(function (p) { if (seen[p.id]) return; seen[p.id] = 1; let it = AU_BY_ID[p.id]; per[p.id] = Math.round((it.vmin + it.vmax) / 2 * 0.004); });
    let ser = {}; Object.keys(seen).forEach(function (id) { let s = AU_BY_ID[id].series; if (s !== null && s !== undefined) ser[s] = (ser[s] || 0) + 1; });
    Object.keys(per).forEach(function (id) { let s = AU_BY_ID[id].series, b = (s !== null && s !== undefined) ? (AU_SER_BONUS[ser[s]] || 0) : 0; sum += per[id] * (1 + b); });
    let mul = 1; auCatSets().forEach(function (x) { if (x.done) mul += x.bonus; });
    return Math.round(sum * mul);
}
function auIdleClaim(now) {
    let a = auState(); now = now || Date.now();
    if (!a.lastClaim) { a.lastClaim = now; return 0; }
    let h = Math.max(0, Math.min(AU_IDLE_MAX_H, (now - a.lastClaim) / 3600000)), g = Math.floor(auIdlePerHour() * h);
    a.lastClaim = now; a.assets += g; return g;
}
// ── 角色：只给信息；两个一开始有，别的做任务解锁 ──
const AU_ROLES = [
    { key: 'appraiser', name: '鉴定师', info: '开拍亮出一件东西的轮廓和品质', task: '一开始就有', ok: function () { return true; }, prog: function () { return [1, 1]; } },
    { key: 'counter', name: '清点员', info: '开拍知道一共几件、空格多少', task: '一开始就有', ok: function () { return true; }, prog: function () { return [1, 1]; } },
    { key: 'measurer', name: '测量员', info: '开拍亮出最大那件的轮廓', task: '打满 5 局', ok: function (a) { return a.games >= 5; }, prog: function (a) { return [a.games, 5]; } },
    { key: 'valuer', name: '估价师', info: '开拍知道某个品质的东西总价', task: '一局赚到 5000', ok: function (a) { return a.bestGain >= 5000; }, prog: function (a) { return [a.bestGain, 5000]; } },
    { key: 'detective', name: '侦探', info: '每轮看到一只 AI 的卡亮了什么', task: '拍下 10 箱', ok: function (a) { return a.boxes >= 10; }, prog: function (a) { return [a.boxes, 10]; } },
    { key: 'finder', name: '寻宝猫', info: '开拍知道有没有金红', task: '仓库进 1 件金红', ok: function (a) { return a.goldRed >= 1; }, prog: function (a) { return [a.goldRed, 1]; } },
    { key: 'scanner', name: '扫描员', info: '开拍亮出一块 3×3', task: '一共赚到 5 万', ok: function (a) { return a.totalGain >= 50000; }, prog: function (a) { return [a.totalGain, 50000]; } },
    { key: 'collector', name: '收藏家', info: '开拍知道箱子里有哪些系列', task: '仓库进 5 件金红', ok: function (a) { return a.goldRed >= 5; }, prog: function (a) { return [a.goldRed, 5]; } },
    { key: 'veteran', name: '老江湖', info: '开拍知道每只 AI 的性格', task: '打满 30 局', ok: function (a) { return a.games >= 30; }, prog: function (a) { return [a.games, 30]; } },
    { key: 'tally', name: '数格员', info: '开拍知道所有东西一共占多少格', task: '打满 3 局', ok: function (a) { return a.games >= 3; }, prog: function (a) { return [a.games, 3]; } },
    { key: 'fxman', name: '特效通', info: '开拍知道有哪些特效道具', task: '拍下 20 箱', ok: function (a) { return a.boxes >= 20; }, prog: function (a) { return [a.boxes, 20]; } },
    { key: 'serman', name: '系列通', info: '开拍知道箱里有几个系列', task: '凑齐 1 个系列', ok: function (a) { return Object.keys(a.serDone || {}).length >= 1; }, prog: function (a) { return [Object.keys(a.serDone || {}).length, 1]; } },
    { key: 'sniper', name: '神射手', info: '开拍亮出一件金红的轮廓', task: '仓库进 3 件金红', ok: function (a) { return a.goldRed >= 3; }, prog: function (a) { return [a.goldRed, 3]; } },
    { key: 'stat', name: '统计员', info: '开拍亮出最小那件的轮廓', task: '打满 40 局', ok: function (a) { return a.games >= 40; }, prog: function (a) { return [a.games, 40]; } },
    { key: 'bookworm', name: '图鉴迷', info: '开拍亮出最贵那件的轮廓', task: '图鉴见过 50 件', ok: function (a) { return Object.keys(a.seen).length >= 50; }, prog: function (a) { return [Object.keys(a.seen).length, 50]; } },
];
function auRoleUnlocked(key) { let a = auState(), r = AU_ROLES.filter(function (x) { return x.key === key; })[0]; return !!r && r.ok(a); }
function auRoleList() { let a = auState(); return AU_ROLES.map(function (r) { let p = r.prog(a); return { key: r.key, name: r.name, info: r.info, task: r.task, done: r.ok(a), have: Math.min(p[0], p[1]), need: p[1] }; }); }
// ── 一局打完：记账。won 为拍下了这一箱，paid 是出价，result 是 auSettleBox 的返回 ──
function auFinishGame(siteKey, box, won, paid, feePaid) {
    let a = auState(), site = auSite(siteKey), gain = -site.entry;
    let res = null;
    if (won) { res = auSettleBox(box); gain = res.total - paid - site.entry; a.boxes++; }
    a.assets = Math.max(0, a.assets + gain + (feePaid ? site.entry : 0)); a.games++;
    if (gain > 0) { a.totalGain += gain; if (gain > a.bestGain) a.bestGain = gain; }
    a.lastSite = siteKey; a.lastLoss = gain < 0 ? -gain : 0;
    if (won) box.items.forEach(function (e) { a.seen[e.id] = 1; if (e.q >= 5 && !AU_BY_ID[e.id].fx) auStash(e.id); });
    saveProgress();
    return { gain: gain, res: res };
}
// ── 破产金：金额只跟场次有关，是入场消耗的 2 倍，跟这局亏了多少没关系；每天最多 3 次；跳蚤市场免费不触发 ──
const AU_BANK_MULT = 2;
function auBankruptOffer(siteKey) {
    let a = auState(), site = auSite(siteKey), day = localDayNum();
    if (!site || site.entry <= 0 || a.lastSite !== siteKey || !a.lastLoss || a.assets >= site.need) return 0;
    if (a.bankDay !== day) { a.bankDay = day; a.bankN = 0; }
    if (a.bankN >= 3) return 0;
    return site.entry * AU_BANK_MULT;
}
function auBankruptClaim(siteKey) {
    let g = auBankruptOffer(siteKey); if (g <= 0) return 0;
    let a = auState(); a.assets += g; a.bankN++; a.lastLoss = 0; saveProgress(); return g;
}

// ── 样子：每件东西单独画（见 AU_DEF 里的图元），先按轮廓铺底，再把图画在轮廓里 ──
function auDrawItem(ctx, it, x, y, cell, probe) {
    let rows = it.shape.length, cols = it.shape[0].length, w = cols * cell, h = rows * cell, k = cell / 18, col = AU_QCOL[it.q];
    ctx.save();
    ctx.beginPath();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (it.shape[r][c] === '#') ctx.rect(x + c * cell, y + r * cell, cell, cell);
    if (!probe) ctx.clip();
    if (!probe) { ctx.fillStyle = col; ctx.globalAlpha = 0.38; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
    let X = function (v) { return x + v * w; }, Y = function (v) { return y + v * h; }, C = function (n) { return AU_AC[n] || n; }, m = Math.min(w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    it.draw.forEach(function (g) {
        let t = g[0];
        ctx.fillStyle = ctx.strokeStyle = '#000';
        if (t === 'r') { ctx.fillStyle = C(g[5]); ctx.fillRect(X(g[1]), Y(g[2]), g[3] * w, g[4] * h); }
        else if (t === 'c') { ctx.fillStyle = C(g[4]); ctx.beginPath(); ctx.arc(X(g[1]), Y(g[2]), g[3] * m, 0, 6.3); ctx.fill(); }
        else if (t === 'e') { ctx.fillStyle = C(g[5]); ctx.beginPath(); ctx.ellipse(X(g[1]), Y(g[2]), g[3] * w, g[4] * h, 0, 0, 6.3); ctx.fill(); }
        else if (t === 'p') { ctx.fillStyle = C(g[1]); ctx.beginPath(); for (let i = 2; i + 1 < g.length; i += 2) { if (i === 2) ctx.moveTo(X(g[i]), Y(g[i + 1])); else ctx.lineTo(X(g[i]), Y(g[i + 1])); } ctx.closePath(); ctx.fill(); }
        else if (t === 'l') { ctx.strokeStyle = C(g[1]); ctx.lineWidth = g[2] * k; ctx.beginPath(); ctx.moveTo(X(g[3]), Y(g[4])); ctx.lineTo(X(g[5]), Y(g[6])); ctx.stroke(); }
        else if (t === 'a') { ctx.strokeStyle = C(g[1]); ctx.lineWidth = g[2] * k; ctx.beginPath(); ctx.arc(X(g[3]), Y(g[4]), g[5] * m, g[6], g[7]); ctx.stroke(); }
    });
    ctx.restore();
    if (probe) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (it.shape[r][c] === '#') ctx.strokeRect(x + c * cell + 0.5, y + r * cell + 0.5, cell - 1, cell - 1);
    ctx.restore();
}
// ── 图鉴：随时能开，拍卖中也能开，不打断拍卖。顶上一个搜索框，下面品质、类别、轮廓三行筛选，可以叠着用。
// opts.q 品质，opts.cat 类别，opts.shape 轮廓（拍卖中点一件亮出轮廓的东西进来），opts.text 搜索字
// 打字只刷新下面的列表，不重画输入框
function auCatMatch(it, f) {
    if (f.q >= 0 && it.q !== f.q) return false;
    if (f.cat && it.cat !== f.cat) return false;
    if (f.shape && it.shape.join('/') !== f.shape) return false;
    let t = (f.text || '').trim(); if (!t) return true;
    let hay = [it.name, it.cat, AU_QN[it.q] + '色', AU_QN[it.q], it.cells + '格', it.cells + ' 格', it.series !== null && it.series !== undefined ? AU_SERIES[it.series] : '', it.desc || '', it.fx ? '特效' : ''].join(' ');
    return t.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
}
function auCatalogOpen(opts) {
    let old = document.getElementById('au-cat'); if (old) { if (old._close) old._close(); else if (old.parentNode) old.parentNode.removeChild(old); }
    opts = opts || {};
    let f = { q: opts.q === undefined || opts.q === null ? -1 : opts.q, cat: opts.cat || '', shape: opts.shape || '', text: opts.text || '' };
    if (opts.qk !== undefined && opts.qk !== null) f.q = opts.qk;
    let a = auState(), d = document.createElement('div'); d.id = 'au-cat';
    d.style.cssText = 'position:fixed; inset:0; z-index:95; background:rgba(8,10,20,.94); color:#e8ecfb; overflow:auto; padding:14px; font:14px/1.5 system-ui,sans-serif;';
    let seenN = Object.keys(a.seen).length, shapes = {};
    AU_ITEMS.forEach(function (it) { let k = it.shape.join('/'); if (!shapes[k]) shapes[k] = { k: k, w: it.shape[0].length, h: it.shape.length, cells: it.cells }; });
    let sl = Object.keys(shapes).map(function (k) { return shapes[k]; }).sort(function (x, y) { return x.cells - y.cells || x.w - y.w; });
    let chip = function (on, attr, label) { return '<button ' + attr + ' style="padding:6px 12px; border:none; border-radius:16px; min-height:36px; background:' + (on ? '#ffc857' : '#334') + '; color:' + (on ? '#000' : '#fff') + ';">' + label + '</button>'; };
    d.innerHTML = '<div style="display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap;"><b style="font-size:18px;">图鉴</b><span style="color:#9aa6cf;">见过 ' + seenN + ' / ' + AU_ITEMS.length + '</span><button id="au-cat-x" style="margin-left:auto; padding:10px 18px; border:none; border-radius:8px; background:#ffc857; font-weight:bold; min-height:44px;">关闭</button></div>'
        + '<input id="au-cat-s" type="search" placeholder="搜名字、类别、系列、品质、几格、特效" value="' + f.text.replace(/"/g, '') + '" style="width:100%; box-sizing:border-box; padding:10px 12px; border-radius:8px; border:none; min-height:44px; font-size:16px; margin-bottom:8px;">'
        + '<div id="au-cat-f"></div><div id="au-cat-n" style="margin:6px 0; color:#9aa6cf;"></div><div id="au-cat-l" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:8px;"></div>';
    document.body.appendChild(d);
    let listEl = d.querySelector('#au-cat-l'), numEl = d.querySelector('#au-cat-n'), fEl = d.querySelector('#au-cat-f');
    let drawList = function () {
        let list = AU_ITEMS.filter(function (it) { return auCatMatch(it, f); }), h = '';
        numEl.textContent = '共 ' + list.length + ' 件';
        list.forEach(function (it) {
            let i = AU_ITEMS.indexOf(it), n = a.seen[it.id];
            h += '<div style="background:#1a2244; border-radius:10px; padding:8px; opacity:' + (n ? 1 : 0.82) + ';"><canvas id="au-c' + i + '" width="' + (it.shape[0].length * 32 + 4) + '" height="' + (it.shape.length * 32 + 4) + '"></canvas><div><b>' + it.name + '</b>' + (n ? '　见过 ' + n + ' 次' : '　没见过') + '</div><div style="font-size:12px; color:' + AU_QCOL[it.q] + ';">' + AU_QN[it.q] + (it.fx ? '　特效' : '　' + it.cat) + (it.series !== null && it.series !== undefined ? '　' + AU_SERIES[it.series] : '') + '</div><div style="font-size:12px; color:#9aa6cf;">' + it.cells + ' 格　' + (it.fx ? it.desc : '值 ' + auFmt(it.vmin) + ' 到 ' + auFmt(it.vmax)) + '</div></div>';
        });
        listEl.innerHTML = h;
        list.forEach(function (it) { let cv = document.getElementById('au-c' + AU_ITEMS.indexOf(it)); if (cv) auDrawItem(cv.getContext('2d'), it, 2, 2, 32); });
    };
    let drawF = function () {
        let h = '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">' + chip(f.q < 0, 'data-q="-1"', '全部品质') + AU_QN.map(function (q, i) { return chip(f.q === i, 'data-q="' + i + '"', q); }).join('') + '</div>';
        h += '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">' + chip(!f.cat, 'data-cat=""', '全部类别') + AU_CATS.map(function (c) { return chip(f.cat === c, 'data-cat="' + c + '"', c); }).join('') + chip(f.cat === '特效', 'data-cat="特效"', '特效') + '</div>';
        h += '<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;"><select id="au-cat-o" style="padding:8px; border-radius:8px; min-height:40px; max-width:100%;"><option value="">全部轮廓</option>' + sl.map(function (x) { return '<option value="' + x.k + '"' + (f.shape === x.k ? ' selected' : '') + '>' + x.w + '×' + x.h + '，' + x.cells + ' 格' + '</option>'; }).join('') + '</select><button id="au-cat-clr" style="padding:6px 12px; border:none; border-radius:8px; min-height:40px;">清除筛选</button></div>';
        fEl.innerHTML = h;
        fEl.querySelectorAll('button[data-q]').forEach(function (b) { b.onclick = function () { f.q = +b.dataset.q; drawF(); drawList(); }; });
        fEl.querySelectorAll('button[data-cat]').forEach(function (b) { b.onclick = function () { f.cat = b.dataset.cat; drawF(); drawList(); }; });
        fEl.querySelector('#au-cat-o').onchange = function (e) { f.shape = e.target.value; drawList(); };
        fEl.querySelector('#au-cat-clr').onclick = function () { f.q = -1; f.cat = ''; f.shape = ''; f.text = ''; d.querySelector('#au-cat-s').value = ''; drawF(); drawList(); };
    };
    let close = function () { if (d.parentNode) d.parentNode.removeChild(d); removeEventListener('keydown', esc, true); };
    let esc = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    d._close = close; addEventListener('keydown', esc, true);
    d.querySelector('#au-cat-s').oninput = function (e) { f.text = e.target.value; drawList(); };
    d.querySelector('#au-cat-x').onclick = close;
    drawF(); drawList();
}
