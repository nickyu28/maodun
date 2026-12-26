/* 睡觉的猫（2D 摆设，作者 12-26）：蜷着睡，点一下摸摸，纯动画，不影响任何东西。
   用法：SleepCat.draw(ctx, x, y, u, id) 画在 (x,y) 脚底，u 是大小（宽约 5u）；SleepCat.hit(id, px, py) 返回点中没；SleepCat.pet(id) 摸一下。
   id 是同一页里区分几只猫的名字，颜色随机但一页里固定。 */
var SleepCat=(function(){
var S={},COLS=['#f0a64a','#9e9e9e','#eceff1','#6d4c41','#ffcc80','#90a4ae','#ffab91','#d7ccc8'];
function st(id){return S[id]||(S[id]={col:COLS[Math.floor(Math.random()*COLS.length)],ph:Math.random()*6,pet:0,n:0,last:-99,v:0,flip:0,fl:1,hs:[],box:null})}
function sh(c,a){var n=parseInt(c.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255,f=function(v){return Math.max(0,Math.min(255,Math.round(a<0?v*(1+a):v+(255-v)*a)))};return 'rgb('+f(r)+','+f(g)+','+f(b)+')'}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function heart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.9);c.bezierCurveTo(x-s*1.5,y-s*.2,x-s*.6,y-s*1.1,x,y-s*.4);c.bezierCurveTo(x+s*.6,y-s*1.1,x+s*1.5,y-s*.2,x,y+s*.9);c.closePath();c.fill()}
function pet(id){var s=st(id),now=performance.now()/1000;s.n=now-s.last<5?s.n+1:1;s.last=now;s.v=s.n<=3?s.n-1:3;if(Math.random()<.18&&!s.flip)s.v=3;s.pet=1.7;if(s.v===3&&!s.flip){s.flip=.9;s.fl=-s.fl}
 for(var i=0;i<2+s.v;i++)s.hs.push({x:(Math.random()-.5)*2,y:-3.2,vy:-2-Math.random(),t:1.1+i*.12});
 try{if(parent&&parent.sleepCatPet)parent.sleepCatPet('mg_'+id)}catch(e){}
 try{if(parent&&parent.sfxPlay)parent.sfxPlay(s.v===1?[520,540,520]:[700,900,620],.3,.05,'triangle')}catch(e){}}
function draw(c,x,y,u,id,dt){var s=st(id),t=performance.now()/1000;dt=dt||1/60;if(s.pet>0)s.pet-=dt;if(s.flip>0)s.flip-=dt;
 var br=Math.sin(t*1.7+s.ph),pt=s.pet>0?Math.min(1,s.pet/.4):0,k=1.7-s.pet,hop=s.flip>0?-Math.sin((1-s.flip/.9)*Math.PI)*u*1.6:0;
 var sq=s.v===2&&s.pet>0?Math.sin(Math.min(1,k)*Math.PI)*.12:0,fastB=s.v===1&&s.pet>0?Math.sin(t*9)*.6:br;
 c.save();c.translate(x,y+hop);var fx=s.flip>0?Math.cos((1-s.flip/.9)*Math.PI)*s.fl*-1:s.fl;c.scale(u*fx,u);c.lineJoin='round';
 var col=s.col,dk=sh(col,-.22);
 c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,0,3.1,.7,0,0,7);c.fill();
 // 尾巴
 var wag=s.pet>0?Math.sin(t*9)*.5:(Math.sin(t*.37+s.ph*3)>.96?Math.sin(t*9)*.3:0);
 c.strokeStyle=dk;c.lineWidth=.8;c.lineCap='round';c.beginPath();c.moveTo(-2,-1);c.quadraticCurveTo(-3.6,-.2+wag,-2.4,.2);c.stroke();
 // 身体：蜷成一团
 c.fillStyle=col;rr(c,-2.6,-2.6*(1+fastB*.05)-.2,5.2*(1+sq),2.6*(1+fastB*.05+pt*.03),1);c.fill();
 c.fillStyle=sh(col,.25);rr(c,-2.2,-2.6,1.2,.5,.25);c.globalAlpha=.5;c.fill();c.globalAlpha=1;
 // 头：枕在前爪上
 var hy=-.2-(pt?.35*Math.sin(Math.min(1,k*1.4)*Math.PI):0);
 c.fillStyle=col;rr(c,.6,hy-2.2,2.6,2.2,.6);c.fill();
 c.fillStyle=col;[1,2.7].forEach(function(ex){c.beginPath();c.moveTo(ex-.5,hy-2.1);c.lineTo(ex+.5,hy-2.1);c.lineTo(ex,hy-3.1);c.closePath();c.fill()});
 c.strokeStyle='#222';c.lineWidth=.22;c.lineCap='round';
 if(pt){[1.4,2.5].forEach(function(ex){c.beginPath();c.arc(ex,hy-1.1,.28,Math.PI,0);c.stroke()})}else{[1.3,2.5].forEach(function(ex){c.beginPath();c.moveTo(ex-.3,hy-1.15);c.lineTo(ex+.3,hy-1.15);c.stroke()})}
 c.fillStyle='#ff8fa3';c.fillRect(2.05,hy-.7,.35,.25);
 c.fillStyle='#fff';rr(c,1.1,-.5,1.3,.55,.25);c.fill();rr(c,2.4,-.5,1.1,.55,.25);c.fill();
 c.restore();
 // Z 和心（不跟着翻）
 c.save();c.translate(x,y+hop);c.scale(u,u);c.textAlign='center';c.font='bold 1.5px system-ui,sans-serif';
 for(var i=0;i<3;i++){var ph=(t*.3+i/3+s.ph)%1;c.globalAlpha=Math.sin(ph*Math.PI);c.fillStyle='#fff';c.strokeStyle='#3d4a7a';c.lineWidth=.25;c.font='bold '+(1+ph*1.1).toFixed(2)+'px system-ui,sans-serif';c.strokeText('Z',1.5+ph*1.6,-3.4-ph*3.2);c.fillText('Z',1.5+ph*1.6,-3.4-ph*3.2)}
 c.globalAlpha=1;c.fillStyle='#ff6b8a';s.hs=s.hs.filter(function(h){h.t-=dt;h.y+=h.vy*dt;h.x+=dt*.3;if(h.t<=0)return false;c.globalAlpha=Math.min(1,h.t*1.6);heart(c,1.6+h.x,h.y,.55);return true});c.globalAlpha=1;
 if(s.pet>0&&s.pet>.7){var e=Math.sin(Math.min(1,(1.7-s.pet)/1)*Math.PI);c.fillStyle='#f2c9a0';rr(c,-.2-e*0+2.6-e*0,-4.6+e*1.8,1.6,.9,.4);c.fill()}
 c.restore();
 s.box=[x-3*u,y-4*u,6.4*u,5*u]}
function hit(id,px,py){var s=S[id];return !!(s&&s.box&&px>=s.box[0]&&px<=s.box[0]+s.box[2]&&py>=s.box[1]&&py<=s.box[1]+s.box[3])}
return{draw:draw,hit:hit,pet:pet}})();
