/* 小游戏顶上的小舞台：一只猫和一个场景，答对答错猫会有表情。用法：Stage.init(canvas,'court'|'earth'|'road'|'calendar'|'week'); Stage.mood('happy'|'sad'|'think'|'idle'); Stage.set(0..1) 给场景一个进度 */
var Stage=(function(){
var cv,cx,bx,bg,oc,W,H,theme='court',mood='idle',moodT=0,prog=0,t0=performance.now(),parts=[],raf=0;
function size(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;oc.width=Math.max(1,W*devicePixelRatio);oc.height=Math.max(1,H*devicePixelRatio);cx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);var vw=innerWidth,vh=innerHeight;bg.width=vw*devicePixelRatio;bg.height=vh*devicePixelRatio;bx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function cat(x,y,s,extra){var tt=(performance.now()-t0)/1000,m=moodT>0?mood:'idle';cx.save();cx.translate(x,y);cx.scale(s,s);
 var jump=m==='happy'?-Math.abs(Math.sin(tt*9))*6:0;cx.translate(0,jump);
 cx.fillStyle='#e8964a';cx.beginPath();cx.ellipse(0,26,26,22,0,0,7);cx.fill();cx.strokeStyle='#e8964a';cx.lineWidth=7;cx.lineCap='round';cx.beginPath();cx.moveTo(22,32);cx.quadraticCurveTo(44,28+Math.sin(tt*3)*6,38,6);cx.stroke();
 cx.beginPath();cx.arc(0,-6,24,0,7);cx.fill();cx.beginPath();cx.moveTo(-20,-18);cx.lineTo(-17,-42);cx.lineTo(-4,-26);cx.moveTo(20,-18);cx.lineTo(17,-42);cx.lineTo(4,-26);cx.fill();
 cx.fillStyle='#f6c98a';cx.beginPath();cx.ellipse(0,2,13,9,0,0,7);cx.fill();
 cx.fillStyle='#222';cx.strokeStyle='#222';cx.lineWidth=2.5;
 if(m==='happy'){cx.beginPath();cx.arc(-9,-8,4,Math.PI,0);cx.stroke();cx.beginPath();cx.arc(9,-8,4,Math.PI,0);cx.stroke()}
 else if(m==='sad'){cx.beginPath();cx.moveTo(-14,-9);cx.lineTo(-5,-5);cx.moveTo(14,-9);cx.lineTo(5,-5);cx.stroke();cx.fillStyle='#6fb6ff';cx.beginPath();cx.arc(-10,2,2.5,0,7);cx.fill()}
 else{var bl=(Math.floor(tt*.9)%4===0&&(tt*.9%1)<.1);if(bl){cx.beginPath();cx.moveTo(-13,-7);cx.lineTo(-5,-7);cx.moveTo(5,-7);cx.lineTo(13,-7);cx.stroke()}else{cx.beginPath();cx.arc(-9,-7,3.4,0,7);cx.arc(9,-7,3.4,0,7);cx.fill()}}
 cx.fillStyle='#e07a5a';cx.beginPath();cx.arc(0,-1,2.2,0,7);cx.fill();cx.strokeStyle='#222';cx.lineWidth=1.5;cx.beginPath();var mo=m==='happy'?4:m==='sad'?-3:1;cx.moveTo(-5,5);cx.quadraticCurveTo(0,5+mo,5,5);cx.stroke();
 if(extra)extra(m,tt);cx.restore()}
var T={
court:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3a2a22');g.addColorStop(1,'#5a3f2a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 cx.fillStyle='#2a1c16';for(var i=0;i<6;i++)cx.fillRect(W*(i+.5)/6-14,10,28,H-50);cx.fillStyle='#ffe9a0';cx.beginPath();cx.arc(W*.12,28,16,0,7);cx.fill();cx.fillStyle='#fff';cx.fillRect(W*.12-1,14,2,28);cx.fillRect(W*.12-12,27,24,2);
 cx.fillStyle='#7a5230';cx.fillRect(0,H-34,W,34);cx.fillStyle='#9a6a3c';cx.fillRect(0,H-34,W,5);
 cat(W/2,H-52,1.05,function(m,tt){cx.fillStyle='#f4f4f8';cx.beginPath();cx.arc(-18,-24,9,0,7);cx.arc(18,-24,9,0,7);cx.arc(-22,-10,8,0,7);cx.arc(22,-10,8,0,7);cx.fill();
  var sw=m==='happy'||m==='sad'?Math.sin(moodT*14)*.9:0;cx.save();cx.translate(34,22);cx.rotate(-.9+(moodT>0?Math.max(0,sw):0));cx.fillStyle='#6a4a22';cx.fillRect(-3,-24,6,26);cx.fillStyle='#8a5e2c';rr(-12,-30,24,10,3);cx.fill();cx.restore()});
 cx.fillStyle='#4a3020';rr(W/2-60,H-30,120,22,4);cx.fill()},
earth:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05060f');g.addColorStop(1,'#141a3a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 cx.fillStyle='#fff';for(var i=0;i<30;i++){cx.globalAlpha=.4+.4*Math.sin(tt*2+i);cx.fillRect((i*83)%W,(i*37)%H,1.6,1.6)}cx.globalAlpha=1;
 var ex=W*.7,ey=H*.5,r=H*.36;var gg=cx.createRadialGradient(ex-r*.3,ey-r*.3,4,ex,ey,r);gg.addColorStop(0,'#6fc3ff');gg.addColorStop(1,'#1c4a9a');cx.fillStyle=gg;cx.beginPath();cx.arc(ex,ey,r,0,7);cx.fill();
 cx.save();cx.beginPath();cx.arc(ex,ey,r,0,7);cx.clip();cx.fillStyle='#4aa860';var o=(tt*8)%(r*2.4);[[-.5,-.3,.5,.3],[.2,.1,.6,.35],[-.2,.5,.4,.2]].forEach(function(b,k){var bx=ex+b[0]*r*2-o+(k%2?r*2.4:0);for(var rep=0;rep<2;rep++){cx.beginPath();cx.ellipse(bx+rep*r*2.4,ey+b[1]*r,b[2]*r*.6,b[3]*r*.6,0,0,7);cx.fill()}});cx.restore();
 cx.strokeStyle='rgba(255,255,255,.25)';cx.lineWidth=3;cx.beginPath();cx.arc(ex,ey,r+3,0,7);cx.stroke();
 var n=Math.round(prog*5);for(var s=0;s<5;s++){var sx=W*.08+s*26,sy=18;cx.fillStyle=s<n?'#ffc857':'rgba(255,255,255,.18)';cx.beginPath();for(var k=0;k<10;k++){var a=-Math.PI/2+k*Math.PI/5,rad=k%2?5:11;cx.lineTo(sx+Math.cos(a)*rad,sy+Math.sin(a)*rad)}cx.closePath();cx.fill()}
 cat(W*.3,H-44,.95,function(m){cx.fillStyle='rgba(200,230,255,.35)';cx.strokeStyle='#cfe8ff';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,-6,32,0,7);cx.fill();cx.stroke()})},
road:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8ec8ff');g.addColorStop(1,'#d8efff');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 cx.fillStyle='#ffe27a';cx.beginPath();cx.arc(W*.85,26,16,0,7);cx.fill();cx.fillStyle='#fff';[[.2,24],[.55,40]].forEach(function(c,k){var cxp=((c[0]*W+tt*10)%(W+80))-40;cx.beginPath();cx.ellipse(cxp,c[1],28,9,0,0,7);cx.ellipse(cxp+16,c[1]-5,18,8,0,0,7);cx.fill()});
 cx.fillStyle='#6fb86a';cx.fillRect(0,H-44,W,44);cx.fillStyle='#8a8f9e';cx.fillRect(0,H-26,W,16);cx.fillStyle='#fff';var off=(tt*40)%40;for(var x=-40+off;x<W;x+=40)cx.fillRect(x,H-19,20,3);
 cx.fillStyle='#e0a050';for(var h=0;h<4;h++){var hx=((h*W*.3-tt*20)%(W*1.2)+W*1.2)%(W*1.2)-40;cx.fillRect(hx,H-72,34,28);cx.fillStyle='#a8442a';cx.beginPath();cx.moveTo(hx-4,H-72);cx.lineTo(hx+17,H-90);cx.lineTo(hx+38,H-72);cx.fill();cx.fillStyle='#e0a050'}
 var cxp=W*.15+prog*W*.55;cat(cxp,H-48,.8,function(){})},
calendar:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2a2f66');g.addColorStop(1,'#4a4f8a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 var px=W*.62,py=14,pw=Math.min(150,W*.34),ph=H-26;cx.fillStyle='#fff';rr(px,py,pw,ph,8);cx.fill();cx.fillStyle='#d52b1e';rr(px,py,pw,24,8);cx.fill();cx.fillRect(px,py+14,pw,10);cx.fillStyle='#fff';cx.font='bold 13px system-ui';cx.textAlign='center';cx.fillText('日历',px+pw/2,py+17);
 cx.fillStyle='#1a1f3d';cx.font='bold 30px system-ui';cx.fillText(String(1+Math.floor(prog*30)),px+pw/2,py+ph-18);cx.fillStyle='#bbb';for(var k=0;k<3;k++){cx.beginPath();cx.arc(px+pw*(.25+k*.25),py,3,0,7);cx.fill()}
 cat(W*.25,H-44,.95,function(m,tt){cx.fillStyle='#ffd23f';cx.beginPath();cx.moveTo(-14,-40);cx.lineTo(0,-64);cx.lineTo(14,-40);cx.closePath();cx.fill()})},
market:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0e1a3a');g.addColorStop(1,'#1c2a5a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 cx.strokeStyle='rgba(255,255,255,.07)';cx.lineWidth=1;for(var gy=30;gy<H;gy+=24){cx.beginPath();cx.moveTo(0,gy);cx.lineTo(W,gy);cx.stroke()}
 var pts=window.__mk||[.5,.5],n=pts.length;cx.strokeStyle=(pts[n-1]>=pts[0])?'#6fe0a0':'#ff7a6b';cx.lineWidth=3;cx.beginPath();pts.forEach(function(v,i){var x=W*.38+i/(Math.max(1,n-1))*W*.58,y=H-26-v*(H-70);i?cx.lineTo(x,y):cx.moveTo(x,y)});cx.stroke();
 cx.fillStyle='rgba(10,14,34,.8)';cx.fillRect(0,0,W,22);cx.fillStyle='#ffd23f';cx.font='12px system-ui';cx.textAlign='left';var tk=(window.__tick||'猫股市开门了')+'　　　　';var off=(tt*40)%(cx.measureText(tk).width||200);for(var x=-off;x<W;x+=(cx.measureText(tk).width||200))cx.fillText(tk,x,15);
 cx.fillStyle='#4a3020';cx.fillRect(0,H-22,W,22);cat(W*.17,H-40,.9,function(m){cx.fillStyle='#fff';cx.fillRect(-12,26,24,14);cx.fillStyle='#d52b1e';cx.beginPath();cx.moveTo(0,22);cx.lineTo(-4,34);cx.lineTo(4,34);cx.fill()})},
week:function(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1c2a52');g.addColorStop(1,'#3a4a8a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 var names=['一','二','三','四','五','六','日'];var n=Math.round(prog*7);for(var d=0;d<7;d++){var x=W*.06+d*(W*.88/7),w=W*.88/7-6;cx.fillStyle=d<n?'#ffc857':'rgba(255,255,255,.14)';rr(x,12,w,34,8);cx.fill();cx.fillStyle=d<n?'#2a1d00':'#cfd6f5';cx.font='bold 14px system-ui';cx.textAlign='center';cx.fillText(names[d],x+w/2,34)}
 cx.fillStyle='#6a4a30';cx.fillRect(0,H-26,W,26);cat(W*.1+Math.min(1,prog)*W*.78,H-44,.85,function(){})}
};
var ec=[null,null],et=0;function edge(c,bot){if(performance.now()-et>400){et=performance.now();[0,1].forEach(function(b){try{var q=c.getContext('2d').getImageData(Math.min(c.width-1,2),b?c.height-1:0,1,1).data;ec[b]='rgb('+q[0]+','+q[1]+','+q[2]+')'}catch(e){ec[b]='#222'}})}return ec[bot]||'#222'}
function frame(){var tt=(performance.now()-t0)/1000;if(moodT>0)moodT-=1/60;
 if(W&&cv){var r=cv.getBoundingClientRect();if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>1)size();
  cx.clearRect(0,0,W,H);(T[theme]||T.court)(tt);
  var vw=innerWidth,vh=innerHeight,d=devicePixelRatio,top=r.top,left=r.left;bx.clearRect(0,0,vw,vh);
  /* 一整幅画：场景画在原来小舞台的位置，左右、上下用边上一排像素拉开铺满，按钮和卡片就叠在画面里 */
  bx.imageSmoothingEnabled=true;
  bx.drawImage(oc,0,0,1,oc.height,0,top,left,H);bx.drawImage(oc,oc.width-1,0,1,oc.height,left+W,top,vw-left-W,H);
  bx.drawImage(oc,left>0?0:0,0,oc.width,oc.height,left,top,W,H);
  var rowTop=Math.max(0,top),botY=top+H;
  if(top>0){bx.fillStyle=edge(oc,0);bx.fillRect(0,0,vw,top)}
  if(botY<vh){bx.fillStyle=edge(oc,1);bx.fillRect(0,botY,vw,vh-botY);var gr=bx.createLinearGradient(0,botY-30,0,botY+50);gr.addColorStop(0,'rgba(10,14,34,0)');gr.addColorStop(1,'rgba(10,14,34,.62)');bx.fillStyle=gr;bx.fillRect(0,botY-30,vw,vh-botY+30)}
 }
 raf=requestAnimationFrame(frame)}
function css(){if(document.getElementById('stg-css'))return;var st=document.createElement('style');st.id='stg-css';st.textContent='#stg-bg{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:0;pointer-events:none}#stg{visibility:hidden}body{background:transparent!important}html{background:#11152b}#app,#a,main,.wrap{position:relative;z-index:1}.card,.box,.pn,.pnl2,#dom>div{background:rgba(16,22,52,.62)!important;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}';document.head.appendChild(st)}
return{init:function(c,th){cv=c;theme=th;oc=document.createElement('canvas');cx=oc.getContext('2d');bg=document.createElement('canvas');bg.id='stg-bg';document.body.insertBefore(bg,document.body.firstChild);bx=bg.getContext('2d');css();Array.prototype.forEach.call(document.body.children,function(e){if(e===bg||e.tagName==='SCRIPT'||e.tagName==='STYLE')return;if(getComputedStyle(e).position==='static'){e.style.position='relative';e.style.zIndex=1}});size();addEventListener('resize',size);if(!raf)frame()},mood:function(m){mood=m;moodT=1.2},set:function(p){prog=Math.max(0,Math.min(1,p))},size:size}})();
