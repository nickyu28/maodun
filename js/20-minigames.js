// ══════════════ 小游戏（大厅里的一个模式）══════════════
// 80 个单人小游戏，列表里平铺，不分类标签（代码里的 cat 只是整理用）。全局名都以 MG 开头，自己画自己的 canvas，不碰 3D 场景。
// 本文件的内容由 core、各类游戏、shell 拼成，进出和第一次教程在最下面（mgEnter、mgExit）。
// 小游戏合集：全局名都以 MG 开头。每个游戏 MG.reg({id,name,cat,desc,ctl,btns,make(h)})
// ctl：'' 无虚拟键，'stick' 左下摇杆，'stick+ab' 摇杆加右下两个按钮，'ab' 只有按钮。btns：两个按钮的字。
// make 返回 {score,hud,update(dt),draw(c),down(x,y),move(x,y),up(x,y),press(k)}；结束调 h.end(win,msg)。
// h.stick={x,y} 范围 -1 到 1；h.a/h.b 是按钮按住；h.pa/h.pb 是这一帧刚按下。
var MG={games:[],cats:['打斗','动作','益智','反应','休闲','催眠'],W:360,H:560};
MG.reg=function(g){MG.games.push(g)};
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
// ---------- 跑酷小子 ----------
MG.reg({id:'runner',name:'跑酷小子',cat:'动作',desc:'跟对手猫一起冲向终点线。',how:'箱子要跳，横杆要滑。撞到会减速。教练在跑道边喊，捡金币加分。比对手先到才算赢。',ctl:'ab',btns:['跳','滑'],make:function(h){
  var GY=450,LEN=4200,d=0,vy=0,y=0,jumps=0,slide=0,hp=3,inv=0,stun=0,sp=210,coins=0,obs=[],cn=[],rv={d:0,stun:0,k:0},rvp={},say='',sayT=0,hit=0;
  for(var x=500;x<LEN-300;x+=MG.rnd(220,330)){var k=Math.random()<.5?'box':'bar';obs.push({x:x,k:k});if(Math.random()<.6)for(var i=0;i<4;i++)cn.push({x:x+MG.rnd(-30,30)+i*26,y:k==='box'?GY-90-(i%2)*8:GY-24})}
  var crowd=[];for(var i=0;i<12;i++)crowd.push({x:MG.rnd(0,LEN),c:['#e8715f','#5aa9e6','#7fd38d','#c58cf0'][i%4]});
  return{score:0,get hud(){return '血 '+hp+'　金币 '+coins+'　'+Math.max(0,Math.round((LEN-d)/10))+' 米'},
  update:function(dt){inv-=dt;stun-=dt;sayT-=dt;slide=Math.max(0,slide-dt);
    sp=Math.min(300,210+d/40);if(stun>0)sp*=.4;d+=sp*dt;
    if(h.pa){if(y<=0){vy=520;jumps=1;MG.sfx(500,.05)}else if(jumps<2){vy=470;jumps=2;MG.sfx(560,.05)}}
    if(h.pb&&y<=0){slide=.55;MG.sfx(200,.05)}else if(h.pb&&y>0)vy=-600;
    vy-=1500*dt;y+=vy*dt;if(y<=0){y=0;vy=0;jumps=0}
    var near=null;for(var i=0;i<obs.length;i++){var o=obs[i],dx=o.x-d;if(dx>-30&&dx<60&&inv<=0){var hh=y;
      if(o.k==='box'&&hh<30&&Math.abs(dx)<26){hp--;inv=1;stun=.7;hit=.3;MG.sfx(110,.12)}
      if(o.k==='bar'&&slide<=0&&hh<40+30&&hh>=0&&Math.abs(dx)<18&&y<60){hp--;inv=1;stun=.7;hit=.3;MG.sfx(110,.12)}}
      if(!near&&dx>60&&dx<220)near=o}
    if(near&&sayT<=0){say=near.k==='box'?'跳！':'滑！';sayT=.7}
    for(var i=cn.length-1;i>=0;i--){var c=cn[i];if(Math.abs(c.x-d)<18&&Math.abs((GY-c.y)-y-14)<34){coins++;cn.splice(i,1);MG.sfx(880,.04)}}
    // 对手
    rv.stun-=dt;var rs=(206+Math.min(75,rv.d/45)+Math.sin(h.t*.7)*8)*(rv.stun>0?.4:1);rv.d+=rs*dt;
    for(var i=0;i<obs.length;i++){var o=obs[i];if(!rvp[i]&&rv.d>=o.x){rvp[i]=1;if(Math.random()<.16){rv.stun=.8;say='对手绊倒了';sayT=1}}}
    if(hit>0)hit-=dt;
    if(hp<=0)return h.end(false,'撞太多次，倒在 '+Math.round(d/10)+' 米');
    if(d>=LEN||rv.d>=LEN){var w=d>=rv.d;this.score=coins*10+(w?500:100)+hp*50;return h.end(w,w?'第一个冲线':'对手先到了')}
    this.score=coins*10+Math.round(d/20)},
  draw:function(c){c.fillStyle='#7fc4ff';c.fillRect(0,0,360,GY);c.fillStyle='#bfe3ff';for(var i=0;i<4;i++)MG.circ(c,((i*130-d*.1)%420+420)%420-30,100+i*22,26,'#fff');
    c.fillStyle='#3a7a4a';for(var i=0;i<6;i++){var px=((i*90-d*.3)%540+540)%540-60;c.beginPath();c.moveTo(px,GY);c.lineTo(px+60,GY-70);c.lineTo(px+120,GY);c.fill()}
    // 观众
    for(var i=0;i<crowd.length;i++){var cx=crowd[i].x-d;if(cx>-20&&cx<380){MG.circ(c,cx,GY+22,9,crowd[i].c);MG.box(c,cx-8,GY+30,16,16,crowd[i].c,4)}}
    c.fillStyle='#c9a46a';c.fillRect(0,GY,360,110);c.fillStyle='#a8844a';c.fillRect(0,GY,360,6);
    // 终点线
    var fx=LEN-d+90;if(fx<380){c.fillStyle='#fff';c.fillRect(fx,GY-90,6,90);for(var i=0;i<6;i++)MG.box(c,fx+6,GY-90+i*8,18,8,i%2?'#fff':'#222',0)}
    for(var i=0;i<obs.length;i++){var o=obs[i],ox=o.x-d+90;if(ox<-40||ox>380)continue;if(o.k==='box'){MG.box(c,ox-16,GY-34,32,34,'#b5651d',4);c.strokeStyle='#7a430f';c.lineWidth=2;c.strokeRect(ox-16,GY-34,32,34)}else{c.fillStyle='#555';c.fillRect(ox-3,GY-80,6,80);MG.box(c,ox-26,GY-72,52,12,'#e8715f',3)}}
    for(var i=0;i<cn.length;i++){var cx=cn[i].x-d+90;if(cx>-10&&cx<370)MG.circ(c,cx,cn[i].y,6,'#ffd34d')}
    // 对手
    var rx=90+(rv.d-d),ry=GY;if(rx>-30&&rx<390){MG.circ(c,rx,ry-14,13,'#8fd3a0');MG.circ(c,rx+4,ry-26,9,'#8fd3a0');if(rv.stun>0)MG.tx(c,'哎呀',rx,ry-48,14,'#fff');else MG.tx(c,'对手',rx,ry-48,12,'#cfe')}
    // 教练
    MG.circ(c,330,GY-6,12,'#ffd8a8');MG.box(c,322,GY+4,16,20,'#e8715f',4);if(sayT>0)MG.box(c,272,GY-58,64,26,'#fff',8),MG.tx(c,say,304,GY-40,15,'#1b1b2b');
    // 我
    var py=GY-y,sh=slide>0?.55:1;c.globalAlpha=inv>0&&Math.floor(h.t*20)%2?.4:1;c.save();c.translate(90,py);c.scale(1,sh);MG.circ(c,0,-14,13,'#ffb347');MG.circ(c,5,-27,9,'#ffb347');c.fillStyle='#ffb347';c.beginPath();c.moveTo(-1,-34);c.lineTo(2,-44);c.lineTo(6,-34);c.fill();c.restore();c.globalAlpha=1;
    var pr=MG.cl(d/LEN,0,1),rr=MG.cl(rv.d/LEN,0,1);c.fillStyle='#0008';c.fillRect(30,50,300,5);MG.circ(c,30+pr*300,52,5,'#ffb347');MG.circ(c,30+rr*300,52,4,'#8fd3a0')}}}});

// ---------- 平台冒险 ----------
MG.reg({id:'plat',name:'平台冒险',cat:'动作',desc:'横版过关，踩怪跳坑，找到旗子。',how:'摇杆左右走，跳键起跳，踩在怪头上能打败它，挥爪能打正面的怪。路上的老猫会给提示，还会送一颗心。',ctl:'stick+ab',btns:['跳','爪'],make:function(h){
  var GY=470,LW=2650,G=[[0,520],[600,1020],[1110,1540],[1640,2060],[2150,2650]],PL=[{x:250,y:380,w:100},{x:540,y:350,w:70},{x:1040,y:350,w:70},{x:1330,y:360,w:110},{x:1570,y:350,w:70},{x:1800,y:370,w:100},{x:2060,y:350,w:90},{x:2300,y:380,w:110}];
  var P={x:60,y:GY-28,vx:0,vy:0,hp:3,face:1,air:true,coy:0,inv:0,atk:0,cp:60},E=[],C=[],cam=0,coins=0,say='',sayT=0,gave=false,msg='',msgT=0;
  function sup(x,w){return G.some(function(g){return x+w>g[0]&&x<g[1]})}
  [[700,600,1000],[1200,1120,1520],[1700,1650,2040],[2250,2160,2640],[1380,1330,1440],[1830,1800,1900]].forEach(function(e){E.push({x:e[0],y:e[0]===1380||e[0]===1830?(e[0]===1380?360:370)-22:GY-22,a:e[1],b:e[2],d:1,dead:0})});
  for(var i=0;i<26;i++){var g=G[i%5];C.push({x:g[0]+60+(i*83)%(g[1]-g[0]-100),y:GY-50-(i%3)*18});}
  PL.forEach(function(p){C.push({x:p.x+p.w/2,y:p.y-24})});
  var N=[{x:300,t:'往右走，跳过坑。',g:0},{x:1560,t:'前面坑多，拿着。',g:1}];
  function land(){var w=20,hh=28;P.air=true;var gx=sup(P.x-w/2,w);
    if(P.vy>=0){var fy=P.y+hh/2;if(gx&&fy>=GY&&fy-P.vy*.02<=GY+14&&P.y<GY){P.y=GY-hh/2;P.vy=0;P.air=false;P.coy=.1;return}
      for(var i=0;i<PL.length;i++){var p=PL[i];if(P.x+w/2>p.x&&P.x-w/2<p.x+p.w&&fy>=p.y&&fy-P.vy*.02<=p.y+8){P.y=p.y-hh/2;P.vy=0;P.air=false;P.coy=.1;return}}}}
  function hurt(){if(P.inv>0)return;P.hp--;P.inv=1.2;P.vy=-300;P.vx=-P.face*140;MG.sfx(110,.12)}
  return{score:0,get hud(){return '血 '+P.hp+'　金币 '+coins},
  update:function(dt){P.inv-=dt;P.atk-=dt;P.coy-=dt;sayT-=dt;msgT-=dt;var sx=h.stick.x;P.vx+=(sx*150-P.vx)*Math.min(1,dt*12);if(Math.abs(sx)>.2)P.face=sx>0?1:-1;
    if(h.pa&&(!P.air||P.coy>0)){P.vy=-520;P.air=true;P.coy=0;MG.sfx(520,.05)}if(!h.a&&P.vy<-180)P.vy+=1200*dt*.6;
    if(h.pb&&P.atk<=0){P.atk=.28;MG.sfx(380,.05)}
    P.vy+=1300*dt;P.x+=P.vx*dt;P.y+=P.vy*dt;P.x=MG.cl(P.x,10,LW);land();
    if(P.y>620){P.hp--;if(P.hp<=0)return h.end(false,'掉进坑里了');P.x=P.cp;P.y=GY-60;P.vy=0;P.inv=1.2}
    for(var i=0;i<E.length;i++){var e=E[i];if(e.dead){e.dead-=dt;continue}e.x+=e.d*45*dt;if(e.x<e.a||e.x>e.b)e.d*=-1;
      var dx=e.x-P.x,dy=e.y-P.y;if(Math.abs(dx)<20&&Math.abs(dy)<24){if(P.vy>80&&P.y<e.y-6){e.dead=.4;P.vy=-340;coins+=2;MG.sfx(700,.06)}else hurt()}
      if(P.atk>.1&&Math.abs(dy)<22&&dx*P.face>0&&Math.abs(dx)<46&&!e.dead){e.dead=.4;coins+=2;MG.sfx(300,.06)}}
    E=E.filter(function(e){return !(e.dead&&e.dead<=0)});
    for(var i=C.length-1;i>=0;i--)if(Math.abs(C[i].x-P.x)<18&&Math.abs(C[i].y-P.y)<24){C.splice(i,1);coins++;MG.sfx(880,.04)}
    for(var i=0;i<N.length;i++){if(Math.abs(N[i].x-P.x)<70){say=N[i].t;sayT=.2;if(N[i].g===1&&!gave){gave=true;P.hp=Math.min(5,P.hp+1);msg='得到一颗心';msgT=1.4}}}
    if(P.x>1500)P.cp=1560;if(P.x>2100)P.cp=2170;
    if(P.x>=LW-30){this.score=coins*10+P.hp*100+300;return h.end(true,'到了旗子，金币 '+coins)}
    cam=MG.cl(P.x-140,0,LW-360);this.score=coins*10+Math.round(P.x/10)},
  draw:function(c){c.fillStyle='#8fd0ff';c.fillRect(0,0,360,560);for(var i=0;i<5;i++)MG.circ(c,((i*200-cam*.3)%900+900)%900-80,100+i*20,30,'#fff');
    c.fillStyle='#6ab27a';for(var i=0;i<6;i++){var px=((i*260-cam*.5)%1560+1560)%1560-120;c.beginPath();c.moveTo(px,GY);c.lineTo(px+110,GY-110);c.lineTo(px+220,GY);c.fill()}
    c.save();c.translate(-cam,0);
    for(var i=0;i<G.length;i++){c.fillStyle='#8a5a2b';c.fillRect(G[i][0],GY,G[i][1]-G[i][0],200);c.fillStyle='#5cbf4a';c.fillRect(G[i][0],GY,G[i][1]-G[i][0],10)}
    for(var i=0;i<PL.length;i++){var p=PL[i];c.fillStyle='#8a5a2b';c.fillRect(p.x,p.y,p.w,14);c.fillStyle='#5cbf4a';c.fillRect(p.x,p.y,p.w,6)}
    for(var i=0;i<C.length;i++)MG.circ(c,C[i].x,C[i].y,6,'#ffd34d');
    for(var i=0;i<E.length;i++){var e=E[i];c.save();c.translate(e.x,e.y);if(e.dead)c.scale(1,.4);MG.circ(c,0,0,12,'#b05fd1');c.fillStyle='#fff';c.fillRect(-6,-4,4,5);c.fillRect(2,-4,4,5);c.restore()}
    for(var i=0;i<N.length;i++){var nx=N[i].x;MG.circ(c,nx,GY-18,11,'#d9d9e6');MG.box(c,nx-8,GY-8,16,18,'#8a7ac0',4);if(sayT>0&&Math.abs(nx-P.x)<70)MG.box(c,nx-50,GY-72,100,26,'#fff',8),MG.tx(c,N[i].t,nx,GY-54,13,'#1b1b2b')}
    // 旗
    c.fillStyle='#fff';c.fillRect(LW-12,GY-110,5,110);c.fillStyle='#e8715f';c.beginPath();c.moveTo(LW-7,GY-110);c.lineTo(LW+30,GY-96);c.lineTo(LW-7,GY-82);c.fill();
    // 我
    c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;MG.circ(c,P.x,P.y,13,'#ffb347');MG.circ(c,P.x+P.face*5,P.y-13,9,'#ffb347');c.fillStyle='#10162a';c.fillRect(P.x+P.face*6-1,P.y-16,3,4);c.globalAlpha=1;
    if(P.atk>0){c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=4;c.beginPath();c.arc(P.x+P.face*18,P.y,22,P.face>0?-1:2.1,P.face>0?1:4.2);c.stroke()}
    c.restore();if(msgT>0)MG.tx(c,msg,180,260,24,'#ffc857')}}}});

// ---------- 赛车 ----------
MG.reg({id:'race',name:'公路赛车',cat:'动作',desc:'三辆对手车抢第一，路上还有慢车。',how:'摇杆左右打方向。加速键烧氮气，刹车键减速。撞到慢车会掉速。跑到终点排前两名算赢。',ctl:'stick+ab',btns:['氮气','刹车'],make:function(h){
  var LEN=9000,RW=250,RX=55,PY=440,P={s:0,x:180,v:0,spin:0,nit:100},T=[],R=[],say='',sayT=0,rank=4,names=['黑豹','白狐','红狼'],last=4;
  for(var s=500;s<LEN-300;s+=MG.rnd(150,260))T.push({s:s,x:RX+30+Math.random()*(RW-60),c:['#7a8aa3','#a3857a','#8aa37a'][MG.ri(3)]});
  for(var i=0;i<3;i++)R.push({s:-30-i*45,x:RX+50+i*70,v:0,sp:305+i*8,c:['#2b2b3a','#e8e8f0','#e8715f'][i],n:names[i],spin:0});
  function carRect(o){return{x:o.x,y:o.s}}
  return{score:0,get hud(){return '第 '+rank+' 名　'+Math.max(0,Math.round(LEN-P.s))+' 米'},
  update:function(dt){sayT-=dt;
    var top=(h.a&&P.nit>0)?470:330;if(h.a&&P.nit>0)P.nit-=45*dt;else P.nit=Math.min(100,P.nit+10*dt);if(h.b)top=170;
    if(P.spin>0){P.spin-=dt;top=120}
    P.v+=(top-P.v)*Math.min(1,dt*2.2);P.s+=P.v*dt;P.x=MG.cl(P.x+h.stick.x*190*dt*(P.spin>0?.3:1),RX+14,RX+RW-14);
    for(var i=0;i<T.length;i++){var t=T[i],dy=t.s-P.s;if(dy>-40&&dy<40&&Math.abs(t.x-P.x)<24&&P.spin<=0){P.spin=.8;P.v*=.3;MG.sfx(100,.15)}}
    for(var i=0;i<R.length;i++){var r=R[i];r.spin-=dt;var ahead=null;for(var j=0;j<T.length;j++){var dy=T[j].s-r.s;if(dy>0&&dy<130&&Math.abs(T[j].x-r.x)<34){ahead=T[j];break}}
      if(ahead){r.x+=(ahead.x>r.x?-1:1)*120*dt;r.v+=(r.sp*.7-r.v)*dt*3}else r.v+=((r.sp+(P.s>r.s+200?30:0))-r.v)*dt*2;
      r.x=MG.cl(r.x,RX+14,RX+RW-14);if(r.spin>0)r.v=100;r.s+=r.v*dt;
      for(var j=0;j<T.length;j++){var dy=T[j].s-r.s;if(Math.abs(dy)<30&&Math.abs(T[j].x-r.x)<22&&r.spin<=0){r.spin=.8}}
      var dy=r.s-P.s,dx=r.x-P.x;if(Math.abs(dy)<36&&Math.abs(dx)<26){P.x-=Math.sign(dx||1)*40*dt*5;r.x+=Math.sign(dx||1)*40*dt*5;P.v*=.97}}
    var rk=1;for(var i=0;i<R.length;i++)if(R[i].s>P.s)rk++;if(rk!==rank){if(rk<rank){say='超过了一辆';sayT=1}rank=rk}
    var done=P.s>=LEN;var rdone=R.filter(function(r){return r.s>=LEN}).length;
    if(done||rdone>=3){var rr=1+R.filter(function(r){return r.s>=P.s||r.s>=LEN}).length;this.score=Math.max(0,(5-rr)*400)+Math.round(P.s/10);return h.end(rr<=2,'第 '+rr+' 名冲线')}
    this.score=Math.round(P.s/10)},
  draw:function(c){c.fillStyle='#3d7a3a';c.fillRect(0,0,360,560);c.fillStyle='#4a4a58';c.fillRect(RX,0,RW,560);
    var off=P.s%80;c.fillStyle='#e8e8f0';for(var y=-80;y<560;y+=80)c.fillRect(RX+RW/2-3,y+off,6,40);c.fillStyle='#e8715f';c.fillRect(RX-6,0,6,560);c.fillRect(RX+RW,0,6,560);
    // 路边观众牌
    for(var i=0;i<8;i++){var sy=((i*160+P.s)%1280)/1280*620-60;MG.box(c,10,sy,30,22,'#ffd34d',4);MG.tx(c,'加油',25,sy+16,12,'#222');MG.circ(c,330,sy+10,8,['#e8715f','#5aa9e6','#c58cf0','#7fd38d'][i%4]);MG.box(c,324,sy+18,12,14,'#e8715f',3)}
    function car(x,y,col,sp){c.save();c.translate(x,y);if(sp>0)c.rotate(Math.sin(sp*30)*.6);MG.box(c,-13,-24,26,48,col,6);MG.box(c,-9,-14,18,12,'#aee',2);MG.box(c,-12,18,8,5,'#111',1);MG.box(c,4,18,8,5,'#111',1);c.restore()}
    for(var i=0;i<T.length;i++){var y=PY-(T[i].s-P.s);if(y>-40&&y<600)car(T[i].x,y,T[i].c,0)}
    for(var i=0;i<R.length;i++){var y=PY-(R[i].s-P.s);if(y>-40&&y<600){car(R[i].x,y,R[i].c,R[i].spin);MG.tx(c,R[i].n,R[i].x,y-30,11,'#fff')}}
    if(LEN-P.s<500){var fy=PY-(LEN-P.s)-20;c.fillStyle='#fff';c.fillRect(RX,fy,RW,16);for(var i=0;i<10;i++)if(i%2)MG.box(c,RX+i*25,fy,25,8,'#111',0)}
    car(P.x,PY,'#ffb347',P.spin);if(h.a&&P.nit>0){c.fillStyle='#ffa43c';c.beginPath();c.moveTo(P.x-6,PY+26);c.lineTo(P.x,PY+52);c.lineTo(P.x+6,PY+26);c.fill()}
    MG.bar(c,12,540,90,8,P.nit/100,'#5aa9e6');if(sayT>0)MG.tx(c,say,180,120,24,'#ffc857')}}}});

// ---------- 坦克大战 ----------
MG.reg({id:'tank',name:'坦克守窝',cat:'动作',desc:'守住猫窝，打光两关的敌方坦克。',how:'摇杆转向前进，开火键发炮。砖墙能打碎，铁墙打不动。友军炮手帮你守窝，窝被打掉就输了。',ctl:'stick+ab',btns:['炮','炮'],make:function(h){
  var CS=22,CO=15,OY=56,CW=15,CH=19,M,stage=0,P,A,en=[],bl=[],left=0,spawnT=0,lives=3,kills=0,base={x:7,y:CH-1,hp:1},msg='',msgT=0,sc=0,expl=[];
  var MAPS=[["...............","..#..#..#..#...","..#..#..#..#...","..#..####..#...","..#.........#..","....#..S..#....","..#.#.....#.#..","..#.#.###.#.#..","....#.....#....","..#...###...#..","..#.........#..","..#.#.....#.#..","....#.#.#.#....","..#.........#..","..#..#...#..#..","..#..#...#..#..","...............","......###......","......#.#......"],
  ["...............",".##.S.....S.##.",".##.#.###.#.##.",".....#.#.#.....","..#..#.#.#..#..","..#.....#...#..","S.#.#.#.#.#.#.S","....#.....#....","..#...S.S...#..","..##.#...#.##..","..#.........#..",".S#.#.#.#.#.#S.","..#.........#..","...#.......#...","..##.#####.##..","...............","......###......","......#.#......","......#.#......"]];
  function load(){M=MAPS[stage].map(function(r){return r.split('').map(function(ch){return ch==='#'?1:ch==='S'?2:0})});M[CH-1][7]=0;en=[];bl=[];left=stage===0?10:14;spawnT=1;base.hp=1;P={x:5*CS+CS/2,y:(CH-1)*CS+CS/2,dir:0,cd:0,inv:2,hp:1};A={x:9*CS+CS/2,y:(CH-1)*CS+CS/2,dir:0,cd:0,t:0,hp:1,lives:3,wx:9*CS+CS/2,ty:0};msg='第 '+(stage+1)+' 关';msgT=1.4}
  load();
  var DX=[0,1,0,-1],DY=[-1,0,1,0];
  function cell(x,y){var cx=Math.floor(x/CS),cy=Math.floor(y/CS);if(cx<0||cy<0||cx>=CW||cy>=CH)return 2;if(cx===base.x&&cy===base.y)return base.hp>0?3:0;return M[cy][cx]}
  function blocked(x,y,r){return cell(x-r,y-r)||cell(x+r,y-r)||cell(x-r,y+r)||cell(x+r,y+r)}
  function mv(t,dir,sp,dt){var nx=t.x+DX[dir]*sp*dt,ny=t.y+DY[dir]*sp*dt;if(!blocked(nx,ny,9)){t.x=nx;t.y=ny;return true}
    // 贴格修正
    if(DX[dir]===0)t.x+=(Math.round((t.x-CS/2)/CS)*CS+CS/2-t.x)*Math.min(1,dt*10);else t.y+=(Math.round((t.y-CS/2)/CS)*CS+CS/2-t.y)*Math.min(1,dt*10);return false}
  function fire(t,who){bl.push({x:t.x+DX[t.dir]*14,y:t.y+DY[t.dir]*14,dx:DX[t.dir],dy:DY[t.dir],w:who});MG.sfx(who==='p'?420:300,.04)}
  return{score:0,get hud(){return '命 '+lives+'　剩 '+(left+en.length)+' 辆'},
  update:function(dt){msgT-=dt;P.cd-=dt;P.inv-=dt;A.cd-=dt;
    var sx=h.stick.x,sy=h.stick.y;if(Math.abs(sx)>.3||Math.abs(sy)>.3){var d=Math.abs(sx)>Math.abs(sy)?(sx>0?1:3):(sy>0?2:0);P.dir=d;mv(P,d,100,dt)}
    if((h.pa||h.pb||(h.a&&P.cd<=-.0))&&P.cd<=0){P.cd=.42;fire(P,'p')}
    // 友军
    if(A.lives>0){A.t-=dt;var ex=null,ed=1e9;for(var i=0;i<en.length;i++){var dd=Math.abs(en[i].x-A.x);if(dd<ed&&en[i].y<A.y){ed=dd;ex=en[i]}}
      if(A.t<=0){A.t=.8+Math.random()*.8;if(ex&&Math.abs(ex.x-A.x)<14)A.dir=0;else A.dir=[0,0,1,3][MG.ri(4)]}
      if(A.dir===1&&A.x>11*CS)A.dir=3;if(A.dir===3&&A.x<8*CS)A.dir=1;if(A.dir===0&&A.y<(CH-6)*CS)A.dir=2;if(A.dir===2&&A.y>(CH-1)*CS)A.dir=0;
      mv(A,A.dir,60,dt);if(A.cd<=0&&A.dir===0&&ex&&Math.abs(ex.x-A.x)<14){A.cd=.9;fire(A,'a')}else if(A.cd<=-1.5){A.cd=.9;fire(A,'a')}}
    spawnT-=dt;if(spawnT<=0&&left>0&&en.length<4){spawnT=2.2;var sxs=[0,7,14],k=MG.ri(3),ty=Math.random()<.25+stage*.2?1:0;en.push({x:sxs[k]*CS+CS/2,y:CS/2,dir:2,cd:1,t:0,ty:ty,hp:ty?2:1,inv:1});left--}
    for(var i=0;i<en.length;i++){var e=en[i];e.cd-=dt;e.t-=dt;e.inv-=dt;if(e.t<=0){e.t=MG.rnd(.6,1.6);var r=Math.random();e.dir=r<.5?2:r<.7?(e.x<base.x*CS+CS/2?1:3):r<.85?MG.ri(4):e.dir}
      if(!mv(e,e.dir,e.ty?58:45,dt))e.t=0;if(e.cd<=0){e.cd=MG.rnd(1,2.2);fire(e,'e')}}
    for(var i=bl.length-1;i>=0;i--){var b=bl[i];b.x+=b.dx*230*dt;b.y+=b.dy*230*dt;var cx=Math.floor(b.x/CS),cy=Math.floor(b.y/CS),dead=false;
      if(cx<0||cy<0||cx>=CW||cy>=CH)dead=true;else if(cx===base.x&&cy===base.y&&base.hp>0){dead=true;if(b.w==="e"){base.hp=0;expl.push({x:b.x,y:b.y,t:.5})}}else if(M[cy][cx]===1){M[cy][cx]=0;dead=true;MG.sfx(150,.05)}else if(M[cy][cx]===2)dead=true;
      if(!dead){if(b.w!=='p'&&P.inv<=0&&Math.abs(b.x-P.x)<12&&Math.abs(b.y-P.y)<12){dead=true;lives--;P.inv=2;P.x=5*CS+CS/2;P.y=(CH-1)*CS+CS/2;expl.push({x:b.x,y:b.y,t:.4});MG.sfx(110,.15)}
        else if(b.w==='e'&&A.lives>0&&Math.abs(b.x-A.x)<12&&Math.abs(b.y-A.y)<12){dead=true;A.lives--;A.x=A.wx;A.y=(CH-1)*CS+CS/2;expl.push({x:b.x,y:b.y,t:.4})}
        else if(b.w!=='e')for(var j=en.length-1;j>=0;j--){var e=en[j];if(Math.abs(b.x-e.x)<12&&Math.abs(b.y-e.y)<12&&e.inv<=0){dead=true;e.hp--;if(e.hp<=0){en.splice(j,1);kills++;sc+=e.ty?200:100;expl.push({x:e.x,y:e.y,t:.4});MG.sfx(200,.1)}break}}
        else if(b.w==='e'){for(var j=0;j<bl.length;j++)if(j!==i&&bl[j].w!=='e'&&Math.abs(bl[j].x-b.x)<7&&Math.abs(bl[j].y-b.y)<7){dead=true;bl[j].x=-99;break}}}
      if(dead)bl.splice(i,1)}
    for(var i=expl.length-1;i>=0;i--){expl[i].t-=dt;if(expl[i].t<=0)expl.splice(i,1)}
    if(base.hp<=0)return h.end(false,'猫窝被打掉了，打倒 '+kills+' 辆');
    if(lives<=0)return h.end(false,'命用完了，打倒 '+kills+' 辆');
    if(!left&&!en.length){stage++;sc+=500;if(stage>=2){this.score=sc+lives*200;return h.end(true,'两关都守住了')}load()}
    this.score=sc},
  draw:function(c){c.fillStyle='#14161f';c.fillRect(0,0,360,560);c.save();c.translate(CO,OY);c.fillStyle='#232738';c.fillRect(0,0,CW*CS,CH*CS);
    for(var y=0;y<CH;y++)for(var x=0;x<CW;x++){if(M[y][x]===1){MG.box(c,x*CS+1,y*CS+1,CS-2,CS-2,'#b5653a',2);c.fillStyle='#8a4a2a';c.fillRect(x*CS+1,y*CS+CS/2,CS-2,2)}else if(M[y][x]===2){MG.box(c,x*CS+1,y*CS+1,CS-2,CS-2,'#9aa3b8',2);c.fillStyle='#cfd6e6';c.fillRect(x*CS+4,y*CS+4,6,6)}}
    if(base.hp>0){MG.circ(c,base.x*CS+CS/2,base.y*CS+CS/2,9,'#ffb347');c.fillStyle='#ffb347';c.beginPath();c.moveTo(base.x*CS+4,base.y*CS+8);c.lineTo(base.x*CS+7,base.y*CS);c.lineTo(base.x*CS+11,base.y*CS+6);c.moveTo(base.x*CS+20,base.y*CS+8);c.lineTo(base.x*CS+17,base.y*CS);c.lineTo(base.x*CS+13,base.y*CS+6);c.fill()}else MG.tx(c,'X',base.x*CS+CS/2,base.y*CS+17,20,'#e8715f');
    function tk(t,col,col2){c.save();c.translate(t.x,t.y);c.rotate(t.dir*Math.PI/2);MG.box(c,-10,-10,20,20,col,3);MG.box(c,-3,-16,6,14,col2,1);c.restore()}
    if(P.inv<=0||Math.floor(h.t*14)%2)tk(P,'#ffb347','#d98f2b');if(A.lives>0){tk(A,'#7fd38d','#4ea860');MG.tx(c,'友军',A.x,A.y-14,10,'#cfe')}
    for(var i=0;i<en.length;i++)tk(en[i],en[i].ty?(en[i].hp>1?'#c0392b':'#e8715f'):'#b0b0c0',en[i].ty?'#7a1f12':'#6b6b7a');
    for(var i=0;i<bl.length;i++)MG.circ(c,bl[i].x,bl[i].y,3,bl[i].w==='e'?'#ff8a8a':'#fff');
    for(var i=0;i<expl.length;i++){c.globalAlpha=expl[i].t*2;MG.circ(c,expl[i].x,expl[i].y,16*(1-expl[i].t),'#ffd34d');c.globalAlpha=1}
    c.restore();if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});

// ---------- 弓箭手守城 ----------
MG.reg({id:'archer',name:'弓箭手守城',cat:'动作',desc:'站在城墙上射箭，法师猫在旁边帮你。',how:'手指按住哪里就往哪射。箭雨键一次射一排。法师猫自己放火球，工匠每波修一点墙。守住六波。',ctl:'ab',btns:['连射','箭雨'],make:function(h){
  var WY=440,wall=100,ang=-1.57,aimX=180,aimY=100,shoot=false,cd=0,vol=0,ar=[],en=[],fb=[],wave=0,rest=1.5,sp=[],mageT=2,msg='',msgT=0,sc=0,fx=[],say='',sayT=0;
  var W=[[['f',6]],[['f',8],['b',3]],[['f',8],['s',3],['b',3]],[['f',10],['s',4],['b',5]],[['f',8],['s',5],['b',6],['r',1]],[['f',12],['s',6],['b',8],['r',2]]];
  var T={f:{hp:3,sp:30,r:11,c:'#7fc86a',dmg:3},s:{hp:9,sp:22,r:13,c:'#8a96b8',dmg:5},b:{hp:2,sp:70,r:9,c:'#e3a23c',dmg:2},r:{hp:40,sp:14,r:22,c:'#a8754a',dmg:20}};
  function nextWave(){wave++;msg='第 '+wave+' 波';msgT=1.5;W[wave-1].forEach(function(g){for(var i=0;i<g[1];i++)sp.push({t:MG.rnd(0,5+wave),k:g[0]})})}
  function shootAt(a,sp2){ar.push({x:180,y:WY-6,vx:Math.cos(a)*420,vy:Math.sin(a)*420,l:1.6,d:2})}
  return{score:0,get hud(){return '墙 '+Math.max(0,Math.round(wall))+'　第 '+wave+'/6 波'},
  down:function(x,y){aimX=x;aimY=y;shoot=true},move:function(x,y){aimX=x;aimY=y},up:function(){shoot=false},
  update:function(dt){msgT-=dt;cd-=dt;vol-=dt;mageT-=dt;sayT-=dt;
    var K=h.keys;if(K.a||K.arrowleft)ang-=1.8*dt;if(K.d||K.arrowright)ang+=1.8*dt;if(K.a||K.d||K.arrowleft||K.arrowright)ang=MG.cl(ang,-2.9,-.25);else ang=Math.atan2(aimY-(WY-6),aimX-180);ang=MG.cl(ang,-2.9,-.25);
    if((shoot||h.a)&&cd<=0){cd=.3;shootAt(ang);MG.sfx(480,.03)}
    if(h.pb&&vol<=0){vol=5;for(var i=-3;i<=3;i++)ar.push({x:180+i*14,y:WY-6,vx:Math.cos(-1.57+i*.12)*420,vy:Math.sin(-1.57+i*.12)*420,l:1.6,d:2});MG.sfx(600,.1)}
    for(var i=sp.length-1;i>=0;i--){sp[i].t-=dt;if(sp[i].t<=0){var k=sp[i].k,t=T[k];en.push({k:k,x:MG.rnd(20,340),y:k==='b'?90:50,hp:t.hp,mx:t.hp,t:t,hurt:0,cd:0});sp.splice(i,1)}}
    for(var i=0;i<ar.length;i++){var a=ar[i];a.x+=a.vx*dt;a.y+=a.vy*dt;a.l-=dt;for(var j=0;j<en.length;j++){var e=en[j];if(Math.abs(a.x-e.x)<e.t.r+3&&Math.abs(a.y-e.y)<e.t.r+3){e.hp-=a.d;e.hurt=.12;a.l=0;MG.sfx(220,.03);break}}}
    ar=ar.filter(function(a){return a.l>0&&a.x>-10&&a.x<370&&a.y>40});
    // 法师
    if(mageT<=0&&en.length){mageT=3.2;var tg=en.reduce(function(m,e){return e.y>m.y?e:m},en[0]);fb.push({x:310,y:WY-30,tx:tg.x,ty:tg.y,l:.5,fx:tg.x,fy:tg.y});say='火球';sayT=.8;MG.sfx(150,.12)}
    for(var i=fb.length-1;i>=0;i--){var f=fb[i];f.l-=dt;f.x+=(f.tx-f.x)*dt*5;f.y+=(f.ty-f.y)*dt*5;if(f.l<=0){for(var j=0;j<en.length;j++)if(Math.hypot(en[j].x-f.tx,en[j].y-f.ty)<50){en[j].hp-=5;en[j].hurt=.2}fx.push({x:f.tx,y:f.ty,t:.4});fb.splice(i,1)}}
    for(var i=en.length-1;i>=0;i--){var e=en[i];e.hurt-=dt;if(e.y<WY-e.t.r){e.y+=e.t.sp*dt;if(e.k==='b')e.x+=Math.sin(h.t*3+i)*30*dt}else{e.cd-=dt;if(e.cd<=0){e.cd=1;wall-=e.t.dmg;fx.push({x:e.x,y:WY,t:.2});MG.sfx(110,.06)}}
      if(e.hp<=0){sc+=e.k==='r'?200:e.k==='s'?40:20;en.splice(i,1);MG.sfx(300,.05)}}
    for(var i=fx.length-1;i>=0;i--){fx[i].t-=dt;if(fx[i].t<=0)fx.splice(i,1)}
    if(wall<=0)return h.end(false,'城墙塌了，守到第 '+wave+' 波');
    if(!en.length&&!sp.length){if(wave>=6){this.score=sc+Math.round(wall)*10;return h.end(true,'六波都守住了')}rest-=dt;if(rest<=0){if(wave>0){wall=Math.min(100,wall+18);say='修好了';sayT=1}rest=2;nextWave()}}
    this.score=sc},
  draw:function(c){c.fillStyle='#b8d9a0';c.fillRect(0,40,360,520);c.fillStyle='#9fc98a';for(var i=0;i<10;i++)c.fillRect((i*83)%340,60+(i*61)%350,40,6);
    for(var i=0;i<en.length;i++){var e=en[i];MG.circ(c,e.x,e.y,e.t.r,e.hurt>0?'#fff':e.t.c);if(e.k==='b'){c.strokeStyle='#fff8';c.lineWidth=2;c.beginPath();c.arc(e.x-8,e.y-4,7,3.4,6);c.stroke();c.beginPath();c.arc(e.x+8,e.y-4,7,3.4,6);c.stroke()}c.fillStyle='#10162a';c.fillRect(e.x-5,e.y-2,3,4);c.fillRect(e.x+3,e.y-2,3,4);if(e.mx>3)MG.bar(c,e.x-14,e.y-e.t.r-8,28,4,e.hp/e.mx,'#e8715f')}
    for(var i=0;i<ar.length;i++){var a=ar[i];c.strokeStyle='#5a3a1a';c.lineWidth=2;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x-a.vx*.025,a.y-a.vy*.025);c.stroke()}
    for(var i=0;i<fb.length;i++)MG.circ(c,fb[i].x,fb[i].y,8,'#ff8a3c');for(var i=0;i<fx.length;i++){c.globalAlpha=fx[i].t*2;MG.circ(c,fx[i].x,fx[i].y,40*(.4-fx[i].t)+8,'#ffb347');c.globalAlpha=1}
    c.fillStyle='#7a7a8a';c.fillRect(0,WY,360,70);for(var x=0;x<360;x+=30)c.fillRect(x,WY-10,18,12);c.fillStyle='#5c5c6a';c.fillRect(0,WY+8,360,4);
    // 自己
    c.save();c.translate(180,WY-6);MG.circ(c,0,-4,12,'#ffb347');c.rotate(ang+1.57);c.strokeStyle='#5a3a1a';c.lineWidth=3;c.beginPath();c.arc(0,-8,14,-1.1,1.1+3.14*0+0,false);c.stroke();c.restore();
    // 法师和工匠
    MG.circ(c,310,WY-12,11,'#c58cf0');c.fillStyle='#8a4ac0';c.beginPath();c.moveTo(300,WY-18);c.lineTo(310,WY-38);c.lineTo(320,WY-18);c.fill();MG.tx(c,'法师',310,WY+26,11,'#fff');if(sayT>0)MG.tx(c,say,310,WY-46,13,'#fff');
    MG.circ(c,50,WY-12,11,'#8fd3a0');MG.box(c,44,WY-4,12,14,'#8fd3a0',3);MG.tx(c,'工匠',50,WY+26,11,'#fff');
    MG.bar(c,12,WY+36,100,8,wall/100,'#e3a23c');MG.bar(c,248,WY+36,100,6,1-Math.max(0,vol)/5,'#5aa9e6');
    if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});
// ---------- 夜塘 ----------
MG.reg({id:'pond',name:'夜塘',cat:'催眠',desc:'点一点水面，看波纹慢慢散开。',how:'随便点。不用做什么，想走了按返回。',ctl:'',btns:['',''],make:function(h){
  var R=[],L=[],st=[];for(var i=0;i<46;i++)st.push({x:MG.rnd(0,360),y:MG.rnd(50,260),p:MG.rnd(0,6)});for(var i=0;i<5;i++)L.push({x:MG.rnd(30,330),y:MG.rnd(300,520),r:MG.rnd(16,26),v:MG.rnd(2,6),p:MG.rnd(0,6)});
  var N=[262,294,330,392,440];
  return{score:0,hud:'',down:function(x,y){R.push({x:x,y:y,t:0});MG.sfx(N[MG.ri(5)],.5)},move:function(x,y){if(Math.random()<.08)R.push({x:x,y:y,t:0})},
  update:function(dt){for(var i=R.length-1;i>=0;i--){R[i].t+=dt;if(R[i].t>4)R.splice(i,1)}for(var i=0;i<L.length;i++){L[i].x+=L[i].v*dt;if(L[i].x>400)L[i].x=-40}},
  draw:function(c){var g=c.createLinearGradient(0,40,0,560);g.addColorStop(0,'#0d1630');g.addColorStop(.5,'#16254a');g.addColorStop(1,'#0c1d36');c.fillStyle=g;c.fillRect(0,40,360,520);
    for(var i=0;i<st.length;i++){c.globalAlpha=.4+.4*Math.sin(h.t*.8+st[i].p);MG.circ(c,st[i].x,st[i].y,1.3,'#fff')}c.globalAlpha=1;MG.circ(c,290,100,18,'#f4eec8');
    c.fillStyle='#0a1426';c.fillRect(0,280,360,280);
    for(var i=0;i<L.length;i++){var l=L[i];c.save();c.translate(l.x,l.y+Math.sin(h.t*.6+l.p)*2);c.scale(1,.45);MG.circ(c,0,0,l.r,'#2c6a4a');c.restore();if(i%2===0)MG.circ(c,l.x+4,l.y-4,4,'#f6c6d6')}
    for(var i=0;i<R.length;i++){var r=R[i],k=r.t/4;c.globalAlpha=1-k;c.strokeStyle='#bcd6ff';c.lineWidth=1.5;for(var j=0;j<3;j++){var rr=(r.t-j*.35)*34;if(rr>0){c.beginPath();c.ellipse(r.x,r.y,rr,rr*.45,0,0,6.3);c.stroke()}}c.globalAlpha=1}}}}});

// ---------- 萤火虫 ----------
MG.reg({id:'fly',name:'萤火虫',cat:'催眠',desc:'按住屏幕，萤火虫会飘过来。',how:'按住一个地方，它们慢慢聚过来。松手就散开。想走了按返回。',ctl:'',btns:['',''],make:function(h){
  var F=[],tg=null;for(var i=0;i<46;i++)F.push({x:MG.rnd(0,360),y:MG.rnd(60,540),vx:0,vy:0,p:MG.rnd(0,6),s:MG.rnd(.6,1.2)});
  return{score:0,hud:'',down:function(x,y){tg={x:x,y:y};MG.sfx(330,.4)},move:function(x,y){if(tg){tg.x=x;tg.y=y}},up:function(){tg=null},
  update:function(dt){for(var i=0;i<F.length;i++){var f=F[i];f.p+=dt*f.s;var ax=Math.cos(f.p*.9+i)*14,ay=Math.sin(f.p*.7+i*2)*14;if(tg){var dx=tg.x-f.x,dy=tg.y-f.y,d=Math.hypot(dx,dy)+1;ax+=dx/d*Math.min(60,d*.6);ay+=dy/d*Math.min(60,d*.6)}f.vx+=ax*dt;f.vy+=ay*dt;f.vx*=Math.exp(-1.2*dt);f.vy*=Math.exp(-1.2*dt);f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.x<0||f.x>360)f.vx*=-1;if(f.y<50||f.y>550)f.vy*=-1}},
  draw:function(c){c.fillStyle='#070d12';c.fillRect(0,40,360,520);c.fillStyle='#0b1a14';c.beginPath();c.moveTo(0,560);for(var x=0;x<=360;x+=30)c.lineTo(x,500-Math.sin(x/40)*26-(x%60)*.5);c.lineTo(360,560);c.fill();
    for(var i=0;i<F.length;i++){var f=F[i],a=.35+.65*Math.max(0,Math.sin(f.p*2.2+i));c.globalAlpha=a*.35;MG.circ(c,f.x,f.y,9,'#d8ff7a');c.globalAlpha=a;MG.circ(c,f.x,f.y,2.2,'#f4ffc8')}c.globalAlpha=1}}}});

// ---------- 音乐盒 ----------
MG.reg({id:'musicbox',name:'音乐盒',cat:'催眠',desc:'点一下，转盘上多一个音，它自己会一直转。',how:'点转盘上的小圈放一个音，再点一下取消。放几个都行。想走了按返回。',ctl:'',btns:['',''],make:function(h){
  var CX=180,CY=300,RINGS=[70,105,140],NOTES=[523,466,392,349,294],pts=[],ang=0,last=-1,pulse=[];
  for(var r=0;r<3;r++)for(var k=0;k<8;k++)pts.push({r:r,k:k,on:false,a:k/8*6.283-1.57});
  pts[3].on=true;pts[12].on=true;pts[21].on=true;
  return{score:0,hud:'',down:function(x,y){var bi=-1,bd=22;for(var i=0;i<pts.length;i++){var p=pts[i],px=CX+Math.cos(p.a)*RINGS[p.r],py=CY+Math.sin(p.a)*RINGS[p.r],d=Math.hypot(px-x,py-y);if(d<bd){bd=d;bi=i}}if(bi>=0){pts[bi].on=!pts[bi].on;if(pts[bi].on)MG.sfx(NOTES[pts[bi].r+(pts[bi].k%2)],.4)}},
  update:function(dt){ang+=dt*.9;var k=Math.floor(((ang%6.283)/6.283)*8);for(var i=pulse.length-1;i>=0;i--){pulse[i].t-=dt;if(pulse[i].t<=0)pulse.splice(i,1)}if(k!==last){last=k;for(var i=0;i<pts.length;i++){var p=pts[i];if(p.on&&p.k===k){MG.sfx([523,466,392][p.r]*(p.k%2?1:.75),.35);pulse.push({i:i,t:.6})}}}},
  draw:function(c){c.fillStyle='#2a1f33';c.fillRect(0,40,360,520);for(var r=0;r<3;r++){c.strokeStyle='#5a4670';c.lineWidth=1.5;c.beginPath();c.arc(CX,CY,RINGS[r],0,6.28);c.stroke()}
    var a=ang%6.283-1.57;c.strokeStyle='#ffd34d88';c.lineWidth=3;c.beginPath();c.moveTo(CX,CY);c.lineTo(CX+Math.cos(a)*150,CY+Math.sin(a)*150);c.stroke();
    for(var i=0;i<pts.length;i++){var p=pts[i],px=CX+Math.cos(p.a)*RINGS[p.r],py=CY+Math.sin(p.a)*RINGS[p.r],pl=pulse.filter(function(q){return q.i===i})[0];if(p.on){MG.circ(c,px,py,pl?14+pl.t*10:11,['#e8715f','#ffd34d','#7fd38d'][p.r])}else{c.strokeStyle='#6a5a80';c.lineWidth=1.5;c.beginPath();c.arc(px,py,8,0,6.28);c.stroke()}}
    MG.circ(c,CX,CY,10,'#ffd34d')}}}});
// ---------- 小农场 ----------
MG.reg({id:'farm',name:'小农场',cat:'休闲',desc:'种菜卖菜，三天里赚够钱。',how:'走到地块前按操作键：空地播种，种下的浇水，熟了收菜。拿着菜走到右边摊位，按卖键换钱。商贩猫喊价，多等一会儿可能涨。',ctl:'stick+ab',btns:['操作','卖'],make:function(h){
  var P={x:60,y:430,fx:0,fy:-1,bag:0,seeds:6},plots=[],day=1,DT=45,dt0=0,money=0,GOAL=360,msg='',msgT=0,price=12,pt=0,hens=[{x:210,y:300,t:0,d:1},{x:130,y:330,t:2,d:-1}],say='',sayT=0,near=-1;
  for(var r=0;r<3;r++)for(var c=0;c<4;c++)plots.push({x:40+c*60,y:150+r*70,s:0,g:0});
  function nearPlot(){var best=-1,bd=48;for(var i=0;i<plots.length;i++){var p=plots[i],d=Math.hypot(p.x+25-P.x,p.y+25-P.y);if(d<bd){bd=d;best=i}}return best}
  function act(){var i=nearPlot();if(i<0){return}var p=plots[i];if(p.s===0){if(P.seeds>0){P.seeds--;p.s=1;p.g=0;MG.sfx(400,.05)}else{msg='没种子了，去买';msgT=1}}else if(p.s===1){p.s=2;p.g=0;MG.sfx(500,.05)}else if(p.s===3){p.s=0;P.bag++;MG.sfx(800,.05)}}
  function sell(){if(Math.hypot(P.x-320,P.y-320)<70){if(P.bag>0){money+=P.bag*price;msg='卖了 '+P.bag+' 个，得 '+P.bag*price;msgT=1.4;P.bag=0;MG.sfx(900,.1)}}else if(Math.hypot(P.x-320,P.y-420)<70){if(money>=3){money-=3;P.seeds+=3;msg='买了 3 包种子';msgT=1;MG.sfx(600,.05)}else{msg='钱不够';msgT=1}}}
  return{score:0,get hud(){return '第 '+day+'/3 天　钱 '+money+'/'+GOAL},
  press:function(k){if(k==='a')act();else sell()},
  update:function(dt){msgT-=dt;sayT-=dt;dt0+=dt;pt-=dt;P.x=MG.cl(P.x+h.stick.x*120*dt,16,344);P.y=MG.cl(P.y+h.stick.y*120*dt,100,520);
    if(Math.abs(h.stick.x)>.2||Math.abs(h.stick.y)>.2){}
    for(var i=0;i<plots.length;i++){var p=plots[i];if(p.s===2){p.g+=dt;if(p.g>=10){p.s=3}}}
    if(pt<=0){pt=6;price=Math.round(MG.cl(price+MG.rnd(-4,5),8,24));say='今天每个 '+price;sayT=3}
    for(var i=0;i<hens.length;i++){var hn=hens[i];hn.t-=dt;if(hn.t<=0){hn.t=MG.rnd(1,3);hn.d=Math.random()<.5?-1:1}hn.x=MG.cl(hn.x+hn.d*20*dt,150,300)}
    if(dt0>=DT){dt0=0;day++;for(var i=0;i<plots.length;i++)if(plots[i].s===3)plots[i].s=3;if(day>3){this.score=money*3+P.bag*5;return h.end(money>=GOAL,money>=GOAL?'攒够 '+money:'只攒了 '+money+'，差 '+(GOAL-money))}msg='第 '+day+' 天';msgT=1.4}
    this.score=money*3},
  draw:function(c){c.fillStyle='#9fd68a';c.fillRect(0,40,360,520);c.fillStyle='#8ac877';for(var i=0;i<8;i++)c.fillRect((i*79)%320,100+(i*47)%380,50,8);
    for(var i=0;i<plots.length;i++){var p=plots[i];MG.box(c,p.x,p.y,50,50,p.s?'#6b4a2a':'#8a6a3a',6);if(p.s===1)MG.circ(c,p.x+25,p.y+30,4,'#c9b27a');if(p.s===2){var k=p.g/10;MG.box(c,p.x+22,p.y+40-k*24,6,6+k*24,'#5cbf4a',2);c.fillStyle='#5aa9e655';c.fillRect(p.x,p.y,50,50)}if(p.s===3){MG.box(c,p.x+20,p.y+14,10,28,'#5cbf4a',2);MG.circ(c,p.x+25,p.y+16,9,'#ff7a3c')}if(i===nearPlot()){c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(p.x-2,p.y-2,54,54)}}
    for(var i=0;i<hens.length;i++){MG.circ(c,hens[i].x,hens[i].y,8,'#fff');MG.circ(c,hens[i].x+hens[i].d*6,hens[i].y-6,5,'#fff');MG.circ(c,hens[i].x+hens[i].d*10,hens[i].y-6,2,'#ff9b3c')}
    // 摊位与商贩
    MG.box(c,284,288,70,60,'#b5653a',5);MG.box(c,284,278,70,12,'#e8715f',3);MG.circ(c,319,312,12,'#e8d3a5');MG.tx(c,'收菜',319,364,12,'#fff');MG.box(c,284,394,70,50,'#6a8fc0',5);MG.tx(c,'种子 3元',319,424,12,'#fff');
    if(sayT>0)MG.box(c,236,244,118,24,'#fff',7),MG.tx(c,say,295,261,13,'#1b1b2b');
    MG.circ(c,P.x,P.y,12,'#ffb347');MG.circ(c,P.x+4,P.y-12,8,'#ffb347');if(P.bag>0){MG.circ(c,P.x+14,P.y,7,'#ff7a3c');MG.tx(c,'x'+P.bag,P.x+14,P.y-9,11,'#fff')}
    MG.tx(c,'种子 '+P.seeds,60,545,13,'#1b3a1a');MG.bar(c,200,538,140,8,dt0/DT,'#ffd34d');if(msgT>0)MG.tx(c,msg,180,100,20,'#1b3a1a')}}}});

// ---------- 雪坡滑行 ----------
MG.reg({id:'ski',name:'雪坡滑行',cat:'休闲',desc:'从山顶滑到山脚，穿旗门，躲树和石头。',how:'摇杆左右转弯。冲键压低身子加速，跳键越过石头。穿过红旗门有加分，对手滑雪的也在坡上。',ctl:'stick+ab',btns:['跳','冲'],make:function(h){
  var LEN=6000,P={x:180,y:0,vx:0,z:0,vz:0,hit:0},d=0,sp=170,obs=[],gates=[],riders=[],gm=0,sc=0,msg='',msgT=0,tuck=false,tr=0,coach='';
  for(var s=300;s<LEN-200;s+=MG.rnd(80,150)){var k=Math.random()<.55?'tree':'rock';obs.push({s:s,x:MG.rnd(30,330),k:k})}
  for(var s=500;s<LEN-300;s+=MG.rnd(380,520))gates.push({s:s,x:MG.rnd(100,260),got:0,pass:0});
  for(var i=0;i<3;i++)riders.push({s:60+i*30,x:80+i*100,v:160+i*8,c:['#5aa9e6','#c58cf0','#7fd38d'][i],hit:0});
  return{score:0,get hud(){return Math.max(0,Math.round((LEN-d)/10))+' 米　旗门 '+gm+'/'+gates.length},
  update:function(dt){msgT-=dt;P.hit-=dt;tuck=h.b;P.vx+=(h.stick.x*210-P.vx)*Math.min(1,dt*6);P.x=MG.cl(P.x+P.vx*dt,16,344);
    var top=tuck?290:210+Math.min(60,d/80);if(P.hit>0)top=60;sp+=(top-sp)*Math.min(1,dt*1.5);d+=sp*dt;
    if(h.pa&&P.z<=0){P.vz=360;MG.sfx(500,.05)}P.vz-=900*dt;P.z=Math.max(0,P.z+P.vz*dt);if(P.z<=0)P.vz=0;
    for(var i=0;i<obs.length;i++){var o=obs[i],ds=o.s-d;if(ds>-18&&ds<18&&Math.abs(o.x-P.x)<(o.k==='tree'?20:18)&&P.hit<=0){if(o.k==='rock'&&P.z>16)continue;P.hit=1;sp=60;msg='撞了';msgT=.8;MG.sfx(100,.15);sc=Math.max(0,sc-30)}}
    for(var i=0;i<gates.length;i++){var g=gates[i],ds=g.s-d;if(!g.pass&&ds<0){g.pass=1;if(Math.abs(g.x-P.x)<44){g.got=1;gm++;sc+=60;msg='过门';msgT=.6;MG.sfx(800,.06)}}}
    for(var i=0;i<riders.length;i++){var r=riders[i];r.s+=(r.v+Math.min(60,d/90))*dt;for(var j=0;j<obs.length;j++){var o=obs[j];if(Math.abs(o.s-r.s)<14&&Math.abs(o.x-r.x)<22){r.hit=1;r.x+=(r.x>o.x?1:-1)*30}}r.hit-=dt;r.x=MG.cl(r.x+Math.sin(h.t*.8+i*2)*20*dt,20,340);if(r.hit>0)r.s-=60*dt}
    var ahead=riders.filter(function(r){return r.s>d}).length;coach=ahead===0?'你是第一':'前面还有 '+ahead+' 个';
    if(d>=LEN){var rank=1+riders.filter(function(r){return r.s>=LEN}).length;this.score=sc+Math.max(0,(4-rank)*200)+Math.round(h.t<60?(60-h.t)*5:0);return h.end(rank<=2,'第 '+rank+' 名到山脚，过了 '+gm+' 个旗门')}
    this.score=sc+Math.round(d/20)},
  draw:function(c){c.fillStyle='#e9f3ff';c.fillRect(0,40,360,520);var off=d%60;c.fillStyle='#d8e8f8';for(var y=-60;y<560;y+=60)c.fillRect(0,y+off,360,3);
    function sy(s){return 130+(s-d)*1.1+0}
    for(var i=0;i<gates.length;i++){var g=gates[i],y=sy(g.s);if(y<40||y>560)continue;c.fillStyle=g.got?'#7fd38d':'#e8715f';c.fillRect(g.x-44,y-30,5,34);c.fillRect(g.x+40,y-30,5,34);c.fillStyle='#e8715f33';c.fillRect(g.x-44,y-4,88,3)}
    for(var i=0;i<obs.length;i++){var o=obs[i],y=sy(o.s);if(y<30||y>570)continue;if(o.k==='tree'){c.fillStyle='#2f7a4a';c.beginPath();c.moveTo(o.x,y-34);c.lineTo(o.x+16,y);c.lineTo(o.x-16,y);c.fill();c.fillStyle='#6b4a2a';c.fillRect(o.x-3,y,6,8)}else{MG.circ(c,o.x,y,12,'#8a8a9a');MG.circ(c,o.x-4,y-4,5,'#b0b0c0')}}
    for(var i=0;i<riders.length;i++){var r=riders[i],y=sy(r.s);if(y<30||y>560)continue;MG.circ(c,r.x,y-12,8,r.c);MG.box(c,r.x-6,y-6,12,12,r.c,3);c.strokeStyle='#555';c.lineWidth=2;c.beginPath();c.moveTo(r.x-9,y+8);c.lineTo(r.x+9,y+8);c.stroke();if(r.hit>0)MG.tx(c,'哎',r.x,y-26,13,'#e8715f')}
    // 我
    var y=sy(d)+60-P.z;c.globalAlpha=.25;MG.circ(c,P.x,sy(d)+68,9,'#000');c.globalAlpha=1;c.globalAlpha=P.hit>0&&Math.floor(h.t*20)%2?.4:1;var sq=tuck?.7:1;c.save();c.translate(P.x,y);c.scale(1,sq);MG.circ(c,0,-14,9,'#ffb347');MG.box(c,-7,-8,14,14,'#e8715f',3);c.restore();c.strokeStyle='#333';c.lineWidth=3;c.beginPath();c.moveTo(P.x-11,y+8);c.lineTo(P.x+11,y+8);c.stroke();c.globalAlpha=1;
    MG.tx(c,coach,300,66,13,'#2a4a6a');var pr=MG.cl(d/LEN,0,1);c.fillStyle='#0004';c.fillRect(346,70,5,460);MG.circ(c,348.5,70+pr*460,5,'#ffb347');
    if(msgT>0)MG.tx(c,msg,180,200,24,'#2a4a6a')}}}});

// ---------- 猫咪咖啡店 ----------
MG.reg({id:'cafe',name:'猫咪咖啡店',cat:'休闲',desc:'开一场九十秒的店，客人点什么上什么。',how:'先点一位客人，再点下面他要的。客人头上的气泡是他的单，上错了他会不高兴，等太久会走。老板猫在柜台后面看着你。',ctl:'',btns:['',''],make:function(h){
  var ITEMS=[{n:'咖啡',c:'#8a5a3a',p:6},{n:'蛋糕',c:'#ffb3c1',p:9},{n:'茶',c:'#7fd38d',p:5},{n:'三明治',c:'#e3c27a',p:10}],seat=[{x:60},{x:150},{x:240},{x:330}],cu=[null,null,null,null],sel=-1,coins=0,lost=0,gT=1.5,T0=90,fb=[],boss='加油。',bT=0,GOAL=130;
  function find(x,y){for(var i=0;i<4;i++)if(Math.abs(x-seat[i].x)<36&&y>150&&y<340)return i;return -1}
  function serve(k){if(sel<0||!cu[sel])return;var cs=cu[sel];if(cs.o===k){var tip=Math.round(cs.pat/cs.max*4);coins+=ITEMS[k].p+tip;fb.push({x:seat[sel].x,y:230,t:.8,s:'+'+(ITEMS[k].p+tip),c:'#ffd34d'});MG.sfx(800,.08);cu[sel]=null;sel=-1;boss=['不错。','好。','客人笑了。'][MG.ri(3)];bT=1.5}else{cs.pat-=3;fb.push({x:seat[sel].x,y:230,t:.8,s:'上错了',c:'#e8715f'});MG.sfx(100,.08);boss='看清楚。';bT=1.5}}
  return{score:0,get hud(){return '钱 '+coins+'/'+GOAL+'　'+Math.max(0,Math.ceil(T0-h.t))+' 秒'},
  down:function(x,y){var i=find(x,y);if(i>=0&&cu[i]){sel=i;MG.sfx(500,.03);return}if(y>400&&y<500){var k=Math.floor((x-12)/87);if(k>=0&&k<4)serve(k)}},
  update:function(dt){bT-=dt;gT-=dt;if(gT<=0){gT=MG.rnd(2,4)-Math.min(1,h.t/60);var f=[];for(var i=0;i<4;i++)if(!cu[i])f.push(i);if(f.length){var i=f[MG.ri(f.length)];var mx=MG.rnd(9,15);cu[i]={o:MG.ri(4),pat:mx,max:mx,c:['#ffd8a8','#c9a0f0','#a0d8f0','#f0a0b8'][MG.ri(4)]}}}
    for(var i=0;i<4;i++){var cs=cu[i];if(cs){cs.pat-=dt;if(cs.pat<=0){cu[i]=null;lost++;if(sel===i)sel=-1;fb.push({x:seat[i].x,y:230,t:.8,s:'走了',c:'#e8715f'});MG.sfx(120,.08)}}}
    for(var i=fb.length-1;i>=0;i--){fb[i].t-=dt;if(fb[i].t<=0)fb.splice(i,1)}
    if(lost>=6)return h.end(false,'跑了太多客人');if(h.t>=T0){this.score=coins*5-lost*10;return h.end(coins>=GOAL,'赚了 '+coins+'，走了 '+lost+' 位')}
    this.score=coins*5-lost*10},
  draw:function(c){c.fillStyle='#f3e3c8';c.fillRect(0,40,360,520);c.fillStyle='#d9b88f';c.fillRect(0,340,360,18);c.fillStyle='#b58a5a';c.fillRect(0,358,360,80);
    // 老板
    MG.circ(c,320,92,14,'#fff');MG.box(c,308,106,24,30,'#e8715f',5);MG.tx(c,'老板',320,152,11,'#6a4a2a');if(bT>0)MG.box(c,222,70,86,24,'#fff',7),MG.tx(c,boss,265,87,13,'#1b1b2b');
    for(var i=0;i<4;i++){var s=seat[i],cs=cu[i];MG.box(c,s.x-30,310,60,8,'#8a5a2b',3);if(cs){if(sel===i){c.strokeStyle='#ffd34d';c.lineWidth=3;c.strokeRect(s.x-34,196,68,130)}MG.circ(c,s.x,250,22,cs.c);MG.circ(c,s.x-8,246,3,'#222');MG.circ(c,s.x+8,246,3,'#222');MG.box(c,s.x-18,272,36,36,cs.c,8);
      MG.box(c,s.x-26,170,52,26,'#fff',10);MG.tx(c,ITEMS[cs.o].n,s.x,189,13,'#1b1b2b');var k=cs.pat/cs.max;MG.bar(c,s.x-24,200,48,5,k,k>.4?'#7fd38d':'#e8715f')}}
    for(var k=0;k<4;k++){var x=12+k*87;MG.box(c,x,410,78,70,ITEMS[k].c,12);MG.tx(c,ITEMS[k].n,x+39,452,16,'#fff')}
    for(var i=0;i<fb.length;i++){c.globalAlpha=fb[i].t;MG.tx(c,fb[i].s,fb[i].x,fb[i].y-(.8-fb[i].t)*40,16,fb[i].c);c.globalAlpha=1}
    MG.bar(c,12,510,336,8,MG.cl(coins/GOAL,0,1),'#ffd34d');MG.tx(c,sel<0?'先点一位客人':'点他要的',180,540,14,'#6a4a2a')}}}});
// 打斗类：擂台格斗、剑客对决、乱斗场、相扑、拳击台
MG.fighter=function(c,x,y,f,col,o){o=o||{};c.save();c.translate(x,y);if(o.hurt>0)c.globalAlpha=.55+Math.sin(o.hurt*60)*.3;
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,2,18,5,0,0,6.283);c.fill();
  var lw=Math.sin((o.walk||0)*12)*5;MG.box(c,-9+lw,-14,7,14,'#2a2a3a',2);MG.box(c,2-lw,-14,7,14,'#2a2a3a',2);
  MG.box(c,-12,-46,24,34,col,6);MG.circ(c,0,-56,13,col);
  c.fillStyle=col;c.beginPath();c.moveTo(-12,-62);c.lineTo(-8,-76);c.lineTo(-2,-66);c.moveTo(12,-62);c.lineTo(8,-76);c.lineTo(2,-66);c.fill();
  c.fillStyle='#10162a';c.fillRect(f*4-1+(f>0?0:-3),-58,3,4);c.fillRect(f*4+f*7-1+(f>0?0:-3),-58,3,4);
  var ax=f*8,ay=-36;c.strokeStyle=col;c.lineWidth=8;c.lineCap='round';c.beginPath();
  if(o.atk>0){c.moveTo(ax,ay);c.lineTo(ax+f*(10+34*o.atk),ay-2);c.stroke();MG.circ(c,ax+f*(14+34*o.atk),ay-2,6,'#fff3d0')}
  else if(o.wind>0){c.moveTo(ax,ay);c.lineTo(ax+f*6,ay-28);c.stroke();MG.circ(c,ax+f*6,ay-32,6,'#fff3d0');MG.tx(c,'!',0,-92,20,'#ff5d5d')}
  else{c.moveTo(ax,ay);c.lineTo(ax+f*12,ay+10);c.stroke()}
  if(o.blk){c.strokeStyle='#8fd3ff';c.lineWidth=5;c.beginPath();c.arc(f*10,-34,24,f>0?-1.2:Math.PI-1.2+0,f>0?1.2:Math.PI+1.2,false);c.stroke()}
  c.restore()};
MG.crowd=function(c,t,hype){var cols=['#e8715f','#5aa9e6','#7fd38d','#c58cf0','#ffc857','#f78fb3'];for(var i=0;i<8;i++){var x=24+i*44,b=Math.abs(Math.sin(t*(3+i%3)+i))*(hype>0?10:3);MG.circ(c,x,128-b,11,cols[i%6]);MG.box(c,x-9,128-b+10,18,16,cols[i%6],4);c.fillStyle='#10162a';c.fillRect(x-4,126-b,2,3);c.fillRect(x+2,126-b,2,3)}};

// ---------- 擂台格斗 ----------
MG.reg({id:'ring',name:'擂台格斗',cat:'打斗',desc:'侧面对打三个擂主，观众在台下喊。',how:'摇杆左右走，往上拨是跳。拳打人，挡住正面的拳。对手举手时是蓄力，你打中它就能打断。',ctl:'stick+ab',btns:['拳','挡'],make:function(h){
  var G=430,EN=[{n:'小猪',hp:70,spd:70,dmg:7,wind:.5,blk:.1,cd:1.3,col:'#f7a8b8'},{n:'黑熊',hp:100,spd:55,dmg:11,wind:.45,blk:.2,cd:1.1,col:'#8a6a52'},{n:'狼拳王',hp:120,spd:95,dmg:12,wind:.32,blk:.35,cd:.85,col:'#aab4c8'}];
  var rd=0,P={x:90,y:G,vy:0,hp:100,atk:0,cd:0,blk:false,hurt:0,walk:0},E,wait=0,msg='',msgT=0,hype=0,sc=0,hits=0;
  function spawn(){var d=EN[rd];E={d:d,x:280,y:G,hp:d.hp,mx:d.hp,st:'idle',t:0,cd:1,atk:0,blk:0,hurt:0,walk:0,wind:0};msg='第 '+(rd+1)+' 位：'+d.n;msgT=1.6}
  spawn();
  function hurtE(n){if(E.blk>0)n*=.15;E.hp-=n;E.hurt=.25;E.x+=(E.x>P.x?1:-1)*(E.blk>0?4:14);if(E.blk<=0&&E.st==='wind'){E.st='back';E.t=.5;E.wind=0}hype=.5;MG.sfx(180,.06);sc+=Math.round(n)}
  function hurtP(n){if(P.blk&&((E.x>P.x)===(true))){n*=.15;MG.sfx(300,.05)}else{MG.sfx(120,.1)}P.hp-=n;P.hurt=.3;P.x+=(P.x<E.x?-1:1)*12;hype=.5}
  return{score:0,get hud(){return '擂主 '+Math.min(rd+1,3)+'/3'},
  update:function(dt){hype-=dt;msgT-=dt;P.hurt-=dt;E.hurt-=dt;P.cd-=dt;P.atk=Math.max(0,P.atk-dt);E.atk=Math.max(0,E.atk-dt);E.blk-=dt;
    var f=E.x>P.x?1:-1,onG=P.y>=G;
    if(wait>0){wait-=dt;if(wait<=0)spawn();this.score=sc+rd*300;return}
    P.blk=h.b&&onG&&P.atk<=0;
    if(!P.blk&&P.hurt<=0){P.x+=h.stick.x*150*dt;P.walk+=Math.abs(h.stick.x)*dt}
    if(h.stick.y<-.6&&onG){P.vy=-430}P.vy+=1200*dt;P.y+=P.vy*dt;if(P.y>=G){P.y=G;P.vy=0}
    P.x=MG.cl(P.x,30,330);
    if(h.pa&&P.cd<=0&&!P.blk){P.atk=.2;P.cd=.38;MG.sfx(500,.04);if(Math.abs(E.x-P.x)<64&&Math.abs(E.y-P.y)<50&&((E.x-P.x>0)===(f>0)))hurtE(9);}
    // enemy
    var d=E.d,dist=Math.abs(E.x-P.x);E.t-=dt;E.cd-=dt;
    if(E.hurt>0){}else if(E.st==='idle'){var want=52;if(dist>want+8){E.x+=(P.x>E.x?1:-1)*d.spd*dt;E.walk+=dt}else if(dist<want-14){E.x+=(P.x>E.x?-1:1)*d.spd*.6*dt}
      if(dist<70&&E.cd<=0){E.st='wind';E.t=d.wind;E.wind=1}
      if(P.atk>0&&dist<80&&Math.random()<d.blk*dt*6){E.blk=.45}}
    else if(E.st==='wind'){if(E.t<=0){E.st='back';E.t=.55;E.wind=0;E.atk=.2;E.cd=d.cd*(.8+Math.random()*.7);if(Math.abs(E.x-P.x)<74&&Math.abs(E.y-P.y)<52)hurtP(d.dmg)}}
    else if(E.st==='back'){E.x+=(P.x>E.x?-1:1)*d.spd*.8*dt;if(E.t<=0)E.st='idle'}
    E.x=MG.cl(E.x,30,330);
    if(E.hp<=0){rd++;sc+=100;if(rd>=3){this.score=sc+rd*300+Math.round(P.hp)*3;return h.end(true,'三位擂主都打趴了')}P.hp=Math.min(100,P.hp+25);wait=1.4;msg='赢了一场';msgT=1.2}
    if(P.hp<=0)return h.end(false,'被打趴了，打倒 '+rd+' 位');
    this.score=sc+rd*300},
  draw:function(c){c.fillStyle='#2a2147';c.fillRect(0,0,360,G+4);c.fillStyle='#4a3a2a';c.fillRect(0,G,360,130);c.fillStyle='#e8c16a';c.fillRect(0,G,360,5);
    c.strokeStyle='#ff5d5d';c.lineWidth=3;for(var i=0;i<3;i++){c.beginPath();c.moveTo(0,300+i*38);c.lineTo(360,300+i*38);c.stroke()}
    MG.crowd(c,h.t,hype);var f=E.x>P.x?1:-1;
    MG.fighter(c,P.x,P.y,f,'#ffb347',{atk:P.atk>0?1-P.atk/.2:0,blk:P.blk,hurt:P.hurt,walk:P.walk});
    MG.fighter(c,E.x,E.y,-f,E.d.col,{atk:E.atk>0?1-E.atk/.2:0,blk:E.blk>0,hurt:E.hurt,wind:E.wind,walk:E.walk});
    MG.bar(c,12,38,140,12,P.hp/100,'#7fd38d');MG.bar(c,208,38,140,12,E.hp/E.mx,'#e8715f');MG.tx(c,E.d.n,348,64,13,'#cfd8f5','right');MG.tx(c,'你',12,64,13,'#cfd8f5','left');
    if(msgT>0)MG.tx(c,msg,180,200,24,'#ffc857')}}}});

// ---------- 剑客对决 ----------
MG.reg({id:'duel',name:'剑客对决',cat:'打斗',desc:'看对手剑举哪里，挡对了再反击。',how:'对手剑举高就按上挡，剑压低就按下挡。挡对了他会露破绽，这时按任意键砍他。有人会假动作。',ctl:'ab',btns:['上挡','下挡'],make:function(h){
  var OP=[{n:'学徒',hp:3,tel:.95,fake:0,col:'#9fd3a0',say:'来吧。'},{n:'浪人',hp:4,tel:.75,fake:.25,col:'#d3b08f',say:'小心假招。'},{n:'剑圣',hp:5,tel:.6,fake:.45,col:'#c9a0f0',say:'看清楚了。'}];
  var i=0,P={hp:4},E,st='idle',t=1,mode=null,fake=false,flip=0,msg='',msgT=0,sc=0,flash=0,master=['看他的手，别看剑尖。','晃一下的是假招。','挡对了就赶紧砍。'];
  function spawn(){var d=OP[i];E={d:d,hp:d.hp};st='idle';t=1.2;msg=d.n+'：'+d.say;msgT=1.8}
  spawn();
  function stagger(){st='open';t=1.3}
  return{score:0,get hud(){return '对手 '+(i+1)+'/3　你的血 '+P.hp},
  update:function(dt){t-=dt;msgT-=dt;flash-=dt;var d=E.d;
    if(st==='idle'&&t<=0){mode=Math.random()<.5?'hi':'lo';fake=Math.random()<d.fake;st='tel';t=d.tel;flip=fake?d.tel*.45:-1}
    else if(st==='tel'){if(fake&&flip>0){flip-=dt;if(flip<=0){mode=mode==='hi'?'lo':'hi';fake=false}}
      if(t<=0){P.hp--;flash=.3;MG.sfx(110,.15);st='idle';t=1;msg='被砍中了';msgT=.8;if(P.hp<=0)return h.end(false,'倒下了，赢了 '+i+' 个')}}
    else if(st==='open'&&t<=0){st='idle';t=.9}
    this.score=sc},
  press:function(k){if(st==='tel'){var g=k==='a'?'hi':'lo';if(g===mode){MG.sfx(700,.08);sc+=50;msg='挡住了';msgT=.7;stagger()}else{P.hp--;flash=.3;MG.sfx(110,.15);st='idle';t=1;msg='挡错了';msgT=.8;if(P.hp<=0)h.end(false,'倒下了，赢了 '+i+' 个')}}
    else if(st==='open'){E.hp--;sc+=150;MG.sfx(260,.1);flash=.15;st='idle';t=.9;msg='砍中';msgT=.6;if(E.hp<=0){i++;sc+=300;if(i>=3){this.score=sc;return h.end(true,'三位对手都赢了')}spawn()}}
    else if(st==='idle'){msg='别乱砍';msgT=.6}},
  draw:function(c){c.fillStyle='#f6d9a8';c.fillRect(0,0,360,330);c.fillStyle='#e8b86a';c.fillRect(0,330,360,230);c.fillStyle='#b66a3a';c.fillRect(0,330,360,6);
    MG.circ(c,290,70,34,'#ff7a5c');c.fillStyle='#4a3a2a';c.fillRect(0,0,360,0);
    // 老师傅NPC
    MG.fighter(c,300,330,-1,'#8a8a8a',{});MG.tx(c,master[i],300,222,12,'#4a3a2a','center');
    var x1=100,x2=240,y=470,ef=-1;
    MG.fighter(c,x1,y,1,'#ffb347',{hurt:flash>0&&st==='idle'?.2:0});
    var shw=E.d.col;MG.fighter(c,x2,y,-1,shw,{hurt:st==='open'?0:0,wind:0});
    // 剑
    c.save();c.translate(x2-16,y-40);c.strokeStyle='#e9eef7';c.lineWidth=5;c.lineCap='round';var up=(st==='tel'?(mode==='hi'?-1:1):0);c.beginPath();c.moveTo(0,0);c.lineTo(-44,up===0?8:up<0?-46:46);c.stroke();c.restore();
    c.save();c.translate(x1+16,y-40);c.strokeStyle='#e9eef7';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(40,-10);c.stroke();c.restore();
    if(st==='tel'){MG.tx(c,mode==='hi'?'上':'下',x2,y-110,26,'#ff5d5d')}
    if(st==='open'){MG.tx(c,'砍！',x2,y-110,26,'#ffc857')}
    MG.bar(c,12,38,120,10,P.hp/4,'#7fd38d');MG.bar(c,228,38,120,10,E.hp/E.d.hp,'#e8715f');
    if(flash>0){c.fillStyle='rgba(255,80,80,'+flash+')';c.fillRect(0,0,360,560)}
    if(msgT>0)MG.tx(c,msg,180,200,20,'#4a3a2a')}}}});

// ---------- 乱斗场 ----------
MG.reg({id:'brawl',name:'乱斗场',cat:'打斗',desc:'俯视角砍五波怪，有只老狗帮你咬。',how:'摇杆走，挥剑扫一片，冲刺能躲伤害。弓手举弓时快躲，大块头蓄力后会冲过来。清完一波老狗会给你一颗心。',ctl:'stick+ab',btns:['挥','冲'],make:function(h){
  var X0=14,X1=346,Y0=50,Y1=545;
  var P={x:180,y:300,hp:10,fa:-1.57,sw:0,cd:0,dash:0,dcd:0,inv:0,hurt:0},A={x:150,y:320,cd:0,say:'',st:0},en=[],ar=[],pk=[],sp=[],wave=0,rest=2,kills=0,msg='',msgT=0,sc=0,hit=[];
  var W=[[['gob',5]],[['gob',6],['arch',2]],[['gob',4],['arch',3],['brute',1]],[['gob',8],['arch',3],['brute',2]],[['boss',1],['gob',4]]];
  function spawnWave(){wave++;var L=W[wave-1];msg='第 '+wave+' 波'+(wave===5?'，大王来了':'');msgT=1.6;for(var i=0;i<L.length;i++)for(var k=0;k<L[i][1];k++){var s=MG.ri(4),x,y;if(s===0){x=X0+10;y=MG.rnd(Y0,Y1)}else if(s===1){x=X1-10;y=MG.rnd(Y0,Y1)}else if(s===2){x=MG.rnd(X0,X1);y=Y0+10}else{x=MG.rnd(X0,X1);y=Y1-40}sp.push({t:MG.rnd(.3,1.6),k:L[i][0],x:x,y:y})}}
  function mk(k,x,y){var T={gob:{hp:3,r:12,sp:72,c:'#7fc86a'},arch:{hp:2,r:11,sp:55,c:'#e3a23c'},brute:{hp:8,r:18,sp:44,c:'#a58cc7'},boss:{hp:30,r:26,sp:40,c:'#e8715f'}}[k];return{k:k,x:x,y:y,hp:T.hp,mx:T.hp,r:T.r,sp:T.sp,c:T.c,cd:MG.rnd(.8,1.8),tel:0,ch:0,hurt:0,dx:0,dy:0,sm:3}}
  function hurtP(n){if(P.inv>0)return;P.hp-=n;P.inv=.8;P.hurt=.25;MG.sfx(120,.12)}
  return{score:0,get hud(){return '血 '+Math.max(0,P.hp)+'　第 '+wave+'/5 波'},
  update:function(dt){msgT-=dt;P.inv-=dt;P.hurt-=dt;P.cd-=dt;P.dcd-=dt;P.sw=Math.max(0,P.sw-dt);A.cd-=dt;A.st-=dt;
    var sx=h.stick.x,sy=h.stick.y,mv=Math.hypot(sx,sy);if(mv>.1&&P.dash<=0)P.fa=Math.atan2(sy,sx);
    if(P.dash>0){P.dash-=dt;P.x+=Math.cos(P.fa)*430*dt;P.y+=Math.sin(P.fa)*430*dt}else{P.x+=sx*130*dt;P.y+=sy*130*dt}
    P.x=MG.cl(P.x,X0,X1);P.y=MG.cl(P.y,Y0,Y1);
    if(h.pa&&P.cd<=0){P.sw=.22;P.cd=.36;hit=[];MG.sfx(420,.05)}
    if(h.pb&&P.dcd<=0){P.dash=.18;P.dcd=1.3;P.inv=Math.max(P.inv,.3);MG.sfx(260,.08)}
    // spawns
    for(var i=sp.length-1;i>=0;i--){sp[i].t-=dt;if(sp[i].t<=0){en.push(mk(sp[i].k,sp[i].x,sp[i].y));sp.splice(i,1)}}
    // sword arc
    if(P.sw>0){for(var i=0;i<en.length;i++){var e=en[i];if(hit.indexOf(e)>=0)continue;var dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy);if(d<54+e.r){var a=Math.atan2(dy,dx),da=Math.abs(Math.atan2(Math.sin(a-P.fa),Math.cos(a-P.fa)));if(da<1){hit.push(e);e.hp-=2;e.hurt=.2;e.x+=dx/d*18;e.y+=dy/d*18;if(e.k==='brute'||e.k==='boss')e.ch=0;MG.sfx(200,.05)}}}}
    // ally
    var ad=Math.hypot(P.x-A.x,P.y-A.y);if(ad>50){A.x+=(P.x-A.x)/ad*150*dt;A.y+=(P.y-A.y)/ad*150*dt}
    var tg=null,td=70;for(var i=0;i<en.length;i++){var d=Math.hypot(en[i].x-A.x,en[i].y-A.y);if(d<td){td=d;tg=en[i]}}
    if(tg){A.x+=(tg.x-A.x)/td*60*dt;A.y+=(tg.y-A.y)/td*60*dt;if(A.cd<=0&&td<34){A.cd=.55;tg.hp-=1;tg.hurt=.15;A.say='汪';A.st=.5}}
    // enemies
    for(var i=0;i<en.length;i++){var e=en[i];e.hurt-=dt;e.cd-=dt;var dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
      if(e.k==='gob'){e.x+=dx/d*e.sp*dt;e.y+=dy/d*e.sp*dt;if(d<e.r+12&&e.cd<=0){hurtP(1);e.cd=.9}}
      else if(e.k==='arch'){var want=d<150?-1:d>210?1:0;e.x+=dx/d*e.sp*want*dt;e.y+=dy/d*e.sp*want*dt;
        if(e.tel>0){e.tel-=dt;if(e.tel<=0){ar.push({x:e.x,y:e.y,vx:dx/d*210,vy:dy/d*210,l:2.2})}}else if(e.cd<=0){e.tel=.7;e.cd=2.2}}
      else{ // brute / boss
        if(e.ch>0){e.ch-=dt;e.x+=e.dx*300*dt;e.y+=e.dy*300*dt;if(d<e.r+12)hurtP(e.k==='boss'?3:2)}
        else if(e.tel>0){e.tel-=dt;if(e.tel<=0){e.ch=.5;e.dx=dx/d;e.dy=dy/d}}
        else{e.x+=dx/d*e.sp*dt;e.y+=dy/d*e.sp*dt;if(e.cd<=0&&d<200){e.tel=.6;e.cd=e.k==='boss'?2:2.8}
          if(e.k==='boss'){e.sm-=dt;if(e.sm<=0){e.sm=5;sp.push({t:.5,k:'gob',x:e.x+30,y:e.y},{t:.5,k:'gob',x:e.x-30,y:e.y})}}}}
      e.x=MG.cl(e.x,X0,X1);e.y=MG.cl(e.y,Y0,Y1)}
    for(var i=0;i<ar.length;i++){var a=ar[i];a.x+=a.vx*dt;a.y+=a.vy*dt;a.l-=dt;if(Math.hypot(a.x-P.x,a.y-P.y)<12){a.l=0;hurtP(1)}}
    ar=ar.filter(function(a){return a.l>0&&a.x>0&&a.x<360&&a.y>0&&a.y<560});
    for(var i=en.length-1;i>=0;i--)if(en[i].hp<=0){var e=en[i];kills++;sc+=e.k==='boss'?500:e.k==='brute'?60:20;if(Math.random()<.12)pk.push({x:e.x,y:e.y});en.splice(i,1)}
    for(var i=pk.length-1;i>=0;i--)if(Math.hypot(pk[i].x-P.x,pk[i].y-P.y)<20){P.hp=Math.min(10,P.hp+2);pk.splice(i,1);MG.sfx(800,.1)}
    if(!en.length&&!sp.length){if(wave>=5){this.score=sc+P.hp*50;return h.end(true,'五波都扛下来了')}rest-=dt;if(rest<=0){if(wave>0){pk.push({x:A.x,y:A.y-20});A.say='歇口气';A.st=1.2;sc+=100}rest=2.2;spawnWave()}}
    if(P.hp<=0)return h.end(false,'倒在第 '+wave+' 波，打倒 '+kills+' 个');
    this.score=sc},
  draw:function(c){c.fillStyle='#2b2f45';c.fillRect(0,40,360,520);c.strokeStyle='#353b58';c.lineWidth=1;for(var x=0;x<=360;x+=40){c.beginPath();c.moveTo(x,40);c.lineTo(x,560);c.stroke()}for(var y=40;y<=560;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(360,y);c.stroke()}
    c.strokeStyle='#6b5a8a';c.lineWidth=4;c.strokeRect(X0-6,Y0-6,X1-X0+12,Y1-Y0+12);
    for(var i=0;i<sp.length;i++){c.globalAlpha=.5;MG.circ(c,sp[i].x,sp[i].y,14,'#ff5d5d');c.globalAlpha=1}
    for(var i=0;i<pk.length;i++){MG.circ(c,pk[i].x,pk[i].y,8,'#ff5d8f')}
    for(var i=0;i<en.length;i++){var e=en[i];MG.circ(c,e.x,e.y,e.r,e.hurt>0?'#fff':e.c);c.fillStyle='#10162a';c.fillRect(e.x-5,e.y-3,3,4);c.fillRect(e.x+3,e.y-3,3,4);
      if(e.tel>0){MG.tx(c,'!',e.x,e.y-e.r-6,22,'#ff5d5d')}if(e.mx>3)MG.bar(c,e.x-18,e.y-e.r-12,36,5,e.hp/e.mx,'#e8715f')}
    for(var i=0;i<ar.length;i++)MG.circ(c,ar[i].x,ar[i].y,4,'#ffd27f');
    // 老狗
    MG.circ(c,A.x,A.y,9,'#d9b88f');MG.circ(c,A.x+6,A.y-6,5,'#d9b88f');if(A.st>0)MG.tx(c,A.say,A.x,A.y-16,13,'#ffe9b0');
    if(P.sw>0){c.save();c.translate(P.x,P.y);c.rotate(P.fa);c.fillStyle='rgba(255,255,255,'+(P.sw/.22*.6)+')';c.beginPath();c.moveTo(0,0);c.arc(0,0,58,-1,1);c.closePath();c.fill();c.restore()}
    c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;MG.circ(c,P.x,P.y,13,P.hurt>0?'#fff':'#ffb347');c.fillStyle='#ffb347';c.beginPath();c.moveTo(P.x-11,P.y-7);c.lineTo(P.x-8,P.y-20);c.lineTo(P.x-2,P.y-10);c.moveTo(P.x+11,P.y-7);c.lineTo(P.x+8,P.y-20);c.lineTo(P.x+2,P.y-10);c.fill();
    c.fillStyle='#10162a';c.fillRect(P.x+Math.cos(P.fa)*5-3,P.y-3,3,4);c.fillRect(P.x+Math.cos(P.fa)*5+3,P.y-3,3,4);c.globalAlpha=1;
    if(msgT>0)MG.tx(c,msg,180,250,26,'#ffc857')}}}});

// ---------- 相扑 ----------
MG.reg({id:'sumo',name:'相扑推圈',cat:'打斗',desc:'把对手撞出圈外，圈会越缩越小。',how:'摇杆推着走，冲一下能撞得更狠。三局，对手一个比一个多。裁判猫在场边喊。',ctl:'stick+ab',btns:['冲','冲'],make:function(h){
  var CX=180,CY=270,R0=150,R=R0,rd=0,P,B=[],ref='预备',refT=1.5,sc=0,gone=0,phase='go',pt=0,shr=0;
  var CFG=[[{c:'#f7a8b8',m:1,s:300}],[{c:'#8fd3a0',m:1.1,s:330},{c:'#9fc4ff',m:1,s:340}],[{c:'#d0b08a',m:1.5,s:330},{c:'#c9a0f0',m:1.1,s:360},{c:'#ffcf6b',m:1,s:380}]];
  function setup(){R=R0;P={x:CX-60,y:CY+40,vx:0,vy:0,r:22,m:1.2,dash:0,dcd:0,out:0,c:'#ffb347'};B=CFG[rd].map(function(d,i){var a=-1.2+i*1.1;return{x:CX+Math.cos(a)*85,y:CY+Math.sin(a)*85-30,vx:0,vy:0,r:22+(d.m>1.3?4:0),m:d.m,dash:0,dcd:MG.rnd(1,2),out:0,c:d.c,s:d.s}});ref='开始！';refT=1.2;shr=0}
  setup();
  function col(a,b){var dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),mn=a.r+b.r;if(d<mn&&d>0){var nx=dx/d,ny=dy/d,ov=mn-d,ma=a.m*(a.dash>0?2.2:1),mb=b.m*(b.dash>0?2.2:1);a.x-=nx*ov*mb/(ma+mb);a.y-=ny*ov*mb/(ma+mb);b.x+=nx*ov*ma/(ma+mb);b.y+=ny*ov*ma/(ma+mb);var rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){var j=-(1+.9)*rv/(1/ma+1/mb);a.vx-=j*nx/ma;a.vy-=j*ny/ma;b.vx+=j*nx/mb;b.vy+=j*ny/mb;MG.sfx(150,.05)}}}
  function mv(e,ax,ay,dt){e.vx+=ax*dt;e.vy+=ay*dt;var k=Math.exp(-1.6*dt);e.vx*=k;e.vy*=k;e.x+=e.vx*dt;e.y+=e.vy*dt;e.dash-=dt;e.dcd-=dt}
  return{score:0,get hud(){return '第 '+(rd+1)+'/3 局'},
  update:function(dt){refT-=dt;if(refT<=0)ref='';
    if(phase==='next'){pt-=dt;if(pt<=0){rd++;if(rd>=3){this.score=sc;return h.end(true,'三局全胜')}setup();phase='go'}return}
    shr+=dt;if(shr>6)R=Math.max(95,R0-(shr-6)*4);
    if(P.out<=0){var ax=h.stick.x*520,ay=h.stick.y*520;mv(P,ax,ay,dt);if(h.pa&&P.dcd<=0){var m=Math.hypot(h.stick.x,h.stick.y)||1,dx=m>.1?h.stick.x/m:1,dy=m>.1?h.stick.y/m:0;if(m<=.1){dx=P.vx||1;dy=P.vy;var nn=Math.hypot(dx,dy)||1;dx/=nn;dy/=nn}P.vx+=dx*380;P.vy+=dy*380;P.dash=.3;P.dcd=1.1;MG.sfx(240,.08)}}
    else{P.out+=dt}
    for(var i=0;i<B.length;i++){var e=B[i];if(e.out>0){e.out+=dt;continue}
      var dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1,edge=Math.hypot(e.x-CX,e.y-CY),ax=dx/d*e.s,ay=dy/d*e.s;
      if(edge>R-45){var cx=CX-e.x,cy=CY-e.y,cd=Math.hypot(cx,cy)||1;ax=ax*.3+cx/cd*e.s*1.2;ay=ay*.3+cy/cd*e.s*1.2}
      if(P.out>0){ax=(CX-e.x)*3;ay=(CY-e.y)*3}
      mv(e,ax,ay,dt);if(e.dcd<=0&&d<110&&edge<R-40&&P.out<=0){e.vx+=dx/d*340;e.vy+=dy/d*340;e.dash=.3;e.dcd=MG.rnd(1.6,2.8)}}
    var all=[P].concat(B);for(var i=0;i<all.length;i++)for(var j=i+1;j<all.length;j++)if(all[i].out<=0&&all[j].out<=0)col(all[i],all[j]);
    for(var i=0;i<all.length;i++){var e=all[i];if(e.out<=0&&Math.hypot(e.x-CX,e.y-CY)>R+e.r*.5){e.out=.01;if(e===P){ref='出圈';refT=1.5}else{ref='出圈';refT=1;sc+=150;gone++}}}
    if(P.out>0&&P.out>.9){return h.end(false,'被撞出圈，赢了 '+rd+' 局')}
    if(B.every(function(e){return e.out>0})&&phase==='go'){sc+=300+Math.max(0,Math.floor(40-shr))*5;phase='next';pt=1.4;ref='赢了';refT=1.3}
    this.score=sc},
  draw:function(c){c.fillStyle='#3a2f2a';c.fillRect(0,0,360,560);c.fillStyle='#6b4a3a';c.beginPath();c.arc(CX,CY,R0+14,0,6.283);c.fill();c.fillStyle='#e8d3a5';c.beginPath();c.arc(CX,CY,R,0,6.283);c.fill();c.strokeStyle='#b0442f';c.lineWidth=6;c.beginPath();c.arc(CX,CY,R,0,6.283);c.stroke();
    var all=B.concat([P]);for(var i=0;i<all.length;i++){var e=all[i],f=e.out>0?Math.max(.15,1-e.out*1.2):1;c.save();c.translate(e.x,e.y);c.scale(f,f);MG.circ(c,0,0,e.r,e.c);MG.circ(c,0,-e.r*.75,e.r*.55,e.c);c.fillStyle='#10162a';c.fillRect(-6,-e.r*.8,3,4);c.fillRect(3,-e.r*.8,3,4);if(e.dash>0){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(0,0,e.r+4,0,6.283);c.stroke()}c.restore()}
    // 裁判
    MG.circ(c,310,495,14,'#cfd8f5');MG.box(c,300,505,20,24,'#cfd8f5',4);MG.tx(c,'裁判',310,545,12,'#cfd8f5');if(ref)MG.tx(c,ref,180,60,30,'#ffc857')}}}});

// ---------- 拳击台 ----------
MG.reg({id:'box',name:'拳击台',cat:'打斗',desc:'第一视角打三回合，教练在角落喊。',how:'对手哪边举拳，就往另一边歪身躲，勾拳要蹲下。拳扑空了他会露破绽，这时出拳最疼。左拳小右拳重，会耗体力。',ctl:'stick+ab',btns:['右拳','左拳'],make:function(h){
  var E={hp:100,st:'idle',t:1,side:'L',open:0,guard:0,hurt:0,sway:0},P={hp:100,sta:100,hurt:0,lean:0,duck:0},rd=1,rt=40,tip='',tipT=0,sc=0,msg='第 1 回合',msgT=1.5,brk=0,TIPS=['躲开！','别贪刀。','看他的手。','蹲下！','稳住。'];
  function dmgP(n){P.hp-=n;P.hurt=.3;MG.sfx(110,.12);tip=TIPS[MG.ri(TIPS.length)];tipT=1.2}
  function punch(power,sta,hand){if(P.sta<sta||brk>0)return;P.sta-=sta;MG.sfx(260,.05);if(E.guard>0){E.hp-=power*.15;sc+=2;E.sway=hand==='l'?-8:8}else{var m=E.open>0?2:1;E.hp-=power*m;sc+=Math.round(power*m*2);E.hurt=.2;E.sway=hand==='l'?-14:14;E.st=E.st==='wind'?'recover':E.st;if(E.st==='recover')E.t=.5}}
  return{score:0,get hud(){return '回合 '+rd+'/3　'+Math.ceil(rt)+' 秒'},
  update:function(dt){msgT-=dt;tipT-=dt;P.hurt-=dt;E.hurt-=dt;E.open-=dt;E.guard-=dt;brk-=dt;E.sway*=.9;rt-=dt;
    P.sta=Math.min(100,P.sta+26*dt);P.lean+=((h.stick.x>.4?1:h.stick.x<-.4?-1:0)-P.lean)*Math.min(1,dt*14);P.duck+=((h.stick.y>.5?1:0)-P.duck)*Math.min(1,dt*14);
    E.t-=dt;
    if(E.st==='idle'&&E.t<=0){var r=Math.random();if(r<.2){E.guard=.9;E.t=1}else{E.st='wind';E.side=['L','R','U'][MG.ri(3)];E.t=Math.max(.38,.7-rd*.08-(100-E.hp)*.002)}}
    else if(E.st==='wind'&&E.t<=0){var dodged=E.side==='L'?P.lean>.6:E.side==='R'?P.lean<-.6:P.duck>.6;if(dodged){E.open=1;E.st='recover';E.t=.9;sc+=20;msg='躲开了';msgT=.6;MG.sfx(600,.06)}else{dmgP(E.side==='U'?14:10);E.st='recover';E.t=.6}}
    else if(E.st==='recover'&&E.t<=0){E.st='idle';E.t=.5+Math.random()*.5}
    if(h.pa)punch(5,20,'r');if(h.pb)punch(3,10,'l');
    if(P.sta<=0)brk=0;
    if(E.hp<=0){this.score=sc+Math.round(P.hp)*5+500;return h.end(true,'KO，第 '+rd+' 回合打倒对手')}
    if(P.hp<=0)return h.end(false,'被击倒了，第 '+rd+' 回合');
    if(rt<=0){if(rd>=3){var w=E.hp<P.hp;this.score=sc+Math.round(P.hp)*5+(w?300:0);return h.end(w,w?'三回合打完，判你赢':'三回合打完，判对手赢')}rd++;rt=40;P.hp=Math.min(100,P.hp+15);E.hp=Math.min(100,E.hp+8);P.sta=100;msg='第 '+rd+' 回合';msgT=1.5}
    this.score=sc},
  draw:function(c){c.fillStyle='#1f1b2e';c.fillRect(0,0,360,560);c.fillStyle='#2b2540';c.fillRect(0,0,360,300);
    for(var i=0;i<14;i++){MG.circ(c,12+i*26,60+Math.sin(i)*6,9,['#e8715f','#5aa9e6','#7fd38d','#c58cf0'][i%4]);}
    c.fillStyle='#8a2f3a';c.fillRect(0,330,360,230);c.fillStyle='#caa05a';c.fillRect(0,330,360,6);
    var ox=-P.lean*28+E.sway,oy=P.duck*22;c.save();c.translate(180+ox,oy);
    // 对手
    var col=E.hurt>0?'#fff':'#9fb3d9';MG.box(c,-70,150,140,200,col,28);MG.circ(c,0,125,48,col);c.fillStyle='#10162a';c.fillRect(-20,118,10,10);c.fillRect(12,118,10,10);c.fillRect(-14,150,28,5);
    var gx=E.guard>0?24:0;
    function glove(x,y,r,raise){MG.circ(c,x,y,r,'#e8715f');MG.circ(c,x,y,r*.5,'#ff9b8a')}
    var lx=-86,ly=250,rx=86,ry=250;
    if(E.st==='wind'){var k=1-E.t/.7;if(E.side==='L'){lx=-110;ly=190-20}if(E.side==='R'){rx=110;ry=190-20}if(E.side==='U'){lx=-30;ly=330;rx=30;ry=330}}
    if(E.guard>0){lx=-34;ly=170;rx=34;ry=170}
    if(E.st==='recover'&&E.t>.2){if(E.side==='L'){lx=-30;ly=140}if(E.side==='R'){rx=30;ry=140}if(E.side==='U'){lx=-20;ly=95;rx=20;ry=95}}
    glove(lx,ly,30);glove(rx,ry,30);
    if(E.st==='wind'){MG.tx(c,E.side==='U'?'下面！':'!',E.side==='L'?-110:E.side==='R'?110:0,E.side==='U'?300:140,26,'#ffc857')}
    if(E.open>0)MG.tx(c,'破绽',0,60,22,'#ffc857');
    c.restore();
    // 我的拳套
    var pl=P.sta>=10?'#ffb347':'#7a5a30';MG.circ(c,80,500,40,pl);MG.circ(c,280,500,40,P.sta>=20?'#ffb347':'#7a5a30');
    // 教练
    MG.circ(c,34,410,14,'#8fd3a0');MG.box(c,24,422,20,30,'#8fd3a0',5);MG.tx(c,'教练',34,468,12,'#cfd8f5');if(tipT>0)MG.box(c,56,380,82,26,'#fff',8),MG.tx(c,tip,97,399,14,'#1b1b2b');
    MG.bar(c,12,38,140,12,P.hp/100,'#7fd38d');MG.bar(c,208,38,140,12,E.hp/100,'#e8715f');MG.bar(c,12,54,90,6,P.sta/100,'#5aa9e6');
    if(P.hurt>0){c.fillStyle='rgba(255,60,60,'+P.hurt*1.2+')';c.fillRect(0,0,360,560)}
    if(msgT>0)MG.tx(c,msg,180,210,28,'#ffc857')}}}});
// ---------- 捉小精灵 ----------
MG.reg({id:'catch',name:'草丛抓虫',cat:'休闲',desc:'在草丛里走，遇到虫子就抓，凑齐图鉴。',how:'摇杆走动，碰到虫子就进入抓捕。按住抓，圆环缩到绿区时松手。凑齐 6 种。',ctl:'stick',btns:['',''],make:function(h){
  var BG=[['蚂蚁','#6a3a1a',1.0],['瓢虫','#e8553f',.9],['蝴蝶','#c58cf0',.7],['蜻蜓','#5aa9e6',.6],['甲虫','#3a7a4a',.45],['金蝉','#ffd34d',.3]],P={x:180,y:300},bugs=[],got={},tm=0,mode=0,tgt=null,ring=0,hold=0,msg='',msgT=0,sc=0,tries=0;
  function spawn(){var b=BG[Math.floor(Math.pow(Math.random(),1.6)*6)];var i=BG.indexOf(b);bugs.push({k:i,x:MG.rnd(30,330),y:MG.rnd(80,520),vx:MG.rnd(-20,20),vy:MG.rnd(-20,20),t:12})}
  for(var i=0;i<5;i++)spawn();
  return{score:0,get hud(){return '图鉴 '+Object.keys(got).length+'/6'},
  down:function(){if(mode===1){hold=1}},up:function(){if(mode===1&&hold){hold=0;var r=ring;var ok=r>.28&&r<.5;if(ok){got[tgt.k]=1;sc+=100+tgt.k*60;msg='抓到 '+BG[tgt.k][0];MG.sfx(900,.1);bugs.splice(bugs.indexOf(tgt),1);spawn()}else{msg='抓空了';MG.sfx(150,.1);tgt.x+=MG.rnd(-60,60);tgt.y+=MG.rnd(-60,60)}msgT=.9;mode=0;tgt=null}},
  update:function(dt){msgT-=dt;if(mode===0){var k=h.stick;P.x=MG.cl(P.x+k.x*100*dt,14,346);P.y=MG.cl(P.y+k.y*100*dt,54,546);bugs.forEach(function(b,i){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<20||b.x>340)b.vx=-b.vx;if(b.y<70||b.y>530)b.vy=-b.vy;b.t-=dt;if(b.t<0){bugs.splice(i,1);spawn()}if(!tgt&&MG.dist(b.x,b.y,P.x,P.y)<22){mode=1;tgt=b;ring=1;hold=0}})}else{var sp=.6+BG[tgt.k][2]*.5;ring-=dt*sp*(hold?1:.4);if(ring<.12){ring=1}}
    if(Object.keys(got).length>=6){this.score=sc+Math.max(0,300-Math.round(h.t));return h.end(true,'图鉴凑齐了')}if(h.t>300)return h.end(false,'时间到，只抓到 '+Object.keys(got).length+' 种');this.score=sc},
  draw:function(c){c.fillStyle='#5aaa4a';c.fillRect(0,40,360,520);for(var i=0;i<40;i++){c.fillStyle=i%2?'#4a9a3a':'#6aba5a';c.fillRect((i*47)%350,60+(i*83)%480,6,14)}bugs.forEach(function(b){MG.circ(c,b.x,b.y,8,BG[b.k][1])});MG.circ(c,P.x,P.y,12,'#ffb347');MG.circ(c,P.x-5,P.y-12,4,'#ffb347');MG.circ(c,P.x+5,P.y-12,4,'#ffb347');
    if(mode===1){c.fillStyle='#000a';c.fillRect(0,40,360,520);MG.circ(c,180,300,70,'#2a3050');MG.circ(c,180,300,.5*140,'#5adc6a');MG.circ(c,180,300,.28*140,'#2a3050');c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(180,300,ring*140,0,7);c.stroke();MG.circ(c,180,300,10,BG[tgt.k][1]);MG.tx(c,hold?'松手':'按住',180,430,18,'#fff')}if(msgT>0)MG.tx(c,msg,180,100,20,'#fff');
    for(var i=0;i<6;i++)MG.circ(c,40+i*28,556,9,got[i]?BG[i][1]:'#1c2038')}}}});
// ---------- 找地方 ----------
MG.reg({id:'geo',name:'看图猜地方',cat:'益智',desc:'给一张简笔画景色，猜是哪一种地方。',how:'看上面的画，在下面四个名字里点对的。十题，答对 7 题过关。答错会告诉你为什么。',ctl:'',btns:['',''],make:function(h){
  var Q=[['海边','#5aa9e6','浪、沙滩、贝壳'],['沙漠','#e8c36a','沙丘、仙人掌'],['雪山','#dfeaf5','雪、尖尖的山'],['森林','#3a7a4a','很多树'],['城市','#8a8fa8','高楼、路灯'],['农场','#8fd36a','栅栏、谷仓']],ord=[],qi=0,sc=0,ok=0,opts=[],msg='',msgT=0,pick=-1;
  for(var i=0;i<10;i++)ord.push(i%6);ord.sort(function(){return Math.random()-.5});
  function mk(){var a=ord[qi],o=[a];while(o.length<4){var r=MG.ri(6);if(o.indexOf(r)<0)o.push(r)}o.sort(function(){return Math.random()-.5});opts=o;pick=-1}mk();
  function scene(c,k){var x=30,y=70,w=300,hh=200;c.save();c.beginPath();c.rect(x,y,w,hh);c.clip();
    if(k===0){c.fillStyle='#bfe3f5';c.fillRect(x,y,w,hh);c.fillStyle='#5aa9e6';c.fillRect(x,y+100,w,60);c.fillStyle='#f0dca0';c.fillRect(x,y+150,w,50);c.strokeStyle='#fff';c.lineWidth=3;for(var i=0;i<4;i++){c.beginPath();c.arc(x+40+i*70,y+112,14,3.4,6);c.stroke()}MG.circ(c,x+240,y+40,18,'#ffd34d')}
    else if(k===1){c.fillStyle='#f5d89a';c.fillRect(x,y,w,hh);c.fillStyle='#e8c36a';c.beginPath();c.moveTo(x,y+160);c.quadraticCurveTo(x+90,y+80,x+200,y+160);c.lineTo(x+w,y+170);c.lineTo(x+w,y+hh);c.lineTo(x,y+hh);c.fill();MG.box(c,x+230,y+110,14,60,'#3a7a4a',6);MG.box(c,x+216,y+130,14,6,'#3a7a4a',3);MG.circ(c,x+60,y+40,22,'#ffdf6a')}
    else if(k===2){c.fillStyle='#bfd8ee';c.fillRect(x,y,w,hh);c.fillStyle='#8a9ab0';c.beginPath();c.moveTo(x,y+hh);c.lineTo(x+110,y+40);c.lineTo(x+210,y+hh);c.fill();c.beginPath();c.moveTo(x+120,y+hh);c.lineTo(x+210,y+70);c.lineTo(x+300,y+hh);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(x+90,y+75);c.lineTo(x+110,y+40);c.lineTo(x+130,y+75);c.fill();c.fillRect(x,y+170,w,30)}
    else if(k===3){c.fillStyle='#bfe8c0';c.fillRect(x,y,w,hh);for(var i=0;i<6;i++){MG.box(c,x+20+i*48,y+110,12,70,'#6a4a2a',2);MG.circ(c,x+26+i*48,y+90-(i%2)*14,28,i%2?'#2a6a3a':'#3a8a4a')}}
    else if(k===4){c.fillStyle='#bcc4d8';c.fillRect(x,y,w,hh);for(var i=0;i<5;i++){var hh2=70+(i*37)%90;MG.box(c,x+14+i*58,y+hh-hh2,44,hh2,i%2?'#6a708a':'#8a90aa',2);for(var j=0;j<hh2/20;j++)c.fillStyle='#ffe27a',c.fillRect(x+22+i*58,y+hh-hh2+8+j*20,8,8)}}
    else{c.fillStyle='#cdeeff';c.fillRect(x,y,w,hh);c.fillStyle='#8fd36a';c.fillRect(x,y+120,w,80);MG.box(c,x+30,y+70,90,70,'#c0392b',2);c.fillStyle='#8a2a1a';c.beginPath();c.moveTo(x+20,y+72);c.lineTo(x+75,y+30);c.lineTo(x+130,y+72);c.fill();c.strokeStyle='#8a6a3a';c.lineWidth=4;for(var i=0;i<5;i++){c.beginPath();c.moveTo(x+160+i*28,y+130);c.lineTo(x+160+i*28,y+170);c.stroke()}c.beginPath();c.moveTo(x+150,y+142);c.lineTo(x+290,y+142);c.stroke()}c.restore()}
  return{score:0,get hud(){return '第 '+(qi+1)+'/10　对 '+ok},
  down:function(x,y){if(pick>=0)return;for(var i=0;i<4;i++){var bx=20+(i%2)*165,by=330+Math.floor(i/2)*84;if(x>bx&&x<bx+155&&y>by&&y<by+74){pick=i;var right=opts[i]===ord[qi];if(right){ok++;sc+=100;MG.sfx(900,.08)}else MG.sfx(150,.15);msg=right?'对了':'是 '+Q[ord[qi]][0]+'，'+Q[ord[qi]][2];msgT=1.8}}},
  update:function(dt){if(msgT>0){msgT-=dt;if(msgT<=0){qi++;if(qi>=10){this.score=sc;return h.end(ok>=7,'答对 '+ok+' 题')}mk()}}this.score=sc},
  draw:function(c){c.fillStyle='#f3ecdc';c.fillRect(0,40,360,520);MG.box(c,24,64,312,212,'#fff',8);scene(c,ord[qi]);MG.tx(c,'这是哪里',180,300,15,'#3a3020');for(var i=0;i<4;i++){var bx=20+(i%2)*165,by=330+Math.floor(i/2)*84;var col='#c7b88a';if(pick>=0){if(opts[i]===ord[qi])col='#5adc6a';else if(pick===i)col='#e8553f'}MG.box(c,bx,by,155,74,col,12);MG.tx(c,Q[opts[i]][0],bx+77,by+46,20,'#3a3020')}if(msgT>0){MG.box(c,20,500,320,44,'#fff',10);MG.tx(c,msg,180,528,13,'#1b1b2b')}}}}});
// ---------- 小池塘 ----------
MG.reg({id:'pond',name:'池塘生态',cat:'休闲',desc:'调整水草、小鱼、大鱼的数量，让池塘长久不乱。',how:'点按钮增加或减少水草、小鱼、大鱼。小鱼吃水草，大鱼吃小鱼。三种都撑过 90 秒就过关。',ctl:'',btns:['',''],make:function(h){
  var g=40,s=14,b=3,tm=0,hist=[],msg='',msgT=0,tick=0;
  function step(){var dg=g*.18*(1-g/90)-s*.7;var ds=s*.22*(g>s?1:.2)-b*.9-s*.04;var db=b*.24*(s>b*2?1:-.3)-b*.04;g=Math.max(0,g+dg);s=Math.max(0,s+ds);b=Math.max(0,b+db)}
  return{score:0,get hud(){return '还剩 '+Math.max(0,Math.ceil(90-h.t))+' 秒'},
  down:function(x,y){if(y<440||y>540)return;var col=Math.floor(x/120),row=y<490?0:1;if(col>2)return;var d=row?-1:1;if(col===0)g=Math.max(0,g+d*8);if(col===1)s=Math.max(0,s+d*3);if(col===2)b=Math.max(0,b+d*1);MG.sfx(500,.03)},
  update:function(dt){tm+=dt;if(tm>=1){tm=0;step();hist.push([g,s,b]);if(hist.length>80)hist.shift();if(g<1||s<1||b<.5){return h.end(false,'池塘撑了 '+Math.floor(h.t)+' 秒就乱了')}if(g>140)return h.end(false,'水草长太多了')}if(h.t>=90){this.score=Math.floor(g+s*3+b*10)+300;return h.end(true,'池塘稳住了 90 秒')}this.score=Math.floor(h.t*5)},
  draw:function(c){c.fillStyle='#2a5a7a';c.fillRect(0,40,360,520);c.fillStyle='#3a7a9a';c.fillRect(10,60,340,260);for(var i=0;i<Math.min(30,g/2);i++){c.strokeStyle='#5adc6a';c.lineWidth=3;var x=20+(i*37)%320;c.beginPath();c.moveTo(x,310);c.quadraticCurveTo(x+6,285,x,260-(i%3)*12);c.stroke()}for(var i=0;i<Math.min(20,s);i++)MG.circ(c,30+(i*41+h.t*12*(i%3+1))%300,90+(i*53)%160,5,'#ffd34d');for(var i=0;i<Math.min(8,b);i++)MG.circ(c,40+(i*71+h.t*20)%280,130+(i*47)%130,12,'#e8553f');
    c.strokeStyle='#fff3';c.lineWidth=1;c.strokeRect(10,330,340,90);var cl=['#5adc6a','#ffd34d','#e8553f'],mx=[140,60,12];for(var k=0;k<3;k++){c.strokeStyle=cl[k];c.lineWidth=2;c.beginPath();hist.forEach(function(p,i){var y=420-Math.min(1,p[k]/mx[k])*86;if(i)c.lineTo(10+i*4.25,y);else c.moveTo(10,y)});c.stroke()}
    var N=['水草 '+Math.floor(g),'小鱼 '+Math.floor(s),'大鱼 '+Math.floor(b)];for(var i=0;i<3;i++){MG.box(c,6+i*120,440,112,46,'#3a7a4a',10);MG.tx(c,'+ '+N[i],62+i*120,469,13,'#fff');MG.box(c,6+i*120,492,112,46,'#8a3a3a',10);MG.tx(c,'- '+N[i].split(' ')[0],62+i*120,521,13,'#fff')}}}}});
// ---------- 寻物 ----------
MG.reg({id:'seek',name:'房间找东西',cat:'休闲',desc:'一屋子杂物里，按清单找出指定的东西。',how:'点画面里的物品，对上下面的清单就划掉。点错扣时间。限时 60 秒找完。',ctl:'',btns:['',''],make:function(h){
  var K=[['鱼干','#e8c36a'],['铃铛','#ffd34d'],['毛线','#e8553f'],['钥匙','#8a8fa8'],['蘑菇','#c58cf0'],['蓝球','#5aa9e6']],items=[],need=[],found={},tm=60,sc=0,msg='',msgT=0;
  for(var i=0;i<30;i++){var k=i<6?i:MG.ri(6);items.push({x:MG.rnd(30,330),y:MG.rnd(110,440),k:k,s:MG.rnd(10,18),ok:0})}
  var cand=[];items.forEach(function(it,i){if(i<6)cand.push(i)});need=[0,1,2,3,4,5].sort(function(){return Math.random()-.5}).slice(0,4);
  var targets=need.map(function(k){return k});
  return{score:0,get hud(){return '还剩 '+Math.max(0,Math.ceil(tm))+' 秒'},
  down:function(x,y){var best=null,bd=22;items.forEach(function(it){if(it.ok)return;var d=MG.dist(x,y,it.x,it.y);if(d<bd){bd=d;best=it}});if(!best){tm-=3;msg='点空了 -3 秒';msgT=.6;MG.sfx(120,.08);return}if(targets.indexOf(best.k)>=0&&!found[best.k]){found[best.k]=1;best.ok=1;sc+=150;MG.sfx(800,.08);msg='找到 '+K[best.k][0];msgT=.7}else{tm-=3;msg='不是清单上的 -3 秒';msgT=.7;MG.sfx(120,.08)}},
  update:function(dt){msgT-=dt;tm-=dt;if(targets.every(function(k){return found[k]})){this.score=sc+Math.floor(tm*10);return h.end(true,'全找到了，剩 '+Math.floor(tm)+' 秒')}if(tm<=0)return h.end(false,'时间到了');this.score=sc},
  draw:function(c){c.fillStyle='#d8c8a0';c.fillRect(0,40,360,520);c.fillStyle='#b8a880';c.fillRect(0,440,360,120);MG.box(c,20,60,100,40,'#8a6a3a',4);MG.box(c,240,60,100,40,'#8a6a3a',4);items.forEach(function(it){MG.circ(c,it.x,it.y,it.s,K[it.k][1]);MG.circ(c,it.x-it.s*.3,it.y-it.s*.3,it.s*.25,'#fff6')});
    MG.box(c,10,452,340,100,'#fff',12);MG.tx(c,'清单',50,478,13,'#3a3020');targets.forEach(function(k,i){var x=30+i*84;MG.circ(c,x+20,512,16,found[k]?'#ccc':K[k][1]);MG.tx(c,K[k][0],x+20,545,12,found[k]?'#aaa':'#3a3020');if(found[k]){c.strokeStyle='#e8553f';c.lineWidth=3;c.beginPath();c.moveTo(x,495);c.lineTo(x+40,530);c.stroke()}});if(msgT>0)MG.tx(c,msg,180,130,18,'#3a3020')}}}});
// ---------- 时间回溯 ----------
MG.reg({id:'loop',name:'重来一遍',cat:'益智',desc:'每次只有 10 秒，一次比一次聪明，前几次的你会在旁边帮忙。',how:'摇杆走到按钮上站着能开门，门开着时从门走到出口。每次 10 秒，时间到会回到起点，前几次的你会重复做过的事。',ctl:'stick',btns:['',''],make:function(h){
  var P0={x:60,y:500},P={x:60,y:500},T=10,t=0,rec=[],ghosts=[],run=0,btn={x:60,y:200},door={x:180,y:330,w:140,h:14},exit={x:300,y:90},msg='',msgT=0,maxRun=5,fl=0;
  function reset(){if(rec.length)ghosts.push(rec.slice());rec=[];P={x:P0.x,y:P0.y};t=0;run++;msgT=1;msg='第 '+run+' 次'}
  function pos(g,tt){var i=Math.min(g.length-1,Math.floor(tt*30));return g[i]}
  return{score:0,get hud(){return '第 '+run+'/'+maxRun+' 次　'+Math.max(0,(T-t)).toFixed(1)},
  update:function(dt){if(run===0)reset();msgT-=dt;t+=dt;var k=h.stick;P.x=MG.cl(P.x+k.x*110*dt,14,346);P.y=MG.cl(P.y+k.y*110*dt,54,546);var open=0;if(MG.dist(P.x,P.y,btn.x,btn.y)<28)open=1;ghosts.forEach(function(g){var q=pos(g,t);if(q&&MG.dist(q.x,q.y,btn.x,btn.y)<28)open=1});this.open=open;if(!open&&P.y<door.y+door.h&&P.y>door.y-10&&P.x>door.x&&P.x<door.x+door.w)P.y=door.y+door.h+(P.y>door.y?0:-0)+(P.y<door.y+door.h/2?-14:14);
    rec.push({x:P.x,y:P.y});if(MG.dist(P.x,P.y,exit.x,exit.y)<24){this.score=Math.max(100,1000-run*120);return h.end(true,'第 '+run+' 次过关')}if(t>=T){if(run>=maxRun)return h.end(false,'五次都没出去');reset()}},
  draw:function(c){c.fillStyle='#2a2f4a';c.fillRect(0,40,360,520);var op=this.open;MG.box(c,door.x,door.y,door.w,door.h,op?'#3a5a3a':'#c0392b',3);MG.circ(c,btn.x,btn.y,22,op?'#5adc6a':'#8a3a3a');MG.tx(c,'按钮',btn.x,btn.y+4,11,'#fff');MG.circ(c,exit.x,exit.y,22,'#ffd34d');MG.tx(c,'出口',exit.x,exit.y+4,11,'#1b1b2b');MG.tx(c,'起点',P0.x,P0.y+36,11,'#9aa6cf');
    c.strokeStyle='#666';c.lineWidth=2;c.beginPath();c.moveTo(0,door.y+door.h/2);c.lineTo(door.x,door.y+door.h/2);c.moveTo(door.x+door.w,door.y+door.h/2);c.lineTo(360,door.y+door.h/2);c.stroke();ghosts.forEach(function(g,i){var q=pos(g,t);if(q)MG.circ(c,q.x,q.y,11,'rgba(180,200,255,.45)')});MG.circ(c,P.x,P.y,12,'#ffb347');MG.bar(c,10,52,340,6,1-t/T,'#ffc857');if(msgT>0)MG.tx(c,msg,180,300,24,'#fff')}}}});
// ---------- 翻新记忆 ----------
MG.reg({id:'rebuild',name:'看一眼摆回去',cat:'益智',desc:'房间先给你看 5 秒，然后东西被打乱，把它们摆回原样。',how:'先看清东西的位置。时间到东西会掉到下面，点东西再点格子放回去。三关，一关比一关多。',ctl:'',btns:['',''],make:function(h){
  var C=['#e8553f','#5aa9e6','#ffd34d','#5adc6a','#c58cf0','#ff8a3d'],lv=0,n=3,W=4,H=3,tgt=[],cur=[],tray=[],ph='look',tm=5,sel=-1,sc=0,msg='',msgT=0;
  function mk(){n=3+lv;tgt=[];var cells=[];for(var i=0;i<W*H;i++)cells.push(i);cells.sort(function(){return Math.random()-.5});for(var i=0;i<n;i++)tgt.push({c:cells[i],k:i%6});cur=[];tray=tgt.map(function(t,i){return{k:t.k,id:i}}).sort(function(){return Math.random()-.5});ph='look';tm=5;sel=-1}mk();
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关'},
  down:function(x,y){if(ph==='look'||msgT>0)return;for(var i=0;i<tray.length;i++){var bx=20+i*50;if(x>bx&&x<bx+44&&y>470&&y<520){sel=i;return}}var gx=Math.floor((x-20)/80),gy=Math.floor((y-110)/80);if(gx>=0&&gx<W&&gy>=0&&gy<H&&sel>=0){var cell=gy*W+gx;if(cur.some(function(q){return q.c===cell}))return;cur.push({c:cell,k:tray[sel].k});tray.splice(sel,1);sel=-1;MG.sfx(500,.04);if(!tray.length){var ok=tgt.every(function(t){return cur.some(function(q){return q.c===t.c&&q.k===t.k})});if(ok){sc+=300;msg='全对';MG.sfx(900,.1);this.ok=1}else{msg='位置不对';MG.sfx(150,.2);this.ok=0;this.again=1}msgT=1.2}}},
  update:function(dt){if(ph==='look'){tm-=dt;if(tm<=0)ph='place'}if(msgT>0){msgT-=dt;if(msgT<=0){if(this.ok){this.ok=0;lv++;if(lv>=3){this.score=sc;return h.end(true,'三关都摆对了')}mk()}else if(this.again){this.again=0;return h.end(false,'摆错了，第 '+(lv+1)+' 关没过')}}}this.score=sc},
  draw:function(c){c.fillStyle='#e8dcc0';c.fillRect(0,40,360,520);for(var i=0;i<W*H;i++){var x=20+(i%W)*80,y=110+Math.floor(i/W)*80;c.fillStyle=(i+Math.floor(i/W))%2?'#c9b890':'#d6c6a0';c.fillRect(x,y,80,80)}var show=ph==='look'?tgt:cur;show.forEach(function(t){var x=20+(t.c%W)*80,y=110+Math.floor(t.c/W)*80;MG.box(c,x+14,y+14,52,52,C[t.k],10)});
    if(ph==='look'){MG.tx(c,'记住它们 '+Math.ceil(tm),180,80,20,'#3a3020')}else{MG.tx(c,'摆回去',180,80,18,'#3a3020');for(var i=0;i<tray.length;i++){MG.box(c,20+i*50,470,44,50,sel===i?'#fff':'#c7b88a',8);MG.box(c,26+i*50,482,32,26,C[tray[i].k],6)}}if(msgT>0)MG.tx(c,msg,180,300,26,'#c0392b')}}}});
// ---------- 幸存者竞技场 ----------
MG.reg({id:'surv',name:'幸存者竞技场',cat:'打斗',desc:'怪物一波波围上来，每次升级挑一个强化。',how:'摇杆移动，会自动朝最近的怪开火。捡经验球升级，升级时点一张强化牌。炮台猫会在旁边帮忙。撑过九十秒。',ctl:'stick',btns:['',''],make:function(h){
  var P={x:180,y:300,hp:6,inv:0,xp:0,need:5,lv:1,fa:0},T={x:210,y:320,cd:0},en=[],bl=[],gm=[],card=null,U={dmg:1,rate:.5,mul:1,spd:130,pick:40,orbit:0},cd=0,sp=0,sc=0,ang=0;
  var ALL=[['火力加强','伤害变大',function(){U.dmg+=.7}],['连射','射速加快',function(){U.rate*=.78}],['散弹','多打一发',function(){U.mul++}],['快靴','跑得更快',function(){U.spd+=25}],['磁铁','经验球吸得更远',function(){U.pick+=40}],['护身球','身边多一个转圈的球',function(){U.orbit++}],['回血','马上回两点血',function(){P.hp=Math.min(8,P.hp+2)}]];
  function up(){var s=ALL.slice().sort(function(){return Math.random()-.5}).slice(0,3);card=s}
  return{score:0,get hud(){return '血 '+P.hp+'　级 '+P.lv+'　'+Math.max(0,Math.ceil(90-h.t))+' 秒'},
  down:function(x,y){if(!card)return;for(var i=0;i<3;i++){var bx=30+i*104;if(x>bx&&x<bx+98&&y>200&&y<380){card[i][2]();card=null;MG.sfx(700,.08);return}}},
  update:function(dt){if(card)return;P.inv-=dt;cd-=dt;sp-=dt;ang+=dt*3;P.x=MG.cl(P.x+h.stick.x*U.spd*dt,12,348);P.y=MG.cl(P.y+h.stick.y*U.spd*dt,60,545);
    T.x+=(P.x+30-T.x)*Math.min(1,dt*3);T.y+=(P.y+20-T.y)*Math.min(1,dt*3);
    var rate=Math.max(.4,2.2-h.t*.018);if(sp<=0){sp=rate/ (1+h.t/60);var a=MG.rnd(0,6.283);en.push({x:180+Math.cos(a)*300,y:300+Math.sin(a)*300,hp:2+Math.floor(h.t/20),r:11,hurt:0});if(h.t>40&&Math.random()<.1)en.push({x:180+Math.cos(a)*300,y:300+Math.sin(a)*300,hp:14,r:18,hurt:0,big:1})}
    function nearest(x,y){var b=null,bd=1e9;en.forEach(function(e){var d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}});return[b,bd]}
    if(cd<=0){var n=nearest(P.x,P.y);if(n[0]&&n[1]<260){cd=U.rate;for(var k=0;k<U.mul;k++){var a=Math.atan2(n[0].y-P.y,n[0].x-P.x)+(k-(U.mul-1)/2)*.2;bl.push({x:P.x,y:P.y,vx:Math.cos(a)*360,vy:Math.sin(a)*360,l:1,d:U.dmg})}MG.sfx(480,.02)}}
    T.cd-=dt;if(T.cd<=0){var n=nearest(T.x,T.y);if(n[0]){T.cd=.6;var a=Math.atan2(n[0].y-T.y,n[0].x-T.x);bl.push({x:T.x,y:T.y,vx:Math.cos(a)*340,vy:Math.sin(a)*340,l:1,d:1})}}
    bl.forEach(function(b){b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;en.forEach(function(e){if(b.l>0&&Math.hypot(b.x-e.x,b.y-e.y)<e.r+3){e.hp-=b.d;e.hurt=.1;b.l=0}})});bl=bl.filter(function(b){return b.l>0});
    for(var o=0;o<U.orbit;o++){var oa=ang+o*6.283/U.orbit,ox=P.x+Math.cos(oa)*36,oy=P.y+Math.sin(oa)*36;en.forEach(function(e){if(Math.hypot(ox-e.x,oy-e.y)<e.r+7){e.hp-=dt*8;e.hurt=.05}})}
    en.forEach(function(e){e.hurt-=dt;var d=Math.hypot(P.x-e.x,P.y-e.y)||1,s=e.big?40:62;e.x+=(P.x-e.x)/d*s*dt;e.y+=(P.y-e.y)/d*s*dt;if(d<e.r+10&&P.inv<=0){P.hp--;P.inv=1;MG.sfx(100,.1)}});
    for(var i=en.length-1;i>=0;i--)if(en[i].hp<=0){gm.push({x:en[i].x,y:en[i].y});sc+=en[i].big?50:10;en.splice(i,1);MG.sfx(260,.03)}
    for(var i=gm.length-1;i>=0;i--){var g=gm[i],d=Math.hypot(P.x-g.x,P.y-g.y);if(d<U.pick){g.x+=(P.x-g.x)/d*200*dt;g.y+=(P.y-g.y)/d*200*dt}if(d<12){gm.splice(i,1);P.xp++;if(P.xp>=P.need){P.xp=0;P.need+=3;P.lv++;up();MG.sfx(900,.1)}}}
    if(P.hp<=0)return h.end(false,'倒下了，活了 '+Math.round(h.t)+' 秒');if(h.t>=90){this.score=sc+P.hp*50+300;return h.end(true,'撑过九十秒')}this.score=sc},
  draw:function(c){c.fillStyle='#2a3a2a';c.fillRect(0,40,360,520);c.fillStyle='#324632';for(var i=0;i<12;i++)c.fillRect((i*83)%330,70+(i*61)%450,30,6);
    gm.forEach(function(g){MG.circ(c,g.x,g.y,4,'#5ad1e6')});en.forEach(function(e){MG.circ(c,e.x,e.y,e.r,e.hurt>0?'#fff':e.big?'#a05fd1':'#c0504d')});bl.forEach(function(b){MG.circ(c,b.x,b.y,3,'#ffe27a')});
    for(var o=0;o<U.orbit;o++){var oa=ang+o*6.283/U.orbit;MG.circ(c,P.x+Math.cos(oa)*36,P.y+Math.sin(oa)*36,7,'#fff')}
    MG.circ(c,T.x,T.y,9,'#8fd3a0');MG.tx(c,'炮台猫',T.x,T.y-14,10,'#cfe');c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;MG.circ(c,P.x,P.y,12,'#ffb347');c.globalAlpha=1;MG.bar(c,12,540,120,6,P.xp/P.need,'#5ad1e6');
    if(card){c.fillStyle='#000a';c.fillRect(0,40,360,520);MG.tx(c,'升级了，选一张',180,180,20,'#ffc857');for(var i=0;i<3;i++){var bx=30+i*104;MG.box(c,bx,200,98,180,'#1a2244',12);MG.tx(c,card[i][0],bx+49,250,16,'#fff');MG.tx(c,card[i][1],bx+49,300,11,'#9aa6cf')}}}}}});
// ---------- 撤离劫掠 ----------
MG.reg({id:'raid',name:'撤离劫掠',cat:'动作',desc:'摸进仓库拿宝贝，卫兵在巡逻，时间到了就必须撤。',how:'摇杆走，碰到宝贝自动拿，越里面的越值钱。绿圈是出口。卫兵看到你会追，跑得过他。拿得越多越慢。八十秒后警报，快撤。',ctl:'stick',btns:['',''],make:function(h){
  var P={x:180,y:520,hp:2,inv:0},L=[],G=[],bag=0,wt=0,walls=[[60,140,100,14],[200,140,100,14],[60,260,14,100],[286,260,14,100],[110,380,140,14],[130,260,100,14]],ex={x:180,y:62},alarm=false,msg='',msgT=0,sc=0;
  for(var i=0;i<14;i++){var x,y;do{x=MG.rnd(30,330);y=MG.rnd(90,470)}while(walls.some(function(w){return x>w[0]-12&&x<w[0]+w[2]+12&&y>w[1]-12&&y<w[1]+w[3]+12}));L.push({x:x,y:y,v:Math.round((520-y)/30)*10+10,got:0})}
  for(var i=0;i<3;i++)G.push({x:80+i*100,y:200+i*70,dx:i%2?1:-1,dy:0,ch:0,cdir:0,t:0,fa:1.5});
  function hit(x,y,r){return walls.some(function(w){return x>w[0]-r&&x<w[0]+w[2]+r&&y>w[1]-r&&y<w[1]+w[3]+r})}
  return{score:0,get hud(){return '背包 '+bag+'　'+(alarm?'警报':Math.max(0,Math.ceil(80-h.t))+' 秒')},
  update:function(dt){msgT-=dt;P.inv-=dt;var sp=Math.max(70,140-bag*.6);var nx=P.x+h.stick.x*sp*dt,ny=P.y+h.stick.y*sp*dt;if(!hit(nx,P.y,8))P.x=MG.cl(nx,10,350);if(!hit(P.x,ny,8))P.y=MG.cl(ny,50,550);
    if(h.t>=80&&!alarm){alarm=true;msg='警报，快撤';msgT=2;MG.sfx(150,.3)}
    L.forEach(function(l){if(!l.got&&Math.hypot(P.x-l.x,P.y-l.y)<14){l.got=1;bag+=l.v;MG.sfx(800,.05)}});
    G.forEach(function(g){g.t-=dt;var d=Math.hypot(P.x-g.x,P.y-g.y),ang=Math.atan2(P.y-g.y,P.x-g.x),fa=Math.atan2(g.dy||.001,g.dx||.001);var diff=Math.abs(Math.atan2(Math.sin(ang-fa),Math.cos(ang-fa)));var see=d<(alarm?260:130)&&(diff<.9||alarm)&&!lineBlocked(g.x,g.y,P.x,P.y);
      if(see)g.ch=2;if(g.ch>0){g.ch-=dt;var s=alarm?105:92;var mx=(P.x-g.x)/d*s*dt,my=(P.y-g.y)/d*s*dt;if(!hit(g.x+mx,g.y,9))g.x+=mx;if(!hit(g.x,g.y+my,9))g.y+=my}
      else{g.x+=g.dx*45*dt;g.y+=g.dy*45*dt;if(g.x<30||g.x>330||hit(g.x+g.dx*10,g.y,9)){g.dx*=-1}if(g.t<=0){g.t=MG.rnd(2,4);if(Math.random()<.4){g.dy=[-1,0,1][MG.ri(3)];}}if(g.y<80||g.y>500||hit(g.x,g.y+g.dy*10,9))g.dy*=-1}
      if(d<18&&P.inv<=0){P.hp--;P.inv=1.5;bag=Math.floor(bag*.6);P.x=180;P.y=520;MG.sfx(100,.15);msg='被抓了，丢了一些';msgT=1.4}});
    function lineBlocked(x0,y0,x1,y1){for(var t=0;t<=1;t+=.1){if(hit(x0+(x1-x0)*t,y0+(y1-y0)*t,2))return true}return false}
    if(P.hp<=0)return h.end(false,'被卫兵抓住了');if(Math.hypot(P.x-ex.x,P.y-ex.y)<24&&bag>0){this.score=bag*4+P.hp*50;return h.end(bag>=100,'带出 '+bag+(bag>=100?'，够了':'，不够一百'))}
    if(h.t>=110)return h.end(false,'没撤出去');this.score=bag*4},
  draw:function(c){c.fillStyle='#2a2a38';c.fillRect(0,40,360,520);c.fillStyle='#34344a';for(var i=0;i<9;i++)c.fillRect(0,60+i*55,360,2);walls.forEach(function(w){MG.box(c,w[0],w[1],w[2],w[3],'#6a6a8a',3)});
    c.strokeStyle='#7fd38d';c.lineWidth=3;c.beginPath();c.arc(ex.x,ex.y,22,0,6.3);c.stroke();MG.tx(c,'出口',ex.x,ex.y+5,12,'#7fd38d');L.forEach(function(l){if(!l.got){MG.circ(c,l.x,l.y,7,'#ffd34d');MG.tx(c,String(l.v),l.x,l.y-10,10,'#ffe9a0')}});
    G.forEach(function(g){var fa=Math.atan2(g.ch>0?P.y-g.y:(g.dy||.001),g.ch>0?P.x-g.x:(g.dx||.001));c.fillStyle=g.ch>0?'#e8715f44':'#ffe27a22';c.beginPath();c.moveTo(g.x,g.y);c.arc(g.x,g.y,alarm?260:130,fa-.9,fa+.9);c.fill();MG.circ(c,g.x,g.y,10,g.ch>0?'#e8715f':'#8a96b8');if(g.ch>0)MG.tx(c,'!',g.x,g.y-14,16,'#fff')});
    c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;MG.circ(c,P.x,P.y,9,'#ffb347');c.globalAlpha=1;if(alarm){c.fillStyle='rgba(255,0,0,'+(.1+.08*Math.sin(h.t*8))+')';c.fillRect(0,40,360,520)}if(msgT>0)MG.tx(c,msg,180,300,22,'#ffc857')}}}});
// ---------- 漂移赛车 ----------
MG.reg({id:'drift',name:'漂移赛车',cat:'动作',desc:'一根手指玩赛车，按住转弯，松手回正。',how:'按住拍键车头往右拐，松开往左回。弯道里让车贴着路边漂，连漂越久分越高。冲出路面会减速。对手车在前面带路。',ctl:'ab',btns:['转','转'],make:function(h){
  var LEN=7000,RW=120,s=0,x=0,ang=0,sp=200,combo=0,cmax=0,sc=0,off=0,rv={s:200,x:0,a:0},msg='',msgT=0;
  function cx(z){return Math.sin(z/260)*70+Math.sin(z/110)*28+Math.sin(z/520)*40}
  return{score:0,get hud(){return '连漂 '+Math.floor(combo)+'　'+Math.max(0,Math.round(LEN-s))+' 米'},
  update:function(dt){msgT-=dt;var turn=(h.a||h.b||h.keys.arrowright||h.keys.d||h.keys[' ']?1:-1);ang+=turn*2.3*dt;ang=MG.cl(ang,-.9,.9);
    sp+=(Math.min(340,200+s/40)-sp)*dt;if(off>0)sp*=Math.exp(-1.6*dt);x+=Math.sin(ang)*sp*dt*1.1;s+=Math.cos(ang)*sp*dt;
    var rel=x-cx(s);off=Math.abs(rel)>RW/2-10?1:0;
    if(off){combo=0;if(Math.abs(rel)>RW/2+60){x=cx(s)+(rel>0?1:-1)*(RW/2-10);ang*=.3;msg='冲出去了';msgT=.8;MG.sfx(100,.1)}}
    else if(Math.abs(ang)>.3&&Math.abs(rel)>RW/2-40){combo+=dt*6;cmax=Math.max(cmax,combo);sc+=dt*combo*2}else combo=Math.max(0,combo-dt*3);
    rv.s+=(215+Math.min(110,rv.s/45))*dt;rv.x+=((cx(rv.s+60))-rv.x)*dt*3;
    if(s>=LEN){var w=s>=rv.s;this.score=Math.round(sc)+(w?600:100);return h.end(w,w?'比对手先到，最高连漂 '+Math.floor(cmax):'对手先到，最高连漂 '+Math.floor(cmax))}if(rv.s>=LEN&&s<LEN)return h.end(false,'对手先到');this.score=Math.round(sc)},
  draw:function(c){c.fillStyle='#3d7a3a';c.fillRect(0,40,360,520);var PY=440;
    for(var y=560;y>=40;y-=8){var z=s+(PY-y)*1.4,px=180+cx(z)-x;c.fillStyle='#4a4a58';c.fillRect(px-RW/2,y,RW,9);if(Math.floor(z/60)%2){c.fillStyle='#e8715f';c.fillRect(px-RW/2-5,y,5,9);c.fillRect(px+RW/2,y,5,9)}else{c.fillStyle='#fff';c.fillRect(px-RW/2-5,y,5,9);c.fillRect(px+RW/2,y,5,9)}}
    var rz=(rv.s-s)/1.4,ry=PY-rz;if(ry>40&&ry<580){c.save();c.translate(180+rv.x-x,ry);MG.box(c,-9,-16,18,32,'#e8e8f0',5);c.restore();MG.tx(c,'对手',180+rv.x-x,ry-24,11,'#fff')}
    c.save();c.translate(180,PY);c.rotate(ang);MG.box(c,-10,-18,20,36,'#ffb347',5);MG.box(c,-7,-8,14,10,'#aee',2);c.restore();
    if(combo>2){c.globalAlpha=.6;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(180-ang*14,PY+16);c.lineTo(180-ang*50,PY+60);c.stroke();c.globalAlpha=1;MG.tx(c,'漂 x'+Math.floor(combo),180,100,22,'#ffc857')}if(msgT>0)MG.tx(c,msg,180,200,22,'#fff')}}}});
// ---------- 潜行 ----------
MG.reg({id:'stealth',name:'潜行',cat:'动作',desc:'绕过巡逻的卫兵，拿到钥匙，从门出去。',how:'摇杆走，躲进箱子后面卫兵就看不到。扔硬币的键能把卫兵引到别处。拿到钥匙后去右上的门。被看到三秒就算被抓。',ctl:'stick+ab',btns:['扔币','扔币'],make:function(h){
  var P={x:30,y:520},G=[{p:[[60,120],[300,120],[300,200],[60,200]],i:0,x:60,y:120,ch:0,face:0,w:0},{p:[[320,320],[40,320],[40,430],[320,430]],i:0,x:320,y:320,ch:0,face:0,w:0},{p:[[180,240],[180,300]],i:0,x:180,y:240,ch:0,face:0,w:0}],crates=[[90,250,36,36],[240,360,36,36],[130,470,36,36],[260,160,36,36]],key={x:320,y:500,got:0},door={x:330,y:70},coin=null,spot=0,sc=0,coins=3,msg='',msgT=0;
  function inCrate(x,y){return crates.some(function(c){return x>c[0]-10&&x<c[0]+c[2]+10&&y>c[1]-10&&y<c[1]+c[3]+10})}
  function blocked(x0,y0,x1,y1){for(var t=0;t<=1;t+=.1)if(crates.some(function(c){var x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;return x>c[0]&&x<c[0]+c[2]&&y>c[1]&&y<c[1]+c[3]}))return true;return false}
  return{score:0,get hud(){return '硬币 '+coins+(key.got?'　有钥匙':'　找钥匙')},
  press:function(){if(coins>0&&!coin){coins--;var a=Math.atan2(h.stick.y||-1,h.stick.x||0);coin={x:P.x+Math.cos(a)*110,y:P.y+Math.sin(a)*110,t:3};MG.sfx(900,.05)}},
  update:function(dt){msgT-=dt;var nx=P.x+h.stick.x*105*dt,ny=P.y+h.stick.y*105*dt;if(!crates.some(function(c){return nx>c[0]-6&&nx<c[0]+c[2]+6&&P.y>c[1]-6&&P.y<c[1]+c[3]+6}))P.x=MG.cl(nx,10,350);if(!crates.some(function(c){return P.x>c[0]-6&&P.x<c[0]+c[2]+6&&ny>c[1]-6&&ny<c[1]+c[3]+6}))P.y=MG.cl(ny,50,550);
    if(coin){coin.t-=dt;if(coin.t<=0)coin=null}var seen=false;
    G.forEach(function(g){var tg=g.p[g.i],tx=tg[0],ty=tg[1];var dnoise=coin&&Math.hypot(coin.x-g.x,coin.y-g.y)<200;if(dnoise){tx=coin.x;ty=coin.y;g.w=0}
      var d=Math.hypot(tx-g.x,ty-g.y);if(d<8){if(!dnoise){g.w+=dt;if(g.w>.6){g.w=0;g.i=(g.i+1)%g.p.length}}}else{g.x+=(tx-g.x)/d*50*dt;g.y+=(ty-g.y)/d*50*dt;g.face=Math.atan2(ty-g.y,tx-g.x)}
      var dp=Math.hypot(P.x-g.x,P.y-g.y),a=Math.atan2(P.y-g.y,P.x-g.x),df=Math.abs(Math.atan2(Math.sin(a-g.face),Math.cos(a-g.face)));if(dp<120&&df<.7&&!blocked(g.x,g.y,P.x,P.y))seen=true});
    spot=seen?spot+dt:Math.max(0,spot-dt*.7);if(spot>=3)return h.end(false,'被卫兵抓住了');
    if(!key.got&&Math.hypot(P.x-key.x,P.y-key.y)<16){key.got=1;msg='拿到钥匙，去门那边';msgT=1.6;MG.sfx(900,.1)}
    if(key.got&&Math.hypot(P.x-door.x,P.y-door.y)<24){this.score=Math.round(1000-h.t*5)+coins*100;return h.end(true,'溜出去了，用了 '+Math.round(h.t)+' 秒')}this.score=key.got?300:0},
  draw:function(c){c.fillStyle='#252a36';c.fillRect(0,40,360,520);c.fillStyle='#2e3444';for(var i=0;i<9;i++)c.fillRect(0,60+i*55,360,2);crates.forEach(function(k){MG.box(c,k[0],k[1],k[2],k[3],'#8a5a2b',4)});
    G.forEach(function(g){c.fillStyle='rgba(255,226,122,.18)';c.beginPath();c.moveTo(g.x,g.y);c.arc(g.x,g.y,120,g.face-.7,g.face+.7);c.fill();MG.circ(c,g.x,g.y,10,'#8a96b8')});
    if(!key.got){MG.circ(c,key.x,key.y,8,'#ffd34d');MG.tx(c,'钥匙',key.x,key.y-12,10,'#ffe9a0')}MG.box(c,door.x-14,door.y-20,28,40,key.got?'#7fd38d':'#6a6a8a',4);MG.tx(c,'门',door.x,door.y+5,12,'#fff');if(coin){MG.circ(c,coin.x,coin.y,5,'#ffd34d');c.strokeStyle='#ffd34d66';c.beginPath();c.arc(coin.x,coin.y,(3-coin.t)*40,0,6.3);c.stroke()}
    MG.circ(c,P.x,P.y,9,inCrate(P.x,P.y)?'#a0773a':'#ffb347');MG.bar(c,12,540,80,6,spot/3,'#e8715f');if(msgT>0)MG.tx(c,msg,180,300,18,'#ffc857')}}}});
// ---------- 拆楼 ----------
MG.reg({id:'demo',name:'拆楼',cat:'休闲',desc:'用炮弹拆掉一栋楼，红色的是炸药，工头猫在旁边指点。',how:'按住屏幕往后拖定方向和力度，松手发射。炮弹砸到哪里，那一片就碎，上面的会往下掉。五发炮弹拆掉八成。炸药一炸一大片。',ctl:'',btns:['',''],make:function(h){
  var CW=14,CH=15,S=20,OX=210,OY=480,G=[],ball=null,shots=5,aim=null,sc=0,msg='',msgT=0,total=0,say='看红的。',sayT=2,fx=[];
  for(var y=0;y<CH;y++){G[y]=[];for(var x=0;x<CW;x++){var v=1;if(y>9&&(x<1||x>12))v=0;if(y<3&&x<2)v=0;G[y][x]=(Math.random()<.035?2:v);if(G[y][x])total++}}
  function boom(cx,cy,r){var n=0;for(var y=0;y<CH;y++)for(var x=0;x<CW;x++){if(!G[y][x])continue;var px=OX+x*S+S/2-100+100,py=OY-(CH-y)*S+S/2;if(Math.hypot(px-cx,py-cy)<r){if(G[y][x]===2){G[y][x]=0;n++;setTimeout(function(){},0);boom(px,py,r*1.6)}else{G[y][x]=0;n++}}}
    for(var x=0;x<CW;x++){var col=[];for(var y=CH-1;y>=0;y--)if(G[y][x])col.push(G[y][x]);for(var y=CH-1;y>=0;y--)G[y][x]=col[CH-1-y]||0}fx.push({x:cx,y:cy,t:.4,r:r});sc+=n*5;MG.sfx(120,.15)}
  function left(){var n=0;G.forEach(function(r){r.forEach(function(v){if(v)n++})});return n}
  var BX=50,BY=500;
  return{score:0,get hud(){return '炮弹 '+shots+'　剩 '+Math.round(left()/total*100)+'%'},
  down:function(x,y){if(!ball&&shots>0)aim={x:x,y:y}},move:function(x,y){if(aim){aim.x=x;aim.y=y}},up:function(){if(!aim)return;var dx=BX-aim.x,dy=BY-aim.y,d=Math.min(130,Math.hypot(dx,dy));aim=null;if(d<14)return;var a=Math.atan2(dy,dx);ball={x:BX,y:BY,vx:Math.cos(a)*d*4.6,vy:Math.sin(a)*d*4.6};shots--;MG.sfx(150,.1)},
  update:function(dt){msgT-=dt;sayT-=dt;fx.forEach(function(f){f.t-=dt});fx=fx.filter(function(f){return f.t>0});
    if(ball){ball.vy+=420*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;var hitc=false;var gx=Math.floor((ball.x-OX)/S),gy=Math.floor((ball.y-(OY-CH*S))/S);if(gx>=0&&gx<CW&&gy>=0&&gy<CH&&G[gy][gx])hitc=true;if(ball.y>OY+20||ball.x>370){hitc=true;if(ball.y>OY+20){}}
      if(hitc){if(ball.y<OY+20&&ball.x<370)boom(ball.x,ball.y,46);ball=null;if(left()/total<.2){this.score=sc+shots*200;return h.end(true,'拆掉八成，剩 '+shots+' 发')}if(shots<=0&&!ball){var l=left()/total;if(l<.2){this.score=sc;return h.end(true,'拆掉八成')}this.score=sc;return h.end(false,'炮弹用完，还剩 '+Math.round(l*100)+'%')}}}
    this.score=sc},
  draw:function(c){c.fillStyle='#bfe3ff';c.fillRect(0,40,360,520);c.fillStyle='#8a7a5a';c.fillRect(0,OY,360,80);c.fillStyle='#5cbf4a';c.fillRect(0,OY,360,8);
    for(var y=0;y<CH;y++)for(var x=0;x<CW;x++){var v=G[y][x];if(!v)continue;MG.box(c,OX+x*S,OY-(CH-y)*S,S-1,S-1,v===2?'#e8715f':['','#b5a58a','#e8715f'][v]||'#b5a58a',2);if(v===2)MG.tx(c,'炸',OX+x*S+S/2,OY-(CH-y)*S+S-5,10,'#fff')}
    MG.box(c,28,BY-10,44,26,'#555',6);MG.circ(c,BX,BY,9,'#222');if(ball)MG.circ(c,ball.x,ball.y,8,'#222');
    if(aim){var dx=BX-aim.x,dy=BY-aim.y,d=Math.min(130,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);var vx=Math.cos(a)*d*4.6,vy=Math.sin(a)*d*4.6;c.fillStyle='#fff9';for(var t=.05;t<1.2;t+=.08)c.fillRect(BX+vx*t-2,BY+vy*t+210*t*t-2,4,4)}
    fx.forEach(function(f){c.globalAlpha=f.t*2;MG.circ(c,f.x,f.y,f.r*(1-f.t),'#ffb347');c.globalAlpha=1});
    MG.circ(c,110,OY-14,11,'#ffd34d');MG.box(c,102,OY-4,16,14,'#e8715f',3);MG.tx(c,'工头',110,OY+24,11,'#1b3a1a');if(sayT>0)MG.box(c,56,OY-70,110,24,'#fff',8),MG.tx(c,say,111,OY-53,13,'#1b1b2b')}}}});
// ---------- 画线引球 ----------
MG.reg({id:'draw',name:'画线引球',cat:'益智',desc:'球要掉进篮子，你来画斜坡，画家猫看着。',how:'在空地上用手指画线，线就是斜坡。画完球自己往下滚。三关，每关可以画几条线。画坏了点重画。',ctl:'',btns:['',''],make:function(h){
  var LV=[{b:[60,100],g:[290,500],w:[],n:3},{b:[300,100],g:[60,500],w:[[140,300,160,10]],n:3},{b:[180,100],g:[300,260],w:[[0,360,200,10],[200,250,10,100]],n:4}],lv=0,B,lines,cur=null,run=false,left,msg='',msgT=0,sc=0,t=0,say='画一条。';
  function load(){var L=LV[lv];B={x:L.b[0],y:L.b[1],vx:0,vy:0};lines=[];run=false;left=L.n;cur=null;t=0;msg='第 '+(lv+1)+' 关';msgT=1.2}
  load();
  function seg(ax,ay,bx,by){return[ax,ay,bx,by]}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关　还能画 '+left+' 条'},
  down:function(x,y){if(run||left<=0)return;cur=[[x,y]]},move:function(x,y){if(cur){var l=cur[cur.length-1];if(Math.hypot(x-l[0],y-l[1])>8)cur.push([x,y])}},
  up:function(){if(cur&&cur.length>1){lines.push(cur);left--;run=true;MG.sfx(400,.05)}cur=null},
  key:function(k,dn){if(dn&&k==='r'){load()}},
  update:function(dt){msgT-=dt;if(!run)return;t+=dt;var L=LV[lv],n=3;for(var s=0;s<n;s++){var d=dt/n;B.vy+=520*d;B.x+=B.vx*d;B.y+=B.vy*d;
      var segs=[];lines.forEach(function(p){for(var i=0;i<p.length-1;i++)segs.push([p[i][0],p[i][1],p[i+1][0],p[i+1][1]])});L.w.forEach(function(w){segs.push([w[0],w[1],w[0]+w[2],w[1]],[w[0],w[1]+w[3],w[0]+w[2],w[1]+w[3]],[w[0],w[1],w[0],w[1]+w[3]],[w[0]+w[2],w[1],w[0]+w[2],w[1]+w[3]])});
      segs.forEach(function(g){var dx=g[2]-g[0],dy=g[3]-g[1],l2=dx*dx+dy*dy||1,k=MG.cl(((B.x-g[0])*dx+(B.y-g[1])*dy)/l2,0,1),px=g[0]+dx*k,py=g[1]+dy*k,dd=Math.hypot(B.x-px,B.y-py);if(dd<8&&dd>0){var nx=(B.x-px)/dd,ny=(B.y-py)/dd;B.x=px+nx*8;B.y=py+ny*8;var vn=B.vx*nx+B.vy*ny;if(vn<0){B.vx-=1.5*vn*nx;B.vy-=1.5*vn*ny;B.vx*=.99}}});
      if(B.x<8){B.x=8;B.vx=Math.abs(B.vx)*.5}if(B.x>352){B.x=352;B.vx=-Math.abs(B.vx)*.5}}
    if(Math.hypot(B.x-L.g[0],B.y-L.g[1])<26&&B.y>L.g[1]-14){sc+=300+left*100;MG.sfx(900,.15);lv++;if(lv>=3){this.score=sc;return h.end(true,'三关都进了')}load();return}
    if(B.y>580||t>12){if(left<=0){return h.end(false,'线画完了，球没进')}run=false;B.x=L.b[0];B.y=L.b[1];B.vx=B.vy=0;lines.pop();left++;left--;msg='再画一条';msgT=1}
    this.score=sc},
  draw:function(c){var L=LV[lv];c.fillStyle='#e9f3ff';c.fillRect(0,40,360,520);c.fillStyle='#d0e0f0';for(var i=0;i<10;i++)c.fillRect(0,60+i*52,360,1);
    L.w.forEach(function(w){MG.box(c,w[0],w[1],w[2],w[3],'#6a76a8',3)});MG.box(c,L.g[0]-26,L.g[1]-10,52,30,'#e8715f',6);MG.tx(c,'篮子',L.g[0],L.g[1]+10,13,'#fff');
    c.strokeStyle='#3a3350';c.lineWidth=5;c.lineCap='round';c.lineJoin='round';lines.forEach(function(p){c.beginPath();p.forEach(function(q,i){i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.stroke()});if(cur){c.beginPath();cur.forEach(function(q,i){i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.stroke()}
    MG.circ(c,B.x,B.y,8,'#ffb347');MG.circ(c,330,520,12,'#c58cf0');MG.tx(c,'画家',330,550,11,'#3a3350');if(!run&&left>0)MG.tx(c,'用手指画线',180,520,14,'#7a7a9a');if(msgT>0)MG.tx(c,msg,180,300,24,'#3a3350')}}}});
// ---------- 叠叠高 ----------
MG.reg({id:'stack',name:'叠叠高',cat:'反应',desc:'吊车送来木块，点一下放下，越叠塔晃得越凶。',how:'木块左右摆，点屏幕放下。放歪了塔会斜，斜太多就倒。放得准塔会稳一点。工头猫在下面喊。叠到二十层赢。',ctl:'ab',btns:['放','放'],make:function(h){
  var BW=90,tower=[],cur,sw=0,tilt=0,tv=0,done=0,sc=0,msg='',msgT=0,fall=0,ph=0,say='稳住。',sayT=0,perf=0;
  function newb(){cur={x:60,d:1,w:BW,sp:130+done*7}}
  function drop(){if(fall)return;var top=tower.length?tower[tower.length-1]:{x:cur.x,w:BW};var off=cur.x-top.x;var ov=Math.abs(off);if(ov>cur.w*.85){fall=2;MG.sfx(100,.2);return}var w=Math.max(34,cur.w-ov*.35);tower.push({x:cur.x,w:cur.w,off:off});tv+=off*.012;perf=ov<6?perf+1:0;if(ov<6){tv*=.4;say='漂亮';sayT=1;sc+=30}else{say=ov>30?'歪了':'还行';sayT=1}done++;sc+=10;MG.sfx(300+done*20,.06);if(done>=20){this.score=sc+500}newb()}
  newb();
  return{score:0,get hud(){return '层 '+done+'/20'},
  press:function(){drop()},down:function(){drop()},
  update:function(dt){msgT-=dt;sayT-=dt;ph+=dt;if(fall){fall-=dt;tilt+=tv*dt*30+dt*(tilt>0?1:-1);if(fall<=0)return h.end(false,'塔倒了，叠了 '+done+' 层');return}
    cur.x+=cur.d*cur.sp*dt;if(cur.x>300){cur.x=300;cur.d=-1}if(cur.x<60){cur.x=60;cur.d=1}
    tv+=(-tilt*2)*dt;tv*=Math.exp(-.8*dt);tilt+=tv*dt;var sway=Math.sin(ph*(1.2+done*.05))*done*.0035;tilt+=sway*dt*3;if(Math.abs(tilt)>.35){fall=1.6;MG.sfx(100,.2)}
    if(done>=20){return h.end(true,'叠到二十层')}this.score=sc},
  draw:function(c){c.fillStyle='#bfe3ff';c.fillRect(0,40,360,520);c.fillStyle='#8a7a5a';c.fillRect(0,520,360,40);var cam=Math.max(0,tower.length*22-300);
    c.save();c.translate(180,520+cam);c.rotate(tilt);c.translate(-180,-520-cam);
    tower.forEach(function(b,i){MG.box(c,b.x-b.w/2,520-(i+1)*22+cam,b.w,21,['#e8715f','#ffa43c','#ffd34d','#7fd38d','#5aa9e6','#c58cf0'][i%6],3)});c.restore();
    if(!fall){var cy=Math.max(60,520-(tower.length+1)*22+cam-40);c.strokeStyle='#555';c.lineWidth=3;c.beginPath();c.moveTo(cur.x,50);c.lineTo(cur.x,cy);c.stroke();MG.box(c,cur.x-cur.w/2,cy,cur.w,21,'#9aa3b8',3)}
    MG.circ(c,40,500,12,'#ffd34d');MG.box(c,32,510,16,16,'#e8715f',3);MG.tx(c,'工头',40,545,11,'#fff');if(sayT>0)MG.box(c,56,470,60,22,'#fff',8),MG.tx(c,say,86,486,13,'#1b1b2b')}}}});
// ---------- 清洗修复 ----------
MG.reg({id:'wash',name:'清洗修复',cat:'休闲',desc:'帮客人把脏花瓶一层层刮干净，先刮后刷再擦亮。',how:'先选刮刀，在花瓶上擦掉硬壳。再换刷子刷泥，最后换布擦亮。每个工具只对自己那一层有用。客人在旁边等。',ctl:'',btns:['',''],make:function(h){
  var N=20,cells=[],tool=0,done=0,T0=90,msg='',msgT=0,say='慢慢来。',sayT=0,drag=false,cust='盼着干净';
  for(var i=0;i<N*N;i++)cells.push([1,1,1]);var cx0=130,cy0=130,cs=5.5;
  function inVase(gx,gy){var y=gy/N,x=gx/N-.5,w=y<.2?.14+y*.4:y<.7?.22+Math.sin((y-.2)*3.14)*.2:.2-(y-.7)*.2;return Math.abs(x)<w}
  var alive=0;for(var gy=0;gy<N;gy++)for(var gx=0;gx<N;gx++)if(inVase(gx,gy))alive++;
  function wipe(x,y){var gx=Math.floor((x-cx0)/ (cs*3.2)),gy=Math.floor((y-cx0)/(cs*3.2));for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var a=gx+dx,b=gy+dy;if(a<0||b<0||a>=N||b>=N||!inVase(a,b))continue;var c=cells[b*N+a];if(c[tool]){if(tool===0||c[tool-1]===0){c[tool]=Math.max(0,c[tool]-.25)}}}}
  function prog(){var tot=0;for(var gy=0;gy<N;gy++)for(var gx=0;gx<N;gx++)if(inVase(gx,gy)){var c=cells[gy*N+gx];tot+=(1-c[0])+(1-c[1])+(1-c[2])}return tot/(alive*3)}
  return{score:0,get hud(){return '干净 '+Math.round(prog()*100)+'%　'+Math.max(0,Math.ceil(T0-h.t))+' 秒'},
  down:function(x,y){if(y>470&&y<520){var k=Math.floor((x-14)/110);if(k>=0&&k<3){tool=k;MG.sfx(400+k*100,.05);return}}drag=true;wipe(x,y)},move:function(x,y){if(drag){wipe(x,y);if(Math.random()<.2)MG.sfx(200+tool*80,.01)}},up:function(){drag=false},
  update:function(dt){msgT-=dt;var p=prog();cust=p>.85?'满意':p>.5?'点头':'盼着干净';if(p>=.97){this.score=Math.round(p*800+Math.max(0,(T0-h.t))*10);return h.end(true,'洗干净了，用了 '+Math.round(h.t)+' 秒')}if(h.t>=T0){this.score=Math.round(p*500);return h.end(p>=.8,'干净了 '+Math.round(p*100)+'%')}this.score=Math.round(p*500)},
  draw:function(c){c.fillStyle='#e8dcc8';c.fillRect(0,40,360,520);MG.box(c,60,430,240,24,'#b58a5a',6);
    var s=cs*3.2;for(var gy=0;gy<N;gy++)for(var gx=0;gx<N;gx++){if(!inVase(gx,gy))continue;var cl=cells[gy*N+gx],x=cx0+gx*s,y=cx0+gy*s;c.fillStyle='#5aa9e6';c.fillRect(x,y,s+.5,s+.5);if(cl[2]>0){c.fillStyle='rgba(160,140,120,'+cl[2]*.5+')';c.fillRect(x,y,s+.5,s+.5)}if(cl[1]>0){c.fillStyle='rgba(110,80,50,'+cl[1]+')';c.fillRect(x,y,s+.5,s+.5)}if(cl[0]>0){c.fillStyle='rgba(70,70,70,'+cl[0]+')';c.fillRect(x,y,s+.5,s+.5)}}
    var tn=['刮刀 去硬壳','刷子 去泥','布 擦亮'];for(var k=0;k<3;k++){MG.box(c,14+k*110,478,104,36,tool===k?'#ffb347':'#3a4163',10);MG.tx(c,tn[k],66+k*110,501,12,tool===k?'#1b1b2b':'#fff')}
    MG.circ(c,320,100,13,'#c58cf0');MG.box(c,308,112,24,26,'#c58cf0',5);MG.tx(c,'客人',320,152,11,'#3a3350');MG.box(c,200,64,112,22,'#fff',7);MG.tx(c,cust,256,80,12,'#1b1b2b');MG.tx(c,'选工具，再在花瓶上擦',180,540,13,'#7a6a4a')}}}});
// ---------- 拧螺丝 ----------
MG.reg({id:'screw',name:'拧螺丝',cat:'益智',desc:'把螺丝拧到下面的格子里，三个同色就消掉。',how:'点没被盖住的螺丝，它会进下面五个格子。三个同色自动消掉。格子满了就输。盖在别的板子下面的螺丝要先让上面的板子掉下来。师傅猫能给你提示。',ctl:'',btns:['',''],make:function(h){
  var COL=['#e8715f','#ffd34d','#7fd38d','#5aa9e6','#c58cf0'],P=[],S=[],tray=[],hints=2,msg='',msgT=0,lv=0,sc=0,say='先拧上面的。',sayT=0;
  function load(){P=[];S=[];tray=[];var nc=3+lv,n=nc*3,cols=[];for(var i=0;i<nc;i++)cols.push(i,i,i);cols.sort(function(){return Math.random()-.5});
    var np=3+lv;for(var i=0;i<np;i++)P.push({x:50+MG.rnd(0,140),y:100+i*70+MG.rnd(-10,10),w:140+MG.rnd(0,40),h:60,z:i,c:['#8a96b8','#a0846a','#6a9a8a','#9a7aa0','#aa8a5a','#7a8ab0'][i%6],fall:0,s:[]});
    cols.forEach(function(cc,i){var pi=i%np,p=P[pi];var sc={x:p.x+14+MG.rnd(0,p.w-28),y:p.y+14+MG.rnd(0,p.h-28),c:cc,p:pi,out:0};p.s.push(sc);S.push(sc)});msg='第 '+(lv+1)+' 关';msgT=1.2;say='先拧上面的。'}
  load();
  function covered(s){return P.some(function(p){return p.z>P[s.p].z&&!p.fall&&s.x>p.x&&s.x<p.x+p.w&&s.y>p.y&&s.y<p.y+p.h})}
  function free(){return S.filter(function(s){return !s.out&&!covered(s)})}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关　格子 '+tray.length+'/5'},
  down:function(x,y){if(y>480&&y<535&&x>250&&hints>0){var f=free();if(f.length){var cnt={};tray.forEach(function(c){cnt[c]=(cnt[c]||0)+1});var b=f.sort(function(a,c){return (cnt[c.c]||0)-(cnt[a.c]||0)})[0];say='拧这颗。';sayT=2;b.hint=2;hints--}return}
    var f=free();for(var i=f.length-1;i>=0;i--){var s=f[i];if(Math.hypot(x-s.x,y-s.y)<16){s.out=1;tray.push(s.c);P[s.p].s=P[s.p].s.filter(function(q){return q!==s});if(!P[s.p].s.length)P[s.p].fall=1;MG.sfx(500,.04);
        var cnt=tray.filter(function(c){return c===s.c}).length;if(cnt>=3){tray=tray.filter(function(c){return c!==s.c});sc+=60;MG.sfx(900,.08)}return}}},
  update:function(dt){msgT-=dt;sayT-=dt;P.forEach(function(p){if(p.fall)p.y+=p.fall*dt*200,p.fall+=dt*6});if(tray.length>=5)return h.end(false,'格子满了');if(S.every(function(s){return s.out})){sc+=200;lv++;if(lv>=3){this.score=sc;return h.end(true,'三关都拧完')}load()}this.score=sc},
  draw:function(c){c.fillStyle='#2a2f45';c.fillRect(0,40,360,520);P.slice().sort(function(a,b){return a.z-b.z}).forEach(function(p){if(p.y>600)return;MG.box(c,p.x,p.y,p.w,p.h,p.c,8);c.strokeStyle='#0003';c.lineWidth=2;c.strokeRect(p.x+3,p.y+3,p.w-6,p.h-6)});
    S.forEach(function(s){if(s.out)return;var cv=covered(s);var P2=P[s.p];MG.circ(c,s.x,s.y,12,cv?'#444':COL[s.c]);c.strokeStyle='#0008';c.lineWidth=2;c.beginPath();c.moveTo(s.x-6,s.y);c.lineTo(s.x+6,s.y);c.stroke();if(s.hint>0){s.hint-=.02;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(s.x,s.y,17,0,6.3);c.stroke()}});
    for(var i=0;i<5;i++){MG.box(c,24+i*52,490,46,46,'#1c2038',10);if(tray[i]!==undefined)MG.circ(c,47+i*52,513,14,COL[tray[i]])}
    MG.circ(c,320,440,12,'#ffd34d');MG.tx(c,'师傅',320,466,11,'#cfd8f5');MG.box(c,284,490,66,44,hints?'#3a6a4a':'#3a4163',10);MG.tx(c,'提示 '+hints,317,517,13,'#fff');if(sayT>0)MG.box(c,200,404,100,24,'#fff',8),MG.tx(c,say,250,421,12,'#1b1b2b');if(msgT>0)MG.tx(c,msg,180,300,24,'#ffc857')}}}});
// ---------- 倒水分色 ----------
MG.reg({id:'liquid',name:'倒水分色',cat:'益智',desc:'把杯子里的彩色水倒来倒去，让每个杯子只剩一种颜色。',how:'点一个杯子，再点另一个，顶上那层水倒过去。只能倒进空杯或者同色的上面。杯子猫能撤销一步。',ctl:'',btns:['',''],make:function(h){
  var COL=['#e8715f','#ffd34d','#7fd38d','#5aa9e6','#c58cf0'],lv=0,T,sel=-1,hist=[],sc=0,msg='',msgT=0,moves=0,say='慢慢倒。';
  function load(){var nc=3+lv,cups=[];var all=[];for(var i=0;i<nc;i++)for(var k=0;k<4;k++)all.push(i);all.sort(function(){return Math.random()-.5});T=[];for(var i=0;i<nc;i++)T.push(all.slice(i*4,i*4+4));T.push([],[]);sel=-1;hist=[];moves=0;msg='第 '+(lv+1)+' 关';msgT=1.2}
  load();
  function pos(i){var n=T.length,cols=Math.min(n,4),r=Math.floor(i/cols),c=i%cols;var w=(360-30)/cols;return{x:15+c*w+w/2,y:130+r*210}}
  function done(){return T.every(function(t){return !t.length||(t.length===4&&t.every(function(v){return v===t[0]}))})}
  function pour(a,b){var A=T[a],B=T[b];if(!A.length||a===b)return false;var top=A[A.length-1];if(B.length>=4||(B.length&&B[B.length-1]!==top))return false;var n=0;var snap=T.map(function(t){return t.slice()});while(A.length&&A[A.length-1]===top&&B.length<4){B.push(A.pop());n++}hist.push(snap);moves++;MG.sfx(500+n*50,.08);return true}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关　'+moves+' 步'},
  down:function(x,y){if(y>480&&y<540&&x<150){var u=hist.pop();if(u){T=u;sel=-1;say='撤回了。'}return}for(var i=0;i<T.length;i++){var p=pos(i);if(Math.abs(x-p.x)<30&&y>p.y-80&&y<p.y+80){if(sel<0){if(T[i].length)sel=i}else{if(!pour(sel,i)&&sel!==i)say='倒不进去。';sel=-1}return}}sel=-1},
  update:function(dt){msgT-=dt;if(done()){sc+=Math.max(100,500-moves*8);lv++;if(lv>=3){this.score=sc;return h.end(true,'三关都分完了')}load()}this.score=sc},
  draw:function(c){c.fillStyle='#24304a';c.fillRect(0,40,360,520);for(var i=0;i<T.length;i++){var p=pos(i),t=T[i],lift=sel===i?-20:0;MG.box(c,p.x-24,p.y-60+lift,48,120,'#ffffff18',8);for(var k=0;k<t.length;k++)MG.box(c,p.x-21,p.y+56-(k+1)*28+lift,42,27,COL[t[k]],4);c.strokeStyle='#fff8';c.lineWidth=2;c.strokeRect(p.x-24,p.y-60+lift,48,120)}
    MG.box(c,14,490,130,40,'#3a4163',10);MG.tx(c,'杯子猫 撤销',79,515,13,'#fff');MG.circ(c,320,500,12,'#8fd3a0');MG.tx(c,say,260,540,12,'#cfd8f5');if(msgT>0)MG.tx(c,msg,180,100,22,'#ffc857')}}}});
// ---------- 停车场 ----------
MG.reg({id:'parking',name:'停车场',cat:'益智',desc:'前后左右挪车，把橙色的车开出右边的口。',how:'手指按住一辆车，顺着它的方向拖，横着的车只能左右，竖着的只能上下。让橙色车出去。三关，保安猫看着。',ctl:'',btns:['',''],make:function(h){
  var LV=[[[2,1,2,'h'],[0,0,2,'v'],[3,2,2,'v'],[4,5,2,'v'],[4,1,2,'v'],[1,4,2,'v'],[0,5,2,'v'],[2,3,2,'v'],[0,2,3,'h'],[5,2,2,'h']],[[2,0,2,'h'],[1,3,2,'h'],[2,5,2,'v'],[3,0,2,'v'],[0,0,2,'h'],[2,2,2,'v'],[0,2,2,'v'],[4,1,2,'h'],[2,3,2,'v'],[0,3,2,'h']],[[2,1,2,'h'],[3,0,2,'h'],[4,0,2,'h'],[0,4,3,'v'],[2,3,2,'v'],[1,1,2,'h'],[4,3,2,'h'],[3,2,2,'v'],[0,2,2,'h']]];
  var COL=['#ff9b3c','#5aa9e6','#7fd38d','#c58cf0','#ffd34d','#5ad1e6','#e8715f','#9aa3b8'],S=50,OX=30,OY=130,lv=0,cars,drag=null,moves=0,sc=0,msg='',msgT=0,say='先看哪辆能动。';
  function load(){cars=LV[lv].map(function(c){return c.slice()});moves=0;msg='第 '+(lv+1)+' 关';msgT=1.2}
  load();
  function occ(skip){var g=[];for(var i=0;i<6;i++)g.push([0,0,0,0,0,0]);cars.forEach(function(c,i){if(i===skip)return;for(var k=0;k<c[2];k++){if(c[3]==='h')g[c[0]][c[1]+k]=1;else g[c[0]+k][c[1]]=1}});return g}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关　'+moves+' 步'},
  down:function(x,y){var gx=Math.floor((x-OX)/S),gy=Math.floor((y-OY)/S);for(var i=0;i<cars.length;i++){var c=cars[i];for(var k=0;k<c[2];k++){var cx=c[3]==='h'?c[1]+k:c[1],cy=c[3]==='h'?c[0]:c[0]+k;if(cx===gx&&cy===gy){drag={i:i,x:x,y:y,r:c[0],c:c[1]};return}}}},
  move:function(x,y){if(!drag)return;var c=cars[drag.i],g=occ(drag.i);var d=c[3]==='h'?Math.round((x-drag.x)/S):Math.round((y-drag.y)/S);var cur=c[3]==='h'?c[1]:c[0],base=c[3]==='h'?drag.c:drag.r;var tgt=base+d;var step=tgt>cur?1:-1;while(cur!==tgt){var nx=cur+step;var fr=step>0?nx+c[2]-1:nx;if(fr<0||fr>5)break;var bad=c[3]==='h'?g[c[0]][fr]:g[fr][c[1]];if(bad)break;cur=nx}if(c[3]==='h')c[1]=cur;else c[0]=cur},
  up:function(){if(drag){var c=cars[drag.i];if((c[3]==='h'?c[1]:c[0])!==(c[3]==='h'?drag.c:drag.r)){moves++;MG.sfx(300,.04)}drag=null}},
  update:function(dt){msgT-=dt;var r=cars[0];if(r[1]+r[2]>=6){sc+=Math.max(100,500-moves*10);lv++;MG.sfx(900,.1);if(lv>=3){this.score=sc;return h.end(true,'三关都开出去了')}load()}this.score=sc},
  draw:function(c){c.fillStyle='#2b3040';c.fillRect(0,40,360,520);MG.box(c,OX-8,OY-8,6*S+16,6*S+16,'#444b60',10);for(var y=0;y<6;y++)for(var x=0;x<6;x++)MG.box(c,OX+x*S+2,OY+y*S+2,S-4,S-4,'#363d52',5);
    c.fillStyle='#7fd38d';c.fillRect(OX+6*S+8,OY+2*S+8,12,S-16);MG.tx(c,'出口',OX+6*S+6,OY+2*S-2,11,'#7fd38d');
    cars.forEach(function(k,i){var w=k[3]==='h'?k[2]*S-6:S-6,hh=k[3]==='h'?S-6:k[2]*S-6;MG.box(c,OX+k[1]*S+3,OY+k[0]*S+3,w,hh,i===0?COL[0]:COL[1+(i%7)],9);MG.box(c,OX+k[1]*S+8,OY+k[0]*S+8,w-10,hh-10,'#ffffff30',6)});
    MG.circ(c,320,520,12,'#d9d9e6');MG.box(c,308,530,24,18,'#5a7bd0',4);MG.tx(c,'保安',320,556,0,'#fff');MG.tx(c,say,150,540,13,'#cfd8f5');if(msgT>0)MG.tx(c,msg,180,100,22,'#ffc857')}}}});
// ---------- 合并升级 ----------
MG.reg({id:'merge',name:'合并升级',cat:'益智',desc:'三个一样的东西挨着就合成更高级的，捣蛋猫会占地方。',how:'点空格放下上面显示的东西。三个以上同类挨在一起，会在你放的地方合成高一级的。格子满了就输。捣蛋猫每回合占一个空格，把它围住它就变成石头。合出城堡赢。',ctl:'',btns:['',''],make:function(h){
  var W=5,HH=6,S=56,OX=40,OY=110,NAMES=['草','花','树','屋','楼','城堡'],COL=['#7fd38d','#ff9bb8','#2f8a4a','#c8a070','#9aa3b8','#ffd34d'],G=[],next,cat={x:-1,y:-1},stone=0,turn=0,sc=0,msg='',msgT=0,say='放哪好呢。';
  for(var y=0;y<HH;y++){G[y]=[];for(var x=0;x<W;x++)G[y][x]=-1}G[2][2]=0;
  function nx(){return Math.random()<.78?0:1}next=nx();
  function nb(x,y,f){[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var a=x+d[0],b=y+d[1];if(a>=0&&b>=0&&a<W&&b<HH)f(a,b)})}
  function group(x,y,t){var seen={},st=[[x,y]],res=[];seen[x+','+y]=1;while(st.length){var c=st.pop();res.push(c);nb(c[0],c[1],function(a,b){if(!seen[a+','+b]&&G[b][a]===t){seen[a+','+b]=1;st.push([a,b])}})}return res}
  function place(x,y,t){G[y][x]=t;var g=group(x,y,t);while(g.length>=3&&t<5){g.forEach(function(c){G[c[1]][c[0]]=-1});t++;G[y][x]=t;sc+=t*30;MG.sfx(400+t*100,.1);if(t>=5)break;g=group(x,y,t)}return t}
  function catMove(){var cs=[];for(var y=0;y<HH;y++)for(var x=0;x<W;x++)if(G[y][x]===-1)cs.push([x,y]);if(cat.x>=0){var free=[];nb(cat.x,cat.y,function(a,b){if(G[b][a]===-1)free.push([a,b])});if(!free.length){G[cat.y][cat.x]=-2;stone++;sc+=50;cat={x:-1,y:-1};say='捣蛋猫被困住了。';return}var f=free[MG.ri(free.length)];cat={x:f[0],y:f[1]}}else if(cs.length>3){var c=cs[MG.ri(cs.length)];cat={x:c[0],y:c[1]}}}
  return{score:0,get hud(){return '要放 '+NAMES[next]+'　得分 '+sc},
  down:function(x,y){var gx=Math.floor((x-OX)/S),gy=Math.floor((y-OY)/S);if(gx<0||gy<0||gx>=W||gy>=HH||G[gy][gx]!==-1||(cat.x===gx&&cat.y===gy))return;var t=place(gx,gy,next);next=nx();turn++;MG.sfx(300,.04);catMove();
    if(t>=5){msg='合出城堡';msgT=2}var full=true;for(var yy=0;yy<HH;yy++)for(var xx=0;xx<W;xx++)if(G[yy][xx]===-1&&!(cat.x===xx&&cat.y===yy))full=false;if(full)this.over=1},
  update:function(dt){msgT-=dt;var win=false;G.forEach(function(r){r.forEach(function(v){if(v>=5)win=true})});if(win){this.score=sc+500;return h.end(true,'合出了城堡')}if(this.over)return h.end(false,'格子满了，得分 '+sc);this.score=sc},
  draw:function(c){c.fillStyle='#2f3a2f';c.fillRect(0,40,360,520);for(var y=0;y<HH;y++)for(var x=0;x<W;x++){var v=G[y][x],px=OX+x*S,py=OY+y*S;MG.box(c,px+2,py+2,S-4,S-4,'#3d4a3d',8);if(v>=0){MG.circ(c,px+S/2,py+S/2,S/2-8,COL[v]);MG.tx(c,NAMES[v],px+S/2,py+S/2+6,v===5?11:16,v===2?'#fff':'#1b1b2b')}else if(v===-2){MG.circ(c,px+S/2,py+S/2,S/2-8,'#777');MG.tx(c,'石',px+S/2,py+S/2+6,16,'#ddd')}}
    if(cat.x>=0){MG.circ(c,OX+cat.x*S+S/2,OY+cat.y*S+S/2,14,'#c58cf0');MG.tx(c,'捣蛋',OX+cat.x*S+S/2,OY+cat.y*S+S/2-18,10,'#fff')}
    MG.circ(c,320,520,12,'#ffb347');MG.tx(c,say,150,530,13,'#cfd8f5');MG.tx(c,'点空格放 '+NAMES[next],180,80,16,'#ffc857');if(msgT>0)MG.tx(c,msg,180,300,26,'#ffc857')}}}});
// ---------- 视角拼图 ----------
MG.reg({id:'persp',name:'视角拼图',cat:'益智',desc:'拖动换角度，断开的路在某个角度会对上。',how:'在上半屏左右拖，换看这个场景的角度，远处的路会跟着错开。路对上以后，摇杆让小猫走过去。走到旗子。向导鸟会提醒你。',ctl:'stick',btns:['',''],make:function(h){
  var LV=[[{x:20,y:420,w:120,d:0},{x:190,y:420,w:150,d:1}],[{x:20,y:440,w:90,d:0},{x:150,y:360,w:90,d:1.5},{x:260,y:280,w:90,d:-1}],[{x:20,y:460,w:80,d:0},{x:140,y:400,w:70,d:-1.3},{x:140,y:300,w:60,d:2},{x:260,y:240,w:80,d:.6}]];
  var lv=0,view=0,drag=null,cat,sc=0,msg='',msgT=0,say='拖一拖看。',sayT=2,pl;
  function load(){pl=LV[lv];view=0;cat={x:pl[0].x+20,y:pl[0].y,vy:0,on:0};msg='第 '+(lv+1)+' 关';msgT=1.2}
  load();
  function X(p){return p.x+view*p.d*70}
  function under(x){for(var i=0;i<pl.length;i++){var p=pl[i];if(x>X(p)&&x<X(p)+p.w)return p}return null}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关'},
  down:function(x,y){if(y<400)drag=x},move:function(x,y){if(drag!==null){view=MG.cl(view+(x-drag)/120,-1,1);drag=x}},up:function(){drag=null},
  update:function(dt){msgT-=dt;sayT-=dt;cat.x+=h.stick.x*90*dt;var best=null,by=1e9;for(var i=0;i<pl.length;i++){var p=pl[i];if(cat.x>X(p)&&cat.x<X(p)+p.w&&p.y>=cat.y-6&&p.y-cat.y<by){by=p.y-cat.y;best=p}}
    if(best&&cat.y>=best.y-2){cat.y=best.y;cat.vy=0;cat.on=1}else{cat.vy+=600*dt;cat.y+=cat.vy*dt;cat.on=0;if(best&&cat.y>=best.y){cat.y=best.y;cat.vy=0}}
    if(cat.y>580){cat.x=X(pl[0])+20;cat.y=pl[0].y;cat.vy=0;say='掉下去了，换个角度。';sayT=2}cat.x=MG.cl(cat.x,5,355);
    var last=pl[pl.length-1];if(Math.abs(cat.y-last.y)<2&&cat.x>X(last)+last.w-26){sc+=300;lv++;MG.sfx(900,.1);if(lv>=3){this.score=sc;return h.end(true,'三关都到了旗子')}load()}this.score=sc},
  draw:function(c){c.fillStyle='#bfe3ff';c.fillRect(0,40,360,520);c.fillStyle='#fff8';c.fillRect(0,40,360,360);
    pl.slice().sort(function(a,b){return Math.abs(a.d)-Math.abs(b.d)}).forEach(function(p,i){var x=X(p);var a=1-Math.abs(p.d)*.12;c.globalAlpha=a;MG.box(c,x,p.y,p.w,16,['#8a5a2b','#7a6a9a','#4a8a6a','#aa6a5a'][pl.indexOf(p)%4],5);c.fillStyle='#5cbf4a';c.fillRect(x,p.y,p.w,6);c.globalAlpha=1;MG.tx(c,String(pl.indexOf(p)+1),x+p.w/2,p.y+13,11,'#fff')});
    var lp=pl[pl.length-1],fx=X(lp)+lp.w-12;c.fillStyle='#fff';c.fillRect(fx,lp.y-44,3,44);c.fillStyle='#e8715f';c.beginPath();c.moveTo(fx+3,lp.y-44);c.lineTo(fx+22,lp.y-37);c.lineTo(fx+3,lp.y-30);c.fill();
    MG.circ(c,cat.x,cat.y-10,10,'#ffb347');MG.box(c,60,500,240,6,'#0004',3);MG.circ(c,180+view*110,503,9,'#ffb347');MG.tx(c,'角度',180,530,12,'#2a4a6a');
    MG.circ(c,330,100,10,'#5aa9e6');MG.tx(c,'向导鸟',330,126,10,'#2a4a6a');if(sayT>0)MG.box(c,196,76,100,22,'#fff',8),MG.tx(c,say,246,92,11,'#1b1b2b');if(msgT>0)MG.tx(c,msg,180,300,24,'#2a4a6a')}}}});
// ---------- 自走棋 ----------
MG.reg({id:'auto',name:'自走棋',cat:'动作',desc:'买角色摆好位置，开打后它们自己战斗，一共五轮。',how:'用金币买下面的角色，点空格放下，点已放的收回。摆好点开打。战士挡前面，弓手射得远，法师打一片。每轮赢了拿更多金币。',ctl:'',btns:['',''],make:function(h){
  var TY=[{n:'战士',hp:60,at:7,rg:30,sp:.8,c:'#e8715f',cost:3},{n:'弓手',hp:30,at:6,rg:130,sp:.7,c:'#7fd38d',cost:3},{n:'法师',hp:25,at:10,rg:100,sp:1.2,c:'#c58cf0',cost:4},{n:'盾猫',hp:100,at:3,rg:30,sp:1,c:'#5aa9e6',cost:4}];
  var gold=12,rd=1,units=[],foes=[],phase='buy',shop=[],bt=0,sc=0,msg='',msgT=0,say='先买角色。',slots=[],won=0;
  for(var r=0;r<3;r++)for(var c=0;c<4;c++)slots.push({x:50+c*66,y:350+r*48,u:null});
  function roll(){shop=[MG.ri(4),MG.ri(4),MG.ri(4)]}roll();
  function mk(t,x,y,team){var T=TY[t];return{t:t,x:x,y:y,hp:T.hp,mx:T.hp,cd:MG.rnd(0,.5),team:team,hurt:0}}
  function startBattle(){units=[];slots.forEach(function(s){if(s.u!==null)units.push(mk(s.u,s.x,s.y-150,0))});if(!units.length){say='先放几个角色。';return}foes=[];var n=2+rd,P=['战士','弓手','法师','盾猫'];for(var i=0;i<n;i++){var t=i<2?0:MG.ri(4);var u=mk(t,60+(i%4)*64,110+Math.floor(i/4)*44,1);u.hp=u.mx=Math.round(u.mx*(1+rd*.18));foes.push(u)}phase='fight';bt=0;say='开打。'}
  return{score:0,get hud(){return '第 '+rd+'/5 轮　金币 '+gold},
  down:function(x,y){if(phase!=='buy'){return}if(y>480&&y<535){for(var i=0;i<3;i++){var bx=14+i*86;if(x>bx&&x<bx+80&&shop[i]!==null&&gold>=TY[shop[i]].cost){var fs=slots.filter(function(s){return s.u===null})[0];if(fs){gold-=TY[shop[i]].cost;fs.u=shop[i];shop[i]=null;MG.sfx(500,.05)}else say='没位置了。'}}if(x>270){if(gold>=1){gold--;roll();MG.sfx(300,.03)}}return}
    if(y>520)return;if(x>270&&y>300&&y<340){startBattle();return}for(var i=0;i<slots.length;i++){var s=slots[i];if(Math.abs(x-s.x)<30&&Math.abs(y-s.y)<22&&s.u!==null){gold+=TY[s.u].cost-1;s.u=null}}},
  update:function(dt){msgT-=dt;if(phase!=='fight')return;bt+=dt;var all=units.concat(foes);all.forEach(function(u){if(u.hp<=0)return;u.cd-=dt;u.hurt-=dt;var T=TY[u.t],en=(u.team?units:foes).filter(function(e){return e.hp>0}),tg=null,bd=1e9;en.forEach(function(e){var d=Math.hypot(e.x-u.x,e.y-u.y);if(d<bd){bd=d;tg=e}});if(!tg)return;
      if(bd>T.rg){u.x+=(tg.x-u.x)/bd*38*dt;u.y+=(tg.y-u.y)/bd*38*dt}else if(u.cd<=0){u.cd=T.sp;if(u.t===2){en.forEach(function(e){if(Math.hypot(e.x-tg.x,e.y-tg.y)<46){e.hp-=T.at*.7;e.hurt=.15}})}else{tg.hp-=T.at;tg.hurt=.15}MG.sfx(250+u.t*60,.02)}});
    var a=units.some(function(u){return u.hp>0}),b=foes.some(function(u){return u.hp>0});
    if(!a||!b||bt>40){if(a&&!b){sc+=200;won++;gold+=7+rd;msg='这轮赢了';msgT=1.5;MG.sfx(900,.1);rd++;if(rd>5){this.score=sc+gold*10;return h.end(true,'五轮都赢了')}phase='buy';roll();say='再买点角色。'}else{return h.end(false,'第 '+rd+' 轮输了')}}this.score=sc},
  draw:function(c){c.fillStyle='#2a3a2a';c.fillRect(0,40,360,520);c.fillStyle='#34483a';c.fillRect(0,300,360,2);
    if(phase==='buy'){slots.forEach(function(s){c.strokeStyle='#ffffff55';c.lineWidth=2;c.strokeRect(s.x-28,s.y-20,56,40);if(s.u!==null){var T=TY[s.u];MG.circ(c,s.x,s.y,14,T.c);MG.tx(c,T.n,s.x,s.y+30,10,'#cfe')}});MG.box(c,274,306,76,34,'#ffb347',10);MG.tx(c,'开打',312,329,15,'#1b1b2b');foes.length=0;for(var i=0;i<2+rd;i++){var x=60+(i%4)*64,y=110+Math.floor(i/4)*44;MG.circ(c,x,y,12,'#555');MG.tx(c,'?',x,y+5,13,'#aaa')}MG.tx(c,'对面',180,80,13,'#9aa6cf')
      for(var i=0;i<3;i++){var bx=14+i*86;MG.box(c,bx,486,80,44,shop[i]!==null&&gold>=TY[shop[i]].cost?'#3a4a6a':'#2a3040',10);if(shop[i]!==null){MG.circ(c,bx+18,508,10,TY[shop[i]].c);MG.tx(c,TY[shop[i]].n+' '+TY[shop[i]].cost,bx+54,512,11,'#fff')}}MG.box(c,274,486,76,44,'#3a4163',10);MG.tx(c,'刷新 1',312,513,13,'#fff')}
    else{units.concat(foes).forEach(function(u){if(u.hp<=0)return;var T=TY[u.t];MG.circ(c,u.x,u.y,13,u.hurt>0?'#fff':T.c);if(u.team)c.strokeStyle='#e8715f',c.lineWidth=2,c.beginPath(),c.arc(u.x,u.y,16,0,6.3),c.stroke();MG.bar(c,u.x-14,u.y-22,28,4,u.hp/u.mx,u.team?'#e8715f':'#7fd38d')})}
    MG.circ(c,320,60,10,'#ffd34d');MG.tx(c,say,180,58,13,'#cfd8f5');if(msgT>0)MG.tx(c,msg,180,300,24,'#ffc857')}}}});
// ---------- 卡牌肉鸽 ----------
MG.reg({id:'deck',name:'卡牌肉鸽',cat:'动作',desc:'每打赢一场挑一张新牌，凑出自己的套路，一共五场。',how:'每回合有三点能量，点牌打出去。敌人头上写着它下一步要做什么。点结束回合。赢了从三张牌里挑一张加进牌组。血没了就结束。',ctl:'',btns:['',''],make:function(h){
  var CARDS={atk:{n:'打击',c:1,t:'打 6',f:function(s){s.hit(6)}},def:{n:'防御',c:1,t:'挡 5',f:function(s){s.P.bl+=5}},big:{n:'重击',c:2,t:'打 14',f:function(s){s.hit(14)}},two:{n:'连打',c:1,t:'打 3 两次',f:function(s){s.hit(3);s.hit(3)}},heal:{n:'包扎',c:1,t:'回 5 血',f:function(s){s.P.hp=Math.min(s.P.mx,s.P.hp+5)}},draw:{n:'翻找',c:0,t:'抽两张',f:function(s){s.dr(2)}},fire:{n:'燃烧',c:1,t:'打 4 再给对方灼烧',f:function(s){s.hit(4);s.E.burn+=3}},iron:{n:'铁壁',c:2,t:'挡 12',f:function(s){s.P.bl+=12}},rage:{n:'怒火',c:0,t:'本回合多一点能量',f:function(s){s.en++}}};
  var P={hp:40,mx:40,bl:0},E,deck=['atk','atk','atk','atk','def','def','def','def','big','heal'],hand=[],dr=[],dis=[],en=3,fight=0,sc=0,msg='',msgT=0,reward=null,say='打赢它。',sel=-1,EN=[['小史莱姆',22,[['a',6],['a',8],['d',6]]],['野猫',32,[['a',9],['a',5],['a',12]]],['石头人',46,[['d',10],['a',12],['a',8]]],['火鸟',40,[['a',7],['a',14],['d',8]]],['大王',70,[['a',10],['a',16],['d',12],['a',8]]]];
  var S={P:P,E:null,burn:0,hit:function(n){var d=n;if(S.E.bl>0){var b=Math.min(S.E.bl,d);S.E.bl-=b;d-=b}S.E.hp-=d;S.E.hurt=.2;MG.sfx(220,.05)},dr:function(n){for(var i=0;i<n;i++){if(!dr.length){dr=dis;dis=[];dr.sort(function(){return Math.random()-.5})}if(dr.length)hand.push(dr.pop())}},get en(){return en},set en(v){en=v}};
  function startFight(){var e=EN[fight];E={n:e[0],hp:e[1],mx:e[1],bl:0,ai:e[2],i:0,burn:0,hurt:0};S.E=E;dr=deck.slice().sort(function(){return Math.random()-.5});dis=[];hand=[];P.bl=0;turnStart();msg='第 '+(fight+1)+' 场：'+E.n;msgT=1.4}
  function turnStart(){en=3;P.bl=0;hand.forEach(function(c){dis.push(c)});hand=[];S.dr(5);E.bl=0}
  function enemyTurn(){var a=E.ai[E.i%E.ai.length];E.i++;if(E.burn>0){E.hp-=E.burn;E.burn--}if(E.hp<=0)return;if(a[0]==='a'){var d=a[1];var b=Math.min(P.bl,d);P.bl-=b;d-=b;P.hp-=d;MG.sfx(100,.1)}else E.bl+=a[1]}
  startFight();
  function offer(){var all=Object.keys(CARDS);reward=[];while(reward.length<3){var k=all[MG.ri(all.length)];if(reward.indexOf(k)<0)reward.push(k)}}
  return{score:0,get hud(){return '血 '+P.hp+'/'+P.mx+'　能量 '+en+'　第 '+Math.min(5,fight+1)+'/5 场'},
  down:function(x,y){if(reward){for(var i=0;i<3;i++){var bx=20+i*110;if(x>bx&&x<bx+100&&y>260&&y<420){deck.push(reward[i]);reward=null;fight++;if(fight>=5){this.fin=1;return}startFight();MG.sfx(700,.08);return}}return}
    if(y>470&&y<530&&x>250){S.dr;hand.forEach(function(c){dis.push(c)});hand=[];enemyTurn();if(P.hp>0&&E.hp>0)turnStart();return}
    for(var i=0;i<hand.length;i++){var bx=10+i*68;if(x>bx&&x<bx+64&&y>360&&y<460){var C=CARDS[hand[i]];if(C.c<=en){en-=C.c;C.f(S);dis.push(hand.splice(i,1)[0]);MG.sfx(500,.05);return}else{say='能量不够。'}}}},
  update:function(dt){msgT-=dt;if(E.hurt>0)E.hurt-=dt;if(this.fin){this.score=sc+P.hp*20+500;return h.end(true,'五场都赢了')}if(P.hp<=0)return h.end(false,'倒在第 '+(fight+1)+' 场');if(E.hp<=0&&!reward){sc+=200;P.hp=Math.min(P.mx,P.hp+8);offer();MG.sfx(900,.1)}this.score=sc},
  draw:function(c){c.fillStyle='#241f36';c.fillRect(0,40,360,520);
    if(!reward){MG.circ(c,180,180,40,E.hurt>0?'#fff':'#c0504d');MG.tx(c,E.n,180,120,16,'#fff');MG.bar(c,100,236,160,10,E.hp/E.mx,'#e8715f');MG.tx(c,E.hp+'/'+E.mx+(E.bl?'　挡 '+E.bl:'')+(E.burn?'　灼烧 '+E.burn:''),180,264,12,'#cfd8f5');var a=E.ai[E.i%E.ai.length];MG.box(c,110,70,140,26,'#fff',8);MG.tx(c,a[0]==='a'?'下一步：打 '+a[1]:'下一步：挡 '+a[1],180,88,13,'#1b1b2b')}
    MG.circ(c,50,300,14,'#ffb347');MG.bar(c,20,324,60,6,P.hp/P.mx,'#7fd38d');if(P.bl)MG.tx(c,'挡 '+P.bl,50,350,12,'#5aa9e6');
    if(!reward){hand.forEach(function(k,i){var C=CARDS[k],bx=10+i*68;MG.box(c,bx,365,64,95,C.c<=en?'#3a4a7a':'#2a3050',8);MG.tx(c,C.n,bx+32,388,13,'#fff');MG.circ(c,bx+10,375,8,'#ffb347');MG.tx(c,String(C.c),bx+10,380,11,'#1b1b2b');c.fillStyle='#cfd8f5';c.font='600 10px system-ui';c.textAlign='center';c.fillText(C.t,bx+32,430)});MG.box(c,254,478,96,40,'#ffb347',10);MG.tx(c,'结束回合',302,504,14,'#1b1b2b');MG.tx(c,say,130,505,12,'#9aa6cf')}
    else{MG.tx(c,'选一张加进牌组',180,230,20,'#ffc857');reward.forEach(function(k,i){var C=CARDS[k],bx=20+i*110;MG.box(c,bx,260,100,160,'#3a4a7a',12);MG.tx(c,C.n,bx+50,300,16,'#fff');MG.tx(c,'能量 '+C.c,bx+50,330,12,'#ffb347');c.fillStyle='#cfd8f5';c.font='600 11px system-ui';c.textAlign='center';c.fillText(C.t,bx+50,370)})}
    if(msgT>0)MG.tx(c,msg,180,230,22,'#ffc857')}}}});
// ---------- 小队战棋 ----------
MG.reg({id:'squad',name:'小队战棋',cat:'动作',desc:'三个猫对三个敌人，一人一步，躲在石头后面更安全。',how:'点自己的猫选中，再点蓝色的格子走过去，点红框的敌人攻击。每只猫一回合能走一步再打一下。躲在石头后面被打会少受伤。点结束回合换敌人。',ctl:'',btns:['',''],make:function(h){
  var W=7,HH=8,S=48,OX=12,OY=100,rocks=[[2,3],[4,3],[3,5],[1,5],[5,4]],U=[{t:0,x:1,y:7,hp:12,mx:12,mv:3,rg:1,at:5,c:'#ffb347',n:'猫战士',m:0,a:0},{t:0,x:3,y:7,hp:8,mx:8,mv:3,rg:3,at:4,c:'#8fd3a0',n:'猫弓手',m:0,a:0},{t:0,x:5,y:7,hp:9,mx:9,mv:4,rg:2,at:4,c:'#c58cf0',n:'猫法师',m:0,a:0},{t:1,x:1,y:0,hp:10,mx:10,mv:3,rg:1,at:4,c:'#c0504d',n:'狼',m:0,a:0},{t:1,x:3,y:0,hp:8,mx:8,mv:3,rg:3,at:3,c:'#a05fd1',n:'蛇',m:0,a:0},{t:1,x:5,y:0,hp:12,mx:12,mv:2,rg:1,at:5,c:'#8a6a4a',n:'熊',m:0,a:0}],sel=null,turn=0,msg='',msgT=0,say='先点一只猫。',sc=0,busy=0,log='';
  function rock(x,y){return rocks.some(function(r){return r[0]===x&&r[1]===y})}
  function at(x,y){return U.filter(function(u){return u.hp>0&&u.x===x&&u.y===y})[0]}
  function dist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
  function cover(t,from){return rocks.some(function(r){return Math.abs(r[0]-t.x)+Math.abs(r[1]-t.y)===1&&((r[1]<t.y&&from.y<t.y)||(r[1]>t.y&&from.y>t.y)||(r[0]<t.x&&from.x<t.x)||(r[0]>t.x&&from.x>t.x))})}
  function attack(a,t){var d=a.at;var cv=cover(t,a);if(cv)d=Math.ceil(d/2);t.hp-=d;a.a=1;MG.sfx(260,.06);log=a.n+' 打 '+t.n+' 伤 '+d+(cv?'，有掩护':'');return d}
  function reach(u){var res={},q=[[u.x,u.y,0]];res[u.x+','+u.y]=0;while(q.length){var c=q.shift();if(c[2]>=u.mv)continue;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var x=c[0]+d[0],y=c[1]+d[1];if(x<0||y<0||x>=W||y>=HH||rock(x,y)||at(x,y)||res[x+','+y]!==undefined)return;res[x+','+y]=c[2]+1;q.push([x,y,c[2]+1])})}return res}
  function enemyTurn(){var foes=U.filter(function(u){return u.t===1&&u.hp>0});var i=0;(function step(){if(i>=foes.length){U.forEach(function(u){u.m=0;u.a=0});turn=0;busy=0;say='你的回合。';return}var e=foes[i++];if(e.hp<=0){step();return}var tg=U.filter(function(u){return u.t===0&&u.hp>0}).sort(function(a,b){return dist(e,a)-dist(e,b)})[0];if(!tg){step();return}
      if(dist(e,tg)>e.rg){var rc=reach(e),best=null,bd=1e9;Object.keys(rc).forEach(function(k){var p=k.split(',').map(Number),d=Math.abs(p[0]-tg.x)+Math.abs(p[1]-tg.y);var sc2=d-(rocks.some(function(r){return Math.abs(r[0]-p[0])+Math.abs(r[1]-p[1])===1})?.5:0);if(sc2<bd){bd=sc2;best=p}});if(best){e.x=best[0];e.y=best[1]}}
      if(dist(e,tg)<=e.rg)attack(e,tg);msgT=.6;setTimeout(step,450)})()}
  return{score:0,get hud(){return (turn?'敌人回合':'你的回合')+'　我方 '+U.filter(function(u){return u.t===0&&u.hp>0}).length+'　敌方 '+U.filter(function(u){return u.t===1&&u.hp>0}).length},
  down:function(x,y){if(turn||busy)return;if(y>470&&y<530&&x>240){turn=1;busy=1;sel=null;say='';enemyTurn();return}var gx=Math.floor((x-OX)/S),gy=Math.floor((y-OY)/S);if(gx<0||gy<0||gx>=W||gy>=HH)return;var u=at(gx,gy);
    if(u&&u.t===0){sel=u;say=u.n;return}if(!sel)return;if(u&&u.t===1){if(!sel.a&&dist(sel,u)<=sel.rg){var d=attack(sel,u);sc+=d*10}else say='够不着，或者已经打过了。';return}
    if(!u&&!sel.m){var rc=reach(sel);if(rc[gx+','+gy]!==undefined){sel.x=gx;sel.y=gy;sel.m=1;MG.sfx(300,.03)}}},
  update:function(dt){msgT-=dt;if(!U.some(function(u){return u.t===1&&u.hp>0})){this.score=sc+U.filter(function(u){return u.t===0&&u.hp>0}).length*200;return h.end(true,'敌人全倒了')}if(!U.some(function(u){return u.t===0&&u.hp>0}))return h.end(false,'小队全倒了');this.score=sc},
  draw:function(c){c.fillStyle='#2a3a2a';c.fillRect(0,40,360,520);for(var y=0;y<HH;y++)for(var x=0;x<W;x++)MG.box(c,OX+x*S+1,OY+y*S+1,S-2,S-2,(x+y)%2?'#3a4a3a':'#34443a',4);
    if(sel&&!turn&&!sel.m){var rc=reach(sel);Object.keys(rc).forEach(function(k){var p=k.split(',').map(Number);MG.box(c,OX+p[0]*S+3,OY+p[1]*S+3,S-6,S-6,'#5aa9e655',6)})}
    rocks.forEach(function(r){MG.box(c,OX+r[0]*S+4,OY+r[1]*S+4,S-8,S-8,'#7a7a8a',8)});
    U.forEach(function(u){if(u.hp<=0)return;MG.circ(c,OX+u.x*S+S/2,OY+u.y*S+S/2,17,u.c);if(sel===u){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(OX+u.x*S+S/2,OY+u.y*S+S/2,21,0,6.3);c.stroke()}if(u.t===1&&sel&&dist(sel,u)<=sel.rg&&!sel.a){c.strokeStyle='#e8715f';c.lineWidth=3;c.strokeRect(OX+u.x*S+2,OY+u.y*S+2,S-4,S-4)}MG.bar(c,OX+u.x*S+6,OY+u.y*S+S-8,S-12,4,u.hp/u.mx,u.t?'#e8715f':'#7fd38d');MG.tx(c,u.n,OX+u.x*S+S/2,OY+u.y*S+9,9,'#fff')});
    MG.box(c,244,478,104,40,turn?'#3a4163':'#ffb347',10);MG.tx(c,'结束回合',296,504,14,turn?'#9aa6cf':'#1b1b2b');MG.tx(c,say,110,500,13,'#cfd8f5');MG.tx(c,log,180,60,12,'#ffc857')}}}});
// ---------- 圈地 ----------
MG.reg({id:'terr',name:'圈地',cat:'动作',desc:'出去画一圈再回来，圈住的地就是你的，别被人剪断尾巴。',how:'摇杆走，离开自己的地会拖出一条线，回到自己的地就把圈起来的占下。别人踩到你的线，你就输了。你也可以踩别人的线。占到四成赢。',ctl:'stick',btns:['',''],make:function(h){
  var W=18,H=24,S=18,OX=18,OY=70,G=[],P={x:3,y:20,d:null,tr:[]},R=[],sc=0,msg='',msgT=0;
  for(var y=0;y<H;y++){G[y]=[];for(var x=0;x<W;x++)G[y][x]=0}
  function own(id,cx,cy,r){for(var y=cy-r;y<=cy+r;y++)for(var x=cx-r;x<=cx+r;x++)if(x>=0&&y>=0&&x<W&&y<H)G[y][x]=id}
  own(1,3,20,1);R.push({id:2,x:14,y:3,tr:[],dir:[0,1],t:0,c:'#c0504d'});own(2,14,3,1);R.push({id:3,x:3,y:3,tr:[],dir:[1,0],t:0,c:'#5aa9e6'});own(3,3,3,1);
  function claim(id,tr){var mark=[];for(var y=0;y<H;y++){mark[y]=[];for(var x=0;x<W;x++)mark[y][x]=0}tr.forEach(function(p){mark[p[1]][p[0]]=1});
    var q=[];for(var x=0;x<W;x++){q.push([x,0],[x,H-1])}for(var y=0;y<H;y++){q.push([0,y],[W-1,y])}var out={};while(q.length){var p=q.pop(),x=p[0],y=p[1];if(x<0||y<0||x>=W||y>=H||out[x+','+y]||mark[y][x]||G[y][x]===id)continue;out[x+','+y]=1;q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])}
    for(var y=0;y<H;y++)for(var x=0;x<W;x++)if(!out[x+','+y])G[y][x]=id;tr.length=0}
  function cut(victimTr,id){return false}
  function share(id){var n=0;G.forEach(function(r){r.forEach(function(v){if(v===id)n++})});return n/(W*H)}
  var pt=0;
  return{score:0,get hud(){return '你 '+Math.round(share(1)*100)+'%　目标 40%'},
  update:function(dt){msgT-=dt;pt+=dt;if(pt<.14)return;pt=0;var sx=h.stick.x,sy=h.stick.y;if(Math.abs(sx)>.3||Math.abs(sy)>.3){var d=Math.abs(sx)>Math.abs(sy)?[sx>0?1:-1,0]:[0,sy>0?1:-1];if(!(P.d&&d[0]===-P.d[0]&&d[1]===-P.d[1]&&P.tr.length))P.d=d}
    if(P.d){var nx=P.x+P.d[0],ny=P.y+P.d[1];if(nx<0||ny<0||nx>=W||ny>=H){P.d=null}else{
      if(P.tr.some(function(p){return p[0]===nx&&p[1]===ny}))return h.end(false,'踩到自己的线了');
      var hitR=R.filter(function(r){return r.tr.some(function(p){return p[0]===nx&&p[1]===ny})});hitR.forEach(function(r){r.tr=[];r.x=r.id===2?14:3;r.y=3;msg='剪断了对手的线';msgT=1;sc+=100});
      P.x=nx;P.y=ny;if(G[ny][nx]!==1){P.tr.push([nx,ny])}else if(P.tr.length){var n0=share(1);claim(1,P.tr);sc+=Math.round((share(1)-n0)*500);MG.sfx(700,.08)}}}
    R.forEach(function(r){r.t++;var nx=r.x+r.dir[0],ny=r.y+r.dir[1];if(Math.random()<.2||nx<0||ny<0||nx>=W||ny>=H||r.tr.some(function(p){return p[0]===nx&&p[1]===ny})){var ds=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(d){var a=r.x+d[0],b=r.y+d[1];return a>=0&&b>=0&&a<W&&b<H&&!r.tr.some(function(p){return p[0]===a&&p[1]===b})});if(r.tr.length>7){var hd=ds.filter(function(d){return G[r.y+d[1]][r.x+d[0]]===r.id});if(hd.length)ds=hd}r.dir=ds.length?ds[MG.ri(ds.length)]:r.dir}
      nx=r.x+r.dir[0];ny=r.y+r.dir[1];if(nx<0||ny<0||nx>=W||ny>=H)return;if(P.tr.some(function(p){return p[0]===nx&&p[1]===ny})){return}r.x=nx;r.y=ny;if(P.x===nx&&P.y===ny&&G[ny][nx]!==1&&r.tr.length){}
      if(G[ny][nx]!==r.id)r.tr.push([nx,ny]);else if(r.tr.length)claim(r.id,r.tr);if(r.tr.some(function(p){return p[0]===P.x&&p[1]===P.y})){P.tr=[];msg='被撞了';msgT=1}});
    if(R.some(function(r){return P.tr.some(function(p){return p[0]===r.x&&p[1]===r.y})}))return h.end(false,'线被对手踩断了');
    if(share(1)>=.4){this.score=sc+500;return h.end(true,'占到四成')}this.score=sc+Math.round(share(1)*500)},
  draw:function(c){c.fillStyle='#1c2a2a';c.fillRect(0,40,360,520);var CL=['#243838','#ffb34766','#c0504d66','#5aa9e666'];for(var y=0;y<H;y++)for(var x=0;x<W;x++){c.fillStyle=CL[G[y][x]];c.fillRect(OX+x*S,OY+y*S,S-1,S-1)}
    function trail(tr,col){c.fillStyle=col;tr.forEach(function(p){c.fillRect(OX+p[0]*S+4,OY+p[1]*S+4,S-8,S-8)})}trail(P.tr,'#ffb347');R.forEach(function(r){trail(r.tr,r.c);MG.circ(c,OX+r.x*S+S/2,OY+r.y*S+S/2,7,r.c)});MG.circ(c,OX+P.x*S+S/2,OY+P.y*S+S/2,8,'#ffb347');
    MG.tx(c,'红猫 '+Math.round(share(2)*100)+'%　蓝猫 '+Math.round(share(3)*100)+'%',180,545,12,'#cfd8f5');if(msgT>0)MG.tx(c,msg,180,300,20,'#ffc857')}}}});
// ---------- 放置小店 ----------
MG.reg({id:'idle',name:'放置小店',cat:'休闲',desc:'点一点赚钱，把钱投进店里，它自己就会一直赚。',how:'点中间的店赚钱。钱够了买下面的设备，设备会自动赚。投资猫有时来谈合作，选对了赚得更多。赚到一万算赢。',ctl:'',btns:['',''],make:function(h){
  var money=0,tot=0,per=1,DV=[{n:'小推车',c:15,r:.5,k:0},{n:'摊位',c:100,r:3,k:0},{n:'分店',c:600,r:15,k:0},{n:'工厂',c:3500,r:80,k:0}],mult=1,msg='',msgT=0,say='点一点。',sayT=2,deal=null,dt2=25,fx=[],T0=0;
  function cost(d){return Math.round(d.c*Math.pow(1.17,d.k))}
  function rate(){var s=0;DV.forEach(function(d){s+=d.r*d.k});return s*mult}
  return{score:0,get hud(){return '钱 '+Math.floor(money)+'　每秒 '+rate().toFixed(1)+'　目标 10000'},
  down:function(x,y){if(deal){if(y>300&&y<360){if(x<180){if(deal.ok){mult*=1.25;say='合作成功，更赚了。';}else{money=Math.max(0,money*.7);say='被坑了，丢了点钱。'}MG.sfx(deal.ok?900:100,.1)}else{say='好，那就算了。'}sayT=2;deal=null}return}
    if(y>430){var i=Math.floor((x-8)/88);if(i>=0&&i<4){var d=DV[i];if(money>=cost(d)){money-=cost(d);d.k++;MG.sfx(600,.05)}else{say='钱不够。';sayT=1}}return}
    if(y>140&&y<380){money+=per;tot+=per;fx.push({x:x,y:y,t:.6});MG.sfx(500,.02)}},
  update:function(dt){msgT-=dt;sayT-=dt;T0+=dt;var r=rate()*dt;money+=r;tot+=r;fx.forEach(function(f){f.t-=dt});fx=fx.filter(function(f){return f.t>0});dt2-=dt;if(dt2<=0&&!deal){dt2=MG.rnd(25,40);var ok=Math.random()<.6;deal={ok:ok}}
    per=1+Math.floor(tot/400);if(tot>=10000){this.score=Math.round(10000+Math.max(0,600-T0)*10);return h.end(true,'赚到一万，用了 '+Math.round(T0)+' 秒')}if(T0>=420)return h.end(false,'时间到，只赚了 '+Math.floor(tot));this.score=Math.floor(tot)},
  draw:function(c){c.fillStyle='#3a2f2a';c.fillRect(0,40,360,520);MG.box(c,100,170,160,160,'#e8715f',16);MG.box(c,90,150,180,30,'#ffd34d',8);MG.tx(c,'小店',180,260,28,'#fff');MG.tx(c,'点我 +'+per,180,300,14,'#ffe9b0');
    for(var i=0;i<4;i++){var d=DV[i],bx=8+i*88;MG.box(c,bx,440,84,100,money>=cost(d)?'#3a5a3a':'#2e2e3a',10);MG.tx(c,d.n,bx+42,462,13,'#fff');MG.tx(c,'有 '+d.k,bx+42,482,12,'#cfd8f5');MG.tx(c,'花 '+cost(d),bx+42,502,12,'#ffd34d');MG.tx(c,'赚 '+d.r,bx+42,522,11,'#9aa6cf')}
    fx.forEach(function(f){c.globalAlpha=f.t*1.5;MG.tx(c,'+'+per,f.x,f.y-(.6-f.t)*40,16,'#ffd34d');c.globalAlpha=1});
    MG.circ(c,320,100,12,'#8fd3a0');MG.tx(c,'投资猫',320,126,10,'#cfe');if(sayT>0)MG.box(c,170,76,140,22,'#fff',8),MG.tx(c,say,240,92,11,'#1b1b2b');
    if(deal){c.fillStyle='#000a';c.fillRect(0,40,360,520);MG.box(c,30,220,300,170,'#2a2e44',14);MG.tx(c,'投资猫来谈合作',180,255,17,'#ffc857');MG.tx(c,'它说：投一笔，以后赚得更多。',180,285,13,'#fff');MG.box(c,50,310,120,44,'#3a6a4a',10);MG.tx(c,'同意',110,338,15,'#fff');MG.box(c,190,310,120,44,'#6a3a3a',10);MG.tx(c,'不理它',250,338,15,'#fff')}}}}});
// ---------- 流水线 ----------
MG.reg({id:'fact',name:'流水线',cat:'休闲',desc:'原料经过四道工序变成成品，哪里堵了就派工人去。',how:'点某一道工序派一个工人过去，再点一次收回。工人越多那一道越快。看哪一格堆满了就是卡点。八十秒里做出五十五件成品。',ctl:'',btns:['',''],make:function(h){
  var ST=[{n:'进料',base:.9,q:0,w:1,t:0},{n:'切割',base:.6,q:0,w:1,t:0},{n:'组装',base:.45,q:0,w:1,t:0},{n:'包装',base:.7,q:0,w:1,t:0}],free=4,done=0,T0=80,GOAL=55,sc=0,say="先找卡点。",sayT=2,dots=[],msg='',msgT=0;
  function speed(i){return ST[i].base*(0.6+0.55*ST[i].w)}
  return{score:0,get hud(){return '成品 '+done+'/'+GOAL+'　工人 '+free+'　'+Math.max(0,Math.ceil(T0-h.t))+' 秒'},
  down:function(x,y){for(var i=0;i<4;i++){var bx=18+i*84;if(x>bx&&x<bx+78&&y>260&&y<420){if(y<340){if(free>0){free--;ST[i].w++;MG.sfx(500,.04)}else{say='没空闲工人了，先收回一个。';sayT=2}}else if(ST[i].w>1){free++;ST[i].w--;MG.sfx(300,.04)}}}},
  update:function(dt){sayT-=dt;ST[0].q=Math.min(30,ST[0].q+1.4*dt);for(var i=0;i<4;i++){var s=ST[i];if(s.q>=1){s.t+=dt*speed(i);if(s.t>=1){s.t=0;s.q--;if(i<3)ST[i+1].q=Math.min(30,ST[i+1].q+1);else{done++;sc+=20;MG.sfx(700,.03)}dots.push({i:i,t:.5})}}}dots.forEach(function(d){d.t-=dt});dots=dots.filter(function(d){return d.t>0});
    var mx=0,mi=0;ST.forEach(function(s,i){if(s.q>mx){mx=s.q;mi=i}});if(mx>14&&sayT<=0){say='卡在'+ST[mi].n+'了。';sayT=2}
    if(done>=GOAL){this.score=sc+Math.round((T0-h.t)*10);return h.end(true,'做完 '+GOAL+' 件，用了 '+Math.round(h.t)+' 秒')}if(h.t>=T0){this.score=sc;return h.end(false,'时间到，做了 '+done+' 件')}this.score=sc},
  draw:function(c){c.fillStyle='#2a2f3a';c.fillRect(0,40,360,520);c.fillStyle='#3a404e';c.fillRect(0,180,360,60);for(var i=0;i<4;i++){var bx=18+i*84,s=ST[i];MG.box(c,bx,260,78,160,'#3a4163',10);MG.tx(c,s.n,bx+39,284,14,'#fff');var qq=Math.min(1,s.q/14);MG.bar(c,bx+8,296,62,10,qq,qq>.8?'#e8715f':'#ffb347');MG.tx(c,'排队 '+Math.floor(s.q),bx+39,324,11,'#cfd8f5');MG.bar(c,bx+8,334,62,8,s.t,'#7fd38d');
      for(var k=0;k<s.w;k++)MG.circ(c,bx+14+k*12,364,5,'#ffb347');MG.tx(c,'点上半 +人',bx+39,388,10,'#9aa6cf');MG.tx(c,'点下半 -人',bx+39,404,10,'#9aa6cf');if(i<3)MG.tx(c,'>',bx+81,215,18,'#9aa6cf')}
    MG.tx(c,'原料 > 成品',180,220,13,'#cfd8f5');MG.circ(c,40,110,14,'#ffb347');MG.tx(c,'工头',40,140,11,'#cfd8f5');MG.box(c,66,86,200,26,'#fff',8);MG.tx(c,say,166,104,13,'#1b1b2b');MG.tx(c,'空闲工人 '+free,180,470,15,'#ffc857');MG.bar(c,40,490,280,10,done/GOAL,'#7fd38d')}}}});
// ---------- 谁是内鬼 ----------
MG.reg({id:'among',name:'谁是内鬼',cat:'益智',desc:'五个同伴里有一个内鬼，听他们的说法，找出自相矛盾的人。',how:'点下一轮听大家说话。每个人会说自己在哪个房间，还有看到谁在哪。好人说的都是真的，内鬼会撒谎。找出说法对不上的那个人，点他投票。投错就输。',ctl:'',btns:['',''],make:function(h){
  var NM=['小橘','小灰','小白','小黑','小花'],COLS=['#ffb347','#9aa3b8','#fff','#555','#ff9bb8'],RM=['厨房','仓库','机房','走廊','天台'],cul=MG.ri(5),rounds=[],shown=0,say='先听一轮。',picked=-1,over=0;
  for(var r=0;r<3;r++){var loc=[];for(var i=0;i<5;i++)loc.push(MG.ri(5));var st=[];for(var i=0;i<5;i++){var self=loc[i],selfSay=self;if(i===cul&&Math.random()<.7){do{selfSay=MG.ri(5)}while(selfSay===self)}var j;do{j=MG.ri(5)}while(j===i);var seen=loc[j];if(i===cul&&Math.random()<.7){do{seen=MG.ri(5)}while(seen===loc[j])}st.push({a:selfSay,b:j,c:seen})}rounds.push({loc:loc,st:st})}
  function conflicts(){var cf=[];for(var r=0;r<shown;r++){var R=rounds[r];for(var i=0;i<5;i++){var s=R.st[i];if(R.st[s.b].a!==s.c)cf.push([r,i,s.b])}}return cf}
  var cfShow=[];
  return{score:0,get hud(){return '第 '+Math.max(1,shown)+'/3 轮'},
  down:function(x,y){if(over)return;if(y>490&&y<540&&x<170&&shown<3){shown++;MG.sfx(400,.05);say=shown===3?'说完了，投票吧。':'听完这一轮了。';return}
    for(var i=0;i<5;i++){var bx=10+i*68;if(x>bx&&x<bx+64&&y>430&&y<485&&shown>0){picked=i;over=1;if(i===cul){this.sc=1000-shown*150;MG.sfx(900,.15)}else MG.sfx(100,.2);return}}},
  update:function(dt){if(over===1){over=2;this.t=1.2}if(over===2){this.t-=dt;if(this.t<=0){over=3;if(picked===cul){this.score=this.sc;return h.end(true,NM[cul]+' 就是内鬼，听了 '+shown+' 轮')}return h.end(false,'投错了，内鬼是 '+NM[cul])}}},
  draw:function(c){c.fillStyle='#1f2335';c.fillRect(0,40,360,520);for(var i=0;i<5;i++){var bx=10+i*68;MG.circ(c,bx+32,456,20,COLS[i]);MG.tx(c,NM[i],bx+32,490,12,over&&i===cul?'#e8715f':'#fff');if(picked===i){c.strokeStyle='#ffc857';c.lineWidth=3;c.beginPath();c.arc(bx+32,456,25,0,6.3);c.stroke()}}
    c.fillStyle='#cfd8f5';c.font='600 12px system-ui';c.textAlign='left';var y=70;for(var r=0;r<shown;r++){MG.tx(c,'第 '+(r+1)+' 轮',12,y,13,'#ffc857','left');y+=16;for(var i=0;i<5;i++){var s=rounds[r].st[i];c.fillStyle='#cfd8f5';c.font='600 11px system-ui';c.textAlign='left';c.fillText(NM[i]+'：我在'+RM[s.a]+'。看到 '+NM[s.b]+' 在'+RM[s.c]+'。',12,y);y+=13}y+=6}
    if(!shown)MG.tx(c,'点下一轮，听大家怎么说',180,250,15,'#9aa6cf');MG.box(c,10,495,150,40,shown<3?'#3a6a4a':'#3a4163',10);MG.tx(c,shown<3?'听下一轮':'都听完了',85,521,14,'#fff');MG.tx(c,say,250,521,12,'#9aa6cf');if(shown)MG.tx(c,'点下面的人投票',180,424,12,'#9aa6cf')}}}});
// ---------- 躲猫猫 ----------
MG.reg({id:'hide',name:'躲猫猫',cat:'动作',desc:'你扮成箱子躲起来，抓猫的在满屋找。',how:'摇杆走，按变身键原地变成箱子，变了以后不能动。抓猫的看到你在动会追，只检查箱子。动一下就暴露。撑六十秒。',ctl:'stick+ab',btns:['变箱子','变箱子'],make:function(h){
  var P={x:60,y:500,box:false},BX=[],S={x:300,y:100,tx:300,ty:100,ch:0,ins:0,i:0,w:0},t0=60,alert=0,msg='',msgT=0,says='',sayT=0;
  for(var i=0;i<9;i++)BX.push({x:40+(i%3)*110+MG.rnd(-20,20),y:140+Math.floor(i/3)*120+MG.rnd(-10,10),ck:0});
  var ord=[];function pick(){var u=BX.filter(function(b){return !b.ck}).sort(function(a,b){return Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y)});if(!u.length){BX.forEach(function(b){b.ck=0});u=BX.slice()}var c=u[Math.min(u.length-1,MG.ri(3))];S.target=c;S.tx=c.x;S.ty=c.y+22}
  pick();
  return{score:0,get hud(){return '还剩 '+Math.max(0,Math.ceil(t0-h.t))+' 秒'+(P.box?'　扮箱子中':'')},
  press:function(k){P.box=!P.box;MG.sfx(P.box?600:300,.05)},
  update:function(dt){msgT-=dt;sayT-=dt;if(!P.box){var nx=P.x+h.stick.x*95*dt,ny=P.y+h.stick.y*95*dt;P.x=MG.cl(nx,12,348);P.y=MG.cl(ny,60,545)}
    var moving=!P.box&&Math.hypot(h.stick.x,h.stick.y)>.2,d=Math.hypot(P.x-S.x,P.y-S.y);
    if((moving&&d<160)||(!P.box&&d<70)){S.ch=2.5;if(sayT<=0){says='看到你了。';sayT=1.2}}
    if(S.ch>0){S.ch-=dt;var dd=Math.hypot(P.x-S.x,P.y-S.y)||1;S.x+=(P.x-S.x)/dd*102*dt;S.y+=(P.y-S.y)/dd*102*dt;if(dd<16)return h.end(false,'被抓住了，撑了 '+Math.round(h.t)+' 秒')}
    else{if(S.ins>0){S.ins-=dt;if(S.ins<=0){S.target.ck=1;pick()}}else{var dx=S.tx-S.x,dy=S.ty-S.y,dd=Math.hypot(dx,dy);if(dd<6){S.ins=1.2;say='';if(P.box&&Math.hypot(P.x-S.target.x,P.y-S.target.y)<26)return h.end(false,'被抓住了，撑了 '+Math.round(h.t)+' 秒')}else{S.x+=dx/dd*55*dt;S.y+=dy/dd*55*dt}}}
    if(h.t>=t0){this.score=Math.round(1000);return h.end(true,'撑过六十秒')}this.score=Math.round(h.t*15)},
  draw:function(c){c.fillStyle='#4a3a2a';c.fillRect(0,40,360,520);c.fillStyle='#55442f';for(var i=0;i<9;i++)c.fillRect(0,60+i*56,360,2);
    BX.forEach(function(b){MG.box(c,b.x-18,b.y-18,36,36,b.ck?'#a08060':'#b5855a',4);c.strokeStyle='#7a5a30';c.lineWidth=2;c.strokeRect(b.x-12,b.y-12,24,24)});
    if(P.box){MG.box(c,P.x-18,P.y-18,36,36,'#b5855a',4);c.strokeStyle='#7a5a30';c.lineWidth=2;c.strokeRect(P.x-12,P.y-12,24,24)}else{MG.circ(c,P.x,P.y,10,'#ffb347')}
    c.fillStyle=S.ch>0?'rgba(232,113,95,.2)':'rgba(255,226,122,.15)';c.beginPath();c.arc(S.x,S.y,S.ch>0?160:70,0,6.3);c.fill();MG.circ(c,S.x,S.y,12,S.ch>0?'#e8715f':'#8a96b8');MG.tx(c,'抓猫的',S.x,S.y-18,11,'#fff');if(sayT>0)MG.tx(c,says,S.x,S.y-32,13,'#ffc857')}}}});
// ---------- 双人拼谜 ----------
MG.reg({id:'split',name:'双人拼谜',cat:'益智',desc:'密码锁的线索一半在你这，一半在同伴那，要靠说话拼起来。',how:'你只看到第一和第三位的图案，第二和第四位同伴知道。点问他，他会告诉你。他也会问你，要答对。凑齐四位后点图案填进去，再点开锁。三关，错三次就输。',ctl:'',btns:['',''],make:function(h){
  var SY=['红圆','蓝方','绿三角','黄星','紫心','橙菱'],COL=['#e8715f','#5aa9e6','#7fd38d','#ffd34d','#c58cf0','#ffa43c'],lv=0,code,known,asked,pa,ask,slot,errs=0,chat=[],sc=0,msg='',msgT=0,pq=null;
  function load(){code=[];for(var i=0;i<4;i++)code.push(MG.ri(6));known=[null,null,null,null];asked=[0,0,0,0];slot=[-1,-1,-1,-1];errs=0;chat=['同伴：我们对一对线索。'];pq=null;msg='第 '+(lv+1)+' 关';msgT=1.2;setTimeout(function(){},0)}
  load();
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 关　错 '+errs+'/3'},
  down:function(x,y){if(pq!==null){for(var i=0;i<6;i++){var bx=10+i*58;if(x>bx&&x<bx+54&&y>300&&y<350){if(i===code[pq]){chat.push('你：第 '+(pq+1)+' 位是 '+SY[i]+'。');chat.push('同伴：好，收到。');pq=null;MG.sfx(700,.05)}else{chat.push('你：第 '+(pq+1)+' 位是 '+SY[i]+'。');chat.push('同伴：不对吧，你再看看。');MG.sfx(100,.05)}}}return}
    for(var i=0;i<4;i++){var bx=18+i*84;if(y>200&&y<250&&x>bx&&x<bx+78){if(i%2===1){if(!known[i]){known[i]=1;chat.push('你：第 '+(i+1)+' 位是什么。');chat.push('同伴：是 '+SY[code[i]]+'。');MG.sfx(500,.05)}}return}}
    for(var i=0;i<4;i++){var bx=18+i*84;if(y>380&&y<430&&x>bx&&x<bx+78){slot[i]=(slot[i]+1)%6;MG.sfx(300,.02);return}}
    if(y>450&&y<500&&x>200){if(slot.every(function(v,i){return v===code[i]})){sc+=300-errs*60;lv++;MG.sfx(900,.15);if(lv>=3){this.fin=1;return}load()}else{errs++;chat.push('锁没开。');MG.sfx(100,.15)}return}
    if(y>450&&y<500&&x<190&&Math.random()<2){var u=[0,2].filter(function(i){return !asked[i]});if(u.length&&pq===null){var i=u[0];asked[i]=1;pq=i;chat.push('同伴：你那边第 '+(i+1)+' 位是什么？')}}},
  update:function(dt){msgT-=dt;if(this.fin){this.score=sc+500;return h.end(true,'三个锁都开了')}if(errs>=3)return h.end(false,'错了三次，锁死了');this.score=sc},
  draw:function(c){c.fillStyle='#232a3a';c.fillRect(0,40,360,520);MG.tx(c,'你看到的',100,76,12,'#9aa6cf');MG.tx(c,'同伴知道的',260,76,12,'#9aa6cf');
    for(var i=0;i<4;i++){var bx=18+i*84,mine=i%2===0;MG.box(c,bx,100,78,90,mine?'#2a3e5a':'#3a2f4a',10);MG.tx(c,'第 '+(i+1)+' 位',bx+39,122,12,'#cfd8f5');if(mine){MG.circ(c,bx+39,152,16,COL[code[i]]);MG.tx(c,SY[code[i]],bx+39,182,12,'#fff')}else{MG.tx(c,known[i]?SY[code[i]]:'？',bx+39,160,known[i]?13:22,known[i]?COL[code[i]]:'#9aa6cf')}}
    for(var i=0;i<4;i++){var bx=18+i*84;if(i%2===1){MG.box(c,bx,205,78,40,known[i]?'#2a3040':'#3a6a4a',8);MG.tx(c,known[i]?'已知':'问同伴',bx+39,231,13,'#fff')}}
    MG.tx(c,'填密码，点格子换图案',180,370,12,'#9aa6cf');for(var i=0;i<4;i++){var bx=18+i*84;MG.box(c,bx,385,78,44,'#1c2038',10);if(slot[i]>=0)MG.tx(c,SY[slot[i]],bx+39,413,13,COL[slot[i]])}
    MG.box(c,14,455,170,40,'#3a4163',10);MG.tx(c,'问同伴也看看他问我',99,480,12,'#fff');MG.box(c,204,455,140,40,'#ffb347',10);MG.tx(c,'开锁',274,481,15,'#1b1b2b');
    c.fillStyle='#cfd8f5';c.font='600 12px system-ui';c.textAlign='left';chat.slice(-3).forEach(function(l,i){c.fillText(l,14,268+i*16)});
    if(pq!==null){c.fillStyle='#000a';c.fillRect(0,260,360,120);MG.tx(c,'同伴问：第 '+(pq+1)+' 位是什么？',180,290,15,'#ffc857');for(var i=0;i<6;i++){var bx=10+i*58;MG.box(c,bx,300,54,50,COL[i],8);MG.tx(c,SY[i],bx+27,330,11,'#1b1b2b')}}
    if(msgT>0)MG.tx(c,msg,180,100,22,'#ffc857')}}}});
// ---------- 派对淘汰 ----------
MG.reg({id:'party',name:'派对淘汰',cat:'动作',desc:'八个人玩三个小关，每关淘汰几个，规则每关都不一样。',how:'第一关红绿灯，绿灯跑红灯停。第二关抢圈，哨子响了站进圈里。第三关掉格子，踩着不掉的格子。摇杆控制，其他七个是对手。',ctl:'stick',btns:['',''],make:function(h){
  var N=8,P=[],rd=0,ph='intro',pt=0,light=1,lt=0,msg='',msgT=0,sc=0,zones=[],tiles=[],names=['你','小灰','小白','小黑','小花','小黄','小蓝','小紫'],COL=['#ffb347','#9aa3b8','#fff','#555','#ff9bb8','#ffd34d','#5aa9e6','#c58cf0'];
  function reset(){P=P.filter(function(p){return p.alive});if(!P.length){for(var i=0;i<N;i++)P.push({id:i,x:40+i*40,y:520,alive:true,fin:0,vx:0,vy:0,sp:MG.rnd(.7,1.05),out:0})}P.forEach(function(p){p.fin=0})}
  reset();
  function start(r){rd=r;ph='play';pt=0;msg=['第一关 红绿灯','第二关 抢圈','第三关 掉格子'][r];msgT=1.5;light=1;lt=MG.rnd(1.2,2.4);zones=[];tiles=[];
    if(r===0)P.forEach(function(p,i){p.x=40+i*40;p.y=520});
    if(r===1){P.forEach(function(p,i){p.x=180+Math.cos(i/P.length*6.283)*120;p.y=300+Math.sin(i/P.length*6.283)*120});pt=0;zones=[]}
    if(r===2){P.forEach(function(p,i){p.x=60+(i%4)*80;p.y=200+Math.floor(i/4)*80});for(var y=0;y<6;y++)for(var x=0;x<6;x++)tiles.push({x:40+x*52,y:130+y*52,s:0,fall:1+MG.rnd(0,18)})}}
  function me(){return P[0]}
  function elim(p){p.alive=false;if(p.id===0)MG.sfx(100,.2)}
  return{score:0,get hud(){var a=P.filter(function(p){return p.alive}).length;return ['红绿灯','抢圈','掉格子'][rd]+'　剩 '+a+' 人'},
  update:function(dt){msgT-=dt;if(ph==='intro'){pt+=dt;if(pt>1){start(0)}return}if(ph==='between'){pt-=dt;if(pt<=0){if(rd>=2){this.score=sc+P.filter(function(p){return p.alive}).length*100;return h.end(me().alive,me().alive?'撑到了最后':'被淘汰')}start(rd+1)}return}
    pt+=dt;var m=me();
    if(rd===0){lt-=dt;if(lt<=0){light=-light;lt=light>0?MG.rnd(1.5,3):MG.rnd(1,2)}
      P.forEach(function(p,i){if(!p.alive||p.fin)return;if(i===0){var mvx=h.stick.x,mvy=h.stick.y,mv=Math.hypot(mvx,mvy);if(light<0&&mv>.25&&pt>.3){p.out+=dt;if(p.out>.2)elim(p)}else{p.x+=mvx*110*dt;p.y+=mvy*110*dt;p.out=0}}
        else{if(light>0){p.y-=88*p.sp*dt}else if(p.y>0&&Math.random()<dt*.04&&pt>1)elim(p)}p.x=MG.cl(p.x,10,350);p.y=MG.cl(p.y,50,550);if(p.y<=90){p.fin=1;sc+=20}});
      var n=P.filter(function(p){return p.alive}).length;if(pt>45||P.filter(function(p){return p.alive&&p.fin}).length>=5){P.forEach(function(p){if(p.alive&&!p.fin)elim(p)});ph='between';pt=1.5;msg='过关';msgT=1.2}}
    else if(rd===1){var cnt=P.filter(function(p){return p.alive}).length;if(!zones.length&&pt>1.5){var k=Math.max(1,cnt-2);for(var i=0;i<k;i++){var a=i/k*6.283+.3;zones.push({x:180+Math.cos(a)*100,y:300+Math.sin(a)*100,r:34,n:0})}this.wh=2.8;MG.sfx(900,.2);msg='站进圈里';msgT=1}
      P.forEach(function(p,i){if(!p.alive)return;if(i===0){p.x+=h.stick.x*130*dt;p.y+=h.stick.y*130*dt}else if(zones.length){var z=zones.reduce(function(b,z){return Math.hypot(z.x-p.x,z.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?z:b},zones[0]);var d=Math.hypot(z.x-p.x,z.y-p.y)||1;p.x+=(z.x-p.x)/d*95*p.sp*dt;p.y+=(z.y-p.y)/d*95*p.sp*dt}else{p.x+=Math.cos(pt*2+i)*30*dt;p.y+=Math.sin(pt*2+i)*30*dt}});
      if(zones.length){this.wh-=dt;if(this.wh<=0){zones.forEach(function(z){z.n=0});var ins=[];P.forEach(function(p){if(!p.alive)return;var best=null;zones.forEach(function(z){if(Math.hypot(z.x-p.x,z.y-p.y)<z.r&&z.n<1&&!best){best=z}});if(best){best.n++}else elim(p)});zones=[];ph='between';pt=1.4;msg='这关结束';msgT=1.2}}}
    else{tiles.forEach(function(t){if(pt>t.fall&&t.s<1)t.s+=dt*1.2});
      P.forEach(function(p,i){if(!p.alive)return;if(i===0){p.x+=h.stick.x*110*dt;p.y+=h.stick.y*110*dt}else{var best=null,bd=1e9;tiles.forEach(function(t){if(t.s<=0&&pt<t.fall-2){var d=Math.hypot(t.x-p.x,t.y-p.y);if(d<bd){bd=d;best=t}}});var safe=tiles.filter(function(t){return pt<t.fall+2});var s=safe.sort(function(a,b){return Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)}).filter(function(t){return t.fall>pt+1})[0];if(s){var d=Math.hypot(s.x-p.x,s.y-p.y)||1;p.x+=(s.x-p.x)/d*70*p.sp*dt;p.y+=(s.y-p.y)/d*70*p.sp*dt}}
        p.x=MG.cl(p.x,15,345);p.y=MG.cl(p.y,100,490);var onT=tiles.some(function(t){return t.s<1&&Math.abs(p.x-t.x)<26&&Math.abs(p.y-t.y)<26});if(!onT&&pt>2)elim(p)});
      if(pt>22||P.filter(function(p){return p.alive}).length<=2){P.filter(function(p){return p.alive}).forEach(function(p){});ph='between';pt=1.4;msg='终点';msgT=1.2}}
    if(!P[0].alive){this.score=sc;return h.end(false,'第 '+(rd+1)+' 关被淘汰')}
    this.score=sc},
  draw:function(c){c.fillStyle='#2a2540';c.fillRect(0,40,360,520);
    if(rd===0){c.fillStyle=light>0?'#7fd38d':'#e8715f';c.fillRect(0,80,360,10);MG.circ(c,180,64,12,light>0?'#7fd38d':'#e8715f');MG.tx(c,light>0?'绿灯':'红灯',180,100,0,'#fff')}
    zones.forEach(function(z){c.strokeStyle='#ffd34d';c.lineWidth=4;c.beginPath();c.arc(z.x,z.y,z.r,0,6.3);c.stroke()});
    tiles.forEach(function(t){if(t.s<1){c.globalAlpha=1-t.s;MG.box(c,t.x-24,t.y-24,48,48,pt>t.fall-2&&Math.floor(pt*6)%2?'#e8715f':'#6a76a8',6);c.globalAlpha=1}});
    P.forEach(function(p,i){if(!p.alive)return;MG.circ(c,p.x,p.y,10,COL[i]);MG.tx(c,i?names[i]:'你',p.x,p.y-14,10,i?'#cfd8f5':'#ffc857')});if(msgT>0)MG.tx(c,msg,180,280,26,'#ffc857')}}}});
// ---------- 你画我猜 ----------
MG.reg({id:'tele',name:'你画我猜',cat:'休闲',desc:'你按题目画，同伴来猜。再换同伴画，你来猜。',how:'先看题目，用手指画出来，同伴猜你画的是什么。画得像他才猜得对。然后换他画，你从四个里选。一共三轮。',ctl:'',btns:['',''],make:function(h){
  var TOP=['圆','方块','三角','直线','波浪线'],rd=0,ph='draw',pr,stroke=[],drawing=false,guess='',gt=0,sc=0,fake,opts=[],msg='',msgT=0,right=0,say='';
  function pickPrompt(){pr=MG.ri(5)}pickPrompt();
  function rdp(pts,e){if(pts.length<3)return pts;var a=pts[0],b=pts[pts.length-1],md=0,mi=0;var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;for(var i=1;i<pts.length-1;i++){var d=Math.abs(dy*pts[i][0]-dx*pts[i][1]+b[0]*a[1]-b[1]*a[0])/l;if(d>md){md=d;mi=i}}if(md>e){var L=rdp(pts.slice(0,mi+1),e),R=rdp(pts.slice(mi),e);return L.slice(0,-1).concat(R)}return[a,b]}
  function classify(pts){if(pts.length<8)return -1;var xs=pts.map(function(p){return p[0]}),ys=pts.map(function(p){return p[1]});var w=Math.max.apply(null,xs)-Math.min.apply(null,xs),hh=Math.max.apply(null,ys)-Math.min.apply(null,ys),dg=Math.hypot(w,hh);if(dg<60)return -1;var closed=Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<dg*.3;var s=rdp(pts,dg*.1);var n=s.length-(closed?1:0);
    if(!closed){var len=0;for(var i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])>len*.8)return 3;var sc2=0,pd=0;for(var i=1;i<s.length;i++){var d=Math.atan2(s[i][1]-s[i-1][1],s[i][0]-s[i-1][0]);if(i>1&&Math.abs(Math.atan2(Math.sin(d-pd),Math.cos(d-pd)))>1.2)sc2++;pd=d}return sc2>=2?4:3}
    if(n<=3)return 2;if(n===4||n===5){var ar=0;return 1}return 0}
  function startFake(){fake=MG.ri(5);opts=[fake];while(opts.length<4){var o=MG.ri(5);if(opts.indexOf(o)<0)opts.push(o)}opts.sort(function(){return Math.random()-.5});ph='fake'}
  function shape(c,k,x,y,s,col){c.strokeStyle=col;c.lineWidth=4;c.lineCap='round';c.lineJoin='round';c.beginPath();if(k===0){c.arc(x,y,s,0,6.3)}else if(k===1){c.rect(x-s,y-s*.8,s*2,s*1.6)}else if(k===2){c.moveTo(x,y-s);c.lineTo(x+s,y+s*.8);c.lineTo(x-s,y+s*.8);c.closePath()}else if(k===3){c.moveTo(x-s,y+s*.6);c.lineTo(x+s,y-s*.6)}else{c.moveTo(x-s,y);for(var i=0;i<=20;i++)c.lineTo(x-s+i*s/10,y+Math.sin(i*.9+x)*s*.4)}c.stroke()}
  return{score:0,get hud(){return '第 '+(rd+1)+'/3 轮　猜中 '+right},
  down:function(x,y){if(ph==='draw'){if(y>110&&y<430){drawing=true;stroke=[[x,y]]}else if(y>470&&y<520&&x>200&&stroke.length>8){drawing=false;var k=classify(stroke);var ok=k===pr||(k>=0&&Math.random()<.12);guess=k<0?'看不出来':ok?TOP[pr]:TOP[k===-1?0:k];if(k>=0&&!ok)guess=TOP[k];ph='guessing';gt=1.2;this.ok=ok;this.guess=guess}else if(y>470&&y<520&&x<190){stroke=[]}return}
    if(ph==='fake'){for(var i=0;i<4;i++){var bx=14+i*85;if(x>bx&&x<bx+80&&y>400&&y<450){var ok=opts[i]===fake;if(ok){right++;sc+=200;MG.sfx(900,.1)}else MG.sfx(100,.1);ph='res2';gt=1.3;this.ok2=ok}}}},
  move:function(x,y){if(drawing&&y>110&&y<430){stroke.push([x,y])}},up:function(){drawing=false},
  update:function(dt){msgT-=dt;if(ph==='guessing'){gt-=dt;if(gt<=0){if(this.ok){right++;sc+=200;MG.sfx(900,.1)}else MG.sfx(100,.1);startFake()}}if(ph==='res2'){gt-=dt;if(gt<=0){rd++;if(rd>=3){this.score=sc;return h.end(right>=4,'猜中 '+right+' 个，一共六个')}pickPrompt();stroke=[];ph='draw'}}this.score=sc},
  draw:function(c){c.fillStyle='#e9eef8';c.fillRect(0,40,360,520);
    if(ph==='draw'||ph==='guessing'){MG.tx(c,'请画：'+TOP[pr],180,80,22,'#3a3350');c.fillStyle='#fff';c.fillRect(20,110,320,320);c.strokeStyle='#c8d0e0';c.strokeRect(20,110,320,320);c.strokeStyle='#3a3350';c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.beginPath();stroke.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.stroke();
      MG.box(c,10,475,170,40,'#9aa3b8',10);MG.tx(c,'重画',95,501,15,'#fff');MG.box(c,200,475,150,40,'#ffb347',10);MG.tx(c,'给同伴看',275,501,15,'#1b1b2b')}
    if(ph==='guessing'){MG.circ(c,60,540,12,'#c58cf0');MG.box(c,80,520,200,28,'#fff',8);MG.tx(c,'同伴：我猜是 '+this.guess,180,539,14,this.ok?'#2a8a4a':'#c0504d')}
    if(ph==='fake'||ph==='res2'){MG.tx(c,'同伴画了一个，是什么？',180,80,19,'#3a3350');c.fillStyle='#fff';c.fillRect(20,110,320,260);shape(c,fake,180,240,80,'#3a3350');MG.circ(c,50,400-0,0,'#fff');
      for(var i=0;i<4;i++){var bx=14+i*85;MG.box(c,bx,405,80,46,ph==='res2'?(opts[i]===fake?'#7fd38d':'#9aa3b8'):'#3a4163',10);MG.tx(c,TOP[opts[i]],bx+40,434,14,'#fff')}if(ph==='res2')MG.tx(c,this.ok2?'猜对了':'猜错了',180,490,20,this.ok2?'#2a8a4a':'#c0504d')}}}}});
// ---------- 分支故事 ----------
MG.reg({id:'story',name:'打烊之后',cat:'休闲',desc:'猫咖打烊的晚上，来了两位朋友，你的选择决定今晚怎么收场。',how:'点选项往下走。你对小灰和小白说的话会改变他们对你的好感，结局由好感和最后一个选择决定。',ctl:'',btns:['',''],make:function(h){
  var SC={s0:{t:'打烊的晚上，小灰来敲门，说在外面淋了雨。',o:[['让他进来，倒杯热奶',{g:2},'s1'],['说已经打烊了',{g:-2},'s1']]},
  s1:{t:'小白也来了，抱着一个旧盒子，说想借你的柜台放一晚。',o:[['答应，还帮她擦盒子',{w:2},'s2'],['先问盒子里是什么',{w:0},'s2'],['不借',{w:-2},'s2']]},
  s2:{t:'盒子突然响了一声。小灰说别开，小白说让她开。',o:[['听小灰的，不开',{g:1,w:-1},'s3'],['听小白的，打开',{g:-1,w:1},'s3'],['自己先看一眼',{g:0,w:0},'s3']]},
  s3:{t:'盒子里是一只很小的奶猫，在发抖。',o:[['抱起来，用毛巾裹住',{g:1,w:1},'s4'],['交给小灰照顾',{g:2,w:-1},'s4'],['交给小白照顾',{g:-1,w:2},'s4']]},
  s4:{t:'奶猫吃了点东西，睡着了。小灰和小白看着你，等你拿主意。',o:[['明天一起去找它的主人',{k:1},'e'],['先留它住一阵',{k:2},'e'],['让他们自己决定',{k:0},'e']]}};
  var cur='s0',g=0,w=0,k=0,ph='play',endT=null,say='';
  function ending(){var tot=g+w;if(k===1&&tot>=4)return['好结局','天亮后三个人一起找到了主人，主人哭着道谢，咖啡店从此多了两个常客。',1000];if(k===2&&g>=2&&w>=2)return['温暖结局','奶猫留在了店里，小灰和小白轮流来看它，打烊后总有人。',900];if(tot>=2)return['平淡结局','奶猫被送去了收容所，你们互相道了晚安。',500];return['冷清结局','小灰和小白各自走了，你一个人收拾着柜台，奶猫在角落里睡着。',200]}
  return{score:0,get hud(){return '小灰 '+g+'　小白 '+w},
  down:function(x,y){if(ph==='end'){h.end(this.res[2]>=500,this.res[0]);return}var s=SC[cur];for(var i=0;i<s.o.length;i++){var by=330+i*62;if(y>by&&y<by+54){var e=s.o[i][1];g+=e.g||0;w+=e.w||0;if(e.k!==undefined)k=e.k;MG.sfx(500,.05);if(s.o[i][2]==='e'){ph='end';this.res=ending();this.score=this.res[2];this.endAt=h.t}else cur=s.o[i][2];return}}},
  update:function(dt){this.score=this.score||0},
  draw:function(c){c.fillStyle='#2a2238';c.fillRect(0,40,360,520);
    MG.box(c,0,40,360,200,'#3a2f4a',0);MG.box(c,30,170,300,16,'#6a4a3a',4);MG.circ(c,110,130,26,'#9aa3b8');MG.circ(c,250,130,26,'#fff');MG.tx(c,'小灰',110,190,0,'#fff');MG.tx(c,'小灰',110,98,12,'#cfd8f5');MG.tx(c,'小白',250,98,12,'#cfd8f5');MG.circ(c,180,150,20,'#ffb347');MG.tx(c,'你',180,120,12,'#ffc857');
    if(ph==='end'){var r=this.res;MG.tx(c,r[0],180,290,24,'#ffc857');c.fillStyle='#e8ecfb';c.font='600 14px system-ui';c.textAlign='center';wrap(c,r[1],180,330,300,22);MG.tx(c,'点一下结束',180,500,14,'#9aa6cf');return}
    var s=SC[cur];c.fillStyle='#e8ecfb';c.font='600 15px system-ui';c.textAlign='center';wrap(c,s.t,180,270,310,22);for(var i=0;i<s.o.length;i++){MG.box(c,24,330+i*62,312,54,'#3a4163',12);MG.tx(c,s.o[i][0],180,363+i*62,14,'#fff')}
    function wrap(c,t,x,y,w,lh){var line='',yy=y;for(var i=0;i<t.length;i++){var ch=t[i];if(c.measureText(line+ch).width>w){c.fillText(line,x,yy);line=ch;yy+=lh}else line+=ch}c.fillText(line,x,yy)}}}}});
// ---------- 证人对质 ----------
MG.reg({id:'case',name:'证人对质',cat:'益智',desc:'鱼干被偷了，三个证人的话里有一个在撒谎，找出贼。',how:'看三个证人说贼长什么样。有一个人说的话和另外两个都对不上，他在撒谎。去掉他的话，剩下的线索就能认出贼。点嫌疑人指认。',ctl:'',btns:['',''],make:function(h){
  var FUR=['灰','白','黑','橘'],FC={灰:'#9aa3b8',白:'#fff',黑:'#555',橘:'#ffb347'},COL=['红项圈','蓝项圈','没有项圈'],TL=['长尾巴','短尾巴'],truth,S=[],W=[],picked=-1,fin=0,say='先听证人怎么说。',lv=0,sc=0,msg='',msgT=0;
  function gen(){var tries=0;do{tries++;truth=[MG.ri(4),MG.ri(3),MG.ri(2)];S=[];var seen={};S.push(truth.slice());seen[truth.join()]=1;while(S.length<6){var s=[MG.ri(4),MG.ri(3),MG.ri(2)];if(seen[s.join()])continue;if(s[0]===truth[0]&&s[1]===truth[1]||s[1]===truth[1]&&s[2]===truth[2]||s[0]===truth[0]&&s[2]===truth[2]){if(MG.ri(3))continue}seen[s.join()]=1;S.push(s)}
    var f=[MG.ri(4),MG.ri(3),MG.ri(2)];do{f[0]=MG.ri(4)}while(f[0]===truth[0]);do{f[2]=MG.ri(2)}while(f[2]===truth[2]);W=[{n:'店员',c:[truth[0],truth[1],null]},{n:'路人',c:[null,truth[1],truth[2]]},{n:'邻居',c:[f[0],null,f[2]]}];var order=[0,1,2].sort(function(){return Math.random()-.5});W=order.map(function(i){return W[i]})}while(false);
    S=S.map(function(s,i){return{v:s,t:i===0}}).sort(function(){return Math.random()-.5});picked=-1;fin=0;msg='第 '+(lv+1)+' 案';msgT=1.2}
  gen();
  function txt(w){var a=[];if(w.c[0]!==null)a.push('毛是'+FUR[w.c[0]]+'色');if(w.c[1]!==null)a.push(COL[w.c[1]]);if(w.c[2]!==null)a.push(TL[w.c[2]]);return a.join('，')}
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 案'},
  down:function(x,y){if(fin)return;for(var i=0;i<6;i++){var bx=10+(i%3)*118,by=330+Math.floor(i/3)*110;if(x>bx&&x<bx+112&&y>by&&y<by+104){picked=i;fin=1;this.ok=S[i].t;if(this.ok){sc+=300;MG.sfx(900,.1)}else MG.sfx(100,.2);this.t=1.3}}},
  update:function(dt){msgT-=dt;if(fin){this.t-=dt;if(this.t<=0){if(!this.ok)return h.end(false,'抓错了，贼不是他');lv++;if(lv>=3){this.score=sc;return h.end(true,'三个案子都破了')}gen()}}this.score=sc},
  draw:function(c){c.fillStyle='#262a3a';c.fillRect(0,40,360,520);W.forEach(function(w,i){var by=60+i*80;MG.box(c,10,by,340,72,'#33384f',10);MG.circ(c,40,by+36,16,['#c58cf0','#8fd3a0','#5aa9e6'][i]);MG.tx(c,w.n,40,by+66,10,'#cfd8f5');c.fillStyle='#e8ecfb';c.font='600 13px system-ui';c.textAlign='left';c.fillText('贼：'+txt(w),70,by+40)});
    MG.tx(c,'点贼是谁',180,318,13,'#9aa6cf');S.forEach(function(s,i){var bx=10+(i%3)*118,by=330+Math.floor(i/3)*110;MG.box(c,bx,by,112,104,picked===i?(s.t?'#3a6a4a':'#6a3a3a'):'#33384f',10);MG.circ(c,bx+56,by+36,22,FC[FUR[s.v[0]]]);MG.tx(c,FUR[s.v[0]]+'毛',bx+56,by+74,12,'#fff');MG.tx(c,COL[s.v[1]]+'，'+TL[s.v[2]],bx+56,by+94,10,'#cfd8f5')});if(msgT>0)MG.tx(c,msg,180,300,22,'#ffc857')}}}});
// ---------- 文件审查 ----------
MG.reg({id:'papers',name:'文件审查',cat:'休闲',desc:'当门口的检查员，对着规则看每份文件，放行或拒绝。',how:'上面写着今天的规则。每位客人递上文件，不符合规则就点拒绝，符合就点放行。三个班，每个班规则不一样，错三次就被辞退。',ctl:'',btns:['',''],make:function(h){
  var RULES=[['只放行有蓝章的','今天','blue'],['只放行日期不过期的','date'],['只放行名字和证件照片相符的','photo']],sh=0,n=0,err=0,cur,sc=0,say='',sayT=0,TOT=8,phase='play',msg='',msgT=0,boss='认真看。';
  var NM=['小橘','小灰','小白','小黑','小花'],AN=['猫','狗','兔'];
  function mk(){var good=Math.random()<.5,d={name:NM[MG.ri(5)],date:good?2+MG.ri(8):-MG.ri(1,4)+0,stamp:'red',photo:'猫',pet:'猫'};d.photo=AN[MG.ri(3)];d.date=(good?1:-1)*(1+MG.ri(9));d.stamp=Math.random()<.5?'blue':'red';var ok;if(sh===0)ok=d.stamp==='blue';else if(sh===1)ok=d.date>0;else{d.pet=Math.random()<.5?d.photo:AN[MG.ri(3)];ok=d.pet===d.photo}d.ok=ok;return d}
  cur=mk();
  function rt(){return sh===0?'今天只放行盖了蓝章的。':sh===1?'今天只放行没过期的日期。':'今天只放行照片和本人种类一样的。'}
  return{score:0,get hud(){return '第 '+(sh+1)+'/3 班　错 '+err+'/3　'+n+'/'+TOT},
  down:function(x,y){if(phase!=='play'||y<470||y>530)return;var dec=x<180?false:true;var right=dec===cur.ok;if(right){sc+=50;MG.sfx(700,.04);boss='对。'}else{err++;boss='看清楚规则。';MG.sfx(100,.12)}sayT=1.2;n++;if(err>=3)return;if(n>=TOT){sh++;n=0;if(sh>=3){this.fin=1;return}msg='下一班，规则换了';msgT=2}cur=mk()},
  update:function(dt){msgT-=dt;sayT-=dt;if(this.fin){this.score=sc+(3-err)*200;return h.end(true,'三个班都撑下来了')}if(err>=3)return h.end(false,'错太多，被辞退了');this.score=sc},
  draw:function(c){c.fillStyle='#2a2d38';c.fillRect(0,40,360,520);MG.box(c,10,52,340,52,'#fff',10);MG.tx(c,rt(),180,85,15,'#1b1b2b');
    MG.box(c,60,150,240,230,'#f2ebd8',8);c.strokeStyle='#bba',c.lineWidth=2;c.strokeRect(70,160,220,210);MG.tx(c,'通行文件',180,186,16,'#6a5a3a');MG.tx(c,'名字：'+cur.name,180,218,14,'#3a3020');MG.tx(c,'有效期：'+(cur.date>0?cur.date+' 天后到期':'已过期 '+(-cur.date)+' 天'),180,246,14,'#3a3020');
    MG.circ(c,110,300,26,'#ddd');MG.tx(c,'照片',110,340,11,'#555');MG.tx(c,cur.photo,110,306,16,'#3a3020');MG.box(c,200,276,70,44,cur.stamp==='blue'?'#5aa9e6':'#e8715f',8);MG.tx(c,cur.stamp==='blue'?'蓝章':'红章',235,305,15,'#fff');if(sh===2)MG.tx(c,'本人是 '+cur.pet,200,350,13,'#3a3020');
    MG.circ(c,40,420,14,'#8fd3a0');MG.tx(c,'上司',40,452,11,'#cfd8f5');if(sayT>0)MG.box(c,60,402,100,24,'#fff',8),MG.tx(c,boss,110,419,13,'#1b1b2b');
    MG.box(c,20,478,150,48,'#8a3a3a',12);MG.tx(c,'拒绝',95,509,17,'#fff');MG.box(c,190,478,150,48,'#3a7a4a',12);MG.tx(c,'放行',265,509,17,'#fff');if(msgT>0)MG.tx(c,msg,180,300,20,'#ffc857')}}}});
// ---------- 密室 ----------
MG.reg({id:'escape',name:'小屋密室',cat:'益智',desc:'一间锁着的小屋，东西之间的线索连成一串，找到出路。',how:'点屋里的东西查看，拿到的东西会出现在下面的格子里。点格子选中，再点屋里的东西使用。线索会提示下一步。小助手猫能给一句提示。',ctl:'',btns:['',''],make:function(h){
  var inv=[],sel=-1,st={clock:0,drawer:0,chest:0,book:0,door:0,lamp:0},say='先看看周围。',sayT=2,hint=0,codeIn='',pad=null,msg='',msgT=0,notes=[];
  var OBJ=[{id:'clock',n:'挂钟',x:60,y:130,w:70,h:70},{id:'drawer',n:'抽屉',x:60,y:300,w:90,h:60},{id:'book',n:'书架',x:210,y:110,w:120,h:130},{id:'chest',n:'箱子',x:200,y:300,w:90,h:60},{id:'lamp',n:'台灯',x:290,y:250,w:40,h:40},{id:'door',n:'门',x:150,y:200,w:50,h:90}];
  function add(i){if(inv.indexOf(i)<0)inv.push(i)}
  function say2(s){say=s;sayT=3}
  return{score:0,get hud(){return '格子里 '+inv.length+' 件'},
  down:function(x,y){if(pad){for(var i=0;i<12;i++){var bx=40+(i%3)*90,by=210+Math.floor(i/3)*52;if(x>bx&&x<bx+80&&y>by&&y<by+46){var d=[1,2,3,4,5,6,7,8,9,'清',0,'确认'][i];if(d==='清')codeIn='';else if(d==='确认'){var ok=codeIn===pad.code;if(ok){pad.on();MG.sfx(900,.1)}else{say2('不对。');MG.sfx(100,.1)}pad=null;codeIn=''}else if(codeIn.length<4)codeIn+=d;return}}if(y<200||y>470){pad=null;codeIn=''}return}
    if(y>470&&y<540){if(x>270){hint++;var s=!st.lamp?'台灯下面好像压着什么。':!inv.indexOf||inv.indexOf('纸条')<0?'纸条上有字。':!st.drawer?'抽屉要四位数，看挂钟。':!st.chest?'箱子要钥匙。':!st.book?'书架上缺一本书。':'去开门吧。';say2(s)}else{var i=Math.floor((x-14)/56);if(i>=0&&i<inv.length)sel=sel===i?-1:i}return}
    for(var k=0;k<OBJ.length;k++){var o=OBJ[k];if(x>o.x&&x<o.x+o.w&&y>o.y&&y<o.y+o.h){MG.sfx(400,.03);var u=sel>=0?inv[sel]:null;
      if(o.id==='clock'){say2('挂钟停在三点四十。');if(inv.indexOf('钟面')<0)add('钟面')}
      else if(o.id==='lamp'){if(!st.lamp){st.lamp=1;add('纸条');say2('台灯下压着一张纸条，写着 钥匙在书里。')}else say2('台灯很亮。')}
      else if(o.id==='drawer'){if(st.drawer){say2('抽屉空了。')}else pad={code:'0340',on:function(){st.drawer=1;add('小钥匙');say2('抽屉开了，里面有一把小钥匙。')}}}
      else if(o.id==='chest'){if(st.chest)say2('箱子空了。');else if(u==='小钥匙'){st.chest=1;add('旧书');inv.splice(sel,1);sel=-1;say2('箱子开了，里面有一本旧书。')}else say2('箱子上了锁。')}
      else if(o.id==='book'){if(st.book)say2('书架上的机关已经打开。');else if(u==='旧书'){st.book=1;add('铜钥匙');inv.splice(sel,1);sel=-1;say2('旧书放回书架，后面掉出一把铜钥匙。')}else say2('书架空了一格。')}
      else if(o.id==='door'){if(u==='铜钥匙'){this.fin=1}else say2('门锁着，要铜钥匙。')}return}}},
  update:function(dt){sayT-=dt;if(this.fin){this.score=Math.max(100,1000-Math.round(h.t)*5-hint*50);return h.end(true,'逃出了小屋，用了 '+Math.round(h.t)+' 秒')}if(h.t>420)return h.end(false,'时间到');this.score=inv.length*100},
  draw:function(c){c.fillStyle='#3a3226';c.fillRect(0,40,360,520);c.fillStyle='#4a4030';c.fillRect(0,360,360,110);MG.box(c,150,200,50,90,'#6a4a2a',4);MG.circ(c,190,248,3,'#ffd34d');
    MG.circ(c,95,165,34,'#ddd');c.strokeStyle='#333';c.lineWidth=3;c.beginPath();c.moveTo(95,165);c.lineTo(95,142);c.moveTo(95,165);c.lineTo(112,172);c.stroke();MG.box(c,60,300,90,60,'#7a5a3a',4);MG.box(c,100,320,10,10,'#ffd34d',2);MG.tx(c,'抽屉',105,350,11,'#cfc');
    MG.box(c,210,110,120,130,'#5a4028',4);for(var i=0;i<3;i++)MG.box(c,216,120+i*40,108,8,'#7a5a3a',2);if(!st.book)MG.box(c,230,175,20,26,'#222',2);MG.box(c,200,300,90,60,'#8a3a3a',6);MG.circ(c,245,330,5,'#ffd34d');MG.box(c,296,250,28,20,'#ffe27a',4);MG.box(c,308,270,4,24,'#555',1);
    OBJ.forEach(function(o){MG.tx(c,o.n,o.x+o.w/2,o.y+o.h+14,10,'#cfc9a8')});
    for(var i=0;i<6;i++){MG.box(c,14+i*56,478,52,52,sel===i?'#ffb347':'#1c2038',10);if(inv[i])MG.tx(c,inv[i],40+i*56,509,11,sel===i?'#1b1b2b':'#fff')}MG.box(c,290,478,62,52,'#3a6a4a',10);MG.tx(c,'问小猫',321,509,12,'#fff');
    MG.circ(c,330,90,10,'#ffd34d');if(sayT>0)MG.box(c,60,58,260,34,'#fff',10),MG.tx(c,say,190,80,13,'#1b1b2b');
    if(pad){c.fillStyle='#000b';c.fillRect(0,40,360,520);MG.box(c,30,100,300,380,'#22263a',14);MG.tx(c,'输入密码',180,140,18,'#ffc857');MG.tx(c,codeIn||'----',180,185,28,'#fff');for(var i=0;i<12;i++){var bx=40+(i%3)*90,by=210+Math.floor(i/3)*52;MG.box(c,bx,by,80,46,'#3a4163',8);MG.tx(c,String([1,2,3,4,5,6,7,8,9,'清',0,'确认'][i]),bx+40,by+31,16,'#fff')}}}}}});
// ---------- 监控异常 ----------
MG.reg({id:'anom',name:'夜班监控',cat:'动作',desc:'盯着三个房间的画面，哪里变了就报哪里，不报它会越靠越近。',how:'三个房间的画面平时是固定的。哪个房间多了或少了什么，点那个房间再点报告。报错会吓到同事。异常会一步步靠近门，十二秒内要报。撑到天亮。',ctl:'',btns:['',''],make:function(h){
  var RM=[{n:'客厅',base:{lamp:1,pic:0,chair:0,ghost:0}},{n:'厨房',base:{lamp:1,pic:0,chair:0,ghost:0}},{n:'走廊',base:{lamp:1,pic:0,chair:0,ghost:0}}],A=null,sel=0,hp=3,t0=100,cd=4,say='同事：有事喊我。',sayT=2,sc=0,msg='',msgT=0,done=0,lastR=-1;
  var KS=['lamp','pic','chair','ghost'],KN={lamp:'灯灭了',pic:'画歪了',chair:'椅子挪了',ghost:'多了一个人影'};
  function spawn(){var r=MG.ri(3);if(r===lastR)r=(r+1)%3;lastR=r;var k=KS[MG.ri(4)];A={r:r,k:k,t:0};var rm=RM[r];if(k==='lamp')rm.base.lamp=0;else rm.base[k]=1;say='同事：我这边没事。';sayT=2;MG.sfx(200,.1)}
  function clear(){if(!A)return;var rm=RM[A.r];rm.base.lamp=1;rm.base.pic=0;rm.base.chair=0;rm.base.ghost=0;A=null}
  return{score:0,get hud(){return '血 '+hp+'　天亮还有 '+Math.max(0,Math.ceil(t0-h.t))+' 秒'},
  down:function(x,y){for(var i=0;i<3;i++){var bx=10+i*118;if(x>bx&&x<bx+112&&y>70&&y<260){sel=i;return}}if(y>470&&y<530&&x>110&&x<250){if(A&&A.r===sel){clear();sc+=100;done++;msg='报对了';msgT=1;cd=MG.rnd(5,9);MG.sfx(800,.08)}else{hp--;msg='报错了';msgT=1.2;say='同事：吓我一跳。';sayT=2;MG.sfx(100,.2)}}},
  update:function(dt){msgT-=dt;sayT-=dt;if(!A){cd-=dt;if(cd<=0)spawn()}else{A.t+=dt;if(A.t>12){hp--;clear();msg='它到门口了';msgT=1.4;cd=5;MG.sfx(100,.3)}}if(hp<=0)return h.end(false,'守到 '+Math.round(h.t)+' 秒被吓跑了');if(h.t>=t0){this.score=sc+hp*100;return h.end(true,'天亮了，报对 '+done+' 次')}this.score=sc},
  draw:function(c){c.fillStyle='#10121a';c.fillRect(0,40,360,520);
    function room(r,bx,by,bw,bh,sm){var b=RM[r].base;c.fillStyle=b.lamp?'#3a3a48':'#15151c';c.fillRect(bx,by,bw,bh);c.fillStyle=b.lamp?'#4a4a5a':'#1c1c24';c.fillRect(bx,by+bh*.72,bw,bh*.28);var s=bw/112;
      MG.box(c,bx+bw*.1,by+bh*.12,bw*.22,bh*.2,'#6a5a3a',2);if(b.pic){c.save();c.translate(bx+bw*.2,by+bh*.22);c.rotate(.35);c.fillStyle='#8a7a5a';c.fillRect(-bw*.11,-bh*.1,bw*.22,bh*.2);c.restore()}else{c.fillStyle='#8a7a5a';c.fillRect(bx+bw*.09,by+bh*.12,bw*.22,bh*.2)}
      c.fillStyle='#6a6a7a';if(b.chair)c.fillRect(bx+bw*.62,by+bh*.62,bw*.2,bh*.2);else c.fillRect(bx+bw*.5,by+bh*.58,bw*.2,bh*.24);MG.circ(c,bx+bw*.78,by+bh*.2,bw*.05,b.lamp?'#ffe27a':'#333');if(b.ghost){c.fillStyle='rgba(220,220,255,.5)';c.fillRect(bx+bw*.2,by+bh*.4,bw*.14,bh*.4);MG.circ(c,bx+bw*.27,by+bh*.36,bw*.07,'rgba(220,220,255,.55)')}MG.tx(c,RM[r].n,bx+bw/2,by+bh-6,sm?11:14,'#9aa6cf')}
    for(var i=0;i<3;i++){var bx=10+i*118;room(i,bx,70,112,190,true);c.strokeStyle=sel===i?'#ffc857':'#333';c.lineWidth=sel===i?4:2;c.strokeRect(bx,70,112,190)}
    room(sel,40,285,280,170,false);c.strokeStyle='#ffc857';c.lineWidth=2;c.strokeRect(40,285,280,170);MG.tx(c,'放大：'+RM[sel].n,180,278,13,'#ffc857');
    MG.box(c,110,478,140,44,'#8a3a3a',12);MG.tx(c,'报告这里',180,507,16,'#fff');MG.circ(c,30,500,12,'#8fd3a0');MG.tx(c,'同事',30,530,11,'#cfd8f5');if(sayT>0)MG.box(c,10,452,200,22,'#fff',8),MG.tx(c,say,110,468,11,'#1b1b2b');
    if(A){c.fillStyle='rgba(232,113,95,'+(A.t/12*.5)+')';c.fillRect(0,40,360,520)}if(msgT>0)MG.tx(c,msg,180,270,22,'#ffc857')}}}});
// ---------- 弹射台球 ----------
MG.reg({id:'bank',name:'反弹球',cat:'休闲',desc:'拖动瞄准，让球弹几下进洞，三杆之内。',how:'在屏幕上按住拖动，往后拉出力度和方向，松手发射。球撞墙会反弹。每关三杆，把白球打进洞。',ctl:'',btns:['',''],make:function(h){
  var LV=[{b:[60,480],p:[300,120],w:[]},{b:[60,480],p:[300,120],w:[[120,260,120,14]]},{b:[180,500],p:[180,100],w:[[70,300,220,14],[70,200,14,100]]},{b:[300,500],p:[60,100],w:[[100,150,160,14],[100,350,160,14],[250,200,14,100]]}],lv=0,B,vx=0,vy=0,mv=0,sh=3,aim=null,sc=0,msg='',msgT=0,done=0;
  var L=LV[0];function setup(){L=LV[lv];B={x:L.b[0],y:L.b[1]};vx=vy=0;mv=0;sh=3;aim=null}setup();
  return{score:0,get hud(){return '第 '+(lv+1)+'/4 关　还剩 '+sh+' 杆'},
  down:function(x,y){if(!mv)aim={x:x,y:y,cx:x,cy:y}},move:function(x,y){if(aim){aim.cx=x;aim.cy=y}},
  up:function(x,y){if(!aim)return;var dx=aim.x-x,dy=aim.y-y,d=Math.hypot(dx,dy);aim=null;if(d<12)return;d=Math.min(d,140);var s=d*4.2;vx=dx/Math.hypot(dx,dy)*s;vy=dy/Math.hypot(dx,dy)*s;mv=1;sh--;MG.sfx(300,.06)},
  update:function(dt){msgT-=dt;if(mv){B.x+=vx*dt;B.y+=vy*dt;vx*=Math.pow(.45,dt);vy*=Math.pow(.45,dt);if(B.x<14){B.x=14;vx=-vx;MG.sfx(200,.03)}if(B.x>346){B.x=346;vx=-vx;MG.sfx(200,.03)}if(B.y<54){B.y=54;vy=-vy;MG.sfx(200,.03)}if(B.y>546){B.y=546;vy=-vy;MG.sfx(200,.03)}
    L.w.forEach(function(w){if(B.x>w[0]-10&&B.x<w[0]+w[2]+10&&B.y>w[1]-10&&B.y<w[1]+w[3]+10){var ox=Math.min(B.x-(w[0]-10),w[0]+w[2]+10-B.x),oy=Math.min(B.y-(w[1]-10),w[1]+w[3]+10-B.y);if(ox<oy){vx=-vx;B.x+=vx>0?ox:-ox}else{vy=-vy;B.y+=vy>0?oy:-oy}MG.sfx(200,.03)}});
    if(MG.dist(B.x,B.y,L.p[0],L.p[1])<18){sc+=300+sh*100;lv++;MG.sfx(900,.1);if(lv>=4){this.score=sc;return h.end(true,'四关全进了')}msg='进洞';msgT=1;setup();return}
    if(Math.hypot(vx,vy)<8){mv=0;vx=vy=0;if(sh<=0)return h.end(false,'三杆用完了，第 '+(lv+1)+' 关没进')}}this.score=sc},
  draw:function(c){c.fillStyle='#1f5a3a';c.fillRect(0,40,360,520);c.strokeStyle='#7a4a2a';c.lineWidth=8;c.strokeRect(4,44,352,512);L.w.forEach(function(w){MG.box(c,w[0],w[1],w[2],w[3],'#7a4a2a',3)});MG.circ(c,L.p[0],L.p[1],18,'#111');MG.circ(c,B.x,B.y,10,'#fff');
    if(aim){var dx=aim.x-aim.cx,dy=aim.y-aim.cy,d=Math.min(Math.hypot(dx,dy),140);if(d>5){var a=Math.atan2(dy,dx);c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=3;c.setLineDash([6,6]);c.beginPath();c.moveTo(B.x,B.y);c.lineTo(B.x+Math.cos(a)*d*1.6,B.y+Math.sin(a)*d*1.6);c.stroke();c.setLineDash([]);MG.bar(c,10,60,100,8,d/140,'#ffc857')}}
    if(msgT>0)MG.tx(c,msg,180,300,26,'#ffc857')}}}});
// ---------- 小镇建设 ----------
MG.reg({id:'city',name:'猫猫小镇',cat:'休闲',desc:'在格子上盖房子、农田和工厂，养活越来越多的居民。',how:'点下面的建筑，再点空地放下。房子增加居民，农田出食物，工厂出钱。食物不够居民会饿走。居民到 30 就赢。',ctl:'',btns:['',''],make:function(h){
  var N=7,G=[],sel=0,money=60,food=0,pop=0,tm=0,msg='',msgT=0,sc=0,hung=0;for(var i=0;i<N*N;i++)G.push(0);
  var B=[{n:'房子',c:30,col:'#e8715f'},{n:'农田',c:20,col:'#8fd36a'},{n:'工厂',c:40,col:'#8a8fa8'},{n:'拆除',c:0,col:'#555'}];G[24]=1;
  function cnt(t){return G.filter(function(g){return g===t}).length}
  return{score:0,get hud(){return '钱 '+Math.floor(money)+'　食物 '+Math.floor(food)+'　居民 '+Math.floor(pop)+'/30'},
  down:function(x,y){for(var i=0;i<4;i++){if(x>10+i*86&&x<90+i*86&&y>480&&y<540){sel=i;return}}var gx=Math.floor((x-20)/46),gy=Math.floor((y-110)/46);if(gx<0||gy<0||gx>=N||gy>=N)return;var k=gy*N+gx;if(sel===3){if(G[k]){G[k]=0;MG.sfx(200,.05)}return}if(G[k]){msg='这里有了';msgT=.8;return}var b=B[sel];if(money<b.c){msg='钱不够';msgT=.8;MG.sfx(100,.1);return}money-=b.c;G[k]=sel+1;MG.sfx(600,.06)},
  update:function(dt){msgT-=dt;tm+=dt;var H=cnt(1),F=cnt(2),W=cnt(3);if(tm>=1){tm-=1;money+=W*5+pop*.5;food+=F*4;var need=pop*.8;food-=need;if(food<0){food=0;hung++;pop=Math.max(1,pop-1)}else{hung=0;if(pop<H*4&&Math.random()<.6)pop++}}this.score=Math.floor(pop*30+money);if(pop>=30)return h.end(true,'居民到了 30，小镇建成');if(h.t>300)return h.end(false,'五分钟到了，居民只有 '+Math.floor(pop))},
  draw:function(c){c.fillStyle='#7ac96a';c.fillRect(0,40,360,520);for(var i=0;i<N*N;i++){var x=20+(i%N)*46,y=110+Math.floor(i/N)*46;c.fillStyle=(i+Math.floor(i/N))%2?'#6fbd5f':'#79c96a';c.fillRect(x,y,46,46);var g=G[i];if(g===1){MG.box(c,x+8,y+14,30,26,'#e8715f',3);c.fillStyle='#8a3a30';c.beginPath();c.moveTo(x+4,y+16);c.lineTo(x+23,y+4);c.lineTo(x+42,y+16);c.fill()}else if(g===2){c.fillStyle='#d9c25a';c.fillRect(x+4,y+4,38,38);c.strokeStyle='#8fb24a';c.lineWidth=3;for(var j=0;j<4;j++){c.beginPath();c.moveTo(x+8+j*10,y+6);c.lineTo(x+8+j*10,y+40);c.stroke()}}else if(g===3){MG.box(c,x+6,y+16,34,26,'#8a8fa8',3);MG.box(c,x+28,y+4,8,16,'#666',2);MG.circ(c,x+32,y+2,4,'#ddd')}}
    for(var i=0;i<4;i++){MG.box(c,10+i*86,480,80,60,sel===i?B[i].col:'#2a3050',10);MG.tx(c,B[i].n,50+i*86,507,14,'#fff');MG.tx(c,i<3?B[i].c+' 钱':'',50+i*86,527,11,'#cfd8f5')}
    MG.circ(c,50,76,14,'#ffb347');MG.tx(c,'市长猫',50,100,10,'#1b3a1b');if(food<=0&&pop>0)MG.tx(c,'没粮了，居民在饿',200,80,13,'#e8715f');if(msgT>0)MG.tx(c,msg,180,300,22,'#fff')}}}});
// ---------- 小摊买卖 ----------
MG.reg({id:'trade',name:'集市买卖',cat:'休闲',desc:'在集市里低买高卖，赚够钱，别被抢。',how:'每个摊位的价格每几秒会变。点摊位选货，点买或卖。和商人讨价能便宜一点。十分钟内赚到 500。',ctl:'',btns:['',''],make:function(h){
  var G=['鱼干','毛线','铃铛'],base=[10,16,26],pr=[10,16,26],bag=[0,0,0],cash=100,tm=0,sel=0,nws='集市开张了。',nwsT=3,bs=[0,0,0],tr=[0,0,0],msg='',msgT=0,cap=12,bargain=0,bT=0;
  function used(){return bag[0]+bag[1]+bag[2]}
  return{score:0,get hud(){return '钱 '+Math.floor(cash)+' / 500　包 '+used()+'/'+cap},
  down:function(x,y){for(var i=0;i<3;i++)if(x>10+i*116&&x<120+i*116&&y>190&&y<290){sel=i;return}if(y>420&&y<480){if(x<120){if(cash>=pr[sel]&&used()<cap){cash-=pr[sel];bag[sel]++;MG.sfx(500,.04)}else MG.sfx(100,.05)}else if(x<240){if(bag[sel]>0){cash+=pr[sel];bag[sel]--;MG.sfx(700,.04)}}else{if(bT<=0&&bag[sel]>0&&Math.random()<.55){bargain=1;bT=6;nws='商人答应多给你一成。';nwsT=2}else{bT=0;if(bag[sel]>0)nws='商人不理你。';nwsT=2}}}if(y>490&&y<540&&x<180){cash+=0}},
  update:function(dt){msgT-=dt;nwsT-=dt;bT-=dt;tm+=dt;if(tm>=4){tm=0;for(var i=0;i<3;i++){tr[i]=Math.max(-.3,Math.min(.3,tr[i]*.6+(Math.random()-.5)*.35));pr[i]=Math.max(Math.round(base[i]*.5),Math.min(Math.round(base[i]*2),Math.round(pr[i]*(1+tr[i]))))}var s=MG.ri(3);if(Math.random()<.35){nws=G[s]+'闹鼠灾，要涨价了。';tr[s]=.3}else if(Math.random()<.35){nws=G[s]+'大丰收，要降价了。';tr[s]=-.3}nwsT=3}
    if(Math.random()<dt*.03&&cash>150){var l=Math.floor(cash*.2);cash-=l;nws='小偷偷走了 '+l+' 钱。';nwsT=3;MG.sfx(100,.2)}if(cash>=500){this.score=Math.floor(cash*2+(600-h.t)*3);return h.end(true,'赚到了 500')}if(h.t>600)return h.end(false,'十分钟到了，只有 '+Math.floor(cash));this.score=Math.floor(cash)},
  draw:function(c){c.fillStyle='#e8d9a8';c.fillRect(0,40,360,520);MG.box(c,0,40,360,50,'#b5543d',0);MG.tx(c,'集市',180,74,22,'#fff');MG.circ(c,300,130,18,'#c58cf0');MG.tx(c,'商人',300,160,11,'#3a3020');MG.box(c,10,100,200,40,'#fff',10);c.fillStyle='#1b1b2b';c.font='600 12px system-ui';c.textAlign='left';c.fillText(nwsT>0?nws:'今天行情不错。',20,125);
    for(var i=0;i<3;i++){var bx=10+i*116;MG.box(c,bx,190,110,100,sel===i?'#ffc857':'#c7b88a',12);MG.tx(c,G[i],bx+55,222,16,'#3a3020');MG.tx(c,pr[i]+' 钱',bx+55,252,20,tr[i]>.05?'#c0392b':tr[i]<-.05?'#27ae60':'#3a3020');MG.tx(c,'拥有 '+bag[i],bx+55,278,12,'#3a3020')}
    MG.box(c,10,420,110,56,'#3a7a4a',12);MG.tx(c,'买 1',65,454,16,'#fff');MG.box(c,125,420,110,56,'#8a3a3a',12);MG.tx(c,'卖 1',180,454,16,'#fff');MG.box(c,240,420,110,56,'#3a5a8a',12);MG.tx(c,bT>0?'讨价成功':'讨价',295,454,14,'#fff');
    var g=Math.floor(h.t/60);MG.tx(c,'已过 '+Math.floor(h.t)+' 秒',180,520,12,'#6a5a3a')}}}});
// ---------- 听声辨位 ----------
MG.reg({id:'blind',name:'黑屋找猫',cat:'休闲',desc:'屏幕全黑，只能听声音，走近小猫把它抱起来。',how:'摇杆走动，只有一圈近处能看见。小猫会喵，声音越近越快。靠近就抱住它。拿着手电会亮一点但会吸引怪物。',ctl:'stick',btns:['',''],make:function(h){
  var P={x:180,y:480},cat={x:MG.rnd(60,300),y:MG.rnd(100,240)},mon={x:180,y:90,v:34},wall=[[60,300,160,12],[200,160,12,120],[100,200,12,100]],tm=0,sc=0,found=0,say='',step=0,blink=0;
  function hitW(x,y){for(var i=0;i<wall.length;i++){var w=wall[i];if(x>w[0]-8&&x<w[0]+w[2]+8&&y>w[1]-8&&y<w[1]+w[3]+8)return true}return false}
  return{score:0,get hud(){return '救出 '+found+'/3'},
  update:function(dt){var k=h.stick,sp=95;var nx=P.x+k.x*sp*dt,ny=P.y+k.y*sp*dt;if(!hitW(nx,P.y))P.x=MG.cl(nx,14,346);if(!hitW(P.x,ny))P.y=MG.cl(ny,54,546);var d=MG.dist(P.x,P.y,cat.x,cat.y);tm-=dt;if(tm<=0){tm=MG.cl(d/160,.25,1.6);MG.sfx(700+Math.max(0,300-d),.05)}if(d<22){found++;sc+=300;MG.sfx(900,.1);if(found>=3){this.score=sc+300;return h.end(true,'三只都找到了')}cat={x:MG.rnd(40,320),y:MG.rnd(70,250)};if(MG.dist(cat.x,cat.y,P.x,P.y)<120){cat.y=70+MG.rnd(0,40);cat.x=MG.rnd(40,320)}}
    var dm=MG.dist(mon.x,mon.y,P.x,P.y);var vv=mon.v+found*10;mon.x+=(P.x-mon.x)/dm*vv*dt*(dm<190?1:.3);mon.y+=(P.y-mon.y)/dm*vv*dt*(dm<190?1:.3);if(dm<18)return h.end(false,'被怪物抓到了');blink=dm<110?(Math.sin(h.t*12)>0?1:0):0;this.score=sc},
  draw:function(c){c.fillStyle='#000';c.fillRect(0,40,360,520);c.save();c.beginPath();c.arc(P.x,P.y,70,0,7);c.clip();c.fillStyle='#1c1f2e';c.fillRect(0,40,360,520);wall.forEach(function(w){MG.box(c,w[0],w[1],w[2],w[3],'#4a4f6a',2)});if(MG.dist(P.x,P.y,cat.x,cat.y)<70)MG.circ(c,cat.x,cat.y,10,'#ffb347');c.restore();MG.circ(c,P.x,P.y,10,'#ffc857');
    if(blink){c.strokeStyle='#e8715f';c.lineWidth=6;c.strokeRect(2,42,356,516)}var dm=MG.dist(mon.x,mon.y,P.x,P.y);if(dm<70)MG.circ(c,mon.x,mon.y,12,'#7a3a8a');MG.tx(c,'听到喵喵声就往那边走',180,70,12,'#9aa6cf')}}}});
// ---------- 抢拍连发 ----------
MG.reg({id:'micro',name:'五秒小游戏',cat:'动作',desc:'一连串五秒钟的小挑战，每关一句话，快速反应。',how:'每关先看一句指令，五秒内完成。有点、有躲、有按。连错三关就结束。',ctl:'',btns:['',''],make:function(h){
  var T=['点 5 个红球','别碰火球','等变绿再点','点最大的那个','按住直到满','数一数有几只猫'],life=3,lv=0,cur=null,t=0,res=0,msg='',msgT=0,sc=0,intro=0,B=[],ph=0,hold=0,cn=0,ans=0,opts=[];
  function start(){var k=lv<2?lv%2:MG.ri(T.length);cur=k;t=5;ph=0;res=0;B=[];hold=0;intro=.9;
    if(k===0){for(var i=0;i<9;i++)B.push({x:MG.rnd(30,330),y:MG.rnd(110,480),r:20,red:i<5,dead:0});B.sort(function(){return Math.random()-.5})}
    if(k===1){B=[{x:180,y:300,fire:0}];for(var i=0;i<4;i++)B.push({x:MG.rnd(30,330),y:MG.rnd(100,200),vx:MG.rnd(-80,80),vy:MG.rnd(60,120),fire:1})}
    if(k===2){ph=MG.rnd(1.2,3.6)}
    if(k===3){for(var i=0;i<5;i++)B.push({x:40+i*70,y:MG.rnd(200,420),r:MG.ri(18,40)});var mx=0;B.forEach(function(b,i){if(b.r>B[mx].r)mx=i});ans=mx}
    if(k===4){hold=0}
    if(k===5){cn=MG.ri(2,7);for(var i=0;i<cn;i++)B.push({x:MG.rnd(40,320),y:MG.rnd(160,400)});opts=[cn,cn+1+MG.ri(2),Math.max(1,cn-1-MG.ri(2))];opts.sort(function(){return Math.random()-.5})}}
  function win(){sc+=200;res=1;msg='过';msgT=.7;MG.sfx(900,.08);lv++;t=-1}function lose(){life--;res=2;msg='失败';msgT=.9;MG.sfx(100,.2);lv++;t=-1}
  start();
  return{score:0,get hud(){return '第 '+(lv+1)+' 关　命 '+life},
  down:function(x,y){if(intro>0||res)return;if(cur===0){B.forEach(function(b){if(!b.dead&&MG.dist(x,y,b.x,b.y)<b.r+6){b.dead=1;if(!b.red)lose();else{MG.sfx(600,.03);if(B.filter(function(q){return q.red&&q.dead}).length>=5)win()}}})}
    else if(cur===2){if(t>5-ph&&t<5-ph+99&&5-t>=ph){win()}else if(5-t<ph){lose()}}
    else if(cur===3){B.forEach(function(b,i){if(MG.dist(x,y,b.x,b.y)<b.r+6){if(i===ans)win();else lose()}})}
    else if(cur===4){this.hd=1}
    else if(cur===5){for(var i=0;i<3;i++)if(x>20+i*115&&x<115+i*115&&y>470&&y<530){if(opts[i]===cn)win();else lose()}}
    else if(cur===1){this.dr=1}},move:function(x,y){if(cur===1&&!res&&intro<=0)B[0].x=MG.cl(x,16,344),B[0].y=MG.cl(y,60,540)},up:function(){this.hd=0},
  update:function(dt){msgT-=dt;if(intro>0){intro-=dt;if(intro<=0){}this.score=sc;return}
    if(res){if(msgT<=0){if(life<=0){this.score=sc;return h.end(false,'撑了 '+lv+' 关')}if(lv>=12){this.score=sc+life*100;return h.end(true,'十二关全过')}start()}this.score=sc;return}
    t-=dt;if(cur===1){B.forEach(function(b,i){if(i>0){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<10||b.x>350)b.vx=-b.vx;if(b.y>550){b.y=MG.rnd(60,100);b.x=MG.rnd(30,330)}if(MG.dist(b.x,b.y,B[0].x,B[0].y)<20)lose()}})}
    if(cur===4){if(this.hd){hold+=dt;if(hold>=2.4)win()}else hold=Math.max(0,hold-dt*.5)}
    if(!res&&t<=0){if(cur===1||cur===4&&false)win();else if(cur===2){lose()}else lose()}this.score=sc},
  draw:function(c){c.fillStyle='#2a3050';c.fillRect(0,40,360,520);MG.box(c,0,40,360,34,'#ffb347',0);MG.tx(c,T[cur],180,64,16,'#1b1b2b');MG.bar(c,10,80,340,8,Math.max(0,t)/5,'#ffc857');
    if(cur===0)B.forEach(function(b){if(!b.dead)MG.circ(c,b.x,b.y,b.r,b.red?'#e8553f':'#5aa9e6')});
    if(cur===1){B.forEach(function(b,i){if(i===0)MG.circ(c,b.x,b.y,12,'#ffb347');else{MG.circ(c,b.x,b.y,10,'#ff7b00');MG.circ(c,b.x,b.y,5,'#ffe27a')}})}
    if(cur===2){var go=5-t>=ph;MG.circ(c,180,300,60,go?'#5adc6a':'#e8553f');MG.tx(c,go?'点':'等',180,310,28,'#fff')}
    if(cur===3)B.forEach(function(b){MG.circ(c,b.x,b.y,b.r,'#c58cf0')});
    if(cur===4){MG.circ(c,180,300,60,'#3a4163');MG.bar(c,60,380,240,16,hold/2.4,'#5adc6a');MG.tx(c,'按住屏幕',180,310,16,'#fff')}
    if(cur===5){B.forEach(function(b){MG.circ(c,b.x,b.y,10,'#ffb347');MG.circ(c,b.x-5,b.y-10,4,'#ffb347');MG.circ(c,b.x+5,b.y-10,4,'#ffb347')});for(var i=0;i<3;i++){MG.box(c,20+i*115,470,95,60,'#3a4163',10);MG.tx(c,String(opts[i]),67+i*115,510,22,'#fff')}}
    if(msgT>0)MG.tx(c,msg,180,300,28,res===1?'#5adc6a':'#e8553f');if(intro>0)MG.tx(c,T[cur],180,300,24,'#fff')}}}});
// ---------- 挥拍运动 ----------
MG.reg({id:'swing',name:'划拳对打',cat:'打斗',desc:'和对面的猫打网球，在球到你这边时挥拍。',how:'球飞到你这边的线时，点屏幕挥拍，时机准球飞得远。左右拖动移动。先拿 5 分。',ctl:'',btns:['',''],make:function(h){
  var px=180,ox=180,ball={x:180,y:300,vx:0,vy:150,own:1},ps=0,os=0,sw=0,msg='',msgT=0,dx=0,swd=0;
  function srv(w){ball={x:180,y:w?420:180,vx:MG.rnd(-40,40),vy:w?-150:150,own:w?0:1}}
  return{score:0,get hud(){return '你 '+ps+' : '+os+' 对面'},
  down:function(x,y){dx=x;if(!sw&&swd<=0){sw=.18}},move:function(x,y){px=MG.cl(x,30,330)},
  update:function(dt){msgT-=dt;swd-=dt;if(sw>0){sw-=dt;if(sw<=0)swd=.3}
    ox+=MG.cl(ball.x-ox,-80*dt,80*dt)*(ball.vy<0?1:.4);ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;if(ball.x<20||ball.x>340)ball.vx=-ball.vx;
    if(ball.vy>0&&ball.y>500){if(sw>0&&Math.abs(ball.x-px)<46){ball.vy=-MG.rnd(220,300);ball.vx=(ball.x-px)*5+MG.rnd(-40,40);MG.sfx(700,.05);sw=0;swd=.3}else if(ball.y>560){os++;msg='丢分';msgT=.8;MG.sfx(100,.15);if(os>=5)return h.end(false,'输了 '+ps+':'+os);srv(1)}}
    if(ball.vy<0&&ball.y<80){if(Math.abs(ball.x-ox)<44&&Math.random()<.82){ball.vy=MG.rnd(190,270)+ps*10;ball.vx=(ball.x-ox)*4+MG.rnd(-50,50);MG.sfx(500,.04)}else if(ball.y<50){ps++;msg='得分';msgT=.8;MG.sfx(900,.1);if(ps>=5){this.score=ps*200+(5-os)*100;return h.end(true,'赢了 '+ps+':'+os)}srv(0)}}
    this.score=ps*200},
  draw:function(c){c.fillStyle='#4a8a5a';c.fillRect(0,40,360,520);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(20,60,320,490);c.beginPath();c.moveTo(20,300);c.lineTo(340,300);c.stroke();MG.circ(c,ox,84,16,'#9aa3b8');MG.box(c,ox-30,70,60,6,'#fff',3);MG.circ(c,px,516,16,'#ffb347');var a=sw>0?1:0;MG.box(c,px-30,a?490:500,60,8,a?'#ffc857':'#fff',4);MG.circ(c,ball.x,ball.y,7,'#e8f06a');if(msgT>0)MG.tx(c,msg,180,300,24,'#fff')}}}});
// ---------- 打扮 ----------
MG.reg({id:'dress',name:'客人试衣',cat:'休闲',desc:'客人说想要什么样子，给他配好帽子、衣服和围巾。',how:'每位客人会说一句要求。点下面的帽子、衣服、围巾各选一件，点完成。符合要求越多分越高。',ctl:'',btns:['',''],make:function(h){
  var HAT=[['红帽','#e8553f'],['蓝帽','#5aa9e6'],['黄帽','#ffd34d'],['绿帽','#5adc6a']],CL=[['红衣','#e8553f'],['蓝衣','#5aa9e6'],['黄衣','#ffd34d'],['绿衣','#5adc6a']],SC=[['红巾','#e8553f'],['蓝巾','#5aa9e6'],['黄巾','#ffd34d'],['绿巾','#5adc6a']],sel=[0,0,0],cust=0,sc=0,req=null,fin=0,msg='',msgT=0,NM=['橘猫','灰猫','白猫','黑猫','花猫'];
  function mk(){var a=MG.ri(4),b=MG.ri(4),c=MG.ri(4);var t=MG.ri(3);var txt;if(t===0)txt='我想要全身一个颜色，就要'+HAT[a][0].charAt(0)+'色。';else if(t===1)txt='帽子要'+HAT[a][0].charAt(0)+'色，衣服要'+CL[b][0].charAt(0)+'色，围巾随便。';else txt='帽子'+HAT[a][0].charAt(0)+'，衣服'+CL[b][0].charAt(0)+'，围巾'+SC[c][0].charAt(0)+'。';req={t:t,a:a,b:b,c:c,txt:txt}}
  mk();
  function score(){var s=0;if(req.t===0){s=(sel[0]===req.a)+(sel[1]===req.a)+(sel[2]===req.a)}else if(req.t===1){s=(sel[0]===req.a)+(sel[1]===req.b)+1}else{s=(sel[0]===req.a)+(sel[1]===req.b)+(sel[2]===req.c)}return s}
  return{score:0,get hud(){return '第 '+(cust+1)+'/6 位'},
  down:function(x,y){if(msgT>0)return;for(var r=0;r<3;r++)for(var i=0;i<4;i++){var bx=14+i*86,by=340+r*58;if(x>bx&&x<bx+78&&y>by&&y<by+50){sel[r]=i;MG.sfx(500,.03);return}}if(y>520&&y<560){var s=score();sc+=s*100;msg=s===3?'完美':s===2?'还行':'不满意';msgT=1;MG.sfx(s>1?800:200,.1);this.s=s;this.nx=1}},
  update:function(dt){if(msgT>0){msgT-=dt;if(msgT<=0&&this.nx){this.nx=0;cust++;if(cust>=6){this.score=sc;return h.end(sc>=900,'共得 '+sc+' 分')}sel=[0,0,0];mk()}}this.score=sc},
  draw:function(c){c.fillStyle='#f0e2c8';c.fillRect(0,40,360,520);MG.box(c,10,50,340,50,'#fff',10);c.fillStyle='#1b1b2b';c.font='600 13px system-ui';c.textAlign='left';c.fillText(NM[cust%5]+'：'+req.txt,20,80);
    MG.circ(c,180,200,40,'#ffb347');MG.circ(c,163,193,5,'#222');MG.circ(c,197,193,5,'#222');MG.box(c,140,150,80,24,HAT[sel[0]][1],6);MG.box(c,145,240,70,60,CL[sel[1]][1],10);MG.box(c,150,228,60,14,SC[sel[2]][1],6);
    var L=[HAT,CL,SC],N=['帽子','衣服','围巾'];for(var r=0;r<3;r++){MG.tx(c,N[r],40,332+r*58,11,'#6a5a3a');for(var i=0;i<4;i++){var bx=14+i*86,by=340+r*58;MG.box(c,bx,by,78,50,sel[r]===i?'#fff':'#d9caa8',10);MG.box(c,bx+22,by+12,34,26,L[r][i][1],6);if(sel[r]===i){c.strokeStyle='#ffb347';c.lineWidth=3;c.strokeRect(bx,by,78,50)}}}
    MG.box(c,100,520,160,40,'#3a7a4a',12);MG.tx(c,'完成',180,547,16,'#fff');if(msgT>0)MG.tx(c,msg,180,320,26,'#c0392b')}}}});
// ---------- 布置房间 ----------
MG.reg({id:'room',name:'布置小屋',cat:'休闲',desc:'客人要一个舒服的房间，把家具摆到对的位置。',how:'点下面的家具再点房间里的格子放下，再点一次拿走。客人的要求写在上面，摆完点完成。',ctl:'',btns:['',''],make:function(h){
  var F=[['床','#8a6ab0'],['桌','#a07a4a'],['灯','#ffd34d'],['书架','#6a4a2a'],['花','#5adc6a']],sel=0,G=[],W=6,H=5,req,lv=0,sc=0,msg='',msgT=0;for(var i=0;i<W*H;i++)G.push(-1);
  var RQ=[['床要靠墙，灯要挨着床',function(){for(var i=0;i<W*H;i++)if(G[i]===0){var x=i%W,y=Math.floor(i/W);var edge=x===0||x===W-1||y===0||y===H-1;var l=[i-1,i+1,i-W,i+W].some(function(j){return j>=0&&j<W*H&&G[j]===2&&Math.abs(j%W-x)<=1});return edge&&l}return false}],['桌和书架摆在同一行，花不在桌旁边',function(){var t=G.indexOf(1),b=G.indexOf(3),f=G.indexOf(4);if(t<0||b<0||f<0)return false;return Math.floor(t/W)===Math.floor(b/W)&&!(Math.abs(t%W-f%W)<=1&&Math.abs(Math.floor(t/W)-Math.floor(f/W))<=1)}],['床在最上面一行，书架在最下面一行，灯在中间一列',function(){var b=G.indexOf(0),s=G.indexOf(3),l=G.indexOf(2);if(b<0||s<0||l<0)return false;return Math.floor(b/W)===0&&Math.floor(s/W)===H-1&&(l%W===2||l%W===3)}]];
  req=RQ[0];
  return{score:0,get hud(){return '第 '+(lv+1)+'/3 位客人'},
  down:function(x,y){if(msgT>0)return;for(var i=0;i<5;i++)if(x>10+i*68&&x<72+i*68&&y>440&&y<500){sel=i;return}var gx=Math.floor((x-20)/53),gy=Math.floor((y-140)/52);if(gx>=0&&gx<W&&gy>=0&&gy<H){var k=gy*W+gx;if(G[k]===sel)G[k]=-1;else if(G[k]<0){var ex=G.indexOf(sel);if(ex>=0)G[ex]=-1;G[k]=sel}MG.sfx(400,.03);return}if(y>510&&y<555){var ok=req[1]();if(ok){sc+=300;msg='客人满意';MG.sfx(900,.1)}else{msg='不太对';MG.sfx(150,.2)}msgT=1.1;this.ok=ok}},
  update:function(dt){if(msgT>0){msgT-=dt;if(msgT<=0&&this.ok){this.ok=0;lv++;if(lv>=3){this.score=sc;return h.end(true,'三位客人都满意')}for(var i=0;i<W*H;i++)G[i]=-1;req=RQ[lv]}}this.score=sc;if(h.t>360)return h.end(false,'时间到了')},
  draw:function(c){c.fillStyle='#e8dcc0';c.fillRect(0,40,360,520);MG.box(c,10,50,340,70,'#fff',10);MG.circ(c,40,85,16,'#c58cf0');c.fillStyle='#1b1b2b';c.font='600 12px system-ui';c.textAlign='left';var t='客人：'+req[0],ln='',y=76;for(var i=0;i<t.length;i++){if(c.measureText(ln+t[i]).width>270){c.fillText(ln,64,y);ln='';y+=18}ln+=t[i]}c.fillText(ln,64,y);
    for(var i=0;i<W*H;i++){var x=20+(i%W)*53,y2=140+Math.floor(i/W)*52;c.fillStyle=(i+Math.floor(i/W))%2?'#c9b890':'#d6c6a0';c.fillRect(x,y2,53,52);if(G[i]>=0){MG.box(c,x+6,y2+6,41,40,F[G[i]][1],6);MG.tx(c,F[G[i]][0],x+26,y2+32,12,'#fff')}}
    for(var i=0;i<5;i++){MG.box(c,10+i*68,440,62,60,sel===i?'#ffc857':'#c7b88a',10);MG.box(c,22+i*68,448,38,22,F[i][1],4);MG.tx(c,F[i][0],41+i*68,490,13,'#3a3020')}
    MG.box(c,100,510,160,44,'#3a7a4a',12);MG.tx(c,'完成',180,539,17,'#fff');if(msgT>0)MG.tx(c,msg,180,320,26,'#c0392b')}}}});
// ---------- 编曲 ----------
MG.reg({id:'beats',name:'小猫编曲',cat:'休闲',desc:'在格子里点出节奏，循环播放，和老师的曲子一模一样就过关。',how:'上面八个格子是老师的节奏，下面是你的。点格子打开或关上，点播放听一遍。和老师一样就点提交。',ctl:'',btns:['',''],make:function(h){
  var PAT=[[1,0,1,0,1,0,1,0],[1,0,0,1,0,1,0,0],[1,1,0,1,0,0,1,0],[1,0,1,1,0,1,1,0]],lv=0,mine=[0,0,0,0,0,0,0,0],play=0,step=0,tm=0,sc=0,msg='',msgT=0,tries=0;
  return{score:0,get hud(){return '第 '+(lv+1)+'/4 首'},
  down:function(x,y){if(msgT>0)return;if(y>330&&y<400){var i=Math.floor((x-20)/40);if(i>=0&&i<8){mine[i]^=1;MG.sfx(mine[i]?600:300,.04)}}else if(y>440&&y<490){if(x<180){play=1;step=0;tm=0;this.who=1}else{play=1;step=0;tm=0;this.who=0}}else if(y>500&&y<550){tries++;var ok=PAT[lv].every(function(v,i){return v===mine[i]});if(ok){sc+=Math.max(100,400-tries*80);msg='一模一样';MG.sfx(900,.1);this.ok=1}else{msg='还不一样';MG.sfx(150,.2);this.ok=0}msgT=1}},
  update:function(dt){msgT-=dt;if(play){tm+=dt;if(tm>=.32){tm=0;var p=this.who?PAT[lv]:mine;if(p[step])MG.sfx(this.who?800:600,.08);step++;if(step>=8){play=0}}}if(msgT<=0&&this.ok){this.ok=0;lv++;tries=0;mine=[0,0,0,0,0,0,0,0];if(lv>=4){this.score=sc;return h.end(true,'四首都编出来了')}}this.score=sc;if(h.t>360)return h.end(false,'时间到了')},
  draw:function(c){c.fillStyle='#2a1f3a';c.fillRect(0,40,360,520);MG.circ(c,50,110,22,'#9aa3b8');MG.tx(c,'老师',50,150,11,'#cfd8f5');MG.tx(c,'老师的节奏',210,86,12,'#9aa6cf');for(var i=0;i<8;i++){var on=PAT[lv][i],cur=play&&this.who&&step===i+1;MG.box(c,90+i*30,100,26,50,on?(cur?'#fff':'#ffc857'):'#3a3150',5)}
    MG.tx(c,'你的节奏',180,320,12,'#9aa6cf');for(var i=0;i<8;i++){var cur=play&&!this.who&&step===i+1;MG.box(c,20+i*40,330,36,70,mine[i]?(cur?'#fff':'#5adc6a'):'#3a3150',6)}
    MG.box(c,20,440,150,50,'#3a5a8a',12);MG.tx(c,'听老师',95,472,15,'#fff');MG.box(c,190,440,150,50,'#3a5a8a',12);MG.tx(c,'听我的',265,472,15,'#fff');MG.box(c,100,500,160,48,'#3a7a4a',12);MG.tx(c,'提交',180,531,17,'#fff');if(msgT>0)MG.tx(c,msg,180,290,24,'#ffc857')}}}});
// ---------- 装置搭建 ----------
MG.reg({id:'gadget',name:'球球机关',cat:'益智',desc:'放几块斜板，让球从上面滚到杯子里。',how:'点空地放一块斜板，点板子换方向，再点一次收回。点放球看球怎么走。每关能用的板子数有限。',ctl:'',btns:['',''],make:function(h){
  var LV=[{cup:[180,500],ob:[],n:2,sp:[180,70]},{cup:[300,500],ob:[[100,260,120,10]],n:3,sp:[100,70]},{cup:[60,500],ob:[[140,200,200,10],[20,340,160,10]],n:3,sp:[300,70]},{cup:[180,500],ob:[[0,240,150,10],[210,240,150,10],[60,380,240,10]],n:4,sp:[180,70]}],lv=0,L,pl=[],ball=null,drop=0,sc=0,msg='',msgT=0,tries=0;
  function set(){L=LV[lv];pl=[];ball=null;drop=0}set();
  function hitP(x,y){for(var i=0;i<pl.length;i++)if(Math.abs(x-pl[i].x)<30&&Math.abs(y-pl[i].y)<18)return i;return-1}
  return{score:0,get hud(){return '第 '+(lv+1)+'/4 关　板子 '+(L.n-pl.length)},
  down:function(x,y){if(msgT>0)return;if(y>520&&x>200){if(!ball){ball={x:L.sp[0],y:L.sp[1],vx:0,vy:0};tries++}return}if(y>520&&x<=200){pl=[];ball=null;return}if(ball)return;var k=hitP(x,y);if(k>=0){var p=pl[k];if(p.d===1){p.d=-1}else pl.splice(k,1);MG.sfx(400,.03);return}if(pl.length<L.n&&y>100&&y<500){pl.push({x:x,y:y,d:1});MG.sfx(500,.03)}},
  update:function(dt){msgT-=dt;if(ball){ball.vy+=420*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;if(ball.x<8||ball.x>352){ball.vx=-ball.vx*.6;ball.x=MG.cl(ball.x,8,352)}
    pl.forEach(function(p){if(Math.abs(ball.x-p.x)<32&&Math.abs(ball.y-(p.y+(ball.x-p.x)*(p.d===1?.45:-.45)))<8&&ball.vy>0){var ang=Math.atan(p.d*.45),sp=Math.hypot(ball.vx,ball.vy)*.8;ball.vx=Math.cos(ang)*Math.max(60,sp)*p.d;ball.vy=Math.sin(ang)*60;ball.y-=3}});
    L.ob.forEach(function(o){if(ball.x>o[0]&&ball.x<o[0]+o[2]&&ball.y>o[1]-6&&ball.y<o[1]+o[3]+6){ball.vy=-Math.abs(ball.vy)*.35;ball.y=o[1]-7;ball.vx*=.9}});
    if(Math.abs(ball.x-L.cup[0])<26&&ball.y>L.cup[1]-14&&ball.y<L.cup[1]+16){sc+=Math.max(100,400-tries*50);msg='进杯';msgT=1;MG.sfx(900,.1);ball=null;lv++;tries=0;if(lv>=4){this.score=sc;return h.end(true,'四关都过')}set()}else if(ball&&ball.y>580){ball=null;msg='没进';msgT=.8;MG.sfx(150,.1)}}this.score=sc;if(h.t>420)return h.end(false,'时间到了')},
  draw:function(c){c.fillStyle='#2a3a4a';c.fillRect(0,40,360,520);L.ob.forEach(function(o){MG.box(c,o[0],o[1],o[2],o[3],'#6a7a8a',3)});c.fillStyle='#9a5a2a';c.fillRect(L.cup[0]-26,L.cup[1],52,30);c.fillStyle='#3a1f0a';c.fillRect(L.cup[0]-20,L.cup[1],40,6);MG.tx(c,'杯子',L.cup[0],L.cup[1]+22,11,'#fff');MG.circ(c,L.sp[0],L.sp[1]-14,6,'#555');
    pl.forEach(function(p){c.strokeStyle='#ffc857';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(p.x-30,p.y-p.d*13);c.lineTo(p.x+30,p.y+p.d*13);c.stroke()});if(ball)MG.circ(c,ball.x,ball.y,8,'#fff');
    MG.box(c,10,525,170,32,'#3a4163',10);MG.tx(c,'清空',95,547,14,'#fff');MG.box(c,200,525,150,32,'#3a7a4a',10);MG.tx(c,'放球',275,547,14,'#fff');if(msgT>0)MG.tx(c,msg,180,300,24,'#ffc857')}}}});
// ---------- 打砖块 ----------
MG.reg({id:'breakout',name:'打砖块',cat:'反应',desc:'球拍接球，打光砖块，旁边有只小猫帮你接。',how:'摇杆左右移球拍。发球键把球打出去。小猫在左边帮你接球，球漏了掉一条命。三条命。',ctl:'stick+ab',btns:['发球','发球'],make:function(h){
  var PY=500,P={x:240,w:64},A={x:90,w:44},B={x:240,y:PY-14,vx:0,vy:0,on:true},br=[],lives=3,sc=0,msg='',msgT=0,combo=0;
  var COLS=['#e8715f','#ffa43c','#ffd34d','#7fd38d','#5aa9e6','#c58cf0'];
  for(var r=0;r<6;r++)for(var c=0;c<8;c++)br.push({x:12+c*42,y:80+r*22,w:40,h:20,hp:r<2?2:1,c:COLS[r]});
  function launch(){if(B.on){B.on=false;B.vx=MG.rnd(-90,90);B.vy=-260;MG.sfx(500,.05)}}
  return{score:0,get hud(){return '命 '+lives+'　砖 '+br.length},
  press:function(){launch()},
  update:function(dt){msgT-=dt;P.x=MG.cl(P.x+h.stick.x*320*dt,P.w/2+4,356-P.w/2);
    var tx=B.on?90:MG.cl(B.x-50,A.w/2+4,P.x-P.w/2-A.w/2-6);A.x+=MG.cl(tx-A.x,-170*dt,170*dt);A.x=MG.cl(A.x,A.w/2+4,P.x-P.w/2-A.w/2-6);
    if(B.on){B.x=P.x;B.y=PY-14;return}
    var n=Math.ceil(Math.hypot(B.vx,B.vy)*dt/6);for(var s=0;s<n;s++){B.x+=B.vx*dt/n;B.y+=B.vy*dt/n;
      if(B.x<6){B.x=6;B.vx=Math.abs(B.vx)}if(B.x>354){B.x=354;B.vx=-Math.abs(B.vx)}if(B.y<48){B.y=48;B.vy=Math.abs(B.vy)}
      [[P.x,P.w],[A.x,A.w]].forEach(function(p){if(B.vy>0&&B.y>PY-18&&B.y<PY-4&&Math.abs(B.x-p[0])<p[1]/2+6){var k=(B.x-p[0])/(p[1]/2);var sp=Math.min(460,Math.hypot(B.vx,B.vy)+6);B.vx=k*sp*.8;B.vy=-Math.sqrt(Math.max(1,sp*sp-B.vx*B.vx));B.y=PY-18;combo=0;MG.sfx(300,.04)}});
      for(var i=0;i<br.length;i++){var b=br[i];if(B.x>b.x-5&&B.x<b.x+b.w+5&&B.y>b.y-5&&B.y<b.y+b.h+5){var ox=Math.min(B.x-b.x+5,b.x+b.w+5-B.x),oy=Math.min(B.y-b.y+5,b.y+b.h+5-B.y);if(ox<oy)B.vx*=-1;else B.vy*=-1;b.hp--;if(b.hp<=0){br.splice(i,1);combo++;sc+=10*Math.min(5,combo);MG.sfx(600+combo*30,.04)}else MG.sfx(250,.03);break}}}
    if(B.y>580){lives--;combo=0;MG.sfx(100,.15);if(lives<=0)return h.end(false,'球都漏了，还剩 '+br.length+' 块');B.on=true;msg='再发一次';msgT=1}
    if(!br.length){this.score=sc+lives*100;return h.end(true,'砖都打光了')}
    this.score=sc},
  draw:function(c){c.fillStyle='#16203a';c.fillRect(0,40,360,520);br.forEach(function(b){MG.box(c,b.x,b.y,b.w,b.h,b.hp>1?'#9aa3b8':b.c,4)});
    MG.box(c,P.x-P.w/2,PY-6,P.w,10,'#ffb347',5);MG.box(c,A.x-A.w/2,PY-6,A.w,10,'#8fd3a0',5);MG.circ(c,A.x,PY+12,8,'#8fd3a0');MG.circ(c,P.x,PY+12,8,'#ffb347');MG.circ(c,B.x,B.y,6,'#fff');
    if(combo>2)MG.tx(c,combo+' 连',300,540,14,'#ffc857');if(msgT>0)MG.tx(c,msg,180,300,24,'#ffc857')}}}});

// ---------- 星际战机 ----------
MG.reg({id:'shooter',name:'星际战机',cat:'动作',desc:'飞机打五波敌机，僚机跟着你一起打。',how:'摇杆飞，按住开火键连射。炸弹键清掉屏幕上的子弹和小怪，冷却很长。第五波有大家伙。',ctl:'stick+ab',btns:['开火','炸弹'],make:function(h){
  var P={x:180,y:480,hp:5,inv:0,cd:0,bomb:0},W={x:140,y:500,cd:0},bl=[],eb=[],en=[],wave=0,rest=1.2,sp=[],msg='',msgT=0,sc=0,fx=[];
  var WV=[[['d',8]],[['d',6],['z',5]],[['z',6],['b',3]],[['d',8],['z',6],['b',4]],[['boss',1],['d',6]]];
  function nextW(){wave++;msg='第 '+wave+' 波';msgT=1.4;WV[wave-1].forEach(function(g){for(var i=0;i<g[1];i++)sp.push({t:i*.5+MG.rnd(0,1.5),k:g[0]})})}
  function mk(k){var T={d:{hp:2,s:70,c:'#7fc86a',r:12},z:{hp:2,s:60,c:'#e3a23c',r:12},b:{hp:6,s:40,c:'#a58cc7',r:16},boss:{hp:90,s:30,c:'#e8715f',r:34}}[k];return{k:k,x:k==='boss'?180:MG.rnd(30,330),y:50,hp:T.hp,mx:T.hp,s:T.s,c:T.c,r:T.r,t:MG.rnd(0,3),cd:MG.rnd(1,2.5),hurt:0}}
  return{score:0,get hud(){return '血 '+P.hp+'　第 '+wave+'/5 波'},
  update:function(dt){msgT-=dt;P.inv-=dt;P.cd-=dt;P.bomb-=dt;W.cd-=dt;P.x=MG.cl(P.x+h.stick.x*210*dt,14,346);P.y=MG.cl(P.y+h.stick.y*210*dt,80,540);
    W.x+=(P.x-34-W.x)*Math.min(1,dt*5);W.y+=(P.y+14-W.y)*Math.min(1,dt*5);
    if(h.a&&P.cd<=0){P.cd=.14;bl.push({x:P.x,y:P.y-14,vx:0,vy:-520,d:1})}
    if(W.cd<=0){W.cd=.35;bl.push({x:W.x,y:W.y-12,vx:0,vy:-480,d:1})}
    if(h.pb&&P.bomb<=0){P.bomb=14;eb=[];en.forEach(function(e){if(e.k!=='boss')e.hp-=3;else e.hp-=12;e.hurt=.2});fx.push({x:P.x,y:P.y,t:.5});MG.sfx(80,.3)}
    for(var i=sp.length-1;i>=0;i--){sp[i].t-=dt;if(sp[i].t<=0){en.push(mk(sp[i].k));sp.splice(i,1)}}
    for(var i=0;i<bl.length;i++){bl[i].y+=bl[i].vy*dt;bl[i].x+=bl[i].vx*dt}bl=bl.filter(function(b){return b.y>40});
    for(var i=0;i<en.length;i++){var e=en[i];e.t+=dt;e.hurt-=dt;e.cd-=dt;
      if(e.k==='boss'){e.x=180+Math.sin(e.t*.7)*110;if(e.y<110)e.y+=30*dt;if(e.cd<=0){e.cd=.9;for(var a=-2;a<=2;a++)eb.push({x:e.x,y:e.y+20,vx:a*45,vy:150})}}
      else{e.y+=e.s*dt;if(e.k==='z')e.x+=Math.sin(e.t*3)*70*dt;if(e.k==='b'&&e.cd<=0){e.cd=1.6;eb.push({x:e.x,y:e.y+10,vx:(P.x-e.x)*.4,vy:130})}else if(e.k==='d'&&e.cd<=0){e.cd=2.4;eb.push({x:e.x,y:e.y+10,vx:0,vy:140})}}
      for(var j=0;j<bl.length;j++){var b=bl[j];if(Math.abs(b.x-e.x)<e.r+3&&Math.abs(b.y-e.y)<e.r+3){e.hp-=b.d;e.hurt=.08;b.y=-999}}
      if(P.inv<=0&&Math.hypot(e.x-P.x,e.y-P.y)<e.r+9&&e.k!=='boss'){P.hp--;P.inv=1.2;e.hp=0;MG.sfx(100,.12)}}
    for(var i=0;i<eb.length;i++){eb[i].x+=eb[i].vx*dt;eb[i].y+=eb[i].vy*dt;if(P.inv<=0&&Math.hypot(eb[i].x-P.x,eb[i].y-P.y)<9){eb[i].y=999;P.hp--;P.inv=1.2;MG.sfx(100,.12)}}
    eb=eb.filter(function(b){return b.y<580&&b.x>-10&&b.x<370});
    for(var i=en.length-1;i>=0;i--){var e=en[i];if(e.hp<=0){sc+=e.k==='boss'?1000:e.k==='b'?60:20;fx.push({x:e.x,y:e.y,t:.4});en.splice(i,1);MG.sfx(200,.06)}else if(e.y>600)en.splice(i,1)}
    for(var i=fx.length-1;i>=0;i--){fx[i].t-=dt;if(fx[i].t<=0)fx.splice(i,1)}
    if(P.hp<=0)return h.end(false,'被打下来了，第 '+wave+' 波');
    if(!en.length&&!sp.length){if(wave>=5){this.score=sc+P.hp*100;return h.end(true,'五波都打完了')}rest-=dt;if(rest<=0){rest=1.6;nextW()}}
    this.score=sc},
  draw:function(c){c.fillStyle='#0a0d22';c.fillRect(0,40,360,520);for(var i=0;i<40;i++){c.fillStyle='#fff8';c.fillRect((i*97)%360,((i*53+h.t*40*(1+i%3))%520)+40,1.5,1.5)}
    for(var i=0;i<en.length;i++){var e=en[i];c.save();c.translate(e.x,e.y);MG.circ(c,0,0,e.r,e.hurt>0?'#fff':e.c);MG.box(c,-e.r-4,-3,e.r*2+8,6,e.hurt>0?'#fff':e.c,3);c.restore();if(e.mx>5)MG.bar(c,e.x-24,e.y-e.r-10,48,5,e.hp/e.mx,'#e8715f')}
    c.fillStyle='#ffe27a';bl.forEach(function(b){c.fillRect(b.x-1.5,b.y-6,3,10)});eb.forEach(function(b){MG.circ(c,b.x,b.y,4,'#ff6b6b')});
    function ship(x,y,col,s){c.fillStyle=col;c.beginPath();c.moveTo(x,y-14*s);c.lineTo(x+12*s,y+10*s);c.lineTo(x,y+4*s);c.lineTo(x-12*s,y+10*s);c.fill()}
    ship(W.x,W.y,'#8fd3a0',.8);c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;ship(P.x,P.y,'#ffb347',1);c.globalAlpha=1;
    for(var i=0;i<fx.length;i++){c.globalAlpha=fx[i].t*2;MG.circ(c,fx[i].x,fx[i].y,70*(.5-fx[i].t)+10,'#ffb347');c.globalAlpha=1}
    MG.bar(c,12,540,80,6,1-Math.max(0,P.bomb)/14,'#5aa9e6');if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});

// ---------- 飞鸟穿管 ----------
MG.reg({id:'flappy',name:'飞鸟穿管',cat:'反应',desc:'点一下飞一下，和另一只鸟比谁先穿过二十根管子。',how:'点屏幕或按拍翅键拍一下翅膀，穿过管子中间的缝。撞了管子或地面就掉下去，另一只鸟也会撞。先穿过二十根赢。',ctl:'ab',btns:['拍','拍'],make:function(h){
  var GY=520,GAP=118,PX=110,me={y:280,v:0,n:0,dead:0},rv={y:280,v:0,n:0,dead:0,off:0},pipes=[],sc=0,t0=0,msg='';
  function mkp(i){return{x:420+i*170,gy:MG.rnd(140,GY-GAP-60),id:i}}
  for(var i=0;i<24;i++)pipes.push(mkp(i));
  function flap(){if(me.dead<=0){me.v=-300;MG.sfx(600,.03)}}
  return{score:0,get hud(){return '你 '+me.n+'　对手 '+rv.n+'　目标 20'},
  press:function(){flap()},down:function(){flap()},
  update:function(dt){t0+=dt;var sp=95+Math.min(40,t0*1.2);
    pipes.forEach(function(p){p.x-=sp*dt});
    [me,rv].forEach(function(b,k){if(b.dead>0){b.dead-=dt;if(b.dead<=0){b.y=280;b.v=0}else{return}}
      if(k===1){var nx=pipes.filter(function(p){return p.x+30>PX-12})[0];if(nx){var tg=nx.gy+GAP/2+rv.off;if(b.y>tg+6&&b.v>-40)b.v=-300;}if(Math.random()<dt*.35)rv.off=MG.rnd(-30,30)}
      b.v+=900*dt;b.y+=b.v*dt;
      var hit=b.y>GY-10||b.y<45;pipes.forEach(function(p){if(PX+10>p.x&&PX-10<p.x+54&&(b.y-10<p.gy||b.y+10>p.gy+GAP))hit=true;
        if(!p['p'+k]&&p.x+54<PX-10){p['p'+k]=1;b.n++;if(k===0){sc+=10;MG.sfx(800,.04)}}});
      if(hit){b.dead=1.2;b.n=Math.max(0,b.n-2);if(k===0)MG.sfx(100,.15);msg=k?'对手撞了':'撞了'}});
    if(me.n>=20){this.score=sc+300;return h.end(true,'先穿过二十根')}if(rv.n>=20)return h.end(false,'对手先穿过二十根');
    this.score=sc},
  draw:function(c){c.fillStyle='#8fd0ff';c.fillRect(0,40,360,520);c.fillStyle='#e8d3a5';c.fillRect(0,GY,360,60);c.fillStyle='#5cbf4a';c.fillRect(0,GY,360,10);
    pipes.forEach(function(p){if(p.x>-60&&p.x<380){MG.box(c,p.x,40,54,p.gy-40,'#4caf50',4);MG.box(c,p.x-4,p.gy-18,62,18,'#66bb6a',4);MG.box(c,p.x,p.gy+GAP,54,GY-p.gy-GAP,'#4caf50',4);MG.box(c,p.x-4,p.gy+GAP,62,18,'#66bb6a',4)}});
    function bird(b,col,lab){var a=b.dead>0?1.5:MG.cl(b.v/500,-.5,.9);c.save();c.translate(PX+(lab?-26:0),b.y);c.rotate(a);MG.circ(c,0,0,12,col);MG.circ(c,5,-3,3,'#fff');MG.circ(c,6,-3,1.5,'#222');c.fillStyle='#ff9b3c';c.beginPath();c.moveTo(10,0);c.lineTo(18,3);c.lineTo(10,5);c.fill();c.restore()}
    c.globalAlpha=.8;bird(rv,'#8fd3a0',1);c.globalAlpha=1;bird(me,'#ffb347',0);MG.tx(c,'对手',PX-26,rv.y-20,11,'#1b3a1a');
    if(me.dead>0)MG.tx(c,'撞了，-2',180,300,22,'#e8715f')}}}});

// ---------- 乒乓对战 ----------
MG.reg({id:'pong',name:'乒乓对战',cat:'打斗',desc:'和对面的猫打乒乓，先得五分。',how:'摇杆左右移球拍。扣杀键能把球打得更快，冷却两秒。球过了线就丢一分。裁判猫在旁边报分。',ctl:'stick+ab',btns:['扣杀','扣杀'],make:function(h){
  var P={x:180,s:0},E={x:180,s:0,tg:180,err:0},B={x:180,y:300,vx:0,vy:0},ps=0,es=0,serve=1.2,smash=0,smT=0,rl='开球',rt=1.5,rally=0;
  function reset(dir){B.x=180;B.y=300;B.vx=0;B.vy=0;serve=1;B.dir=dir;rally=0}
  reset(1);
  return{score:0,get hud(){return '你 '+ps+'　对手 '+es},
  update:function(dt){rt-=dt;smash-=dt;smT-=dt;P.x=MG.cl(P.x+h.stick.x*300*dt,36,324);
    if(h.pa&&smash<=0){smash=2;smT=.4;MG.sfx(150,.1)}
    var sp=170+rally*8;E.err-=dt;if(E.err<=0){E.err=.5;E.tg=B.x+MG.rnd(-24,24)}if(B.vy<0||Math.abs(B.y-120)<260)E.x+=MG.cl(E.tg-E.x,-sp*dt,sp*dt);E.x=MG.cl(E.x,36,324);
    if(serve>0){serve-=dt;if(serve<=0){B.vy=B.dir*230;B.vx=MG.rnd(-90,90)}return}
    B.x+=B.vx*dt;B.y+=B.vy*dt;if(B.x<8||B.x>352){B.vx*=-1;B.x=MG.cl(B.x,8,352)}
    if(B.vy>0&&B.y>=484&&B.y<=500&&Math.abs(B.x-P.x)<40){var k=(B.x-P.x)/40,spd=Math.hypot(B.vx,B.vy)*(smT>0?1.5:1.05);B.vx=k*spd*.7;B.vy=-Math.sqrt(Math.max(1,Math.min(spd,620)**2-B.vx*B.vx));B.y=484;rally++;MG.sfx(350,.05)}
    if(B.vy<0&&B.y<=100&&B.y>=84&&Math.abs(B.x-E.x)<40){var k=(B.x-E.x)/40,spd=Math.hypot(B.vx,B.vy)*1.04;B.vx=k*spd*.7;B.vy=Math.sqrt(Math.max(1,Math.min(spd,600)**2-B.vx*B.vx));B.y=100;rally++;MG.sfx(300,.05)}
    if(B.y>560){es++;rl='对手得分';rt=1.2;MG.sfx(100,.15);reset(1)}else if(B.y<40){ps++;rl='你得分';rt=1.2;MG.sfx(800,.1);reset(-1)}
    if(ps>=5){this.score=ps*100+(5-es)*60+rally*5;return h.end(true,ps+' 比 '+es+' 赢了')}if(es>=5)return h.end(false,ps+' 比 '+es+' 输了');
    this.score=ps*100},
  draw:function(c){c.fillStyle='#14352a';c.fillRect(0,40,360,520);c.strokeStyle='#ffffff55';c.lineWidth=2;c.setLineDash([8,8]);c.beginPath();c.moveTo(0,300);c.lineTo(360,300);c.stroke();c.setLineDash([]);c.strokeRect(2,42,356,516);
    MG.box(c,E.x-40,84,80,12,'#8fd3a0',6);MG.circ(c,E.x,70,12,'#8fd3a0');MG.box(c,P.x-40,500,80,12,smT>0?'#fff':'#ffb347',6);MG.circ(c,P.x,528,12,'#ffb347');MG.circ(c,B.x,B.y,7,'#fff');
    MG.circ(c,326,300,11,'#cfd8f5');MG.tx(c,'裁判',326,330,11,'#cfd8f5');if(rt>0)MG.tx(c,rl,180,260,26,'#ffc857');MG.bar(c,12,545,70,6,1-Math.max(0,smash)/2,'#5aa9e6')}}}});

// ---------- 打地鼠 ----------
MG.reg({id:'whack',name:'打地鼠',cat:'反应',desc:'农场里地鼠乱钻，农夫猫在边上指挥。',how:'点冒头的地鼠得分，别点炸弹和兔子。金色地鼠三分。六十秒内打够三十分。',ctl:'',btns:['',''],make:function(h){
  var H=[],sc=0,T0=60,GOAL=30,spT=0,msg='',msgT=0,says='快打！',saysT=0,miss=0;
  for(var r=0;r<3;r++)for(var c=0;c<3;c++)H.push({x:70+c*110,y:170+r*115,k:0,t:0,hit:0});
  return{score:0,get hud(){return '分 '+sc+'/'+GOAL+'　'+Math.max(0,Math.ceil(T0-h.t))+' 秒'},
  down:function(x,y){for(var i=0;i<H.length;i++){var o=H[i];if(o.k&&!o.hit&&Math.hypot(x-o.x,y-o.y+10)<44){o.hit=.3;if(o.k===1||o.k===4){sc+=o.k===4?3:1;MG.sfx(600,.05);says='好！';saysT=.8}else{sc=Math.max(0,sc-3);says=o.k===2?'别打兔子！':'炸了！';saysT=1;MG.sfx(80,.2)}return}}miss++},
  update:function(dt){msgT-=dt;saysT-=dt;spT-=dt;if(spT<=0){spT=Math.max(.35,.85-h.t*.01);var f=H.filter(function(o){return !o.k});if(f.length){var o=f[MG.ri(f.length)],r=Math.random();o.k=r<.62?1:r<.74?4:r<.88?2:3;o.t=MG.rnd(.8,1.5);o.hit=0}}
    for(var i=0;i<H.length;i++){var o=H[i];if(o.k){o.t-=dt;if(o.hit>0){o.hit-=dt;if(o.hit<=0)o.k=0}else if(o.t<=0)o.k=0}}
    if(sc>=GOAL){this.score=sc*10+Math.round((T0-h.t)*5);return h.end(true,'打够 '+sc+' 分')}
    if(h.t>=T0){this.score=sc*10;return h.end(false,'时间到，只有 '+sc+' 分')}this.score=sc*10},
  draw:function(c){c.fillStyle='#8fcf7a';c.fillRect(0,40,360,520);c.fillStyle='#7fbf6a';for(var i=0;i<10;i++)c.fillRect((i*71)%330,60+(i*83)%450,40,6);
    for(var i=0;i<H.length;i++){var o=H[i];c.fillStyle='#4a3020';c.beginPath();c.ellipse(o.x,o.y+12,40,16,0,0,6.3);c.fill();
      if(o.k){var up=o.hit>0?.3:Math.min(1,(1.4-o.t)*5,1);c.save();c.beginPath();c.rect(o.x-45,o.y-60,90,72);c.clip();var yy=o.y+14-34*up;
        var col=o.k===4?'#ffd34d':o.k===2?'#fff':o.k===3?'#333':'#a0734a';if(o.k===3){MG.circ(c,o.x,yy,20,'#222');c.fillStyle='#ffb347';c.fillRect(o.x-2,yy-28,4,10)}else{MG.circ(c,o.x,yy,22,col);if(o.k===2){MG.box(c,o.x-14,yy-48,8,30,'#fff',4);MG.box(c,o.x+6,yy-48,8,30,'#fff',4)}c.fillStyle='#222';c.fillRect(o.x-9,yy-5,4,5);c.fillRect(o.x+5,yy-5,4,5);MG.circ(c,o.x,yy+6,4,'#e8715f')}c.restore();c.fillStyle='#4a3020';c.beginPath();c.ellipse(o.x,o.y+16,40,12,0,0,3.14);c.fill()}}
    MG.circ(c,30,100,13,'#ffb347');MG.box(c,20,112,20,24,'#6a8fc0',4);MG.tx(c,'农夫',30,150,11,'#1b3a1a');if(saysT>0)MG.box(c,50,76,100,24,'#fff',7),MG.tx(c,says,100,93,13,'#1b1b2b')}}}});

// ---------- 躲避球 ----------
MG.reg({id:'dball',name:'躲避球',cat:'打斗',desc:'三个对手扔球，你和队友接球扔回去。',how:'摇杆移动躲球。球快到身上时按接球键能接住，接住后再按扔回去，打中对手掉血。队友也会扔。三条命。',ctl:'stick+ab',btns:['接/扔','冲'],make:function(h){
  var P={x:180,y:470,hp:3,inv:0,hold:false,catchT:0,dash:0,dcd:0},T={x:100,y:500,cd:2},E=[],ball=[],sc=0,msg='',msgT=0;
  for(var i=0;i<3;i++)E.push({x:80+i*100,y:100,hp:3,cd:MG.rnd(1,3),hurt:0,dx:1});
  function throwAt(f,tx,ty,own,sp){var d=Math.hypot(tx-f.x,ty-f.y)||1;ball.push({x:f.x,y:f.y,vx:(tx-f.x)/d*sp,vy:(ty-f.y)/d*sp,own:own,l:3})}
  return{score:0,get hud(){return '血 '+P.hp+'　对手 '+E.filter(function(e){return e.hp>0}).length+' 个'},
  update:function(dt){msgT-=dt;P.inv-=dt;P.catchT-=dt;P.dash-=dt;P.dcd-=dt;var sp=P.dash>0?420:150;P.x=MG.cl(P.x+h.stick.x*sp*dt,16,344);P.y=MG.cl(P.y+h.stick.y*sp*dt,330,540);
    if(h.pb&&P.dcd<=0){P.dash=.15;P.dcd=1.2;P.inv=Math.max(P.inv,.2)}
    if(h.pa){if(P.hold){var tg=E.filter(function(e){return e.hp>0}).sort(function(a,b){return Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y)})[0];if(tg){throwAt(P,tg.x,tg.y,'p',360);P.hold=false;MG.sfx(400,.05)}}else{P.catchT=.3}}
    T.x+=Math.sin(h.t*1.2)*60*dt;T.cd-=dt;if(T.cd<=0){T.cd=3;var tg=E.filter(function(e){return e.hp>0})[0];if(tg)throwAt(T,tg.x,tg.y,'t',300)}
    E.forEach(function(e){if(e.hp<=0)return;e.hurt-=dt;e.x+=e.dx*45*dt;if(e.x<30||e.x>330)e.dx*=-1;e.cd-=dt;if(e.cd<=0){e.cd=MG.rnd(1.8,3.2)-Math.min(.8,h.t*.01);throwAt(e,P.x+MG.rnd(-20,20),P.y,'e',MG.rnd(190,250))}});
    ball.forEach(function(b){b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;if(b.x<5||b.x>355)b.vx*=-1;
      if(b.own==='e'){var d=Math.hypot(b.x-P.x,b.y-P.y);if(d<22){if(P.catchT>0&&!P.hold){P.hold=true;b.l=0;MG.sfx(700,.06);msg='接住了';msgT=.7}else if(P.inv<=0){P.hp--;P.inv=1;b.l=0;MG.sfx(100,.12)}}}
      else E.forEach(function(e){if(e.hp>0&&Math.hypot(b.x-e.x,b.y-e.y)<22){e.hp-=b.own==='p'?2:1;e.hurt=.2;b.l=0;sc+=b.own==='p'?60:20;MG.sfx(220,.08)}})});
    ball=ball.filter(function(b){return b.l>0&&b.y>20&&b.y<590});
    if(P.hp<=0)return h.end(false,'被打出局');if(E.every(function(e){return e.hp<=0})){this.score=sc+P.hp*100+200;return h.end(true,'对手全出局')}
    this.score=sc},
  draw:function(c){c.fillStyle='#d9b58a';c.fillRect(0,40,360,520);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(6,46,348,508);c.beginPath();c.moveTo(6,300);c.lineTo(354,300);c.stroke();
    E.forEach(function(e){if(e.hp<=0)return;MG.circ(c,e.x,e.y,15,e.hurt>0?'#fff':'#c58cf0');MG.bar(c,e.x-14,e.y-26,28,4,e.hp/3,'#e8715f')});
    MG.circ(c,T.x,T.y,13,'#8fd3a0');MG.tx(c,'队友',T.x,T.y-20,11,'#1b3a1a');
    ball.forEach(function(b){MG.circ(c,b.x,b.y,8,b.own==='e'?'#e8715f':'#fff')});
    c.globalAlpha=P.inv>0&&Math.floor(h.t*20)%2?.4:1;MG.circ(c,P.x,P.y,14,'#ffb347');if(P.hold)MG.circ(c,P.x+12,P.y-8,7,'#fff');if(P.catchT>0){c.strokeStyle='#ffd34d';c.lineWidth=3;c.beginPath();c.arc(P.x,P.y,22,0,6.3);c.stroke()}c.globalAlpha=1;
    if(msgT>0)MG.tx(c,msg,180,260,22,'#ffc857')}}}});
// ---------- 扫雷 ----------
MG.reg({id:'mine',name:'扫雷',cat:'益智',desc:'翻开所有没雷的格子，工兵猫能帮你看一格。',how:'点格子翻开，数字是周围有几颗雷。点下面的插旗再点格子，标出雷。工兵猫每局能帮你翻开三个安全的格子。',ctl:'',btns:['',''],make:function(h){
  var W=9,H=11,S=36,OX=18,OY=70,N=13,G=[],first=true,flag=false,hints=3,msg='',msgT=0,t0=0,done=0,say='小心点。';
  function init(){G=[];for(var y=0;y<H;y++){G[y]=[];for(var x=0;x<W;x++)G[y][x]={m:0,o:0,f:0,n:0}}}
  init();
  function nb(x,y,f){for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;var a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<W&&b<H)f(a,b)}}
  function place(sx,sy){var k=0;while(k<N){var x=MG.ri(W),y=MG.ri(H);if(G[y][x].m||(Math.abs(x-sx)<2&&Math.abs(y-sy)<2))continue;G[y][x].m=1;k++}for(var y=0;y<H;y++)for(var x=0;x<W;x++){var c=0;nb(x,y,function(a,b){c+=G[b][a].m});G[y][x].n=c}}
  function open(x,y){var c=G[y][x];if(c.o||c.f)return;c.o=1;done++;if(c.m)return;if(c.n===0)nb(x,y,function(a,b){open(a,b)})}
  var over=0;
  return{score:0,get hud(){return '雷 '+N+'　提示 '+hints},
  down:function(x,y){if(over)return;if(y>490&&y<540){if(x>20&&x<170)flag=!flag;else if(x>190&&x<340&&hints>0){var cs=[];for(var yy=0;yy<H;yy++)for(var xx=0;xx<W;xx++)if(!G[yy][xx].m&&!G[yy][xx].o)cs.push([xx,yy]);if(cs.length&&!first){var c=cs[MG.ri(cs.length)];hints--;open(c[0],c[1]);say='这格没雷。';MG.sfx(700,.05)}else say='先翻一格再问我。'}return}
    var gx=Math.floor((x-OX)/S),gy=Math.floor((y-OY)/S);if(gx<0||gy<0||gx>=W||gy>=H)return;var c=G[gy][gx];
    if(flag){if(!c.o){c.f=!c.f;MG.sfx(300,.03)}return}if(c.f)return;
    if(first){first=false;place(gx,gy)}
    if(c.o&&c.n>0){var fl=0;nb(gx,gy,function(a,b){fl+=G[b][a].f?1:0});if(fl===c.n)nb(gx,gy,function(a,b){if(!G[b][a].f)open(a,b)})}else open(gx,gy);MG.sfx(400,.03);
    for(var yy=0;yy<H;yy++)for(var xx=0;xx<W;xx++)if(G[yy][xx].o&&G[yy][xx].m)over=-1},
  update:function(dt){if(!first)t0+=dt;if(over===-1){over=-2;MG.sfx(80,.3);return h.end(false,'踩到雷了，用了 '+Math.round(t0)+' 秒')}
    var left=0;for(var y=0;y<H;y++)for(var x=0;x<W;x++)if(!G[y][x].m&&!G[y][x].o)left++;
    if(!first&&left===0&&!over){over=1;this.score=Math.max(100,1500-Math.round(t0)*8)+hints*100;return h.end(true,'清完了，用了 '+Math.round(t0)+' 秒')}
    this.score=Math.max(0,done*5)},
  draw:function(c){c.fillStyle='#2a2f45';c.fillRect(0,40,360,520);var CO=['','#5aa9e6','#7fd38d','#e8715f','#c58cf0','#ffa43c','#5ad1e6','#fff','#aaa'];
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){var g=G[y][x],px=OX+x*S,py=OY+y*S;MG.box(c,px+1,py+1,S-2,S-2,g.o?(g.m?'#e8715f':'#3a4163'):'#6a76a8',5);
      if(g.o&&!g.m&&g.n)MG.tx(c,String(g.n),px+S/2,py+S/2+6,18,CO[g.n]);if(g.o&&g.m)MG.circ(c,px+S/2,py+S/2,9,'#222');if(g.f&&!g.o){c.fillStyle='#ffd34d';c.beginPath();c.moveTo(px+13,py+8);c.lineTo(px+27,py+14);c.lineTo(px+13,py+20);c.fill();c.fillRect(px+12,py+8,2,20)}}
    MG.box(c,20,495,150,40,flag?'#ffd34d':'#3a4163',10);MG.tx(c,flag?'插旗中':'插旗',95,521,15,flag?'#1b1b2b':'#fff');MG.box(c,190,495,150,40,hints?'#3a6a4a':'#3a4163',10);MG.tx(c,'问工兵猫',265,521,15,'#fff');
    MG.circ(c,330,56,10,'#8fd3a0');MG.box(c,60,44,200,20,'#fff',6);MG.tx(c,say,160,59,13,'#1b1b2b')}}}});

// ---------- 2048 对战 ----------
MG.reg({id:'g2048',name:'2048 对战',cat:'益智',desc:'合出 512，旁边有只猫也在合，谁先到谁赢。',how:'手指在屏幕上滑动，或用方向键。相同的数字撞在一起会合并。对手猫在右上小棋盘上自己玩。',ctl:'',btns:['',''],make:function(h){
  function mk(){var g=[];for(var i=0;i<4;i++)g.push([0,0,0,0]);add(g);add(g);return g}
  function add(g){var e=[];for(var y=0;y<4;y++)for(var x=0;x<4;x++)if(!g[y][x])e.push([x,y]);if(!e.length)return;var c=e[MG.ri(e.length)];g[c[1]][c[0]]=Math.random()<.9?2:4}
  function slide(g,d){var moved=0,gain=0,r=d===0||d===1;for(var i=0;i<4;i++){var line=[];for(var j=0;j<4;j++){var x=d<2?(d===0?j:3-j):i,y=d<2?i:(d===2?j:3-j);line.push(g[y][x])}var t=line.filter(function(v){return v}),o=[];for(var j=0;j<t.length;j++){if(t[j+1]===t[j]){o.push(t[j]*2);gain+=t[j]*2;j++}else o.push(t[j])}while(o.length<4)o.push(0);for(var j=0;j<4;j++){var x=d<2?(d===0?j:3-j):i,y=d<2?i:(d===2?j:3-j);if(g[y][x]!==o[j])moved=1;g[y][x]=o[j]}}return moved?gain:-1}
  var A=mk(),B=mk(),as=0,bs=0,bt=1,best=0,msg='',tx0=0,ty0=0,drag=false;
  function maxv(g){var m=0;g.forEach(function(r){r.forEach(function(v){m=Math.max(m,v)})});return m}
  function aiMove(){var bd=-1,bv=-1;for(var d=0;d<4;d++){var cp=B.map(function(r){return r.slice()});var g=slide(cp,d);if(g<0)continue;var e=0;cp.forEach(function(r){r.forEach(function(v){if(!v)e++})});var v=g+e*4+(d===1||d===3?3:0)+Math.random()*6;if(v>bv){bv=v;bd=d}}if(bd<0)return false;var g=slide(B,bd);bs+=g;add(B);return true}
  function go(d){var g=slide(A,d);if(g<0)return;as+=g;add(A);MG.sfx(300,.03)}
  var KEYMAP={arrowleft:0,arrowup:2,arrowright:1,arrowdown:3,a:0,w:2,d:1,s:3};
  return{score:0,get hud(){return '你 '+maxv(A)+'　对手 '+maxv(B)},
  key:function(k,dn){if(dn&&KEYMAP[k]!==undefined)go(KEYMAP[k])},
  down:function(x,y){tx0=x;ty0=y;drag=true},up:function(x,y){if(!drag)return;drag=false;var dx=x-tx0,dy=y-ty0;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;if(Math.abs(dx)>Math.abs(dy))go(dx>0?1:0);else go(dy>0?3:2)},
  update:function(dt){bt-=dt;if(bt<=0){bt=Math.max(.45,1.1-h.t*.004);if(!aiMove())bt=3}
    var a=maxv(A),b=maxv(B);var stuck=function(g){for(var d=0;d<4;d++){var cp=g.map(function(r){return r.slice()});if(slide(cp,d)>=0)return false}return true};
    if(a>=512){this.score=as+500;return h.end(true,'先合出 512')}if(b>=512)return h.end(false,'对手先合出 512');
    if(stuck(A))return h.end(false,'没地方走了，最大 '+a);this.score=as},
  draw:function(c){c.fillStyle='#2b2438';c.fillRect(0,40,360,520);var CS={0:'#3a3350',2:'#eee4da',4:'#ede0c8',8:'#f2b179',16:'#f59563',32:'#f67c5f',64:'#f65e3b',128:'#edcf72',256:'#edcc61',512:'#edc850'};
    function bd(g,ox,oy,s){MG.box(c,ox-4,oy-4,s*4+8,s*4+8,'#4a4166',8);for(var y=0;y<4;y++)for(var x=0;x<4;x++){var v=g[y][x];MG.box(c,ox+x*s+2,oy+y*s+2,s-4,s-4,CS[v]||'#edc22e',6);if(v)MG.tx(c,String(v),ox+x*s+s/2,oy+y*s+s/2+s*.12,v>=128?s*.3:s*.38,v<8?'#776e65':'#fff')}}
    bd(A,30,230,75);MG.tx(c,'你',100,215,14,'#ffb347');bd(B,236,70,28);MG.tx(c,'对手',290,64,13,'#8fd3a0');MG.circ(c,200,100,12,'#8fd3a0');MG.tx(c,'分 '+bs,290,205,12,'#cfd8f5');MG.tx(c,'分 '+as,100,555,13,'#cfd8f5');MG.tx(c,'滑动屏幕',260,400,14,'#7a7a9a')}}}});

// ---------- 翻牌对战 ----------
MG.reg({id:'memory',name:'翻牌对战',cat:'益智',desc:'翻牌配对，和对面的猫轮流翻，谁配得多谁赢。',how:'轮到你时点两张牌，一样就拿走再翻一次，不一样就盖回去换对手。对手会记住翻过的牌，但不是每张都记得。',ctl:'',btns:['',''],make:function(h){
  var N=20,SYM=['鱼','球','星','月','花','叶','心','云','雨','雪'],cards=[],sel=[],turn=0,pm=0,em=0,mem={},wait=0,msg='',msgT=0,seq=[],say='';
  for(var i=0;i<10;i++){cards.push({s:i,o:0,g:0},{s:i,o:0,g:0})}cards.sort(function(){return Math.random()-.5});
  function pos(i){return{x:20+(i%4)*84,y:90+Math.floor(i/4)*84}}
  function flip(i,who){var c=cards[i];c.o=1;sel.push(i);if(!mem[i]||Math.random()<.55)mem[i]=c.s;MG.sfx(300+c.s*30,.05)}
  function resolve(){var a=cards[sel[0]],b=cards[sel[1]],who=turn;if(a.s===b.s){a.g=b.g=1;if(who===0)pm++;else em++;MG.sfx(800,.1);say=who?'对手配上了':'配上了';delete mem[sel[0]];delete mem[sel[1]]}else{a.o=b.o=0;turn=1-turn;say=''}sel=[];wait=.3}
  function aiPick(){var open=cards.map(function(c,i){return i}).filter(function(i){return !cards[i].g&&!cards[i].o});var first=sel.length===0;
    if(first){var ks=Object.keys(mem),pair=null;ks.forEach(function(a){ks.forEach(function(b){if(a!==b&&mem[a]===mem[b]&&!cards[a].g&&!cards[b].g&&!pair)pair=[+a,+b]})});if(pair&&Math.random()<.7)return pair[0];var unk=open.filter(function(i){return !(i in mem)});return unk.length?unk[MG.ri(unk.length)]:open[MG.ri(open.length)]}
    var m=mem[sel[0]];if(m!==undefined){for(var k in mem)if(+k!==sel[0]&&mem[k]===m&&!cards[k].g&&Math.random()<.7)return +k}var unk=open.filter(function(i){return !(i in mem)&&i!==sel[0]});var op=open.filter(function(i){return i!==sel[0]});return unk.length?unk[MG.ri(unk.length)]:op[MG.ri(op.length)]}
  var at=.8;
  return{score:0,get hud(){return '你 '+pm+'　对手 '+em},
  down:function(x,y){if(turn!==0||wait>0||sel.length>=2)return;for(var i=0;i<N;i++){var p=pos(i);if(x>p.x&&x<p.x+76&&y>p.y&&y<p.y+76&&!cards[i].o&&!cards[i].g){flip(i,0);if(sel.length===2)wait=.8;return}}},
  update:function(dt){if(wait>0){wait-=dt;if(wait<=0&&sel.length===2)resolve();return}
    if(turn===1){at-=dt;if(at<=0){at=.7;var i=aiPick();if(i!==undefined){flip(i,1);if(sel.length===2)wait=.9}}}
    if(pm+em===10){this.score=pm*150+(pm>em?300:0);return h.end(pm>em,pm+' 比 '+em+(pm>em?' 赢了':pm===em?' 平局':' 输了'))}
    this.score=pm*150},
  draw:function(c){c.fillStyle='#24304a';c.fillRect(0,40,360,520);
    for(var i=0;i<N;i++){var p=pos(i),k=cards[i];if(k.g){c.globalAlpha=.25}MG.box(c,p.x,p.y,76,76,k.o||k.g?'#fff':'#6a76a8',10);if(k.o||k.g)MG.tx(c,SYM[k.s],p.x+38,p.y+50,30,'#1b1b2b');else MG.tx(c,'?',p.x+38,p.y+48,26,'#cfd8f5');c.globalAlpha=1}
    MG.box(c,20,520,150,28,turn===0?'#ffb347':'#3a4163',8);MG.tx(c,'你的回合',95,540,14,turn===0?'#1b1b2b':'#9aa6cf');MG.box(c,190,520,150,28,turn===1?'#8fd3a0':'#3a4163',8);MG.tx(c,'对手的回合',265,540,14,turn===1?'#1b1b2b':'#9aa6cf');
    if(say)MG.tx(c,say,180,70,16,'#ffc857')}}}});

// ---------- 守家塔防 ----------
MG.reg({id:'tdef',name:'守家塔防',cat:'动作',desc:'沿路造箭塔，挡住六波怪，商人猫定时给钱。',how:'点路边的空位造箭塔，要花钱。再点已有的塔升级。怪走到终点会扣命。商人猫每隔一会儿送一笔钱。',ctl:'',btns:['',''],make:function(h){
  var PATH=[[0,150],[260,150],[260,260],[80,260],[80,390],[360,390]],SL=[[130,100],[200,200],[330,200],[170,310],[40,310],[170,440],[290,330],[290,440]],T=[],E=[],B=[],coin=90,life=12,wave=0,sp=[],rest=1.5,msg='',msgT=0,mt=8,say='',sayT=0,sc=0,sel=-1;
  var L=[];var tot=0;for(var i=0;i<PATH.length-1;i++){var d=Math.hypot(PATH[i+1][0]-PATH[i][0],PATH[i+1][1]-PATH[i][1]);L.push(d);tot+=d}
  function at(s){var a=s;for(var i=0;i<L.length;i++){if(a<=L[i]){var k=a/L[i];return[PATH[i][0]+(PATH[i+1][0]-PATH[i][0])*k,PATH[i][1]+(PATH[i+1][1]-PATH[i][1])*k]}a-=L[i]}return PATH[PATH.length-1]}
  var WV=[[8,0],[10,0],[10,1],[12,1],[10,2],[14,2]];
  function nextW(){wave++;msg='第 '+wave+' 波';msgT=1.4;var w=WV[wave-1];for(var i=0;i<w[0];i++)sp.push({t:i*.8,k:i%4===3&&w[1]>0?1:0});if(w[1]>1){sp.push({t:w[0]*.8+1,k:2})}}
  return{score:0,get hud(){return '钱 '+coin+'　命 '+life+'　第 '+wave+'/6 波'},
  down:function(x,y){for(var i=0;i<SL.length;i++){if(Math.hypot(x-SL[i][0],y-SL[i][1])<24){var t=T.filter(function(o){return o.i===i})[0];if(t){if(coin>=40*t.l&&t.l<3){coin-=40*t.l;t.l++;MG.sfx(700,.05)}else{say='钱不够，或者满级了。';sayT=1.2}}else if(coin>=30){coin-=30;T.push({i:i,l:1,cd:0,x:SL[i][0],y:SL[i][1]});MG.sfx(500,.05)}else{say='钱不够。';sayT=1.2}return}}},
  update:function(dt){msgT-=dt;sayT-=dt;mt-=dt;if(mt<=0){mt=14;coin+=25;say='商人：给你点钱。';sayT=2;MG.sfx(900,.06)}
    for(var i=sp.length-1;i>=0;i--){sp[i].t-=dt;if(sp[i].t<=0){var k=sp[i].k;E.push({s:0,hp:[6+wave*2,16+wave*4,60+wave*12][k],mx:[6+wave*2,16+wave*4,60+wave*12][k],v:[44,34,26][k],k:k,hurt:0});sp.splice(i,1)}}
    E.forEach(function(e){e.s+=e.v*dt;e.hurt-=dt;var p=at(e.s);e.x=p[0];e.y=p[1]});
    for(var i=E.length-1;i>=0;i--){var e=E[i];if(e.s>=tot){life--;E.splice(i,1);MG.sfx(100,.1)}else if(e.hp<=0){coin+=[6,14,50][e.k];sc+=[10,30,150][e.k];E.splice(i,1);MG.sfx(300,.04)}}
    T.forEach(function(t){t.cd-=dt;if(t.cd>0)return;var tg=null,bd=90+t.l*14;E.forEach(function(e){var d=Math.hypot(e.x-t.x,e.y-t.y);if(d<bd){bd=d;tg=e}});if(tg){t.cd=.7-t.l*.12;B.push({x:t.x,y:t.y,tg:tg,d:3+t.l*3});MG.sfx(450,.02)}});
    B.forEach(function(b){var tg=b.tg;var dx=tg.x-b.x,dy=tg.y-b.y,d=Math.hypot(dx,dy)||1;if(d<8){tg.hp-=b.d;tg.hurt=.1;b.d=0}else{b.x+=dx/d*320*dt;b.y+=dy/d*320*dt}});B=B.filter(function(b){return b.d>0});
    if(life<=0)return h.end(false,'家被拆了，守到第 '+wave+' 波');
    if(!E.length&&!sp.length){if(wave>=6){this.score=sc+life*50+coin;return h.end(true,'六波都守住了')}rest-=dt;if(rest<=0){rest=3;coin+=15;nextW()}}
    this.score=sc},
  draw:function(c){c.fillStyle='#8fcf7a';c.fillRect(0,40,360,520);c.strokeStyle='#d9b88f';c.lineWidth=30;c.lineCap='round';c.lineJoin='round';c.beginPath();PATH.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.stroke();c.strokeStyle='#c9a470';c.lineWidth=24;c.beginPath();PATH.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.stroke();
    MG.box(c,326,372,30,36,'#e8715f',5);MG.tx(c,'家',341,396,14,'#fff');
    SL.forEach(function(s,i){var t=T.filter(function(o){return o.i===i})[0];if(!t){c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([4,4]);c.beginPath();c.arc(s[0],s[1],18,0,6.3);c.stroke();c.setLineDash([])}else{MG.circ(c,s[0],s[1],16,'#7a6a9a');MG.circ(c,s[0],s[1],9+t.l*2,['','#ffb347','#ffd34d','#ff7a3c'][t.l]);MG.tx(c,String(t.l),s[0],s[1]+5,13,'#1b1b2b')}});
    E.forEach(function(e){MG.circ(c,e.x,e.y,[10,13,18][e.k],e.hurt>0?'#fff':['#b05fd1','#e3a23c','#c0392b'][e.k]);MG.bar(c,e.x-12,e.y-[10,13,18][e.k]-8,24,4,e.hp/e.mx,'#7fd38d')});
    B.forEach(function(b){MG.circ(c,b.x,b.y,3,'#fff')});
    MG.circ(c,34,530,12,'#e8d3a5');MG.box(c,24,540,20,14,'#e8d3a5',3);MG.tx(c,'商人',34,526,0,'#fff');if(sayT>0)MG.box(c,52,508,170,26,'#fff',8),MG.tx(c,say,137,526,13,'#1b1b2b');if(msgT>0)MG.tx(c,msg,180,330,28,'#ffc857')}}}});

// ---------- 三消比拼 ----------
MG.reg({id:'match3',name:'三消比拼',cat:'休闲',desc:'交换相邻的糖，三个连成一线消掉，抢先到一千五。',how:'手指从一颗糖拖向相邻的一颗，交换位置。三个同色连成线就消掉。对面的猫也在攒分，你要比它先到。',ctl:'',btns:['',''],make:function(h){
  var W=7,S=46,OX=19,OY=130,COL=['#e8715f','#ffd34d','#7fd38d','#5aa9e6','#c58cf0','#ffa43c'],G=[],sc=0,rv=0,GOAL=1500,mv=30,sx=0,sy=0,drag=false,busy=0,msg='',msgT=0,rt=3,fall=[],say='';
  function rnd(){return MG.ri(COL.length)}
  for(var y=0;y<W;y++){G[y]=[];for(var x=0;x<W;x++){var v;do{v=rnd()}while((x>1&&G[y][x-1]===v&&G[y][x-2]===v)||(y>1&&G[y-1][x]===v&&G[y-2][x]===v));G[y][x]=v}}
  function find(){var m={};for(var y=0;y<W;y++)for(var x=0;x<W;x++){var v=G[y][x];if(v<0)continue;if(x<W-2&&G[y][x+1]===v&&G[y][x+2]===v){m[y*W+x]=m[y*W+x+1]=m[y*W+x+2]=1}if(y<W-2&&G[y+1][x]===v&&G[y+2][x]===v){m[y*W+x]=m[(y+1)*W+x]=m[(y+2)*W+x]=1}}return Object.keys(m)}
  function settle(){var chain=0,cl=find();while(cl.length){chain++;cl.forEach(function(k){G[Math.floor(k/W)][k%W]=-1});sc+=cl.length*10*chain;MG.sfx(500+chain*100,.08);for(var x=0;x<W;x++){var col=[];for(var y=W-1;y>=0;y--)if(G[y][x]>=0)col.push(G[y][x]);while(col.length<W)col.push(rnd());for(var y=0;y<W;y++)G[W-1-y][x]=col[y]}if(chain>1){say=chain+' 连消';msgT=1;msg=chain+' 连消'}cl=find()}}
  function can(){for(var y=0;y<W;y++)for(var x=0;x<W;x++){var d=[[1,0],[0,1]];for(var i=0;i<2;i++){var a=x+d[i][0],b=y+d[i][1];if(a>=W||b>=W)continue;var t=G[y][x];G[y][x]=G[b][a];G[b][a]=t;var f=find().length;t=G[y][x];G[y][x]=G[b][a];G[b][a]=t;if(f)return true}}return false}
  return{score:0,get hud(){return '你 '+sc+'　对手 '+Math.round(rv)+'　剩 '+mv+' 步'},
  down:function(x,y){sx=x;sy=y;drag=true},up:function(x,y){if(!drag)return;drag=false;var gx=Math.floor((sx-OX)/S),gy=Math.floor((sy-OY)/S);if(gx<0||gy<0||gx>=W||gy>=W)return;var dx=x-sx,dy=y-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;var tx=gx+(Math.abs(dx)>Math.abs(dy)?(dx>0?1:-1):0),ty=gy+(Math.abs(dx)>Math.abs(dy)?0:(dy>0?1:-1));if(tx<0||ty<0||tx>=W||ty>=W)return;
    var t=G[gy][gx];G[gy][gx]=G[ty][tx];G[ty][tx]=t;if(!find().length){t=G[gy][gx];G[gy][gx]=G[ty][tx];G[ty][tx]=t;MG.sfx(100,.05);return}mv--;settle();if(!can()){for(var yy=0;yy<W;yy++)for(var xx=0;xx<W;xx++)G[yy][xx]=rnd();settle();say='重新洗牌'}},
  update:function(dt){msgT-=dt;rt-=dt;if(rt<=0){rt=1;rv+=MG.rnd(12,38)}
    if(sc>=GOAL){this.score=sc+mv*30;return h.end(true,'先到 '+GOAL+'，剩 '+mv+' 步')}if(rv>=GOAL)return h.end(false,'对手先到 '+GOAL);if(mv<=0)return h.end(false,'步数用完，只有 '+sc);this.score=sc},
  draw:function(c){c.fillStyle='#2b2f4a';c.fillRect(0,40,360,520);MG.box(c,OX-6,OY-6,W*S+12,W*S+12,'#1c2038',12);
    for(var y=0;y<W;y++)for(var x=0;x<W;x++){MG.circ(c,OX+x*S+S/2,OY+y*S+S/2,S/2-4,COL[G[y][x]]);MG.circ(c,OX+x*S+S/2-6,OY+y*S+S/2-7,5,'#fff6')}
    MG.bar(c,20,60,320,10,Math.min(1,sc/GOAL),'#ffb347');MG.bar(c,20,76,320,10,Math.min(1,rv/GOAL),'#8fd3a0');MG.tx(c,'你',12,70,0,'#fff');MG.circ(c,30,112,12,'#8fd3a0');MG.tx(c,'对手猫在攒分',100,117,13,'#cfd8f5');if(msgT>0)MG.tx(c,msg,180,500,24,'#ffc857')}}}});

// ---------- 迷你高尔夫 ----------
MG.reg({id:'golf',name:'迷你高尔夫',cat:'休闲',desc:'五个洞，向后拖再放手把球打出去，球童在旁边说话。',how:'按住球往后拖，拖得越长打得越远，松手击球。撞墙会弹，沙地会让球变慢。杆数少于标准杆是好成绩。',ctl:'',btns:['',''],make:function(h){
  var HOLES=[{par:2,ball:[60,500],hole:[300,120],w:[]},{par:3,ball:[60,500],hole:[300,110],w:[[120,260,170,12]]},{par:3,ball:[180,510],hole:[180,100],w:[[60,300,150,12],[150,200,150,12]]},{par:4,ball:[60,500],hole:[300,500],w:[[110,380,12,170],[220,60,12,170]]},{par:4,ball:[300,500],hole:[60,110],w:[[100,300,160,12],[0,200,200,12],[160,400,12,150]],sand:[[200,100,100,70]]}];
  var hi=0,B,strokes=0,tot=0,pars=0,aim=null,say='轻点打。',sayT=2,msg='',msgT=0,rest=0,sunk=0;
  function load(){var H=HOLES[hi];B={x:H.ball[0],y:H.ball[1],vx:0,vy:0};strokes=0;msg='第 '+(hi+1)+' 洞，标准杆 '+H.par;msgT=1.6;sunk=0;say=['轻点打。','先看看墙。','别急。','拐个弯。','最后一洞。'][hi];sayT=2}
  load();
  return{score:0,get hud(){return '洞 '+(hi+1)+'/5　杆 '+strokes+'　总 '+tot},
  down:function(x,y){if(Math.hypot(B.vx,B.vy)<8&&!sunk&&Math.hypot(x-B.x,y-B.y)<46)aim={x:x,y:y}},move:function(x,y){if(aim){aim.x=x;aim.y=y}},
  up:function(x,y){if(!aim)return;var dx=B.x-aim.x,dy=B.y-aim.y,d=Math.min(110,Math.hypot(dx,dy));aim=null;if(d<10)return;B.vx=dx/Math.hypot(dx,dy)*d*4.2;B.vy=dy/Math.hypot(dx,dy)*d*4.2;strokes++;MG.sfx(250,.08)},
  update:function(dt){msgT-=dt;sayT-=dt;var H=HOLES[hi];if(sunk){rest-=dt;if(rest<=0){tot+=strokes;pars+=H.par;hi++;if(hi>=5){this.score=Math.max(0,500-(tot-pars)*60);return h.end(tot<=pars+3,'总共 '+tot+' 杆，标准杆 '+pars)}load()}return}
    var sp=Math.hypot(B.vx,B.vy);if(sp>0){var n=Math.ceil(sp*dt/4);for(var s=0;s<n;s++){B.x+=B.vx*dt/n;B.y+=B.vy*dt/n;
      if(B.x<12){B.x=12;B.vx=Math.abs(B.vx)}if(B.x>348){B.x=348;B.vx=-Math.abs(B.vx)}if(B.y<52){B.y=52;B.vy=Math.abs(B.vy)}if(B.y>548){B.y=548;B.vy=-Math.abs(B.vy)}
      H.w.forEach(function(w){if(B.x>w[0]-6&&B.x<w[0]+w[2]+6&&B.y>w[1]-6&&B.y<w[1]+w[3]+6){var ox=Math.min(B.x-w[0]+6,w[0]+w[2]+6-B.x),oy=Math.min(B.y-w[1]+6,w[1]+w[3]+6-B.y);if(ox<oy){B.vx*=-1;B.x+=B.vx*dt/n*2}else{B.vy*=-1;B.y+=B.vy*dt/n*2}MG.sfx(180,.03)}})}
      var fr=(H.sand&&H.sand.some(function(s){return B.x>s[0]&&B.x<s[0]+s[2]&&B.y>s[1]&&B.y<s[1]+s[3]}))?3.4:1.1;var k=Math.exp(-fr*dt);B.vx*=k;B.vy*=k;if(sp<10){B.vx=B.vy=0}}
    var hd=Math.hypot(B.x-H.hole[0],B.y-H.hole[1]);if(hd<13&&sp<260){sunk=1;rest=1.4;MG.sfx(900,.15);var df=strokes-H.par;say=strokes===1?'一杆进洞':df<0?'低于标准杆':df===0?'标准杆':'再接再厉';sayT=2;msg=say;msgT=1.4}
    this.score=Math.max(0,300-tot*20)},
  draw:function(c){var H=HOLES[hi];c.fillStyle='#5cae4a';c.fillRect(0,40,360,520);c.fillStyle='#4c9a3c';for(var i=0;i<9;i++)c.fillRect(0,40+i*60,360,30);
    (H.sand||[]).forEach(function(s){MG.box(c,s[0],s[1],s[2],s[3],'#e8d3a5',10)});H.w.forEach(function(w){MG.box(c,w[0],w[1],w[2],w[3],'#8a5a2b',3)});c.strokeStyle='#6a4a1a';c.lineWidth=4;c.strokeRect(4,44,352,512);
    MG.circ(c,H.hole[0],H.hole[1],12,'#111');c.fillStyle='#fff';c.fillRect(H.hole[0]-1,H.hole[1]-34,2,34);c.fillStyle='#e8715f';c.beginPath();c.moveTo(H.hole[0]+1,H.hole[1]-34);c.lineTo(H.hole[0]+17,H.hole[1]-28);c.lineTo(H.hole[0]+1,H.hole[1]-22);c.fill();
    if(aim){var dx=B.x-aim.x,dy=B.y-aim.y,d=Math.min(110,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([6,6]);c.beginPath();c.moveTo(B.x,B.y);c.lineTo(B.x+Math.cos(a)*d*1.6,B.y+Math.sin(a)*d*1.6);c.stroke();c.setLineDash([]);MG.bar(c,B.x-20,B.y+16,40,5,d/110,'#ffb347')}
    if(!sunk)MG.circ(c,B.x,B.y,6,'#fff');MG.circ(c,330,520,12,'#d9d9e6');MG.box(c,320,530,20,16,'#6a8fc0',4);MG.tx(c,'球童',330,516,0,'#fff');if(sayT>0)MG.box(c,230,478,100,24,'#fff',8),MG.tx(c,say,280,495,13,'#1b1b2b');if(msgT>0)MG.tx(c,msg,180,300,24,'#fff')}}}});
// ---------- 推箱子 ----------
MG.reg({id:'soko',name:'推箱子',cat:'益智',desc:'把箱子推到点上，向导猫会给提示。',how:'摇杆推着走，箱子只能推不能拉。推错了按撤销。卡住了问向导猫，它会告诉你下一步往哪走。五关。',ctl:'stick+ab',btns:['撤销','提示'],make:function(h){
  var LV=[["####","# .#","#  ###","#*@  #","#  $ #","#  ###","####"],["######","#    #","# #@ #","# $* #","# .* #","#    #","######"],["  ####","###  ####","#     $ #","# #  #$ #","# . .#@ #","#########"],["########","#      #","# .**$@#","#      #","#####  #","    ####"],["#######","#     #","# .$. #","## $@##"," #  ##"," #####"]];
  var lv=0,S,hist=[],moves=0,rep=0,hint='',hintT=0,sc=0,say='往前推。',msg='',msgT=0,DIRS=[[1,0,'右'],[-1,0,'左'],[0,1,'下'],[0,-1,'上']];
  function load(){var rows=LV[lv],H=rows.length,W=Math.max.apply(null,rows.map(function(r){return r.length}));S={W:W,H:H,wall:[],goal:[],box:[],px:0,py:0};
    for(var y=0;y<H;y++){S.wall[y]=[];S.goal[y]=[];for(var x=0;x<W;x++){var ch=rows[y][x]||' ';S.wall[y][x]=ch==='#';S.goal[y][x]=ch==='.'||ch==='*'||ch==='+';if(ch==='$'||ch==='*')S.box.push([x,y]);if(ch==='@'||ch==='+'){S.px=x;S.py=y}}}
    hist=[];moves=0;S.cs=Math.min(40,Math.floor(320/W),Math.floor(380/H));say=['往前推。','别推到角落里。','想好再推。','最后一关了。','慢慢来。'][Math.min(4,lv)];msg='第 '+(lv+1)+' 关';msgT=1.2}
  load();
  function boxAt(x,y){for(var i=0;i<S.box.length;i++)if(S.box[i][0]===x&&S.box[i][1]===y)return i;return -1}
  function step(d){var nx=S.px+d[0],ny=S.py+d[1];if(!S.wall[ny]||S.wall[ny][nx])return false;var bi=boxAt(nx,ny),pushed=-1;
    if(bi>=0){var bx=nx+d[0],by=ny+d[1];if(!S.wall[by]||S.wall[by][bx]||boxAt(bx,by)>=0)return false;hist.push({px:S.px,py:S.py,bi:bi,bx:nx,by:ny});S.box[bi]=[bx,by];pushed=bi;MG.sfx(180,.05)}else hist.push({px:S.px,py:S.py,bi:-1});
    S.px=nx;S.py=ny;moves++;hintT=0;return true}
  function solved(){return S.box.every(function(b){return S.goal[b[1]][b[0]]})}
  function solve(){var W=S.W,start=S.px+','+S.py+'|'+S.box.map(function(b){return b[0]+','+b[1]}).sort().join(';'),q=[{p:[S.px,S.py],b:S.box.map(function(b){return b.slice()}),f:-1}],seen={};seen[start]=1;var qi=0;
    while(qi<q.length&&qi<150000){var n=q[qi++];if(n.b.every(function(o){return S.goal[o[1]][o[0]]})){var f=n,first=-1;while(f.par){first=f.d0===undefined?first:f.d0;var prev=f.par;if(!prev.par)return f.d;f=prev}return first}
      for(var di=0;di<4;di++){var d=DIRS[di],nx=n.p[0]+d[0],ny=n.p[1]+d[1];if(!S.wall[ny]||S.wall[ny][nx])continue;var bi=-1;for(var k=0;k<n.b.length;k++)if(n.b[k][0]===nx&&n.b[k][1]===ny)bi=k;var nb=n.b;
        if(bi>=0){var bx=nx+d[0],by=ny+d[1];if(!S.wall[by]||S.wall[by][bx])continue;var bad=false;for(var k=0;k<n.b.length;k++)if(n.b[k][0]===bx&&n.b[k][1]===by)bad=true;if(bad)continue;nb=n.b.map(function(o,i){return i===bi?[bx,by]:o})}
        var key=nx+','+ny+'|'+nb.map(function(o){return o[0]+','+o[1]}).sort().join(';');if(seen[key])continue;seen[key]=1;q.push({p:[nx,ny],b:nb,par:n,d:di})}}
    return -2}
  return{score:0,get hud(){return '第 '+(lv+1)+'/5 关　'+moves+' 步'},
  press:function(k){if(k==='a'){var u=hist.pop();if(u){S.px=u.px;S.py=u.py;if(u.bi>=0)S.box[u.bi]=[u.bx,u.by];moves=Math.max(0,moves-1)}}else if(k==='b'){var d=solve();if(d>=0){hint=DIRS[d][2];hintT=3;say='往'+hint+'走一步。'}else{say='这步走不通了，撤销试试。';hintT=3}}},
  key:function(k,dn){if(dn&&k==='r'){load()}},
  update:function(dt){msgT-=dt;hintT-=dt;rep-=dt;var sx=h.stick.x,sy=h.stick.y,d=null;if(Math.abs(sx)>.5||Math.abs(sy)>.5)d=Math.abs(sx)>Math.abs(sy)?(sx>0?DIRS[0]:DIRS[1]):(sy>0?DIRS[2]:DIRS[3]);
    if(d&&rep<=0){rep=.16;step(d)}if(!d)rep=0;
    if(solved()){sc+=Math.max(100,500-moves*4);lv++;if(lv>=LV.length){this.score=sc;return h.end(true,'五关都过了')}load()}
    this.score=sc},
  draw:function(c){c.fillStyle='#2b2438';c.fillRect(0,40,360,520);var cs=S.cs,ox=Math.round((360-S.W*cs)/2),oy=60+Math.round((380-S.H*cs)/2);
    for(var y=0;y<S.H;y++)for(var x=0;x<S.W;x++){var px=ox+x*cs,py=oy+y*cs,ch=(LV[lv][y]||'')[x]||' ';if(S.wall[y][x]){MG.box(c,px,py,cs-1,cs-1,'#6a5a8a',3)}else if(ch!==' '||S.goal[y][x]||true){var inside=ch!==' '||S.goal[y][x];if(inside){c.fillStyle='#3b3350';c.fillRect(px,py,cs,cs)}if(S.goal[y][x]){MG.circ(c,px+cs/2,py+cs/2,cs*.2,'#ffd34d')}}}
    for(var i=0;i<S.box.length;i++){var b=S.box[i],on=S.goal[b[1]][b[0]];MG.box(c,ox+b[0]*cs+2,oy+b[1]*cs+2,cs-5,cs-5,on?'#7fd38d':'#d98f4a',4);c.strokeStyle='#0004';c.lineWidth=2;c.strokeRect(ox+b[0]*cs+6,oy+b[1]*cs+6,cs-13,cs-13)}
    MG.circ(c,ox+S.px*cs+cs/2,oy+S.py*cs+cs/2,cs*.38,'#ffb347');c.fillStyle='#ffb347';var cx=ox+S.px*cs,cy=oy+S.py*cs;c.beginPath();c.moveTo(cx+cs*.2,cy+cs*.25);c.lineTo(cx+cs*.28,cy+cs*.02);c.lineTo(cx+cs*.42,cy+cs*.2);c.moveTo(cx+cs*.8,cy+cs*.25);c.lineTo(cx+cs*.72,cy+cs*.02);c.lineTo(cx+cs*.58,cy+cs*.2);c.fill();
    if(hintT>0&&hint){var dd=DIRS.filter(function(d){return d[2]===hint})[0];c.fillStyle='#fff';c.beginPath();var hx=ox+(S.px+dd[0])*cs+cs/2,hy=oy+(S.py+dd[1])*cs+cs/2;c.arc(hx,hy,cs*.14,0,6.3);c.fill()}
    // 向导猫
    MG.circ(c,34,470,13,'#cfd8f5');MG.box(c,25,481,18,22,'#cfd8f5',4);MG.tx(c,'向导',34,520,12,'#cfd8f5');MG.box(c,56,440,170,30,'#fff',8);MG.tx(c,say,141,461,14,'#1b1b2b');
    if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});

// ---------- 迷宫追猫 ----------
MG.reg({id:'maze',name:'迷宫追逃',cat:'益智',desc:'找到出口，别被看门狗追上。',how:'摇杆走迷宫。看门狗一直追你，路障键能挡它几秒。捡到小老鼠会让狗愣一会。三座迷宫，三条命。',ctl:'stick+ab',btns:['路障','路障'],make:function(h){
  var SZ=[[9,12],[11,15],[13,18]],lv=0,M,cw,ox,oy,P,D,GX,GY,rep=0,dr=0,blk=[],bcd=0,lives=3,mice=[],freeze=0,sc=0,msg='',msgT=0,mt=0,lt=0;
  function gen(){var W=SZ[lv][0],H=SZ[lv][1];M=[];for(var y=0;y<H;y++){M[y]=[];for(var x=0;x<W;x++)M[y][x]={w:15,v:0}}
    var st=[[0,0]];M[0][0].v=1;while(st.length){var cur=st[st.length-1],x=cur[0],y=cur[1],nb=[];[[1,0,1,4],[-1,0,4,1],[0,1,2,8],[0,-1,8,2]].forEach(function(d){var nx=x+d[0],ny=y+d[1];if(nx>=0&&ny>=0&&nx<W&&ny<H&&!M[ny][nx].v)nb.push([nx,ny,d[2],d[3]])});
      if(!nb.length){st.pop();continue}var n=nb[MG.ri(nb.length)];M[y][x].w&=~n[2];M[n[1]][n[0]].w&=~n[3];M[n[1]][n[0]].v=1;st.push([n[0],n[1]])}
    for(var i=0;i<W*H/8;i++){var x=1+MG.ri(W-2),y=1+MG.ri(H-2);M[y][x].w&=~(Math.random()<.5?1:2);if(Math.random()<.5){M[y][x].w&=~4;M[y][x-1].w&=~1}else{M[y][x].w&=~8;M[y-1][x].w&=~2}}
    cw=Math.floor(Math.min(330/W,420/H));ox=Math.round((360-W*cw)/2);oy=60+Math.round((440-H*cw)/2);P={x:0,y:0};D={x:W-1,y:0,t:0};GX=W-1;GY=H-1;blk=[];mice=[];freeze=0;
    for(var i=0;i<3;i++)mice.push({x:1+MG.ri(W-1),y:2+MG.ri(H-3)});msg='第 '+(lv+1)+' 座';msgT=1.2;mt=0}
  gen();
  function can(x,y,dx,dy){var b=dx===1?1:dx===-1?4:dy===1?2:8;return !(M[y][x].w&b)}
  function path(from,to){var W=SZ[lv][0],H=SZ[lv][1],prev={},q=[[from.x,from.y]],seen={};seen[from.x+','+from.y]=1;while(q.length){var c=q.shift();if(c[0]===to.x&&c[1]===to.y)break;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=c[0]+d[0],ny=c[1]+d[1];if(nx<0||ny<0||nx>=W||ny>=H||seen[nx+','+ny]||!can(c[0],c[1],d[0],d[1]))return;if(blk.some(function(b){return b.x===nx&&b.y===ny}))return;seen[nx+','+ny]=1;prev[nx+','+ny]=c;q.push([nx,ny])})}
    var cur=[to.x,to.y],last=null;while(prev[cur[0]+','+cur[1]]){last=cur;cur=prev[cur[0]+','+cur[1]];if(cur[0]===from.x&&cur[1]===from.y)break}return last}
  return{score:0,get hud(){return '命 '+lives+'　第 '+(lv+1)+'/3 座'},
  update:function(dt){msgT-=dt;rep-=dt;bcd-=dt;freeze-=dt;mt+=dt;var sx=h.stick.x,sy=h.stick.y,d=null;if(Math.abs(sx)>.4||Math.abs(sy)>.4)d=Math.abs(sx)>Math.abs(sy)?[sx>0?1:-1,0]:[0,sy>0?1:-1];
    if(d&&rep<=0&&can(P.x,P.y,d[0],d[1])&&!blk.some(function(b){return b.x===P.x+d[0]&&b.y===P.y+d[1]})){P.x+=d[0];P.y+=d[1];rep=.13;MG.sfx(300,.02)}
    if((h.pa||h.pb)&&bcd<=0){bcd=6;blk.push({x:P.x,y:P.y,t:4});MG.sfx(150,.06)}
    for(var i=blk.length-1;i>=0;i--){blk[i].t-=dt;if(blk[i].t<=0)blk.splice(i,1)}
    for(var i=mice.length-1;i>=0;i--)if(mice[i].x===P.x&&mice[i].y===P.y){mice.splice(i,1);freeze=3.5;sc+=30;MG.sfx(900,.06)}
    if(freeze<=0){D.t+=dt;if(D.t>=.34-lv*.03){D.t=0;var nx=path(D,P);if(nx){D.x=nx[0];D.y=nx[1]}}}
    if(D.x===P.x&&D.y===P.y&&freeze<=0){lives--;MG.sfx(110,.15);if(lives<=0)return h.end(false,'被狗抓到了，到第 '+(lv+1)+' 座');P={x:0,y:0};D={x:SZ[lv][0]-1,y:0,t:0};freeze=1.5;msg='被抓到了';msgT=1}
    if(P.x===GX&&P.y===GY){sc+=Math.max(100,500-Math.round(mt)*5)+lives*50;lv++;if(lv>=3){this.score=sc;return h.end(true,'三座迷宫都出来了')}gen()}
    this.score=sc},
  draw:function(c){c.fillStyle='#232738';c.fillRect(0,40,360,520);var W=SZ[lv][0],H=SZ[lv][1];c.strokeStyle='#8a7ac0';c.lineWidth=3;c.lineCap='round';
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){var w=M[y][x].w,px=ox+x*cw,py=oy+y*cw;c.beginPath();if(w&8){c.moveTo(px,py);c.lineTo(px+cw,py)}if(w&4){c.moveTo(px,py);c.lineTo(px,py+cw)}if(x===W-1&&(w&1)){c.moveTo(px+cw,py);c.lineTo(px+cw,py+cw)}if(y===H-1&&(w&2)){c.moveTo(px,py+cw);c.lineTo(px+cw,py+cw)}c.stroke()}
    MG.box(c,ox+GX*cw+3,oy+GY*cw+3,cw-6,cw-6,'#ffd34d',4);MG.tx(c,'出',ox+GX*cw+cw/2,oy+GY*cw+cw*.68,cw*.5,'#3a2a00');
    for(var i=0;i<mice.length;i++)MG.circ(c,ox+mice[i].x*cw+cw/2,oy+mice[i].y*cw+cw/2,cw*.22,'#cfcfdc');
    for(var i=0;i<blk.length;i++)MG.box(c,ox+blk[i].x*cw+3,oy+blk[i].y*cw+3,cw-6,cw-6,'#b5653a',3);
    MG.circ(c,ox+D.x*cw+cw/2,oy+D.y*cw+cw/2,cw*.36,freeze>0?'#7a7a8a':'#c0504d');c.fillStyle='#fff';c.fillRect(ox+D.x*cw+cw*.3,oy+D.y*cw+cw*.35,cw*.12,cw*.12);c.fillRect(ox+D.x*cw+cw*.58,oy+D.y*cw+cw*.35,cw*.12,cw*.12);
    MG.circ(c,ox+P.x*cw+cw/2,oy+P.y*cw+cw/2,cw*.36,'#ffb347');MG.bar(c,12,540,80,6,1-Math.max(0,bcd)/6,'#5aa9e6');if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});

// ---------- 贪吃蛇对战 ----------
MG.reg({id:'snake',name:'贪吃蛇对战',cat:'益智',desc:'和对手蛇抢吃的，先长到二十二节。',how:'摇杆转弯，加速键冲刺会掉一节。别撞墙、别撞身子，也别撞对手。金色的吃了长三节。',ctl:'stick+ab',btns:['冲','冲'],make:function(h){
  var CW=18,CH=24,S=18,OX=18,OY=60;
  function mk(x,y,d,c){var b=[];for(var i=0;i<4;i++)b.push({x:x-d[0]*i,y:y-d[1]*i});return{b:b,d:d,nd:d,c:c,t:0,dead:0,len:4,ai:false}}
  var P=mk(4,12,[1,0],'#ffb347'),R=mk(13,12,[-1,0],'#7fd38d');R.ai=true;var food=[],tick=0,msg='',msgT=0,sc=0,eat=0;
  function put(g){for(var n=0;n<80;n++){var x=MG.ri(CW),y=MG.ri(CH);if(!occ(x,y)){food.push({x:x,y:y,g:g});return}}}
  function occ(x,y){return [P,R].some(function(s){return s.dead<=0&&s.b.some(function(p){return p.x===x&&p.y===y})})||food.some(function(f){return f.x===x&&f.y===y})}
  put(0);put(0);put(1);
  function bad(s,x,y){if(x<0||y<0||x>=CW||y>=CH)return true;return [P,R].some(function(o){return o.dead<=0&&o.b.some(function(p,i){return p.x===x&&p.y===y&&!(o===s&&i===o.b.length-1)})})}
  function aiDir(s){var best=null,bs=-1e9,head=s.b[0];var tg=null,td=1e9;food.forEach(function(f){var d=Math.abs(f.x-head.x)+Math.abs(f.y-head.y)-(f.g?4:0);if(d<td){td=d;tg=f}});
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){if(d[0]===-s.d[0]&&d[1]===-s.d[1])return;var nx=head.x+d[0],ny=head.y+d[1];if(bad(s,nx,ny))return;var sc2=-(Math.abs(tg.x-nx)+Math.abs(tg.y-ny))*2;var free=0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(e){if(!bad(s,nx+e[0],ny+e[1]))free++});sc2+=free*3+Math.random();if(sc2>bs){bs=sc2;best=d}});return best||s.d}
  function adv(s){if(s.dead>0)return;if(s.ai)s.nd=aiDir(s);s.d=s.nd;var head=s.b[0],nx=head.x+s.d[0],ny=head.y+s.d[1];
    if(bad(s,nx,ny)){s.dead=3;MG.sfx(110,.2);if(s===P)return 'p';return 'r'}
    s.b.unshift({x:nx,y:ny});var fi=food.findIndex(function(f){return f.x===nx&&f.y===ny});if(fi>=0){var g=food[fi].g;food.splice(fi,1);s.len+=g?3:1;put(g&&Math.random()<.7?0:Math.random()<.2?1:0);if(food.length<3)put(0);if(s===P){sc+=g?30:10;MG.sfx(700,.05)}}
    while(s.b.length>s.len)s.b.pop()}
  return{score:0,get hud(){return '你 '+P.len+'　对手 '+R.len},
  update:function(dt){msgT-=dt;var sx=h.stick.x,sy=h.stick.y;if(Math.abs(sx)>.4||Math.abs(sy)>.4){var d=Math.abs(sx)>Math.abs(sy)?[sx>0?1:-1,0]:[0,sy>0?1:-1];if(!(d[0]===-P.d[0]&&d[1]===-P.d[1]))P.nd=d}
    if(P.dead>0){P.dead-=dt;if(P.dead<=0)return h.end(false,'撞死了，长到 '+P.len+' 节')}
    if(R.dead>0){R.dead-=dt;if(R.dead<=0){R.b=[];var rx=2+MG.ri(14),ry=4+MG.ri(16);var d=[[1,0],[-1,0],[0,1],[0,-1]][MG.ri(4)];R.d=R.nd=d;R.len=Math.max(4,Math.floor(R.len/2));for(var i=0;i<4;i++)R.b.push({x:rx-d[0]*i,y:ry-d[1]*i});if(R.b.some(function(p){return bad(R,p.x,p.y)}))R.dead=.5;else{R.dead=0;msg='对手回来了';msgT=1}}}
    tick+=dt;var step=(h.a||h.b)&&P.len>6?.075:.15;var boosting=(h.a||h.b)&&P.len>6;
    if(tick>=step){tick=0;if(boosting&&Math.random()<.2)P.len--;var r1=adv(P);var r2=Math.random()<1?adv(R):0;if(r2==='r'){msg='对手撞了';msgT=1;sc+=50}}
    if(P.len>=22){this.score=sc+P.len*20+300;return h.end(true,'先长到了 22 节')}
    if(R.len>=22){return h.end(false,'对手先长到 22 节')}
    this.score=sc+P.len*5},
  draw:function(c){c.fillStyle='#1c2a2a';c.fillRect(0,40,360,520);c.fillStyle='#223636';for(var y=0;y<CH;y++)for(var x=0;x<CW;x++)if((x+y)%2)c.fillRect(OX+x*S,OY+y*S,S,S);c.strokeStyle='#5aa9e6';c.lineWidth=3;c.strokeRect(OX-1.5,OY-1.5,CW*S+3,CH*S+3);
    for(var i=0;i<food.length;i++){var f=food[i];MG.circ(c,OX+f.x*S+S/2,OY+f.y*S+S/2,f.g?S*.4:S*.3,f.g?'#ffd34d':'#ff6b8a')}
    [R,P].forEach(function(s){if(!s.b.length)return;for(var i=s.b.length-1;i>=0;i--){var p=s.b[i];c.globalAlpha=s.dead>0?.35:1;MG.box(c,OX+p.x*S+1,OY+p.y*S+1,S-2,S-2,i?s.c:'#fff',5)}c.globalAlpha=1;var hd=s.b[0];c.fillStyle='#10162a';c.fillRect(OX+hd.x*S+4,OY+hd.y*S+5,3,4);c.fillRect(OX+hd.x*S+11,OY+hd.y*S+5,3,4);if(s===R)MG.tx(c,'对手',OX+hd.x*S+S/2,OY+hd.y*S-4,10,'#cfe')});
    if(msgT>0)MG.tx(c,msg,180,250,26,'#ffc857')}}}});

// ---------- 俄罗斯方块对战 ----------
MG.reg({id:'tetris',name:'方块对战',cat:'益智',desc:'和对手比谁先被堆满，消行会送垃圾行给对方。',how:'摇杆左右移，往下加速掉。旋转键转方块，落地键直接落到底。一次消两行以上，对手那边会冒出垃圾行。',ctl:'stick+ab',btns:['转','落'],make:function(h){
  var SH={I:[[0,1],[1,1],[2,1],[3,1]],O:[[1,0],[2,0],[1,1],[2,1]],T:[[1,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]},COL={I:'#5ad1e6',O:'#ffd34d',T:'#c58cf0',S:'#7fd38d',Z:'#e8715f',J:'#5a7be6',L:'#ffa43c'},KEYS=Object.keys(SH);
  function rot(cells,n){var r=cells.map(function(c){return c.slice()});for(var k=0;k<n;k++)r=r.map(function(c){return[3-c[1],c[0]]});var mx=Math.min.apply(null,r.map(function(c){return c[0]})),my=Math.min.apply(null,r.map(function(c){return c[1]}));return r.map(function(c){return[c[0]-mx,c[1]-my]})}
  function board(){var b=[];for(var y=0;y<20;y++)b.push(new Array(10).fill(''));return b}
  function fits(B,cells,x,y){return cells.every(function(c){var xx=x+c[0],yy=y+c[1];return xx>=0&&xx<10&&yy<20&&(yy<0||!B[yy][xx])})}
  function lock(B,cells,x,y,k){cells.forEach(function(c){if(y+c[1]>=0)B[y+c[1]][x+c[0]]=k})}
  function clear(B){var n=0;for(var y=19;y>=0;y--)if(B[y].every(function(v){return v})){B.splice(y,1);B.unshift(new Array(10).fill(''));n++;y++}return n}
  function garb(B,n){for(var i=0;i<n;i++){B.shift();var r=new Array(10).fill('X');r[MG.ri(10)]='';B.push(r)}}
  function newP(){var k=KEYS[MG.ri(7)];return{k:k,r:0,cells:SH[k],x:3,y:-1}}
  var A={B:board(),p:newP(),nx:KEYS[MG.ri(7)],t:0,lines:0,pend:0,L:0,rep:0,dead:false},O={B:board(),p:null,t:0,lines:0,pend:0,plan:null,wait:.8,dead:false},sc=0,msg='',msgT=0,lv=0;
  O.p=newP();
  function aiPlan(s){var best=null,bs=-1e9;for(var r=0;r<4;r++){var cells=rot(SH[s.p.k],r);for(var x=-2;x<10;x++){if(!fits(s.B,cells,x,0))continue;var y=0;while(fits(s.B,cells,x,y+1))y++;var B2=s.B.map(function(row){return row.slice()});lock(B2,cells,x,y,s.p.k);var n=0;for(var yy=0;yy<20;yy++)if(B2[yy].every(function(v){return v}))n++;
    var holes=0,hs=0,top=[];for(var xx=0;xx<10;xx++){var seen=false,ht=0;for(var yy=0;yy<20;yy++){if(B2[yy][xx]){if(!seen){seen=true;ht=20-yy}}else if(seen)holes++}top.push(ht);hs+=ht}var bump=0;for(var i=1;i<10;i++)bump+=Math.abs(top[i]-top[i-1]);var sc2=n*6-holes*5-bump*.7-hs*.4+Math.random()*(1.5+lv);if(sc2>bs){bs=sc2;best={r:r,x:x,y:y}}}}return best}
  function lockA(){lock(A.B,A.p.cells,A.p.x,A.p.y,A.p.k);var n=clear(A.B);A.lines+=n;sc+=[0,100,300,500,800][n];if(n>=2){O.pend+=n-1;msg='送出 '+(n-1)+' 行';msgT=.8}if(n>0)MG.sfx(700,.08);
    if(A.pend>0){garb(A.B,A.pend);A.pend=0;MG.sfx(110,.1)}A.p={k:A.nx,r:0,cells:SH[A.nx],x:3,y:-1};A.nx=KEYS[MG.ri(7)];if(!fits(A.B,A.p.cells,A.p.x,A.p.y))A.dead=true}
  function lockO(){var pl=O.plan;lock(O.B,rot(SH[O.p.k],pl.r),pl.x,pl.y,O.p.k);var n=clear(O.B);O.lines+=n;if(n>=2)A.pend+=n-1;if(O.pend>0){garb(O.B,O.pend);O.pend=0}O.p=newP();O.plan=null;O.wait=Math.max(.35,.95-O.lines*.02);if(!fits(O.B,O.p.cells,3,0)||O.B[0].some(function(v){return v})||O.B[1].some(function(v){return v}))O.dead=true}
  return{score:0,get hud(){return '你 '+A.lines+' 行　对手 '+O.lines+' 行'},
  press:function(k){if(A.dead)return;if(k==='a'){var nr=(A.p.r+1)%4,cells=rot(SH[A.p.k],nr);for(var dx=0;dx>=-2;dx--){var xs=[dx,-dx];for(var i=0;i<2;i++)if(fits(A.B,cells,A.p.x+xs[i],A.p.y)){A.p.r=nr;A.p.cells=cells;A.p.x+=xs[i];MG.sfx(400,.03);return}}}else{while(fits(A.B,A.p.cells,A.p.x,A.p.y+1))A.p.y++;lockA();MG.sfx(200,.05)}},
  update:function(dt){msgT-=dt;A.rep-=dt;A.t+=dt;var sx=h.stick.x,sy=h.stick.y;
    if(Math.abs(sx)>.5&&A.rep<=0){var dx=sx>0?1:-1;if(fits(A.B,A.p.cells,A.p.x+dx,A.p.y)){A.p.x+=dx;A.rep=.11}}
    var sp=Math.max(.12,.7-A.lines*.012);if(sy>.5)sp=.05;if(A.t>=sp){A.t=0;if(fits(A.B,A.p.cells,A.p.x,A.p.y+1))A.p.y++;else lockA()}
    O.t+=dt;if(!O.plan){O.wait-=dt;if(O.wait<=0){O.plan=aiPlan(O);if(!O.plan)O.dead=true;else O.wait=.1}}else{O.wait-=dt;if(O.wait<=0)lockO()}
    lv=A.lines/4;
    if(A.dead)return h.end(false,'堆满了，消了 '+A.lines+' 行');
    if(O.dead){this.score=sc+500;return h.end(true,'对手堆满了')}
    this.score=sc},
  draw:function(c){c.fillStyle='#1b1b2e';c.fillRect(0,40,360,520);var S=17,OX=14,OY=80;
    function bd(B,ox,oy,s,p){c.fillStyle='#10101e';c.fillRect(ox,oy,10*s,20*s);for(var y=0;y<20;y++)for(var x=0;x<10;x++){var v=B[y][x];if(v)MG.box(c,ox+x*s,oy+y*s,s-1,s-1,v==='X'?'#6a6a7a':COL[v],2)}}
    bd(A.B,OX,OY,S);var gy=A.p.y;while(fits(A.B,A.p.cells,A.p.x,gy+1))gy++;c.globalAlpha=.25;A.p.cells.forEach(function(q){MG.box(c,OX+(A.p.x+q[0])*S,OY+(gy+q[1])*S,S-1,S-1,'#fff',2)});c.globalAlpha=1;A.p.cells.forEach(function(q){if(A.p.y+q[1]>=0)MG.box(c,OX+(A.p.x+q[0])*S,OY+(A.p.y+q[1])*S,S-1,S-1,COL[A.p.k],2)});
    MG.tx(c,'你',OX+85,OY-8,13,'#ffb347');MG.tx(c,'对手',250,OY-8,13,'#8fd3a0');bd(O.B,200,OY,10);if(O.p&&O.plan){}
    MG.tx(c,'下一个',300,OY+4,12,'#cfd8f5');SH[A.nx].forEach(function(q){MG.box(c,282+q[0]*10,OY+14+q[1]*10,9,9,COL[A.nx],2)});
    if(A.pend>0){MG.box(c,OX+10*S+3,OY+20*S-A.pend*S,5,A.pend*S,'#e8715f',2)}
    // 对手猫
    MG.circ(c,250,OY+196,16,'#8fd3a0');MG.tx(c,O.dead?'输了':O.pend>0?'哎呀':'专心',250,OY+230,13,'#cfd8f5');
    if(msgT>0)MG.tx(c,msg,100,OY+120,22,'#ffc857')}}}});
// ---------- 节奏舞台 ----------
MG.reg({id:'rhythm',name:'节奏舞台',cat:'反应',desc:'乐队一起演奏，音符落到线上就按。',how:'四条轨道，音符落到亮线时点对应的那一条。键盘用 D F J K。点准了连击越高分越多。漏太多乐队会散。',ctl:'',btns:['',''],make:function(h){
  var BPM=120,B=60/BPM,LEN=52,N=[],hit=0,total=0,combo=0,best=0,sc=0,hp=60,fb=[],LY=470,LX=[48,128,208,288],FREQ=[330,392,494,587],spd=240,pulse=0,mood='准备',press=[0,0,0,0];
  // 谱面：按拍生成，前 8 拍留空，之后每拍 1 到 2 个音符，段落越往后越密
  var beat=8;while(beat*B<LEN){var sec=beat<40?0:beat<80?1:2;var lane=MG.ri(4);N.push({t:beat*B,l:lane,d:0});if(sec>=1&&Math.random()<.5)N.push({t:(beat+.5)*B,l:(lane+1+MG.ri(3))%4,d:0});if(sec===2&&Math.random()<.4)N.push({t:(beat+.5)*B,l:MG.ri(4),d:0});beat+=1}
  N.sort(function(a,b){return a.t-b.t});total=N.length;
  function tap(l){press[l]=.12;var bi=-1,bd=.17;for(var i=0;i<N.length;i++){var n=N[i];if(n.d||n.l!==l)continue;var d=Math.abs(n.t-h.t);if(d<bd){bd=d;bi=i}}
    if(bi>=0){var n=N[bi];n.d=1;hit++;combo++;best=Math.max(best,combo);var g=bd<.07;sc+=(g?100:50)*(1+Math.min(combo,40)/20);hp=Math.min(100,hp+(g?2:1));fb.push({x:LX[l],t:.5,s:g?'完美':'不错',c:g?'#ffd34d':'#7fd38d'});MG.sfx(FREQ[l],.1)}else{combo=0;hp-=2;MG.sfx(90,.05)}}
  var KEYMAP={d:0,f:1,j:2,k:3};
  return{score:0,get hud(){return '连击 '+combo+'　乐队 '+Math.round(hp)},
  down:function(x,y){var l=Math.max(0,Math.min(3,Math.floor((x-8)/86)));tap(l)},
  key:function(k,dn){if(dn&&KEYMAP[k]!==undefined)tap(KEYMAP[k])},
  update:function(dt){pulse=Math.max(0,pulse-dt*3);if(Math.floor(h.t/B)!==Math.floor((h.t-dt)/B))pulse=1;for(var i=0;i<4;i++)press[i]=Math.max(0,press[i]-dt);
    for(var i=0;i<N.length;i++){var n=N[i];if(!n.d&&h.t-n.t>.2){n.d=-1;combo=0;hp-=4;fb.push({x:LX[n.l],t:.5,s:'漏了',c:'#e8715f'})}}
    for(var i=fb.length-1;i>=0;i--){fb[i].t-=dt;if(fb[i].t<=0)fb.splice(i,1)}
    mood=hp>70?'燃':hp>35?'稳':'慌';
    if(hp<=0)return h.end(false,'乐队散了，打中 '+hit+'/'+total);
    if(h.t>LEN+1.5){var acc=hit/total;this.score=Math.round(sc);return h.end(acc>=.6,'打中 '+hit+'/'+total+'　最高连击 '+best)}
    this.score=Math.round(sc)},
  draw:function(c){c.fillStyle='#1b1630';c.fillRect(0,40,360,520);
    // 舞台上的乐队
    c.fillStyle='#2e2650';c.fillRect(0,56,360,110);var cols=['#e8715f','#5aa9e6','#7fd38d','#c58cf0'];for(var i=0;i<4;i++){var bx=50+i*86,by=118-pulse*6*(i%2?1:-1);MG.circ(c,bx,by,15,cols[i]);MG.box(c,bx-12,by+14,24,24,cols[i],5);if(i===0){MG.box(c,bx-26,by+24,52,10,'#999',3)}if(i===2){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(bx+16,by+26,10,0,6.3);c.stroke()}}
    MG.tx(c,'乐队：'+mood,300,76,13,'#ffc857');
    for(var i=0;i<4;i++){c.fillStyle=press[i]>0?'#4a3d80':'#251f40';c.fillRect(LX[i]-38,170,76,LY-170+30)}
    c.strokeStyle='#ffd34d';c.lineWidth=3;c.beginPath();c.moveTo(0,LY);c.lineTo(360,LY);c.stroke();
    for(var i=0;i<4;i++){MG.circ(c,LX[i],LY,22,press[i]>0?cols[i]:'#0006');c.strokeStyle=cols[i];c.lineWidth=3;c.beginPath();c.arc(LX[i],LY,22,0,6.3);c.stroke();MG.tx(c,'DFJK'[i],LX[i],LY+5,13,'#fff')}
    for(var i=0;i<N.length;i++){var n=N[i];if(n.d===1)continue;var y=LY-(n.t-h.t)*spd;if(y<170||y>LY+60)continue;c.globalAlpha=n.d===-1?.3:1;MG.circ(c,LX[n.l],y,18,cols[n.l]);MG.circ(c,LX[n.l],y,9,'#fff8');c.globalAlpha=1}
    for(var i=0;i<fb.length;i++){c.globalAlpha=fb[i].t*2;MG.tx(c,fb[i].s,fb[i].x,LY-40-(.5-fb[i].t)*40,15,fb[i].c);c.globalAlpha=1}
    MG.bar(c,12,540,120,7,hp/100,hp>35?'#7fd38d':'#e8715f');MG.tx(c,h.t<8*B?'准备':'',180,300,30,'#ffc857')}}}});

// ---------- 月球着陆 ----------
MG.reg({id:'lander',name:'月球着陆',cat:'反应',desc:'控制喷口，轻轻停在着陆台上。',how:'摇杆左右转，推进键点火。速度慢、机身正着落才算成功。燃料有限，指挥中心会提醒你。三个关卡。',ctl:'stick+ab',btns:['推进','稳'],make:function(h){
  var lv=0,S,T,pad,fuel,msg='',msgT=0,sc=0,tip='准备下降。',tipT=2,boom=0,sf=[],cr=false,tt=0;
  function gen(){S={x:60+MG.rnd(0,240),y:90,vx:MG.rnd(-25,25),vy:10,a:0,va:0};fuel=160-lv*15;var n=24,px=1+MG.ri(n-6),pw=5-lv>2?5-lv:3;T=[];var y=380+MG.rnd(-30,30);for(var i=0;i<=n;i++){if(i>=px&&i<=px+pw){}else{y=MG.cl(y+MG.rnd(-45,45),300,500)}T.push(y)}
    var flat=T[px];for(var i=px;i<=px+pw;i++)T[i]=flat;pad={x0:px*360/n,x1:(px+pw)*360/n,y:flat};cr=false;boom=0;tt=0;msg='第 '+(lv+1)+' 关';msgT=1.2;tip='准备下降。';tipT=2}
  gen();
  function gy(x){var n=T.length-1,f=x/360*n,i=Math.floor(MG.cl(f,0,n-1)),k=f-i;return T[i]*(1-k)+T[i+1]*k}
  return{score:0,get hud(){return '燃料 '+Math.max(0,Math.round(fuel))+'　第 '+(lv+1)+'/3 关'},
  update:function(dt){msgT-=dt;tipT-=dt;tt+=dt;if(boom>0){boom-=dt;if(boom<=0){if(cr){return h.end(false,'撞毁了，到第 '+(lv+1)+' 关')}}return}
    var g=22+lv*3;S.va+=h.stick.x*3.4*dt;if(h.b&&fuel>0){S.va*=Math.exp(-5*dt);fuel-=2*dt}S.va*=Math.exp(-.4*dt);S.a+=S.va*dt;
    var th=h.a&&fuel>0;if(th){S.vx+=Math.sin(S.a)*70*dt;S.vy-=Math.cos(S.a)*70*dt;fuel-=18*dt;if(Math.floor(tt*30)%3===0)sf.push({x:S.x-Math.sin(S.a)*14,y:S.y+Math.cos(S.a)*14,vx:-Math.sin(S.a)*60+MG.rnd(-15,15),vy:Math.cos(S.a)*60+MG.rnd(-15,15),t:.4})}
    S.vy+=g*dt;S.x+=S.vx*dt;S.y+=S.vy*dt;if(S.x<10){S.x=10;S.vx=Math.abs(S.vx)*.3}if(S.x>350){S.x=350;S.vx=-Math.abs(S.vx)*.3}
    for(var i=sf.length-1;i>=0;i--){sf[i].t-=dt;sf[i].x+=sf[i].vx*dt;sf[i].y+=sf[i].vy*dt;if(sf[i].t<=0)sf.splice(i,1)}
    var ground=gy(S.x)-12;
    var spd=Math.hypot(S.vx,S.vy);if(tipT<=0){tipT=1.6;var alt=Math.round(pad.y-S.y);if(fuel<30&&fuel>0)tip='燃料不多了。';else if(fuel<=0)tip='没燃料了，靠滑翔。';else if(Math.abs(S.a)>.35)tip='机身歪了，转正。';else if(S.vy>45&&alt<200)tip='太快了，推进。';else if(S.x<pad.x0||S.x>pad.x1)tip=S.x<pad.x0?'往右飘一点。':'往左飘一点。';else tip='很好，保持。'}
    if(S.y>=ground){var onPad=S.x>=pad.x0-3&&S.x<=pad.x1+3&&Math.abs(ground+12-pad.y)<2;var ok=onPad&&S.vy<45&&Math.abs(S.vx)<35&&Math.abs(S.a)<.3;S.y=ground;
      if(ok){sc+=300+Math.round(fuel)*2+Math.round((45-S.vy)*3);lv++;MG.sfx(800,.2);if(lv>=3){this.score=sc;return h.end(true,'三关都停稳了')}msg='着陆成功';msgT=1.5;gen()}else{boom=1.2;cr=true;MG.sfx(80,.4)}}
    this.score=sc},
  draw:function(c){c.fillStyle='#0d1022';c.fillRect(0,40,360,520);for(var i=0;i<40;i++){c.fillStyle='#fff';c.fillRect((i*97)%360,60+(i*53)%380,1.5,1.5)}
    c.fillStyle='#8a8a9a';c.beginPath();c.moveTo(0,560);for(var i=0;i<T.length;i++)c.lineTo(i*360/(T.length-1),T[i]);c.lineTo(360,560);c.fill();c.fillStyle='#ffd34d';c.fillRect(pad.x0,pad.y-2,pad.x1-pad.x0,5);
    for(var i=0;i<sf.length;i++){c.globalAlpha=sf[i].t*2;MG.circ(c,sf[i].x,sf[i].y,4,'#ffa43c');c.globalAlpha=1}
    if(boom>0){MG.circ(c,S.x,S.y,40*(1.2-boom),'#ffb347');MG.circ(c,S.x,S.y,22*(1.2-boom),'#fff')}else{c.save();c.translate(S.x,S.y);c.rotate(S.a);MG.box(c,-9,-10,18,18,'#cfd8f5',4);MG.circ(c,0,-4,5,'#5aa9e6');c.strokeStyle='#cfd8f5';c.lineWidth=2;c.beginPath();c.moveTo(-8,8);c.lineTo(-14,14);c.moveTo(8,8);c.lineTo(14,14);c.stroke();c.restore()}
    // 指挥中心
    MG.box(c,10,46,164,40,'#fff',8);MG.circ(c,28,66,10,'#8fd3a0');MG.tx(c,tip,102,72,13,'#1b1b2b');
    MG.tx(c,'速度 '+Math.round(Math.hypot(S.vx,S.vy)),300,66,12,Math.abs(S.vy)<45?'#7fd38d':'#e8715f');
    if(msgT>0)MG.tx(c,msg,180,250,28,'#ffc857')}}}});

// ---------- 钓鱼比赛 ----------
MG.reg({id:'fish',name:'钓鱼比赛',cat:'反应',desc:'跟岸边的老渔夫比，九十秒谁钓得多。',how:'摇杆左右划船。按住下钩键放线，松手收线。鱼咬钩后按住钩键让绿条追上鱼，别让它跑掉。鱼价码头猫收。',ctl:'stick+ab',btns:['钩','钩'],make:function(h){
  var SEA=140,T0=90,BX=180,hook=null,F=[],mode='sail',reel={y:.5,v:0,fy:.5,fv:0,p:.3,t:0},got=[],sc=0,rival={sc:0,t:6,say:''},msg='',msgT=0,RS=0,fishT=0,KINDS=[{n:'小鱼',v:10,c:'#9fd3ff',d:60,hard:.5},{n:'鲫鱼',v:25,c:'#c9b27a',d:120,hard:.8},{n:'大鲈鱼',v:60,c:'#5ad1e6',d:190,hard:1.1},{n:'金鱼',v:120,c:'#ffb347',d:260,hard:1.5}];
  function spawn(){var k=Math.random()<.5?0:Math.random()<.6?1:Math.random()<.75?2:3;var d=KINDS[k].d+MG.rnd(-20,20);F.push({k:k,x:Math.random()<.5?-20:380,y:SEA+d,v:(Math.random()<.5?-1:1)*MG.rnd(25,50),t:0});F[F.length-1].v=F[F.length-1].x<0?Math.abs(F[F.length-1].v):-Math.abs(F[F.length-1].v)}
  for(var i=0;i<9;i++){spawn();F[i].x=MG.rnd(10,350)}
  return{score:0,get hud(){return '我 '+sc+'　老渔夫 '+rival.sc+'　'+Math.max(0,Math.ceil(T0-h.t))+' 秒'},
  update:function(dt){msgT-=dt;fishT-=dt;if(h.t>=T0){this.score=sc;return h.end(sc>rival.sc,'我 '+sc+' 对 '+rival.sc)}
    if(mode==='sail'||mode==='drop'){BX=MG.cl(BX+h.stick.x*90*dt,30,330)}
    // 老渔夫
    rival.t-=dt;if(rival.t<=0){rival.t=MG.rnd(9,16);var k=Math.random()<.5?0:Math.random()<.6?1:2;rival.sc+=KINDS[k].v;rival.say='钓到'+KINDS[k].n;msg='';rival.sayT=1.5}if(rival.sayT>0)rival.sayT-=dt;
    for(var i=F.length-1;i>=0;i--){var f=F[i];f.t+=dt;if(!(mode==='reel'&&hook&&hook.f===f)){f.x+=f.v*dt;f.y+=Math.sin(f.t*2)*10*dt}if(f.x<-40||f.x>400){F.splice(i,1)}}
    if(F.length<9&&Math.random()<dt*1.2)spawn();
    if(mode==='sail'){if(h.pa||h.pb){mode='drop';hook={x:BX,y:SEA+4,f:null}}}
    else if(mode==='drop'){if(h.a||h.b){hook.y+=140*dt}else{hook.y-=200*dt;if(hook.y<=SEA){mode='sail';hook=null;return}}hook.x+=(BX-hook.x)*dt*6;hook.y=MG.cl(hook.y,SEA,500);
      for(var i=0;i<F.length;i++){var f=F[i];if(Math.hypot(f.x-hook.x,f.y-hook.y)<18){hook.f=f;mode='reel';reel={y:.5,v:0,fy:.5,fv:0,p:.3,t:0};MG.sfx(600,.06);break}}}
    else if(mode==='reel'){var kd=KINDS[hook.f.k];reel.t+=dt;var up=(h.a||h.b)?1:-1;reel.v+=up*2.6*dt;reel.v*=Math.exp(-3*dt);reel.y=MG.cl(reel.y+reel.v*dt*1.8,.05,.95);
      reel.fv+=(Math.random()-.5)*8*dt*kd.hard;reel.fv*=Math.exp(-1.2*dt);reel.fy=MG.cl(reel.fy+reel.fv*dt*2,.1,.9);if(reel.fy<=.1||reel.fy>=.9)reel.fv*=-1;
      var on=Math.abs(reel.y-reel.fy)<.12;reel.p+=(on?.22:-.16)*dt;if(reel.p>=1){var k=hook.f.k;sc+=KINDS[k].v;got.push(k);F.splice(F.indexOf(hook.f),1);msg='钓到 '+KINDS[k].n+' '+KINDS[k].v;msgT=1.4;MG.sfx(900,.1);mode='drop';hook.f=null;hook.y=SEA+4;mode='sail';hook=null}
      else if(reel.p<=0){msg='鱼跑了';msgT=1;MG.sfx(100,.1);hook.f.v*=2;mode='sail';hook=null}}
    this.score=sc},
  draw:function(c){c.fillStyle='#bfe3ff';c.fillRect(0,40,360,SEA-40);c.fillStyle='#3a7ab8';c.fillRect(0,SEA,360,420);c.fillStyle='#2b5f94';c.fillRect(0,SEA+160,360,260);c.fillStyle='#244f7c';c.fillRect(0,SEA+280,360,140);
    c.strokeStyle='#ffffff55';c.lineWidth=2;c.beginPath();for(var x=0;x<=360;x+=12)c.lineTo(x,SEA+Math.sin(x/16+h.t*2)*2);c.stroke();
    // 码头猫（收鱼）
    MG.box(c,4,SEA-24,60,30,'#8a5a2b',3);MG.circ(c,34,SEA-38,11,'#e8d3a5');MG.box(c,26,SEA-28,16,10,'#e8d3a5',3);MG.tx(c,'收鱼价',34,SEA-56,11,'#3a2a00');
    // 老渔夫
    MG.box(c,300,SEA-4,52,10,'#6b4a3a',3);MG.circ(c,326,SEA-20,10,'#d9d9e6');MG.box(c,320,SEA-12,12,10,'#6a8fc0',3);c.strokeStyle='#5a3a1a';c.lineWidth=2;c.beginPath();c.moveTo(332,SEA-16);c.lineTo(354,SEA-40);c.stroke();MG.tx(c,'老渔夫',326,SEA-40,11,'#1b1b2b');if(rival.sayT>0)MG.box(c,236,SEA-70,90,22,'#fff',6),MG.tx(c,rival.say,281,SEA-55,12,'#1b1b2b');
    for(var i=0;i<F.length;i++){var f=F[i],kd=KINDS[f.k],dr=f.v>0?1:-1;c.save();c.translate(f.x,f.y);c.scale(dr,1);c.fillStyle=kd.c;c.beginPath();c.ellipse(0,0,13,7,0,0,6.3);c.fill();c.beginPath();c.moveTo(-10,0);c.lineTo(-20,-6);c.lineTo(-20,6);c.fill();c.fillStyle='#10162a';c.fillRect(6,-3,2,2);c.restore()}
    // 我的船
    MG.box(c,BX-30,SEA-4,60,12,'#b5653a',4);MG.circ(c,BX,SEA-18,11,'#ffb347');MG.box(c,BX-6,SEA-10,12,8,'#ffb347',3);c.strokeStyle='#5a3a1a';c.lineWidth=2;c.beginPath();c.moveTo(BX+4,SEA-12);c.lineTo(BX+26,SEA-34);c.stroke();
    if(hook){c.strokeStyle='#fff';c.lineWidth=1;c.beginPath();c.moveTo(BX+26,SEA-34);c.lineTo(hook.x,hook.y);c.stroke();MG.circ(c,hook.x,hook.y,3,'#ddd')}
    if(mode==='reel'){MG.box(c,300,200,36,260,'#0008',6);var zy=200+(1-reel.y)*260;MG.box(c,302,zy-30,32,60,'#7fd38d88',4);var fy=200+(1-reel.fy)*260;MG.circ(c,318,fy,8,KINDS[hook.f.k].c);MG.bar(c,300,466,36,7,reel.p,'#ffd34d')}
    var cnt=[0,0,0,0];got.forEach(function(k){cnt[k]++});MG.tx(c,'小鱼 '+cnt[0]+'　鲫鱼 '+cnt[1]+'　鲈鱼 '+cnt[2]+'　金鱼 '+cnt[3],180,545,12,'#cfd8f5');
    if(msgT>0)MG.tx(c,msg,180,100,22,'#1b3a5a')}}}});
// 小游戏壳：分类、列表、开一局、结算。MG.mount(root,{getBest,setBest,onExit})
MG.CSS='.mg{--b:#0f1530;--p:#1a2244;--l:#2f3b6b;--f:#e8ecfb;--d:#9aa6cf;--g:#ffc857;position:relative;background:var(--b);color:var(--f);font:15px/1.4 system-ui,"Noto Sans SC",sans-serif;height:100%;display:flex;flex-direction:column;box-sizing:border-box;user-select:none;-webkit-user-select:none}.mg *{box-sizing:border-box}.mg-h{display:flex;justify-content:space-between;align-items:center;padding:10px 12px}.mg-h b{font-size:18px;color:var(--g)}.mg button{font:inherit;color:var(--f);cursor:pointer}.mg button:focus-visible{outline:3px solid var(--f);outline-offset:2px}.mg-sb{padding:6px 12px;border-radius:14px;border:1px solid var(--l);background:transparent}.mg-t{display:flex;gap:6px;padding:0 12px 8px;overflow-x:auto}.mg-t button{flex:1 1 0;min-width:0;padding:7px 4px;border-radius:8px;border:1px solid var(--l);background:transparent;color:var(--d)}.mg-t button.on{background:var(--p);color:var(--f);border-color:var(--g)}.mg-l{flex:1;overflow:auto;padding:0 12px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;align-content:start}.mg-c{text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--l);background:var(--p)}.mg-c b{display:block;font-size:16px}.mg-c small{display:block;color:var(--d);margin-top:2px;font-size:13px}.mg-c i{display:block;color:var(--g);font-style:normal;font-size:12px;margin-top:4px}.mg-p{position:absolute;inset:0;background:var(--b);display:none;flex-direction:column}.mg-p.on{display:flex}.mg-pb{display:flex;justify-content:space-between;align-items:center;padding:8px 12px}.mg-pb button{padding:6px 14px;border-radius:14px;border:1px solid var(--l);background:transparent}.mg-cv{flex:1;min-height:0;position:relative}.mg-cv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}.mg-r{position:absolute;inset:0;background:#070a18dd;display:none;align-items:center;justify-content:center;padding:16px}.mg-r.on{display:flex}.mg-rc{background:var(--p);border:1px solid var(--l);border-radius:12px;padding:18px;max-width:340px;width:100%;text-align:center}.mg-rc h2{margin:0 0 6px;color:var(--g)}.mg-rc p{margin:4px 0;color:var(--d)}.mg-rc button{margin:10px 4px 0;padding:10px 18px;border-radius:8px;border:0;background:var(--g);color:#2a1d00;font-weight:600}.mg-rc button.g{background:transparent;color:var(--d);border:1px solid var(--l)}.mg-rd{max-width:340px;text-align:left}.mg-rd h2{text-align:center}';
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
  function tabs(){$('mg-t').style.display='none';return;$('mg-t').innerHTML=MG.cats.map(function(c){return '<button data-c="'+c+'" class="'+(c===cat?'on':'')+'">'+c+'</button>'}).join('');$('mg-t').querySelectorAll('button').forEach(function(b){b.onclick=function(){cat=b.dataset.c;tabs();list()}})}
  function list(){var gs=MG.games;$('mg-l').innerHTML=gs.map(function(g){var b=best(g.id);return '<button class="mg-c" data-i="'+g.id+'"><b>'+g.name+'</b><small>'+g.desc+'</small><i>'+(b?'最高 '+b:'没玩过')+'</i></button>'}).join('')||'<p style="color:var(--d)">这一类还没有游戏。</p>';$('mg-l').querySelectorAll('.mg-c').forEach(function(b){b.onclick=function(){play(b.dataset.i)}})}
  function rules(g){return '<h2>'+g.name+'</h2><p>'+g.desc+'</p>'+(g.how?'<p>'+g.how+'</p>':'')+'<button id="mg-go">开始</button><button class="g" id="mg-no">不玩了</button>'}
  function play(id){var g=MG.games.filter(function(x){return x.id===id})[0];if(!g)return;cur=g;$('mg-p').classList.add('on');$('mg-nm').textContent=g.name;var rc=$('mg-rc'),rr=$('mg-r');rc.className='mg-rc mg-rd';rc.innerHTML=rules(g);rr.classList.add('on');$('mg-go').onclick=function(){begin(g)};$('mg-no').onclick=quit;$('mg-go').focus()}
  function begin(g){if(run)run.stop();var rr=$('mg-r');rr.classList.remove('on');var cv=document.createElement('canvas');var box=$('mg-cv');box.innerHTML='';box.appendChild(cv);run=MG.Run(cv,g,{onEnd:function(res){fin(g,res)}});run.start();MG.run=run}
  function fin(g,res){var b=best(g.id),nb=res.score>b;if(nb)setBest(g.id,res.score);var rc=$('mg-rc');rc.className='mg-rc';rc.innerHTML='<h2>'+(res.win?'赢了':'结束')+'</h2><p>'+(res.msg||'')+'</p><p>得分 '+res.score+(nb?'，新纪录':'，最高 '+b)+'</p><button id="mg-ag">再来一局</button><button class="g" id="mg-bk2">回列表</button>';setTimeout(function(){$('mg-r').classList.add('on');$('mg-ag').onclick=function(){begin(g)};$('mg-bk2').onclick=quit;$('mg-ag').focus()},700)}
  function quit(){if(run){run.stop();run=null;MG.run=null}$('mg-r').classList.remove('on');$('mg-p').classList.remove('on');list()}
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
        '80 个小游戏都在一张列表里。<br>点一个，先看规则，再点开始。<br>手机用左下摇杆和右下按钮。<br>电脑用 WASD 或方向键，J 和 K 是两个按钮。<br>每个游戏里都能关声音。<br>' +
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
}
function mgExit() {
    if (!mgRoot) return;
    try { mgApi.quit(); } catch (e) { }
    if (mgRoot.parentNode) mgRoot.parentNode.removeChild(mgRoot);
    mgRoot = null; mgApi = null;
    nav('screen-lobby'); selectGameMode('minigames');
}
