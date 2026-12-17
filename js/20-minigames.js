// ══════════════ 小游戏（大厅里的一个模式）══════════════
// 小游戏合集，按玩法分页签，每个游戏是 games/ 下的一个小网页。全局名都以 MG 开头，自己画自己的 canvas，不碰 3D 场景。
// 本文件的内容由 core、各类游戏、shell 拼成，进出和第一次教程在最下面（mgEnter、mgExit）。
// 小游戏合集：全局名都以 MG 开头。每个游戏 MG.reg({id,name,cat,desc,ctl,btns,make(h)})
// ctl：'' 无虚拟键，'stick' 左下摇杆，'stick+ab' 摇杆加右下两个按钮，'ab' 只有按钮。btns：两个按钮的字。
// make 返回 {score,hud,update(dt),draw(c),down(x,y),move(x,y),up(x,y),press(k)}；结束调 h.end(win,msg)。
// h.stick={x,y} 范围 -1 到 1；h.a/h.b 是按钮按住；h.pa/h.pb 是这一帧刚按下。
var MG={games:[],cats:['打斗','动作','益智','反应','休闲','催眠'],W:360,H:560};
// 作者 12-17 防侵权：跟 neal.fun 最像的五个先下架，代码留着，改好玩法再从这里拿掉
var MG_OFF={n_pass:1,n_robot:1,n_dark:1,n_stim:1,n_spend:1};
MG.reg=function(g){if(!MG_OFF[g.id])MG.games.push(g)};
MG.rnd=function(a,b){return a+Math.random()*(b-a)};
MG.ri=function(n){return Math.floor(Math.random()*n)};
MG.cl=function(v,a,b){return Math.max(a,Math.min(b,v))};
MG.dist=function(a,b,c,d){return Math.hypot(a-c,b-d)};
MG.tx=function(c,s,x,y,sz,col,al){c.font='600 '+sz+'px system-ui,sans-serif';c.fillStyle=col||'#fff';c.textAlign=al||'center';c.fillText(s,x,y)};
MG.box=function(c,x,y,w,h,col,r){c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r||6);else c.rect(x,y,w,h);c.fill()};
MG.circ=function(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.283);c.fill()};
MG.bar=function(c,x,y,w,h,v,col){MG.box(c,x,y,w,h,'#0008',3);if(v>0)MG.box(c,x,y,w*MG.cl(v,0,1),h,col,3)};
MG.BA={x:292,y:488,r:36};MG.BB={x:222,y:520,r:30};
MG.Run=function(cv,g,cb){
  var r={cv:cv,c:cv.getContext('2d'),over:false,raf:0,ptr:{},sOrg:null,sNow:null};
  var ctl=g.ctl||'';var hasStick=ctl.indexOf('stick')>=0,hasAB=ctl.indexOf('ab')>=0;
  var h={W:MG.W,H:MG.H,t:0,stick:{x:0,y:0},a:false,b:false,pa:false,pb:false,keys:{},
    end:function(win,msg){if(r.over)return;r.over=true;cb&&cb.onEnd({win:!!win,score:Math.floor(r.inst.score||0),msg:msg||''})}};
  r.h=h;r.inst=g.make(h);
  function fit(){var d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth||MG.W,hh=cv.clientHeight||MG.H;r.sc=Math.min(w/MG.W,hh/MG.H);r.dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(hh*d);r.ox=(w-MG.W*r.sc)/2;r.oy=(hh-MG.H*r.sc)/2}
  r.fit=fit;fit();
  function pt(e){var b=cv.getBoundingClientRect();return[(e.clientX-b.left-r.ox)/r.sc,(e.clientY-b.top-r.oy)/r.sc]}
  function inBtn(p,B){return MG.dist(p[0],p[1],B.x,B.y)<=B.r+8}
  function press(k){if(k==='a'){h.a=true;h.pa=true}else{h.b=true;h.pb=true}if(r.inst.press)r.inst.press(k)}
  r.dn=function(e){var p=pt(e);try{cv.setPointerCapture(e.pointerId)}catch(x){}
    if(hasAB&&inBtn(p,MG.BA)){r.ptr[e.pointerId]='a';press('a');return}
    if(hasAB&&inBtn(p,MG.BB)){r.ptr[e.pointerId]='b';press('b');return}
    if(hasStick&&p[0]<MG.W*.55&&p[1]>MG.H*.35&&!r.sId){r.ptr[e.pointerId]='s';r.sId=e.pointerId;r.sOrg=p;r.sNow=p;return}
    r.ptr[e.pointerId]='g';if(r.inst.down)r.inst.down(p[0],p[1])};
  r.mv=function(e){var k=r.ptr[e.pointerId],p=pt(e);if(k==='s'){r.sNow=p;var dx=p[0]-r.sOrg[0],dy=p[1]-r.sOrg[1],d=Math.hypot(dx,dy),m=Math.min(d,46);h.stick.x=d>6?dx/d*m/46:0;h.stick.y=d>6?dy/d*m/46:0}else if(k==='g'||(!k&&r.inst.hover)){if(r.inst.move)r.inst.move(p[0],p[1])}};
  r.upf=function(e){var k=r.ptr[e.pointerId],p=pt(e);delete r.ptr[e.pointerId];if(k==='s'){r.sId=null;r.sOrg=null;h.stick.x=h.stick.y=0}else if(k==='a')h.a=false;else if(k==='b')h.b=false;else if(k==='g'&&r.inst.up)r.inst.up(p[0],p[1])};
  var KM={a:'l',arrowleft:'l',d:'r',arrowright:'r',w:'u',arrowup:'u',s:'d',arrowdown:'d'};
  r.kd=function(e){var k=e.key.toLowerCase();if(h.keys[k])return;h.keys[k]=true;if(k==='j'||k===' '||k==='z')press('a');else if(k==='k'||k==='x')press('b');if(r.inst.key)r.inst.key(k,true);if(KM[k]||k===' ')e.preventDefault()};
  r.ku=function(e){var k=e.key.toLowerCase();h.keys[k]=false;if(k==='j'||k===' '||k==='z')h.a=false;else if(k==='k'||k==='x')h.b=false;if(r.inst.key)r.inst.key(k,false)};
  cv.addEventListener('pointerdown',r.dn);cv.addEventListener('pointermove',r.mv);cv.addEventListener('pointerup',r.upf);cv.addEventListener('pointercancel',r.upf);
  addEventListener('keydown',r.kd);addEventListener('keyup',r.ku);addEventListener('resize',fit);
  function kstick(){if(r.sId)return;var K=h.keys,x=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),y=(K.s||K.arrowdown?1:0)-(K.w||K.arrowup?1:0);if(x&&y){x*=.71;y*=.71}h.stick.x=x;h.stick.y=y}
  r.step=function(dt){if(r.over)return;h.t+=dt;if(hasStick)kstick();if(r.inst.update)r.inst.update(dt);h.pa=false;h.pb=false};
  r.draw=function(){var c=r.c;c.setTransform(r.dpr,0,0,r.dpr,0,0);c.fillStyle='#0b1020';c.fillRect(0,0,cv.width,cv.height);c.save();c.translate(r.ox,r.oy);c.scale(r.sc,r.sc);c.beginPath();c.rect(0,0,MG.W,MG.H);c.clip();
    c.fillStyle='#182040';c.fillRect(0,0,MG.W,MG.H);r.inst.draw(c);
    if(hasStick){var o=r.sOrg||[70,500],n=r.sNow||o;c.globalAlpha=r.sOrg?.5:.25;MG.circ(c,o[0],o[1],46,'#fff');c.globalAlpha=r.sOrg?.8:.35;var k=MG.dist(n[0],n[1],o[0],o[1]);var m=Math.min(k,46)/(k||1);MG.circ(c,o[0]+(n[0]-o[0])*m,o[1]+(n[1]-o[1])*m,20,'#fff');c.globalAlpha=1}
    if(hasAB){var bt=g.btns||['A','B'];c.globalAlpha=h.a?.9:.45;MG.circ(c,MG.BA.x,MG.BA.y,MG.BA.r,'#e8715f');c.globalAlpha=1;MG.tx(c,bt[0],MG.BA.x,MG.BA.y+6,16);c.globalAlpha=h.b?.9:.45;MG.circ(c,MG.BB.x,MG.BB.y,MG.BB.r,'#5aa9e6');c.globalAlpha=1;MG.tx(c,bt[1],MG.BB.x,MG.BB.y+6,15)}
    if(r.inst.hud)MG.tx(c,r.inst.hud,12,24,15,'#cfd8f5','left');c.restore()};
  var last=performance.now();
  function loop(n){r.raf=requestAnimationFrame(loop);var dt=Math.min(.05,(n-last)/1000);last=n;r.step(dt);r.draw()}
  r.start=function(){last=performance.now();r.raf=requestAnimationFrame(loop)};
  r.stop=function(){cancelAnimationFrame(r.raf);cv.removeEventListener('pointerdown',r.dn);cv.removeEventListener('pointermove',r.mv);cv.removeEventListener('pointerup',r.upf);cv.removeEventListener('pointercancel',r.upf);removeEventListener('keydown',r.kd);removeEventListener('keyup',r.ku);removeEventListener('resize',fit)};
  return r};
// 声音：默认关，所有游戏共用一个开关，记在 localStorage 的 sndOn
MG.snd=false;try{MG.snd=localStorage.getItem('TH_mgSnd')==='1'}catch(e){}
MG.setSnd=function(v){MG.snd=!!v;try{localStorage.setItem('TH_mgSnd',v?'1':'0')}catch(e){}};
MG.ac=null;
MG.sfx=function(f,d,v,t){if(!MG.snd)return;try{MG.ac=MG.ac||new(window.AudioContext||window.webkitAudioContext)();var a=MG.ac,o=a.createOscillator(),g=a.createGain(),n=a.currentTime;o.type=t||'square';o.frequency.value=f;g.gain.setValueAtTime(v||.04,n);g.gain.exponentialRampToValueAtTime(.0008,n+(d||.08));o.connect(g);g.connect(a.destination);o.start(n);o.stop(n+(d||.08)+.02)}catch(e){}};
// ---------- 小游戏，每个是一页，页面文件在 games/ 下 ----------
MG.reg({id:'n_craft',name:'猫猫炼金',cat:'沙盒',desc:'按订单调出同样的颜色，五单交货。',how:'点瓶子加一滴，点交货。',ctl:'',btns:['',''],frame:'games/n_craft.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_sand',name:'落沙实验室',cat:'沙盒',desc:'沙子、水、火、植物，倒在一起会发生什么。',how:'选材料，在画面上画。',ctl:'',btns:['',''],frame:'games/n_sand.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_life',name:'生命游戏',cat:'沙盒',desc:'几条简单的规则，长出会动的图案。',how:'点格子放细胞，按开始。',ctl:'',btns:['',''],frame:'games/n_life.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_gravity',name:'引力沙盒',cat:'沙盒',desc:'扔几颗星星，看它们怎么绕着转。',how:'拖着扔出星星。',ctl:'',btns:['',''],frame:'games/n_gravity.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_meteor',name:'陨石砸下来',cat:'沙盒',desc:'陨石砸向猫屋，发射拦截弹挡住。',how:'点天空发射，炸圈里的陨石会碎。',ctl:'',btns:['',''],frame:'games/n_meteor.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_phone',name:'手机流水线',cat:'沙盒',desc:'订单要什么零件，就从传送带上点什么。',how:'点对零件，错一个扣两秒。',ctl:'',btns:['',''],frame:'games/n_phone.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_boids',name:'一群小鱼',cat:'沙盒',desc:'调鱼群的习性，伸猫爪吓它们。',how:'拖滑块，点水里。',ctl:'',btns:['',''],frame:'games/n_boids.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_wave',name:'水波池',cat:'沙盒',desc:'滴水、放波源、画墙，看水波怎么跑。',how:'选工具，点水面。',ctl:'',btns:['',''],frame:'games/n_wave.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_pendulum',name:'摆来摆去',cat:'沙盒',desc:'混沌双摆、摆波、沙摆画画。',how:'选一种摆，看它摆。',ctl:'',btns:['',''],frame:'games/n_pendulum.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_pass',name:'密码关',cat:'挑战',desc:'起个密码，规则一条比一条离谱。',how:'在框里改密码。',ctl:'',btns:['',''],frame:'games/n_pass.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_robot',name:'人机验证',cat:'挑战',desc:'一关关证明你不是机器人。',how:'照着每关的要求做。',ctl:'',btns:['',''],frame:'games/n_robot.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_circle',name:'套猫圈',cat:'挑战',desc:'猫在乱跑，画个圈把它套住。',how:'画一圈，圈要合上，别太大。',ctl:'',btns:['',''],frame:'games/n_circle.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_flag',name:'凭记忆画国旗',cat:'挑战',desc:'不看原图，把国旗涂出来。',how:'选颜色，涂格子。',ctl:'',btns:['',''],frame:'games/n_flag.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_guess',name:'猜数字',cat:'挑战',desc:'猜一个真实的数字，每次猜完猫说大了还是小了。',how:'填一个数，点猜。七次机会。',ctl:'',btns:['',''],frame:'games/n_guess.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_button',name:'猫说',cat:'挑战',desc:'猫下命令，你在限时里按对按钮，有时候命令是别按。',how:'看命令，点对的按钮。',ctl:'',btns:['',''],frame:'games/n_button.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_suspect',name:'谁偷了鱼',cat:'挑战',desc:'看线索，找出偷鱼的猫。',how:'点线索，选嫌疑猫。',ctl:'',btns:['',''],frame:'games/n_suspect.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_dark',name:'别被套路',cat:'挑战',desc:'只买一袋猫粮，躲开商城的套路。',how:'照任务买，看清每个按钮。',ctl:'',btns:['',''],frame:'games/n_dark.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_chain',name:'连锁反应',cat:'动作',desc:'点一下炸开，看能连上多少。',how:'点一次，等它连锁。',ctl:'',btns:['',''],frame:'games/n_chain.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_mow',name:'猫盾割草',cat:'动作',desc:'割草式生存，武器练满能进化。',how:'摇杆走，自动攻击，升级时选强化。',ctl:'',btns:['',''],frame:'games/o_mow.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_space',name:'猫猫星际战机',cat:'动作',desc:'太空射击，十种武器，捡到就换。',how:'拖动战机，自动开火。',ctl:'',btns:['',''],frame:'games/o_space.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_brick',name:'猫爪打砖块',cat:'动作',desc:'打砖块，连击、选强化、打猫头老大。',how:'拖动挡板接球打砖块。',ctl:'',btns:['',''],frame:'games/o_brick.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_dash',name:'冲刺猫闯关',cat:'动作',desc:'跑酷闯关，每日一关，还能跟自己的影子比。',how:'左右走，跳，冲刺。',ctl:'',btns:['',''],frame:'games/o_dash.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_stim',name:'越来越吵',cat:'放置',desc:'点一下，买升级，越来越热闹。',how:'点按钮，攒够了就买。',ctl:'',btns:['',''],frame:'games/n_stim.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_spend',name:'花光猫老板的钱',cat:'放置',desc:'两千亿鱼干，看你能不能花光。',how:'点买，点卖。',ctl:'',btns:['',''],frame:'games/n_spend.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_fold',name:'对折一张纸',cat:'放置',desc:'给你一个高度，猜纸要折几次才够高。',how:'点加减选折几次，再点确定。',ctl:'',btns:['',''],frame:'games/n_fold.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_xiu',name:'修仙放置',cat:'放置',desc:'打坐修炼，路上有奇遇，修高了能转世。',how:'点打坐，攒灵气突破。',ctl:'',btns:['',''],frame:'games/o_xiu.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_trolley',name:'猫镇电车',cat:'选择',desc:'开电车换道，吃鱼干，躲石头。',how:'点左右半屏，或者按方向键。',ctl:'',btns:['',''],frame:'games/n_trolley.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_settle',name:'来评评理',cat:'选择',desc:'两句话只有一句对，限时选出对的。',how:'点你觉得对的那句。',ctl:'',btns:['',''],frame:'games/n_settle.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_review',name:'给地球打分',cat:'选择',desc:'读猫的评价，猜它给了几颗星。',how:'读完点星数。',ctl:'',btns:['',''],frame:'games/n_review.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_checklist',name:'人生清单',cat:'选择',desc:'过十个岁月，每次选一个做法，别让数值掉到零。',how:'点你选的做法。',ctl:'',btns:['',''],frame:'games/n_checklist.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_space',name:'从猫到宇宙',cat:'探索',desc:'按从小到大的顺序，把五样东西点一遍。',how:'点最小的，再往大的点。点错三次这轮就算输。',ctl:'',btns:['',''],frame:'games/n_space.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_tiny',name:'从猫到原子',cat:'探索',desc:'猜一样东西比另一样大多少倍。',how:'拖滑块，点确定。猜得越准分越高。',ctl:'',btns:['',''],frame:'games/n_tiny.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_deep',name:'往深海里滑',cat:'探索',desc:'开着潜水艇往下沉，给深海里的动物拍照。',how:'拖着左右走，点鱼拍照。电池用完就上浮。',ctl:'',btns:['',''],frame:'games/n_deep.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_elevator',name:'太空电梯',cat:'探索',desc:'左右爪轮流按，沿着缆绳一路爬到月亮。',how:'左右爪轮着按，别连按同一只。力气会用完，歇一会儿再爬。',ctl:'',btns:['',''],frame:'games/n_elevator.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_future',name:'宇宙的未来',cat:'探索',desc:'两件很久以后的事，猜哪一件先发生。',how:'点你觉得先发生的那一件，看连对几次。',ctl:'',btns:['',''],frame:'games/n_future.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_alive',name:'谁同时活着',cat:'探索',desc:'请一个历史人物吃饭，只能请跟他同时活过的人。',how:'点名字选客人，再点请入座。坐错要扣分。',ctl:'',btns:['',''],frame:'games/n_alive.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_speed',name:'比比谁快',cat:'探索',desc:'两个选手跑同一段路，押谁先到。',how:'点你押的那个，看比赛，连胜加分。',ctl:'',btns:['',''],frame:'games/n_speed.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_lifestats',name:'星期几',cat:'数据',desc:'给你一个日子，猜它是星期几。',how:'点星期几。连对越多越好。',ctl:'',btns:['',''],frame:'games/n_lifestats.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_day',name:'过一周',cat:'数据',desc:'每天分配二十四小时，让体力、心情、作业撑过一周。',how:'拖滑块分时间，点过完这一天。',ctl:'',btns:['',''],frame:'games/n_day.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_now',name:'守护地球',cat:'数据',desc:'三十秒里接住地球上出生的宝宝，别点地震。',how:'点粉色的宝宝，别点红色的圈。',ctl:'',btns:['',''],frame:'games/n_now.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_army',name:'点兵布阵',cat:'策略',desc:'在格子里摆猫兵，打赢对面。',how:'点格子招兵，再点一下收回，点开打。',ctl:'',btns:['',''],frame:'games/n_army.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_stock',name:'猫股市',cat:'策略',desc:'三十天买卖股票，和两只猫比。',how:'点买卖，点下一天。',ctl:'',btns:['',''],frame:'games/n_stock.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_td',name:'猫守家塔防',cat:'策略',desc:'炮台挨着放有组合技，守住二十波。',how:'点空地放炮台，守住家。',ctl:'',btns:['',''],frame:'games/o_td.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_cards',name:'猫猫卡牌',cat:'策略',desc:'回合制卡牌，体力能存，捡宝贝一路打到巨像。',how:'点牌打出去，点结束回合。',ctl:'',btns:['',''],frame:'games/o_cards.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_dungeon',name:'猫猫地牢',cat:'策略',desc:'回合制地牢，油桶能点着，火会烧开。',how:'点方向走，碰到怪就打。',ctl:'',btns:['',''],frame:'games/o_dungeon.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_stars',name:'记星座',cat:'安静',desc:'星座亮三秒就消失，凭记忆把星连回去。',how:'先看三秒，再点两颗星连一条线。',ctl:'',btns:['',''],frame:'games/n_stars.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'n_ambient',name:'听声辨景',cat:'安静',desc:'听一段混在一起的声音，猜这是哪儿。',how:'先点开始，听完选一个地方。',ctl:'',btns:['',''],frame:'games/n_ambient.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_calm',name:'夜塘',cat:'安静',desc:'点池塘长花，等客人来。',how:'点水面，等一等。',ctl:'',btns:['',''],frame:'games/o_calm.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_fly',name:'萤火虫',cat:'安静',desc:'放萤火虫，看它们慢慢一起闪。',how:'点草地放，按住不动引过来。',ctl:'',btns:['',''],frame:'games/o_fly.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.reg({id:'o_music',name:'音乐盒',cat:'安静',desc:'圆盘上点音符，最外圈是猫。',how:'点圈上放音符。',ctl:'',btns:['',''],frame:'games/o_music.html',make:function(h){return{score:0,update:function(){},draw:function(c){}}}});
MG.cats=["全部", "沙盒", "挑战", "动作", "放置", "选择", "探索", "数据", "策略", "安静"];
// 小游戏壳：分类、列表、开一局、结算。MG.mount(root,{getBest,setBest,onExit})
MG.CSS='.mg{--b:#0f1530;--p:#1a2244;--l:#2f3b6b;--f:#e8ecfb;--d:#9aa6cf;--g:#ffc857;position:relative;background:var(--b);color:var(--f);font:15px/1.4 system-ui,"Noto Sans SC",sans-serif;height:100%;display:flex;flex-direction:column;box-sizing:border-box;user-select:none;-webkit-user-select:none}.mg *{box-sizing:border-box}.mg-h{display:flex;justify-content:space-between;align-items:center;padding:10px 12px}.mg-h b{font-size:18px;color:var(--g)}.mg button{font:inherit;color:var(--f);cursor:pointer}.mg button:focus-visible{outline:3px solid var(--f);outline-offset:2px}.mg-sb{padding:6px 12px;border-radius:14px;border:1px solid var(--l);background:transparent}.mg-t{display:flex;gap:6px;padding:0 12px 8px;overflow-x:auto}.mg-t button{flex:0 0 auto;white-space:nowrap;padding:7px 10px;border-radius:8px;border:1px solid var(--l);background:transparent;color:var(--d)}.mg-t button.on{background:var(--p);color:var(--f);border-color:var(--g)}.mg-l{flex:1;overflow:auto;padding:0 12px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;align-content:start}.mg-c{text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--l);background:var(--p)}.mg-c b{display:block;font-size:16px}.mg-c small{display:block;color:var(--d);margin-top:2px;font-size:13px}.mg-c i{display:block;color:var(--g);font-style:normal;font-size:12px;margin-top:4px}.mg-c i.mg-src{color:var(--d);font-size:11px;text-decoration:underline;cursor:pointer}.mg-p{position:absolute;inset:0;background:var(--b);display:none;flex-direction:column}.mg-p.on{display:flex}.mg-pb{display:flex;justify-content:space-between;align-items:center;padding:8px 12px}.mg-pb button{padding:6px 14px;border-radius:14px;border:1px solid var(--l);background:transparent}.mg-cv{flex:1;min-height:0;position:relative}.mg-cv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}.mg-r{position:absolute;inset:0;background:#070a18dd;display:none;align-items:center;justify-content:center;padding:16px}.mg-r.on{display:flex}.mg-rc{background:var(--p);border:1px solid var(--l);border-radius:12px;padding:18px;max-width:340px;width:100%;text-align:center}.mg-rc h2{margin:0 0 6px;color:var(--g)}.mg-rc p{margin:4px 0;color:var(--d)}.mg-rc button{margin:10px 4px 0;padding:10px 18px;border-radius:8px;border:0;background:var(--g);color:#2a1d00;font-weight:600}.mg-rc button.g{background:transparent;color:var(--d);border:1px solid var(--l)}.mg-rd{max-width:340px;text-align:left}.mg-rd h2{text-align:center}.mg-cv :where(button){background:var(--p);color:var(--f);border:1px solid var(--l);border-radius:8px}';
MG.mount=function(root,opt){
  opt=opt||{};var best=opt.getBest||function(id){try{return +localStorage.getItem('TH_mgBest_'+id)||0}catch(e){return 0}},setBest=opt.setBest||function(id,v){try{localStorage.setItem('TH_mgBest_'+id,String(v))}catch(e){}};
  var st=document.createElement('style');st.textContent=MG.CSS;root.appendChild(st);
  var el=document.createElement('div');el.className='mg';root.appendChild(el);
  el.innerHTML='<div class="mg-h"><b>小游戏</b><span><button class="mg-sb" id="mg-ex" style="margin-right:6px;display:none">返回</button><button class="mg-sb" id="mg-snd"></button></span></div><div class="mg-t" id="mg-t"></div><div class="mg-l" id="mg-l"></div><div class="mg-p" id="mg-p"><div class="mg-pb"><button id="mg-bk">退出</button><b id="mg-nm"></b><button id="mg-psn"></button></div><div class="mg-cv" id="mg-cv"></div><div class="mg-r" id="mg-r"><div class="mg-rc" id="mg-rc"></div></div></div>';
  var $=function(i){return el.querySelector('#'+i)};var cat=MG.cats[0],run=null,cur=null;
  function snd(){var t=MG.snd?'声音 开':'声音 关';$('mg-snd').textContent=t;$('mg-psn').textContent=t}
  function tog(){MG.setSnd(!MG.snd);snd();if(MG.snd)MG.sfx(660,.1)}
  $('mg-snd').onclick=tog;$('mg-psn').onclick=function(e){tog();e.target.blur()};snd();
  if(opt.onExit){$('mg-ex').style.display='';$('mg-ex').onclick=opt.onExit}
  function tabs(){$('mg-t').innerHTML=MG.cats.map(function(c){return '<button data-c="'+c+'" class="'+(c===cat?'on':'')+'">'+c+'</button>'}).join('');$('mg-t').querySelectorAll('button').forEach(function(b){b.onclick=function(){cat=b.dataset.c;tabs();list()}})}
// 灵感来源（作者 12-13 防侵权整改）：照别人的作品做的小游戏，在列表卡片上写明灵感来自哪里
var MG_SRC={o_cards:'杀戮尖塔',o_mow:'吸血鬼幸存者',n_craft:'neal.fun 的 Infinite Craft',n_sand:'Sandboxels',n_life:'数学家康威的生命游戏',n_meteor:'neal.fun 的 Asteroid Launcher',n_phone:'neal.fun 的 Design the Next iPhone',n_pass:'neal.fun 的 The Password Game',n_robot:'neal.fun 的 I’m Not a Robot',n_circle:'neal.fun 的 Draw a Perfect Circle',n_flag:'neal.fun 的 Draw Logos From Memory',n_suspect:'neal.fun 的 Unusual Suspects',n_dark:'neal.fun 的 Dark Patterns',n_stim:'neal.fun 的 Stimulation Clicker',n_spend:'neal.fun 的 Spend Bill Gates’ Money',n_fold:'neal.fun 的 Paper',n_trolley:'neal.fun 的 Absurd Trolley Problems',n_settle:'neal.fun 的 Let’s Settle This',n_review:'neal.fun 的 Earth Reviews',n_checklist:'neal.fun 的 Life Checklist',n_space:'neal.fun 的 The Size of Space',n_tiny:'neal.fun 的 Size of Life',n_deep:'neal.fun 的 The Deep Sea',n_elevator:'neal.fun 的 Space Elevator',n_future:'neal.fun 的 Universe Forecast',n_alive:'neal.fun 的 Who Was Alive',n_speed:'neal.fun 的 Speed',n_lifestats:'neal.fun 的 Life Stats',n_day:'neal.fun 的 Where Does the Day Go',n_army:'neal.fun 的 Battle Draw',n_stars:'neal.fun 的 Constellation Draw',n_ambient:'neal.fun 的 Ambient Chaos',n_now:'neal.fun',n_guess:'neal.fun',n_button:'neal.fun'};
// 点"灵感来自"打开原作（侵权审查 12-13：来源要能点开）。neal.fun 的都指首页，不猜具体网址
function mgSrcUrl(id){return id==='o_cards'?'https://store.steampowered.com/app/646570/':id==='o_mow'?'https://store.steampowered.com/app/1794680/':id==='n_sand'?'https://sandboxels.r74n.com/':id==='n_life'?'https://conwaylife.com/wiki/Conway%27s_Game_of_Life':'https://neal.fun/'}
  function list(){var gs=MG.games.filter(function(g){return cat==='全部'||g.cat===cat});$('mg-l').innerHTML=gs.map(function(g){var b=best(g.id);return '<button class="mg-c" data-i="'+g.id+'"><b>'+g.name+'</b><small>'+g.desc+'</small>'+(g.frame?(MG_SRC[g.id]?'<i class="mg-src" data-u="'+mgSrcUrl(g.id)+'">灵感来自 '+MG_SRC[g.id]+'</i>':''):'<i>'+(b?'最高 '+b:'没玩过')+'</i>')+'</button>'}).join('')||'<p style="color:var(--d)">这一类还没有游戏。</p>';$('mg-l').querySelectorAll('.mg-c').forEach(function(b){b.onclick=function(e){var u=e.target.closest&&e.target.closest('.mg-src[data-u]');if(u){window.open(u.dataset.u,'_blank','noopener');return}play(b.dataset.i)}})}
  function rules(g){return '<h2>'+g.name+'</h2><p>'+g.desc+'</p>'+(g.how?'<p>'+g.how+'</p>':'')+'<button id="mg-go">开始</button><button class="g" id="mg-no">不玩了</button>'}
  function play(id){var g=MG.games.filter(function(x){return x.id===id})[0];if(!g)return;cur=g;if(g.frame){$('mg-p').classList.add('on');$('mg-nm').textContent=g.name;begin(g);return}$('mg-p').classList.add('on');$('mg-nm').textContent=g.name;var rc=$('mg-rc'),rr=$('mg-r');rc.className='mg-rc mg-rd';rc.innerHTML=rules(g);rr.classList.add('on');$('mg-go').onclick=function(){begin(g)};$('mg-no').onclick=quit;$('mg-go').focus()}
  function begin(g){if(run)run.stop();var rr=$('mg-r');rr.classList.remove('on');if(g.frame){['mg-snd','mg-psn'].forEach(function(k){var sb=$(k);if(sb)sb.style.visibility='hidden'});var bx=$('mg-cv');bx.innerHTML='';var fr=document.createElement('iframe');fr.setAttribute('sandbox','allow-scripts allow-same-origin');fr.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';if(g.frame.charAt(0)==='<')fr.srcdoc=g.frame;else fr.src=g.frame;bx.appendChild(fr);run={stop:function(){bx.innerHTML=''}};MG.run=run;return}var cv=document.createElement('canvas');var box=$('mg-cv');box.innerHTML='';box.appendChild(cv);run=MG.Run(cv,g,{onEnd:function(res){fin(g,res)}});run.start();MG.run=run}
  function fin(g,res){var b=best(g.id),nb=res.score>b;if(nb)setBest(g.id,res.score);var rc=$('mg-rc');rc.className='mg-rc';rc.innerHTML='<h2>'+(res.win?'赢了':'结束')+'</h2><p>'+(res.msg||'')+'</p><p>得分 '+res.score+(nb?'，新纪录':'，最高 '+b)+'</p><button id="mg-ag">再来一局</button><button class="g" id="mg-bk2">回列表</button>';setTimeout(function(){$('mg-r').classList.add('on');$('mg-ag').onclick=function(){begin(g)};$('mg-bk2').onclick=quit;$('mg-ag').focus()},700)}
  function quit(){if(run){run.stop();run=null;MG.run=null}['mg-snd','mg-psn'].forEach(function(k){var sb=$(k);if(sb)sb.style.visibility=''});$('mg-r').classList.remove('on');$('mg-p').classList.remove('on');list()}
  $('mg-bk').onclick=quit;tabs();list();
  return {quit:quit,play:play,begin:begin,el:el}};

// ══════════════ 接进大厅：进出和第一次的规则卡片 ══════════════
let mgRoot = null, mgApi = null;
function mgTutPlay() {
    if (!mgRoot || mgRoot.querySelector('#mg-tut')) return;
    let d = document.createElement('div'); d.id = 'mg-tut';
    d.style.cssText = 'position:absolute; inset:0; z-index:5; background:rgba(5,8,20,.82); display:flex; align-items:center; justify-content:center; padding:20px;';
    d.innerHTML = '<div style="background:#1a2244; color:#e8ecfb; border:1px solid #2f3b6b; border-radius:14px; padding:20px; max-width:340px; font:15px/1.7 system-ui,sans-serif;">' +
        '<div style="font-size:18px; color:#ffc857; margin-bottom:8px;">小游戏</div>' +
        '四十多个小游戏，上面的页签按玩法分好了类。<br>点一个就进去，怎么玩里面会写。<br>点左上的退出回列表。<br>声音在每个游戏的右上角开。<br>' +
        '<button id="mg-tut-ok" style="margin-top:14px; width:100%; padding:10px; border:none; border-radius:10px; background:#ffc857; color:#1b1b2b; font:bold 15px system-ui; cursor:pointer;">知道了</button></div>';
    mgRoot.appendChild(d);
    let ok = function () { if (d.parentNode) d.parentNode.removeChild(d); tutMark('minigames'); };
    d.querySelector('#mg-tut-ok').onclick = ok;
}
tutRegister('minigames', function () { if (!mgRoot) mgEnter(); mgTutPlay(); });
function mgEnter() {
    if (mgRoot) return;
    nav('none');
    document.getElementById('ui-layer').classList.add('hidden');
    mgRoot = document.createElement('div'); mgRoot.id = 'mg-root';
    mgRoot.style.cssText = 'position:fixed; inset:0; z-index:60; background:#0b1020; overflow:hidden; touch-action:manipulation;';
    let inner = document.createElement('div'); inner.style.cssText = 'height:100%; max-width:560px; margin:0 auto; position:relative;';
    mgRoot.appendChild(inner); document.body.appendChild(mgRoot);
    mgApi = MG.mount(inner, { onExit: mgExit });
    if (tutShouldPlay('minigames')) mgTutPlay();
    addEventListener('keydown', mgEsc, true);
}
// Esc 一次退一层：教程卡、游戏中和规则页回列表、列表页回大厅
function mgEsc(e) {
    if (e.key !== 'Escape' || !mgRoot) return;
    e.preventDefault(); e.stopPropagation();
    let tut = mgRoot.querySelector('#mg-tut');
    if (tut) { let ok = tut.querySelector('#mg-tut-ok'); if (ok) ok.click(); return; }
    let pl = mgRoot.querySelector('#mg-p');
    if (pl && pl.classList.contains('on')) { try { mgApi.quit(); } catch (x) { } return; }
    mgExit();
}
function mgExit() {
    if (!mgRoot) return;
    removeEventListener('keydown', mgEsc, true);
    try { mgApi.quit(); } catch (e) { }
    if (mgRoot.parentNode) mgRoot.parentNode.removeChild(mgRoot);
    mgRoot = null; mgApi = null;
    nav('screen-lobby'); selectGameMode('minigames');
}
