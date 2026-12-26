# 把 docs/brawl-proto.html（作者玩的丑版，规则数字以它为准）转成 games/brawl.html（游戏里用的壳版）
# 用法：python3 tools/brawl-sync.py   丑版更新后重跑一遍，再跑冒烟 BW1
import re
s=open('docs/brawl-proto.html',encoding='utf-8').read()
def rep(a,b):
    global s
    assert a in s,a
    s=s.replace(a,b,1)
rep('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','../vendor/three-r128.min.js')
rep('<title>猫猫对战丑版</title>','<title>对战</title>')
rep('<h1>猫猫对战 丑版</h1>','<h1>对战</h1>')
rep("const $=id=>document.getElementById(id);","const $=id=>document.getElementById(id);\nconst CFG=(()=>{try{return JSON.parse(decodeURIComponent(location.hash.slice(1)))}catch(e){return{}}})(),TSTON=!!CFG.test;\nconst toParent=o=>{try{parent.postMessage(Object.assign({src:'brawl'},o),'*')}catch(e){}};")
rep("const DEF=[['你','#2f8cff',0],","const DEF0=[['你','#2f8cff',0],")
rep("const SPAWN=","const DEF=DEF0.map((d,i)=>[d[0],(CFG.cols&&CFG.cols[i])||d[1],d[2]]);\nwindow.BWT=()=>A;// 给冒烟和截图用的口子\nconst SPAWN=")
rep("$('tbtn').hidden=!$('intro').hidden||over;","$('tbtn').hidden=!TSTON||!$('intro').hidden||over;")
rep("bA.classList.remove('on');tstOpen([$('endT').textContent,$('endP').textContent]);","bA.classList.remove('on');toParent({type:'end',win:!!(win&&win.name==='你'),ko:A[0].ko,hill:Math.round(A[0].hillT),lives:Math.max(0,A[0].lives),n:A.length});tstOpen([$('endT').textContent,$('endP').textContent]);")
rep("function tstOpen(res){","function tstOpen(res){$('tpb').hidden=!TSTON;$('tpx').style.display=TSTON?'':'none';")
rep('<button id="tbtn" hidden>测试</button>','<button id="xbtn" style="position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:calc(8px + env(safe-area-inset-left,0px));z-index:9;padding:6px 12px;border-radius:10px;border:2px solid #ffffff60;background:#0b1030cc;color:#fff;font:inherit;font-size:14px">退出</button><button id="tbtn" hidden>测试</button>')
rep("$('again').onclick=","$('xbtn').onclick=()=>toParent({type:'exit'});addEventListener('keydown',e=>{if(e.key==='Escape')toParent({type:'esc'})});\n$('again').onclick=")
rep("cnt=0,firstGame=true,simT=0;","cnt=0,firstGame=CFG.practice!==0,simT=0;")
rep("function goCount(){phase='count';","function goCount(){firstGame=false;phase='count';")
# 手机：隐藏按键提示条和长规则；练习窗挪左边；虚线提示抬到按钮上方
rep("#hint span{","@media (pointer:coarse){#hint{display:none}.intro-long{display:none}}\n@media (max-width:700px){#mini{width:104px!important;height:68px!important}#hud{padding:0 118px 0 64px}}\n#hint span{")
rep("#coach{position:fixed;top:calc(62px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(340px,calc(100% - 32px))","#coach{position:fixed;top:calc(62px + env(safe-area-inset-top,0px));left:calc(10px + env(safe-area-inset-left,0px));width:min(300px,calc(100% - 32px))")
rep("bottom:calc(24px + env(safe-area-inset-bottom,0px));padding:8px 12px;border-radius:12px;background:#0b1030cc;border:2px dashed","bottom:calc(270px + env(safe-area-inset-bottom,0px));padding:8px 12px;border-radius:12px;background:#0b1030cc;border:2px dashed")
i=s.index('<div class="ov" id="intro"><div class="card">')
h=s.index('<h1>对战</h1>',i)
j=s.index('灵感来自',h)
first=True;out=[]
for ln in s[h:j].split('\n'):
    if ln.startswith('<p>'):
        if first: first=False
        else: ln=ln.replace('<p>','<p class="intro-long">',1)
    out.append(ln)
s=s[:h]+'\n'.join(out)+s[j:]

rep("const C=new THREE.PerspectiveCamera(58,1,.1,220);","const C=new THREE.PerspectiveCamera(58,1,.1,220);window.BWC=C;")
# ── 猫盾身体（作者 12-26）：台上的猫换成游戏里的猫盾，玩法和数值一个字不动，只换看得见的身体 ──
# 在游戏里（iframe）借用大厅页的 raceMakeBody（身体用大厅的 THREE 造、放进这页自己的场景，渲染器还是这页自己的，不然会被当成 WebGL1），跟别的模式同一个身体、同一套表情配饰；
# 单独打开这个页面（没有大厅）就退回丑版的方块猫。
rep('<script src="../vendor/three-r128.min.js"></script>',"<script src=\"../vendor/three-r128.min.js\"></script><script>try{if(parent!==window&&parent.raceMakeBody&&parent.THREE)window.MD=parent}catch(e){}</script>")
rep("function makeCat(col,me){","function makeCatBlock(col,me){")
rep("function drawLabel(a){", r"""const MS=.18;// 猫盾身体缩到跟原来的方块猫一样大：宽约 1.1、高约 2.5，碰撞不变
function makeCat(col,me,idx){
  const r=makeCatBlock(col,me);
  if(!window.MD||idx==null)return r;
  const g=r.g,lk=(CFG.looks&&CFG.looks[idx])||{};
  if(g.children[9]!==r.ham)return r;
  for(let i=0;i<9;i++)g.children[i].visible=false;// 原来的方块身体、头、耳朵、眼睛、鼻子、尾巴、爪子
  const vis=MD.raceMakeBody(col,null,true,lk.a||null,lk.f||'cat');
  const ring=vis.userData.ring;if(ring)ring.visible=false;
  // 大厅页造的东西放进这页渲染：几何的数组要换成这页的类型（跨页的索引数组会被当成 float 画不出来），贴图也要换成这页的
  const xg=new Map();
  vis.traverse(o=>{if(!o.isMesh)return;const g0=o.geometry;let ng=xg.get(g0);
    if(!ng){ng=new THREE.BufferGeometry();
      for(const k in g0.attributes){const at=g0.attributes[k];ng.setAttribute(k,new THREE.BufferAttribute(new Float32Array(at.array),at.itemSize))}
      if(g0.index)ng.setIndex(new THREE.BufferAttribute(g0.index.count>65535?new Uint32Array(g0.index.array):new Uint16Array(g0.index.array),1));
      g0.groups.forEach(q=>ng.addGroup(q.start,q.count,q.materialIndex));xg.set(g0,ng);
      if(g0.type==='PlaneGeometry'&&g0.parameters.width===4.2)ng.userData.face=1}
    o.geometry=ng;const m=o.material;
    if(m&&m.map&&m.map.image&&THREE[m.type]){const t=new THREE.CanvasTexture(m.map.image);o.material=new THREE[m.type]({map:t,color:m.color.getHex(),transparent:m.transparent,depthWrite:m.depthWrite,depthTest:m.depthTest,opacity:m.opacity,side:m.side,blending:m.blending,alphaTest:m.alphaTest});
      if(ng.userData.face){o.position.z+=.3;o.renderOrder=1}}});
  vis.scale.setScalar(MS);vis.position.y=-1.1;
  const pivot=new THREE.Group();pivot.position.y=1.1;pivot.add(vis);g.add(pivot);
  const tm=new THREE.MeshLambertMaterial({color:col}),tg=new THREE.Group();tg.position.set(0,.75,-.5);
  const tb=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.8),tm);tb.position.z=-.4;tg.add(tb);
  const tb2=new THREE.Mesh(new THREE.BoxGeometry(.28,.28,.28),new THREE.MeshLambertMaterial({color:'#ffffff'}));tb2.position.z=-.85;tg.add(tb2);g.add(tg);
  const U=vis.userData;
  r.bm=U.body.material;r.pm=U.hands[1].material;r.tail=tg;r.pivot=pivot;r.legs=U.legs;r.arms=U.arms;r.hands=U.hands;r.ears=U.ears;
  r.punch=function(sw,ch){// 挥爪：右手往前抡、手变大，左手跟着带一下；攒力时两手往后拉
    U.arms[1].rotation.x=-sw*2.4+ch*.9;U.arms[0].rotation.x=-sw*.7+ch*.9;
    const k=1+sw*1.5+ch*.4;U.hands[1].scale.setScalar(k);U.hands[0].scale.setScalar(1+ch*.4);};
  r.anim=function(now,spd,a){// 跑起来腿甩、耳朵抖；被打飞整只翻滚；晕了转圈歪头
    const w=Math.min(1,spd/6),t=now/(70-w*10);
    U.legs[0].rotation.x=Math.sin(t)*.9*w;U.legs[1].rotation.x=-Math.sin(t)*.9*w;
    U.ears[0].rotation.z=.06+Math.sin(now/130+idx)*.05+w*.12;U.ears[1].rotation.z=-.06-Math.sin(now/130+idx)*.05-w*.12;
    pivot.position.y=1.1+(a.ground&&w>.1?Math.abs(Math.sin(t))*.07:0);
    if(a.stun>0&&!a.ground)pivot.rotation.x=now/85;else pivot.rotation.x*=.6;
    if(a.stun>0&&a.ground)pivot.rotation.z=Math.sin(now/90)*.25;else pivot.rotation.z*=.6;};
  return r;
}
function drawLabel(a){""")
rep("function drawLabel(a){\n  const x=a.m.lab.getContext('2d');x.clearRect(0,0,256,96);\n  x.fillStyle='#0b1030dd';x.fillRect(18,8,220,34);x.fillStyle=a.col;x.font='bold 24px sans-serif';x.textAlign='center';x.fillText(a.name,128,34);\n  x.fillStyle='#0b1030dd';x.fillRect(18,50,220,18);x.fillStyle=a.hp>50?'#4cd964':a.hp>25?'#ffc84a':'#ff5a5a';x.fillRect(21,53,214*a.hp/100,12);\n  for(let i=0;i<Math.max(3,a.lives);i++){x.fillStyle=i<a.lives?'#ffd36b':'#ffffff40';x.beginPath();x.arc(104+i*24,84,7,0,7);x.fill()}",
"function drawLabel(a){\n  const x=a.m.lab.getContext('2d');x.clearRect(0,0,256,116);\n  if(a.title){x.fillStyle='#0b1030dd';x.fillRect(58,0,140,20);x.fillStyle=a.title.c;x.font='bold 15px sans-serif';x.textAlign='center';x.fillText(a.title.n,128,16)}\n  x.fillStyle='#0b1030dd';x.fillRect(18,28,220,34);x.fillStyle=a.col;x.font='bold 24px sans-serif';x.textAlign='center';x.fillText(a.name,128,54);\n  x.fillStyle='#0b1030dd';x.fillRect(18,70,220,18);x.fillStyle=a.hp>50?'#4cd964':a.hp>25?'#ffc84a':'#ff5a5a';x.fillRect(21,73,214*a.hp/100,12);\n  for(let i=0;i<Math.max(3,a.lives);i++){x.fillStyle=i<a.lives?'#ffd36b':'#ffffff40';x.beginPath();x.arc(104+i*24,104,7,0,7);x.fill()}")
rep("lab.width=256;lab.height=96;","lab.width=256;lab.height=116;")
rep("spr.scale.set(2.6,.975,1);spr.position.y=2.9;","spr.scale.set(2.6,1.18,1);spr.position.y=3.2;")
rep("mark.position.y=3.75;","mark.position.y=4.1;")
rep("a.m.mark.position.y=3.75+","a.m.mark.position.y=4.1+")
rep("a.bty.position.y=3.4;","a.bty.position.y=3.9;")
rep("m:makeCat(d[1],!d[2]),","m:makeCat(d[1],!d[2],i),title:(CFG.looks&&CFG.looks[i]&&CFG.looks[i].t)||null,")
rep("makeCat(a.col,false)","makeCat(a.col,false,A.indexOf(a))")
rep("a.m.paw.position.set(.45-sw*.4,.9+sw*.35,.5+sw*.8);a.m.paw.rotation.y=sw*.8;","if(a.m.punch)a.m.punch(sw,a.charge>.3?Math.min(1,(a.charge-.3)/.6):0);else{a.m.paw.position.set(.45-sw*.4,.9+sw*.35,.5+sw*.8);a.m.paw.rotation.y=sw*.8}")
rep("a.m.tail.rotation.x=.6+Math.sin(now/180+a.p.x)*.25;","a.m.tail.rotation.x=a.m.anim?.35+Math.sin(now/180+a.p.x)*.25:.6+Math.sin(now/180+a.p.x)*.25;if(a.m.anim)a.m.anim(now,Math.hypot(a.v.x,a.v.z),a);")

open('games/brawl.html','w',encoding='utf-8').write(s)
print('ok')
