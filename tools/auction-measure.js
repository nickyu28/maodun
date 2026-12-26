// 量拍卖行每个场次一箱的平均总值、件数、占满格子的比例。用法：node tools/auction-measure.js
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('js/22a-auction-art.js','utf8')+'\n'+fs.readFileSync('js/22-auction.js','utf8')+'\n;this.__r={AU_SITES,auGenBox,AU_BY_ID,AU_ROWS,AU_COLS};';
const ctx={console,Math,Date,JSON,gState:{},window:{},document:{createElement:()=>({getContext:()=>({})})},localStorage:{getItem:()=>null,setItem(){}}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
const R=ctx.__r;
for(const s of R.AU_SITES){let tot=0,cells=0,N=200,cnt=0;const vals=[];
 for(let i=0;i<N;i++){const b=R.auGenBox(s.key,1000+i*7919);tot+=b.total;vals.push(b.total);cnt+=b.items.length;
  for(const e of b.items){const sh=R.AU_BY_ID[e.id].shape;for(const row of sh)for(const ch of row)if(ch==='#')cells++}}
 vals.sort((a,b)=>a-b);
 console.log(s.name.padEnd(8),'avg',Math.round(tot/N/1e4)+'w','med',Math.round(vals[N>>1]/1e4)+'w','5%',Math.round(vals[Math.floor(N*.05)]/1e4)+'w','95%',Math.round(vals[Math.floor(N*.95)]/1e4)+'w','件',(cnt/N).toFixed(1),'满格',(cells/N/(R.AU_ROWS*R.AU_COLS)*100).toFixed(0)+'%','max',s.maxVal/1e4+'w')}
