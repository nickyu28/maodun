/* 猫盾的身体（2D 版）：整个游戏里的角色都用这个身体，样子跟 3D 里的猫盾一样：竖长方形身体、两只尖耳朵、两条小腿、侧边小爪子、白描边、脸上两个点眼睛一个半白的嘴。
   用法：Maodun.draw(ctx, x, y, u, {mood:'idle'|'happy'|'sad', tt:秒, color:'#42a5f5', flip:1|-1})
   x,y 是脚底中心，u 是一个单位的像素数，身体宽 6 单位、高 11 单位，加上耳朵一共约 14.5 单位。
   颜色默认读玩家自己的皮肤色，读不到用蓝色。 */
var Maodun=(function(){
function skin(){try{var c=parent.mySkinColor(0x42a5f5);return '#'+('000000'+c.toString(16)).slice(-6)}catch(e){return '#42a5f5'}}
function shade(hex,a){var m=/^#([0-9a-f]{6})$/i.exec(hex);if(!m)return hex;var n=parseInt(m[1],16),r=n>>16,g=(n>>8)&255,b=n&255;var f=function(v){return Math.max(0,Math.min(255,Math.round(a<0?v*(1+a):v+(255-v)*a)))};return 'rgb('+f(r)+','+f(g)+','+f(b)+')'}
function faceImg(k){try{if(!k)k=parent.myFace();if(!k||k==='cat')return null;var t=parent.faceTexFor(k);return t&&t.image?t.image:null}catch(e){return null}}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function draw(c,x,y,u,o){o=o||{};var col=o.color||skin(),mood=o.mood||'idle',tt=o.tt!==undefined?o.tt:performance.now()/1000,fl=o.flip||1;
 c.save();c.translate(x,y);c.scale(u*fl,u);c.lineJoin='round';c.lineCap='round';
 var dark=shade(col,-0.25),step=o.walk?Math.sin(tt*10)*0.9:0;
 c.lineWidth=0.38;c.strokeStyle='#fff';
 // 腿
 c.fillStyle=dark;[-1,1].forEach(function(s,i){rr(c,s*1.7-1,-3.2+(i?step:-step)*0.4,2,3.4,0.5);c.fill();c.stroke()});
 // 耳朵
 c.fillStyle=col;[-1,1].forEach(function(s){c.beginPath();c.moveTo(s*0.4,-10.8);c.lineTo(s*3,-10.8);c.lineTo(s*2.1,-14.6);c.closePath();c.fill();c.stroke()});
 c.fillStyle=shade(col,0.35);[-1,1].forEach(function(s){c.beginPath();c.moveTo(s*1.2,-11.2);c.lineTo(s*2.5,-11.2);c.lineTo(s*2,-13.4);c.closePath();c.fill()});
 // 身体
 rr(c,-3,-11,6,11,2.2);c.fillStyle=col;c.fill();c.stroke();
 c.fillStyle=shade(col,0.25);rr(c,-2.2,-10.4,1.2,6,0.6);c.globalAlpha=.45;c.fill();c.globalAlpha=1;
 // 小爪子，跑的时候甩
 c.fillStyle=col;[-1,1].forEach(function(s,i){var sw=o.walk?Math.sin(tt*10+i*3.14)*0.5:(mood==='happy'?Math.sin(tt*9+i)*0.6:0);c.save();c.translate(s*3.1,-9.1);c.rotate(sw*s);c.beginPath();c.arc(0,0.3,0.9,0,Math.PI);c.closePath();c.fill();c.stroke();c.restore()});
 // 脸：商店买的表情用游戏里画好的那张图，默认戴玩家自己的（opts.face 可以指定，'cat' 是默认脸）
 var fi=faceImg(o.face);
 if(fi){c.drawImage(fi,-2.1,-10.1,4.2,4.2);c.restore();return}
 var ey=-7.4;c.fillStyle='#1c1c20';c.strokeStyle='#1c1c20';c.lineWidth=0.5;
 var blink=(Math.floor(tt*0.9)%4===0&&(tt*0.9%1)<0.1);
 if(mood==='happy'){c.lineWidth=0.55;[-1.3,1.3].forEach(function(ex){c.beginPath();c.arc(ex,ey+0.2,0.55,Math.PI,0);c.stroke()})}
 else if(mood==='sad'){c.lineWidth=0.5;c.beginPath();c.moveTo(-2,ey-0.5);c.lineTo(-0.8,ey);c.moveTo(2,ey-0.5);c.lineTo(0.8,ey);c.stroke();c.fillStyle='#8fd0ff';c.beginPath();c.arc(-1.6,ey+1.1,0.3,0,7);c.fill()}
 else if(blink){c.lineWidth=0.45;c.beginPath();c.moveTo(-1.9,ey);c.lineTo(-0.8,ey);c.moveTo(0.8,ey);c.lineTo(1.9,ey);c.stroke()}
 else{[-1.3,1.3].forEach(function(ex){c.beginPath();c.arc(ex,ey,0.5,0,7);c.fill()})}
 // 嘴：黑椭圆，左半边是白的
 var my=-5.3,mo=mood==='happy'?0.9:mood==='sad'?0.45:0.7;c.fillStyle='#1c1c20';c.beginPath();c.ellipse(0,my,1.25,mo,0,0,7);c.fill();
 c.fillStyle='#fff';c.beginPath();c.ellipse(0,my,1.25,mo,0,Math.PI/2,Math.PI*1.5);c.closePath();c.fill();
 c.restore()}
function img(w,h,o){var cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;var c=cv.getContext('2d');var u=Math.min(cv.width/9,cv.height/15.4);draw(c,cv.width/2,cv.height-1,u,o||{tt:0});return cv.toDataURL()}
return{draw:draw,skin:skin,shade:shade,img:img}})();
