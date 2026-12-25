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
rep("const SPAWN=","const DEF=DEF0.map((d,i)=>[d[0],(CFG.cols&&CFG.cols[i])||d[1],d[2]]);\nconst SPAWN=")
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
open('games/brawl.html','w',encoding='utf-8').write(s)
print('ok')
