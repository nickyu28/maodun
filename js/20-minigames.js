// ══════════════ 小游戏（大厅里的一个模式）══════════════
// 23 个单人小游戏，列表里平铺，不分类标签（代码里的 cat 只是整理用）。全局名都以 MG 开头，自己画自己的 canvas，不碰 3D 场景。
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
        '23 个小游戏都在一张列表里。<br>点一个，先看规则，再点开始。<br>手机用左下摇杆和右下按钮。<br>电脑用 WASD 或方向键，J 和 K 是两个按钮。<br>每个游戏里都能关声音。<br>' +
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
